# 다음 작업 인수인계

갱신: 2026-09-10. **이 문서는 현재 작업 절차만 담는다.**
필독 순서: [README](../README.md) → [헌장](PROJECT_CHARTER.md) → [현재 상태](PROJECT_STATUS.md) → 이 문서 → 현재 분야 문서.

## 1. 1분 요약

- 목표: 감독하 AI 로봇팔. STM32G4/DRV8323R, 5010 360KV/AS5047P, 기존1:20 사이클로이드 유지.
- 예산: PCBA6개 총20만 원 목표. 필요 시 근거 있는 초과 논의; 1회 성공 보장·구매 승인 아님.
- 회로 E9 114개와 PCB A6.1 99풋프린트(95+홀4)는 불일치. PCB 트랙/via/zone 0.
- IOC 핀은 회로 일치. 온도/USB는 예약, ADC/FOC·고장·CAN 앱 코드 없음.
- 정적 검사382/IOC231 및 오류주입7개 통과. 새 native ERC/생성/빌드/실물은 미검증.
- 이번 E9는 R6=2.2k·SPI /256·캡4개 추가. [E9 근거/가정](../hardware/controller/docs/ELECTRICAL_FIXES_E9.md) 필독. 이전 E8 포함 로컬 변경 존재, commit/push 미실행.
- 이후 사용자 결정: **예정 LRS-350-24 한 대,24.0V로 설계 진행, 구매는 나중**. [24V 전원 계약](../hardware/controller/docs/POWER_DESIGN_24V.md) 우선. 이번57개 전원 대조/오류주입7개 통과, 회로/IOC/PCB는 E9/A6.1 그대로.
- P2 현재: [외부 공통 전원부](../hardware/power_guard/README.md)에3시트37개 초안 추가. 정적289개/넷 오류주입10개·계산self-test20개 통과. 관절 E9/A6.1/IOC 불변. P1±1%/77µs 대신 실제 후보 공차/62µs 예시 사용. 보호 구동 준비 완료 아님.
- 이전 P3: [기동·입력 보호 검토](../hardware/power_guard/STARTUP_INPUT_REVIEW.md). 저전압 동작을 미보증 상태로 분리했으며 실제 오류 파형을 관측한 것은 아니다. 24V에서33/47Ω 전달 최대4.36/3.06W가 당시6축 로직 계획4.95W보다 작아 다음 P4의 부하/입력부 계산으로 이어졌다. P3 증거는 보존한다.
- **현재 P4:** [입력부 수치 설계](../hardware/power_guard/INPUT_STAGE_DESIGN.md). 관절VMOT 직결15개511.5µF,6개+공통부3.0791mF. 공차/수명 민감도에서5mF 검토 예산.3.3V250mA/효율65% 등 조건으로 충전9W/wake12W 예산을 만들고 LM5069 후보를 계산했다. 수치 적분은 이상 모델이며 실측/부품 최대 보증이 아니다. P2/P3 CAD·증거 보존.

## 2. 저장소와 검증

주 저장소: `D:/__PROJECT/manipulator/stm32_pmsm`, origin `https://github.com/2chasik/stm32_pmsm.git`.
감속기: `D:/__PROJECT/manipulator/cycloid3D`, [별도 원본·버전](MECHANICAL_BASELINE.md).
로컬 변경을 보존한다. dirty 상태에서 무조건 pull/rebase/reset하거나 파일을 덮어쓰지 않는다.

저장소 루트에서 읽기 전용 검사:

```powershell
git status --short
git diff --stat
node hardware/controller/tools/validate_schematic_requirements.js
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node hardware/controller/tools/check_e9_design_limits.js
node hardware/controller/tools/check_power_contract.js --self-test
node hardware/power_guard/tools/validate_guard.js --self-test
node hardware/power_guard/tools/validate_guard.js --strict
node hardware/power_guard/tools/check_startup.js --self-test
node hardware/power_guard/tools/check_precharge.js --self-test
node hardware/power_guard/tools/check_startup.js --strict
node hardware/power_guard/tools/check_precharge.js --strict
node hardware/power_guard/tools/check_input_budget.js --self-test
node hardware/power_guard/tools/check_hotswap.js --self-test
node hardware/power_guard/tools/verify_input_stage.js
node hardware/power_guard/tools/check_input_budget.js --strict
node hardware/power_guard/tools/check_hotswap.js --strict
node firmware/stm32g474_foc/tools/validate_ioc.js --strict
```

