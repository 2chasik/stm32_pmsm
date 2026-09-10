# 다음 작업 인수인계 — P6

> **먼저 읽기:** P6/A8은 사본에만 있다. 원본 배포는 프로젝트 설정 차이로 첫 복사 전에 중단했다. [P6_DEPLOYMENT_HOLD](P6_DEPLOYMENT_HOLD.md)의 경로와 정확한 차이부터 대조하고, 아래 A8을 원본에 이미 반영한 것으로 가정하지 않는다.

2026-09-10. README → PROJECT_CHARTER → [PROJECT_STATUS](PROJECT_STATUS.md) → 이 문서 → 분야별 원장을 읽는다.
주 저장소: D:/__PROJECT/manipulator/stm32_pmsm, origin https://github.com/2chasik/stm32_pmsm.git.
감속기는 별도 D:/__PROJECT/manipulator/cycloid3D다. dirty 상태에서 pull/reset/덮어쓰지 않는다.

## 1. 현재 리비전과 멈춘 정확한 위치

- 관절 **E9 5시트114개**, native ERC0. 회로와 IOC는 P6에서 변경하지 않았다.
- PCB **A8-E9-SYNC 118 footprint**, E9 연결/값/DNP/path 동기화. 신규19개 외부 parking,track/via/zone0. **현재 PCB는 배치 완료도 제조용도 아니다.**
- 기존99개 원점/방향/면/UUID 유지. J2 copper lands3개만5.6→5.0mm로 수정했고 같은 local library에도 반영했다. 홀/slots는 유지; finished-hole 제조 공차는 미확정이다.
- native DRC가 지적한 **U2 반대면 EP/thermal via와 F.Cu U1 충돌**은 아직 해결 전. QFN thermal via를 없애거나 반대면 pad를 지우지 말고 부품군을 재배치한다.
- [PCB_CONSTRAINTS](../hardware/controller/docs/PCB_CONSTRAINTS.md)가 현재 배치 요구 원장이다. [P6 결과](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md)에 실행/변경/남은 위반을 기록했다.
- 공통 전원부 CAD는 **P5,4시트58물리+flag4,31named nets** 그대로다. [P6 입력 보호](../hardware/power_guard/INPUT_PROTECTION_REVIEW.md)와 [PG 보완안](../hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)은 **CAD 미적용 검토**다.

## 2. 다음 실제 PCB 작업: S2

**가장 최근 사용자 질문:** 모터3선을직접납땜할수있는지물었다. 가능/소형화대안이라고설명했지만실제변경요청은아직없어J2 MR60은유지했다. 다음배치전직접납땜채택여부를확인하며,이미승인된것처럼커넥터를삭제하지않는다.

1. source hash와 GUI 열림 상태를 확인하고 사본에서 시작. native output과 임시 생성 PCB를 최종 source로 혼동하지 않는다.
2. Rev-B arc/chord/H1–4 및 U4 (100,100) B.Cu를 보존. 4층/공칭1.6mm. 엔코더축은 가공 구멍이 아니다.
3. U2 EP/thermal via를 **모든 구리층에서** 고려해 MCU 클러스터와 분리. F.Cu tall부품과 B.Cu 저상부품을 단순히 독립 공간으로 보지 않는다.
4. Q1/2–R207–C_BUS2/3, Q3/4–R208–C_BUS7/8, Q5/6–R209–C_BUS9/10을 먼저 배치. 게이트/source return·Kelvin·U2 CP/VM/VREF·buck 루프를 실제 패드 기준으로 검토한다.
5. 크리스털/Y1/loadC/MCU bypass/ADC필터/엔코더 로컬 C를 부품군으로 배치. 이전 A6.1 중심거리만 보고 전기적 배치 완료라고 하지 않는다.
6. **J3 CAN/J5 DC는 절단면 우선**. J6 USB-C는 좁으면 원형부 허용. J1 SWD/J2 UVW도 원형부 허용. 모두 탈착 경로/하우징/높이 확인. D3는 D2 왼쪽,LED둘 다 뚜껑면.
7. 신규19개 parking 해소, 도형/홀/양면 copper·courtyard/기구 간섭 확인 → 사용자 중간 CAD 확인 → 배선. 0/90°는 기본 정렬 규칙이며 핵심 루프/곡면 커넥터와 충돌하면 근거를 남긴다.

**A8에서 새 회로를 다시 그릴 필요는 없다.** E9 XML/PCB 동기화를 확인하고 S2부터 이어간다. 과거 A7 임시 라우팅/8월 도구를 현재 source 위에 실행하지 않는다.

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

P5 evidence를 현재PCB 보존 증거로 재사용하지 않는다. 과거 baseline만 overlay로 대조한다. P6는 별도 evidence/입력hash를 사용한다.

## 5. KiCad와 파일 안전

[CLI 격리 절차](../hardware/power_guard/tools/KICAD_CLI_RECOVERY.md) 및 [PCB runner](../hardware/controller/tools/run_kicad_board_isolated.ps1)를 사용한다. runtime은 임시 전용 폴더,DRC output은 새JSON,SVG output은 새폴더,timeout≤60초. source SHA/actual exit/stderr를 기록한다.

DRC exit5는 위반 발견이며 memory crash가 아니다. HKCU 오류는 sandbox밖 일반 사용자 실행이 필요할 수 있지만 관리자 권한이나 registry삭제로 해결하지 않는다. 예전null-memory crash 근본원인은 미확정이다. 기본 ignore 목록은 보고서에 공개하며 추가 무시로 통과시키지 않는다.

sync_native_netlist_to_pcb.py는 **A6.1 immutable baseline→새 output**의 이번 일회성 동기화 도구다. 현재 A8 배치를 덮는 일반 업데이터가 아니다. 45초 watchdog/원본hash 검사/새파일만 저장 조건을 유지한다. nativeXML의U4 /PWM2개 net escape는 native parity에서 확인한 정확한alias다.

## 6. IOC·범위·종료

IOC [FW-01~08](../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)은 아직 미구현. DRV_EN LOW/CAN_STB HIGH → PWM LOW → DRV wake/SPI readback → 센서/offset → 명시적ARM 순서를 지킨다. 로직핀 대조가 실제FOC 코드 생성/빌드를 뜻하지 않는다.

사본 수정→검사→기존 target hash확인→복구 백업→대상파일만 반영. 실제 통전/ARM/로봇 동작·발주·commit/push는 별도 승인 범위다. 문서/증거→DECISIONS/WORK_HISTORY→STATUS/HANDOFF 순서로 갱신한다. 새 작업자는 대화 전체보다 이 경로와 해당 분야 원장을 먼저 읽는다.
