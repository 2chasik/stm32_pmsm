# P5 — 공통 입력 충전·차단 회로 초안

<a id="p7-current"></a>
## 현재 입력/분기 설계 — 외부 P7

현재 CAD는 [candidate-final](verification/p7/candidate-final/power_guard.kicad_sch), 계산은 [check_p7_design 결과](verification/p7/calculations.json)다. 아래 P5/P6 값은 역사 자료이며 새 PCB에는 적용하지 않는다. 관절 PCB의 역사적 P7과 다른 모듈이다.

공통 LM5069-1 한 개를 사용한다. 분기마다 Schurter3403.0284.23(10A T)와 STPS30M60SG-TR 귀환 다이오드를 둔다. 다이오드는 분기 퓨즈를 역방향으로 우회하므로 source 퓨즈가 열려도 회생 경로를 유지한다. 관절 F1/케이블/GND가 끊긴 경우에는 적용되지 않는다. 한 분기 단락이 전체 공통 차단을 일으키는 것을 허용하며, 퓨즈가 전원전자소자를 모든 고장에서 보호한다고 가정하지 않는다.

| 설계량 | 선정 / 계산 결과 |
|---|---|
| 정상 전원 | 24V 설정, 정상 상한 예산25.2V. 12V는 별도 저에너지 시제품 시험 조건 |
| 공통 전류 제한 | R30 4mΩ WSLP25124L000FEA. 초기1%+TCR150ppm/°C×75°C+load-life(1%+0.5mΩ)를 포함해 총±17% screen. 제한10.363~18.524A, 명목13.75A |
| 배선 | igusCF9.15.02,2×1.5mm²/편도≤1.5m. 2심 부하21A@30°C×40°C계수0.91=19.11A>18.524A. 개별 배선/비번들/drag-chain 굽힘 조건 |
| 전류 예산 | 첫 관절 DC6A RMS,10A/100ms(듀티 포함RMS6A 이내). 6축 총부하가 위 공통 한계를 만족해야 하며 6×6A를 공급하는 설계가 아님 |
| 전압강하 | class6 1.5mm² 13.7Ω/km@20°C 검토점,100°C 환산 왕복0.0540Ω.6A에서 케이블만0.324V/1.945W. 접점/퓨즈 저항은 별도 열시험 |
| Cdv | C31/C34/C35=GRM31C5C2A104JA01L, 각100nF5%C0G100V/1206. 총300nF, 실효±20%검토. X7R 바이어스 미정값을 재사용하지 않음 |
| TIMER/PLIM | C30=10nF C0G, R31=82k. fault 충전0.282~0.897ms +turnoff≤1ms 설계 할당 |
| 기동 | 총C≤5mF, charge중로직≤9W. 12/24/25.2/28V 등216조건에서 이상 ramp 제한 통과. PNP누설/루프 과도는 측정 대상 |
| 열 | Q1~3=PSMN4R8-100YSE. base≤85°C, Zth그래프×1.2 screen에서 fault141.97°C/기동137.91°C. 실제 SOA·온도 합격을 대신하지 않음 |
| clamp | D4=SMCJ26A-E3/57T, D5=STPS30M60SG-TR. reverse25.2V+TVS42.1V+배선2V=69.3V는 LM74700 differential70V와 비교한 예산. pulse 파형/온도/배선 초과 시 성립 안 함 |

**분기 퓨즈만으로19A 이하 고장을 즉시 끊는다고 주장하지 않는다.** 전선의 지속 허용전류를 공통 최대 제한보다 높게 정한 것이 간소화 근거다. 공통 제한기 자체 고장, 단락 초기 bulk 방전, PCB/단자 발열, 서로 다른 분기 간 선택 차단은 별도 고장/열 조건이다. 실제 pulse peak에서 D5 전압은30A의VF규격을40A에 확대 적용하지 않고 측정한다.

