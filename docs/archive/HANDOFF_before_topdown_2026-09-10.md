> 보존 이력 — 2026-09-10 top-down 정리 이전 문서. 아래의 현재/다음/완료 표현은 과거 기준이며 실행 지시가 아니다. 원본 내용은 보존하고 상대 링크만 새 위치에 맞췄다.

# 다음 작업 인수인계

- 기준일: 2026-09-10
- 하드웨어 기준: E8 회로 검토 / PCB-A6.1은 E8 미동기화
- 공개 기준 브랜치: `main`

## 1. 현재 한 줄 상태

E8 요구사항을 정리하고 LED/부트로더 안전 상태 수정, USB-C/NTC 회로를 추가했다. 5시트/110개 부품의 355개 정적 검사를 통과했지만 새 KiCad ERC는 미실행이다. PCB(95개 회로 부품+홀 4개)는 변경하지 않아 회로와 불일치한다. 외부 전원/회생 보호도 미구현이며 제작 발주 가능한 상태가 아니다.

## 2. 다음 세션에서 가장 먼저 할 일

**고전류 라우팅부터 시작하지 않는다.** 먼저 [REQUIREMENTS.md](../../hardware/controller/docs/REQUIREMENTS.md)와 [E8 검토](../../hardware/controller/docs/SCHEMATIC_REVIEW_2026-09-10.md)를 읽는다.

`node hardware/controller/tools/validate_schematic_requirements.js`로 회로 회귀검사를 실행한다. 다음으로 KiCad GUI에서 최신 ERC/육안 검토, USB 외부 전원 방식 확인, 외부 회생 보호 및 전류 정격 검토를 진행한다. 그 뒤 E8 회로를 PCB에 동기화하고 새 USB/NTC 부품과 변경 넷을 검토한다. `validate_routing_readiness.py`는 현재 E8 부품이 없는 PCB를 실패로 표시하는 것이 정상이다.

회로–보드 동기화 및 검토가 끝난 후의 배선 순서는 다음과 같다:

1. J5-F1-D_TVS1-C_IN/DC-link 입력 루프
2. C_BUS와 세 하프브리지/J2 경로
3. U2-Q1~Q6 게이트/소스 리턴
4. R207~R209 고전류 경로와 Kelvin 센스
5. U2 SW-D1-L1-C5/C22와 FB 벅 라우팅
6. GND plane/return path를 유지한 ADC·HSE·엔코더·CAN 라우팅

외곽, PCD52 장착홀과 축 중심은 DXF에서 이미 반영했으므로 Fusion 모델이 바뀌지 않는 한 임의로 다시 만들지 않는다.

## 3. 새 PC 또는 새 세션 시작 절차

```powershell
git clone https://github.com/2chasik/stm32_pmsm.git
Set-Location stm32_pmsm
git status
git pull --rebase
```

이미 clone이 있다면 `git status`가 clean인지 먼저 보고 `git pull --rebase`한다. KiCad 10.0.x를 사용한다.

읽을 순서:

1. [`PROJECT_STATUS.md`](../PROJECT_STATUS.md)
2. [`WORK_HISTORY.md`](../WORK_HISTORY.md)
3. [`../hardware/controller/docs/PCB_LAYOUT_BASELINE.md`](../../hardware/controller/docs/PCB_LAYOUT_BASELINE.md)
4. [`../hardware/controller/docs/ROTATED_MECHANICAL_DATUM.md`](../../hardware/controller/docs/ROTATED_MECHANICAL_DATUM.md)
5. [`../hardware/controller/docs/LOW_NOISE_PLACEMENT.md`](../../hardware/controller/docs/LOW_NOISE_PLACEMENT.md)
6. [`../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md`](../../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md)
7. [`../hardware/controller/docs/FOOTPRINT_SELECTION.md`](../../hardware/controller/docs/FOOTPRINT_SELECTION.md)

## 4. 현재 기준 파일

