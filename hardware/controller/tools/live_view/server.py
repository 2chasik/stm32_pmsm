"""Loopback-only, read-only previews of a dedicated KiCad working copy."""
import argparse
import hashlib
import json
import subprocess
import threading
import time
import uuid
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from live_control import connect_board, load_config


def stamp():
    return datetime.now(timezone.utc).isoformat()


def digest(files):
    result = hashlib.sha256()
    for name, contents in sorted(files.items()):
        result.update(name.encode())
        result.update(b"\0")
        result.update(contents)
    return result.hexdigest()


class Preview:
    def __init__(self, config):
        self.config = config
        self.lock = threading.Lock()
        self.pending = {}
        self.images = {}
        self.seen = {}
        self.retry_at = {}
        self.state = {
            "service": "kicad-live-view", "work": config["work"],
            "started": stamp(), "ipc": "waiting", "ipcError": "",
            "sourceMode": config.get("sourceMode", "ipc"),
            "pcb": {"status": "waiting", "views": []},
            "schematic": {"status": "waiting", "views": []},
        }

    def read_files(self):
        extensions = {".kicad_sch", ".kicad_pro", ".kicad_dru", ".kicad_sym", ".kicad_mod", ".kicad_wks"}
        root = Path(self.config["work"])
        return {p.relative_to(root).as_posix(): p.read_bytes()
                for p in root.rglob("*") if p.is_file()
                and (p.suffix in extensions or p.name in {"fp-lib-table", "sym-lib-table"})}

    def schedule(self, kind, files):
        key = digest(files)
        with self.lock:
            if self.seen.get(kind) == key or time.monotonic() < self.retry_at.get(kind, 0):
                return
            self.seen[kind] = key
            self.pending[kind] = (key, files)
            self.state[kind].update(status="pending", desired=key, error="")

    def monitor(self):
        client = None
        while True:
            try:
                files = self.read_files()
                self.schedule("schematic", files)
                if self.config.get("sourceMode") == "file":
                    serialized = (Path(self.config["work"]) / self.config["board"]).read_bytes()
                    status_file = Path(self.config["work"]) / "progress.json"
                    progress = json.loads(status_file.read_text(encoding="utf-8-sig")) if status_file.exists() else {}
                    with self.lock:
                        self.state.update(ipc="connected", ipcError="", lastContact=stamp(), progress=progress)
                    self.schedule("pcb", {**files, self.config["board"]: serialized})
                    time.sleep(1)
                    continue
                if client is None:
                    client, board = connect_board(self.config)
                else:
                    client, board = connect_board(self.config, client)
                serialized = board.get_as_string().encode("utf-8")
                with self.lock:
                    self.state.update(ipc="connected", ipcError="", lastContact=stamp())
                self.schedule("pcb", {**files, self.config["board"]: serialized})
            except Exception as error:
                client = None
                with self.lock:
                    self.state.update(ipc="disconnected", ipcError=str(error))
            time.sleep(1)

    def render(self, kind, key, files):
        job = Path(self.config["runtime"]) / "exports" / (datetime.now().strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:8])
        source = job / "source"
        source.mkdir(parents=True)
        for name, contents in files.items():
            target = source / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(contents)
        repo = Path(self.config["repo"])
        if kind == "pcb":
            runner = repo / "hardware/controller/tools/run_kicad_board_isolated.ps1"
            input_args = ["-Board", str(source / self.config["board"])]
        else:
            runner = repo / "hardware/power_guard/tools/run_kicad_isolated.ps1"
            input_args = ["-Schematic", str(source / self.config["schematic"])]
        command = [self.config["pwsh"], "-NoProfile", "-File", str(runner),
                   "-Action", "SVG", "-Executable", self.config["cli"],
                   "-RuntimeRoot", str(job / "isolated"), "-Output", str(job / "svg"),
                   "-TimeoutSeconds", "45", *input_args]
        started = time.monotonic()
        result = subprocess.run(command, capture_output=True, timeout=60,
                                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        (job / "wrapper.stdout").write_bytes(result.stdout)
        (job / "wrapper.stderr").write_bytes(result.stderr)
        # Windows console output may use the local code page; the runner's
        # on-disk JSON is UTF-8 and preserves native stderr/exit status.
        records = list((job / "isolated" / "runs").glob("*/result.json"))
        if len(records) != 1:
            raise RuntimeError(f"Missing isolated export record: {job}")
        record = json.loads(records[0].read_text(encoding="utf-8-sig"))
        if result.returncode or result.stderr.strip() or not record.get("success"):
            raise RuntimeError(f"Export failed; inspect {job} ({record.get('failureReasons', [])})")
        paths = sorted((job / "svg").glob("*.svg"))
        if not paths:
            raise RuntimeError(f"No SVG output: {job}")
        views = []
        with self.lock:
            for path in paths:
                image_id = uuid.uuid4().hex + ".svg"
                self.images[image_id] = path
                views.append({"name": path.stem, "url": "/image/" + image_id})
            self.state[kind].update(
                status="ready" if self.state[kind].get("desired") == key else "pending",
                revision=key, rendered=stamp(), seconds=round(time.monotonic() - started, 2),
                views=views, error="", evidence=str(job))

    def worker(self):
        while True:
            with self.lock:
                kind = next(iter(self.pending), None)
                if kind:
                    key, files = self.pending.pop(kind)
                    self.state[kind]["status"] = "rendering"
            if kind is None:
                time.sleep(0.25)
                continue
            try:
                self.render(kind, key, files)
            except Exception as error:
                with self.lock:
                    self.state[kind].update(status="error", error=str(error))
                    self.seen.pop(kind, None)
                    self.retry_at[kind] = time.monotonic() + 15


def serve(config):
    preview = Preview(config)
    page = Path(__file__).with_name("index.html").read_bytes()

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            # Prevent DNS rebinding and expose only registered SVGs, never directory listings.
            if self.headers.get("Host") not in {f"127.0.0.1:{config['port']}", f"localhost:{config['port']}"}:
                self.send_error(403)
                return
            path = urlsplit(self.path).path
            if path == "/":
                body, content_type = page, "text/html; charset=utf-8"
            elif path == "/state":
                with preview.lock:
                    body = json.dumps({**preview.state, "now": stamp()}).encode()
                content_type = "application/json"
            elif path.startswith("/image/"):
                with preview.lock:
                    file = preview.images.get(path.removeprefix("/image/"))
                if file is None:
                    self.send_error(404)
                    return
                body, content_type = file.read_bytes(), "image/svg+xml"
            else:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'")
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", config["port"]), Handler)
    for function in (preview.monitor, preview.worker):
        threading.Thread(target=function, daemon=True).start()
    server.serve_forever()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    serve(load_config(parser.parse_args().config))
