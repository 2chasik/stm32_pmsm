# Rev E Verification Report

## Scope

The generated schematics were re-audited at the net/pin level after the PC8/PC6 issue was reported. The audit compared the MCU and gate-driver pin assignment against the official STM32G474RE LQFP64 and DRV8323RS pinouts and then programmatically parsed the KiCad schematic connectivity.

## Critical Rev D errors found and fixed

1. STATUS_LED was physically connected to PC8 (pin 40), not PC6. Fixed to PC6 (pin 38).
2. VBUS_SENSE was physically connected to PC11 (pin 53), not PC3. Fixed to PC3 (pin 11 / ADC12_IN9).
3. MCU VBAT and all VDD pins had been incorrectly attached to +3.3VA. Fixed to +3.3V. VREF+ and VDDA intentionally remain on +3.3VA.
4. SWD connector J1 had accidental PA4/DRV_CS and PA5/SPI1_SCK connections on pins 4 and 5; pins 1-3 were not properly connected. Fixed to 1=VTref/+3.3V, 2=SWDIO, 3=SWCLK, 4=NRST, 5=GND.
5. CAN ESD device labels were not electrically tied to the actual CANH/CANL bus. Fixed by putting the real bus on the CANH/CANL global nets.
6. Encoder ESD devices were electrically on the MCU side of the series resistors. Reworked to connector-side ENC_A_RAW / ENC_B_RAW / ENC_Z_RAW nets so the ESD path is at the connector side.

## Connectivity checks that passed after correction

- STM32 current inputs: PC0=CUR_U, PC1=CUR_V, PC2=CUR_W.
- STM32 bus voltage: PC3=VBUS_SENSE.
- PWM: PA8/PA7 = U high/low, PA9/PB0 = V high/low, PA10/PB1 = W high/low.
- DRV SPI: PA4=nSCS, PA5=SCLK, PA6=SDO/MISO, PB5=SDI/MOSI.
- DRV control: PC4=ENABLE, PC5=nFAULT.
- Encoder: PA0=A, PA1=B, PA15=Z.
- CAN: PB12=FDCAN2_RX, PB13=FDCAN2_TX; TCAN3413 bus pins reach J_CAN and ESD.
- SWD connector nets verified pin-by-pin.
- DRV8323RS pins 1-49 (including synthetic EP pin) checked against the intended nets.
- Power stage topology checked: each high-side drain goes to VMOT, half-bridge midpoint goes to PHASE_U/V/W, each low-side source goes through its 2 mOhm shunt to GND, and SPx/SNx sense the shunt endpoints.
- Power input checked: J_PWR_IN -> fuse -> VMOT, VBUS divider to VBUS_SENSE, input GND path present.
- Parenthesis/string syntax and duplicate UUID checks passed for all four .kicad_sch files.

## Not yet safe to call fabrication-final

The schematic logic is corrected and KiCad 10 CLI ERC/netlist checks have been executed, but the board should not be sent to fabrication yet. The exact CSD18540Q5B multi-pad footprint/pin mapping, shunt part/footprint, high-current connectors, bulk capacitor, fuse, and HSE crystal/load-cap values remain final-selection items. PCB DRC and physical/thermal review remain pending because no finalized PCB is included here.

## Encoder Z note

A/B should use TIM2 Encoder Mode. The Z/index wire can stay on PA15; using PA15 as GPIO/EXTI for the once-per-revolution index is a straightforward implementation and does not require DMA. If the TIM2 hardware index/ETR feature is deliberately used instead, configure that explicitly in CubeMX and test the index behavior.


## Rev E2 parser fix
- KiCad global-label shape `power_in` was invalid in the generated root schematic.
- Replaced the two affected global labels (`+3.3V`, `GND`) with valid `passive` shapes.
- This change affects label graphical/electrical type only; the net names and connectivity are unchanged.

## Rev E3 ERC and readability correction

KiCad 10.0.5 CLI was located and used for a real hierarchical ERC and SVG render of all four sheets.

Corrections:

1. Added no-connect markers to all 24 deliberately unused STM32G474 pins.
2. Removed five redundant dangling SWD global labels. J1 remains connected by its original local nets and the netlist still resolves pins 1-5 as +3.3V, SWDIO, SWCLK, NRST and GND.
3. Added ERC power flags to +3.3V, +3.3VA, GND and VMOT.
4. Added an explicit junction where the TCAN3413 VCC power symbol lands on the VCC wire.
5. Hid generated power-symbol references and long repeated values that obscured the circuit. Repeated gate-resistor, MOSFET, encoder-filter and divider values are now shown as separate readable notes.
6. Replaced nonstandard symbolic references with valid numeric annotations (for example J2-J5, R201-R209, R301-R305 and R401-R402). Netlist export no longer emits the annotation-error warning.
7. Added [`ERC_REPORT.json`](ERC_REPORT.json) as the machine-readable final ERC result and `../tools/verify_netlist.js` to check 24 critical nets.

Final ERC summary:

- Errors: 0
- Warnings: 417
  - 189 symbol-library lookup warnings caused by the CLI user-library environment
  - 105 off-grid endpoint warnings inherited from the originally generated coordinates
  - 76 unconnected wire-end warnings retained because bulk removal changed the generated netlist
  - 46 footprint-library lookup warnings; several production footprints are also intentionally TBD
  - 1 local/global label-name warning

The warnings were intentionally not suppressed. This schematic is now free of ERC errors, but it is still **not fabrication-final** until the CSD18540Q5B DNK land pattern/pin grouping, shunts, high-current connectors, bulk capacitor, fuse and crystal are selected and verified.

## Rev E4 child-sheet functional/layout pass

The three linked child sheets were opened, rendered, and checked as independent drawings as well as through the root hierarchy.

- `interfaces.kicad_sch`: separated the encoder A/B/Z series-resistor and optional-capacitor channels; retained connector-side RAW nets; moved ESD labels beside the devices; confirmed R301 is between CANH/CANL, D301 is on CANH/CANL/GND, and R302 holds TCAN3413 STB low by default.
- `power_input.kicad_sch`: replaced repeated pin labels with an explicit protected-VMOT rail; explicitly wired R401/R402/C401 as one VBUS_SENSE divider/filter node; kept the TVS and input capacitors after F1.
- `power_stage.kicad_sch`: replaced three repeated VMOT labels with one explicit bus feeding the three local DC-link capacitors; retained all three half bridges, gate resistors, shunts, Kelvin-sense nets, and J2 phase outputs.
- Rendered all three sheets after editing and visually checked that functional blocks and design notes no longer obscure their associated wiring.
- Exported the complete hierarchical netlist and passed all 24 critical-net assertions.

Final Rev E4 ERC summary:

- Errors: 0
- Warnings: 425
  - 189 symbol-library lookup warnings from the isolated CLI user-library environment
  - 113 off-grid endpoint warnings inherited from generated/nonstandard coordinates
  - 76 unconnected wire-end warnings in the hand-generated schematic geometry
  - 46 footprint-library/TBD-footprint warnings
  - 1 local/global label-name warning

These warnings remain visible rather than being blanket-excluded. The exported netlist is the functional-connectivity check; fabrication still requires resolving all TBD footprints and a PCB-level DRC/physical review.

## Rev E5 board-mounted AS5047P pass

- Removed the external J4 encoder interface and added U4 AS5047P (TSSOP-14) directly on the controller PCB.
- Confirmed the shared SPI1 net includes U1/STM32, U2/DRV8323RS and U4/AS5047P on SCK, MISO and MOSI.
- Confirmed independent chip selects: DRV_CS remains PA4; ENC_CS is PA2 with a 10 kOhm pull-up.
- Confirmed U4 A/B/I pass through R303/R304/R305 to PA0/PA1/PA15.
- Confirmed U4 pins 11/12 and C303/C304 are on +3.3V; pins 5/13 and both bypass capacitors are on GND.
- Marked U/V/W outputs intentionally unconnected and changed MISO's ERC electrical type to tri-state for the shared SPI bus.
- KiCad hierarchical netlist export passes all 27 critical-net assertions.
- Final ERC: 0 errors, 409 warnings. Remaining warnings are library/footprint environment notices, inherited generated off-grid/dangling geometry, four same-name local/global labels, two isolated-label notices, and one shared-bus pin-type warning; none indicates a missing encoder connection.
