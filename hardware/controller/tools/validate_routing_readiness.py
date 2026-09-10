#!/usr/bin/env python3
"""Validate the PCB-A6.1 routing baseline without requiring KiCad/pcbnew."""

from __future__ import annotations

import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / "stm32G474.kicad_pro"
BOARD = ROOT / "stm32G474.kicad_pcb"

EXPECTED_CLASSES = {
    "Default": (0.20, 0.20, 0.60, 0.30),
    "SENSITIVE": (0.20, 0.20, 0.60, 0.30),
    "CAN_DIFF": (0.20, 0.20, 0.70, 0.35),
    "GATE_DRIVE": (0.25, 0.20, 0.70, 0.35),
    "POWER": (0.50, 0.20, 0.80, 0.40),
    "HIGH_CURRENT": (0.60, 0.20, 1.00, 0.50),
}

EXPECTED_ASSIGNMENTS = {
    "CAN_DIFF": {"CANH", "CANL"},
    "GATE_DRIVE": {
        "GHA", "GHB", "GHC", "GLA", "GLB", "GLC",
        "Net-(Q1-G)", "Net-(Q2-G)", "Net-(Q3-G)",
        "Net-(Q4-G)", "Net-(Q5-G)", "Net-(Q6-G)",
    },
    "HIGH_CURRENT": {
        "VMOT", "VMOT_RAW", "PHASE_U", "PHASE_V", "PHASE_W",
        "SPA", "SPB", "SPC",
    },
    "POWER": {"+3.3V", "/CB", "/CPH", "/CPL", "/DVDD", "/SW", "/VCP"},
    "SENSITIVE": {
        "+3.3VA", "/CUR_U", "/CUR_V", "/CUR_W", "/OSC_IN", "/OSC_OUT",
        "/SOA", "/SOB", "/SOC", "/FB", "VBUS_SENSE",
    },
}


def main() -> None:
    project = json.loads(PROJECT.read_text(encoding="utf-8"))
    board = BOARD.read_text(encoding="utf-8")
    failures: list[str] = []

    classes = {item["name"]: item for item in project["net_settings"]["classes"]}
    for name, expected in EXPECTED_CLASSES.items():
        item = classes.get(name)
        if item is None:
            failures.append(f"missing netclass: {name}")
            continue
        actual = (item["track_width"], item["clearance"], item["via_diameter"], item["via_drill"])
        if actual != expected:
            failures.append(f"{name}: expected width/clearance/via/drill {expected}, got {actual}")

    assignments = project["net_settings"].get("netclass_assignments") or {}
    board_nets = set(re.findall(r'\(net "([^"]+)"\)', board))
    for class_name, expected_nets in EXPECTED_ASSIGNMENTS.items():
        for net in expected_nets:
            if net not in board_nets:
                failures.append(f"board net missing: {net}")
            if assignments.get(net) != class_name:
                failures.append(f"{net}: expected {class_name}, got {assignments.get(net)!r}")

    if assignments.get("GND") is not None:
        failures.append("GND must stay Default; high-current GND is implemented with planes/pours and local overrides")

    counts = {
        "footprints": len(re.findall(r'^\s*\(footprint ', board, re.MULTILINE)),
        "tracks": len(re.findall(r'^\s*\(segment ', board, re.MULTILINE)),
        "vias": len(re.findall(r'^\s*\(via ', board, re.MULTILINE)),
        "zones": len(re.findall(r'^\s*\(zone ', board, re.MULTILINE)),
    }
    e8 = (ROOT / "usb_service.kicad_sch").exists()
    e9 = '(property "Reference" "C_BUS10"' in (ROOT / "power_stage.kicad_sch").read_text(encoding="utf-8")
    expected_count = 118 if e9 else (114 if e8 else 99)
    if counts["footprints"] != expected_count:
        failures.append(f"expected {expected_count} board footprints including 4 mounting holes, got {counts['footprints']}")
    if e8:
        refs = set(re.findall(r'\(property "Reference" "([^"]+)"', board))
        needed = {"J6", "U501", "U502", "Q501", "TH501", "C501", "C502", "C503"}
        needed.update(f"R{n}" for n in range(501, 508))
        if e9:
            needed.update({"C_BUS7", "C_BUS8", "C_BUS9", "C_BUS10"})
        missing = sorted(needed - refs)
        if missing:
            failures.append("E8/E9 schematic/PCB NOT synchronized; missing: " + ", ".join(missing))
        if "USB_DIFF" not in classes:
            failures.append("E8 USB_DIFF impedance-derived routing class not defined; finish stackup/placement review first")
    if 'INTERMEDIATE REVIEW - UNROUTED - NOT FOR FABRICATION' not in board:
        failures.append("fabrication warning missing from PCB title block")

    if failures:
        raise SystemExit("FAIL:\n- " + "\n- ".join(failures))

    print("PASS: routing netclasses and assignments verified.")
    print(f"PCB baseline: {counts['footprints']} footprints, {counts['tracks']} tracks, "
          f"{counts['vias']} vias, {counts['zones']} zones.")
    if counts["tracks"] == counts["vias"] == counts["zones"] == 0:
        print("STATUS: PCB-A6.1 remains an unrouted, non-fabrication baseline.")
    else:
        print("STATUS: routing exists; run KiCad DRC and electrical/mechanical review before release.")


if __name__ == "__main__":
    main()