부품 근거: [igus 허용전류/온도 계수](https://www.igus.co.uk/flexible-cable/wiki/load-carrying-capacity), [Vishay WSLP 규격/land](https://www.vishay.com/docs/30122/wslp.pdf), [Murata Cdv](https://search.murata.co.jp/Ceramy/image/img/A01X/G101/ENG/GRM31C5C2A104JA01-01A.pdf), [Nexperia FET](https://assets.nexperia.com/documents/data-sheet/PSMN4R8-100YSE.pdf), [LM5069](https://www.ti.com/lit/gpn/lm5069).


<a id="p7-layout-work-instructions"></a>
## P7 파트별 배치·배선 작업 명세 / 2026-09-20

**현재 산출물은 문서이며 P7 PCB를 배치·배선하지 않았다.** `verification/p7/native-final/netlist.xml`의88부품을P1~P5에누락/중복없이배정했다. [전체 소속·핀/넷 명세](../controller/verification/pcb_rules_2026-09-19/execution_2026-09-20/execution-manifest.json), [부품표](../controller/verification/pcb_rules_2026-09-19/execution_2026-09-20/part-index.md)를따른다. P7의Q1/J1/U2 등은관절E16의동명부품과별개다.

아래 지침은 기존 P7 회로를 구현하기 위한 것이다. 외곽/체결·단자 접근·제동저항 방열판의 실제 치수도는 미확정이므로 임의의 관절 DXF에 배치하지 않는다. 공통 최대전류18.524A와제동전류/분기전류를각경로별로계산하며, 관절보드의3mm/15mΩ 예산을공통전원에복사하지않는다. 높이/neck/via·온도 계산은실제P7기구입력과함께수행한다.

| 블록 / 부품 소속 | 상대 배치와 직접 배선 | 배치·배선 판정 |
|---|---|---|
| **P1 입력 격리·brake 전력** / source isolation 시트의 13부품: J1/2/3, F0, Q1/2, U1, C1/2/3, D1, R1/2 | 입력은J1→F0→Q1→P4로, brake는J3↔외부저항→Q2→PGND로통로분리. C1은U1 VCAP–PSU_POS_FUSED, C2는격리입력, C3는MOTOR_BUS. Q2 gate저항R1은gate옆, R2pulldown과source귀환은짧게 | J1/2/3 핀극성, Q1/SOT1023모든source pad, Q2 drain/source, D1방향, 입력/제동 귀환과감지GND분리. 외부저항·방열판·배선 체결 도면이 있어야 기구배치확정 |
| **P2 bias·reference·PG** / brake supply시트의16부품 | U2 LT3013의입력C10/출력C11을해당핀·귀환에, R10/R11 FB는조용한출력에서감지. U3 reference/R14/C13와C41·U8은스위칭노드에서분리. PG_DELAY(C12)/BIAS_PG/R43은LDO와Schmitt경계에 | BIAS10과VREF2V5혼합0, U8전원은VREF2V5, FE16 EP/NC/GND물리pad검사, 출력cap조건유지, PG신호가단순일반로직으로자동배선되지않음 |
| **P3 제동 비교기·window·gate driver** / brake hysteresis시트의18부품 | U4의BRAKE_SUM/READY_REF/QUAL_LOW입력과U7의REF_WIN_UV/OV분압을각핀옆에둠. R22feedback은BRAKE_DRIVE출처유지. U5와C21/C22는Q2 gate통로쪽, analog분압은BRK_SW/gate의양면투영밖 | VREF/분압의조용한PGND, BRAKE_REQ/INHIBIT 관계, U5출력→R1→Q2.4, C20누락0. [제동 수락 조건](BRAKE_STARTUP_CLOSURE.md#p7-current)에사용할측정점/지연경로기록 |
| **P4 공통 current limiter** / input control시트의23부품 | R30은Q1이후와Q3전단사이, U6감지선은R30의각전극에서독립인출. C30(TIMER)/R31(PWR)/UVLO·OVLO분압은U6옆. C31/34/35·Q4slew회로는HS_GATE/기준귀환과함께둠. D4는INPUT_X, D5는MOTOR_BUS의보호귀환확보 | R30 WSLP전용land와Q3 SOT1023실제pad, 입력/감지극성, Kelvin중간합류0, HS_TIMER에gate/SW결합경로없음. D4/D5pulse전류귀환이U6감지GND를먼저통과하지않음 |
| **P5 6분기 fuse·역회생 diode** / distribution시트의18부품 | 각F1~6–J100~600은분기별공급·귀환출구와함께배치. 각D103/203/303/403/503/603은해당출력에서MOTOR_BUS로역회생. 퓨즈교체/단자공구·케이블클램프공간예약 | 6개분기핀/넷을각각검사. D*.1/.3=분기출력, D*.2=MOTOR_BUS. PGND공통귀환의합산전류/병목을검사. 한분기검사로6개완료처리금지 |

부품 수는 소속표의 실제 추출값을 따른다. 회로 시트 묶음은 기능 경계이며, P1/P3의 brake와P1/P4의입력은함께배치관계를검토한다.

```mermaid
flowchart LR
  IN["J1.1 PSU_RAW"] --> FU["F0"] --> ISO["Q1 source1/2/3 → drain5"]
  ISO --> RP["R30.1 / INPUT_X"] --> RN["R30.2 / HS_SENSE"] --> Q["Q3 drain5 → source1/2/3"] --> BUS["MOTOR_BUS"]
  RP -. "독립감지" .-> VIN["U6.2 VIN"]
  RN -. "독립감지" .-> SEN["U6.1 SENSE"]
  BUS --> F["각 Fn"] --> OUT["각 Jn00.1 / Bn_OUT"]
  OUT --> RD["각 Dn03 anode1/3 → cathode2"] --> BUS
  BUS --> BR["J3.1 → 외부10Ω저항 → J3.2"] --> SW["Q2 drain5 → source1/2/3"] --> G["PGND / J1.2"]
```

이 그림은 회로 연결이며 Q1/Q3의 내부 MOSFET 동작·보호시간 검증을 대신하지 않는다. D1은BRK_SW쪽anode1/3, MOTOR_BUS쪽cathode2를유지한다. 퓨즈/분기선/관절F1/GND단선의회생경계는기존P7원장그대로다.

**자동배선 범위:** 현재 P7에는 허용 batch가 없다. 전력·Kelvin·분압·gate·PG/enable 전부직접설계한다. 관절용A0~A4목록을P7의동명넷/부품에적용하지않는다.

**판정 기록:** 각P블록에 입력준비/P(배치)/R(핵심연결)/I(전체통합)를남긴다. [관절문서의공통판정](../controller/docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions)과같이 모든pad접속, 실제전류/귀환, 모든층기준면/간섭, native DRC·parity와최종제조출력을대조한다. 지금은모두미실시다. 부품목록/핀계약의문서검사통과를전력보드제작가능판정으로확대하지않는다.

---

2026-09-10 · L3 설계/학습 · LRS-350-24, **24.0 V 기준**.
상위: [공통 전원부](README.md) → [전원 요구](../controller/docs/POWER_DESIGN_24V.md). 요구: PWR-03/04/05, SYS-02, COST-01.

**P5는 입력부 회로도 초안이며 제작·구매·구동 승인이 아니다.** 기존 P2 제동부를 유지한다. 용량·부하 근거와 이전 후보는 [P4 보관본](archive/p4_baseline/hardware/power_guard/INPUT_STAGE_DESIGN.md)에 남긴다.

## 1. 이번에 바뀌는 것

공통 전원 모듈에 `input_control.kicad_sch`를 추가하는 **4시트/58개 부품 초안**이다. 기존 37개에 21개를 추가하며, power flag 4개는 구매 부품이 아니다. 관절 E9, PCB A6.1, IOC와 기존 제동 비교기 회로는 이번 변경 대상이 아니다.

```text
PSU_RAW → Q1[S→D] → INPUT_X → R30 → HS_SENSE → Q3[D→S] → MOTOR_BUS ↔ 관절
          이상다이오드          5mΩ          충전·순방향 차단       │
          LM74700                            U6 LM5069-1         └→ 기존 초퍼/제동저항

역류 경로: MOTOR_BUS → Q3 body diode → HS_SENSE → R30 → INPUT_X
PSU 방향 역류 차단: Q1        회생 에너지 소모: MOTOR_BUS의 초퍼
```

Q3 OFF도 역류 경로가 남아 **PSU OFF여도 U6는 살아 있을 수 있다**. 허가는 실제 PSU 쪽에서 감지한다. 분리된 관절과 중력 낙하는 공통 초퍼만으로 해결되지 않는다. [TI 역류 경로 설명](https://www.ti.com/lit/an/snva673/snva673.pdf)

## 2. 회로를 읽기 위한 부품·핀 지도

| 부품 | 초안 값/역할 |
|---|---|
| U6 | LM5069MM-1/NOPB, 고장 timer 만료 후 latch-off |
| Q3 | PSMN4R8-100YSE, 100 V enhanced-SOA **후보**. 최종 land-pattern 미확정 |
| R30 / R31 | 5 mΩ sense / 82 kΩ power-limit. 연속전류·펄스·온도 정격 확인 필요 |
| C30 / C31 | TIMER 100 nF C0G / 상승속도 330 nF·100 V X7R 초안 |
| Q4 / D3 / R36 | MMBT5401LT1G / 1N4148W-7-F / 1 kΩ, C31 충전·방전 보조 |
| D2 / R32~R35 | BAS116 / UV 10 kΩ·3.57 kΩ, OV 47 kΩ·4.87 kΩ |
| C32 / C33 | HS_SENSE 1 µF·63 V / INPUT_X 100 nF·63 V, X7R 초안 |
| D4 / D5 | INPUT_X TVS / MOTOR_BUS 음전압 diode, 모두 미선정 |
| J4 / J5 / R37 | maintained RUN loop / 3.3 V 진단 연결 / PGD pull-up 10 kΩ |

U6 핀 지도다. sense는 전력 패드에서 Kelvin으로 가져온다.

| U6 핀 | 연결 | U6 핀 | 연결 |
|---|---|---|---|
| 1 SENSE | HS_SENSE | 6 TIMER | C30 → PGND |
| 2 VIN | INPUT_X | 7 PWR | R31 → PGND |
| 3 UVLO | HS_UVLO | 8 PGD | HS_PGD |
| 4 OVLO | raw-PSU OV 분압 | 9 OUT | MOTOR_BUS |
| 5 GND | PGND | 10 GATE | Q3 gate와 상승속도 회로 |

[U6 데이터시트](https://www.ti.com/lit/ds/symlink/lm5069.pdf)에 대조한다. Q3 footprint는 기존 SOT669 패턴과의 호환 가능성을 배제한 것이 아니라 copper/mask/paste/Fab 대조가 미완료라 비워 둔다.

## 3. 정상 충전은 천천히, 고장 차단 시간은 짧게

P4의 큰 TIMER는 단락 에너지를 키웠다. P5는 정상 충전을 따로 늦추고 **제한 상태의 고장 timer는 작게** 잡는다. 정상 램프가 전류/전력 제한을 침범하면 이 분리는 성립하지 않는다. [TI SLVA673A §2.2.2](https://www.ti.com/lit/an/slva673a/slva673a.pdf)

```text
U6 GATE ───────────────→ Q3 gate
   ├─ D3 [A→K] ── SLEW_CAP ── C31 ── PGND
   └─ R36 ─→ Q4 B       │
                  Q4 E ─┘
                  Q4 C ─────────────── PGND

C31은 OUT에 붙는 버스 캡이 아니다.
GATE 상승: D3로 C31 충전 → gate 상승 완화
GATE 하강: D3 역바이어스, Q4로 C31 방전 → 큰 C31이 직접 차단을 늦추는 경로 완화
```

Q4 SOT23 핀은 **1=B, 2=E, 3=C**다. 참고 연결은 [TI TIDUES3 Figure 13](https://www.ti.com/lit/ug/tidues3/tidues3.pdf)이며 해당 보드의 시험을 우리 결과로 사용하지 않는다.

| 비교 | 이전 P4 | P5 조건부 계산 |
|---|---:|---:|
| TIMER 명목 | 2.2 µF | 100 nF |
| 최대 fault 충전 구간 | 197.396 ms | 8.973 ms |
| 28 V 단락의 직사각형 FET 에너지 | 34.740 J | 1.579 J |
| 정상 충전 접근 | 전력 제한으로 충전 | 별도 gate 상승속도 제어 |

P5 단락 값은 R30/R31 ±1%, 전력식 ×1.3 **민감도**, C30 유효 ±10% 조건의 175.990 W에 timer 구간을 곱한 값이다. 차단 지연·gate 방전 꼬리·배선 과도는 별도다.

28 V, 버스 5 mF, 3 V에서 9 W 부하가 투입되는 이상 모델에서 C31 실효 264~396 nF, gate 전류 10~22 µA를 사용하면 **충전 0.336~1.109 s, FET 에너지 6.014~15.339 J**다. 이는 실제 기동 예측이 아니다. 같은 조건의 12 W는 전력 제한을 침범하므로 DRV 조기 wake를 허용하지 않는다. [상승속도 계산](tools/check_slew_startup.js)

Q3의 125°C SOA 도표 비교는 조건부다. 긴 기동의 열 여유도 작아 단락 에너지 감소만으로 승인하지 않는다. [Q3 공식 SOA](https://assets.nexperia.com/documents/data-sheet/PSMN4R8-100YSE.pdf)

## 4. PSU 감지·수동 RUN·진단

```text
PSU_RAW → D2 BAS116 → RAW_SENSE
                        ├→ R32 10k → J4 RUN 접점 → HS_UVLO → R33 3.57k → PGND
                        └→ R34 47k → OVLO4                → R35 4.87k → PGND
```

D2는 **1=A, 3=K, 2=NC**다. 두 분압을 raw PSU에서 가져와 회생 중 Q3/body-diode 전압 변화에 의한 OVLO 반복 차단 경로를 피한다.

저항 0.1%·25 ppm/°C·−40~125°C의 총 ±0.35%, Vf 0~1 V **할당**과 핀 전류 여유를 사용했다.

| PSU 기준 임계 | 명목(Vf=0.5 V) | 계산 범위 |
|---|---:|---:|
| UV 상승 / 하강 | 10.213 / 10.003 V | 9.374~11.054 / 9.255~10.753 V |
| OV 차단 / 복귀 | 27.127 / 26.140 V | 25.354~28.916 / 23.949~28.350 V |

범위는 독립 경계다. **OVLO는 PSU 차단용이며 28 V 회생 클램프가 아니다.** 회생 목표는 초퍼에 남고 전체 온도 Vf·급격한 역접속도 검증해야 한다. [다이오드 조건](https://assets.nexperia.com/documents/data-sheet/BAS116.pdf), [임계·역급전 계산](tools/check_input_thresholds.js)

J4는 **1=RUN_FEED, 2=HS_UVLO**다. 접점 OPEN/케이블 단선은 R33으로 입력 허가를 끈다. 접점 용착·우회 short는 검출하지 못한다. RUN을 닫아 둔 채 PSU가 복구되면 입력 충전은 재개될 수 있다. 이것은 모터의 자동 재무장 방지 회로가 아니다.

고장 reset은 **OFF → TIMER<0.3 V → RUN**이다. 100 nF 조건의 이상 방전 계산은 0 V까지 약 0.366 s여서 OFF 1 s를 절차 예산으로 잡았지만 실측 보증은 아니다.

J5는 **1=DIAG_3V3, 2=HS_PGD, 3=PGND**이고 R37은 외부 진단 3.3 V에 대한 pull-up이다. PGD는 공급원 존재·Q3 ON·모터 ARM 인증이 아니다. 진단 전원 OFF 및 다른 전압 오접속도 확인해야 한다.

## 5. 남겨 둔 설계 경계

- 기존 직접 버스 명목 3.0791 mF에서 가져온 **5 mF/충전 9 W/wake 12 W는 예산**이다. 실제 부하·효율·유효용량을 보증하지 않는다. C32/C33은 Q3 입력측이므로 버스 병렬 용량에 재합산하지 않는다. 새 분압은 24 V에서 약 52 mW를 소모한다.
- D4는 **1=INPUT_X, 2=PGND**의 입력 TVS 자리이며 현재 양방향 범용 심벌로 표시한 미선정 부품이다. 단방향 후보를 선택하면 K=INPUT_X/A=PGND로 심벌까지 확정해야 한다. clamp 전압·에너지·Q1 내량을 맞춘다. Q1의 60 V 정격에 정적 역접속 52 V가 들어가도 과도 여유는 미확인이다. D5는 **A=PGND, K=MOTOR_BUS**이며, 기존 BRAKE_SW→BUS D1과 역할이 다르다.
- C32는 Q3 drain/HS_SENSE, C33은 R30의 INPUT_X Kelvin 패드에 가깝게 둔다. VIN만 긴 배선으로 분리한 LC/비대칭 RC를 피한다. **VIN−SENSE ±0.3 V**, OVLO 핀 7 V, OUT 음전압 경계와 Q3 gate 내량은 실제 파형으로 확인한다. [TI 입력/출력 보호와 배치 설명](https://e2e.ti.com/support/power-management-group/power-management/f/power-management-forum/649943/lm5069-input-output-capacitor-and-diode)
- P3의 비교기 저전압·reference 기동 문제는 미해결이다. 제동저항 Ω/J/W, 커넥터·퓨즈, 분리된 관절 보호와 낙하 대책도 남는다. 초기 12 V 기동 가능성 검토를 12 V 회생 보호 승인으로 바꾸지 않는다.

비용은 공통 모듈 한 개분이며 후보 MPN은 구매 확정이 아니다. D4/D5·정격·footprint·조립비를 정하고 6장 PCBA 20만 원 목표와 합산한다.

## 6. 파일 검증과 이어서 할 일

격리 설정에서 CLI 버전·export·전체 ERC 실행 경로를 확인했다. 필요한 **sandbox 밖 registry 접근**은 관리자 권한과 다르다. 라이브러리는 프로젝트에 고정한다. 과거 null-memory crash 원인은 아직 미확정이다.

재현 도구는 [run_kicad_isolated.ps1](tools/run_kicad_isolated.ps1), 최종 P5 검사 결과·파일 hash는 [P5 실행 증거](P5_AUDIT_EVIDENCE.json)를 기준으로 한다. 과거 ERC 결과를 재사용하지 않는다.

```powershell
node hardware/power_guard/tools/check_input_thresholds.js --self-test
node hardware/power_guard/tools/check_slew_startup.js --self-test
node hardware/power_guard/tools/check_input_thresholds.js --strict
node hardware/power_guard/tools/check_slew_startup.js --strict
```

`--strict` 실패와 `qualified=false`는 미검증 조건이 남아 있다는 뜻이다. 수식 검사, native ERC, 제조 승인, 실제 구동 승인은 서로 다르다.

다음 순서: **CAD/ERC → clamp·C31 실효값·Q3 SOA/footprint → 기동/고장/복구 시험 → P3·제동·펌웨어 허가 → PCB**. PSU 복귀 시 DRV_EN LOW/CAN_STB HIGH를 유지하고 검증 후 명시적으로 ARM하도록 구현해야 한다.

재개는 [현재 상태](../../docs/PROJECT_STATUS.md) → [인수인계](../../docs/HANDOFF.md) → 이 문서. 공부할 핵심은 충전 시간과 fault timer, body diode 역급전, PGD/RUN/ARM의 차이다.
