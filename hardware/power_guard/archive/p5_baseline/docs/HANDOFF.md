# 다음 작업 인수인계

갱신: 2026-09-10. 현재 작업 절차의 기준이다.
필독: [README](../README.md) → [헌장](PROJECT_CHARTER.md) → [현재 상태](PROJECT_STATUS.md) → 이 문서 → 분야별 설계.

## 1. 1분 요약

- 목표는 감독하 AI 로봇팔. STM32G4/DRV8323R, 5010 360KV/AS5047P, 기존 1:20 사이클로이드 감속기를 유지한다.
- PCBA 6개 총 20만 원 목표. 근거 있는 초과 논의는 가능하지만 구매 승인이나 첫 제작 성공 보장이 아니다.
- 관절 **E9 5시트 114개**, PCB **A6.1 99풋프린트(95+홀 4)**는 미동기화다. 트랙/via/zone 0, E9 동기화 시 118개 예상.
- E9는 R6=2.2kΩ, SPI /256, V/W 캡 4개 추가. [E9 근거](../hardware/controller/docs/ELECTRICAL_FIXES_E9.md) 필독. 이번 P5에서 E9/PCB/IOC/기구를 바꾸지 않았다.
- IOC 핀 정적 대조는 통과했지만 ADC/FOC·고장·CAN 앱 코드와 AI 실행 인터페이스는 없다. native CubeMX 생성/빌드도 별도다.
- 예정 전원은 **LRS-350-24 한 대, 24.0V**, 구매는 나중이다. [24V 전원 계약](../hardware/controller/docs/POWER_DESIGN_24V.md)을 유지한다.
- 현재 전원부는 **P5 4시트, 58개 물리 부품 + power flag 4개, named net 31개**. 입력 충전·차단부를 실제 초안 CAD에 추가했다. 기존 핀 넷 변경은 U1.4/Q1.5만이다.
- **공통 전원부** native ERC 0/exit 0, XML 넷리스트·4시트 SVG 생성 경로를 확인했다. 관절 E9 native 검증이나 제조/모터 운전 승인이 아니다.
- 재개 지점은 [P5 입력부](../hardware/power_guard/INPUT_STAGE_DESIGN.md). P3 제동 기동 위험, clamp/Q3 footprint·열·실제 파형·제동저항은 미완료다.

## 2. 저장소·증거 확인

주 저장소: `D:/__PROJECT/manipulator/stm32_pmsm`, origin `https://github.com/2chasik/stm32_pmsm.git`.
감속기: `D:/__PROJECT/manipulator/cycloid3D`, [기구 기준](MECHANICAL_BASELINE.md).
stage와 원본 배포 상태를 구분하고, 실제 hash/diff를 확인한다. dirty 상태에서 무조건 pull/rebase/reset/덮어쓰지 않는다.

저장소 루트의 읽기 전용 회귀:

```powershell
git status --short
git diff --stat
node hardware/controller/tools/validate_schematic_requirements.js
node hardware/controller/tools/check_e9_design_limits.js
node hardware/controller/tools/check_power_contract.js --self-test
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node hardware/power_guard/tools/validate_guard.js --self-test
node hardware/power_guard/tools/check_input_thresholds.js --self-test
node hardware/power_guard/tools/check_slew_startup.js --self-test
node hardware/power_guard/tools/check_startup.js --self-test
node hardware/power_guard/tools/check_precharge.js --self-test
node docs/check_docs.js
```

실행 준비 여부는 따로 확인한다.

```powershell
node hardware/power_guard/tools/validate_guard.js --strict
node hardware/power_guard/tools/check_input_thresholds.js --strict
node hardware/power_guard/tools/check_slew_startup.js --strict
node firmware/stm32g474_foc/tools/validate_ioc.js --strict
```

현재 strict 미자격을 green으로 숨기지 않는다. IOC는 펌웨어 8그룹, 전원부는 각 도구가 명시한 미검증 조건이 남는다. self-test 통과는 수식/오류 검출 회귀이지 보호 정격이 아니다.

현재 결과·hash의 기준은 [P5 실행 증거](../hardware/power_guard/P5_AUDIT_EVIDENCE.json)다. P5 계산의 상승속도 45개/입력 임계 37개 self-test와 관절 보존 기준 382/IOC 231·오류주입 7개를 구분한다. 과거 P2 289개를 현재 검사 수로 재사용하지 않는다.

