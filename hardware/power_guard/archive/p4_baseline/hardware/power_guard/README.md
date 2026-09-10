# 공통 24V 전원 보호부 — P2 회로 초안

2026-09-10 / L3 구현·학습 문서. 상위: [24V 전원 계약](../controller/docs/POWER_DESIGN_24V.md) → [하드웨어 요구](../controller/docs/REQUIREMENTS.md)의 PWR-03/04/05, SYS-02, COST-01.

**파일 반영·정적 검사 단계다. 제작·모터 연결·안전 기능 승인 상태가 아니다.** 이 회로의 U1/J1/Q1은 외부 공통 보드의 부품이며, 관절 E9의 같은 참조번호와 다른 부품이다. 기존 관절 회로·PCB·IOC는 변경하지 않았다.

**이전 검토 P3: [기동·입력 돌입/차단 검토](STARTUP_INPUT_REVIEW.md)**. 비교기 후보를 바로 교체하지 않은 이유,6축 부하 때문에33/47Ω을 확정할 수 없는 이유를 담았다. 아래 본문은 P2 구현 기준이며 현재 재개 지점은 다음 P4다.

**현재 재개 지점은 P4 [입력 용량·부하·자동 차단부](INPUT_STAGE_DESIGN.md)**다. 실제 cap/전원 넷을 대조하고5mF·충전9W 조건부 예산으로 sense/power/timer 후보를 계산했다. P2 회로/부품은 그대로이며, 다음은 실제 전력제한 정확도·고온 SOA·역충전/허가 경계를 회로로 닫는 일이다. [P4 증거](P4_AUDIT_EVIDENCE.json), [재검사](tools/verify_input_stage.js).

## 1. 무엇을 만들었나

| 파일 | 읽는 목적 |
|---|---|
| [power_guard.kicad_sch](power_guard.kicad_sch) | KiCad에서 먼저 여는 루트. 공급원 역류 차단 / 제동 MOSFET / 외부 저항 연결 |
| [brake_bias.kicad_sch](brake_bias.kicad_sch) | 모터측 제어 전원, 2.5V 기준, power-good 연결 |
| [brake_control.kicad_sch](brake_control.kicad_sch) | 전압 판단 / 히스테리시스 / 기동 억제 / 게이트 구동 |
| [PowerGuard.kicad_sym](PowerGuard.kicad_sym) | 데이터시트 핀에 맞춘 단일-unit 심벌. footprint 후보는 native 확인 전 |
| [정적 검사](tools/validate_guard.js), [공차 계산](tools/calculate_guard.js) | 연결·수치·오류 검출 재현. 파일 쓰기나 하드웨어 접근 없음 |
| [기계 판독 증거](P2_AUDIT_EVIDENCE.json) | 대상 hash, 검사 결과, 계산 가정, 아직 닫히지 않은 항목 |
| [P3 기동·입력 검토](STARTUP_INPUT_REVIEW.md), [증거](P3_AUDIT_EVIDENCE.json) | P2 보존, 후보 비교·부하 민감도와 다음 설계 조건 |

3시트·37개 부품 인스턴스·18개 named net. PCB는 만들지 않았다. J1/J2/J3 및 D1은 부품/풋프린트 미선정이다. 제동저항 자체는 **보드 밖**, J3의 두 단자 사이에 연결하는 인터페이스만 작성했다. 회로도 부품 수에 외부 저항/차단기/퓨즈가 포함됐다고 해석하지 않는다.

## 2. 에너지가 어디로 가는가

```text
예정 LRS-350-24,24.0V
   │
   ▼
공급원 DC퓨즈·차단·돌입 제한 [미설계]
   │ J1
   ▼
U1+Q1 역류 차단 ──▶ MOTOR_BUS ── J2 ──↔ 양방향 분기 ──↔ 관절
                        │
                        ├─ J3.1 → 외부 제동저항 → J3.2 → Q2 → PGND
                        │                              ↑
                        └─ U2/U3 제어전원 → U4 판단 → U5 게이트 구동

PSU가 꺼져도 MOTOR_BUS에 전압이 있으면 제어부가 공급받는 구조.
PGND는 공통 DC 귀환이며 PE/절연을 의미하지 않는다.
```

