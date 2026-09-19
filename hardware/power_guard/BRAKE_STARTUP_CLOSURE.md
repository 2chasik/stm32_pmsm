# P6 — 제동부 기동 문제의 설계상 보완과 남은 검증

<a id="p7-current"></a>
## P7에서 채택한 제동 회로

아래 P6 후보보다 [P7 최종 회로](verification/p7/candidate-final/brake_control.kicad_sch)를 우선한다. U2=LT3013EFE#PBF는 OUT→IN 역전압을 허용한다. C11=EEUFR1E47047µF25V, C12=100nFC0G, R10/11=70.6k/10k. PG의 약한 출력은68k pull-up과 SN74LVC1G37DBVR Schmitt/open-drain buffer로 분리했다. 계산 PG sink42.43µA<규격50µA. PG지연53.3ms는 nominal이며 최소보증으로 쓰지 않는다.

TPS3700DDCR와54.9k/825Ω/10k가 독립400mV 기준으로 shunt reference를 감시한다. reference 하락2.3363V까지 고려한 제동 ON 최소25.2907V는 정상버스25.2V보다 높다. 정상 ON26.8496~27.6781V, OFF25.8131~26.7155V. bias9.6164~10.3760V, BRAKE_REQ3.3712~4.7502V. 값은 [계산](verification/p7/calculations.json)의 공차/입력전류/출력전압 할당에 종속된다.

외부 저항은 **Ohmite HS100 10R F**, 방열판은 **AH50600V05000FE**(수직 자연대류1.3°C/W, 열전도 컴파운드)로 선정한다. 저항 hot 실측 허용9.7~10.3Ω, 주위≤40°C. 첫 시제품의 연결된 회생 경로 설계 예산은50W peak/5J event/10W average다. 이는 사용자의 실제 팔 관성·속도를 계산한 정격이 아니다. 28V에서 최대80.825W로 mounted derating91.43W보다 작아 pulse overload 정격에 의존하지 않는다. 회로 delay50µs를 할당하면384µF·50W·ON최대27.678V의28V headroom68.83µs 안에 든다. 실물에서 이 조건을 확인한다.

