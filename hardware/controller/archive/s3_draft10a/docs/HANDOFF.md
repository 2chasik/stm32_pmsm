# 다음 작업 인수인계 — S3 배선 진행

## 지금 이어갈 지점 / 2026-09-11

진행 상태는 [제작 전 체크리스트 FAB-01~12](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight)에서 갱신한다. 다음은 FAB-01/02를 함께 진행하며, 부품/제조 공정/기구 검토도 병행한다. 각 완료 조건을 실제로 확인한 뒤 리비전·근거·확인일을 채우고 체크한다. 설계 변경 시 영향을 받는 체크와 최종 검사·제조 파일을 다시 연다. 아래는 현재 배선의 기술적 재개 메모이며 별도 완료표가 아니다.

현재 [S3-DRAFT-10A candidate10a](../hardware/controller/verification/s3/candidate10a/stm32G474.kicad_pcb)와 [증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json)를 사용한다. 선분381개·비아36개·zone0, native DRC205/미연결231/parity0이다. 이전 S3 후보와 S2-08/P7은 보존 이력이다. C15/R201/R203/R204/TH501/R13의6개와 W상 Q5/Q6/R205/R206/R209/C_BUS9/C_BUS10의7개, 합계13개를 이동했다. W 묶음은 상대 배치·각도·면을 유지하고(-1.0,-0.5)mm 이동했으며 C11/R302는 유지했다.

1. [배선 원장](../hardware/controller/docs/ROUTING_PLAN.md), [최종 계획](../hardware/controller/verification/s3/implementation/routing_plan10a.json)과 source hash를 확인한다. GUI에서 열린 파일은 덮어쓰지 않고 새 후보로 작업한다. 사용자 배선·필요한 재배치는 이미 승인됐다.
   현재 `.pro`의 클래스 순서/빈 legacy assignment 저장 차이는 [정확한 해시 쌍 비교](../hardware/controller/verification/s3/implementation/project_serialization10a.json)로 기록했다. 원래 native 보고서의 프로젝트 해시를 현재 파일 해시로 바꾸지 않는다. 이후 설정 변경은 이 예외로 처리하지 않고 새 증거를 만든다.
2. W 출력→J2.3을 새로 설계한다. 09B의 W 출력50.45mm 경로와 관련30선분/12비아는 HSE 아래 투영 문제로 삭제했다. 현재는 U/V 출력과 세 상 로컬 하프브리지만 반영했으며 W→J2는 미연결이다. 엔코더 중앙을 통과한 W_SH22선분도 제외했다. HSE와 중앙 엔코더 구역을 피하고 전체 귀환·노이즈를 별도로 검토한다. 현 [클록 층간 검사](../hardware/controller/verification/s3/implementation/critical_layers10a.json)는 전력 경로·패드 투영과 클록4개 courtyard·10개 배선·2개 U1 클록 패드 사이 겹침0을 확인했다. 이 특정 도형 검사는 전체 노이즈 합격을 뜻하지 않는다.
3. U2 출구의 GH/GL/SH/SP/SN을 묶어서 재설계한다. U_SH/U_SP/V_GL/V_SH/W_GH/W_SP가 미완성이고 W_SH도 제외되어7개가 남는다. [이전 국부 진단](../hardware/controller/verification/s3/implementation/gate_unrouted_diagnosis.json)은 당시 배치의 기록이다. 남은17개 분기의 [실제 말단 연결 증거](../hardware/controller/verification/s3/implementation/gate_endpoints10a.json)도 전기적 품질 합격은 아니다.
4. VMOT_RAW 입력–F1, VMOT 공급과 벌크/로컬캡, 션트 고전류GND/PGND 귀환을 완성한다. U/V 출력의 실제 폭·내층 동박·비아 분담과 새 W 경로를 기준으로 전류/열을 검토한다. 얇은PGND/SN 선을 상전류 귀환으로 사용하지 않는다.
5. V_SN의 실제 비아UUID와 좌표는 [쓰기 기록](../hardware/controller/verification/s3/implementation/write_report10a.json)의 kelvinIsolationRequired에 있다. 요청UUID를 대신 사용하지 않는다. 접지층을 채우기 전에 평면 분리/전용귀환을 실제 구현하고 검사한다. 현재 zone0이며 격리는 미구현이다.
6. MCU 바이패스/공급·리셋, 드라이버 VM/CP/buck, SPI/PWM/엔코더·SWD·USB/CAN을 이어간다. USB는 실제 적층90Ω 검토와 쌍 간격/길이·귀환 검증이 필요하다.
7. 외곽·4홀·U4축·J2 3시 B.Cu·J1 PTH5개와 패드/넷 계약을 유지한다. 미해결 U2 방열 드릴25·USB 홀4·라이브러리68·실크/글자108건을 면제하지 않는다.
8. verify_pre_pcb.js 기본S3 검사, --historical-s2-08 보관S2 검사, --historical-p7 원본 이력 검사를 구분한다. 모터 정격은 미상이다.5A RMS는 잠정 PCB 검토점,10A 순간 상한안은 지속시간 미확정, 향후0.5A 피크→1A 피크 시험안은 측정·제어·차단 검증 뒤의 제안이다. 제조·통전·commit/push는 수행하지 않았다.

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
