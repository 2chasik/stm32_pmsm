> 보존 이력 — 2026-09-10 top-down 정리 이전 문서. 아래의 현재/다음/완료 표현은 과거 기준이며 실행 지시가 아니다. 원본 내용은 보존하고 상대 링크만 새 위치에 맞췄다.

# STM32G474 + DRV8323RS / 5010 360KV motor controller (Rev E7)

This directory is the canonical KiCad source. The matching STM32CubeMX configuration is [`../../firmware/stm32g474_foc/stm32g474.ioc`](../../../firmware/stm32g474_foc/stm32g474.ioc). Project-level status and the fabrication blockers are summarized in [`../../docs/PROJECT_STATUS.md`](../../../docs/PROJECT_STATUS.md).

## Design target
- Motor: 5010 360KV BLDC/PMSM (exact manufacturer still unknown)
- DC bus: 12 V bench bring-up, 24 V nominal / 25.2 V max normal input
- PWM: 20 kHz
- Phase current design target: 20 A continuous, 40 A short peak (must be thermally validated on the real PCB)
- Gate driver: DRV8323RS
- MOSFET: CSD18540Q5B, 60 V, project-local TI DNK footprint verified
- Current shunts: Bourns CRE2512-FZ-R002E-3, 2 mOhm, 3 W, 1%, 50 ppm/degC; CSA gain must be set to 10 V/V before PWM
- Detachable DC input: AMASS XT60PW-M30.G.Y, horizontal board male, KiCad pad 1=GND(-), pad 2=VMOT_RAW(+)
- Detachable motor output: AMASS MR60PW-M.G.B, horizontal board male, pads 1/2/3=PHASE_U/V/W
- CAN daisy chain: two JST GH 3-pin horizontal connectors, pins 1/2/3=CANH/CANL/GND

## Finalized CSD18540Q5B package mapping

- Q1-Q6 use `MotorDriver_Footprints:CSD18540Q5B_DNK`, a project-local footprint based on the TI SLPS488B recommended PCB pattern.
- Schematic logical pads map as `1=Gate`, `2=Drain`, `3=Source`; the package contacts are grouped as physical `4=Gate`, `5-8=Drain`, and `1-3=Source`.
- The copper pattern and paste apertures are documented in [`docs/CSD18540Q5B_FOOTPRINT.md`](../docs/CSD18540Q5B_FOOTPRINT.md).
- Final layout still requires switch-node, gate-loop, copper-current-density, thermal-via and assembly-voiding review.

## Finalized phase-current shunts

- R207-R209 use `MotorDriver_Footprints:CRE2512_R002_3W`, based on the Bourns CRE2512 R001-R004 recommended land pattern.
- The selected order code is `CRE2512-FZ-R002E-3` (LCSC `C840614`): 2 mOhm, 3 W at 70 degC, 1%, 50 ppm/degC, AEC-Q200.
- At 20 A the loss is 0.8 W. At 40 A it is 3.2 W, so 40 A remains a short-peak condition requiring measured PCB thermal validation.
- Pad 1 is the low-side MOSFET source / `SPx`; pad 2 is GND / `SNx`. High-current copper enters the outer pad edges and the matched Kelvin pair leaves the inner pad edges.
- DRV8323RS resets to 20 V/V. Firmware must select `CSA_GAIN=01b` (10 V/V), calibrate the CSA offsets, and verify the setting before enabling PWM. Details are in [`docs/CRE2512_SHUNT.md`](../docs/CRE2512_SHUNT.md).

## Sheets
- `stm32G474.kicad_sch`: MCU + DRV8323RS + buck + SWD + clock, plus VBUS ADC input on PC3/ADC1_IN9
- `power_stage.kicad_sch`: six MOSFET bridge, 3 shunts, gate resistors, local DC-link capacitors, motor connector
- `interfaces.kicad_sch`: TCAN3413, one JST GH CAN connector, 120-ohm optional termination, CAN ESD, and board-mounted AS5047P encoder with SPI + A/B/I outputs
- `power_input.kicad_sch`: input connector, Littelfuse 0463 30 A fuse, SMCJ28A TVS, input ceramics and bus-voltage divider

