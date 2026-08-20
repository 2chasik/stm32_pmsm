# 다음 작업 인수인계

- 기준일: 2026-08-21
- 하드웨어 기준: Rev E7
- 공개 기준 브랜치: `main`

## 1. 현재 한 줄 상태

회로도와 96개 부품의 풋프린트 선정, ERC·넷 검증은 끝났고 PCB 외형/기구 datum과 초기 배치를 시작할 차례다. 제작 발주 가능한 PCB는 아직 없다.

## 2. 다음 세션에서 가장 먼저 할 일

사용자의 최종 3D actuator 모델을 기준으로 다음 네 정보를 확정한다.

1. PCB Edge.Cuts 외형
2. 장착홀 위치와 직경
3. AS5047P sensing center와 motor shaft center datum
4. MR60, XT60, CAN/SWD 개구부와 최대 부품 높이

이 정보 없이 부품을 먼저 배치하면 나중에 보드 전체를 다시 움직일 가능성이 크다.

## 3. 새 PC 또는 새 세션 시작 절차

```powershell
git clone https://github.com/2chasik/stm32_pmsm.git
Set-Location stm32_pmsm
git status
git pull --rebase
```

이미 clone이 있다면 `git status`가 clean인지 먼저 보고 `git pull --rebase`한다. KiCad 10.0.x를 사용한다.

읽을 순서:

1. [`PROJECT_STATUS.md`](PROJECT_STATUS.md)
2. [`WORK_HISTORY.md`](WORK_HISTORY.md)
3. [`../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md`](../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md)
4. [`../hardware/controller/docs/FOOTPRINT_SELECTION.md`](../hardware/controller/docs/FOOTPRINT_SELECTION.md)

## 4. 현재 기준 파일

| 역할 | 파일 |
|---|---|
| KiCad 프로젝트 | `hardware/controller/stm32G474.kicad_pro` |
| 루트 회로도 | `hardware/controller/stm32G474.kicad_sch` |
| 전력단 | `hardware/controller/power_stage.kicad_sch` |
| CAN/엔코더 | `hardware/controller/interfaces.kicad_sch` |
| 입력 보호 | `hardware/controller/power_input.kicad_sch` |
| 로컬 풋프린트 | `hardware/controller/MotorDriver_Footprints.pretty/` |
| CubeMX | `firmware/stm32g474_foc/stm32g474.ioc` |
| 핵심 넷 검증 | `hardware/controller/tools/verify_netlist.js` |
| 풋프린트 검증 | `hardware/controller/tools/verify_footprints.js` |

## 5. 현재 고정된 인터페이스

- DC 입력 J5: XT60PW-M, `1=GND`, `2=VMOT_RAW`
- 모터 J2: MR60PW-M, `1=U`, `2=V`, `3=W`
- CAN J3/J4: JST GH, `1=CANH`, `2=CANL`, `3=GND`
- SWD J1: JST SH, `1=3.3V`, `2=SWDIO`, `3=SWCLK`, `4=NRST`, `5=GND`
- AS5047P center가 PCB/shaft alignment datum
- 벌크 커패시터 C_BUS1/4/5/6: pin 1=VMOT, pin 2=GND

이 매핑을 변경하려면 회로도, 풋프린트, 케이블 문서와 자동 검증을 한 번에 바꿔야 한다.

## 6. PCB 초기 작업 순서

### 단계 A: 기구 기준

- 새 PCB가 없다면 KiCad PCB Editor에서 프로젝트 보드를 만든다.
- 기존에 언급된 80 byte 빈 PCB 파일을 기준으로 사용하지 않는다.
- Edge.Cuts와 장착홀부터 입력한다.
- AS5047P 중심에 명확한 user/fab datum과 보조 원을 둔다.
- 높이 제한 영역과 connector keepout을 만든다.

### 단계 B: 고정 부품

- AS5047P를 축 중심에 고정한다.
- MR60, XT60, JST GH/SH를 커버 개구부에 맞춘다.
- 벌크 커패시터 네 개의 10.2 mm급 높이와 조립 공차를 확인한다.

### 단계 C: 전력단

- C_BUS -> high-side MOSFET -> phase -> low-side MOSFET -> shunt -> GND loop를 최소화한다.
- DRV8323RS와 R201~R206을 MOSFET 가까이에 놓는다.
- switch node copper를 필요 이상으로 넓히지 않고 아날로그/엔코더에서 떨어뜨린다.
- shunt 고전류 경로와 Kelvin path를 inner/outer pad 규칙에 맞춰 분리한다.

### 단계 D: 디지털/통신

