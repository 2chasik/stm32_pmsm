# 문서 지도

상위: [프로젝트 입구](../README.md). 읽기 쉬운 요약: [VISUAL_OVERVIEW](VISUAL_OVERVIEW.md).

## 권장 읽기 순서

```text
1. PROJECT_CHARTER        최종 목표·유지할 기반·비용 원칙
2. SYSTEM_ARCHITECTURE   AI / PC / CAN / MCU / 모터 / 기구의 역할
3. PROJECT_STATUS       현재 완료·미완료 사실
4. ROADMAP + BUDGET      다음 단계의 조건과 비용
5. 현재 작업 분야의 요구·검토 보고서
6. 실제 회로 / IOC / PCB / 모델 / 검사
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
| [VISUAL_OVERVIEW](VISUAL_OVERVIEW.md) | 사람용 도식/요약. 세부 사실은 소유 문서 참조 |

## 하드웨어 / 펌웨어 / 기구 / 학습

- [하드웨어 입구](../hardware/controller/README.md) → [현재 요구](../hardware/controller/docs/REQUIREMENTS.md) → [E8 회로 감사](../hardware/controller/docs/SCHEMATIC_REVIEW_2026-09-10.md)
- [핀맵](../hardware/controller/docs/PINOUT_AUDIT.md), [부품/풋프린트](../hardware/controller/docs/FOOTPRINT_SELECTION.md)
- [현재 PCB 제약 원장](../hardware/controller/docs/PCB_CONSTRAINTS.md) → [S3 배선 원장·제작 전 체크리스트](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight) → [S3 현재 검사 증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json). 현재 사본은 S3-DRAFT-10A 부분 배선이며 전체 배선·제작 검증은 미완료다. [J2 직납·조립 조건](../hardware/controller/docs/MOTOR_SOLDER_PADS.md)을 함께 확인한다.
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
