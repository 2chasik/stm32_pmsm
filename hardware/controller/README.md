# STM32G474 + DRV8323RS / 5010 360KV motor controller (Rev E5)

This directory is the canonical KiCad source. The matching STM32CubeMX configuration is [`../../firmware/stm32g474_foc/stm32g474.ioc`](../../firmware/stm32g474_foc/stm32g474.ioc). Project-level status and the fabrication blockers are summarized in [`../../docs/PROJECT_STATUS.md`](../../docs/PROJECT_STATUS.md).

## Design target
- Motor: 5010 360KV BLDC/PMSM (exact manufacturer still unknown)
- DC bus: 12 V bench bring-up, 24 V nominal / 25.2 V max normal input
- PWM: 20 kHz
- Phase current design target: 20 A continuous, 40 A short peak (must be thermally validated on the real PCB)
- Gate driver: DRV8323RS
- MOSFET candidate: CSD18540Q5B, 60 V
- Current shunts: 2 mOhm, >=3 W, 2512 low-TCR; CSA gain start at 10 V/V

## Sheets
- `stm32G474.kicad_sch`: MCU + DRV8323RS + buck + SWD + clock, plus VBUS ADC input on PC3/ADC1_IN9
- `power_stage.kicad_sch`: six MOSFET bridge, 3 shunts, gate resistors, local DC-link capacitors, motor connector
- `interfaces.kicad_sch`: TCAN3413, 120-ohm optional termination, CAN ESD, and board-mounted AS5047P encoder with SPI + A/B/I outputs
- `power_input.kicad_sch`: input connector, 30 A fuse placeholder, SMCJ28A TVS, input ceramics and bus-voltage divider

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

## Intentionally NOT finalized yet
1. **CSD18540Q5B exact PCB land pattern / pin grouping.** The schematic still uses a 3-pin placeholder and the footprint remains blank. Before PCB layout, make/verify the TI DNK 5x6 SON footprint and grouped source/drain pad mapping against the TI package drawing.
2. **High-current power and motor connector footprints.** Mechanical connector choice depends on cable gauge, assembly style and target current. Use keyed / touch-safe connectors with sufficient current rating.
3. **Bulk 470 uF / 50 V exact capacitor part and footprint.** Select by ripple current, ESR, height and JLC availability.
4. **Encoder magnet/mechanics.** Select a diametrically magnetized magnet and validate its diameter, air gap, centering, and field strength against the AS5047P datasheet before PCB fabrication.
5. **Reverse-polarity, precharge/inrush and sustained regenerative braking.** These should be sized at system level for the final six-axis supply/distribution once the power supply/battery, harness, arm inertia and deceleration requirements are known. A TVS must not be used as a braking-energy dump.
6. **Fuse exact part.** `F1=30A SLOW/TBD` is a design placeholder, not a final protection rating. Coordinate it with the cable, connector and supply fault current.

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

See [`docs/PINOUT_AUDIT.md`](docs/PINOUT_AUDIT.md) for the complete pin mapping and remaining TBD items.

## Rev E3 schematic cleanup

- Added explicit no-connect markers to every intentionally unused STM32 pin.
- Removed five redundant/dangling SWD global labels; the existing local nets already connect J1 correctly.
- Added ERC power flags for +3.3V, +3.3VA, GND and VMOT.
- Fixed the TCAN3413 VCC power-symbol connection with an explicit junction.
- Re-annotated nonstandard symbolic references (`RG_GHA`, `J_MOTOR`, etc.) to numeric references so BOM/netlist export no longer reports annotation errors.
- Hid generated `#PWRxxx` references and reorganized long component values into readable block notes.
- KiCad 10.0.5 ERC now reports **0 errors**. [`docs/ERC_REPORT.json`](docs/ERC_REPORT.json) contains the complete remaining warning list.

The remaining warnings are generated-library/footprint-table notices, off-grid endpoints inherited from the original generated schematic, and dangling-wire-end warnings. They were not blanket-excluded because doing so would hide useful cleanup work. `tools/verify_netlist.js` verifies 24 critical FOC, SPI, CAN, encoder, sensing and phase nets against an exported KiCad netlist.

- Encoder A/B stay on TIM2 CH1/CH2. For Z/index, PA15 hardware wiring is valid, but GPIO/EXTI is the simplest recommended firmware use; DMA is not required.

## Rev E4 linked-sheet cleanup

- `interfaces.kicad_sch`: encoder RC/series/ESD blocks were separated into readable A/B/Z rows. RAW labels remain on the connector side, and MCU labels remain after R303-R305. CAN termination stays DNP unless this PCB is at a bus end; STB retains a 10 kOhm default pull-down.
- `power_input.kicad_sch`: VMOT protection/decoupling now uses one visible post-fuse rail. R401/R402/C401 are visibly wired as a single VBUS_SENSE divider/filter node.
- `power_stage.kicad_sch`: the DC-link capacitors now share one visible VMOT rail, while the three phase legs and shunt-sense topology remain unchanged.
- All three child sheets were rendered after editing. The full hierarchical netlist still passes the 24 critical-net checks and ERC reports 0 errors.

## Rev E5 on-board AS5047P

- Replaced the external J4 encoder front end with a board-mounted AS5047P in TSSOP-14.
- Shared SPI1 with the DRV8323RS: PA5=SCK, PA6=MISO and PB5=MOSI. Each device has its own chip select; AS5047P `ENC_CS` uses PA2 and has a 10 kOhm pull-up.
- Kept incremental feedback available: AS5047P A/B/I feed PA0/PA1/PA15 through 100-ohm series resistors.
- Wired 3.3-V mode per the datasheet: VDD and VDD3V3 together, 100 nF + 1 uF local bypass, TEST and GND tied to GND; U/V/W are intentionally unused.
- The hierarchical netlist passes 27 critical-net assertions, including the encoder power, SPI, CS and ABI paths. ERC reports 0 errors.
