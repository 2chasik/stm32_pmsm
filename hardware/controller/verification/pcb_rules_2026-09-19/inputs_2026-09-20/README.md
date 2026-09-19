# 배치 전 설계 입력의 구체화 / 2026-09-20

현행 내용의 소유자는 [PCB_CONSTRAINTS 제13절](../../../docs/PCB_CONSTRAINTS.md#pcb-concrete-inputs)이다. 이 폴더는 계산·분류·입력 보존 증거이며 별도 설계 원장이 아니다.

- 사용자 범위: 문서 정교화가 우선. PCB 동기화·배치·배선·IOC·BOM 수정 없음.
- 사용자 확인: 기존 자석 Ø4×2mm, M3 체결, 필요시 하우징 모델/간격 변경 가능. 자석 등급·자화 방향은 미확인.
- [before.json](before.json): 변경 전 8개 문서 snapshot과 기존 보호 입력 57개 해시. 예전 검사 결과는 덮어쓰지 않는다.
- [design-inputs.json](design-inputs.json): 제조·기구·전기·경로의 선택값과 근거/한계. 프로젝트 목표와 공급사 보증은 구분한다.
- [e16-nets.json](e16-nets.json), [netclasses.json](netclasses.json): E16 native XML에서 추출한 145넷(연결106/NC39), 각 ref.pad와 명시적 분류. 새 KiCad 설정에 아직 적용하지 않았다.
- [calculate.cjs](calculate.cjs), [calculations.json](calculations.json): 온도에 따른 copper/via 저항, RC/ADC 시간, 측정 전달비. 실제 배선 형상/온도/고장 내량을 검증한 것이 아니다.
- [verification.json](verification.json): 회귀 결과·문서 해시·보호 입력 대조. 실제 실행 로그의 종료코드를 따른다.

제조사 계산기의 관측 조건: JLCPCB, Rigid/4층/1.6mm/외1oz·내0.5oz/mm, 90Ω Differential Pair (Non coplanar), L1 signal/L2 reference, gap입력0.200mm. 추천 표준 `JLC04161H-7628` 결과 width0.2906mm/gap0.1999mm, 완성판1.59mm±10%. 페이지: <https://jlcpcb.com/pcb-impedance-calculator/>. 별도주문/파일업로드/문의전송은 하지 않았다. 계산기의35µm와 최신 도움말의완성외층40.64µm 표 차이는 unresolved로 보존했다. ±10% 정밀검사 가격/조건은 확인 전이다.

재계산: 저장소 루트에서 `node hardware/controller/verification/pcb_rules_2026-09-19/inputs_2026-09-20/calculate.cjs`. 이 코드는 이 폴더의 입력/계산/분류 JSON만 갱신하며 CAD를 쓰지 않는다. native netlist 변경시 e16-nets.json도 같은 입력에서 다시 추출해야 한다.

남은 자료는 owner 제13.8절에서 관리한다. 자료가 없는데 모든 사전 입력이 확정됐다고 주장하지 않는다. 공급사 확답·실물측정·후속 CAD의 실제형상 검사를 현재 문서 산술과 구분한다.
