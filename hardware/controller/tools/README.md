# Schematic verification tools

Run these commands from `hardware/controller` after saving the KiCad project.

## Critical-net verification

Export the complete hierarchical netlist and verify the expected FOC, SPI, CAN, encoder, sensing and phase connections:

```powershell
& 'C:\Program Files\KiCad\10.0\bin\kicad-cli.exe' sch export netlist --output '_review\project.net' 'stm32G474.kicad_sch'
node 'tools\verify_netlist.js' '_review\project.net'
```

The current expected result is `PASS: 27 critical nets verified.`

## ERC

```powershell
& 'C:\Program Files\KiCad\10.0\bin\kicad-cli.exe' sch erc --format json --output '_review\erc.json' 'stm32G474.kicad_sch'
```

The `_review` directory is ignored by Git. Review new warnings rather than suppressing the full warning class.

## Layout cleanup helper

`clean_schematic_layout.js` rewrites the schematic files passed on the command line. Commit or back up the design first and review the complete diff afterward.

## SVG preview helper

`render_svg.js` converts exported SVG files to PNG and requires the optional Node.js package `sharp`. This dependency is not needed for electrical verification.
