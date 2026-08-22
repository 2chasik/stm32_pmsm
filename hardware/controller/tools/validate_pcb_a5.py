from __future__ import annotations

import math
import sys
from pathlib import Path

import pcbnew


CONTROLLER = Path(__file__).resolve().parents[1]
BOARD_PATH = Path(sys.argv[1]) if len(sys.argv) > 1 else CONTROLLER / "stm32G474.kicad_pcb"

CX = 100.0
CY = 100.0
OUTLINE_RADIUS = 29.5
DXF_A = (77.49999999999999, 119.07878402833891)
DXF_B = (77.50000000000001, 80.92121597166108)
EXPECTED_HOLES = [
    (118.384776, 81.615224),
    (81.615224, 81.615224),
    (118.384776, 118.384776),
    (81.615224, 118.384776),
]
CONNECTOR_BODY_OVERHANG = {"J1", "J2", "J3", "J5"}


def mm(value: int) -> float:
    return pcbnew.ToMM(value)


def xy(position) -> tuple[float, float]:
    return mm(position.x), mm(position.y)


def same_side_of_chord(x: float, y: float) -> bool:
    ax, ay = DXF_A
    bx, by = DXF_B
    vx, vy = bx - ax, by - ay
    center_cross = vx * (CY - ay) - vy * (CX - ax)
    candidate_cross = vx * (y - ay) - vy * (x - ax)
    return center_cross * candidate_cross >= 0


def inside_outline(x: float, y: float, margin: float = 0.0) -> bool:
    return (
        math.hypot(x - CX, y - CY) <= OUTLINE_RADIUS - margin + 1e-6
        and same_side_of_chord(x, y)
    )


errors: list[str] = []
board = pcbnew.LoadBoard(str(BOARD_PATH))

if board.GetCopperLayerCount() != 4:
    errors.append(f"copper layer count is {board.GetCopperLayerCount()}, expected 4")
if abs(mm(board.GetDesignSettings().GetBoardThickness()) - 1.6) > 0.001:
    errors.append(
        f"board thickness is {mm(board.GetDesignSettings().GetBoardThickness()):.6f} mm, expected 1.6 mm"
    )

schematic_footprints = {
    footprint.GetReference(): footprint
    for footprint in board.GetFootprints()
    if not footprint.GetReference().startswith("H")
}
if len(schematic_footprints) != 95:
    errors.append(f"schematic footprint count is {len(schematic_footprints)}, expected 95")
if "J4" in schematic_footprints:
    errors.append("J4 must remain absent in the single-CAN PCB-A5 revision")

actual_nets = {str(name) for name in board.GetNetsByName().keys() if str(name)}
if len(actual_nets) != 100:
    errors.append(f"net count is {len(actual_nets)}, expected 100")

edge_items = [item for item in board.GetDrawings() if item.GetLayer() == pcbnew.Edge_Cuts]
if len(edge_items) != 2:
    errors.append(f"Edge.Cuts item count is {len(edge_items)}, expected 2")
polygons = pcbnew.SHAPE_POLY_SET()
if not board.GetBoardPolygonOutlines(polygons, False) or polygons.OutlineCount() != 1:
    errors.append("Edge.Cuts does not resolve to one closed outline")

mount_holes = []
for footprint in board.GetFootprints():
    if not footprint.GetReference().startswith("H"):
        continue
    pads = list(footprint.Pads())
    if len(pads) != 1:
        errors.append(f"{footprint.GetReference()}: expected exactly one NPTH pad")
        continue
    pad = pads[0]
    position = xy(pad.GetPosition())
    mount_holes.append(position)
    drill = (mm(pad.GetDrillSize().x), mm(pad.GetDrillSize().y))
    if max(abs(drill[0] - 3.5), abs(drill[1] - 3.5)) > 0.001:
        errors.append(f"{footprint.GetReference()}: drill={drill}, expected (3.5, 3.5)")
