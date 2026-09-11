# 현재 상태 — 하나의 기준표

## 현재 작업: S3 1차 배선 / 2026-09-11

**제작 전 진행 관리:** [JLCPCB 체크리스트 FAB-01~12](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight)를 등록했다. 기존 작업의 제한된 완료 범위와 남은 제작 단계를 구분하고, 확인한 리비전·근거·날짜로 체크한다. 다음 작업은 FAB-01/02의 전력 통로와 드라이버/측정 배선을 함께 조정하는 것이다.

**S3-DRAFT-10A 1차 배선 사본:** 선분381개·비아36개·zone0, native DRC205건·미연결231건·회로 parity0이다. 단락·구리 간격·courtyard·동박 외곽 위반은0건이며 전체 배선·전류/열·노이즈·제조 검증은 미완료다.

현재 [candidate10a PCB](../hardware/controller/verification/s3/candidate10a/stm32G474.kicad_pcb)를 같은 폴더의 프로젝트·회로·라이브러리와 함께 연다. [현재 증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json)와 [배선 원장](../hardware/controller/docs/ROUTING_PLAN.md)이 수치와 판단을 소유한다.

- C15/R201/R203/R204/TH501/R13의6개와 W상 Q5/Q6/R205/R206/R209/C_BUS9/C_BUS10의7개, 합계13개를 이동했다. W 묶음은 상대 배치·각도·면을 유지하고(-1.0,-0.5)mm 이동했으며 C11/R302는 유지했다. 외곽·4홀·U4축·J2 3시 B.Cu·J1 서비스 홀·패드/넷 계약을 보존했다. 부품 추가/삭제·종류 변화0, 실제 제조 공정 비용은 미견적이다.
- 110넷/17클래스를 실제 적용했다. 검토 적층은4층/공칭1.6mm이며 제조사 확정·USB 임피던스 검증은 남는다. 기존 최소 폭·간격과 위반 심각도는 유지했다.
- 문서 정리 중 발견한 `.pro` 저장 표현 차이는 [정확한 두 파일 비교](../hardware/controller/verification/s3/implementation/project_serialization10a.json)로 분리했다. 클래스 순서와 빈 legacy assignment 표현만 다르며 PCB·실제 규칙은 같다. native 보고서는 검사 당시 프로젝트에 결속하고, 이번에 native 검사를 다시 했다고 주장하지 않는다.
- U/V 출력과 세 상 로컬 하프브리지, 게이트/Kelvin17개 분기, HSE/ADC와 일부 로컬 연결을 반영했다. [최종 계획](../hardware/controller/verification/s3/implementation/routing_plan10a.json), [실제 저장 기록](../hardware/controller/verification/s3/implementation/write_report10a.json), [17개 분기 연결 증거](../hardware/controller/verification/s3/implementation/gate_endpoints10a.json)를 따른다. S2-08의 미연결296건에서231건이 됐으며 배선 완료율을 뜻하지 않는다.
- 09B의 W 출력50.45mm 경로와 관련30선분/12비아는 HSE 아래 투영 문제로 삭제했다. 현재는 U/V 출력과 세 상 로컬 하프브리지만 반영했으며 W→J2는 미연결이다. 엔코더 중앙을 통과한 W_SH22선분도 제외했다. W 출력→J2, 게이트/SH/SP7개 분기, VMOT_RAW/VMOT 공급·고전류GND/PGND 귀환, 접지층·통신과 나머지 로컬 연결은 미완료다. V_SN 비아2개의 접지면 분리는 미구현이므로 zone0을 유지한다.
- [클록 층간 검사](../hardware/controller/verification/s3/implementation/critical_layers10a.json)는 전력 경로·패드 투영과 클록4개 courtyard·10개 배선·2개 U1 클록 패드 사이 겹침0을 확인했다. 이 특정 도형 검사는 전체 노이즈 합격을 뜻하지 않는다. 왕복 루프·Kelvin·열·전류 용량도 미검증이다. 모터 정격은 미상이며5A RMS는 잠정 PCB 검토점이다.
- 남은 native 위반205건: U2 방열 드릴25, USB 홀4, 라이브러리68, 실크/글자108. 제조 규칙을 숨기거나 낮추지 않았다.
- 원본P7·S2-08·IOC는 보존했다. 제조·통전·commit/push 없음.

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