역류 차단은 **SMPS로 전기가 돌아가지 못하게** 한다. 제동저항은 **모터측에 남은 에너지를 열로 소모**한다. 두 기능은 대체 관계가 아니다. Q1을 끄더라도 body diode의 정방향 경로가 남으므로 U1 EN은 돌입 제한이나 비상 전원 차단이 아니다. 케이블/분기 F1 단선으로 중앙 제동부에서 고립된 관절은 이 구조로 보호되지 않는다.

## 3. 부품을 선택한 이유와 비용 경계

| 블록 / 실제 후보 | 이유·대안 / 현재 한계 |
|---|---|
| U1 LM74700QDBVRQ1 + Q1 CSD18540Q5B | shared ideal diode. 단순 정류 다이오드보다 손실을 줄이는 방향. 제어기/외부 FET 비용이 추가됨 |
| U2 TPS7A1601DGNR | 모터측 버스에서 약10V 생성, PG 포함. 정밀5V 전원을 따로 추가하는 대안 대신 단일 제어 전원 |
| U3 LM4040A25IDBZR | 저비용 shunt2.5V. A-grade 온도 오차까지 계산. 정밀 series reference 대안은 추가 비용/기동시간 검토 후 보류 |
| U4 LM393BDR | 비교기 두 개로 버스 임계 판단과 기준전압/PG 확인. 일반 LM393·다른 package로 무심코 교체 금지 |
| U5 UCC27517DBVR | 두 입력으로 요청과 inhibit 분리, MOSFET을 약10V로 구동. 4A는 짧은 gate 충전 피크 능력이지 제동 전류 정격 아님 |
| Q2 CSD18540Q5B | 기존 관절 FET SKU를 재사용하는 후보. SOA/전류/열 적합성은 저항·파형 선정 후 확인 |
| R20/R21/R22 등 정밀 저항 | 필요한 divider만0.1%/25ppm. 모든 저항을 고정밀로 바꾸지 않음 |

이 모듈은 시스템 **한 개분**이다. 관절6장 각각에37개씩 추가한 것이 아니다. 관절 BOM 증가0개; 외부 보호부 BOM·별도 PCB/조립/커넥터/제동저항 비용은 미견적이며 20만 원 목표 밖으로 숨기지 않는다. 구매하지 않았다. 단순 다이오드 대안은 초기 비용은 줄일 수 있지만 큰 전류에서 방열 부담이 생기므로 현재 후보에서 제외했다.

