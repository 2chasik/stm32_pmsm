# 문서 지도

상위: [프로젝트 입구](../README.md). 두 문서 관점과 기록 규칙의 소유자: [DOCUMENTATION_POLICY](DOCUMENTATION_POLICY.md).

**사용자용 설명:** [VISUAL_OVERVIEW](VISUAL_OVERVIEW.md)에서 제품 전체 → MCU/전원/DRV 등 파트 → 전원·신호 흐름 순서로 읽는다. 일상적인 작업 로그는 포함하지 않는다.

**작업용 설계·기록:** 아래 순서로 상위 목표에서 세부 제작 조건과 검증까지 내려간다. 두 관점은 같은 설계 근거를 연결하며 매번 문서 두 개를 새로 만들지 않는다.

요구를 보완할 때는 [첫 검증 범위·사용자 결정](PROJECT_CHARTER.md#prototype-scope) → [파트별 수락 기준](../hardware/controller/docs/REQUIREMENTS.md#acceptance) → [미정·영향 작업](../hardware/controller/docs/REQUIREMENTS.md#open-items) → [현재 설계 대조](../hardware/controller/docs/REQUIREMENTS.md#design-crosscheck) 순서로 연결한다. 새 USB 전원 요구의 기술 원장은 [전원 제11절](../hardware/controller/docs/POWER_DESIGN_24V.md#usb-service-power)이다.

다른 컴퓨터의 설치 프로그램·버전·드라이버·라이브러리·확인 순서는 **[메인 README의 개발 환경](../README.md#development-environment)** 한 곳에서 관리한다.

## 작업 시작 시 읽기 순서

```text
1. DOCUMENTATION_POLICY   두 문서 관점·최소 기록 규칙
2. README / PROJECT_CHARTER   목적·유지할 기반·비용 원칙
3. PROJECT_STATUS / HANDOFF   현재 사실·우선 작업·다음 행동
4. 필요한 시스템/분야별 요구·설계 원장
5. 해당 구현 / 계산 / 검사 증거
```

새 작업자는 [HANDOFF](HANDOFF.md)를 함께 읽는다. 전체 과거 대화를 다시 읽기 전에 현재 문서에서 필요한 세부 근거만 찾는다.

## 목표 / 구성 / 관리

| 문서 | 소유하는 정보 |
|---|---|
| [PROJECT_CHARTER](PROJECT_CHARTER.md) | L0 목표·범위·변경 원칙 |
| [SYSTEM_ARCHITECTURE](SYSTEM_ARCHITECTURE.md) | L1 시스템 블록·제어 책임·상태 전이 |
| [ROADMAP](ROADMAP.md) | L1 단계별 산출물/통과 기준 |
| [BUDGET](BUDGET.md) | L1 PCBA 6개 예산·원가/초과 판단 |
| [DOCUMENTATION_POLICY](DOCUMENTATION_POLICY.md) | 문서 계층·근거·검증 상태·갱신 규칙 |
| [PROJECT_STATUS](PROJECT_STATUS.md) | 현재 상태 원본 |
| [HANDOFF](HANDOFF.md) | 다음 작업자 실행 경로·금지사항 |
| [DECISIONS](DECISIONS.md) | 선택 이유와 대안 |
| [WORK_HISTORY](WORK_HISTORY.md) | 시간순 변경 이력 |
| [VISUAL_OVERVIEW](VISUAL_OVERVIEW.md) | 사용자용 제품·파트·흐름 설명. 진행 로그는 작업용 문서에서 관리 |

## 하드웨어 / 펌웨어 / 기구 / 학습

- [하드웨어 입구](../hardware/controller/README.md) → [현재 요구](../hardware/controller/docs/REQUIREMENTS.md) → [E8 회로 감사](../hardware/controller/docs/SCHEMATIC_REVIEW_2026-09-10.md)
- [핀맵](../hardware/controller/docs/PINOUT_AUDIT.md), [부품/풋프린트](../hardware/controller/docs/FOOTPRINT_SELECTION.md)
- [현재 PCB 제약 원장](../hardware/controller/docs/PCB_CONSTRAINTS.md) → [S3 배선 원장·제작 전 체크리스트](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight) → [S3 현재 검사 증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json). 현재 사본은 S3-DRAFT-11 부분 배선이며 전체 배선·제작 검증은 미완료다. [J2 직납·조립 조건](../hardware/controller/docs/MOTOR_SOLDER_PADS.md)을 함께 확인한다.
- [P6 입력 clamp·고온 단락 검토](../hardware/power_guard/INPUT_PROTECTION_REVIEW.md), [P6 PG 기동 보완안](../hardware/power_guard/BRAKE_STARTUP_CLOSURE.md): 공통 전원 CAD P5를 변경하지 않은 조건부 검토.
- [24V 전원 계약·실제 회로 대조·회생 계산](../hardware/controller/docs/POWER_DESIGN_24V.md): 예정 LRS-350-24, 공통 제동부 경계와 미해결 고장
- [외부 공통 전원부 P5](../hardware/power_guard/README.md) → [입력 충전·차단 회로/학습](../hardware/power_guard/INPUT_STAGE_DESIGN.md) → [검사 증거](../hardware/power_guard/P5_AUDIT_EVIDENCE.json). [KiCad CLI 복구·재현 절차](../hardware/power_guard/tools/KICAD_CLI_RECOVERY.md).
- [검증 이력](../hardware/controller/docs/VERIFICATION_REPORT.md); [ERC JSON](../hardware/controller/docs/ERC_REPORT.json)은 **E8 새 결과가 아닌 과거 자료**
- [펌웨어 입구](../firmware/stm32g474_foc/README.md) → [IOC 감사](../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md) → [기계 판독 증거](../firmware/stm32g474_foc/docs/IOC_AUDIT_EVIDENCE.json)
- [기구 기준과 감속기 원본](MECHANICAL_BASELINE.md), [PCB 기구 자료](../hardware/controller/mechanical/README.md)
- [학습 가이드](STUDY_GUIDE.md), [Git 작업 절차](GIT_WORKFLOW.md)

## 필요한 때만 읽을 과거 이력

- [과거 상태 문서](archive/PROJECT_STATUS_before_topdown_2026-09-10.md)
- [과거 인수인계](archive/HANDOFF_before_topdown_2026-09-10.md)
- [과거 하드웨어 README](../hardware/controller/docs/HISTORY_E7_A6.md)
- [2026-08-22 라우팅 인수인계](ROUTING_HANDOFF_2026-08-22.md)
- [기존 PCB 배치](../hardware/controller/docs/PCB_LAYOUT_BASELINE.md), [전력 루프](../hardware/controller/docs/POWER_LOOP_PLACEMENT.md), [저노이즈 배치](../hardware/controller/docs/LOW_NOISE_PLACEMENT.md), [회전 기구](../hardware/controller/docs/ROTATED_MECHANICAL_DATUM.md)
- [P7 보존 검사 증거](../hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json), [P6 보고서](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md), [과거 설계 방향 감사](../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md)

과거의 “USB 없음”, “배선부터 시작”, “ERC 0”은 해당 리비전의 기록이다. 현재 작업 지시로 복사하지 않는다.
