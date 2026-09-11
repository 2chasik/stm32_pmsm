# Repository working agreement

This repository is one part of a user-built AI-assisted physical robot arm. Read top-down:
1. README.md
2. docs/PROJECT_CHARTER.md
3. docs/PROJECT_STATUS.md and docs/HANDOFF.md
4. Only the domain requirements/review needed for the current task.

## Constraints and truth
- Current work is the S2 placement review copy in `hardware/controller/verification/s2/candidate08/stm32G474.kicad_pcb`; read `S2_AUDIT_EVIDENCE.json` there one directory up and the latest STATUS/HANDOFF. The main controller CAD remains the unchanged P7 baseline. S2-DRAFT-08 includes authorized J1 solder holes and corrected TI FET land geometry; use its colocated schematic/libraries. Show the intermediate placement before routing; current user instruction authorizes continuing placement and routing preparation. Historical P7 provenance uses the changed-input overlay in `archive/p7_baseline`, not rewritten old evidence.
- Keep STM32G4 (current G474), DRV8323R, 5010 360KV/AS5047P, and the user's existing 1:20 cycloidal reducer unless the user changes the requirement.
- PCBA target is six boards for under KRW200,000. Justified overruns may be discussed; this is not blanket spending authority. Do not promise first-spin success or add oversized components without calculations/evidence.
- AI-level intentions are not direct PWM/current commands. No physical motion, arming or purchases without the applicable explicit scope and validated local controls.
- Preserve dirty work and old design evidence. Current docs outrank historical instructions, but discrepancies with actual files must be reported and resolved, never hidden by editing claims.
- Current P7 PCB is A8.1-E9-J2-SOLDER: E9 topology retained, 118 footprints = 114 electrical features + 4 holes (not 114 purchased parts), 19 new features parked off-board, no routing. Check hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json for CAD provenance and docs/SESSION_CLOSE_P7.md plus Git history for deployment. Never infer placement or fabrication readiness from synchronization.
- The user explicitly approved J2 U/V/W direct solder pads. Do not restore MR60 from historical instructions. Read hardware/controller/docs/MOTOR_SOLDER_PADS.md. P7 preserves the other 117 footprints as today's scope, but the user explicitly allows moving existing components in the NEXT placement session. Preserve the mechanical datum and electrical/side constraints, not obsolete component coordinates. That P7 stop instruction is historical and superseded by the current PCB continuation request.
- Preserve the actual stm32G474.kicad_pro. Its former 40 netclass assignments are absent and patterns are empty; surviving class definitions do not apply themselves. Formally redefine and verify net assignments/rules before routing, not by blindly restoring an old .pro.
- IOC baseline PASS is not completed FOC, native CubeMX validation, or permission to drive a motor.
- KiCad CLI use is now authorized through the isolated read-only runner in hardware/power_guard/tools/run_kicad_isolated.ps1. Read hardware/power_guard/tools/KICAD_CLI_RECOVERY.md first: fresh/copied inputs, separate configuration/output directories, capture real exit code/stderr, bounded child timeout, and request scoped sandbox escape if HKCU access is denied. Do not repeat failing runs blindly or claim the historical null-write crash has been fully root-caused. Do not overwrite CAD/IOC files open in a GUI.

## Changes and documentation
Every material change needs the parent requirement, rationale/source/calculation, alternatives, cost impact, changed files, validation scope/result and remaining risk.
Update the domain owner document first, then decisions/history and current status/handoff. Follow docs/DOCUMENTATION_POLICY.md.
Use the existing documents; avoid creating duplicate top-level truth. Keep archives out of the default read path.
Commit/push and orders only when requested for the current scope.

## Read-only regression
From repo root:
- node hardware/controller/tools/validate_schematic_requirements.js
- node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
- node docs/check_docs.js

The IOC --strict check currently fails intentionally for unimplemented firmware gates. Do not remove gaps to obtain a green result; implement and validate the requirement first.
