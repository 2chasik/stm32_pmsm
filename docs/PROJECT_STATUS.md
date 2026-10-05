# 현재 프로젝트 상태

**2026-10-05 게시 체크포인트:** 사용자 요청으로 아래 E16 최신 저장본과 관련 도구·검증·문서를 GitHub에 보관한다. PCB 설계 상태는2026-09-22 마감 그대로다. [게시/재개 정보](HANDOFF.md#github-checkpoint-2026-10-05).

**2026-09-22 E16 PCB 마감:** 사용자 요청으로 현재 묶음까지만 저장·검증하고 정리했다. 최신 critical07은107선분/14via/0zone의 부분 배선이다. native DRC498/미연결395/parity0, copper clearance/short/courtyard overlap0. 별도 문서 조건 검사에서 중앙 전력 배제 영역을 침범한 GND4선분과 DRV→gate3경로의 길이 목표 초과 하한을 확인하여 **배치·핵심 배선 미통과**로 남겼다. 게이트 저항6개 말단 연결과 벅 출력 sense는 추가됐으며, 전체 전력/귀환/Kelvin·제어·일반 신호 배선은 미완료다. [검사 증거/최신 파일](../hardware/controller/verification/e16_pcb_2026-09-21/README.md), [내일 첫 작업](HANDOFF.md#pcb-resume-2026-09-22). 자동배선 A0 도구 시험은 이전 사본에서 완료했고 현재 PCB에는 아직 채택하지 않았다. 원본/IOC 보존, 구매·제조·통전·commit/push 없음.

아래2026-09-20 문서 전용/미동기화 상태는 이번 재개 이전 이력이다.

**2026-09-20 재개 지점 확정:** 현재 문서·관련 설계/검증 자료를 GitHub에 보관하는 체크포인트다. 파트별 작업 지침 작성은 마쳤고, 다음은 남은 실물·부품·제조 입력 확인이다. [HANDOFF의 재개 순서](HANDOFF.md#pcb-resume-2026-09-20)를 따른다. 실제 PCB 설계·자동배선·시제품 시험은 이후 단계다.

**2026-09-20 파트별 작업 명세 보완:** [관절 지침](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions)에 부품 소속·상대 배치·핵심 pad 연결·단계별 판정과 전체 통합 검사를 추가했다. [배선 원장](../hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)은 실제 넷별 허용 범위와 도구 보존 조건을 소유한다. [외부 P7](../hardware/power_guard/INPUT_STAGE_DESIGN.md#p7-layout-work-instructions)도 별도 작업 단위로 정리했다. [검사 증거](../hardware/controller/verification/pcb_rules_2026-09-19/execution_2026-09-20/README.md)는 문서 대조 범위이며, 새 PCB 배치·자동배선·형상 검사는 미실시다.

**2026-09-20 사용자 우선순위: 문서 정교화가 먼저.** [구체 설계 입력](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-concrete-inputs)에 실제 적층/USB 치수, 양면 높이·M3·Ø4×2 기존 자석, 하네스, 동박/비아 손실·측정/시간·시험 목표를 작성했다. 사용자에게 하우징 공간 조정이 가능함을 확인했다. 목표 선택과 실측/제조 합격을 구분하며 제13.8절의 남은 실물/조달/제조 입력을 먼저 닫는다. 현재 CAD 동기화·배치·배선은 진행하지 않는다.

**2026-09-19 현재 채택본:** 관절 [E16](../hardware/controller/verification/e16/README.md)과 외부 [P7](../hardware/power_guard/verification/p7/README.md). 회로 작성·정적 연결/ERC 검사를 마쳐 시제품 PCB 입력으로 선택했다. E15/P6 확대안은 미채택 보존본이다. 관절12시트168개·추가0개, 외부6시트88개(P6대비100개 감소). 두 ERC0, native대조3301/893개, 외부 기동216조건 및 설계검사15개 통과.

**다음은 설계 입력 문서의 남은 자료 확보다. PCB 동기화·배치는 이 단계 뒤다.** S3-11 PCB는 그대로 보존되어 E16과 아직 미동기화다. 기존 기구 datum/축/J2/SWD 조건을 보존하고 새 사본으로 시작한다. [입력·범위·후속 시험](../hardware/controller/docs/POWER_DESIGN_24V.md#e16-layout-baseline)을 따른다. USB suspend/ROM, 실제 clamp·발열·제동, 단선된 관절 에너지와 최종 팔 성능은 검증 완료가 아니다. 문서나 ERC 합격으로 제조·구동을 승인하지 않는다.

<a id="e15-review-decision"></a>
E15 DRV bus-switch2개/17부품 및 P6 분기 active6세트 확대는 채택하지 않기로 결정했다. 같은 후보 선택 검토를 다음 작업의 기본 시작점으로 반복하지 않는다.

## 보존한 S3 작업 상태와 후속 배선 방식

아래 S3 기록의 문서 갱신2026-09-18 / CAD·native 기록2026-09-11. [S3-DRAFT-11 PCB](../hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb)를 같은 폴더의 프로젝트·회로·라이브러리와 함께 연다. 수치·파일 해시는 [현재 증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json), 판단과 대안은 [배선 원장](../hardware/controller/docs/ROUTING_PLAN.md)이 소유한다.

**다음 작업 방식 확정(2026-09-18):** [핵심 직접 설계 + 일반 신호 자동배선](../hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)을 기본으로 진행한다. 먼저 중요한 배선·귀환을 정리하고 보호한 뒤 작은 신호 묶음에서 도구/규칙 보존을 검사한다. [검사·결과 비교 자동화/변경점 중심 검토/반복 회로 재사용/제작 조건 조기 확인](../hardware/controller/docs/ROUTING_PLAN.md#workflow-efficiency)도 다음 작업에 함께 적용한다. 이번에는 문서만 반영했으며 실행 절차 구현·자동배선 실행·재사용 적용·사용량 절감 측정은 아직 없다.

**현재 CAD 반영:** W상→J2 출력과 퓨즈–벌크/TVS·입력 접지 일부를 연결하고 드라이버 출구·온도 측정선을 조정했다. 게이트·측정 20/24개 분기 연결 확인; 미연결 U_SH, V_GL, V_GH, W_GH. 선분 607개·비아 70개·zone 0개, native DRC 위반 201건·미연결 218건·회로 parity 0건이다. 전체 배선·제조·구동 검증은 미완료다.

- 부품 종류·구매 수량 변화 0개. S2-08 대비 허용한 배치 변경은 22개이며, 외곽·장착홀·U4 축/면·J2 3시·J1 서비스 홀·패드/넷 계약을 유지했다.
- 기존 Q6 전력 패드 2개의 엔코더 중앙 영역 침범을 새로 발견했다. W 묶음을 추가로 왼쪽 0.5mm 옮겼고, 패드와 배선까지 범위를 넓힌 native 검사를 기록했다. 이전 HSE 검사로 엔코더 패드까지 확인했다고 하지 않는다.
- 구리 간격·단락·courtyard·동박 외곽·dangling·회로 parity의 최종 결과와 gate 실제 연결은 증거 파일을 따른다. 이 도형 결과는 게이트 왕복·Kelvin·전류/열·전체 노이즈 합격이 아니다.
- 110넷/17클래스와 검토용 4층/공칭 1.6mm 적층을 유지했다. 새 PCB·프로젝트·규칙 묶음으로 native 검사를 수행했으며, 이전10A의 프로젝트 저장 표현 예외를 새 파일에 적용하지 않는다.
- 전체 FET/로컬캡 공급, 션트→벌크→입력 고전류 귀환, 게이트/측정 전기 검토, MCU/DRV 전원·신호·USB/CAN·GND 면과 제조 문제가 남는다. Kelvin 비아의 실제 저장 UUID와 면 분리 미구현 상태는 [쓰기 기록](../hardware/controller/verification/s3/implementation/write_report11.json)에 있다.
- [제작 체크리스트 FAB-01~12](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight)는 모두 미완료다. 일부 배선 진전만으로 체크하지 않았다. 5A RMS/상은 모터 정격이 알려지지 않은 상태의 잠정 PCB 검토점이다.
- P7/S2-08/IOC와 [S3-10A의 당시 입력·증거](../hardware/controller/archive/s3_draft10a/ARCHIVE.md)를 보존했다. 사용자 요청에 따라 현재 문서·CAD·검증 이력을 기존 GitHub main에 함께 반영한다. [마감 범위·재현 조건](WORK_HISTORY.md#github-s3-checkpoint)과 Git 이력을 확인한다. 제조·통전은 수행하지 않았다.

## 아래는 보존한 P7 원본의 상태와 종료 기록

> **현재 마감 기준 P7.** native 검사는 [P7 증거](../hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json), 실제 폴더·Git 반영은 [마감 기록](SESSION_CLOSE_P7.md)을 확인한다. [P6 보류와 P7 처리 경계](P6_DEPLOYMENT_HOLD.md).

2026-09-10 P7 · **관절 회로 E9 / PCB A8.1-E9-J2-SOLDER / 공통 전원부 CAD P5**.
목표는 [헌장](PROJECT_CHARTER.md), 다음 실행은 [HANDOFF](HANDOFF.md)를 따른다.
G1 보호·부품 검토와 G2의 되돌릴 수 있는 PCB 준비를 병행한다. **배치·배선·제작·운전 완료가 아니다.**

| 영역 | 확인된 상태 | 다음 조건 |
|---|---|---|
| 목표·예산 | 감독하 AI 팔, G4/DRV8323R/5010/AS5047P/기존1:20 유지. PCBA6개20만 원 목표 | 하중·속도·정밀도·실제 견적 |
| 관절 회로 | E9 5시트114개, 전기 연결 유지. J2의 구현을 직납 패드로 변경 | 최종 native 결과는 P7 증거. 전류/회생 보호·부품·실물 검증 |
| PCB 연결 | A8.1-E9-J2-SOLDER 118 footprint=전기 기능114개+홀4개. 구매 부품 수와 다름 | 연결 일치와 실제 배치/배선은 별도 |
| PCB 배치 | J2 외117개 footprint 보존, 신규19개 외부 parking. J2는 F.Cu 직납 패드3개 | U2 반대면 방열부–U1 충돌부터 해결, 신규19개 배치 |
| PCB 배선 | track/via/zone0. **DRC 미통과 / 배선 전 단계** | footprint 내부 thermal via는 track/via count와 별개. 최신 위반 수는 P7 증거 |
| 프로젝트 규칙 | 실제 .pro 보존. 기존40개 netclass 할당이 없고 패턴도 없어 Default로 귀결 | **배선 전에** 대상 net/클래스·폭/간격·비아/차동 규칙을 공식 재정의하고 적용 확인 |
| 모터 접속 | J2 1=U/2=V/3=W,4×5mm/pitch5.5mm 직납. BOM/실장좌표 제외 | [패드 근거·전선 고정·남은 검증](../hardware/controller/docs/MOTOR_SOLDER_PADS.md) |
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
2. P6의 E9 연결 동기화를 유지하고 P7에서 J2 구현만 변경했다. R6/R7 값, R301 DNP, ENABLE/CAN/LED/USB/NTC/추가 캡 연결은 유지한다. IOC·기구 형상은 변경하지 않았다.
3. 사용자 명시 승인에 따라 MR60을 제거하고 J2를 **F.Cu/F.Mask 직납 패드**로 바꿨다. 구멍·F.Paste·커넥터3D가 없으며 납땜선 굵기·전류·열·고정 강도는 아직 미검증이다. 다른117개 footprint를 보존했다.
4. **U2 방열 풋프린트는 양면 구리와 관통 thermal via가 있다.** 반대면의 U1과 겹치는 문제는 재배치에서 풀어야 한다. 도형/방열 via를 지워 DRC를 통과시키지 않는다.
5. 공통 전원부는 [입력 보호 검토](../hardware/power_guard/INPUT_PROTECTION_REVIEW.md), [제동 기동 보완안](../hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)으로 구체화했다. 조건부 후보를 검증된 부품으로 몰래 확정하지 않았다.

## 검증의 경계

- 최신 파일 hash·native 실행/회귀·배포 결과는 [P7 증거](../hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json)를 따른다. [P6 보고서](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md)의 수치는 당시 이력이다. 정적 pin-number 통과는 패드 도형·간섭 통과가 아니다.
- native DRC의 exit5는 발견된 위반이다. 초기30초 timeout, sandbox HKCU 거부, 일반 사용자 격리 재검사의 정상 종료를 구분해 기록한다. 추가 ignore는 설정하지 않았다.
- P5 native ERC0과 계산 기록은 해당 시점 이력이다. P6에서 바뀐 P5 pinned 파일은 [P5 보관 안내](../hardware/power_guard/archive/p5_baseline/ARCHIVE.md)로 재현하며 옛 JSON을 새 결과로 덮어쓰지 않는다.
- 실측·SPICE·CubeMX 생성/FOC 빌드·구동·구매·발주는 하지 않았다. GitHub 업로드는 최신 사용자 승인으로 마감 범위에 포함하며 결과는 마감 기록/Git 이력으로 확인한다. 첫 제작 성공이나 정격을 보장하지 않는다.

## 바로 다음 작업

**S2 배치 초안:** DRV thermal pad의 양면 공간을 먼저 예약하고 MCU/로컬 수동소자 묶음과 분리한다. 세 상 MLCC–MOSFET–션트의 왕복 루프, gate/source 및 Kelvin를 묶어 배치한다. J2 직납선 출구·하우징 고정과 B.Cu→F.Cu 상전류 경로도 확보한다. 이후 USB/NTC 신규부품과 CAN/서비스 부품을 넣는다. **netclass 할당/규칙을 재정의하고 사용자가 CAD 중간 배치를 확인한 다음 배선한다.**

공통 전원부는 입력 clamp/단락 peak·Q3 온도/TIMER·PG/REF 기동 보완을 병행한다. 설계 미정을 숨기거나 모든 실측이 끝날 때까지 어떤 PCB도 편집하지 못하는 순환 조건을 만들지 않는다. **시험용 PCB 준비, 최종 제조 승인, 통전/ARM은 서로 다른 단계**다.
