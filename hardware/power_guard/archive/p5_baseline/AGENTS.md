# Repository working agreement

This repository is one part of a user-built AI-assisted physical robot arm. Read top-down:
1. README.md
2. docs/PROJECT_CHARTER.md
3. docs/PROJECT_STATUS.md and docs/HANDOFF.md
4. Only the domain requirements/review needed for the current task.

## Constraints and truth
- Keep STM32G4 (current G474), DRV8323R, 5010 360KV/AS5047P, and the user's existing 1:20 cycloidal reducer unless the user changes the requirement.
- PCBA target is six boards for under KRW200,000. Justified overruns may be discussed; this is not blanket spending authority. Do not promise first-spin success or add oversized components without calculations/evidence.
- AI-level intentions are not direct PWM/current commands. No physical motion, arming or purchases without the applicable explicit scope and validated local controls.
- Preserve dirty work and old design evidence. Current docs outrank historical instructions, but discrepancies with actual files must be reported and resolved, never hidden by editing claims.
- E9 schematic and A6.1 PCB are not synchronized. IOC baseline PASS is not completed FOC, native CubeMX validation, or permission to drive a motor.
- KiCad CLI use is now authorized through the isolated read-only runner in hardware/power_guard/tools/run_kicad_isolated.ps1. Read tools/KICAD_CLI_RECOVERY.md first: fresh/copied inputs, separate configuration/output directories, capture real exit code/stderr, bounded child timeout, and request scoped sandbox escape if HKCU access is denied. Do not repeat failing runs blindly or claim the historical null-write crash has been fully root-caused. Do not overwrite CAD/IOC files open in a GUI.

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
