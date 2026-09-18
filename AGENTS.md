# Repository working agreement

This repository is one part of a user-built AI-assisted physical robot arm. Read top-down:
1. README.md
2. docs/PROJECT_CHARTER.md
3. docs/PROJECT_STATUS.md and docs/HANDOFF.md
4. Only the domain requirements/review needed for the current task.

## Constraints and truth
- Routing workflow agreed with the user on 2026-09-18: directly design placement and critical power/gate/Kelvin/buck/clock/analog/return paths, then use a local autorouter for explicitly allowlisted ordinary signals and review/correct the result. The owner is hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing. Start with a small DSN/SES round-trip trial; verify installed tool versions, rule transfer and actual preservation of protected routes before expanding. Treat USB/CAN and PWM/SPI/service signals according to their specific constraints. Preserve the Kelvin isolation prerequisite for GND fill. Neither a lock flag nor router completion proves electrical quality. Record routing time, result quality, rework and available usage measurements; savings are unmeasured. This workflow has only been documented for S3-11; no new autorouter run or CAD change is implied. Read the handoff for the remaining critical routes first.
- Current work is the S3 partial-routing review copy in `hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb`. Read `hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json`, ROUTING_PLAN.md, STATUS/HANDOFF. Routing and necessary local placement changes are already authorized. Preserve outline/H1-4/U4/J2 at 3 oclock and J1 service holes. S3-DRAFT-11 has 607 segments/70 vias/no zones, 201 DRC/218 unconnected/parity 0; 22 allowed moved refs versus S2-08. W output and input/partial bulk return are now present; 20/24 gate/sense branches are physically connected, remaining: U_SH, V_GL, V_GH, W_GH. Full supply/return, gate/Kelvin electrical review, ground and communications remain incomplete. The prior Q6 power pads intruded into the encoder square; W7 was shifted another -0.5mm in X and native power pad/route coverage was expanded. Narrow SP Kelvin is classified separately from high-current copper; PHASE/SH never gains this exception. Do not fill GND zones until Kelvin via isolation and return merging are implemented. Geometry checks are not noise/current/thermal/manufacturing qualification. P7, S2-08 and S3-10A are preserved; archive/s3_draft10a contains the exact previous audit inputs. Never overwrite CAD open in GUI.
- Keep STM32G4 (current G474), DRV8323R, 5010 360KV/AS5047P, and the user's existing 1:20 cycloidal reducer unless the user changes the requirement.
- PCBA target is six boards for under KRW200,000. Justified overruns may be discussed; this is not blanket spending authority. Do not promise first-spin success or add oversized components without calculations/evidence.
- AI-level intentions are not direct PWM/current commands. No physical motion, arming or purchases without the applicable explicit scope and validated local controls.
- Preserve dirty work and old design evidence. Current docs outrank historical instructions, but discrepancies with actual files must be reported and resolved, never hidden by editing claims.
- Current P7 PCB is A8.1-E9-J2-SOLDER: E9 topology retained, 118 footprints = 114 electrical features + 4 holes (not 114 purchased parts), 19 new features parked off-board, no routing. Check hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json for CAD provenance and docs/SESSION_CLOSE_P7.md plus Git history for deployment. Never infer placement or fabrication readiness from synchronization.
- The user explicitly approved J2 U/V/W direct solder pads. Do not restore MR60 from historical instructions. Read hardware/controller/docs/MOTOR_SOLDER_PADS.md. P7 preserves the other 117 footprints as today's scope, but the user explicitly allows moving existing components in the NEXT placement session. Preserve the mechanical datum and electrical/side constraints, not obsolete component coordinates. That P7 stop instruction is historical and superseded by the current PCB continuation request.
- Preserve the original P7 stm32G474.kicad_pro. The S3 candidate has 110 exact net assignments across 17 classes, native-verified; do not restore the old 40 assignments. Keep original rule severities and minimum constraints; do not add DRC exclusions. Candidate and original project assignments differ intentionally.
- IOC baseline PASS is not completed FOC, native CubeMX validation, or permission to drive a motor.
- KiCad CLI use is now authorized through the isolated read-only runner in hardware/power_guard/tools/run_kicad_isolated.ps1. Read hardware/power_guard/tools/KICAD_CLI_RECOVERY.md first: fresh/copied inputs, separate configuration/output directories, capture real exit code/stderr, bounded child timeout, and request scoped sandbox escape if HKCU access is denied. Do not repeat failing runs blindly or claim the historical null-write crash has been fully root-caused. Do not overwrite CAD/IOC files open in a GUI.

## Changes and documentation
Every material change needs the parent requirement, rationale/source/calculation, alternatives, cost impact, changed files, validation scope/result and remaining risk.
Update the domain owner document first, then decisions/history and current status/handoff. Follow docs/DOCUMENTATION_POLICY.md.
Use the existing documents; avoid creating duplicate top-level truth. Keep archives out of the default read path.
The user-requested JLCPCB preflight checklist is owned by hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight (FAB-01 through FAB-12). Check an item only after its completion criteria pass; record the tested revision, evidence path and date. Partial progress stays unchecked. Reopen affected items and final release checks after design changes. Link from status/handoff instead of duplicating checkbox state. Prototype measurements belong to G4 after fabrication; before ordering, document the test plan and remaining measurement risks.
Commit/push and orders only when requested for the current scope.

## Read-only regression
From repo root:
- node hardware/controller/tools/validate_schematic_requirements.js
  - If the default footprint library location is absent, set KICAD10_FOOTPRINT_DIR to the installed library for that validation process only (this host: C:/Program Files/KiCad/10.0/share/kicad/footprints). Keep the validator unchanged.
- node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
- node docs/check_docs.js

The IOC --strict check currently fails intentionally for unimplemented firmware gates. Do not remove gaps to obtain a green result; implement and validate the requirement first.