P4 기준 40개 입력 파일과 P2/P3/P4 JSON은 이력으로 보존했다. 예전의 “입력부 CAD 미적용/3시트 37개”를 현재 상태로 가져오지 않는다. [P4 보관본](../hardware/power_guard/archive/p4_baseline/hardware/power_guard/INPUT_STAGE_DESIGN.md)

## 3. KiCad 실행 절차

먼저 [CLI 복구·격리 실행](../hardware/power_guard/tools/KICAD_CLI_RECOVERY.md)을 읽고 [run_kicad_isolated.ps1](../hardware/power_guard/tools/run_kicad_isolated.ps1)을 사용한다. 사본 입력, 별도 설정/출력 폴더, timeout, 실제 exit code/stderr를 기록한다. 원본 GUI 파일에 저장하지 않는다.

- P2 project 라이브러리 경로 수정 후 전원 선언 오류 3개가 남았고, P5 power flag 4개 반영 후 전체 native ERC 0/exit 0을 확인했다.
- 기본 ignore는 single_global_label, four_way_junction, simulation_model_issue, footprint_filter 4종이다. 추가 무시로 검사를 통과시키지 않았다.
- XML export는 전체 넷리스트다. SVG는 출력 폴더가 없던 첫 실행 timeout과 폴더 생성 후 하위/전체 4시트 성공을 구분한다. 최종 육안 결과는 P5 증거를 확인한다.
- sandbox의 registry 접근 거부는 관리자 권한 부족과 같은 뜻이 아니다. 필요한 범위만 권한을 요청한다.
- 과거 null-memory write crash 원인은 확정되지 않았다. 같은 실패를 무작정 반복하지 않으며 parser/보조 렌더를 native 결과라고 부르지 않는다.

## 4. 다음 구체적 작업 — 전원부 G1

[공통 전원부 루트](../hardware/power_guard/power_guard.kicad_sch)와 하위 3시트를 읽는다. 이 모듈의 U1/J1 등은 관절의 같은 참조번호와 다른 부품이다.

1. **P5 남은 선정:** D4 입력 TVS와 D5 출력 음전압 diode, Q3 PSMN4R8-100YSE 후보의 전체 land-pattern·고온 SOA, C31 실효용량, R30 pulse/연속 정격을 확인한다. 기존 SOT669와 SOT1023 패턴은 미검토이지 “호환 불가” 확정이 아니다.
2. **파형 경계:** gate 상승속도와 fault TIMER는 별도다. 100nF TIMER 계산이 짧아졌어도 긴 9W 기동의 FET 에너지는 남는다. 기동/차단 꼬리/단락/케이블 과도/역접속/PSU 복구를 확인한다. VIN−SENSE ±0.3V와 Q1 60V는 실제 clamp 파형으로 대조한다.
3. **허가 경계:** Q3 OFF도 body diode가 BUS→INPUT_X를 역충전한다. raw-PSU 분압과 J4 RUN이 입력 허가를 담당하지만 접점 용착은 검출하지 못한다. PSU 복구/RUN 닫힘은 입력 충전을 재개할 수 있다. PGD/J5 진단은 PSU 존재나 모터 ARM 보증이 아니다.
4. **기존 P3:** [기동 검토](../hardware/power_guard/STARTUP_INPUT_REVIEW.md)의 비교기 저전압/기준전압/PG·역급전 문제는 미해결이다. TLV1822DR 교체와 R25=74k 변경은 **미적용**. C12=100pF를 임의로 늘리지 않는다. 미보증 구간을 관측된 오동작으로 표현하지 않는다.
5. **에너지/구조:** 하중·속도·감속시간·반복·케이블로 외부 제동저항 Ω/J/W, D1·커넥터·퓨즈·열을 선정한다. F1/분기 단선으로 중앙 초퍼에서 분리된 관절과 중력 낙하도 별도 대책이 필요하다.

5mF/충전 9W/wake 12W는 잠정 모델 예산이다. 이전 cap inventory를 처음부터 반복하지 말고 실제 부하/MPN이 달라질 때 갱신한다. 250mA 로직·효율 65%는 보장 최대값이 아니다. 33/47Ω 수동 예비 충전이나 큰 TIMER를 근거 없이 재확정하지 않는다.

