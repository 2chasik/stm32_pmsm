# P7 변경 입력 보존 overlay

2026-09-11 S2 작업 중 갱신한 문서와 검증 도구의 변경 전 바이트만 보존한다. 경로는 저장소 루트 기준이다. CAD/라이브러리/IOC 등 변경하지 않은 P7 입력은 원본 경로에서 읽는다. P7 증거 JSON은 수정하지 않는다.

`node hardware/controller/tools/verify_pre_pcb.js --historical-p7`로 pinned SHA와 보존한 P7 native 결과를 확인한다. 현재 S2 배치의 검사 근거로 이 과거 결과를 사용하지 않는다.