## Finalized detachable power input

- J5 uses AMASS `XT60PW-M30.G.Y` with `Connector_AMASS:AMASS_XT60PW-M_1x02_P7.20mm_Horizontal`.
- The connector is a right-angle board male, intended to mate with a cable-side XT60 female.
- The installed footprint marks pad 1 as `-` and pad 2 as `+`. J5 is therefore wired as `1=GND`, `2=VMOT_RAW`; this corrects the opposite numbering used by the previous generic connector.
- AMASS lists the series at 35 A maximum and 80 VDC. Actual worst-case DC-bus current, cable gauge, contact temperature and insertion clearance still require system validation.
- Selection, pad dimensions and layout requirements are documented in [`docs/XT60PW_INPUT.md`](../docs/XT60PW_INPUT.md).

## Added in Rev D: board indicators
- `D2 PWR_GREEN` + `R13 1k`: +3.3 V power indicator. No firmware/CubeMX setup is required.
- `D3 STATUS_GREEN` + `R14 1k`: MCU status/heartbeat indicator driven by `PC6`.
- STATUS LED is wired active-low: `PC6=HIGH -> LED OFF`, `PC6=LOW -> LED ON`.
- LED and resistor footprints are set to 0805 for easy inspection/rework.

### CubeMX setting for STATUS LED
The repository IOC already configures `PC6` as:
- GPIO mode: Output Push-Pull
- Pull: No pull
- Speed: Low
- Initial output level: High
- User label: `STATUS_LED`

## New protection / monitoring
- SMCJ28A across protected VMOT after fuse. This is transient suppression only.
- VBUS divider 150k/10k (x16 scale) + 10 nF to `VBUS_SENSE`; PC3/ADC1_IN9 is used.
- ESD2CANFD24 SOT-23 added on CANH/CANL; place it physically close to the CAN connector.
- AS5047P is powered from 3.3 V with local 100 nF + 1 uF decoupling; A/B/I use 100-ohm series damping.

## PCB-A2 mechanical and placement baseline

`stm32G474.kicad_pcb` contains the user-supplied 59 mm DXF outline, four PCD52/3.5 mm mounting holes, a motor-side AS5047P at the shaft center and all 95 schematic footprints. PCB-A2 keeps the STM32, CAN transceiver, service switches, SWD connector, tall connectors and capacitors on the lid side. Only the AS5047P, low-profile driver/MOSFET/shunt power island and low-profile passives remain on the motor side outside the protected shaft-center zone.

J5 power and the single J3 CAN connector face the straight chord; J3 is normal to that edge at 300 degrees. J2 MR60 uses the upper-right round perimeter at the motor-wire opening. Firmware upload/debug uses J1, a side-entry JST SH 1x5 SWD connector on the circular perimeter with `3V3/SWDIO/SWCLK/NRST/GND`; USB-C circuitry is not included.

The board is **not routed and is not fabrication-ready**. Exact coordinates, validation results and the remaining MCAD/thermal gates are in [`docs/PCB_LAYOUT_BASELINE.md`](../docs/PCB_LAYOUT_BASELINE.md). The source DXF is preserved in [`mechanical/pcb_outline_rev_a.dxf`](../mechanical/pcb_outline_rev_a.dxf).

Remaining gates are physical or system-level:

1. **Connector/enclosure clearance.** Check real MR60/XT60/JST parts or trusted STEP models against cover openings, mating travel and cable bend radius.
2. **Motor-side clearance.** Verify the U2/MOSFET/shunt/passive power island against the available 4.0 mm gap. RESET/BOOT are now 1.6 mm B3U-1000P parts on the lid side.
3. **Encoder magnet/mechanics.** Select a diametrically magnetized magnet and validate diameter, air gap, centering and field strength before fabrication.
4. **Thermal/current proof.** Define the motor-plate thermal interface and validate MOSFET, shunt, fuse, connector, copper and via temperatures at 20 A continuous and the allowed 40 A peak duration.
5. **Reverse-polarity, precharge/inrush and sustained regenerative braking.** Size these at system level for the final six-axis supply/distribution. A TVS is transient protection, not a braking-energy dump.

Exact footprint selection, mates, custom pad dimensions and official sources are in [`docs/FOOTPRINT_SELECTION.md`](../docs/FOOTPRINT_SELECTION.md).

## Bring-up
1. First power at 12 V with a current-limited bench supply (2-3 A limit).
2. Verify +3.3 V, MCU/SWD, DRV SPI and nFAULT before enabling PWM.
3. Verify gate waveforms with motor disconnected / controlled conditions.
4. Calibrate current offsets; start phase-current limits at ~2 A, then 5 A, 10 A.
5. Verify encoder direction/alignment and closed-loop current control.
6. Move to 24 V only after MOSFET, shunt and gate waveforms/temperatures are acceptable.

## DMA note
SPI DMA needs no schematic change. Prioritize PWM-synchronous ADC triggering/DMA for FOC; SPI1 TX/RX DMA can be enabled later in CubeMX/firmware.


## Rev E verification / corrections

This revision was re-audited against the STM32G474RE LQFP64 and DRV8323RS official pinouts.

Critical corrections from Rev D:
- STATUS_LED moved from PC8 (physical pin 40) to PC6 (physical pin 38).
- VBUS_SENSE moved from PC11 (physical pin 53) to PC3 (physical pin 11 / ADC12_IN9).
- STM32 VBAT and VDD pins corrected from +3.3VA to +3.3V. VDDA and VREF+ remain +3.3VA.
- SWD J1 repaired: pin 1 VTref/+3.3V, 2 SWDIO, 3 SWCLK, 4 NRST, 5 GND. Accidental PA4/PA5 connections removed.
- CAN ESD now shares CANH/CANL with the actual transceiver/connector bus.
- Encoder ESD moved electrically to connector-side RAW nets before the 100-ohm series resistors.

See [`docs/PINOUT_AUDIT.md`](../docs/PINOUT_AUDIT.md) for the complete pin mapping and remaining TBD items.

## Rev E3 schematic cleanup

- Added explicit no-connect markers to every intentionally unused STM32 pin.
- Removed five redundant/dangling SWD global labels; the existing local nets already connect J1 correctly.
- Added ERC power flags for +3.3V, +3.3VA, GND and VMOT.
- Fixed the TCAN3413 VCC power-symbol connection with an explicit junction.
- Re-annotated nonstandard symbolic references (`RG_GHA`, `J_MOTOR`, etc.) to numeric references so BOM/netlist export no longer reports annotation errors.
- Hid generated `#PWRxxx` references and reorganized long component values into readable block notes.
- KiCad 10.0.5 ERC now reports **0 errors**. [`docs/ERC_REPORT.json`](../docs/ERC_REPORT.json) contains the complete remaining warning list.

The remaining warnings are generated-library/footprint-table notices, off-grid endpoints inherited from the original generated schematic, and dangling-wire-end warnings. They were not blanket-excluded because doing so would hide useful cleanup work. `tools/verify_netlist.js` verifies 24 critical FOC, SPI, CAN, encoder, sensing and phase nets against an exported KiCad netlist.

- Encoder A/B stay on TIM2 CH1/CH2. For Z/index, PA15 hardware wiring is valid, but GPIO/EXTI is the simplest recommended firmware use; DMA is not required.

## Rev E4 linked-sheet cleanup

