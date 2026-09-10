# E9 검증 경계 — 2026-09-10

382개 회로 정적 assertion,231개 IOC assertion 및 오류주입7개를 통과했다. **새 native KiCad ERC/렌더·CubeMX 생성·빌드·실기 검증은 미실행**이다. 기존488개 핀의 넷/위치와 배치 UUID는 보존했다. [E9 근거·남은 항목](ELECTRICAL_FIXES_E9.md). 아래 E8 및 이전 보고서는 이력이다.

# E8 verification boundary — 2026-09-10

The ERC 0/0 results below belong to earlier schematics. **E8 has not been checked by a new KiCad ERC run.** E8 static connectivity/pad checks and remaining release gates are recorded in [SCHEMATIC_REVIEW_2026-09-10.md](SCHEMATIC_REVIEW_2026-09-10.md). Do not reuse `ERC_REPORT.json` as an E8 approval.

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

The schematic logic is corrected and KiCad 10 CLI ERC/netlist checks have been executed, but the board should not be sent to fabrication yet. At the time of this Rev E audit, the CSD18540Q5B multi-pad footprint/pin mapping and phase shunt selection were still open; the post-Rev E5 passes below resolve those two items. High-current connectors, bulk capacitor, fuse, and HSE crystal/load-cap values remain final-selection items. PCB DRC and physical/thermal review remain pending because no finalized PCB is included here.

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

The warnings were intentionally not suppressed. At this Rev E3 checkpoint the schematic was free of ERC errors, while the CSD18540Q5B DNK land pattern/pin grouping and the other production parts were still open. The post-Rev E5 passes below resolve the MOSFET package mapping and shunt selection; high-current connectors, bulk capacitor, fuse and crystal remain before fabrication.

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

## Post-Rev E5 CSD18540Q5B DNK footprint pass

- Added project-local footprint `MotorDriver_Footprints:CSD18540Q5B_DNK` from the TI `SLPS488B` recommended PCB pattern and assigned it to Q1-Q6.
- Confirmed grouped mapping from the existing schematic symbol: logical pad 1 is physical gate pin 4, logical pad 2 is physical drain pins 5-8, and logical pad 3 is physical source pins 1-3.
- Rendered the footprint with KiCad 10.0.5 and visually checked the asymmetric source/gate and drain lands plus divided paste apertures.
- Re-exported the complete hierarchical netlist and passed all 27 critical-net assertions.
- ERC remains at 0 errors. On this workstation it reports 199 warnings: 105 off-grid endpoints, 76 unconnected wire ends, 9 library-symbol mismatches, 4 same-name local/global labels, 2 unrelated 0805 footprint-link warnings, 2 isolated labels and 1 shared-bus pin-type warning.
- The MOSFET package mapping blocker is resolved. PCB-level gate-loop, switch-node, current-density, thermal-via and solder-voiding review is still required after placement.

## Post-Rev E5 CRE2512 phase-shunt selection

- Selected Bourns `CRE2512-FZ-R002E-3` for R207-R209: 2 mOhm, 3 W at 70 degC, 1%, 50 ppm/degC, AEC-Q200, LCSC `C840614`.
- Added `MotorDriver_Footprints:CRE2512_R002_3W` from the Bourns CRE2512 R001-R004 recommended land pattern: 3.10 x 4.00 mm pads, 1.30 mm copper gap and +/-2.20 mm pad centers.
- Confirmed the existing net mapping is unchanged: R207/R208/R209 pad 1 is SPA/SPB/SPC and the low-side MOSFET source; pad 2 is GND together with SNA/SNB/SNC.
- Calculated 0.8 W at the 20 A continuous target and 3.2 W at the 40 A short peak. The continuous point is 26.7% of nominal rating; the short-peak temperature and duration still require measurement on the finished PCB.
- With 3.3 V VREF and 10 V/V gain, +/-40 A maps to approximately 0.85 V to 2.45 V. Firmware must override the 20 V/V reset default with `CSA_GAIN=01b`, calibrate offsets and verify the register before PWM.
- The 0.25 V minimum sense-OCP threshold corresponds to 125 A with 2 mOhm, so the intended 40 A limit remains a firmware/ADC control limit; the MOSFET VDS monitor is the fast fault path.
- PCB release still requires Kelvin pickup from the inner pad edges, high-current copper entering the outer edges, matched phase geometry, and measured shunt/PCB temperature.
- Rendered `CRE2512_R002_3W` with KiCad 10.0.5 and visually checked the two 3.10 x 4.00 mm lands, 1.30 mm center gap, body outline and courtyard.
- Re-exported the complete hierarchical netlist and passed all 27 critical-net assertions. The exported BOM fields contain the exact MPN, project-local footprint and Bourns datasheet for R207-R209.
- ERC remains at 0 errors and the same 199 warnings as the previous pass. No warning references CRE2512, R207-R209 or the project-local footprint library.

## Post-Rev E5 ERC warning cleanup