unmatched_holes = list(mount_holes)
for expected in EXPECTED_HOLES:
    match = next((actual for actual in unmatched_holes if math.dist(actual, expected) < 0.002), None)
    if match is None:
        errors.append(f"missing mounting hole near {expected}")
    else:
        unmatched_holes.remove(match)
if unmatched_holes:
    errors.append(f"unexpected mounting holes: {unmatched_holes}")

u4 = schematic_footprints["U4"]
if not u4.IsFlipped() or math.dist(xy(u4.GetPosition()), (CX, CY)) > 0.001:
    errors.append(f"U4 must be bottom-side at the shaft center; actual={xy(u4.GetPosition())}")

if "J4" in schematic_footprints:
    errors.append("J4 must be absent in the single-CAN-connector revision")

j3 = schematic_footprints["J3"]
if abs((j3.GetOrientationDegrees() % 360.0) - 270.0) > 0.001:
    errors.append(
        f"J3 rotation is {j3.GetOrientationDegrees():.3f} degrees; expected 270 degrees at the vertical chord"
    )
if "SM03B-GHS-TB CAN" != j3.GetValue():
    errors.append(f"J3 value is {j3.GetValue()!r}; expected single CAN label")

j1 = schematic_footprints["J1"]
if "JST_SH_SM05B-SRSS-TB" not in str(j1.GetFPID().GetLibItemName()):
    errors.append(f"J1 is not the requested side-entry JST SH SWD connector: {j1.GetFPID()}")

for ref, expected_value, expected_footprint in [
    ("L1", "LPS4018-223MRC 22uH", "L_Coilcraft_LPS4018"),
    ("D1", "SS2FH6 2A 60V", "D_SOD-123F"),
]:
    footprint = schematic_footprints[ref]
    if footprint.GetValue() != expected_value:
        errors.append(f"{ref} value is {footprint.GetValue()!r}; expected {expected_value!r}")
    if str(footprint.GetFPID().GetLibItemName()) != expected_footprint:
        errors.append(f"{ref} footprint is {footprint.GetFPID()}; expected {expected_footprint}")
    if not footprint.IsFlipped():
        errors.append(f"{ref} must remain on the motor-side copper for the local buck loop")

for ref, pad_number, expected_net in [
    ("L1", "1", "/SW"),
    ("L1", "2", "+3.3V"),
    ("D1", "1", "/SW"),
    ("D1", "2", "GND"),
]:
    matching_pads = [
        pad for pad in schematic_footprints[ref].Pads() if pad.GetNumber() == pad_number
    ]
    if len(matching_pads) != 1 or matching_pads[0].GetNetname() != expected_net:
        actual = [pad.GetNetname() for pad in matching_pads]
        errors.append(f"{ref} pad {pad_number} net is {actual}; expected {expected_net}")

if schematic_footprints["C5"].IsFlipped():
    errors.append("C5 must remain on the lid side above the buck output via pair")
if not schematic_footprints["C22"].IsFlipped():
    errors.append("C22 must remain on the motor side with L1")

# Every drilled pad must remain inside Edge.Cuts, including a conservative drill-radius margin.
drilled_pads = []
for footprint in board.GetFootprints():
    for pad in footprint.Pads():
        if pad.GetAttribute() == pcbnew.PAD_ATTRIB_SMD:
            continue
        drill_x = mm(pad.GetDrillSize().x)
        drill_y = mm(pad.GetDrillSize().y)
        if max(drill_x, drill_y) <= 0.001:
            continue
        x, y = xy(pad.GetPosition())
        margin = max(drill_x, drill_y) / 2.0 + 0.30
        if not inside_outline(x, y, margin):
            errors.append(
                f"{footprint.GetReference()} pad {pad.GetNumber()!r}: drilled hole violates Edge.Cuts margin"
            )
        drilled_pads.append((footprint.GetReference(), pad))

