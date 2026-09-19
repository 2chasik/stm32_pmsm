# 풋프린트 결정 — E16 회로 / S3 PCB 보존

**2026-09-20 배치 입력 보완:** 현행 L1은 XAL5050-223MEC, 최대높이5.1mm다. 아래 이력 표의 LPS4018/1.8mm를 현재 높이로 사용하지 않는다. 기존 모터측 약4mm 공간에는 부적합하므로 [PCBR-M08/M09](PCB_CONSTRAINTS.md#pcb-mechanical-rules)에 따라 뚜껑측 buck 배치를 우선 검토한다. 모든 MPN의 body/납땜/공차·양면 간섭과 U2 EP/USB 홀의 실제 제조 공정을 [제조 규칙](PCB_CONSTRAINTS.md#pcb-fab-profile)에 맞춰 확인한다. 이번 변경은 문서 정정이며 부품 교체나 PCB 수정이 아니다.

**E16 / 외부 P7:** 관절의 E14 footprint를 유지한다. 외부 P7 Q1~3는 stock SOT669 대신 [SOT1023 local land](../../power_guard/verification/p7/candidate-final/P7_Footprints.pretty/LFPAK56E_SOT1023.kicad_mod), R30은 [WSLP2512 4mΩ 전용 land](../../power_guard/verification/p7/candidate-final/P7_Footprints.pretty/WSLP2512_4mR.kicad_mod)다. SOT1023의 Cu/paste창·핀1~4/드레인5, WSLP의3.05×3.68mm 패드/1.27mm 안쪽 간격을 제조사 도면과 대조했다. U2 FE16의EP2.94×3.58mm와 stock footprint가 일치한다. [P7 물리 핀 검사](../../power_guard/verification/p7/validation-final.json), [land미리보기](../../power_guard/verification/p7/land-patterns.png). Stencil/실장 조달 승인은 PCB·제조 단계다.


**현재 E14 보완:** C602=GRM21BR71C475KE51L(4.7µF16V/0805), C22+C802=GRM32ER71C226KEA8L 각22µF16V/1210, R802~804=100k/0603를 CUR_U/V/W→GND에 추가했다. 기존 MCU 물리 핀/IOC/인터록·격리는 유지한다. 전류 전달비약0.999001 보정·서비스 중 invalid 계약, 실효용량 모델과 실제 주파수 계산, F1/L1 치수·전원 경계 검토는 [E14 원장](POWER_DESIGN_24V.md#e14-review)과 [검사 증거](../verification/e14/E14_AUDIT_EVIDENCE.json)를 우선한다. C602최대높이1.4mm, C22/C802최대높이2.7mm. PCB 미동기화·분기 보호·USB/열 실측·BOM 조달은 미완료다. 아래 E13 및 이전 표는 보존 이력이다.


**E13 변경:** F1=SCHURTER3403.0284.23/10A UMT-H의 새 local footprint(패드3.75×5.6mm, 내측 간격10mm), L1=XAL5050-223MEC/XAL5050, C22=22µF16V/1210, C602=4.7µF10V/0805를 회로에 반영했다. USB 추가 U801=SC70-6/U802=SOT23-6, U601 TPS709도 SOT23-5다. [전원 원장](POWER_DESIGN_24V.md#e13-review)과 [E13 증거](../verification/e13/E13_AUDIT_EVIDENCE.json)를 따른다. 현재 S3 PCB는 아직 이 변경을 반영하지 않았다. 새 퓨즈/인덕터 높이·열/동박·실제 MPN/제조사 land 조건과 부품 공급/가격 검토는 미완료다. 아래 S2/E9 및 30A 퓨즈 표는 보존 이력이다.

## S2-DRAFT-08 보존 풋프린트 결정

2026-09-11 / 상위: [요구사항](REQUIREMENTS.md)의 MCU-01, DRV-01, PCB-01, MFG-01, COST-01. 사용자 승인 J2 직납은 유지하고 J1을 SWD 서비스 홀로 바꾸며 TI 도면 전사 오류가 있었던 Q1–Q6 land를 수정한다. 작업 대상은 [S2 검토사본](../verification/s2/candidate08/stm32G474.kicad_pcb)과 그 로컬 library다. **원본 P7 CAD/library는 당시 증거 보존본**이며 새 제작용 형상으로 사용하지 않는다. 전체 배치·제조 합격은 [S2 증거](../verification/s2/S2_AUDIT_EVIDENCE.json)의 최종 대상과 미완료 항목을 확인한다.

| 대상 | S2-DRAFT-08 선택 | 경계 |
|---|---|---|
| J1 | `MotorDriver_Footprints:SWD_SolderHoles_1x05_P2.54mm_D1.0mm_Pad2.0mm` | NE03: F.Cu 기준 `(111.35,75.05),156°`, PTH Ø1.0/copper Ø2.0, pitch2.54 mm. 1=3V3 VTref/2=SWDIO/3=SWCLK/4=NRST/5=GND(실크 G). BOM/자동실장 제외 |
| J2 | `MotorDriver_Footprints:Motor_UVW_SolderPads_3x_4x5mm_P5.5mm` | 1=U/2=V/3=W. 검토사본은 B.Cu/B.Mask 4×5mm roundrect3개, pitch5.5mm, 3시 출구. Paste/구멍/커넥터3D 없음. BOM/실장좌표 제외 |
| Q1–Q6 | `MotorDriver_Footprints:CSD18540Q5B_DNK`의 수정 local land | Source/gate center x=-2.770 mm, drain gap1.100 mm. Copper4개·paste16개/FET의 x와 courtyard를 수정. [도면·검증 근거](CSD18540Q5B_FOOTPRINT.md) |

J1은 디버깅/옵션 바이트/복구용5개 net을 보존하고 커넥터 body·고정MP pad를 제거하는 선택이다. 상시 JST 커넥터를 유지하는 안보다 공간을 줄이며, SWD 자체를 없애는 안보다 초기 DFU 미검증 상태의 복구 경로를 남긴다. 홀 납땜/삽입 핀과 전선의 양면 돌출·도구 접근은 기구 검토 대상이다. 핀헤더는 구매·상시 실장 부품으로 추가하지 않았다. USB ROM DFU는 외부 DC 전원과 BOOT 옵션/실제 업로드·복구 검증이 필요하다.

118 footprint는 전기 기능114개+장착홀4개이며 구매 부품 수가 아니다. 원본 P7의 신규19개 외부 임시 배치는 [역사 증거](../verification/p7/P7_AUDIT_EVIDENCE.json)에 보존한다. 현재 검토사본의 배치·미배선 상태와 변경 목록은 S2 증거를 따른다. 실제 `.pro`의40개 할당 부재는 [netclass 제안](../verification/s2/ROUTING_RULE_PROPOSAL.json)을 참고해 **배선 전에 실제 적용**해야 한다.

설계 전류는 [잠정5 A RMS/phase·순간10 A 검토점](POWER_DESIGN_24V.md#10-s2-전류-검토점과-향후-초기-시험-제안)이며 모터 정격/10 A 유지시간은 미확정이다. J2 전선·패드 열·하우징 고정은 [직납 패드 근거](MOTOR_SOLDER_PADS.md)를 따른다. Q1–Q6 수정은 BOM 추가 없이 도면 오독을 고친 것이며 clearance 예외를 채택하지 않았다. J6 NPTH 간격과 U2 thermal drill 공정은 [제조 검토](../verification/s2/ROUTING_READINESS_REVIEW.md)의 미해결 사항이다. J1 커넥터가 BOM에서 빠져도 서비스 납땜 작업·공정 비용까지 포함한6개 PCBA 비용은 실제 견적으로 확인해야 한다.

## P7 및 이전 선정 이력의 읽는 범위

P7는 사용자 명시 승인으로 J2 MR60을 F.Cu 직접 납땜 패드로 바꾸고 당시 다른117개 footprint를 유지한 단계였다. 그 뒤 S2에서 부품 위치·J2면/J1서비스접속/FET land를 재검토했다. **아래 E9/E8/E7·A2/A4 내용은 당시 선정·배치 기록**이며 ‘MR60 유지’, ‘기존 검증된 FET’, ‘20 A/40 A’, ‘PCB 미갱신’ 등의 당시 표현은 현재 설계 지시나 합격 근거가 아니다.

## E9 추가·유지 결정

C_BUS7/C_BUS9는4.7µF50V X7R/1210, C_BUS8/C_BUS10은100nF50V/0603를 추가했다. 기존 C_BUS2/3는 U상, 신규 pair는 V/W상에 배정한다. R6는 같은0603에서2.2kΩ으로 변경했다. L1은 정상250mA 예산에서 조건부 유지하며600mA/단락 검증 완료가 아니다. 정확한 MLCC MPN·DC bias·조달·높이, L1 시동/고온/단락 시험은 미완료. [E9 근거](ELECTRICAL_FIXES_E9.md). 이 추가분의 PCB 연결 동기화는 P6에서 수행했고 P7에 유지한다. 아래 과거 부품 수와 배치 완료 주장은 당시 기록이지 현재 제작 승인 근거가 아니다.

# E8 addendum — 2026-09-10

The tables below describe the historical E7/placement baseline. E8 adds **J6, U501, U502, Q501, R501–R507, C501–C503, TH501** (15 instances). Exact selected values/footprints are in `usb_service.kicad_sch`; [the E8 review](SCHEMATIC_REVIEW_2026-09-10.md) explains their role. R7 is now **4.7kΩ**, not 10kΩ. Existing power-part choices remain conditional on current/thermal qualification. All 110 schematic instances have footprint files and matching electrical pad-number sets; this is not a PCBA availability or manufacturer land-pattern approval. The PCB is not yet updated.

# Rev E7 부품·풋프린트 선정

기준일: 2026-08-21

## 결론

회로도에 실장되는 95개 부품은 모두 풋프린트를 갖는다. 원작의 3상 모터선 직접 납땜 방식 대신 AMASS MR60 수평형 PCB 커넥터를 선택했고, 현재 필요하지 않은 CAN 데이지체인용 J4는 제거해 J3 단일 포트로 단순화했다. TI 전력 루프와 HSE/ADC 로컬 배치는 PCB-A4에서 확정했고, 현재 기구 기준은 이를 회전 DXF에 강체 회전한 PCB-A5다.

단, 풋프린트가 있다는 사실만으로 제작 승인이 되는 것은 아니다. MR60 실물과 커버의 삽입 공간, 10.5 mm 벌크 커패시터 높이, AS5047P와 자석의 축 정렬, 20 A 열 설계, 역극성·돌입·회생 에너지의 시스템 대책은 PCB/MCAD 단계에서 반드시 닫아야 한다.

## 원작과 현재 설계의 차이

- 참고한 `sirojudinMunir/stm32-FOC` 원작은 STM32F405 + DRV8302 기반이며, 모터 U/V/W는 각각 한 개의 납땜 패드로 PCB에 직접 연결한다.
- 현재 설계는 STM32G474 + DRV8323RS, 3-션트 센싱, 온보드 AS5047P, CAN FD, 24 V 계통용으로 바뀌었다. 따라서 원작 풋프린트를 그대로 복사하지 않고 현재 전류·정비·기구 요구에 맞춰 다시 선정했다.
- 원작의 직접 납땜은 가장 작고 접촉저항이 낮지만 모터 또는 PCB 교환 때 재납땜이 필요하다. 현재 사용자가 탈착식을 선호하므로 3극 일체형 MR60이 더 적합하다.

## 핵심 부품 선정표

| 참조 | 주문 부품 / 값 | KiCad 풋프린트 | 선정 근거와 주의점 |
|---|---|---|---|
| J2 | AMASS `MR60PW-M.G.B` | `MotorDriver_Footprints:AMASS_MR60PW-M_1x03_Horizontal` | 3상 일체형, 제조사 표기 35 A max. `1=U`, `2=V`, `3=W`. 케이블 측은 MR60 female 사용 |
| J5 | AMASS `XT60PW-M30.G.Y` | `Connector_AMASS:AMASS_XT60PW-M_1x02_P7.20mm_Horizontal` | DC 입력. `1=GND(-)`, `2=VMOT_RAW(+)` |
| J1 | JST `SM05B-SRSS-TB(LF)(SN)` | `Connector_JST:JST_SH_SM05B-SRSS-TB_1x05-1MP_P1.00mm_Horizontal` | 원형 외곽 측면형 SWD. `1=3V3`, `2=SWDIO`, `3=SWCLK`, `4=NRST`, `5=GND`; 하우징 `SHR-05V-S` |
| J3 | JST `SM03B-GHS-TB(LF)(SN)` | `Connector_JST:JST_GH_SM03B-GHS-TB_1x03-1MP_P1.25mm_Horizontal` | 단일 CAN. `1=CANH`, `2=CANL`, `3=GND`; 케이블 하우징 `GHR-03V-S` |
| F1 | Littelfuse `0463030.ER` | `MotorDriver_Footprints:Fuse_Littelfuse_0463_30A` | 30 A NANO2 고전류 SMD 퓨즈. 20 A 버스 전류에서의 손실·온도와 상위 전원 퓨즈 협조를 PCB에서 검증 |
| C_BUS1,4,5,6 | Panasonic `EEHZV1H121P`, 120 uF 50 V | `Capacitor_SMD:CP_Elec_10x10.5` | 4개 병렬, 총 480 uF nominal. pin 1이 VMOT 양극. 부품 높이 약 10.2 mm, 커버 내부 여유 11 mm 이상 권장 |
| Y1 | ECS `ECS-080-8-33AQ-JEN-TR3`, 8 MHz, 8 pF | `MotorDriver_Footprints:Crystal_ECS_ECX-33AQ_2Pad_3.2x2.5mm` | 2패드 3225 자동차 등급 크리스털. C11/C12는 10 pF C0G 시작값이며 측정 후 8.2~12 pF에서 조정 |
| L1 | Coilcraft `LPS4018-223MRC`, 22 uH | `Inductor_SMD:L_Coilcraft_LPS4018` | 4 mm square, 높이 1.8 mm 미만의 shielded 저상형. DRV8323R 0.6 A 벅의 포화·DCR·온도 상승을 시제품에서 확인 |
| D1 | Nexperia `SS2FH6`, 2 A 60 V | `Diode_SMD:D_SOD-123F` | 저상형 벅 캐치 Schottky. 25.2 V 입력과 과도 역전압 마진 및 온도 확인 |
| FB1 | Murata `BLM18AG601SN1D` | `Inductor_SMD:L_0603_1608Metric` | +3.3VA 분리용 600 ohm @ 100 MHz 페라이트 비드 |
| SW1, SW2 | Omron `B3U-1000P` | `Button_Switch_SMD:SW_SPST_B3U-1000P` | RESET/BOOT 내부 서비스 버튼. 윗면 배치, 높이 1.6 mm, 기존 하부 4.3 mm 간섭 제거 |
| U1 | `STM32G474RET3` | `Package_QFP:LQFP-64_10x10mm_P0.5mm` | -40~125 degC 등급, LQFP64 |
| U2 | `DRV8323RSRGZR` | `Package_DFN_QFN:QFN-48-1EP_7x7mm_P0.5mm_EP5.15x5.15mm_ThermalVias` | SPI 버전, RGZ QFN48. 노출 패드와 PGND를 짧고 넓게 연결 |
| U3 | `TCAN3413DR` | `Package_SO:SOIC-8_3.9x4.9mm_P1.27mm` | 3.3 V CAN FD 송수신기 |
| U4 | `AS5047P-ATSM` | `Package_SO:TSSOP-14_4.4x5mm_P0.65mm` | PCB 중앙/축 datum이 풋프린트 원점과 일치하도록 배치 |

## 일반 수동소자 패키지 규칙

- 신호 저항과 일반 100 nF/1 nF/10 pF: 0603 metric 1608.
- 3.3 V 10 uF와 벅 출력 10 uF: 0805 metric 2012.
- 25.2 V 버스의 2.2 uF/1 uF: 0805, 반드시 50 V X7R 계열을 사용하고 DC-bias 유효용량을 확인한다.
- 버스의 10 uF/4.7 uF: 1210 metric 3225, 50 V X7R 계열.
- LED와 표시 저항: 0805로 유지해 수작업 검사·재작업성을 확보한다.
- Q1~Q6과 R207~R209는 기존 검증된 프로젝트 로컬 풋프린트를 유지한다.

## 사용자 정의 풋프린트 치수

### MR60PW-M

- 전력 핀 3개: 완성 홀 3.0 mm, 5.50 mm pitch, 5.6 mm 원형 동박.
- 기구 고정 탭 2개: 완성 슬롯 0.9 x 2.0 mm, 중심 간 17.10 mm, 전력 핀 열과 6.00 mm 간격.
- 고정 탭은 회로도 핀이 아니므로 번호 없는 도금 슬롯으로 만들었다. U/V/W에 합쳐지거나 임의 네트가 생기지 않는다.
- 제조사 2D 도면을 기준으로 패드와 슬롯을 작성했다. 실제 부품 샘플로 기판 가장자리 위치, 하우징 돌출, 납땜 필렛과 케이블 굽힘 반경을 확인한 뒤 외형을 동결한다.

### Littelfuse 0463

- 양쪽 패드 3.25 x 3.43 mm, 패드 중심 x = +/-4.675 mm, 전체 랜드 길이 12.60 mm.
- 제조사 권고대로 퓨즈 주변 고전류 동박은 100 um 이상을 우선 검토하고, 목이 좁아지는 구간을 만들지 않는다.

### ECS ECX-33AQ

- 패드 1.5 x 2.7 mm, 중심 간 1.90 mm.
- OSC_IN/OSC_OUT 배선은 짧고 대칭으로 하고 스위칭 노드, 게이트 배선, CAN에서 떨어뜨린다.

## PCB 배치로 넘어갈 때의 순서

1. 67 mm급 감속기/커버 기준 외형, 장착홀, AS5047P 축 중심, 보드 높이 제한을 먼저 고정한다.
2. J2 MR60, J5 XT60, J3 CAN, J1 SWD의 삽입 방향과 커버 개구부를 잡는다.
3. C_BUS1/4/5/6, Q1~Q6, R207~R209와 입력 커패시터를 고전류 루프가 가장 작아지도록 배치한다.
4. U2와 게이트 저항을 MOSFET 가까이에 두고 각 상 게이트/소스 리턴 루프를 짧고 대칭으로 만든다.
5. 션트의 전력 경로와 Kelvin 센스 경로를 분리한 뒤 MCU/아날로그, AS5047P, CAN을 배치한다.
6. 4층 보드, 충분한 동박 두께, 병렬 via와 온도 측정 포인트를 전제로 전류밀도·열·EMI를 검토한다.

## PCB-A2 반영 결과

- 외곽: 사용자 DXF의 R29.5 mm 원호와 straight chord, 최대 59 mm
- 장착홀: Ø3.5 mm NPTH 4개, PCD52
- U4: 하단 모터축 중심
- 윗면: MR60/XT60/JST GH, 5핀 SWD, STM32, TCAN3413, RESET/BOOT, 벌크 캡 4개, 인덕터·퓨즈·TVS
- 모터면: AS5047P 축 중심, DRV8323RS/MOSFET/션트와 저높이 수동소자
- J5/J3는 직선 절단면, J2는 모터선 위치의 우측 상단 원형 외곽, J1은 상단 원형 외곽을 향한다.
- 95개 풋프린트와 100개 넷 보존, 실제 courtyard 0.25 mm 간섭 0개

자세한 기구 좌표, 높이 조건과 제작 차단 항목은 [`PCB_LAYOUT_BASELINE.md`](PCB_LAYOUT_BASELINE.md)를 따른다.

## PCB-A4 배치 반영

PCB-A3의 U/V/W 하프브리지, gate 저항, shunt와 기구 datum은 유지했다. PCB-A4에서는 HSE/ADC/MCU/CAN 로컬 수동소자를 다시 묶었고, 내부 벅의 L1/D1은 높이와 루프 길이 때문에 위 저상형 부품으로 변경했다. 하프브리지 근거는 [`POWER_LOOP_PLACEMENT.md`](POWER_LOOP_PLACEMENT.md), 최신 로컬/벅 거리는 [`LOW_NOISE_PLACEMENT.md`](LOW_NOISE_PLACEMENT.md)에 기록했다.

## PCB 제작 승인 전 남은 실물 게이트

- MR60 및 XT60 실제 샘플과 3D 커버 간섭 검사.
- 10.5 mm 풋프린트에 장착되는 10.2 mm급 벌크 캡 4개의 내부 높이와 조립 공차 확인.
- AS5047P용 직경 방향 자화 자석의 직경, 공극, 중심 편차, 자계 세기 확인.
- 20 A 연속 / 40 A 단시간의 MOSFET·션트·퓨즈·커넥터·동박 온도와 허용 피크 시간 계산 및 실측 계획.
- 6축 공용 24 V 전원의 역극성, 돌입/프리차지, 감속 회생 에너지 흡수 방침 확정.
- CAN 종단 R301은 버스 양 끝의 보드에만 실장하고 중간 관절 보드에서는 DNP로 둔다.
- 원형 외곽 측면 SWD 케이블과 B3U-1000P 버튼의 서비스 접근 공간.

## 제조사 자료

- AMASS MR60: https://www.china-amass.com/public/upload/20240530/b96cfb0ffabb422135a2a15093576222.pdf
- Littelfuse 0463: https://www.littelfuse.com/assetdocs/littelfuse_fuse_463_datasheet?assetguid=88712508-4e84-47b4-8b7a-48de59683a3a
- ECS ECX-33AQ: https://ecsxtal.com/store/pdf/ECX-33AQ.pdf
- Panasonic hybrid capacitor catalog: https://industrial.panasonic.com/cdbs/www-data/pdf/ABE0000/ast-ind-176392.pdf
- TI DRV8323R: https://www.ti.com/lit/ds/symlink/drv8323r.pdf
- TI LMR16006: https://www.ti.com/lit/ds/symlink/lmr16006.pdf
- Vishay IHLP-2525CZ-51: https://www.vishay.com/docs/34344/ihlp-2525cz-51.pdf
- Diodes Inc. B260A: https://www.diodes.com/part/view/B260A
- ST AN2867 크리스털 설계 가이드: https://www.st.com/resource/en/application_note/cd00221665-oscillator-design-guide-for-stm8afals-stm32-mcus-and-mpus-stmicroelectronics.pdf
- Omron B3U: https://components.omron.com/us-en/sites/components.omron.com.us/files/datasheet_pdf/A162-E1.pdf