cold start 직후 제동, brownout/ramp, reference 고장과 clamp 부품 단락/개방을 실제 검증하기 전 보호 동작 완료라고 하지 않는다. 정상 PCB 설계의 다음 단계는 부품 배치와 짧은 비교기/제동 루프다. 단선된 관절의 회생은 [E16 경계](../controller/docs/POWER_DESIGN_24V.md#e16-layout-baseline)를 따른다.

근거: [LT3013](https://www.analog.com/media/en/technical-documentation/data-sheets/3013fe.pdf), [1G37 핀/Schmitt/open-drain](https://www.ti.com/lit/gpn/SN74LVC1G37), [TPS3700](https://www.ti.com/lit/ds/symlink/tps3700.pdf), [Ohmite HS 저항](https://www.ohmite.com/hs-aluminium-housed-resistors/), [전용 방열판](https://www.ohmite.com/assets/files/sink-hs.pdf?r=false).


2026-09-10 · PWR-03/04/05, SYS-02, COST-01 · 상위: [공통 전원부](README.md), [P5 입력부](INPUT_STAGE_DESIGN.md), [P3 검토](STARTUP_INPUT_REVIEW.md).

**결론: 비교기 교체보다 기존 PG가 게이트 요청을 직접 억제하는 소폭 수정을 우선 후보로 권고한다.** 저전압 비교기 정확도에 의존하는 경로는 줄일 수 있다. 그러나 기준전압 정착·빠른 전압강하·회생 cold-start까지 해석적으로 닫힌 것은 아니다. 이 문서는 수정 제안과 계산이며 CAD 반영/실측/제작 승인은 별도 증거로 확인한다.

## 1. 실제 파일에서 확인한 연결

P5의 LM393BDR(U4), TPS7A1601DGNR(U2), LM4040A25IDBZR(U3), UCC27517DBVR(U5)를 정적 parser로 읽었다. 관절 E9의 같은 참조번호와 혼동하지 않는다.

| 핀/값 | 현재 P5 |
|---|---|
| U2.3 PG | READY_REF = R15/R16 분압의 중점 = U4.6 |
| U4.1 A_OUT, U5.3 IN+ | BRAKE_REQ, R23=4.7kΩ로 BIAS10 pull-up |
| U4.7 B_OUT, U5.4 IN− | INHIBIT, R24=10kΩ로 BIAS10 pull-up |
| U4.5 B_IN+ | R25=75kΩ/R26=10kΩ의 QUAL_LOW |
| U4.3/U4.2 | BRAKE_SUM / VREF2V5 |
| U5.5 OUT | BRAKE_DRIVE; R22 피드백은 여기에서 취함 |

기존 PG는 비교기 B를 거쳐야 gate를 억제한다. LM393B의 공급 5V 이상 오프셋 조건과 드라이버 UVLO 경계 사이에서 B 판단을 보증하지 못하는 것이 P3의 문제였다. 실제 오동작을 측정했다는 뜻이 아니다. [TI LM393B §5.5](https://www.ti.com/lit/ds/symlink/lm393.pdf)

## 2. 권고 후보 — IC는 유지하고 PG를 직접 연결

```text
BIAS10 ── R23 12k ──┬── BRAKE_REQ ── U5.3 IN+
                   ├── U4.1 A_OUT (open collector)
                   ├── U2.3 PG    (open drain)
                   └── R27 8.2k ── PGND

VREF2V5 ── R15 10k ── READY_REF ── R16 10k ── PGND
                         │
                       U4.6       ← PG 연결은 이곳에서 제거

U4.7 B_OUT → INHIBIT → U5.4 IN− 경로는 유지
```

| 정확한 제안 변경 | 이유 |
|---|---|
| U2.3 넷 READY_REF → BRAKE_REQ | PG LOW가 비교기 B와 무관하게 IN+를 직접 LOW로 만듦 |
| R23 4.7k → **12kΩ, 1%, 100ppm/°C, 0603** | PG가 혼자 LOW를 유지할 때 sink 전류를 제한 |
| **R27 8.2kΩ, 1%, 100ppm/°C, 0603** 추가: 1=BRAKE_REQ, 2=PGND | PG 해제 시 10V가 PG 핀에 걸리지 않게 분압 |
| U4/U5/U3, R14~R16/R20~R22/R24~R26/C12/C13 유지 | 기동 문제 때문에 비교기·전원·참조 IC를 전부 교체하지 않음 |

R23 후보 MPN은 **YAGEO RC0603FR-0712KL**, R27은 **RC0603FR-078K2L**. 심벌은 Device:R, footprint는 Resistor_SMD:R_0603_1608Metric 후보이며 PCBA 조달/패턴은 최종 대조한다. 새 능동 IC는 없고 공통 모듈 한 개에 저항 하나 증가한다. 시장 최저가나 확정 JLC 견적이라는 뜻은 아니다. [YAGEO 12k 사양](https://www.yageogroup.com/component-documentation/download/specsheet/RC0603FR-0712KL), [TI BOM의 8.2k MPN/정격](https://www.ti.com/lit/df/tidrrl4/tidrrl4.pdf)

**PG를 10V pull-up에 그대로 추가하면 안 된다.** TPS7A16 PG의 권장 상한은 5V이며, PG 기능은 VIN≥3V에서만 보증된다. PG LOW 최대 0.4V는 데이터시트의 1mA sink 시험 조건이다. 상승/하강 trip의 하한 비율은 각각 85%/83%다. [TI TPS7A16 §6.3/6.5/7.3.3](https://www.ti.com/lit/ds/symlink/tps7a16.pdf)

## 3. 계산으로 확인한 것

BIAS10은 기존 계산 9.67513~10.17850V, 사용온도 검토 범위는 기존 LM393B와 같은 −40~85°C다. 새 저항은 1%+100ppm×65°C=**±1.65%**를 합산했다. 노드 부하/주입은 **±100µA 할당**이다. UCC 내부 pull-down 약 200kΩ 그림을 전 온도 최소값으로 취급하지 않고 더 넓은 민감도 예산을 둔 것이다.

`VREQ = VBIAS × R27/(R23+R27) − Iload × (R23 || R27)`

| 항목 | 계산 | 해석 |
|---|---:|---|
| PG/A 출력 모두 해제, VREQ | 3.3653~4.7016V | HIGH 판단 2.4V보다 높고 PG 권장 5V 미만 |
| PG가 홀로 당길 때 sink 상한 | 0.9624mA | pull-down 도움을 무시하고 주입까지 더한 보수값 |
| PG LOW / LOW 판단 기준 | ≤0.4V / 1.0V | 정상 보증 조건에서 정적 여유 있음 |
| PG가 가장 일찍 해제될 BIAS | ≥8.2239V | LM393B 5V 정확도 적용 범위 위 |
| 하강 중 PG 판단 경계 하한 | ≥8.0304V | 지연을 제외한 전압 경계; 실제 차단 시각 보증 아님 |
| 정상 REF qualifier 여유 | 약29.024mV | PG 누설이 READY_REF에서 빠져 기존 약24mV보다 개선 |

UCC27517 입력은 공급전압 독립 TTL/CMOS 임계로 설명되며, UVLO 중 출력 LOW 기능을 갖는다. 다만 정상 권장 VDD 하한 4.5V와 실제 UVLO 경계는 다르다. 표의 논리 여유를 3.45~4.5V 모든 동적 조건의 보증으로 확장하지 않는다. [TI UCC27517 §8.5/9](https://www.ti.com/lit/ds/symlink/ucc27517.pdf)

제동 임계 피드백은 BRAKE_REQ가 아니라 **U5 OUT**에서 가져온다. 따라서 정상 BIAS/REF와 기존 feedback LOW 0~0.1V/HIGH 9.5~10.3V 할당을 유지하면 다음 값은 바뀌지 않는다.

| 정상 상태 임계 | 재계산 결과 |
|---|---:|
| ON | 26.62033~27.41659V |
| OFF | 25.60157~26.46526V |

`Vtrip=(Vref+Vos)(1+Rt/Rb+Rt/Rh)−Vfeedback·Rt/Rh+Ib·Rt`로 각 128개 corner를 대조했다. 노화·추가 잡음·실제 드라이버 부하·배선·지연을 포함한 완제품 정격은 아니다. 새 분압은 입력 node의 부하를 바꾸므로 gate 파형은 다시 확인해야 한다.

## 4. 기준전압 기동은 왜 아직 별도인가

비교기 B는 **절대 기준전압 window detector가 아니라 BIAS 대비 비율**을 본다. 다음 정적 반례를 도구에 넣어 완료 표시를 막았다.

| 가상 순간 상태 | 값 |
|---|---:|
| BIAS / VREF / BUS | 9.0V / 2.20V / 25.2V |
| READY_REF / QUAL_LOW | 1.10V / 1.05882V → B는 허용 |
| 그 VREF에서 A의 ON 임계 | 23.7792V → A는 제동 요청 가능 |

이 파형이 실제 U2/U3/C13에서 발생한다는 주장이 아니다. **PG가 해제된 동안 REF가 이렇게 늦을 수 없다는 증거가 아직 없다는 뜻**이다. 따라서 “저전압 비교기 의존 경로 제거”와 “모든 기동에 무펄스 보장”을 구분한다.

다음 설계 판단은 명확하다. 우선 이 작은 PG 보완을 독립 검토하고, U2/U3의 정착·방전 순서를 모델/제조사 확인으로 제한한다. 충분한 경계를 확보하지 못하면 그때 **절대 VREF window/독립 기준을 갖는 감시 구조**로 전환한다. C12를 단순히 키우거나 75k→74k만 바꿔 해결했다고 하지 않는다. 지연 증가는 회생 cold-start에서 제동 시작을 늦출 수도 있다.

## 5. 비교기 교체 대안의 결정

| 대안 | 이번 결정 |
|---|---|
| LM393BDR 유지 + 직접 PG clamp | 추가 저항 1개로 PG 억제 경로를 단순화하는 우선 후보. REF settling은 별도 |
| TLV1702DGKR | 2.2~36V, full-temperature offset ±5.5mV로 저전압 정확도 조건은 유리. 그러나 VSSOP-8로 footprint 변경이 필요하고 입력 rail clamp·출력/기동 검증이 추가됨. SOIC pin-compatible 단순 대체라고 하지 않음 |
| TLV1822DR | SOIC-8/POR가 유리하지만 POR Hi-Z의 외부 논리와 입력 역급전을 확인해야 함. 12V 시험 offset/출력값을 전 공급범위 보증으로 확장하지 않음. 이번 자동 교체 보류 |

TLV1702의 출력 LOW 표도 특정 전압/시험 조건을 가지므로 driver 연결까지 자동 승인할 수 없다. 양쪽 대안은 기존 BIAS를 통한 비율 REF 판단 자체를 고치지 못한다. [TI TLV1702 §6/7.6](https://www.ti.com/lit/ds/symlink/tlv1702.pdf), [TI TLV1822 §5.7/7.4.3](https://www.ti.com/lit/ds/symlink/tlv1822.pdf)

## 6. 설계 검토와 물리 검증을 분리한다

| 남은 조건 | 실제로 필요한 확인 |
|---|---|
| PG/REF 기동·brownout | 느린/빠른 상승·하강, REF 지연/short/open, PG stuck, gate 요청/출력 동시 파형 |
| BUS 급락 | MOTOR_BUS<3V인데 C11의 BIAS가 남는 경우 PG 기능을 보증할 수 없음. TPS7A16 OUT−IN ≤0.3V 절대최대 경계도 함께 검토 |
| cold-start 회생 | 제동부가 꺼진 상태에서 BUS가 먼저 상승할 때 제어전원 기동시간과 실제 버스 peak/유효 C/에너지 |
| 부품/배선 고장 | R27 open은 PG 과전압 위험, R23 short는 과전류, PG stuck LOW는 제동 소실. gate OFF가 회생 안전을 뜻하지 않음 |
| 실제 동작 | Q2 gate·source bounce·온도·제동저항 에너지, 분기 단선과 중력 낙하 |

표는 시험 **계획**이지 통전 허가가 아니다. 지금은 실물 시험·구매·push를 하지 않는다. 확인되지 않은 조건을 “실험에서 실패”로도 “문제 없음”으로도 바꾸지 않는다.

## 7. 관절 PCB를 어디까지 진행할 수 있나

**공통 모듈의 미완료가 관절 PCB 외형·체결홀 보존이나 E9→PCB 넷/풋프린트 동기화를 막지는 않는다.** 별도 보드라 이 후보의 R27/U2.3 수정이 관절 신호핀을 직접 바꾸지 않는다. 되돌리기 쉬운 동기화·기구/배치 검토는 병행할 수 있다.

다만 최종 전원 정격·분기 보호·유효 C·기동 허가 인터페이스가 관절 회로나 부품을 바꿀 가능성은 남는다. 따라서 전력 배치/배선 freeze와 제조 파일 승인 전 그 영향을 다시 대조한다. 실측하려면 시험 PCB가 필요할 수 있으므로 모든 실측 완료를 모든 PCB 편집의 선행 조건으로 삼지도 않는다. **시험용 PCB 준비, 최종 제조 승인, 통전/ARM은 별도 gate**다.

재현:

```powershell
node hardware/power_guard/tools/check_brake_pg_clamp.js --self-test
node hardware/power_guard/tools/check_brake_pg_clamp.js --strict
```

**20/20 self-test, 7개 할당 정적 screen 통과, strict exit 1 / qualified=false.** 도구는 계산만 하며 CAD 변경 여부를 판정하지 않는다. 이 문서 작성 범위에서도 원본 CAD/IOC/PCB는 변경하지 않았다. CAD 채택 시 U2.3/R23/R27, netlist/native ERC, 보존 핀과 회로 수를 새 증거에 기록한다.