| 역할 | 파일 |
|---|---|
| KiCad 프로젝트 | `hardware/controller/stm32G474.kicad_pro` |
| PCB-A6.1 | `hardware/controller/stm32G474.kicad_pcb` |
| PCB-A3 전력 루프 배치 | `hardware/controller/docs/POWER_LOOP_PLACEMENT.md` |
| PCB-A4 저노이즈 배치 | `hardware/controller/docs/LOW_NOISE_PLACEMENT.md` |
| PCB-A5 회전 기구 | `hardware/controller/docs/ROTATED_MECHANICAL_DATUM.md` |
| PCB-A5 전체 라우팅 계획 | `hardware/controller/docs/ROUTING_PLAN.md` |
| 2026-08-22 라우팅 인수인계 | `docs/ROUTING_HANDOFF_2026-08-22.md` |
| PCB 원본 DXF | `hardware/controller/mechanical/pcb_outline_rev_b_rotated.dxf` |
| PCB 배치/기구 문서 | `hardware/controller/docs/PCB_LAYOUT_BASELINE.md` |
| 루트 회로도 | `hardware/controller/stm32G474.kicad_sch` |
| 전력단 | `hardware/controller/power_stage.kicad_sch` |
| CAN/엔코더 | `hardware/controller/interfaces.kicad_sch` |
| 입력 보호 | `hardware/controller/power_input.kicad_sch` |
| 로컬 풋프린트 | `hardware/controller/MotorDriver_Footprints.pretty/` |
| CubeMX | `firmware/stm32g474_foc/stm32g474.ioc` |
| 핵심 넷 검증 | `hardware/controller/tools/verify_netlist.js` |
| 풋프린트 검증 | `hardware/controller/tools/verify_footprints.js` |
| PCB-A4 배치 검증 | `hardware/controller/tools/validate_pcb_a4.py` |
| PCB-A5 배치 검증 | `hardware/controller/tools/validate_pcb_a5.py` |

## 5. 현재 고정 인터페이스

- DC 입력 J5: XT60PW-M, `1=GND`, `2=VMOT_RAW`
- 모터 J2: MR60PW-M, `1=U`, `2=V`, `3=W`
- CAN J3: JST GH 단일 포트, `1=CANH`, `2=CANL`, `3=GND`
- SWD J1: JST SH 1.0 mm 측면형 1x5, `1=3.3V`, `2=SWDIO`, `3=SWCLK`, `4=NRST`, `5=GND`
- AS5047P 중심: PCB/shaft alignment datum
- 벌크 커패시터 C_BUS1/4/5/6: `1=VMOT`, `2=GND`

USB-C 회로는 없다. 펌웨어 업로드/디버깅은 J1과 ST-Link로 한다. USB-C를 추가하려면 D+/D-, ESD, DFU/부트 정책과 펌웨어까지 별도 설계해야 한다.

## 6. PCB-A5 기구·배치 규칙

### 윗면/뚜껑면

- J2, J5, J3, J1
- U1 STM32, U3 TCAN3413
- SW1/SW2 Omron B3U-1000P
- 4개의 120 uF/50 V 벌크 캡
- F1, C_IN1, C5와 높이가 있는 입력/벅 부품

커넥터 방향:

- J2만 우측 상단 원형 외곽
- J5/J3는 직선 절단면이며 PCB-A5의 J3 회전값은 `270 deg`
- J1은 상단 원형 외곽으로 빠지는 측면형 JST SH 서비스 포트

### 아랫면/모터면

- U4 AS5047P는 축 중심 고정
- U4 주변 12 x 12 mm 자동 배치 금지 영역 유지
- U2, Q1~Q6, R201~R209, C_BUS2/3, 저상형 L1/D1, D_TVS1과 저높이 수동소자는 중심 밖 전력 구역
- STM32, CAN IC, 스위치, 큰 커패시터와 커넥터는 모터면에 두지 않는다.

모터면 공극 입력값은 4.0 mm이다. 이 공극에 들어가는 실제 부품 높이는 Fusion 조립체와 실물 부품으로 확인한다. 열전달 구조는 라우팅/손실 계산 뒤 결정한다.

## 7. 라우팅 순서와 핵심 규칙

### 전력단

- C_BUS -> high-side MOSFET -> phase -> low-side MOSFET -> shunt -> GND loop 최소화
- U2와 R201~R206의 gate/source return을 짧고 대칭으로 구성
- switch node copper를 필요 이상으로 넓히지 않고 U4/ADC/CAN에서 떨어뜨림
- shunt 고전류 경로와 Kelvin sense를 물리적으로 분리
- 반대면 벌크 캡과 전력부 사이에는 충분한 병렬 via와 낮은 loop inductance 확보

### 디지털/통신/센서

- MCU ADC 입력 RC와 VREF/VDDA return을 전력 스위칭 영역에서 분리
- crystal loop를 짧고 대칭으로 유지
- U4 SPI/전원은 센서 중심 주위 고전류 via를 피함
- CANH/CANL은 차동쌍으로 배선하고 D301을 커넥터 쪽에 둠
- R301은 bus end 옵션임을 실크/BOM에 유지

## 8. 검증 도구 주의사항