- `interfaces.kicad_sch`: encoder RC/series/ESD blocks were separated into readable A/B/Z rows. RAW labels remain on the connector side, and MCU labels remain after R303-R305. CAN termination stays DNP unless this PCB is at a bus end; STB retains a 10 kOhm default pull-down.
- `power_input.kicad_sch`: VMOT protection/decoupling now uses one visible post-fuse rail. R401/R402/C401 are visibly wired as a single VBUS_SENSE divider/filter node.
- `power_stage.kicad_sch`: the DC-link capacitors now share one visible VMOT rail, while the three phase legs and shunt-sense topology remain unchanged.
- All three child sheets were rendered after editing. The full hierarchical netlist still passes the 24 critical-net checks and ERC reports 0 errors.

## Rev E5 on-board AS5047P

- Replaced the external J4 encoder front end with a board-mounted AS5047P in TSSOP-14.
- Shared SPI1 with the DRV8323RS: PA5=SCK, PA6=MISO and PB5=MOSI. R307 adds 100-ohm series isolation between the AS5047P MISO output and the shared bus. Each device has its own chip select; AS5047P `ENC_CS` uses PA2 and has a 10 kOhm pull-up.
- Kept incremental feedback available: AS5047P A/B/I feed PA0/PA1/PA15 through 100-ohm series resistors.
- Wired 3.3-V mode per the datasheet: VDD and VDD3V3 together, 100 nF + 1 uF local bypass, TEST and GND tied to GND; U/V/W are intentionally unused.
- The hierarchical netlist passes 28 critical-net assertions, including both sides of R307 plus the encoder power, SPI, CS and ABI paths. ERC reports 0 errors and 0 warnings.

## ERC warning cleanup

- Synchronized the embedded PWR_FLAG, LED and generic connector definitions with the installed KiCad 10 libraries and corrected the obsolete R13/R14 footprint link.
- Put all electrical objects on the 50 mil connection grid and removed only redundant wire tails; the hierarchical netlist was unchanged by those geometry edits.
- Replaced local labels that collided with global SPI/VMOT labels with equivalent global labels.
- Connected D301 to the actual CANH/CANL bus; the previous isolated labels left the ESD device electrically separate from U3, J3 and R301.
- Added R307 = 100 Ohm between U4 MISO and the shared SPI1_MISO bus to separate the AS5047P tri-state output from the DRV8323RS open-drain SDO.
- KiCad 10.0.5 ERC now reports **0 errors and 0 warnings**. [`docs/ERC_REPORT.json`](../docs/ERC_REPORT.json) is the machine-readable result.

## Rev E6 detachable-input and design-direction audit

- Selected J5 as AMASS `XT60PW-M30.G.Y` and assigned the installed KiCad horizontal XT60PW-M footprint.
- Corrected the generic-symbol polarity mismatch before PCB work: J5 pad 1 is now GND/negative and pad 2 is VMOT_RAW/positive.
- Corrected the unidirectional SMCJ28A orientation so its cathode is on VMOT and its anode is on GND; the previous orientation would have forward-conducted from VMOT to GND.
- Added J5 polarity to the critical-net verifier and documented the connector/mechanical requirements.
- Re-audited the full schematic, IOC and BOM against the original 12 V bring-up / 24 V FOC-controller direction. The architecture is aligned, but unresolved production parts and 42 remaining empty footprints still block formal PCB placement/routing.

## Rev E7 production footprint selection