모든 `--strict`는 현재 exit1이 정상이다. P2는 외부 보호9그룹, IOC는 펌웨어8그룹, P3 도구들은 아날로그/부하/돌입·차단 구현·시험 미완료를 남긴다. 기동28개/예비 충전27개 self-test는 소프트웨어 회귀이며 기본 PASS를 모터 구동 허가로 해석하지 않는다.
[문서/증거 검사](check_docs.js)는 `node docs/check_docs.js`로 실행한다.

## 3. 다음 구체적인 작업 — G1

**전원 선택은 기다리지 않는다.** [P2 루트 회로](../hardware/power_guard/power_guard.kicad_sch)와 하위2시트를 확인하고 다음을 진행한다. U1~U5 참조번호는 외부 모듈 범위이며 관절 회로와 혼동하지 않는다.

1. **P4 수치 검토 이후:** 입력 용량/전력 표는 INPUT_STAGE_DESIGN에서 재사용한다. 실제 MPN·효율/기동 부하가 예산을 벗어나면 계산을 갱신한다. 먼저 전력제한 오차와 FET 고온 SOA를 같은 VDS·시간·온도에서 대조해 후보가 성립하는지 판단한다. 차단 시간을 단순히 늘리거나 병렬FET을 추가해 통과시키지 않는다.
2. 후보 경로 퓨즈→LM74700→hot-swap→MOTOR_BUS/초퍼는 **CAD 미적용**. pass FET body diode가 중간 노드를 역충전하므로 PSU OFF가 LM5069 OFF/리셋을 뜻하지 않고 PGD도 PSU 존재·ARM 허가가 아니다. 실제 입력 클램프/음전압 diode, sense차동±0.3V, rawPSU 감지·래치/허가·복구 회로를 설계한다. motorARM은 별도다. 충전 중 DRV_EN LOW 유지 요구는 현재 펌웨어에 구현되지 않았다.
3. P3의 비교기 후보 TLV1822DR는 POR 방향은 유리하지만12V 시험 offset/bias/LOW를 저전압 보증으로 확장하지 않는다. 입력 상단 clamp를 통한 역급전도 남는다. **교체와 R25=74k 변경은 미적용**. 정확한 모델/제조사 확인 또는 검증 가능한 회로 대안을 확보하고, 실제 기동·brownout·REF/PG 고장 파형과 cold-start 회생을 검토한다. 현재 도구는 SPICE가 아닌 명시적 불확실성/민감도 계산이다. C12=100pF를 임의로 늘리지 않는다.
4. 케이블/하중·최대속도·감속/반복 조건이 확보되면 외부 제동저항Ω/J/W, D1/커넥터·퓨즈·Q1/Q2 열을 선정한다. 데이터가 없으면 이 항목만 미정으로 남긴다.
5. native KiCad load/ERC/전원 flags·land-pattern 검토는 crash CLI 대신 검증 가능한 별도 절차로 한다. P2의 자체 텍스트 parser/보조 렌더를 native 결과로 부르지 않는다.

P2 정적 ON26.620~27.417/OFF25.602~26.465V,28V 목표와의 에너지 여유는384µF/100W 예시62µs다. 피드백 출력 수준·추가 잡음·실제 유효용량/배선/응답 검증 전 보호 정격이 아니다.

F1/분기 단선 시 그 관절은 중앙 초퍼와 분리된다. 이 실패 모드를 닫지 않고 '공통 제동부로 모든 축 보호 완료'라고 하지 않는다. U2 VM/VIN/VDRAIN 공통 VMOT 유지. 상세 구조/실패표/계산은 [전원 문서](../hardware/controller/docs/POWER_DESIGN_24V.md).

1. [IOC 감사](../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)의 FW-01~08을 읽는다.
2. CubeMX 실행 경로/버전과 G4 1.6.3 패키지 확인. 없다면 설치/버전 변경 계획을 알린다. 기존 CubeIDE/GCC 우선, 유료 IAR 추가 구매 전제 금지.
3. 복사본에서 IOC native load/save/code generation을 시험하고 원본과 semantic diff를 비교한다. 코드를 만들기 전 ADC 유효 window·수집 경로·안전 상태를 정한다.
4. **PWM 입력 모두 LOW → DRV wake → SPI 설정/readback → 센서/offset 검증 → 명시적 arm** 순서. ENABLE LOW 상태에서 DRV SPI가 된다고 가정하지 않는다.
5. 실제 모터/부하에 맞는 전류/회생 요구, PCBA6개 원가, USB 외부DC(초기12V/목표24V) 가정을 정리한다. LRS350의14.6A는 상전류/6축 보장값이 아니다. 부품 변경마다 요구/근거/비용 기록.
6. KiCad GUI에서 E9 최신 ERC/육안검토 후, 제조 영향 결정이 닫히면 PCB 동기화·새 USB/NTC/상별 캡 배치·루프 라우팅으로 넘어간다.

