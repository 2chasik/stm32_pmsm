# AI 로봇팔 / STM32G4 PMSM 관절 제어기

> **P6 사본 상태 / 원본 배포 보류:** 아래 P6 내용은 검토 사본의 결과다. D:/__PROJECT/manipulator/stm32_pmsm의 프로젝트 설정이 시작 baseline과 달라 배포 preflight에서 중단했다. **원본에 복사/덮어쓴 파일0개**. 다음에는 설정 차이와 사용자 모터직접납땜 선택부터 확인한다. [배포 보류 기록](docs/P6_DEPLOYMENT_HOLD.md)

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

2026-09-10 P6: E9 native ERC를 확인하고 **PCB A8-E9-SYNC를 회로와 동기화했다. 118 footprint 중 신규19개는 보드 밖 임시 배치이고 배선은0개**다. 최종 배치·제작·구동 승인 상태가 아니다. 실제 FOC 펌웨어와 AI 실행 인터페이스는 없다. 수치·검증 결과의 현재 기준은 [PROJECT_STATUS](docs/PROJECT_STATUS.md)에서 관리한다.

최신 작업 **P6**: [PCB 제약 원장](hardware/controller/docs/PCB_CONSTRAINTS.md)에 절단면 CAN/DC 우선·USB 원형부 허용·축/홀·면·루프 조건을 기록했다. J2의 겹친 구리 패드를 수정했다. [작업 결과·남은 배치 문제](hardware/controller/docs/PRE_PCB_REVIEW_P6.md)를 보고 이어간다. 별도 공통 전원부 CAD는 P5 초안 그대로이며 [입력 보호](hardware/power_guard/INPUT_PROTECTION_REVIEW.md)와 [기동 보완안](hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)은 아직 조건부 검토다.

PCBA 6개 합계 20만 원 미만이 목표이며, 필요 시 근거 있는 초과 비용을 검토한다. 실제 견적 전 가격/첫 제작 성공을 보장하지 않는다.

## 원본 위치

- 회로·PCB: [hardware/controller](hardware/controller/README.md)
- 별도 공통 전원 보호부 P5 초안·학습: [hardware/power_guard](hardware/power_guard/README.md)
- IOC·펌웨어: [firmware/stm32g474_foc](firmware/stm32g474_foc/README.md)
- 감속기: [cycloid_Reducer 저장소](https://github.com/2chasik/cycloid_Reducer), [기준 버전·기구 조건](docs/MECHANICAL_BASELINE.md)
- 자료: [학습 가이드](docs/STUDY_GUIDE.md), [작업 이력](docs/WORK_HISTORY.md)
- 판단/기록 규칙: [결정 기록](docs/DECISIONS.md), [문서 운영](docs/DOCUMENTATION_POLICY.md)

파일·부품·예산을 바꿀 때는 요구, 이유, 비용 영향, 검사 결과와 남은 위험을 함께 기록한다. 기존 모델과 전력 부품을 근거 없이 바꾸지 않는다.
