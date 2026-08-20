# Rev E Pinout / Connectivity Audit

Design target: STM32G474RETx LQFP64 + DRV8323RS, 5010 360KV BLDC, 12 V bring-up / 24 V nominal final bus.

## STM32G474RETx LQFP64

| Physical pin | MCU pin | Connection / role |
|---:|---|---|
| 1 | VBAT | +3.3V, local 100 nF to GND |
| 2 | PC13 | Unused / spare |
| 3 | PC14 | Unused / spare |
| 4 | PC15 | Unused / spare |
| 5 | PF0-OSC_IN | HSE 8 MHz crystal OSC_IN |
| 6 | PF1-OSC_OUT | HSE 8 MHz crystal OSC_OUT via R1 TBD |
| 7 | PG10-NRST | NRST network, reset switch, SWD J1 pin 4 |
| 8 | PC0 | CUR_U, ADC12_IN6 |
| 9 | PC1 | CUR_V, ADC12_IN7 |
| 10 | PC2 | CUR_W, ADC12_IN8 |
| 11 | PC3 | VBUS_SENSE, ADC12_IN9 |
| 12 | PA0 | ENC_A, TIM2_CH1 |
| 13 | PA1 | ENC_B, TIM2_CH2 |
| 14 | PA2 | ENC_CS -> AS5047P CSn, 10 kOhm pull-up to +3.3V |
| 15 | VSS | GND |
| 16 | VDD | +3.3V, local 100 nF |
| 17 | PA3 | Unused / spare |
| 18 | PA4 | DRV_CS -> DRV8323RS nSCS |
| 19 | PA5 | SPI1_SCK -> DRV8323RS SCLK + AS5047P CLK |
| 20 | PA6 | SPI1_MISO <- DRV8323RS SDO + AS5047P MISO |
| 21 | PA7 | TIM1_CH1N -> DRV8323RS INLA |
| 22 | PC4 | DRV_EN -> DRV8323RS ENABLE |
| 23 | PC5 | DRV_nFAULT <- DRV8323RS nFAULT, EXTI |
| 24 | PB0 | TIM1_CH2N -> DRV8323RS INLB |
| 25 | PB1 | TIM1_CH3N -> DRV8323RS INLC |
| 26 | PB2 | Unused / spare |
| 27 | VSSA | GND |
| 28 | VREF+ | +3.3VA, local 100 nF + 1 uF |
| 29 | VDDA | +3.3VA, local 100 nF + 1 uF |
| 30 | PB10 | Unused / spare |
| 31 | VSS | GND |
| 32 | VDD | +3.3V, local 100 nF |
| 33 | PB11 | Unused / spare |
| 34 | PB12 | CAN_RX, FDCAN2_RX |
| 35 | PB13 | CAN_TX, FDCAN2_TX |
| 36 | PB14 | Unused / spare |
| 37 | PB15 | Unused / spare |
| 38 | PC6 | STATUS_LED, active-low GPIO output |
| 39 | PC7 | Unused / spare |
| 40 | PC8 | Unused / spare |
| 41 | PC9 | Unused / spare |
| 42 | PA8 | TIM1_CH1 -> DRV8323RS INHA |
| 43 | PA9 | TIM1_CH2 -> DRV8323RS INHB |
| 44 | PA10 | TIM1_CH3 -> DRV8323RS INHC |
| 45 | PA11 | Spare; reserved if USB D- is added later |
| 46 | PA12 | Spare; reserved if USB D+ is added later |
| 47 | VSS | GND |
| 48 | VDD | +3.3V, local 100 nF |
| 49 | PA13 | SWDIO, SWD J1 pin 2 |
| 50 | PA14 | SWCLK, SWD J1 pin 3 |
| 51 | PA15 | ENC_Z / index. Recommended firmware use: GPIO/EXTI for Z; TIM2 CH1/CH2 handle A/B encoder mode |
| 52 | PC10 | Unused / spare |
| 53 | PC11 | Unused / spare (VBUS_SENSE was incorrectly here in Rev D; fixed) |
| 54 | PC12 | Unused / spare |
| 55 | PD2 | Unused / spare |
| 56 | PB3 | Unused / spare |
| 57 | PB4 | Unused / spare |
| 58 | PB5 | SPI1_MOSI -> DRV8323RS SDI + AS5047P MOSI |
| 59 | PB6 | Unused / spare |
| 60 | PB7 | Unused / spare |
| 61 | PB8-BOOT0 | BOOT0: 10 kOhm pull-down, pushbutton to +3.3V |
| 62 | PB9 | Unused / spare |
| 63 | VSS | GND |
| 64 | VDD | +3.3V, local 100 nF |

## DRV8323RS (RGZ VQFN-48 + exposed pad)