E9 이후: 로직250mA는 계획 예산이며 L1 시동/단락/고온은 검증되지 않았다. F1=30A/SMCJ28A와 외부 보호가12V SMPS에 적합하다고 가정하지 않는다. PCB는 아직99개, 동기화 목표는118개다.

24V에서도30A F1과SMCJ28A만으로 보호가 완료되지 않는다. 현재 C401 RC는93.75µs라 독립 빠른 초퍼 감지를 대신하지 못한다. 초기12V에는24V 제동 임계값을 혼용하지 않는다.

## 4. 유지할 회로·기구

- J3는 단일 CAN H/L/GND. J4 복원 안 함. R301은120Ω 기본DNP, 버스 양 끝 종단.
- J5 XT60PW: 1=GND, 2=VMOT_RAW. J2 MR60: U/V/W.
- J1 측면SWD: 3.3V VTref/SWDIO/SWCLK/NRST/GND. J6 USB-C는 **회로에는 있음, PCB에는 아직 없음**.
- ENABLE=PB6 LOW, CAN_STB=PB7 HIGH, USB_NO_VBUS=PC13 LOW-present.
- AS5047P 축 중심·모터면, 기존 DXF/체결홀 보존. 높은 부품/스위치/LED는 뚜껑면.
- J3/J5/J6 절단면 우선, J1/J2 원형 허용. 감속기 파일 임의 변경 금지.
- MOSFET·벌크 현재값은 선정 이력이며 과전류/회생/열 정격 검증 완료가 아님. 20A/40A 목표를 새 확정 정격으로 쓰지 않음.

## 5. 도구/실험 주의

- 반복 memory-write crash 이력이 있는 **kicad-cli.exe를 원인 해결 전 재실행하지 않는다**. 원인이 확정됐다고도 단정하지 않는다.
- GUI가 열린 원본 CAD/IOC에 외부 스크립트로 저장하지 않는다. 백업·차이 검토·hash 확인.
- KiCad 정적 parser는 native ERC가 아니다. 과거 라우팅 결과를 E9에 재사용하지 않는다.
- 공급원 전류 제한, 상전류/Iq 제한, fuse 정격은 다르다. 근거 없는2A/20A 등의 숫자로 자동 시험하지 않는다.
- TVS/벌크는 지속 회생 흡수부가 아니다. 출력 차단 시 중력 낙하·발전 전압도 고려한다.
- 실제 하드웨어 접근/arm/동작은 별도 준비·승인 후 단계적으로 수행한다.

## 6. 다음 세션 요청 예시

```text
이 저장소의 README, PROJECT_CHARTER, PROJECT_STATUS, HANDOFF부터 읽어줘.
현재 G1이고 IOC 핀 대조는 통과했지만 ADC/PWM/고장/CAN 구현과 native 생성은 아직이야.
STM32G4/DRV8323R/기존1:20 감속기는 유지하고, PCBA6개20만 원을 목표로 근거 있게 판단해줘.
예정 전원은 LRS-350-24 한 대24.0V이고 구매는 나중이야. POWER_DESIGN_24V를 읽고 공통 초퍼/전원 보호 상세 설계와 IOC 전류 샘플링/안전 기동을 이어가줘.
변경의 근거·비용·검증 결과를 top-down 문서에 반영하고, 승인 없이 발주·실물 구동·push하지 마.
```

## 7. 종료 조건

해당 분야 문서/검증 증거 → 판단 변경 시 DECISIONS → WORK_HISTORY → STATUS/HANDOFF → 요약/색인 갱신.
검사 실패나 미실행을 숨기지 않는다. 커밋/푸시는 사용자 요청 범위에서만 한다. 세부 기록 규칙: [DOCUMENTATION_POLICY](DOCUMENTATION_POLICY.md).