기존 제동 임계의 정적 공차가 28V 안이라는 사실은 동적 보호 승인이 아니다. 전압 상승과 gate 응답·유효용량·배선 검증이 필요하다. gate OFF 또한 회생 에너지 처리 완료가 아니다. 초기 12V에는 24V 제동 임계값을 혼용하지 않는다.

## 5. 관절·IOC로 이어갈 일

1. [IOC 감사](../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)의 FW-01~08을 읽는다. ADC 유효 window·PWM 동기화·DMA/수집·offset·센서·고장·CAN timeout을 구현/검증한다.
2. CubeMX 실행 경로/버전과 STM32G4 1.6.3 패키지를 확인한다. 설치/변경이 필요하면 먼저 알린다. 기존 CubeIDE/GCC 우선, 유료 IAR 구매 전제 금지.
3. 복사본의 native IOC load/save/code generation 후 semantic diff를 검토한다.
4. 입력 충전 중 **DRV_EN LOW/CAN_STB HIGH** 유지 계약은 아직 펌웨어에 없다. 이후 **PWM 모두 LOW → DRV wake → SPI 설정/readback → 센서/offset 확인 → 명시적 ARM** 순서로 구현한다. ENABLE LOW 상태에서 SPI가 된다고 가정하지 않는다.
5. L1 시동/단락/고온, MLCC 유효용량, 전류·회생 요구와 6장 원가를 닫는다. LRS-350의 14.6A는 상전류나 6축 동시 운전 보장값이 아니다.
6. 관절 E9 최신 native ERC·육안/부품 검토 후 PCB를 118개 예상 기준으로 동기화한다. USB/NTC/상별 캡과 짧은 루프를 고려해 재배치·배선/DRC/기구 검증한다.

F1=30A/SMCJ28A는 24V 또는 초기 12V 보호를 승인한 값이 아니다. U2 VM/VIN/VDRAIN 공통 VMOT는 유지한다. C401 RC 93.75µs는 독립 빠른 초퍼 감지를 대신하지 못한다.

## 6. 유지할 인터페이스·기구

다음 참조번호는 **관절 E9** 범위다.

- J3 단일 CAN H/L/GND, 삭제한 J4는 복원하지 않는다. R301=120Ω 기본 DNP, 종단은 버스 양 끝.
- J5 XT60PW: 1=GND, 2=VMOT_RAW. J2 MR60: U/V/W.
- J1 측면 SWD: 3.3V VTref/SWDIO/SWCLK/NRST/GND. J6 USB-C는 회로에 있고 PCB에는 아직 없다.
- DRV_EN=PB6 LOW, CAN_STB=PB7 HIGH, USB_NO_VBUS=PC13 LOW-present.
- AS5047P 축 중심·모터면, 기존 DXF/체결홀 보존. 높은 부품·스위치·LED는 뚜껑면.
- J3/J5/J6 절단면 우선, J1/J2 원형 외곽 허용. 감속기 파일 임의 변경 금지.
- MOSFET/벌크 선정 이력을 전류·회생·열 정격 검증으로 해석하지 않는다. 20A/40A 같은 새 정격을 임의 확정하지 않는다.

## 7. 종료·재개 원칙

GUI에서 열린 원본 CAD/IOC에 외부 저장하지 않는다. 사본·차이·hash 확인 후 반영한다. 실제 하드웨어 접근/ARM/동작은 별도 준비와 승인 후 수행하고, 근거 없는 전류값으로 자동 시험하지 않는다.

분야 문서/증거 → 판단 변경 시 DECISIONS → WORK_HISTORY → STATUS/HANDOFF 순서로 갱신한다. [문서 운영 규칙](DOCUMENTATION_POLICY.md)을 따르고 실패·미실행을 숨기지 않는다. commit/push/발주도 해당 사용자 요청 범위에서만 한다.

다음 요청 예: “현재 P5 공통 입력부의 clamp·FET 열/footprint와 기동/복구 검증을 이어가고, P3 제동부와 관절 E9/IOC 미완료 조건을 함께 확인해줘. 근거·비용·검사 범위를 top-down 문서에 남기고 승인 없이 실물 구동·발주·push하지 마.”
