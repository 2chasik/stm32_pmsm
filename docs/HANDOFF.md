# 다음 작업 인수인계 — E16 PCB 부분 배선 마감

<a id="github-checkpoint-2026-10-05"></a>
## 2026-10-05 GitHub 보관

사용자가 최신 버전의 GitHub 업로드를 요청했다. critical07과 관련 PCB/배치 계획·검증 원본·자동배선/보기 도구·문서를 함께 커밋/게시하는 범위다. CAD 상태와 다음 설계 순서는 아래2026-09-22 마감 그대로이며 새 배선은 하지 않는다. 게시 검사 기록은 [publication-2026-10-05.json](../hardware/controller/verification/e16_pcb_2026-09-21/publication-2026-10-05.json), 원격 반영은 이 체크포인트의 Git commit과 origin/main으로 확인한다.

<a id="pcb-resume-2026-09-21"></a>
<a id="pcb-resume-2026-09-22"></a>
## 2026-09-22 현재 묶음 마감 / 다음 사용자 재개 때 계속

기준 commit7651662. 사용자는 하우징 F14/B4mm+중앙 포켓을 승인했고 자석/리드 미확인 때문에 독립 CAD를 멈추지 말라고 했다. 마지막 지시는 현재 묶음까지만 검증·문서화하고 내일 이어가자는 것이다. **현재는 정리 후 작업을 멈춘 상태이며 새 배선·설치·자동 실행을 시작하지 않는다.** 당시 commit/push 요청은 없었으며 2026-10-05 게시 요청은 위 절에 별도로 기록했다.