| Pin | Name | Connection / role |
|---:|---|---|
| 1 | FB | Buck feedback divider: 33.2 kOhm to +3.3V, 10 kOhm to GND |
| 2 | PGND | GND |
| 3 | CPL | Charge-pump flying cap C16 to CPH |
| 4 | CPH | Charge-pump flying cap C16 to CPL |
| 5 | VCP | 1 uF to VMOT |
| 6 | VM | VMOT, local bypass |
| 7 | VDRAIN | VMOT |
| 8 | GHA | U high-side gate path |
| 9 | SHA | PHASE_U |
| 10 | GLA | U low-side gate path |
| 11 | SPA | U shunt high-side Kelvin sense |
| 12 | SNA | U shunt low-side Kelvin sense / GND end |
| 13 | SNB | V shunt low-side Kelvin sense / GND end |
| 14 | SPB | V shunt high-side Kelvin sense |
| 15 | GLB | V low-side gate path |
| 16 | SHB | PHASE_V |
| 17 | GHB | V high-side gate path |
| 18 | GHC | W high-side gate path |
| 19 | SHC | PHASE_W |
| 20 | GLC | W low-side gate path |
| 21 | SPC | W shunt high-side Kelvin sense |
| 22 | SNC | W shunt low-side Kelvin sense / GND end |
| 23 | SOC | Current-sense output -> CUR_W filter -> PC2 |
| 24 | SOB | Current-sense output -> CUR_V filter -> PC1 |
| 25 | SOA | Current-sense output -> CUR_U filter -> PC0 |
| 26 | VREF | +3.3VA, 100 nF to GND |
| 27 | DGND | GND |
| 28 | nFAULT | 4.7 kOhm pull-up to +3.3V, -> PC5 |
| 29 | SDO | SPI MISO, 4.7 kOhm pull-up to +3.3V, -> PA6 |
| 30 | SDI | SPI MOSI <- PB5 |
| 31 | SCLK | SPI clock <- PA5 |
| 32 | nSCS | SPI CS <- PA4, 10 kOhm pull-up |
| 33 | ENABLE | <- PC4, 10 kOhm pull-down |
| 34 | CAL | GND; CSA calibration can be controlled through SPI settings |
| 35 | AGND | GND |
| 36 | DVDD | Internal regulator output, 1 uF to GND; not MCU supply |
| 37 | INHA | <- PA8 TIM1_CH1 |
| 38 | INLA | <- PA7 TIM1_CH1N |
| 39 | INHB | <- PA9 TIM1_CH2 |
| 40 | INLB | <- PB0 TIM1_CH2N |
| 41 | INHC | <- PA10 TIM1_CH3 |
| 42 | INLC | <- PB1 TIM1_CH3N |
| 43 | BGND | GND |
| 44 | CB | Buck bootstrap cap to SW |
| 45 | SW | Buck switch node -> 22 uH -> +3.3V; Schottky cathode on SW |
| 46 | NC | No connection |
| 47 | VIN | VMOT; local 2.2 uF to BGND/GND |
| 48 | nSHDN | 100 kOhm pull-up to VMOT/VIN |
| EP | Exposed pad | GND; thermal vias in PCB |

## Connectors

| Connector | Pin | Signal |
|---|---:|---|
| J1 SWD | 1 | +3.3V / VTref |
| J1 SWD | 2 | SWDIO |
| J1 SWD | 3 | SWCLK |
| J1 SWD | 4 | NRST |
| J1 SWD | 5 | GND |
| J3 CAN | 1 | CANH |
| J3 CAN | 2 | CANL |
| J3 CAN | 3 | GND |
| J2 motor | 1 | PHASE_U |
| J2 motor | 2 | PHASE_V |
| J2 motor | 3 | PHASE_W |
| J5 power input | 1 | 12-25.2 V input / VMOT_RAW |
| J5 power input | 2 | GND |

## Board-mounted AS5047P

| AS5047P pin | Signal / connection |
|---:|---|
| 1 CSn | ENC_CS, PA2; 10 kOhm pull-up to +3.3V |
| 2 CLK | SPI1_SCK, shared with DRV8323RS |
| 3 MISO | SPI1_MISO, shared tri-state bus with DRV8323RS |
| 4 MOSI | SPI1_MOSI, shared with DRV8323RS |
| 5 TEST | GND |
| 6 B | 100 Ohm -> ENC_B -> PA1/TIM2_CH2 |
| 7 A | 100 Ohm -> ENC_A -> PA0/TIM2_CH1 |
| 8 W/PWM, 9 V, 10 U | Intentionally not connected |
| 11 VDD, 12 VDD3V3 | +3.3V; 100 nF + 1 uF local decoupling |
| 13 GND | GND |
| 14 I/PWM | 100 Ohm -> ENC_Z -> PA15/GPIO-EXTI |

## Deliberately still TBD before PCB fabrication

- Exact CSD18540Q5B symbol/land pattern and multi-pad G/D/S mapping. The current power-stage MOSFET symbol is still a logical placeholder.
- Exact 2 mOhm shunt part number and footprint / power derating.
- VMOT and motor connector exact high-current part numbers / footprints.
- 470 uF / 50 V bulk capacitor exact part and ripple-current rating.
- Fuse exact part/holder and final rating.
- HSE crystal exact part, load capacitors C11/C12, and R1 value.
- Reverse-polarity protection, pre-charge/inrush, and sustained regenerative-energy handling for the final 6-axis system.
- AS5047P footprint-center/shaft-center datum, diametrically magnetized magnet, air gap and magnetic field validation.
