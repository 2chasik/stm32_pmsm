# AI 로봇팔 / STM32G4 PMSM 관절 제어기

> **현재 마감 기준: P7 / PCB A8.1-E9-J2-SOLDER.** [P7 검증 증거](hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json)와 이 저장소의 실제 CAD hash가 일치하는지 확인한다. 배포·Git 결과는 [마감 기록](docs/SESSION_CLOSE_P7.md), 이전 중단 경위는 [P6 기록](docs/P6_DEPLOYMENT_HOLD.md)을 본다. 기존 프로젝트 설정은 보존한다.

## 완료 / 남은 일 / 다음 시작

- **완료:** E9 회로·IOC 검토, 공통 전원부 P5 초안과 P6 보호 검토, 회로–PCB 동기화, J2 직납 변경, native 검사와 계층형 기록. 오늘 추가 재배치는 하지 않았다.
- **미완료:** U1/U2 양면 간섭, 신규19개 배치, netclass 재정의, 전체 배선·제작 검토. 실제 FOC·구동·보호 검증도 남아 있다.
- **다음:** [상태표](docs/PROJECT_STATUS.md) → [다음 세션 절차](docs/HANDOFF.md) → [기구·전기 배치 원장](hardware/controller/docs/PCB_CONSTRAINTS.md)을 확인한 뒤 **전력 루프와 배선 통로를 고려한 S2 재배치**. 기존 소자 이동도 사용자 승인 범위다. 중간 배치를 먼저 보여준다.

사용자가 지시하면 AI가 실제 팔로 작은 작업을 수행하는 매니퓰레이터를 만든다.
기반은 **STM32G4 + DRV8323R + 5010 360KV + AS5047P + 기존 1:20 사이클로이드 감속기**다. AI는 기존 PC에서 목표를 제안하고, 로컬 제어기와 관절 MCU가 제한된 동작을 실행하도록 설계한다.

## 여기서 시작

| 목적 | 읽을 문서 |
|---|---|
| 도식으로 전체를 보고 싶다 | **[한눈에 보는 프로젝트](docs/VISUAL_OVERVIEW.md)** |
| 목표와 예산 원칙을 알고 싶다 | [프로젝트 헌장](docs/PROJECT_CHARTER.md), [예산](docs/BUDGET.md) |
| 지금까지 / 앞으로의 작업을 알고 싶다 | [현재 상태](docs/PROJECT_STATUS.md), [로드맵](docs/ROADMAP.md) |
| 회로·IOC를 자세히 보고 싶다 | [하드웨어 요구](hardware/controller/docs/REQUIREMENTS.md), [IOC 감사](firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md) |
| 다음 세션에서 이어서 작업한다 | [인수인계](docs/HANDOFF.md), [문서 색인](docs/README.md) |

## 현재 경계

2026-09-10 P7: **PCB A8.1-E9-J2-SOLDER**에서 사용자 승인에 따라 J2를 U/V/W 직접 납땜 패드로 바꿨다. E9 전기 연결은 유지하며 **118 footprint=전기 기능114개+홀4개**, 신규19개는 보드 밖 임시 배치, 배선은0개다. 114개는 구매 부품 수가 아니다. 최종 배치·제작·구동 승인 상태가 아니며 실제 FOC 펌웨어와 AI 실행 인터페이스도 없다. 수치·검증 결과의 현재 기준은 [PROJECT_STATUS](docs/PROJECT_STATUS.md)에서 관리한다.

최신 변경의 근거·치수·남은 조립 조건은 [모터 직납 패드](hardware/controller/docs/MOTOR_SOLDER_PADS.md), 배치 우선순위는 [PCB 제약 원장](hardware/controller/docs/PCB_CONSTRAINTS.md)을 본다. U1/U2 양면 구리 충돌, 신규 부품 배치 및 **배선 전 netclass 할당 재정의**가 남는다. 별도 공통 전원부 CAD는 P5 초안 그대로이며 [입력 보호](hardware/power_guard/INPUT_PROTECTION_REVIEW.md)와 [기동 보완안](hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)은 아직 조건부 검토다.

PCBA 6개 합계 20만 원 미만이 목표이며, 필요 시 근거 있는 초과 비용을 검토한다. 실제 견적 전 가격/첫 제작 성공을 보장하지 않는다.

## 원본 위치

- 회로·PCB: [hardware/controller](hardware/controller/README.md)
- 별도 공통 전원 보호부 P5 초안·학습: [hardware/power_guard](hardware/power_guard/README.md)
- IOC·펌웨어: [firmware/stm32g474_foc](firmware/stm32g474_foc/README.md)
- 감속기: [cycloid_Reducer 저장소](https://github.com/2chasik/cycloid_Reducer), [기준 버전·기구 조건](docs/MECHANICAL_BASELINE.md)
- 자료: [학습 가이드](docs/STUDY_GUIDE.md), [작업 이력](docs/WORK_HISTORY.md)
- 판단/기록 규칙: [결정 기록](docs/DECISIONS.md), [문서 운영](docs/DOCUMENTATION_POLICY.md)

파일·부품·예산을 바꿀 때는 요구, 이유, 비용 영향, 검사 결과와 남은 위험을 함께 기록한다. 기존 모델과 전력 부품을 근거 없이 바꾸지 않는다.