# All non-overhanging component courtyards must stay inside the physical board.
courtyards = {}
sides = {}
for ref, footprint in schematic_footprints.items():
    footprint.BuildCourtyardCaches()
    side = "B" if footprint.IsFlipped() else "F"
    layer = pcbnew.B_CrtYd if side == "B" else pcbnew.F_CrtYd
    courtyard = footprint.GetCourtyard(layer)
    courtyards[ref] = courtyard
    sides[ref] = side
    if ref not in CONNECTOR_BODY_OVERHANG:
        outside = False
        for outline_index in range(courtyard.OutlineCount()):
            outline = courtyard.COutline(outline_index)
            for point_index in range(outline.PointCount()):
                x, y = xy(outline.CPoint(point_index))
                if not inside_outline(x, y, 0.25):
                    errors.append(f"{ref}: courtyard violates 0.25 mm board-edge margin")
                    outside = True
                    break
            if outside:
                break

# Exact polygon collision check, not the conservative AABB used by the placer.
collision_clearance = pcbnew.FromMM(0.25)
refs = sorted(courtyards)
for index, ref_a in enumerate(refs):
    for ref_b in refs[index + 1 :]:
        if sides[ref_a] != sides[ref_b]:
            continue
        if courtyards[ref_a].Collide(courtyards[ref_b], collision_clearance):
            errors.append(f"same-side courtyard collision: {sides[ref_a]} {ref_a}/{ref_b}")

# A bottom-side component also cannot sit under a through-hole pad from a top connector.
for ref, courtyard in courtyards.items():
    layer = pcbnew.B_Cu if sides[ref] == "B" else pcbnew.F_Cu
    for owner_ref, pad in drilled_pads:
        if owner_ref == ref:
            continue
        if not (owner_ref.startswith("J") or owner_ref.startswith("H")):
            continue
        if courtyard.Collide(pad.GetEffectiveShape(layer), collision_clearance):
            errors.append(f"courtyard/through-pad collision: {ref}/{owner_ref}:{pad.GetNumber()!r}")


def pad_positions(ref: str, pad_numbers: set[str]) -> list[tuple[float, float]]:
    return [
        xy(pad.GetPosition())
        for pad in schematic_footprints[ref].Pads()
        if pad.GetNumber() in pad_numbers
    ]


def pad_distance(
    ref_a: str, pads_a: set[str], ref_b: str, pads_b: set[str]
) -> float:
    positions_a = pad_positions(ref_a, pads_a)
    positions_b = pad_positions(ref_b, pads_b)
    return min(math.dist(a, b) for a in positions_a for b in positions_b)


# Electrical placement contract.  These are pad-center distances rather than
# arbitrary reference-center distances, so a future placement edit cannot
# silently reopen the high-di/dt gate, commutation, or bypass loops.
electrical_metrics: list[tuple[str, float, float]] = []
for phase, q_high, q_low, gate_high, gate_low, shunt, u2_sp_pin in [
    ("U", "Q1", "Q2", "R201", "R202", "R207", "11"),
    ("V", "Q3", "Q4", "R203", "R204", "R208", "14"),
    ("W", "Q5", "Q6", "R205", "R206", "R209", "21"),
]:
    electrical_metrics.extend(
        [
            (f"phase_{phase}_QH_source_to_QL_drain", pad_distance(q_high, {"3"}, q_low, {"2"}), 5.0),
            (f"phase_{phase}_QH_gate_resistor_to_gate", pad_distance(gate_high, {"2"}, q_high, {"1"}), 5.0),
            (f"phase_{phase}_QL_gate_resistor_to_gate", pad_distance(gate_low, {"2"}, q_low, {"1"}), 5.0),
            (f"phase_{phase}_QL_source_to_shunt", pad_distance(q_low, {"3"}, shunt, {"1"}), 5.0),
            (f"phase_{phase}_shunt_sense_to_U2", pad_distance(shunt, {"1"}, "U2", {u2_sp_pin}), 27.0),
        ]
    )

