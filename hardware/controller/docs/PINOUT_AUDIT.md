# E8 Pinout / Connectivity Audit (2026-09-10)

**E16 현재 연결:** MCU/IOC핀 변경 없음. R7.2/R9.2는BUCK_3V3, R506.1은DRV_VREF로 이동했다. 공유MISO R6는SYS 유지. USB/reset/DCinvalid 중 온도·전류·버스 측정 invalid 및 GPIO 순서는 [전원 계약](POWER_DESIGN_24V.md#e16-layout-baseline)을 따른다. [Native핀대조3301개](../verification/e16/validation.json). 아래 표의 이전 전원명은 해당 리비전 기록이다.


**현재 E14 보완:** C602=GRM21BR71C475KE51L(4.7µF16V/0805), C22+C802=GRM32ER71C226KEA8L 각22µF16V/1210, R802~804=100k/0603를 CUR_U/V/W→GND에 추가했다. 기존 MCU 물리 핀/IOC/인터록·격리는 유지한다. 전류 전달비약0.999001 보정·서비스 중 invalid 계약, 실효용량 모델과 실제 주파수 계산, F1/L1 치수·전원 경계 검토는 [E14 원장](POWER_DESIGN_24V.md#e14-review)과 [검사 증거](../verification/e14/E14_AUDIT_EVIDENCE.json)를 우선한다. C602최대높이1.4mm, C22/C802최대높이2.7mm. PCB 미동기화·분기 보호·USB/열 실측·BOM 조달은 미완료다. 아래 E13 및 이전 표는 보존 이력이다.


**E13 적용 주의:** 아래는 보존 E8 핀 표다. MCU 물리 핀/IOC 배정은 유지하지만 PB6/59는 재승인 latch 입력 MCU_DRV_EN이고 최종 DRV_EN은 U606 출력이다. NRST/USB_NO_VBUS도 인터록 입력이다. E12의 엔코더 SPI/ABI·PC3 격리와 ADC 환산비 약17.5, USB/reset/DC불량 중 측정 무효 조건을 유지한다. E13은 U801 LM66100/U802 TPS2553를 추가하고 U601 TPS709의 IN1/EN3와 C601.1을 USB_LDO_IN으로 변경했다. U601.4는 NC다. [현재 핀/전원 계약](POWER_DESIGN_24V.md#e13-review)과 E13 native 넷리스트를 우선한다.

Design target: STM32G474RETx LQFP64 + DRV8323RS, 5010 360KV, initial 12V SMPS. Future 24V remains provisional. [E8 requirements/review](SCHEMATIC_REVIEW_2026-09-10.md) supersedes older pin maps; PCB synchronization is pending.

## STM32G474RETx LQFP64

| Physical pin | MCU pin | Connection / role |
|---:|---|---|
| 1 | VBAT | +3.3V, local 100 nF to GND |
| 2 | PC13 | USB_NO_VBUS input; LOW = USB VBUS present |
| 3 | PC14 | Unused / spare |
| 4 | PC15 | Unused / spare |
| 5 | PF0-OSC_IN | HSE 8 MHz crystal OSC_IN |
| 6 | PF1-OSC_OUT | HSE 8 MHz crystal OSC_OUT via R1 0 ohm initial tuning link |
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
| 20 | PA6 | SPI1_MISO <- DRV8323RS SDO + AS5047P MISO through R307 100 Ohm |
| 21 | PA7 | TIM1_CH1N -> DRV8323RS INLA |
| 22 | PC4 | NC; ROM I2C2_SCL pull-up conflicts with old ENABLE assignment |
| 23 | PC5 | DRV_nFAULT <- DRV8323RS nFAULT, EXTI |
| 24 | PB0 | TIM1_CH2N -> DRV8323RS INLB |
| 25 | PB1 | TIM1_CH3N -> DRV8323RS INLC |
| 26 | PB2 | TEMP_BOARD / ADC2_IN12; NTC divider through 1k + 100nF |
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
| 45 | PA11 | USB_DM through U502 port switch and U501 ESD to J6 |
| 46 | PA12 | USB_DP through U502 port switch and U501 ESD to J6 |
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
| 59 | PB6 | DRV_EN -> DRV8323RS ENABLE; external 10k pull-down, initial LOW |
| 60 | PB7 | CAN_STB -> U3.8; 10k pull-up, initial HIGH/standby |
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
| 32 | nSCS | SPI CS <- PA4, 4.7 kOhm pull-up (ROM NSS pulls down) |
| 33 | ENABLE | <- PB6, 10 kOhm pull-down; keep LOW during reset/DFU |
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
| J5 AMASS XT60PW-M | 1 | GND / connector `-` |
| J5 AMASS XT60PW-M | 2 | Initial 12V / VMOT_RAW / connector `+`; future 24V provisional |

J6 USB-C is present in the E8 schematic, not yet on PCB A6.1. A6/B6=D+, A7/B7=D-, A5/B5=independent CC1/CC2; USB VBUS does not supply MCU power. See [E8 review](SCHEMATIC_REVIEW_2026-09-10.md) and [IOC audit](../../../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md).

## Board-mounted AS5047P

| AS5047P pin | Signal / connection |
|---:|---|
| 1 CSn | ENC_CS, PA2; 10 kOhm pull-up to +3.3V |
| 2 CLK | SPI1_SCK, shared with DRV8323RS |
| 3 MISO | 100 Ohm through R307 to SPI1_MISO, shared with DRV8323RS SDO |
| 4 MOSI | SPI1_MOSI, shared with DRV8323RS |
| 5 TEST | GND |
| 6 B | 100 Ohm -> ENC_B -> PA1/TIM2_CH2 |
| 7 A | 100 Ohm -> ENC_A -> PA0/TIM2_CH1 |
| 8 W/PWM, 9 V, 10 U | Intentionally not connected |
| 11 VDD, 12 VDD3V3 | +3.3V; 100 nF + 1 uF local decoupling |
| 13 GND | GND |
| 14 I/PWM | 100 Ohm -> ENC_Z -> PA15/GPIO-EXTI |

## Resolved package mapping

- CSD18540Q5B uses project footprint `MotorDriver_Footprints:CSD18540Q5B_DNK` based on the TI `SLPS488B` recommended pattern.
- Logical footprint pads group physical package contacts as `1=Gate(pin 4)`, `2=Drain(pins 5-8)`, and `3=Source(pins 1-3)`.
- See [`CSD18540Q5B_FOOTPRINT.md`](CSD18540Q5B_FOOTPRINT.md) for dimensions and layout requirements.
- J5 uses AMASS `XT60PW-M30.G.Y` and `Connector_AMASS:AMASS_XT60PW-M_1x02_P7.20mm_Horizontal`. The installed footprint marks pad 1 as negative and pad 2 as positive, so the schematic mapping is fixed as `1=GND`, `2=VMOT_RAW`. See [`XT60PW_INPUT.md`](XT60PW_INPUT.md).
- J2 uses AMASS `MR60PW-M.G.B` and `MotorDriver_Footprints:AMASS_MR60PW-M_1x03_Horizontal`; `1/2/3=PHASE_U/V/W`.
- J1 uses side-entry JST SH `SM05B-SRSS-TB(LF)(SN)` on the circular edge. J3 alone uses JST GH `SM03B-GHS-TB(LF)(SN)` as CANH/CANL/GND; the unused parallel J4 port was removed in PCB-A2.
- F1 is Littelfuse `0463030.ER`; C_BUS1/4/5/6 are Panasonic `EEHZV1H121P`; Y1 is ECS `ECS-080-8-33AQ-JEN-TR3`.
- See [`FOOTPRINT_SELECTION.md`](FOOTPRINT_SELECTION.md) for all selected packages and manufacturer-drawing dimensions.

## Deliberately still open before PCB fabrication

- Real-sample connector insertion clearance, cable bend radius and contact-temperature validation.
- C_BUS1/4/5/6 ripple current, 10.2 mm component height and enclosure clearance.
- C11/C12 10 pF and R1 0 ohm are initial HSE tuning values; verify oscillator margin on hardware.
- Fuse/copper temperature, interrupting capability and upstream/downstream protection coordination.
- Reverse-polarity protection, pre-charge/inrush, and sustained regenerative-energy handling for the final 6-axis system.
- AS5047P footprint-center/shaft-center datum, diametrically magnetized magnet, air gap and magnetic field validation.
