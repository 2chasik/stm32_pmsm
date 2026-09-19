# 공통 24V 전원 보호부 — 외부 P7

현재 PCB 설계 입력은 [P7 회로](verification/p7/candidate-final/power_guard.kicad_sch), 6시트88개 전기 심볼이다. [선정/전류·열/케이블](INPUT_STAGE_DESIGN.md#p7-current), [제동/기동](BRAKE_STARTUP_CLOSURE.md#p7-current), [검사와 부품 목록](verification/p7/README.md)을 따른다. 공통 차단1개+6분기퓨즈/회생 귀환으로 단순화했다. 관절의 역사적 P7 PCB와 다른 모듈이다.

<a id="e15-review-decision"></a>
P6 188개 확대안은 미채택 비교본이다. P7은88개로100개 감소했다. 회로 연결/ERC 합격은 통전·실물보호·제조 승인 의미가 아니다.

## 아래는 보존한 P5 원장

2026-09-10 · L3 입구/학습. 상위: [현재 상태](../../docs/PROJECT_STATUS.md) → [24V 전원 계약](../controller/docs/POWER_DESIGN_24V.md).
요구: PWR-03/04/05, SYS-02, COST-01.

**현재는 입력 충전·차단부까지 CAD에 반영한 P5 초안이다. 제작·모터 연결·안전 기능 승인 상태가 아니다.** 이 모듈의 U1/J1 등은 관절 E9의 같은 참조번호와 다른 부품이다. 별도로 P6에서 관절 PCB는 A8-E9-SYNC로 갱신됐으며 이 모듈 CAD는 그대로다.

P6 후속 검토: [입력 보호 후보·Q3 고온 단락](INPUT_PROTECTION_REVIEW.md), [PG 기동 보완안](BRAKE_STARTUP_CLOSURE.md). **조건부 후보/계산이며 아직 CAD 미반영**이다. 최신 상태는 상위 PROJECT_STATUS, P5 당시 hash 재현은 [보관 안내](archive/p5_baseline/ARCHIVE.md)를 따른다.

## 어디서 읽을까

| 목적 | 현재 기준 |
|---|---|
| 입력부 값·핀·계산·남은 위험 | **[P5 INPUT_STAGE_DESIGN](INPUT_STAGE_DESIGN.md)** |
| KiCad 시작 파일 | [power_guard.kicad_sch](power_guard.kicad_sch) |
| 새 입력 충전·차단·RUN/진단 | [input_control.kicad_sch](input_control.kicad_sch) |
| 기존 제동 제어 전원·기준 | [brake_bias.kicad_sch](brake_bias.kicad_sch) |
| 기존 제동 비교기·게이트 | [brake_control.kicad_sch](brake_control.kicad_sch) |
| 최신 검사 범위·대상 hash | [P5_AUDIT_EVIDENCE](P5_AUDIT_EVIDENCE.json) |
| native CLI 재현 | [KICAD_CLI_RECOVERY](tools/KICAD_CLI_RECOVERY.md), [격리 실행 도구](tools/run_kicad_isolated.ps1) |
| 계속 남는 기동 조건 | [P3 STARTUP_INPUT_REVIEW](STARTUP_INPUT_REVIEW.md) |
| 다음 세션 절차 | [HANDOFF](../../docs/HANDOFF.md) |

P5는 **4시트·물리 부품 58개 + power flag 4개·named net 31개**다. 기존 37개에 입력부 21개를 추가했다. 기존 핀 넷 변경은 U1.4/Q1.5이며 새 입력단을 삽입하기 위한 것이다. PCB는 없다. 외부 제동저항, 외부 접점/배선·차단기/퓨즈까지 부품 수에 포함한 것이 아니다.

## 기능을 나누어 읽기

```text
예정 LRS-350-24 / 24.0V
  │ PSU_RAW
  ▼
Q1 이상다이오드 → INPUT_X → R30 → Q3 입력 충전·순방향 차단 → MOTOR_BUS ↔ 관절
  공급원 역류 억제                    U6 LM5069-1                │
                                                              └→ 기존 초퍼 → 외부 제동저항
PSU_RAW → UV/OV 감지 + J4 RUN → 입력 허가
HS_PGD → J5 진단                 모터 ARM은 별도
```

Q3 OFF에도 body diode가 MOTOR_BUS에서 INPUT_X로 역충전할 수 있다. 따라서 PSU OFF가 U6 전원 OFF나 fault reset을 뜻하지 않는다. raw-PSU 감지는 이 경계를 고려한 연결이다. Q1의 공급원 역류 억제, Q3의 충전/순방향 차단, 초퍼의 회생 에너지 소모는 서로 대체 관계가 아니다.

공통 모듈은 시스템에 하나다. 58개 부품을 관절 6개 각각에 추가한 것이 아니다. 그렇더라도 별도 PCB/조립·저항·커넥터·퓨즈 비용을 20만 원 목표 밖으로 숨기지 않는다. 현재 MPN은 후보이고 실견적·구매는 하지 않았다.

## 반영과 미완료를 구분하기

[P5 설계](INPUT_STAGE_DESIGN.md)에 LM5069-1/상승속도 회로/100nF TIMER/raw UV·OV/RUN·진단 핀을 반영했다. 정상 충전은 별도 상승속도로 늦추고, 고장 제한 상태의 timer는 짧게 하는 구조다. 긴 정상 충전의 FET 발열까지 줄었다는 뜻은 아니다.

아직 닫히지 않은 주요 조건:

- 입력 TVS D4와 출력 음전압 D5는 미선정이다. Q3의 전체 land-pattern·SOA/열, C31 실효용량, sense저항/배선 정격도 검토가 남는다.
- RUN/PGD는 모터 ARM 허가가 아니다. 접점 용착은 검출하지 못하고 PSU 복귀 때 입력 충전이 재개될 수 있다.
- P3의 비교기 저전압·기준전압/PG·회생 cold-start 검증은 그대로 남는다. 새 입력 IC를 추가했다고 기존 제동부의 무펄스 기동이 보장되지 않는다.
- 제동저항 Ω/J/W·커넥터·퓨즈·열, 분리된 관절의 회생과 중력 낙하, 초기 12V 보호 모드가 미완료다.
- 실제 부하·효율·유효용량·파형/온도 시험과 관절 안전 펌웨어가 없다. 5mF/9W/12W는 검증할 모델 예산이다.

## native 검사와 수치 검사의 범위

격리된 KiCad 실행에서 전체 ERC **0, exit 0**, 전체 XML 넷리스트와 4시트 SVG 생성 경로를 확인했다. P2 프로젝트 라이브러리를 고정한 뒤 남은 전원 선언 오류 3개는 P5의 power flag 4개 반영으로 해소했다. 기본 ignored 4종(single_global_label, four_way_junction, simulation_model_issue, footprint_filter)을 밝혀 두며, 추가 ignore로 결과를 만든 것이 아니다.

첫 SVG 실행은 출력 폴더 미생성 상태에서 timeout이 있었고, 폴더를 만든 뒤 성공했다. sandbox 밖 registry 접근은 관리자 권한과 다르며, **과거 null-memory crash의 근본 원인을 확정한 것은 아니다**. 재실행은 위 격리 절차를 따르고 같은 실패를 반복하지 않는다. 최종 결과/대상 hash와 육안 확인 범위는 P5 증거를 기준으로 한다.

```powershell
node hardware/power_guard/tools/validate_guard.js --self-test
node hardware/power_guard/tools/check_input_thresholds.js --self-test
node hardware/power_guard/tools/check_slew_startup.js --self-test
node hardware/power_guard/tools/validate_guard.js --strict
node hardware/power_guard/tools/check_input_thresholds.js --strict
node hardware/power_guard/tools/check_slew_startup.js --strict
```

입력 임계 모델 37개, 상승속도 모델 45개 self-test 통과는 소프트웨어 회귀다. 최종 정적 검사의 수는 P5 증거에서 읽는다. strict/qualified=false는 미완료 조건을 명시한 것이며 **ERC 0·수식 PASS·제작 승인·실물 ARM은 서로 다른 상태**다.

다음은 P5 clamp·Q3/SOA/footprint·C31/과도/복구 검토 → P3 제동·부하/안전 펌웨어 경계 → 관절 E9/PCB다. 현재 A6.1 배선을 바로 재개하거나 주문하지 않는다.

## 이전 기준은 보관본으로

- [P2 회로의 상세 설명](archive/p4_baseline/hardware/power_guard/README.md): 제동 전원·기준·히스테리시스 식과 선택 근거.
- [P4 입력 부하/용량·자동 제한 검토](archive/p4_baseline/hardware/power_guard/INPUT_STAGE_DESIGN.md): P5 이전 후보와 계산 근거.
- [P2 증거](P2_AUDIT_EVIDENCE.json), [P3 증거](P3_AUDIT_EVIDENCE.json), [P4 증거](P4_AUDIT_EVIDENCE.json)는 당시 결과다. P4 기준 입력 파일 40개를 보존했으며 현재 P5 CAD 검사로 재해석하지 않는다.

공부할 질문: “충전 시간과 fault TIMER는 왜 다를까?”, “Q3를 꺼도 왜 INPUT_X가 살아 있을까?”, “PGD/RUN/ARM은 어떻게 구분할까?”, “입력을 차단했는데도 왜 제동저항이 필요할까?”