for name, capacitor, capacitor_pads, u2_pads, limit in [
    ("CPH_CPL_flying_cap", "C16", {"1", "2"}, {"3", "4"}, 5.0),
    ("VCP_VM_cap", "C17", {"1", "2"}, {"5", "6", "7"}, 6.0),
    ("DVDD_bypass", "C18", {"1", "2"}, {"34", "35", "36"}, 4.0),
    ("VM_100n_bypass", "C14", {"1", "2"}, {"6", "7", "12", "49"}, 4.0),
    ("VM_10u_bypass", "C15", {"1", "2"}, {"6", "7", "12", "49"}, 10.0),
    ("buck_VIN_bypass", "C20", {"1", "2"}, {"43", "47", "49"}, 12.0),
    ("buck_CB_SW_cap", "C21", {"1", "2"}, {"44", "45"}, 6.0),
]:
    electrical_metrics.append(
        (name, pad_distance(capacitor, capacitor_pads, "U2", u2_pads), limit)
    )

electrical_metrics.extend(
    [
        ("buck_SW_U2_to_L1", pad_distance("U2", {"45"}, "L1", {"1"}), 10.0),
        ("buck_SW_U2_to_D1", pad_distance("U2", {"45"}, "D1", {"1"}), 8.0),
        ("buck_SW_L1_to_D1", pad_distance("L1", {"1"}, "D1", {"1"}), 4.0),
        ("buck_L1_to_C5_output", pad_distance("L1", {"2"}, "C5", {"1"}), 4.0),
        ("buck_L1_to_C22_output", pad_distance("L1", {"2"}, "C22", {"1"}), 5.0),
        ("buck_D1_ground_to_output_caps", max(pad_distance("D1", {"2"}, "C5", {"2"}), pad_distance("D1", {"2"}, "C22", {"2"})), 9.0),
        ("FB_network_to_U2", min(pad_distance("R3", {"2"}, "U2", {"1"}), pad_distance("R4", {"1"}, "U2", {"1"})), 14.0),
        ("nSHDN_pullup_to_U2", pad_distance("R5", {"2"}, "U2", {"48"}), 3.0),
        ("DC_link_100n_to_high_side_drains", min(pad_distance("C_BUS2", {"1"}, ref, {"2"}) for ref in ("Q1", "Q3", "Q5")), 10.0),
        ("DC_link_4u7_to_high_side_drains", min(pad_distance("C_BUS3", {"1"}, ref, {"2"}) for ref in ("Q1", "Q3", "Q5")), 10.0),
    ]
)

u1_digital_supply = {"1", "16", "32", "48", "64"}
u1_analog_supply = {"28", "29"}
u1_ground = {"15", "27", "31", "47", "63"}
for capacitor in ("C1", "C2", "C3", "C4"):
    electrical_metrics.append(
        (
            f"{capacitor}_U1_digital_bypass",
            max(
                pad_distance(capacitor, {"1"}, "U1", u1_digital_supply),
                pad_distance(capacitor, {"2"}, "U1", u1_ground),
            ),
            5.0,
        )
    )
for capacitor in ("C6", "C7", "C8", "C9"):
    electrical_metrics.append(
        (
            f"{capacitor}_U1_analog_bypass",
            max(
                pad_distance(capacitor, {"1"}, "U1", u1_analog_supply),
                pad_distance(capacitor, {"2"}, "U1", u1_ground),
            ),
            6.0,
        )
    )
electrical_metrics.append(
    (
        "C19_U2_3V3A_bypass",
        max(
            pad_distance("C19", {"1"}, "U2", {"26"}),
            pad_distance("C19", {"2"}, "U2", {"27", "49"}),
        ),
        10.0,
    )
)

for phase, resistor, capacitor, u1_pin in [
    ("U", "R10", "C23", "8"),
    ("V", "R11", "C24", "9"),
    ("W", "R12", "C25", "10"),
]:
    electrical_metrics.extend(
        [
            (f"current_{phase}_R_to_C", pad_distance(resistor, {"2"}, capacitor, {"1"}), 3.0),
            (f"current_{phase}_filter_to_ADC", pad_distance(capacitor, {"1"}, "U1", {u1_pin}), 12.0),
        ]
    )