Q1의25°C 최대 RDS(on)=2.2mΩ 조건에14.6A를 대입하면 `P=I²R≈0.469W`다. 고온 RDS(on), 접합온도, 배선 손실을 제외한 계산이지 보드14.6A 인증이 아니다. 충전된28V 버스에서 공급원을 반대로24V 연결하면 약52V의 VDS 스트레스가 생길 수 있다. 60V FET의 정적 수치 안이라는 이유로 역극성·과도 보호를 승인하지 않는다. [LM74700](https://www.ti.com/lit/ds/symlink/lm74700-q1.pdf), [CSD18540Q5B](https://www.ti.com/lit/ds/symlink/csd18540q5b.pdf)

## 4. 켜고 끄는 전압 — P1 가정을 실제 후보 공차로 교체

U4 A의 +입력은 BUS 감지, −입력은 VREF다. R20=100k, R21=10.3k, R22=1M이며 R22는 **U5 OUT, R1 이전**에서 피드백을 받는다. open-collector A 출력에 피드백을 붙이면 pull-up/입력 부하가 임계값을 바꾸므로 피했다.

```text
Vtrip = (Vref + Vos) × (1 + Rt/Rb + Rt/Rh)
        − Vfeedback × Rt/Rh + Ib × Rt
```

| 항목 | 명목 또는 공차 검토 결과 |
|---|---:|
| 제어 전원 BIAS10 | 명목9.92576V / 계산9.67513~10.17850V |
| 제동 ON | 명목27.02184V / 범위26.62033~27.41659V |
| 제동 OFF | 명목26.02927V / 범위25.60157~26.46526V |
| 정상 상한 가정 / 버스 목표 | 25.2V /28V 미만 |
| ON 최악에서28V까지384µF 에너지 | 6.2075mJ |
| 순회생20/50/100W 예시 시간 | 310/124/62µs — 허용 응답시간 보증 아님 |

계산은 −40~85°C, 정밀저항 각±0.2625%(0.1%+25ppm×65°C), 기준전압±20mV, 비교기offset±4mV·bias±50nA를 사용한다. 저항 정확한 MPN/TCR는 아직 구매 선정 전이다. LM4040 기준전압 예산은 full-temperature±19mV와80µA~1mA 구간의 전류 변화1mV를 합했다. LM393BDR의 offset 조건은 공급5~36V이며 다른 LM393 등급으로 일반화하지 않는다. [LM4040 §6.8](https://www.ti.com/lit/gpn/lm4040), [LM393B §5.5](https://www.ti.com/lit/ds/symlink/lm393.pdf)

**드라이버 피드백 LOW0~0.1V/HIGH9.5~10.3V는 검증해야 하는 할당값**이다. settling 전의 실제 gate 파형을 이렇게 보증한 것이 아니다. 노화, 부품 thermal hysteresis, 추가 잡음, ground bounce, 케이블 상승을 포함한 최종 worst case도 아니다. 총 온도 범위를 최종 보드 사용온도로 확정한 것도 아니다.

P1의 ±1%/77µs는 초기 비교용 이력이다. P2에는 재사용하지 않는다. `25.2 < OFF최소`, `OFF최대 < ON최소`, `ON최대 <28`의 정적 조건은 유지되지만 동적 여유가 작아졌다. C20=100pF의 명목 감지τ≈0.925µs는 비교기·게이트 충전·전력 전환·배선 지연 전체가 아니다.384µF도 **관절 벌크-20%의 예시 가정**이며 외부 초퍼에 그 용량이 항상 낮은 임피던스로 보인다는 보장이 없다. 외부 버스 로컬 캡 필요량은 다음 검토 대상이다.

## 5. 기동 억제 회로를 읽는 법

| 정상 기동 단계 | 파일에 쓴 연결 / 의도 |
|---|---|
| MOTOR_BUS 상승 | U2가 BIAS10 생성; PG는 준비 전 LOW |
| PG LOW | READY_REF를 낮춤. U4 B 출력HIGH → U5 IN− HIGH → gate OFF 의도 |
| PG 해제 + 정상 기준전압 | READY_REF≈VREF/2, QUAL_LOW≈BIAS×10/85. B 출력LOW → A의 전압 판단 허용 |
| BUS가 ON 임계 초과 | A 출력HIGH → U5 OUT HIGH → Q2 ON → 저항에 전류 |
| BUS가 OFF 임계 미만 | A 출력LOW → Q2 OFF. R22 피드백으로 불필요한 빠른 왕복 감소 |

R15/R16=10k/10k, R25/R26=75k/10k이다. PG는10V가 아니라 **분압된 기준전압**에 연결한다. PG 누설±1µA/비교기 bias·offset을 포함한 정상 준비 여유는 약24mV다. 기준전압 소자가 open일 때도 R14+R15+R16의 분압으로 PG≈3.42V 이하라는 정적 screen을 얻었다. PG 추천 상한5V/절대5.5V와 구분한다. 정상 shunt 전류 보수 계산은 약456~779µA로 위 공차 계산 조건을 충족한다. 1% feed저항은 이 계산에서±1%로만 가정했으며 실제 MPN의 온도/노화 포함 재검토가 남는다.

U2 EN은100k/100k 분압으로 입력60V일 때 EN 권장40V 상한을 피하는 방향이다. C11은**유효2.2µF 이상**, C1 charge-pump는**유효100nF 이상 및10×Ciss 이상**이어야 한다. 현재 표기된10µF/220nF가 DC bias 이후에도 충족하는지 MPN 자료로 확인해야 한다. [TPS7A16 §5~7](https://www.ti.com/lit/ds/symlink/tps7a16.pdf)

UCC27517DBVR 핀은 **1VDD,2GND,3IN+,4IN−,5OUT**이다. C22는 U5에, C21은 U4에 밀착시키고 U5→R1→gate와 source 귀환을 짧게 한다. [UCC27517 §5/8.5](https://www.ti.com/lit/gpn/ucc27517)

**무펄스 기동을 검증한 것은 아니다.** C12=100pF(약0.12ms PG 지연 typ), C13=1nF는 시작값이다. driver UVLO가 먼저 풀리는3.7~5V 구간에는 위 비교기offset 보장을 적용할 수 없다. 기준전압 상승 도중 B가 일찍 허용하는지, brownout 때 gate가 잘못 켜지는지 확인해야 한다. 제동부를 오래 inhibit하면 죽은 버스가 회생으로 상승하는 상황을 놓칠 수 있어, 지연을 크게 늘리는 것이 자동으로 안전한 해결책도 아니다.

## 6. 다음 검증 — 무엇이 아직 위험한가

| 미완료 조건 | 다음 확인 / 닫힘 기준 |
|---|---|
| 기동/전압 강하 | 정상24/25.2V, 느린/빠른 ramp, brownout/recovery, 이미 높은 BUS, PSU OFF 회생 cold-start를 transient 검토·이후 제한된 벤치 시험. 의도치 않은 gate와 실제 버스peak 기록 |
| 기준/PG/비교기 고장 | REF open/short, PG stuck LOW/HIGH, divider open/short, B출력stuckLOW 검토. **gate OFF는 회생 에너지 처리 완료가 아님** |
| 저항/FET 고장 | 저항open→제동소실, Q2short→상시발열. 열 차단·퓨즈/진단·운용 억제 구성 필요 |
| Ω/J/W·D1·J3 | 질량·낙차·관성·최대속도·감속시간·반복·동시축·케이블 입력으로 Pdump=V²/R, I=V/R, 펄스/반복/방열 선정. SMPS350W를 저항350W로 복사하지 않음 |
| 돌입·차단·퓨즈 | P3에서 수동/자동 후보 비교. 자동안은 ideal diode 뒤 직렬 차단 후보이며 순서/역극성/회생 검증 후 CAD 반영. ideal diode가 이미 돌입·차단을 구현했다고 표시하지 않음 |
| 과도/역극성/열 | 배선 L/버스캡/TVS, Q1/Q2 VDS·VGS·SOA·hot RDS와 실제 PCB/냉각 대조 |
| 분기 단선·중력 | 고립된 관절의 발전·잔류 에너지, 지지/낙하 대책. 공통 제동부 사각지대 유지 |
| 제작/운용 | native KiCad load/ERC 및 power flags·land-pattern/핀/배치 확인, MPN/견적, PCB/실물. 12V 보호 모드는 별도 검토 |

원본 관절30A F1/SMCJ28A는 이번 외부 초안으로 확정되지 않았다. 주회로 동기화·PCB 배선을 바로 재개하지 않는다. **다음은 P3 §5의 대기 부하/용량 상한→자동 입력부 FET/SOA/타이머 계산과 실제 아날로그 기동 검증**이다. 하중 정보가 필요한 제동저항 에너지 항목과 분리해 진행한다.

## 7. 검증 기록과 재현

```powershell
node hardware/power_guard/tools/validate_guard.js --self-test
node hardware/power_guard/tools/validate_guard.js --strict
node hardware/controller/tools/validate_schematic_requirements.js
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node hardware/controller/tools/check_power_contract.js --self-test
node docs/check_docs.js
```

P2 정적289개 대조·넷/값 오류주입10개, 계산20개 self-test·11개 수치screen 통과. 20개 self-test 전부가 오류주입인 것은 아니다. `--strict`는 미완료9그룹 때문에 의도적으로 exit1이다. 독립 검토에서도 IC 핀과 결선 방향을 대조했다. Node v22.17.1; hash와 결과는 위 증거 JSON에 기록한다.

KiCad가 아닌 임시 도식 렌더로 세 장의 큰 겹침/잘림만 보조 확인했다. **native KiCad load/ERC, SPICE, PCB, 실제 파형·온도 시험은 미실행**이다. 반복 충돌이 있던 kicad-cli는 실행하지 않았다. 한 핀씩 label로 연결한 초안이므로 native 단계에서 회로 읽기 편한 직접 배선/전원 심벌과 land-pattern도 재검토한다. 이번 변경은 별도 회로/문서/검사도구이며 구매·구동·commit/push는 하지 않았다.

## 8. 공부하며 다시 물어볼 질문

1. “정류 다이오드·ideal diode·제동저항·TVS의 역할은 각각 어떻게 달라?”
2. “R20/R21/R22로27V ON과26V OFF가 만들어지는 식을 유도해줘.”
3. “기준전압이 정확하면 왜 gate가 켜지는 순간까지 검증해야 해?”
4. “제동저항이 몇 W인지 정하려면 내 로봇 모델에서 어떤 정보를 뽑아야 해?”
5. “F1이 끊기면 왜 오히려 그 관절의 회생 보호가 사라질 수 있어?”
