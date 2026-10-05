"""Connect only to the explicitly configured live working copy, never the baseline."""
import argparse
import json
import time
from pathlib import Path

from kipy import KiCad


def load_config(path):
    config = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    work = Path(config["work"]).resolve()
    mode = config.get("sourceMode", "ipc")
    if mode not in ("ipc", "file"):
        raise ValueError("sourceMode must be ipc or file")
    allowed = Path(config["repo"]).resolve() / "_review" / ("live-e16" if mode == "file" else "live") / "work"
    if work != allowed or not work.is_dir():
        raise ValueError(f"This tool accepts only {allowed}")
    for field, suffix in (("board", ".kicad_pcb"), ("schematic", ".kicad_sch")):
        if Path(config[field]).name != config[field] or not config[field].endswith(suffix):
            raise ValueError(f"Invalid {field} filename")
    return config


def connect_board(config, client=None):
    if config.get("sourceMode") == "file":
        raise ValueError("File preview is read-only and must not connect to a GUI document")
    client = client or KiCad(socket_path=config["socket"], client_name="stm32-live-view", timeout_ms=1500)
    board = client.get_board()
    actual = Path(board.document.project.path) / board.document.board_filename
    expected = Path(config["work"]) / config["board"]
    if actual.resolve() != expected.resolve():
        raise RuntimeError(f"Wrong KiCad document: {actual}; expected {expected}")
    return client, board


def demo(config, seconds):
    from kipy.board_types import BoardLayer, BoardText
    from kipy.geometry import Vector2
    client, board = connect_board(config)
    before = board.get_as_string()
    text = BoardText()
    text.value = "LIVE IPC CHECK"
    text.position = Vector2.from_xy_mm(100, 100)
    text.layer = BoardLayer.BL_F_Fab
    text.attributes.size = Vector2.from_xy_mm(1.1, 1.1)
    text.attributes.stroke_width = 180000
    text.attributes.visible = True
    created = board.create_items(text)
    if len(created) != 1:
        raise RuntimeError("Demo marker was not created")
    try:
        print(json.dumps({"demo": "marker-visible", "seconds": seconds}), flush=True)
        time.sleep(seconds)
    finally:
        board.remove_items(created)
    after = board.get_as_string()
    print(json.dumps({"demo": "marker-removed", "boardRestored": before == after}), flush=True)
    if before != after:
        raise RuntimeError("In-memory board changed during demo; inspect before saving")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("action", choices=["status", "demo"])
    parser.add_argument("--seconds", type=int, default=15)
    args = parser.parse_args()
    config = load_config(args.config)
    if args.action == "demo":
        if not 1 <= args.seconds <= 60:
            parser.error("Demo duration must be 1..60 seconds")
        demo(config, args.seconds)
    else:
        client, board = connect_board(config)
        print(json.dumps({"connected": True, "version": str(client.get_version()),
                          "work": board.document.project.path,
                          "footprints": len(board.get_footprints()), "tracks": len(board.get_tracks())}))