- MCU와 ADC 입력 RC를 전력 switching 영역에서 떨어뜨린다.
- crystal loop를 짧고 대칭으로 만든다.
- CANH/CANL을 차동쌍으로 배선하고 D301을 커넥터 가까이에 둔다.
- R301은 bus end 옵션임을 silkscreen/BOM에 남긴다.

## 7. 회로도 최종 검증 명령

KiCad CLI가 PATH에 있다면 다음처럼 실행한다.

```powershell
$controller = Resolve-Path 'hardware/controller'
$review = Join-Path $controller '_review'
New-Item -ItemType Directory -Force -Path $review | Out-Null

kicad-cli sch erc --format json --severity-all --exit-code-violations `
  -o (Join-Path $review 'erc.json') `
  (Join-Path $controller 'stm32G474.kicad_sch')

kicad-cli sch export netlist --format kicadsexpr `
  -o (Join-Path $review 'project.net') `
  (Join-Path $controller 'stm32G474.kicad_sch')

node (Join-Path $controller 'tools/verify_netlist.js') `
  (Join-Path $review 'project.net')
```

설치된 KiCad footprint root를 두 번째 인수로 전달해 전체 footprint 파일도 확인한다.

```powershell
node 'hardware/controller/tools/verify_footprints.js' `
  'hardware/controller/_review/project.net' `
  'C:/Program Files/KiCad/10.0/share/kicad/footprints'
```

현재 기대 결과:

```text
ERC: 0 errors, 0 warnings
PASS: 32 critical nets verified.
PASS: 96 components have assigned, resolvable footprints.
```

## 8. PCB 단계에서 추가할 검증

- DRC 오류 0개
- 미배선 0개
- 3D viewer와 최종 actuator 모델 간섭 검사
- creepage/clearance와 제조사 최소 rule 확인
- 각 고전류 경로의 동박 폭·층·via 병렬 수 계산
- gate loop, switch node, shunt Kelvin과 input loop 리뷰
- 20 A 정상상태 열 추정 및 온도 센서/열화상 측정 계획
- 제작 전 Gerber/Drill을 별도 viewer에서 재검토

## 9. 제작 발주 전에 반드시 답할 질문

1. MR60과 XT60 실물은 커버 안에서 완전히 체결되는가?
2. 벌크 커패시터 4개 위에 최소 조립 공차가 남는가?
3. AS5047P 자석의 직경, 공극, 최대 편심은 얼마인가?
4. 20 A 연속일 때 connector/fuse/shunt/MOSFET/copper 온도는 얼마인가?
5. 40 A 피크는 몇 ms 또는 몇 초까지 허용하는가?
6. 6축 동시 감속 회생 에너지는 battery/SMPS/braking circuit 중 어디서 흡수하는가?
7. 역극성과 inrush를 중앙 전원에서 어떻게 처리하는가?
8. CAN topology의 물리적 양 끝은 어느 보드이며 R301을 어디에 실장하는가?

## 10. 하지 말아야 할 것

- KiCad GUI가 같은 파일을 열고 있을 때 CLI/스크립트로 회로도를 수정하지 않는다.
- ERC 0개만 보고 제작 발주하지 않는다.
- 빈 PCB 파일이나 원작 PCB를 현재 board 기준으로 오인하지 않는다.
- 40 A를 connector와 shunt의 연속 정격으로 취급하지 않는다.
- TVS를 회생 제동 저항 대신 사용하지 않는다.
- 첫 시험부터 24 V 또는 높은 current limit을 사용하지 않는다.
- 서로 다른 PC에서 같은 `.kicad_sch`/`.kicad_pcb`를 동시에 수정하지 않는다.

## 11. 다음에 Codex에 붙여 넣을 수 있는 요청

```text
D:/__PROJECT/manipulator/stm32_pmsm 저장소의 docs/HANDOFF.md,
docs/PROJECT_STATUS.md, hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md를 먼저 읽어줘.
현재 Rev E7 회로도와 풋프린트는 검증 완료 상태다.
사용자 최종 3D 모델을 기준으로 PCB 외형, 장착홀, AS5047P 축 중심,
MR60/XT60/JST 개구부와 높이 제한을 먼저 확정하고 PCB 초기 배치를 하나씩 진행하자.
기존 회로도 핀·극성·풋프린트 매핑은 자동 검증 없이 바꾸지 마.
```

## 12. 작업 종료 체크리스트

- [ ] KiCad 파일을 모두 저장하고 GUI를 닫음
- [ ] ERC/넷/풋프린트 또는 PCB DRC 실행
- [ ] `PROJECT_STATUS.md`와 이 문서의 다음 작업 갱신
- [ ] `git status`로 임시·개인 상태 파일이 없는지 확인
- [ ] 관련 파일만 명시적으로 `git add -- <paths>`
- [ ] diff와 staged diff를 검토
- [ ] 설명적인 commit 후 push
