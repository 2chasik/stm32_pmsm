# 현재 상태 — 하나의 기준표

> **이 문서의 P6/A8 상태는 작업 사본 기준이다. 원본 저장소는 배포하지 않았다.** 프로젝트 설정 hash 차이로 첫 복사 전에 중단했다. [실제 배포 상태/다음 확인](P6_DEPLOYMENT_HOLD.md).

2026-09-10 P6 · **관절 회로 E9 / PCB A8-E9-SYNC / 공통 전원부 CAD P5**.
목표는 [헌장](PROJECT_CHARTER.md), 다음 실행은 [HANDOFF](HANDOFF.md)를 따른다.
G1 보호·부품 검토와 G2의 되돌릴 수 있는 PCB 준비를 병행한다. **배치·배선·제작·운전 완료가 아니다.**

| 영역 | 확인된 상태 | 다음 조건 |
|---|---|---|
| 목표·예산 | 감독하 AI 팔, G4/DRV8323R/5010/AS5047P/기존1:20 유지. PCBA6개20만 원 목표 | 하중·속도·정밀도·실제 견적 |
| 관절 회로 | E9 5시트114개. 이번 native ERC0, 전체 XML110nets 생성 | 전류/회생 보호·부품·실물 검증 |
| PCB 연결 | A8-E9-SYNC 118 footprint=114전기+홀4. native schematic parity0 | 연결 일치와 실제 배치/배선은 별도 |
| PCB 배치 | 기존99개 원점/방향/면/UUID 유지, 신규19개 외부 parking. J2 구리패드만5.6→5.0mm | U2 반대면 방열부–U1 충돌부터 해결, 신규19개 배치 |
| PCB 배선 | track/via/zone0. **DRC 미통과** | [P6 상세결과](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md). footprint 내부 thermal via는 track/via count와 별개 |
| 기구 | Rev-B 외곽·홀·U4축/모터면 보존. 직선부 CAN/DC 우선, USB는 원형부 허용 | 나사/플러그/전선/높이/자석의 실제 조립 검증 |
| IOC·펌웨어 | 핀 정적 감사 유지, 이번 파일 불변 | native CubeMX 생성·FOC·고장·timeout 등8그룹 미완료 |
| USB | J6 회로와 PCB 존재. 외부 DC self-powered, 앱USB 없음 | 위치/ESD/리턴·ROM DFU/옵션바이트 실물 검증 |
| 예정 전원 | LRS-350-24 한 대,24.0V, 구매는 나중 | 실제6축 부하·케이블·설치/열 |
| 공통 전원 CAD | P5 4시트58물리부품+flag4,31named nets. 이번 CAD 불변 | D4/D5·Q3/TIMER·기동 보완의 최종 채택 |
| P6 입력 보호 검토 | D4/D5 작은 후보/대안, 복합 역접속과 고온 단락 경계 수치화 | **100nF/125°C 단락 승인 불가**, 후보 clamp peak/파형/열 미확인 |
| P6 제동 기동 검토 | PG 직접 BRAKE_REQ clamp+저항1개 보완 후보, IC 유지 | CAD 미적용. REF settling/cold-start/brownout 미완료 |
| 관절 보호·L1 | F1/TVS 미확정, L1 조건부 유지 | MLCC 실효C·L1 시동/단락/고온·분리된 관절 회생 |

## 이번 작업의 핵심

1. 사용자 조건을 [PCB 제약 원장](../hardware/controller/docs/PCB_CONSTRAINTS.md)에 고정했다. 외곽/축/면 → 커넥터 출구 → 상별 전력/gate/Kelvin → buck/MCU/센서/USB 순서다.
2. KiCad10 격리 native 검사로 E9 연결을 PCB에 옮겼다. R6/R7 값, R301 DNP, ENABLE/CAN/LED/USB/NTC/추가 캡을 반영했다. 회로/IOC/기구 원본은 변경하지 않았다.
3. J2의 copper5.6mm가pitch5.5mm보다 큰 실제 short를 고쳤다. 홀3.0mm와slots는 유지했으며 제조 공차·전류 정격까지 승인하지 않았다.
4. **U2 방열 풋프린트는 양면 구리와 관통 thermal via가 있다.** 반대면의 U1과 겹치는 문제는 재배치에서 풀어야 한다. 도형/방열 via를 지워 DRC를 통과시키지 않는다.
5. 공통 전원부는 [입력 보호 검토](../hardware/power_guard/INPUT_PROTECTION_REVIEW.md), [제동 기동 보완안](../hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)으로 구체화했다. 조건부 후보를 검증된 부품으로 몰래 확정하지 않았다.

## 검증의 경계

- 최신 파일 hash·native 실행/회귀 결과: [P6 검토 보고서](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md)와 연결된 증거. 정적 pin-number 통과는 패드 도형·간섭 통과가 아니다.
- native DRC의 exit5는 발견된 위반이다. 초기30초 timeout, sandbox HKCU 거부, 일반 사용자 격리 재검사의 정상 종료를 구분해 기록한다. 추가 ignore는 설정하지 않았다.
- P5 native ERC0과 계산 기록은 해당 시점 이력이다. P6에서 바뀐 P5 pinned 파일은 [P5 보관 안내](../hardware/power_guard/archive/p5_baseline/ARCHIVE.md)로 재현하며 옛 JSON을 새 결과로 덮어쓰지 않는다.
- 실측·SPICE·CubeMX 생성/FOC 빌드·구동·구매·발주·commit/push는 하지 않았다. 첫 제작 성공이나 정격을 보장하지 않는다.

## 바로 다음 작업

**S2 배치 초안:** DRV thermal pad의 양면 공간을 먼저 예약하고 MCU/로컬 수동소자 묶음과 분리한다. 세 상 MLCC–MOSFET–션트의 왕복 루프, gate/source 및 Kelvin를 묶어 배치한다. 이후 USB/NTC 신규부품과 CAN/서비스 부품을 넣고, 사용자가 CAD 중간 배치를 확인한 다음 배선한다.

공통 전원부는 입력 clamp/단락 peak·Q3 온도/TIMER·PG/REF 기동 보완을 병행한다. 설계 미정을 숨기거나 모든 실측이 끝날 때까지 어떤 PCB도 편집하지 못하는 순환 조건을 만들지 않는다. **시험용 PCB 준비, 최종 제조 승인, 통전/ARM은 서로 다른 단계**다.