이 PC의 `kicad-cli.exe`는 `C:\Users\guswn\Documents\KiCad` 설정 폴더 접근 실패 뒤 Windows memory-write 예외 팝업을 발생시켰다. **원인이 해결되기 전에는 이 PC에서 `kicad-cli.exe`를 실행하지 않는다.**

PCB-A5 생성과 검증에는 `D:\Program Files\KiCad\10.0\bin\python.exe`의 `pcbnew` API를 사용했고 팝업이 발생하지 않았다. KiCad GUI가 같은 파일을 열고 있을 때 스크립트로 수정하지 않는다.

회로도 Rev E7 기준 기대 결과:

```text
ERC: 0 errors, 0 warnings
PASS: 32 critical nets verified.
PASS: 95 components have assigned, resolvable footprints.
```

PCB-A5 배치 검증 결과:

```text
schematic footprints: 95
nets: 100
board-only mounting holes: 4
closed outlines: 1
same-side courtyard collisions at 0.25 mm: 0
through-hole/opposite-side collisions: 0
Edge.Cuts drill violations: 0
electrical placement distance errors: 0
electrical placement metrics checked: 66
```

## 9. 제작 발주 전에 반드시 닫을 항목

1. J2/J5/J3/J1 실물 체결과 하우징 개구부
2. 10.2 mm 벌크 캡 4개의 뚜껑 여유
3. J1 측면형 SWD와 SW1/SW2의 서비스 접근
4. 모터면 저높이 전력부와 4 mm 공극
5. AS5047P 자석 직경, 공극, 편심과 자계 세기
6. 20 A 연속에서 connector/fuse/shunt/MOSFET/copper/via 온도
7. 40 A 피크 허용 시간과 전류 제한/OCP 정책
8. 6축 감속 회생 에너지 흡수와 역극성/inrush 대책
9. CAN bus 양 끝과 R301 실장 위치
10. 배선 후 미배선 0, DRC 0, 3D 간섭 0

## 10. 하지 말아야 할 것

- 이 PC에서 설정 폴더 문제 해결 전 `kicad-cli.exe`를 실행하지 않는다.
- KiCad GUI가 같은 파일을 열고 있을 때 스크립트로 저장하지 않는다.
- PCB-A0의 잘못된 STM32/CAN/스위치 모터면 배치로 되돌리지 않는다.
- J5/J3의 절단면 방향을 임의로 돌리지 않는다. PCB-A5에서는 J3 `270 deg`, J5 `90 deg`를 유지한다.
- J1 5핀 핀 순서를 바꾸거나 USB-C가 있다고 가정하지 않는다.
- ERC 0개만 보고 제작 발주하지 않는다.
- 40 A를 connector와 shunt의 연속 정격으로 취급하지 않는다.
- TVS를 회생 제동 저항 대신 사용하지 않는다.
- 첫 시험부터 24 V 또는 높은 current limit을 사용하지 않는다.
- 서로 다른 PC에서 같은 `.kicad_sch`/`.kicad_pcb`를 동시에 수정하지 않는다.

## 11. 다음에 Codex에 붙여 넣을 요청

```text
D:/__PROJECT/manipulator/stm32_pmsm 저장소의 docs/HANDOFF.md,
docs/ROUTING_HANDOFF_2026-08-22.md와 hardware/controller/docs/ROUTING_PLAN.md를 먼저 읽어줘.
현재 PCB-A6.1은 회전 DXF와 95개 부품/100개 넷의 기구·전력·HSE·로컬 수동소자 거리 검증 및 J1·LED 정리가 끝난 미배선 보드다. 검증된 34트랙 부분 작업은 저장소 밖 로컬 작업본에만 있으므로 [`ROUTING_HANDOFF_2026-08-22.md`](../ROUTING_HANDOFF_2026-08-22.md)를 확인한다.
J2와 J1은 원형 외곽, J5/J3는 직선 절단면이며 J3는 단일 CAN 포트다.
외곽과 배치를 임의로 바꾸지 말고 입력/DC-link/하프브리지/션트 Kelvin 순으로 라우팅을 진행해줘.
이 PC에서는 kicad-cli.exe를 실행하지 말고 KiCad 내장 Python 또는 GUI 검증을 사용해.
```

## 12. 작업 종료 체크리스트

- [ ] KiCad 파일을 모두 저장하고 GUI를 닫음
- [ ] ERC/넷/풋프린트 또는 PCB DRC 실행
- [ ] `PROJECT_STATUS.md`와 이 문서의 다음 작업 갱신
- [ ] `git status`로 임시·개인 상태 파일이 없는지 확인
- [ ] 관련 파일만 명시적으로 `git add -- <paths>`
- [ ] diff와 staged diff를 검토
- [ ] 설명적인 commit 후 push