- Synchronized the embedded PWR_FLAG, LED, Conn_01x02 and Conn_01x03 definitions with the installed KiCad 10.0.5 libraries. J5's VMOT_RAW and GND attachments were moved to the synchronized connector pin positions.
- Replaced the invalid R13/R14 `R_0805_2012Metric_P0.95mm_HandSolder` link with the installed `R_0805_2012Metric_Pad1.20x1.40mm_HandSolder` footprint.
- Snapped schematic symbols, labels, junctions and wires to the 1.27 mm connection grid, then shortened 72 redundant wire tails and removed four zero-purpose tails. Netlist comparison before and after geometry cleanup differed only by the export timestamp.
- Converted same-name local SPI1_SCK/SPI1_MISO/SPI1_MOSI/VMOT labels to global labels without changing their electrical net membership.
- Connected D301 pins 1/2 to the real CANH/CANL nets. Final CANH/CANL membership is D301 + J3 + R301 + U3.
- Added R307 = 100 Ohm between U4 pin 3 and SPI1_MISO. This separates the AS5047P tri-state output from U2's open-drain SDO and removes the output-type conflict without an ERC exclusion.
- The updated verifier checks 28 critical nets, including `SPI1_MISO` on the bus side of R307 and `Net-(U4-MISO)` on the sensor side.
- Final KiCad 10.0.5 ERC: **0 errors, 0 warnings**.

## Rev E6 detachable power input and design-direction audit

- Selected board-side AMASS `XT60PW-M30.G.Y` and assigned `Connector_AMASS:AMASS_XT60PW-M_1x02_P7.20mm_Horizontal` to J5. The cable side must use the mating female connector so the energized source contacts are recessed.
- Corrected the pre-existing connector-to-footprint polarity mismatch. The verified mapping is `J5.1=GND(-)` and `J5.2=VMOT_RAW(+)`.
- Corrected the pre-existing unidirectional SMCJ28A orientation. The verified mapping is `D_TVS1.1(K)=VMOT` and `D_TVS1.2(A)=GND`; the previous direction would have forward-biased the TVS on normal positive input.
- Audited the four hierarchical sheets, CubeMX IOC, hierarchical BOM, installed KiCad footprints and primary component data against the original STM32G474RE + DRV8323RS, three-shunt FOC, on-board AS5047P, CAN FD, 12 V bring-up then 24 V/25.2 V design direction. The architecture remains consistent with that direction.
- KiCad 10.0.5 final ERC: **0 errors, 0 warnings**. The complete hierarchical netlist passes **30 critical-net assertions**, including J5 and TVS pin polarity.
- The hierarchical BOM contains 92 component rows and 42 rows with no assigned footprint after J5 was resolved. All four hierarchical sheets were exported to SVG and visually reviewed.
- This is a schematic-structure checkpoint, not PCB-release readiness. J2/J3/J1, C_BUS1, F1, the crystal network, buck-power parts, remaining passives, exact U1/U2/U3 orderable metadata, inrush/reverse-polarity/regeneration handling and the AS5047P mechanical datum remain PCB-entry blockers. J2 is the next component-selection task.

## Rev E7 complete footprint-selection pass

- Compared the design lineage with `sirojudinMunir/stm32-FOC` and `sirojudinMunir/3D-printed-cycloidal-actuator`. The original uses STM32F405 + DRV8302 and three solder pads for the motor phases. The current STM32G474 + DRV8323RS board retains the compact integrated-actuator direction but uses a detachable MR60 connector for serviceability.
- Selected AMASS `MR60PW-M.G.B` for J2 and created `MotorDriver_Footprints:AMASS_MR60PW-M_1x03_Horizontal` from the manufacturer PCB drawing. Electrical pads are `1/2/3=PHASE_U/V/W`; the two retention slots are unnumbered plated mechanical pads and cannot acquire a phase net.
- Added J4 so J3/J4 form JST GH CAN IN/OUT ports. Verified both connectors as `1=CANH`, `2=CANL`, `3=GND` with ESD and optional termination on the shared bus.

## PCB-A2 interface supersession

