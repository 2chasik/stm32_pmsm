# 74개 PCB 규칙의 상세 보완 — 2026-09-20

기술 내용은 [기존 원장의 제12절](../../../docs/PCB_CONSTRAINTS.md#pcb-detailed-acceptance)이 소유한다. 이 폴더는 바로 전 문서5개의 snapshot과 후속 검사만 보관한다.

- 기존74개 규칙을 추가 상세8개로 구체화했다. 공차 누적·전류/열·계측 오차/샘플링·스위칭 과도·PDN/전원 전환·외부 접지·제조 공정·수락 기록이다.
- [before.json](before.json)의 snapshot은 이전 상위 폴더 verification.json의 당시 문서 hash를 보존한다. 이전 실행 결과를 재작성하지 않는다.
- [verification.json](verification.json)에 신규 문서 hash, 규칙 ID 유지와 예시 산술, 기존 CAD/설정/DXF/IOC/증거57개의 보존 대조를 기록한다.
- [docs.log](docs.log), [schematic_baseline.log](schematic_baseline.log), [ioc.log](ioc.log)는 이번 후속 변경의 검사 원본이다. 회로 검사는 보존 E9 정적 검사이며 신규 E16 ERC/PCB DRC 실행이 아니다. IOC의8개 미구현 FW 항목은 유지한다.

실제 배치·KiCad 규칙 적용·새 전력/열/신호 시뮬레이션·하드웨어 시험·주문은 수행하지 않았다. 본문 예시의100µΩ/20nH 등은 실측/추출된 PCB 값이 아니다. 다음 작업 단계는 계속 E16 새 사본 동기화·배치이며, 상세표를 해당 형상이 만들어지는 시점에 채운다.
