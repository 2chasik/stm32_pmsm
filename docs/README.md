# 프로젝트 문서 색인

이 디렉터리는 “현재 상태를 확인하는 문서”, “왜 이렇게 설계했는지 공부하는 문서”, “다음 작업자가 바로 이어서 진행하는 문서”를 분리해 관리한다.

## 처음 볼 때

1. [`PROJECT_STATUS.md`](PROJECT_STATUS.md): 현재 완료 상태와 제작 차단 항목
2. [`WORK_HISTORY.md`](WORK_HISTORY.md): 지금까지의 수정 이력과 발견한 오류
3. [`STUDY_GUIDE.md`](STUDY_GUIDE.md): 회로 구조, 계산, bring-up을 공부하는 자료
4. [`HANDOFF.md`](HANDOFF.md): 다음 세션에서 실행할 명령과 작업 순서
5. [`GIT_WORKFLOW.md`](GIT_WORKFLOW.md): 집/작업실 두 PC에서 충돌 없이 작업하는 방법

## 하드웨어 근거 문서

- [`../hardware/controller/docs/PINOUT_AUDIT.md`](../hardware/controller/docs/PINOUT_AUDIT.md): STM32와 DRV8323RS 핀 매핑
- [`../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md`](../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md): 최초 목표와 현재 설계의 일치 여부
- [`../hardware/controller/docs/FOOTPRINT_SELECTION.md`](../hardware/controller/docs/FOOTPRINT_SELECTION.md): 부품 번호, 풋프린트, 메이트, 기구 조건
- [`../hardware/controller/docs/VERIFICATION_REPORT.md`](../hardware/controller/docs/VERIFICATION_REPORT.md): Rev별 ERC·넷·풋프린트 검증 이력
- [`../hardware/controller/docs/ERC_REPORT.json`](../hardware/controller/docs/ERC_REPORT.json): 최신 KiCad ERC 기계 판독 결과
- [`../hardware/controller/docs/CSD18540Q5B_FOOTPRINT.md`](../hardware/controller/docs/CSD18540Q5B_FOOTPRINT.md): MOSFET DNK 패키지
- [`../hardware/controller/docs/CRE2512_SHUNT.md`](../hardware/controller/docs/CRE2512_SHUNT.md): 2 mOhm 션트와 Kelvin 배선
- [`../hardware/controller/docs/XT60PW_INPUT.md`](../hardware/controller/docs/XT60PW_INPUT.md): DC 입력 커넥터

## 문서 갱신 규칙

- 현재 사실이 바뀌면 `PROJECT_STATUS.md`와 `HANDOFF.md`를 함께 갱신한다.
- 설계 판단이나 부품이 바뀌면 해당 하드웨어 근거 문서와 `WORK_HISTORY.md`에 이유를 기록한다.
- 검증 수치가 바뀌면 `VERIFICATION_REPORT.md`, `ERC_REPORT.json`과 자동 검증 스크립트를 함께 갱신한다.
- PCB 제작 또는 실험 결과는 계산값과 실측값을 구분해 기록한다.
- 오래된 Rev 기록은 삭제하지 않고 검증 이력에 남기되, 루트 README에는 최신 상태만 적는다.