1. **실제 기준:** [critical07 PCB](../hardware/controller/verification/e16_pcb_2026-09-21/critical07/stm32G474.kicad_pcb), [상태·검사·파일 해시](../hardware/controller/verification/e16_pcb_2026-09-21/README.md). 107선분/14via의 부분 배선이며 P/R/A/I 미통과다. 같은 폴더의 project/schematic/library를 함께 사용한다. 이전 placement02/LED 시험본이나 S3-11로 되돌아가 시작하지 않는다.
2. **내일 첫 작업은 전역 배치/통로 수정:** 독립 감사에서 B01 고전류 GND4선분의 중앙 `[94,106]²` 침범, DRV→Q2/Q3/Q4 gate의20mm 목표 초과 하한을 발견했다. U2–세 상–buck/MCU 경계를 함께 조율하고 거리·전력/귀환 폭·센서 배제를 먼저 검사한다. 게이트 저항6개 국부 연결≤2mm와 기본 DRC의 copper/short/courtyard0만으로 배치 합격을 내리지 않는다.
3. **핵심 경로:** 좌표/넷이 유지된 것만 critical-plan07에서 재사용한다. 전체 VMOT/phase/고전류 왕복, gate/source와 shunt 독립 Kelvin·면 격리, nSHDN/VDRAIN sense, MCU bypass/HSE/ADC/USB/CAN 직접 경로는 미완료다. 이전 placement02의 HSE12+LED6 배선은 현재 PCB에 없다. Kelvin 분리 전 GND fill 금지. 변경된 이웃/반대면과 전체 통합 검사를 함께 수행한다.
4. **자동배선 준비는 재설치하지 않는다:** Freerouting2.3.0+Java25 GUI 경로의 A0 시험/DSN·SES/copper-only 전달 검증은 완료했다. headless 클래스 제외는 이 버전에서 실패했고 raw SES는 H1~4 좌표를 반올림한다. 허용16넷·기존 구리/비동박 보존·native DRC 차이 기준을 유지한다. P/R/면 조건 뒤 A0→A1~A4를 작은 묶음으로 진행한다. probe06 결과는 도구 시험이며 현재 PCB의 A 통과가 아니다.
5. **보기·환경:** localhost8766은 `_review/live-e16/work` 저장 사본을 표시하며 GUI 미저장 편집이 아니다. 현재 critical07을 게시했다. `_review/live-e16/inspection-placement02`는 이전 고정 검토 사본이니 덮어쓰지 않는다. [설치/검사 환경](../README.md#development-environment), [기존 도구 실행 조건](../hardware/controller/tools/README.md)을 사용한다. 모든 다음 출력은 새 폴더로 만든다.

입력 미정/제조 특수홀·USB 홀 간격·실크/라이브러리·실물 조립/동작 검증은 계속 열려 있다. 원본 S3/E16/외부 P7/IOC를 보존했고 제조·통전·구매는 수행하지 않았다. 아래는 이전 문서 단계와 S3 작업의 이력이며 현재 중단/미동기화 지시가 아니다.

<a id="pcb-resume-2026-09-20"></a>
## 2026-09-20 GitHub 재개 체크포인트

사용자는 현재 문서와 관련 자료를 GitHub에 보관하고 다음 작업을 이어가기로 했다. **파트별 작업 지침은 정리됐으며, 아래 남은 입력 확인부터 재개한다.** 원칙 목록을 처음부터 다시 작성하거나 E15/P6 후보 선정을 반복하지 않는다.

1. **기준 파일 확인:** 관절은 [E16 candidate](../hardware/controller/verification/e16/candidate/stm32G474.kicad_sch), 외부 전원은 [P7 candidate-final](../hardware/power_guard/verification/p7/candidate-final/power_guard.kicad_sch). PCB는 [S3-11](../hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb) 보존본이며 E16과 아직 미동기화다. P7의 중간 candidate나 관절의 역사적 P7 PCB와 혼동하지 않는다.
2. **남은 입력부터 확정:** [제13.8절](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-concrete-inputs)의 자석 자화/고정·하우징 단면/모터 리드, mating plug, 전부품 구매명세/최대 외형, 제조 적층/동박/특수 공정, 외부 P7 기구 치수를 진행한다. Ø4×2mm 자석·M3·하우징 조정 가능은 사용자 확인 사항이다. 확보한 자료와 미정을 갱신하고 해당 배치에 영향을 주는 조건을 먼저 닫는다.
3. **그다음 CAD 단계:** E16으로 새 사본을 동기화하고 실제 pin/net/footprint·실장 제외를 대조한다. 전체 공간·전력/귀환 통로를 먼저 확보한 뒤 [제14절](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions)의 파트별 P/R/A/I 판정을 적용한다. 원본과 GUI에 열린 파일은 덮어쓰지 않는다.
4. **자동배선은 검증 후 확대:** [제6절](../hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)의 정확한 넷 목록만 사용한다. 핵심 경로를 직접 설계·보호한 뒤 A0로 규칙 전달과 기존 구리 보존을 확인한다. 통과하면 A1~A4를 한 묶음씩 진행하며 전체 통합 검사를 반복한다. 외부 P7은 별도 기판/직접 배선 대상이다.

문서·넷리스트 대조는 완료됐지만 새로운 PCB의 기구/도형 검사, DSN/SES 왕복과 실물 시험은 미실시다. [게시 범위·검사 기록](../hardware/controller/verification/pcb_rules_2026-09-19/publication_2026-09-20/README.md), [직전 문서 검증](../hardware/controller/verification/pcb_rules_2026-09-19/execution_2026-09-20/README.md)을 참고한다. 이 GitHub 보관 작업에서는 새로운 CAD 설계나 통전·구매를 수행하지 않는다.

**파트별 실행 기준:** [제14절](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions)의 부품 소속·상대 배치·pin/net 경로와 P/R/A/I 판정을 사용한다. [자동배선 계약](../hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)의 정확한 허용 넷만 작은 묶음으로 다루고, 부품 이동·zone 변경 때 이웃과 전체 귀환을 재검사한다. 외부 전원은 [P7 전용 지침](../hardware/power_guard/INPUT_STAGE_DESIGN.md#p7-layout-work-instructions)을 따른다. 이번에는 문서와 대조 명세만 작성했다. 현재 PCB나 도구가 이 계약을 이미 만족한다고 해석하지 않는다.

**2026-09-20 사용자 우선순위: 문서 정교화가 먼저.** [구체 설계 입력](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-concrete-inputs)에 실제 적층/USB 치수, 양면 높이·M3·Ø4×2 기존 자석, 하네스, 동박/비아 손실·측정/시간·시험 목표를 작성했다. 사용자에게 하우징 공간 조정이 가능함을 확인했다. 목표 선택과 실측/제조 합격을 구분하며 제13.8절의 남은 실물/조달/제조 입력을 먼저 닫는다. 현재 CAD 동기화·배치·배선은 진행하지 않는다.

<a id="requirements-first"></a>
**2026-09-19 현재 채택본:** 관절 [E16](../hardware/controller/verification/e16/README.md)과 외부 [P7](../hardware/power_guard/verification/p7/README.md). 회로 작성·정적 연결/ERC 검사를 마쳐 시제품 PCB 입력으로 선택했다. E15/P6 확대안은 미채택 보존본이다. 관절12시트168개·추가0개, 외부6시트88개(P6대비100개 감소). 두 ERC0, native대조3301/893개, 외부 기동216조건 및 설계검사15개 통과.

**다음은 설계 입력 문서의 남은 자료 확보다. PCB 동기화·배치는 이 단계 뒤다.** S3-11 PCB는 그대로 보존되어 E16과 아직 미동기화다. 기존 기구 datum/축/J2/SWD 조건을 보존하고 새 사본으로 시작한다. [입력·범위·후속 시험](../hardware/controller/docs/POWER_DESIGN_24V.md#e16-layout-baseline)을 따른다. USB suspend/ROM, 실제 clamp·발열·제동, 단선된 관절 에너지와 최종 팔 성능은 검증 완료가 아니다. 문서나 ERC 합격으로 제조·구동을 승인하지 않는다.

<a id="e15-review-decision"></a>
E15 DRV bus-switch2개/17부품 및 P6 분기 active6세트 확대는 채택하지 않기로 결정했다. 같은 후보 선택 검토를 다음 작업의 기본 시작점으로 반복하지 않는다.

1. [문서 정책](DOCUMENTATION_POLICY.md), [요구 기준](../hardware/controller/docs/REQUIREMENTS.md), [E16 전원 계약](../hardware/controller/docs/POWER_DESIGN_24V.md#e16-layout-baseline), [PCB 상세 수락 조건8개](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-detailed-acceptance)를 읽는다. 74개 규칙은 유지하며 [구체 입력 제13절](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-concrete-inputs)의 미확인 자료를 먼저 닫는다. 현재 배치·배선은 하지 않는다. 한 관절부터/USB-only 업데이트/하중·속도 미정은 다시 질문하지 않는다.
2. **문서 입력 확정 이후의 후속 단계:** E16을 S3의 새 작업 사본에 동기화하고, 168전기심볼과 PCB pad/testpoint/실장 제외 항목을 구분해 수량·핀/넷을 대조한다. 원본 S3와 GUI에 열린 파일은 덮어쓰지 않는다.
3. **후속 CAD 단계에서** 기존 배선 보존·새 부품 배치·커넥터 접근성/전력귀환/Kelvin을 검토한다. 외부 P7은 별도PCB이며6개관절보드에 복제하지 않는다.
4. PCB/제조 전 검사와 시제품 시험의 미실시 상태를 유지한다. IOC8개 firmware 게이트는 여전히 미구현이다.

## 보존한 S3 배선 메모 / 지침2026-09-18 · CAD 기준2026-09-11

아래는 이전 S3 진행 상황과 미완료 경로를 찾기 위한 기록이다. 현재 실행 순서·넷 허용 범위·새 기준본 선정은 위 재개 체크포인트와 E16 작업 지침이 우선한다.

현재 [S3-DRAFT-11 candidate11](../hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb)와 [증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json)를 사용한다. 실제 진행 수치는 [STATUS](PROJECT_STATUS.md), 제작 체크는 [배선 원장 FAB-01~12](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight)가 소유한다. 사용자 배선·필요한 국부 재배치 승인은 유효하다.

**다음 작업의 기본 방식:** [배선 원장 제6절](../hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)에 따라 배치·핵심 배선을 직접 설계하고, 일반 신호는 로컬 자동배선한 뒤 검증·수정한다. 먼저 아래2~5의 민감 경로·귀환/기준면·보호 대상을 정리한다. Freerouting 설치/버전·실제 넷 허용 목록·규칙/잠금 보존을 작은 묶음에서 확인한 다음 범위를 늘린다. 배선 전체를 자동으로 맡기거나 모든 일반 신호를 다시 하나씩 직접 작성하는 방식을 기본으로 삼지 않는다. 현재11에서는 이 자동배선 시험을 아직 실행하지 않았다.

**효율 개선도 함께 적용:** [제6.4절](../hardware/controller/docs/ROUTING_PLAN.md#workflow-efficiency)에 따라 먼저 기존 검사 도구를 묶어 기준본의 전체 결과와 변경 요약을 만드는 실행 절차를 준비한다. 핵심 경로를 보호한 뒤 작은 자동배선 시험과 연결하고, 전체 검사 원본은 유지하면서 새 문제·변경 도형을 먼저 검토한다. U/V/W의 조건이 맞는 로컬 회로만 재사용하고 배치·배선에 영향을 주는 제조 적층·비아 공정·부품 크기/조달 미정은 해당 작업 전에 문서로 확정한다. 초기 설정·검사·수정까지 포함해 효율을 비교한다. 이번에는 이 지침만 기록했으며 실행 도구 구현이나 CAD 복제는 하지 않았다.

1. 새 사본에서 시작하고 GUI에 열린 CAD는 덮어쓰지 않는다. [최종 병합 계획](../hardware/controller/verification/s3/implementation/routing_plan11.json)·배치·입력 해시를 확인한다. 이전10A 프로젝트의 저장 표현 예외를 새 파일의 변경 근거로 사용하지 않는다.
2. 게이트·측정 20/24개 분기 연결 확인; 미연결 U_SH, V_GL, V_GH, W_GH. 남은 가지와 긴 GH–SH/GL–PGND/SP–SN 왕복을 함께 다듬는다. 단순 연속성과 전기적 루프 품질을 구분한다. 새 W 출력이 비운 U2 아래 비아 통로를 유지한다.
3. 전체 FET/로컬캡 VMOT 공급과 션트 고전류 귀환을 완성한다. 현재 입력50선분/18비아와 W 출력30선분/12비아는 부분 범위다. 얇은 PGND/SN 선을 상전류 귀환으로 사용하지 않는다.
4. 전력 패드·배선의 엔코더 예약 영역과 PHASE/SH의 HSE 투영을 다시 검사한다. 기존 Q6 패드 침범은 이번에 수정했다. 0.2mm SP Kelvin은 실제 branch/동박에 결속한 별도 분류이며 넷 전체의 금지 면제가 아니다.
5. [쓰기 기록](../hardware/controller/verification/s3/implementation/write_report11.json)의 실제 Kelvin 비아 UUID로 면 격리와 합류 위치를 구현한 뒤 GND zone을 만든다. 현재 zone0은 분리 구현 완료가 아니다. 온도 필터의 이동·우회와 ADC 기준면도 검토한다.
6. DRV VM/charge-pump/buck·MCU 공급/바이패스와 민감 로컬 배선은 직접 설계한다. 일반 신호부터 자동배선을 시험하고 reset/BOOT·PWM/SPI/엔코더/SWD는 조건을 확인한 넷만 추가한다. USB/CAN은 각 통신 조건·기준면/ESD를 별도 검토하며 USB의 실제 제조 적층/차동/리턴 및 [USB 단독 업데이트 전원/전환 조건](../hardware/controller/docs/POWER_DESIGN_24V.md#usb-service-power)을 확인한다. 결과의 보호 배선 보존·native DRC·실제 연결·귀환을 검사한 뒤 새 리비전에 채택한다.
7. 방열 드릴·USB 홀·라이브러리·실크의 남은 제조 문제를 해결하고 FAB 조건에 따라 검사/견적/제조 파일을 닫는다. 전류·열·파형 실측은 시제품 수령 후의 검증된 로컬 제어 범위에서 진행한다.
8. 기본 verify_pre_pcb.js는 현재11의 부분 배선 증거만 검사한다. 10A 검사는 archive/s3_draft10a 안의 도구로 재현하고 --historical-s2-08/P7을 구분한다. 원본·IOC와 과거 native 기록을 보존한다. 문서·CAD·검증 이력의 GitHub 반영 범위는 [마감 기록](WORK_HISTORY.md#github-s3-checkpoint)을 따른다. 현재 검사 경로는 C:/manipulator에 결속돼 있으므로 다른 checkout에서는 [재현 한계](../hardware/controller/verification/s3/README.md#검사-환경과-보관-파일)를 먼저 읽는다. 제조·통전은 수행하지 않았다.

## 아래는 P7 종료 및 S2 최초 진입의 보존 기록

> **현재 마감 기준 P7.** native 결과는 [P7 증거](../hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json), 실제 폴더·Git 반영은 [마감 기록](SESSION_CLOSE_P7.md)을 확인한다. [P6 보류 후 원본 .pro 보존 방침](P6_DEPLOYMENT_HOLD.md)을 유지한다.

2026-09-10. README → PROJECT_CHARTER → [PROJECT_STATUS](PROJECT_STATUS.md) → 이 문서 → 분야별 원장을 읽는다.
주 저장소: D:/__PROJECT/manipulator/stm32_pmsm, origin https://github.com/2chasik/stm32_pmsm.git.
감속기는 별도 D:/__PROJECT/manipulator/cycloid3D다. dirty 상태에서 pull/reset/덮어쓰지 않는다.

**최신 사용자 종료 지시:** 오늘은 추가 재배치 없이 현재 J2 변경·검증 결과를 문서화하고 실제 폴더/GitHub에 반영한다. 다음 배치에서는 **기존 소자도 이동 가능**하다고 승인했다. 오늘의117개 footprint 보존 결과를 영구 위치 잠금으로 해석하지 않는다. 다음 세션은 이 읽기 순서대로 상태·P7 배포/commit 기록·실제 CAD hash를 확인한 뒤 제2절 S2부터 시작한다.

## 1. 현재 리비전과 멈춘 정확한 위치

- 관절 **E9 5시트114개**, P7 native ERC0. J2 구현 변경 외 전기 연결 유지, IOC 불변.
- PCB **A8.1-E9-J2-SOLDER 118 footprint=전기 기능114개+홀4개**, P7 native schematic parity0. 신규19개 외부 parking,track/via/zone0. J2는 구매 부품이 아니며 **현재 PCB는 배치 완료도 제조용도 아니다.**
- J2를 **4×5mm/pitch5.5mm F.Cu 직납 패드3개**로 변경하고 다른117개 footprint를 보존했다. J2는 F.Paste/구멍/커넥터3D가 없고 BOM/실장좌표에서 제외한다. 치수·상순서·조립 경계는 [MOTOR_SOLDER_PADS](../hardware/controller/docs/MOTOR_SOLDER_PADS.md).
- native DRC가 지적한 **U2 반대면 EP/thermal via와 F.Cu U1 충돌**은 아직 해결 전. QFN thermal via를 없애거나 반대면 pad를 지우지 말고 부품군을 재배치한다.
- [PCB_CONSTRAINTS](../hardware/controller/docs/PCB_CONSTRAINTS.md)가 현재 배치 요구 원장이다. P7 native DRC224건/미연결296건, J2 관련 위반0건이며 읽기 전용 회귀45개 통과다. 실행 입력·hash·배포 여부는 P7 증거를 확인한다. [P6 결과](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md)는 당시 기록이다.
- 실제 `.pro`는 보존한다. 이전40개 netclass 할당과 패턴이 없어 현재 Default로 귀결된다. **배선 전에** E9 net/클래스·배선 규칙을 정식 재정의하고 실효 적용을 확인한다. 파일이 왜 달라졌는지는 추정하지 않는다.
- 공통 전원부 CAD는 **P5,4시트58물리+flag4,31named nets** 그대로다. [P6 입력 보호](../hardware/power_guard/INPUT_PROTECTION_REVIEW.md)와 [PG 보완안](../hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)은 **CAD 미적용 검토**다.

## 2. 다음 실제 PCB 작업: S2

**최신 사용자 결정:** MR60 대신 모터3선 직접 납땜으로 변경하라고 승인했다. P7에 이를 반영했으므로 채택 여부를 다시 묻거나 과거 MR60 지시로 복원하지 않는다. 패드 전류·선 굵기·하우징 고정·수리성 검증은 별개다.

1. source hash와 GUI 열림 상태를 확인하고 사본에서 시작. native output과 임시 생성 PCB를 최종 source로 혼동하지 않는다.
2. Rev-B arc/chord/H1–4 및 U4 (100,100) B.Cu를 보존. 4층/공칭1.6mm. 엔코더축은 가공 구멍이 아니다.
3. 사용자 승인 범위에서 **기존 소자도 이동**하며, U2 EP/thermal via를 **모든 구리층에서** 고려해 MCU 클러스터와 분리한다. F.Cu tall부품과 B.Cu 저상부품을 단순히 독립 공간으로 보지 않는다. 외곽/장착홀/U4 축 고정과 면·높이 제약은 유지한다.
4. Q1/2–R207–C_BUS2/3, Q3/4–R208–C_BUS7/8, Q5/6–R209–C_BUS9/10을 먼저 배치. 게이트/source return·Kelvin·U2 CP/VM/VREF·buck 루프를 실제 패드 기준으로 검토한다.
5. 크리스털/Y1/loadC/MCU bypass/ADC필터/엔코더 로컬 C를 부품군으로 배치. 이전 A6.1 중심거리만 보고 전기적 배치 완료라고 하지 않는다.
6. **J3 CAN 하나/J5 DC는 절단면 우선**. 삭제된 CAN J4를 복원하지 않는다. J6 USB-C는 좁으면 원형부 허용. J1 SWD는 측면 삽입형(수직 핀 금지), J1과 J2 UVW 직납선 출구는 원형부 허용. 커넥터 탈착 공간과 J2 전선의 하우징 고정·굽힘·B.Cu→F.Cu 상전류 경로를 확인한다. D3는 D2 왼쪽, LED 둘 다 뚜껑면.
7. 신규19개 parking 해소, 도형/홀/양면 copper·courtyard/기구 간섭 확인 → 사용자 중간 CAD 확인. 0/90°는 기본 정렬 규칙이며 핵심 루프/곡면 커넥터와 충돌하면 근거를 남긴다.
8. 배선 전에 이전40개 할당의 의도를 대조해 E9 대상 netclass/폭/간격/비아/USB 차동 규칙을 재정의한다. 실제 적용을 확인한 뒤 배선한다. 전체 GND를 고전류 class로 묶어 리턴 경로 설계를 대신하지 않는다.

**A8.1-E9-J2-SOLDER에서 새 회로를 다시 그릴 필요는 없다.** P7 증거와 실제 파일 hash를 확인하고 S2부터 이어간다. 과거 A7 임시 라우팅/8월 도구를 현재 source 위에 실행하지 않는다.

## 3. 병행할 전원 설계 검토

공통 모듈 U1/Q1/J1과 관절의 같은 ref는 다른 부품이다.

- D4 SMCJ28A-E3/57T, D5 SS10P6-M3/86A는 조건부 시제품 후보. 큰 STPS30M60S는 peak가 필요할 때 대안. **소형D5의10A 시험점을 실제hard-short 최대값으로 가정하지 않는다.**
- Q1 60V+RAW−24V+TVS clamp의 복합 조건은 부족하다. 무전원 배선/극성 제한은 비용 절감 제안이지 사용자 확정 요구가 아니다. 충전 상태 역접속까지 요구되면 U1/TVS/Q1 전체를 재검토한다.
- Q3/100nF/Tmb125°C를 승인하지 않는다.47/33/22nF와 온도/tail 민감도는 검토 문서에 있다. Fig.3 hot10ms 판독을1ms로 오정정하지 말고 Fig.5 열응답과 함께 보수 검토한다. 타이머를 자동 축소하지 않는다.
- PG 보완 후보: **U2.3 READY_REF→BRAKE_REQ, R23=12k, R27=8.2k BRAKE_REQ→PGND**. 새 IC 없이 저항1개. 정상 임계는 유지되지만 REF settling/빠른 brownout/cold-start는 별도다. 아직 CAD 변경하지 않았다.
- 제동저항 Ω/J/W,분기 fuse/TVS,isolated 관절 회생·중력 낙하,초기12V 보호가 미완료. 예정 LRS-350-24/24.0V는 구매 나중.5mF/9W/12W는 할당값이다.

운전 범위가 달라지는 선택은 명시하고 필요한 사용자 결정을 받는다. 보수적인 조건부 계산은 실측을 대신하지 않으며, 보호 미완료를 감추고 제조 gate를 닫지 않는다.

## 4. 재검사

저장소 루트에서 읽기 전용:

```powershell
git status --short
node hardware/controller/tools/verify_pre_pcb.js
node hardware/controller/tools/check_pcb_constraints.js --self-test
node hardware/controller/tools/validate_schematic_requirements.js
node hardware/controller/tools/check_e9_design_limits.js
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node hardware/power_guard/tools/check_input_protection.js --self-test
node hardware/power_guard/tools/check_brake_pg_clamp.js --self-test
node docs/check_docs.js
```

새 도구의 --strict는 현재 미자격으로 exit1이다. P5 이력 재현:

```powershell
node hardware/power_guard/tools/verify_p5.js --overlay hardware/power_guard/archive/p5_baseline
```

P5/P6 evidence를 현재 PCB 보존 증거로 재사용하지 않는다. `verify_pre_pcb.js`의 기본 검사는 P7이며 P6 이력은 `--historical-p6`로 `archive/p6_baseline` 입력을 검사한다. 최신 수치와 배포 여부는 P7 증거를 따른다.

## 5. KiCad와 파일 안전

[CLI 격리 절차](../hardware/power_guard/tools/KICAD_CLI_RECOVERY.md) 및 [PCB runner](../hardware/controller/tools/run_kicad_board_isolated.ps1)를 사용한다. runtime은 임시 전용 폴더,DRC output은 새JSON,SVG output은 새폴더,timeout≤60초. source SHA/actual exit/stderr를 기록한다.

DRC exit5는 위반 발견이며 memory crash가 아니다. HKCU 오류는 sandbox밖 일반 사용자 실행이 필요할 수 있지만 관리자 권한이나 registry삭제로 해결하지 않는다. 예전null-memory crash 근본원인은 미확정이다. 기본 ignore 목록은 보고서에 공개하며 추가 무시로 통과시키지 않는다.

sync_native_netlist_to_pcb.py는 **A6.1 immutable baseline→새 output**의 P6 일회성 동기화 도구다. 현재 A8.1 배치를 덮는 일반 업데이터가 아니다. 45초 watchdog/원본hash 검사/새파일만 저장 조건을 유지한다. nativeXML의U4 /PWM2개 net escape는 native parity에서 확인한 정확한alias다.

## 6. IOC·범위·종료

IOC [FW-01~08](../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)은 아직 미구현. DRV_EN LOW/CAN_STB HIGH → PWM LOW → DRV wake/SPI readback → 센서/offset → 명시적ARM 순서를 지킨다. 로직핀 대조가 실제FOC 코드 생성/빌드를 뜻하지 않는다.

사본 수정→검사→기존 target hash확인→복구 백업→대상파일만 반영. 실제 통전/ARM/로봇 동작·발주·commit/push는 별도 승인 범위다. 문서/증거→DECISIONS/WORK_HISTORY→STATUS/HANDOFF 순서로 갱신한다. 새 작업자는 대화 전체보다 이 경로와 해당 분야 원장을 먼저 읽는다.
