# P6 사본 완료 / 원본 반영 보류

2026-09-10. 검토/수정 사본: C:/Users/guswn/OneDrive/문서/ChatGPT/New project/pcb_preflight_p6_20260910.
시작 시 원본 보관: 같은 상위 폴더의 pcb_preflight_p6_20260910_baseline.
실제 저장소: D:/__PROJECT/manipulator/stm32_pmsm.

## 실제 수행 상태

- 사본에서 E9 native ERC, A8 연결 동기화/J2 Cu 수정, DRC/geometry/문서/계산 검사를 수행했다. 해당 보고서의 성공과 미완료 수치는 사본에 대한 것이다.
- scoped deployment는 **모든 입력/대상 hash를 확인하는 단계에서 중단**했다. 기존 target 백업 생성/첫 파일 복사 이전이다. 원본 변경/삭제/commit/push는0이다.
- 중단 대상은 hardware/controller/stm32G474.kicad_pro. 사본·시작 baseline에는 net_settings.netclass_assignments map이 있으나 현재 원본에서는null이며 classes 순서도 다르다. 다른 JSON 필드 차이는 해당 비교에서 나오지 않았다.
- map→null이 실제 규칙 손실인지 KiCad의 기존표현 정리인지 **아직 확정하지 않았다**. 원인을 사용자 변경 또는 이번 도구로 단정하지 않는다. 무시하고 원본 project를 덮거나 전체파일 hash를 새 기준으로 자동 승인하지 않는다.
- 검사 시 pcbnew/eeschema 열린 프로세스는 없었다. 일반 sandbox의 git status는 사용자설정 접근/소유권 제한으로 실패했으며 global safe.directory 등 설정은 바꾸지 않았다.

## 다음 재개

1. 원본/사본/시작 baseline의 project netclass 패턴·할당·규칙을 비교해 실제 의미가 같은지 확인한다. 원본 사용자가 추가 편집한 내용이 있으면 보존한다.
2. 필요한 경우 현재 원본 project를 새 사본에 보존한 상태로 native DRC/parity/회귀를 다시 실행하고, P5/P1 과거 증거는 원래 입력을 archive로 보존한다. 기존 검사 대상 hash를 몰래 고치지 않는다.
3. 최신 사용자 질문은 **모터3선 직접납땜 가능 여부**였다. 가능한 소형화/원가 대안이라고 설명했으나 채택 승인으로 간주하지 않아 J2 MR60은 유지했다. 직접납땜 채택 시 패드/선굵기/strain relief/상순서/정비를 검토한 별도 설계 변경으로 기록한다.
4. 선택과 설정 차이를 정리한 뒤 S2 부품군배치로 이어가고, 최종 사본 hash/원본 hash/백업/대상파일목록을 새로 만들어 배포한다. 기존 p6_deploy_manifest.json을 검토 없이 재사용하지 않는다.

보류 상태는 PCB/보호 설계의 완성이나 실패를 뜻하지 않는다. 사본 결과를 원본 반영 완료로 오해하지 않게 작업 경계를 기록한 것이다.
