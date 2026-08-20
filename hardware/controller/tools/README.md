# Schematic verification tools

Run these commands from `hardware/controller` after saving the KiCad project.

## Critical-net verification

Export the complete hierarchical netlist and verify the expected FOC, SPI, CAN, encoder, sensing and phase connections:

```powershell
& 'C:\Program Files\KiCad\10.0\bin\kicad-cli.exe' sch export netlist --output '_review\project.net' 'stm32G474.kicad_sch'
node 'tools\verify_netlist.js' '_review\project.net'
```

The current expected result is `PASS: 32 critical nets verified.` The AS5047P MISO output is checked on the sensor side of R307, while the shared `SPI1_MISO` bus is checked on the other side. The verifier also asserts:

- XT60PW polarity: `J5.1=GND`, `J5.2=VMOT_RAW`.
- Unidirectional TVS polarity: `D_TVS1.1/K=VMOT`, `D_TVS1.2/A=GND`.
- MR60 phase order: `J2.1=PHASE_U`, `J2.2=PHASE_V`, `J2.3=PHASE_W`.
- Both CAN connectors: J3/J4 pins 1/2/3 are CANH/CANL/GND.
- All four 120 uF bulk capacitors: pin 1 is VMOT and pin 2 is GND.

## Footprint completeness

Verify that every BOM component has a footprint link and that both project-local and installed KiCad footprint files exist:

```powershell
node 'tools\verify_footprints.js' '_review\project.net' 'D:\Program Files\KiCad\10.0\share\kicad\footprints'
```

The current expected result is `PASS: 96 components have assigned, resolvable footprints.`

## ERC

```powershell
& 'C:\Program Files\KiCad\10.0\bin\kicad-cli.exe' sch erc --format json --output '_review\erc.json' 'stm32G474.kicad_sch'
```

The `_review` directory is ignored by Git. Review new warnings rather than suppressing the full warning class.

## Layout cleanup helper

`clean_schematic_layout.js` rewrites the schematic files passed on the command line. Commit or back up the design first and review the complete diff afterward.

## SVG preview helper

`render_svg.js` converts exported SVG files to PNG and requires the optional Node.js package `sharp`. This dependency is not needed for electrical verification.
