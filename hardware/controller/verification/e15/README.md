# E15 — 전면 DRV 신호 격리 비교안 (현재 채택 안 함)

2026-09-19. 현재 관절 기준 회로는 E14다. 이 폴더는 USB-only 때의 전류 경로를 보수적으로 제한하기 위해 만든 **비교 후보**이며 필수 보호로 확정하지 않았다. PCB·live에는 배포하지 않았다.

- 실제 작성: [13시트/185개 후보](candidate/stm32G474.kicad_sch). E14보다 17개 증가, U901/U902 SN74CB3Q3245PWR 두 개로 14개 DRV 신호를 분리. R6/R7/R9를 BUCK 전원으로 이동, MCU측 pull-up 추가, R506 NTC를 switched VREF로 이동.
- 확인: native ERC 0, native XML/독립 정적 대조 3534개 통과, 13개 SVG 생성. [검사 원장](E15_AUDIT_EVIDENCE.json). 전류·동작·USB 규격 합격은 아니다.
- 판단: 모든 누설을 0으로 만드는 것은 요구가 아니다. 핀 허용 범위, 모터 enable, rail 역급전, USB 전류를 구분한다. 디지털 입력의 비접속 전원 상태 전류 미보증만으로 IC 2개를 필수라고 판단하지 않는다. 더 단순한 pull-up 전원 변경/핀 상태 계약을 먼저 비교한다.
- 미완료: 간소화안 선정·검증, ROM DFU/suspend 전류, 전원 순서/ADC 누설·전환 측정. 기존 E14 [판단과 근거](../../docs/POWER_DESIGN_24V.md#e14-review)는 유지한다.
- 외부 보호 후보는 별도 [P6](../../../power_guard/verification/p6/README.md). 하중·속도 미정이며 성인 남성 팔 크기라는 정보는 제동 에너지 정격으로 환산하지 않는다.

재실행: repo root에서 node hardware/controller/tools/validate_e15_schematic.js hardware/controller/verification/e15/candidate hardware/controller/verification/e15/native/native.xml (KICAD10_FOOTPRINT_DIR 필요). baseline에는 E14 당시 owner 문서와 외부 P5 원본을 보존했다.
