# P6 사본 완료 / 원본 반영 보류

## P7 후속 처리 — 현재 기준

> **P6 중단 이력.** 현재 P7은 실제 `.pro`를 덮지 않고 검사한다. [P7 증거](../hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json)와 [마감 기록](SESSION_CLOSE_P7.md)을 확인한다. 아래 P6 중단 기록을 현재의 미결 선택으로 읽지 않는다.

- 사용자가 **J2 모터3선 직접 납땜 변경을 명시 승인**했다. P7은 [직납 패드](../hardware/controller/docs/MOTOR_SOLDER_PADS.md)로 바꾼 `A8.1-E9-J2-SOLDER` 사본이며, E9 연결과 다른117개 footprint를 보존한다.
- `.pro` 차이는 단순 클래스 순서/직렬화 정리가 아니었다. 기존40개 할당은 원본에서 없어졌고 `netclass_patterns`도 빈 배열이다. 클래스 정의6개가 남아 있어도 할당되지 않은 net은 Default다. 변경 주체나 원인은 단정하지 않는다.
- **현재 원본 .pro를 그대로 보존하고 P7 배포 덮어쓰기 대상에서 제외한다.** 기준 SHA256는 `444c8a3097b15027c99373e2174263bc33e4b775341c1a201d824d5a50b4cfc2`. 이전40개 할당과 필요한 E9 규칙은 배선 전 별도 근거로 재정의·검증한다. 이는 J2 무전원 CAD 변경 전체를 다시 막는 조건이 아니다.
- P7은 새 입력 hash/백업/대상 목록으로 검사·배포 여부를 기록한다. 이 문서의 P6 ‘복사0개’는 당시 실행 결과이며 P7 배포 성공을 뜻하지 않는다.

## P6 당시 경로

2026-09-10. 검토/수정 사본: C:/Users/guswn/OneDrive/문서/ChatGPT/New project/pcb_preflight_p6_20260910.
시작 시 원본 보관: 같은 상위 폴더의 pcb_preflight_p6_20260910_baseline.
실제 저장소: D:/__PROJECT/manipulator/stm32_pmsm.

## P6 당시 수행 상태

- 사본에서 E9 native ERC, A8 연결 동기화/J2 Cu 수정, DRC/geometry/문서/계산 검사를 수행했다. 해당 보고서의 성공과 미완료 수치는 사본에 대한 것이다.
- scoped deployment는 **모든 입력/대상 hash를 확인하는 단계에서 중단**했다. 기존 target 백업 생성/첫 파일 복사 이전이다. 원본 변경/삭제/commit/push는0이다.
- 중단 대상은 hardware/controller/stm32G474.kicad_pro. 사본·시작 baseline에는 net_settings.netclass_assignments map이 있으나 현재 원본에서는null이며 classes 순서도 다르다. 다른 JSON 필드 차이는 해당 비교에서 나오지 않았다.
- P6 중단 당시에는 map→null의 실제 의미를 확정하지 못했다. 후속 비교 결과와 원본 보존 방침은 위 P7 절에 기록했다. 원인을 사용자 변경 또는 이번 도구로 단정하거나 원본 project를 자동 덮어쓰지 않는다.
- 검사 시 pcbnew/eeschema 열린 프로세스는 없었다. 일반 sandbox의 git status는 사용자설정 접근/소유권 제한으로 실패했으며 global safe.directory 등 설정은 바꾸지 않았다.

## P6 당시 재개 계획 — 현재 선택은 위 P7 절 우선

1. 원본/사본/시작 baseline의 project netclass 패턴·할당·규칙을 비교해 실제 의미가 같은지 확인한다. 원본 사용자가 추가 편집한 내용이 있으면 보존한다.
2. 필요한 경우 현재 원본 project를 새 사본에 보존한 상태로 native DRC/parity/회귀를 다시 실행하고, P5/P1 과거 증거는 원래 입력을 archive로 보존한다. 기존 검사 대상 hash를 몰래 고치지 않는다.
3. 최신 사용자 질문은 **모터3선 직접납땜 가능 여부**였다. 가능한 소형화/원가 대안이라고 설명했으나 채택 승인으로 간주하지 않아 J2 MR60은 유지했다. 직접납땜 채택 시 패드/선굵기/strain relief/상순서/정비를 검토한 별도 설계 변경으로 기록한다.
4. 선택과 설정 차이를 정리한 뒤 S2 부품군배치로 이어가고, 최종 사본 hash/원본 hash/백업/대상파일목록을 새로 만들어 배포한다. 기존 p6_deploy_manifest.json을 검토 없이 재사용하지 않는다.

보류 상태는 PCB/보호 설계의 완성이나 실패를 뜻하지 않는다. 사본 결과를 원본 반영 완료로 오해하지 않게 작업 경계를 기록한 것이다.