electrical_metrics.extend(
    [
        ("OSC_IN_U1_to_Y1", pad_distance("U1", {"5"}, "Y1", {"1"}), 6.0),
        ("OSC_IN_load_cap_to_Y1", pad_distance("C11", {"1"}, "Y1", {"1"}), 5.0),
        ("OSC_OUT_U1_to_series_R", pad_distance("U1", {"6"}, "R1", {"2"}), 4.0),
        ("OSC_OUT_series_R_to_Y1", pad_distance("R1", {"1"}, "Y1", {"2"}), 5.0),
        ("OSC_OUT_load_cap_to_Y1", pad_distance("C12", {"1"}, "Y1", {"2"}), 5.0),
        ("NRST_cap_to_U1", pad_distance("C13", {"1"}, "U1", {"7"}), 5.0),
        ("FB1_analog_side_to_U1", pad_distance("FB1", {"2"}, "U1", {"28", "29"}), 3.0),
        ("VBUS_filter_cap_to_ADC", pad_distance("C401", {"1"}, "U1", {"11"}), 7.0),
        ("VBUS_divider_low_to_ADC", pad_distance("R402", {"1"}, "U1", {"11"}), 8.0),
        ("VBUS_divider_high_to_ADC", pad_distance("R401", {"2"}, "U1", {"11"}), 10.0),
        ("CAN_STB_pulldown_to_U3", pad_distance("R302", {"1"}, "U3", {"8"}), 3.0),
        ("CAN_C301_bypass_to_U3", max(pad_distance("C301", {"1"}, "U3", {"3", "5"}), pad_distance("C301", {"2"}, "U3", {"2"})), 8.0),
        ("CAN_C302_bypass_to_U3", max(pad_distance("C302", {"1"}, "U3", {"3", "5"}), pad_distance("C302", {"2"}, "U3", {"2"})), 4.0),
        ("CAN_ESD_to_J3", max(pad_distance("D301", {"1"}, "J3", {"1"}), pad_distance("D301", {"2"}, "J3", {"2"})), 10.0),
        ("CAN_termination_to_J3", max(pad_distance("R301", {"1"}, "J3", {"1"}), pad_distance("R301", {"2"}, "J3", {"2"})), 10.0),
        ("J5_RAW_to_fuse", pad_distance("J5", {"2"}, "F1", {"1"}), 10.0),
        ("fuse_to_nearest_bulk", min(pad_distance("F1", {"2"}, ref, {"1"}) for ref in ("C_BUS1", "C_BUS4", "C_BUS5", "C_BUS6")), 15.0),
        ("TVS_to_nearest_bulk", min(pad_distance("D_TVS1", {"1"}, ref, {"1"}) for ref in ("C_BUS1", "C_BUS4", "C_BUS5", "C_BUS6")), 15.0),
        ("C_IN1_to_nearest_bulk", min(pad_distance("C_IN1", {"1"}, ref, {"1"}) for ref in ("C_BUS1", "C_BUS4", "C_BUS5", "C_BUS6")), 12.0),
    ]
)

for name, distance, limit in electrical_metrics:
    if distance > limit + 1e-6:
        errors.append(
            f"electrical placement metric {name}={distance:.3f} mm exceeds {limit:.3f} mm"
        )

print(f"board={BOARD_PATH}")
print(f"schematic_footprints={len(schematic_footprints)}")
print(f"board_only_mounting_holes={len(mount_holes)}")
print(f"nets={len(actual_nets)}")
print(f"edge_items={len(edge_items)} closed_outlines={polygons.OutlineCount()}")
print(f"same_side_clearance_mm=0.25")
for name, distance, limit in electrical_metrics:
    print(f"electrical_metric {name}={distance:.3f}mm limit={limit:.3f}mm")
print(f"errors={len(errors)}")
for error in errors:
    print("ERROR", error)

if errors:
    raise SystemExit(1)