- The earlier dual-connector CAN decision above is historical. PCB-A2 removes the unused parallel J4 branch from the schematic, PCB and critical-net verifier.
- J3 remains the single protected CAN connector with `1=CANH`, `2=CANL`, `3=GND`; R301 remains an optional physical-bus-end termination.
- J1 is now the side-entry JST SH 5-pin SWD connector on the circular perimeter rather than the temporary PCB-A1 vertical header.
- Placement validation reports 95 schematic footprints, 100 nets, one closed outline and zero courtyard/through-pad/edge errors at the placement stage.
- Selected JST SH for J1 SWD, Littelfuse `0463030.ER` for F1, ECS `ECS-080-8-33AQ-JEN-TR3` for Y1, Vishay `IHLP2525CZER220M51` for L1, `B260A-13-F` for D1, `BLM18AG601SN1D` for FB1 and `TL3301NF160QG` for SW1/SW2.
- Replaced the single unspecified 470 uF DC-link part with four Panasonic `EEHZV1H121P` 120 uF/50 V hybrid capacitors. Verified `C_BUS1/4/5/6.1=VMOT` and `.2=GND`; nominal total is 480 uF.
- Assigned production footprints to every remaining general passive and populated exact orderable metadata for U1/U2/U3/U4 and the critical power/clock parts.
- Parsed the complete hierarchical netlist: 96 BOM components, 0 empty footprint links. `tools/verify_footprints.js` resolves all 96 links to project-local or installed KiCad footprint files.
- `tools/verify_netlist.js` passes 32 critical-net assertions, including the MR60 phase order, both CAN ports, XT60 and TVS polarity, and all four bulk capacitors.
- KiCad 10.0.5 ERC reports **0 errors and 0 warnings**. All three new local footprints parse with `kicad-cli fp upgrade`; the full local library exports to SVG successfully.
- Exported and rendered all four schematic sheets. A first-pass overlap between the newly added bulk bank and the phase-A symbols was corrected, the obsolete “J2 footprint TBD” note was removed, and the final power-stage sheet was visually rechecked.
- Result: PCB outline, mechanical datum and initial placement may begin. Fabrication release remains blocked by enclosure/sample clearance, AS5047P magnet geometry, 20 A thermal/current-density proof and six-axis reverse-polarity/inrush/regeneration decisions.

## PCB-A3 power-loop placement verification

- Preserved the PCB-A2 outline, four PCD52 holes, shaft datum and J1/J2/J3/J5 mechanical placements.
- Rebuilt all three half-bridge cells around the actual CSD18540Q5B pad orientation. QH-source to QL-drain is 2.453 mm on U/V/W; gate-resistor to gate is 3.303~3.825 mm; QL-source to shunt pad 1 is 3.965~4.163 mm.
- Reoriented R207~R209 so pad 1 faces the low-side source and kept SPx as a dedicated Kelvin routing target.
- Placed C14/C16/C17/C18/C20/C21 on U2's side and checked them against their exact VM, CPH/CPL, VCP, DVDD, VIN and CB/SW pads.
- Added placement contracts for U1 bypass, current-sense RC, oscillator load parts, CAN bypass/ESD/termination and J5-fuse-bulk input paths.
- Final automated result: 95 schematic footprints, 100 nets, 4 board-only mounting holes, one closed outline, 0.25 mm same-side clearance, zero edge/through-pad/courtyard errors and zero electrical-distance errors.
- PCB-A3 remains unrouted. Fabrication is still blocked by routing/zones/vias, DRC, thermal/current-density proof and Fusion assembly verification.

## PCB-A4 low-noise local-placement verification

- Preserved the PCB-A3 half-bridge cells, Fusion outline, four PCD52 holes, shaft datum, single CAN and side-entry SWD interfaces.
- Moved U1 and fixed Y1/R1/C11/C12, C13, C1-C9/FB1, the three current-sense RC pairs and VBUS filter/divider at their responsible MCU pads.
- HSE pad-center results are U1-to-Y1 5.074 mm, U1-to-R1 2.665 mm, R1-to-Y1 3.379 mm and load-cap-to-Y1 4.509/4.616 mm.
- Replaced the oversized IHLP2525/SMA buck parts with Coilcraft `LPS4018-223MRC` and Nexperia `SS2FH6`; updated both schematic and PCB metadata/footprints.
- Buck pad-center results are U2-SW-to-L1 8.952 mm, U2-SW-to-D1 7.627 mm, L1-to-D1 2.749 mm and L1-output-to-C5/C22 2.536/4.018 mm.
- `validate_pcb_a4.py` passes 95 schematic footprints, 100 nets, 4 mounting holes, one closed outline, 0.25 mm physical clearance and 66 electrical placement contracts with zero errors.
- PCB-A4 remains unrouted. The C5/C22 and D1 ground connections require adjacent via pairs/clusters during routing, and Fusion must confirm the local 4 mm motor-side clearance for L1/D1/TVS before fabrication.

## PCB-A5 rotated-mechanical-datum verification

- Imported the user's `pcb_rotate.dxf`, which is the same R29.5 mm/chord profile rigidly rotated by 30 degrees about the shaft center.
- Rigidly rotated the complete PCB-A4 placement, board-only holes and drawing datum so all electrical relative placement is preserved.
- The new straight chord is vertical at DXF X=-22.5 mm; four Ø3.5 mm mounting holes are at `(±18.384776, ±18.384776)` mm.
- J3 CAN and J5 power connector housings face the new straight cut. J1 SWD and J2 motor remain on the circular perimeter.
- C14 was shifted 0.10 mm away from C16 to restore the 0.25 mm courtyard margin after coordinate rounding; its VM bypass metric improved slightly from 2.063 to 2.057 mm.
- `validate_pcb_a5.py` passes 95 schematic footprints, 100 nets, 4 rotated mounting holes, one closed outline, 0.25 mm physical clearance and all 66 electrical placement contracts with zero errors.
