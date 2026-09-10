# 현재 상태 — 하나의 기준표

기준일: 2026-09-10 · **관절 E9 / PCB A6.1 / 공통 전원부 P5**.
목표: [헌장](PROJECT_CHARTER.md). 계획: [ROADMAP](ROADMAP.md).
현재 단계는 **G1 요구·회로·IOC·전원·원가 검토**이며 제작·구동 승인 상태가 아니다.

| 영역 | 실제 상태 | 다음 통과 조건 |
|---|---|---|
| 목표·예산 | 감독하 AI 팔, G4/DRV8323R/기존 1:20 유지. PCBA 6개 20만 원 목표 | 하중·속도·정밀도·실제 견적 |
| 관절 회로 | E9, 5시트 114개(DNP R301 포함). R6=2.2kΩ, SPI /256, V/W 로컬 캡 4개 추가 | 관절 최신 native ERC·부품·전원 보호 확정 |
| PCB | A6.1, 99풋프린트(95+홀 4), 트랙/via/zone 0. 이번 미수정 | E9 동기화 후 118개 예상, 배치·배선·DRC |
| IOC·펌웨어 | 핀 대조 완료. 실제 FOC·안전 상태·CAN 앱 코드 없음 | native CubeMX 생성, ADC/PWM·고장·센서·timeout 구현/빌드 |
| USB | 외부 DC self-powered 회로, 앱 USB 없음 | USB 단독전원 요구 확인·ROM DFU/옵션바이트 실물 검증 |
| 예정 PSU | LRS-350-24 한 대, 24.0V 설계 기준. 구매는 나중 | 실제 전류·6축 동시 부하·설치 적합성 |
| 공통 전원부 P5 | **4시트, 물리 부품 58개 + power flag 4개, named net 31개**. 입력 충전·순방향 차단 회로 초안 반영 | clamp·Q3/SOA/footprint·기동/고장/복구 파형 |
| 기존 제동부/P3 | 비교기·기준전압·초퍼 연결 유지. 저전압/회생 cold-start 검증 미완료 | 실제 gate·버스 peak, 제동저항 Ω/J/W·퓨즈·커넥터 |
| 관절 보호·L1 | F1/TVS 미확정, L1 조건부 유지 | 격리된 관절 보호, 전류·에너지·시동/단락/고온 검증 |
| 기구·AI | 기존 감속기/외형 보존, 상위 AI 실행 연결 없음 | 간섭·낙하·하중, 검증된 로컬 실행 경로 |

## 이번에 실제로 바뀐 범위

[P5 입력부 설계](../hardware/power_guard/INPUT_STAGE_DESIGN.md)를 별도 공통 전원부 CAD에 반영했다. LM5069-1, pass FET 후보, 상승속도 제어, raw-PSU UV/OV 감지와 수동 RUN/진단 연결을 추가했다. 기존 부품의 핀 넷 변경은 **U1.4와 Q1.5**이며, 새 입력 경로를 삽입하기 위한 변경이다. 관절 E9·PCB A6.1·IOC·기구는 보존했다.

P5는 하나의 공통 모듈이다. 58개를 관절마다 추가한 것이 아니며, 부품/조립/제동저항 비용은 미견적이다. 실제 원본 반영 여부와 대상 hash는 아래 실행 증거 및 배포 기록으로 구분한다.

## 검증 결과를 읽는 법

| 범위 | 확인한 결과 / 한계 |
|---|---|
| P5 native KiCad | 격리 실행에서 전체 ERC **0, exit 0**, XML 넷리스트와 전체 4시트 SVG 생성 성공. native 검사는 공통 전원부 대상이며 관절 E9의 새 ERC 결과가 아님 |
| ERC 정책 | 기본 ignored 4종: single_global_label, four_way_junction, simulation_model_issue, footprint_filter. P5 통과를 위해 추가 ignore한 것이 아님 |
| P5 계산 회귀 | 상승속도 모델 45개, 입력 임계 모델 37개 self-test 통과. 이상 모델/할당값 검사이지 실측이나 정격 보증이 아님 |
| P5 정적 검사·hash | 최종 실행값은 [P5_AUDIT_EVIDENCE](../hardware/power_guard/P5_AUDIT_EVIDENCE.json)를 기준으로 한다. 과거 P2 검사 수를 현재 수로 복사하지 않음 |
| 관절 E9/IOC 보존 기준 | 회로 정적 382 assertion, 5시트 114개. IOC 231 assertion, 32 physical/3 virtual, 오류주입 7/7. 이번 P5 native 결과와 구분 |
| 미완료 검사 | IOC strict는 펌웨어 실행 준비 8그룹 미완료. 전원부 strict도 미자격 조건을 남기며, native ERC 0이 이를 해제하지 않음 |
| 미실행 | 제조사 SPICE·실제 파형/온도·모터 시험, native CubeMX 생성·실제 FOC 빌드/운전 |

초기 SVG 실행은 출력 폴더 미생성 상태에서 timeout이 있었고, 폴더를 만든 뒤 성공했다. 격리 설정/프로젝트 라이브러리 수정으로 재현 가능한 CLI 경로를 확보했지만 **과거 null-memory crash의 근본 원인을 확정한 것은 아니다**. sandbox 밖 registry 접근과 Windows 관리자 권한도 구분한다. [CLI 재현 절차](../hardware/power_guard/tools/KICAD_CLI_RECOVERY.md)

과거 P2/P3/P4 JSON은 해당 시점 증거로 보존한다. P4 기준 입력 파일 40개는 [보관본](../hardware/power_guard/archive/p4_baseline/hardware/power_guard/INPUT_STAGE_DESIGN.md)에 연결되며 현재 CAD 기준은 아니다.

## 다음 작업

1. **P5 남은 부품·내량부터:** 입력 TVS D4, 출력 음전압 D5, Q3 land-pattern/고온 SOA, C31 실효값과 차단 꼬리, VIN−SENSE 차동/역극성·복구 파형. 수동 RUN과 PGD는 모터 ARM 허가가 아니다.
2. **제동·부하 경계:** P3 저전압/기준전압 기동, 제동저항·퓨즈·분기 단선과 중력 낙하. 5mF/충전 9W/wake 12W는 검증할 예산이지 보장 부하가 아니다.
3. **관절·펌웨어:** L1 시동/단락/고온, MLCC DC bias, ADC 유효 window와 안전 기동/통신 timeout, PCBA 6장 실견적.
4. **PCB는 그다음:** E9 최종 회로 검토 후 동기화·루프 배치/배선·DRC·기구 검증. A6.1을 바로 주문하거나 과거 배선을 재사용하지 않는다.

초기 12V에는 24V 제동 임계값을 혼용하지 않는다. 구매·실물 ARM/동작·Git push는 이번 파일 검토/수정과 별도다.
재개 순서는 [HANDOFF](HANDOFF.md)를 따른다.
