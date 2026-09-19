# P5 — 공통 입력 충전·차단 회로 초안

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
