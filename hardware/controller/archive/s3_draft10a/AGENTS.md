# Repository working agreement

This repository is one part of a user-built AI-assisted physical robot arm. Read top-down:
1. README.md
2. docs/PROJECT_CHARTER.md
3. docs/PROJECT_STATUS.md and docs/HANDOFF.md
4. Only the domain requirements/review needed for the current task.

## Constraints and truth
- Current work is the S3 partial-routing review copy in `hardware/controller/verification/s3/candidate10a/stm32G474.kicad_pcb`. Read `hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json`, ROUTING_PLAN.md, STATUS/HANDOFF. The user authorized routing and necessary local placement changes. Preserve outline/H1-4/U4/J2 at 3 oclock and J1 service holes. S3-DRAFT-10A has 381 segments/36 vias/no zones, 205 DRC/231 unconnected/parity 0; 13 refs moved, including the seven-part W group at delta(-1,-0.5)mm, with C11/R302 unchanged. U/V outputs and three local halfbridges are present; W output, seven gate/sense branches, supply/return, ground and communications remain incomplete. HSE projection checks are limited geometry evidence, not full noise/current/thermal/manufacturing qualification. Do not fill GND zones until Kelvin via isolation is implemented. Main P7 and S2-08 are preserved; archived S2-08 inputs live in archive/s2_draft08. Historical P7 uses the changed-input overlay in archive/p7_baseline. Never overwrite CAD open in GUI.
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