- Selected J2 as detachable AMASS `MR60PW-M.G.B`; verified `1/2/3=PHASE_U/V/W` and created the project-local manufacturer-drawing footprint.
- Rev E7 initially selected J1 JST SH SWD; PCB-A1 temporarily used a vertical header. PCB-A2 restores the side-entry JST SH footprint at the circular perimeter while preserving the same five SWD nets, and removes the unused parallel J4 CAN port.
- Selected four Panasonic `EEHZV1H121P` 120 uF/50 V hybrid capacitors for 480 uF nominal DC-link bulk capacitance.
- Selected Littelfuse `0463030.ER`, ECS `ECS-080-8-33AQ-JEN-TR3`, Vishay `IHLP2525CZER220M51`, Diodes `B260A-13-F`, Murata `BLM18AG601SN1D` and production package rules for all remaining parts. PCB-A1 supersedes the initial TL3301 switch choice with lid-side Omron B3U-1000P parts.
- The hierarchical BOM now contains 96 components with 0 empty footprint links. All 96 links resolve to either project-local or installed KiCad footprint files.
- KiCad 10.0.5 ERC reports 0 errors and 0 warnings; 32 critical nets pass, including MR60 phase order, both CAN ports and all four polarized bulk capacitors.
- PCB outline/mechanical datum and initial placement may now begin. Fabrication release still requires the physical, thermal and six-axis protection gates listed above.

## PCB-A1 corrected mechanical baseline and placement

- Imported the user Fusion 360 DXF as a closed 59 mm-class Edge.Cuts outline with the original straight chord.
- Added four board-only NPTH Ø3.5 mm holes on PCD52 and fixed U4/AS5047P to the motor-shaft center on the bottom side.
- Created a 4-layer, 1.6 mm PCB and loaded all 96 Rev E7 footprints with all 100 nets preserved.
- Corrected PCB-A0's mechanical interpretation: J5/J3/J4 now face the straight chord, J2 uses the upper-right round perimeter, and STM32/CAN/RESET/BOOT moved to the lid side.
- Replaced J1's horizontal JST-SH footprint with a compact vertical 1.27 mm 1x5 SWD header and replaced both TL3301 switches with lid-side Omron B3U-1000P parts.
- Kept only AS5047P, DRV8323RS, the six low-profile MOSFETs, shunts and low-profile passives on the motor side; the 12 x 12 mm shaft-center exclusion remains.
- KiCad 10.0.5 embedded-Python validation reports one closed outline, correct holes/axis, 96 footprints, 100 nets, no same-side courtyard collisions at 0.25 mm and no through-hole/underside component collisions.
- Routing, copper zones, stack-up/current-density calculation, 3D assembly proof and DRC remain open. See [`docs/PCB_LAYOUT_BASELINE.md`](../docs/PCB_LAYOUT_BASELINE.md).

## PCB-A2 single-CAN and cleaned placement

- Removed electrically redundant CAN pass-through J4 from `interfaces.kicad_sch`, the PCB and the critical-net verifier. J3 remains `1/2/3=CANH/CANL/GND` with D301 protection and optional R301 termination.
- Corrected J3 from the skewed PCB-A1 angle to 300 degrees, exactly normal to the straight chord.
- Replaced the temporary vertical SWD header with side-entry JST SH `SM05B-SRSS-TB` and moved J1 to the circular perimeter.
- Reorganized the lid side into service/control, MCU, CAN and DC-link/input zones; unified bulk-cap polarity orientation and reduced silkscreen clutter.
- Kept the motor-side AS5047P axis exclusion, gate driver, six-MOSFET power island and three shunts in an ordered low-profile arrangement.
- Embedded-Python validation reports 95 schematic footprints, 100 nets, one closed outline, correct PCD52 holes, 0.25 mm same-side clearance and zero reported placement violations.
- The PCB remains unrouted and is not fabrication-ready.

## PCB-A6.1 interface cleanup and routing checkpoint

- Kept the PCB-A5 rotated mechanical datum and validated power/HSE/ADC/buck relative placement.
- Moved J1 to the upper-right circular edge with its side-entry housing facing outward.
- Aligned D3 STATUS and D2 PWR LEDs together on the lid side.
- The canonical `stm32G474.kicad_pcb` remains an unrouted placement baseline with 95 schematic footprints, 4 board-only holes and 100 nets.
- A separate local A7 checkpoint contains 34 verified gate/commutation/source-to-shunt topology tracks, but it is incomplete and intentionally not the canonical board.

