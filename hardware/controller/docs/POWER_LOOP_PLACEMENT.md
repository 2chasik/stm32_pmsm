# PCB-A3 전력 루프 중심 배치

> 이 문서는 PCB-A3 전력 셀을 기록한 이력 문서다. 현재 PCB-A5는 PCB-A4의 HSE/ADC/내부 벅 전기 배치를 유지한 회전 기구판이며, 최신 전기 조건은 [`LOW_NOISE_PLACEMENT.md`](LOW_NOISE_PLACEMENT.md), 기구 조건은 [`ROTATED_MECHANICAL_DATUM.md`](ROTATED_MECHANICAL_DATUM.md)를 따른다.

- 기준일: 2026-08-21
- 회로도: Rev E7, 95개 회로 부품, 100개 넷
- PCB: PCB-A3 POWER LOOP, 4층, 1.6 mm, 미배선
- 기구 기준: Fusion DXF R29.5 mm 원호/직선 절단면, PCD52 장착홀 4개, U4 축 중심

## 목적과 판정

PCB-A3는 PCB-A2의 커넥터 방향과 기구 datum을 그대로 유지하면서 전력·게이트·전류센스 루프를 다시 배치한 라우팅 기준판이다. TI DRV8323R 데이터시트와 DRV832x layout guide에 따라 U2, MOSFET, 게이트 저항, 션트와 필수 바이패스 부품을 실제 담당 패드 방향으로 묶었다.

모든 풋프린트와 넷, 외곽과 장착홀은 보존됐고, 0.25 mm courtyard/관통 패드/보드 가장자리 검사와 전기적 패드 거리 검사를 통과했다. 하지만 아직 트랙, power/GND zone, via array, thermal via와 DRC가 없으므로 제작 발주용이 아니다.

## TI 자료에서 적용한 규칙

- VM-PGND 100 nF는 VM 핀 가까이에 두고, 10 uF 이상 벌크와 외장 MOSFET 고전류 경로의 추가 벌크는 넓은 동박과 다수 via로 연결한다.
- CPH-CPL 47 nF, VCP-VM 1 uF와 DVDD-GND 1 uF는 담당 핀 가까이에 둔다.
- GHx/GLx 게이트 루프와 SHx/SPx 소스 리턴은 짧게 하고, 가능하면 같은 면에서 via 없이 라우팅한다.
- 저측 MOSFET source에서 션트까지의 고전류 경로와 U2 SPx Kelvin 센스 경로를 분리한다.
- VDRAIN은 high-side drain 공통점에, SPx는 각 low-side source/션트 상단에 전용 센스로 연결한다.
- buck의 입력 바이패스, CB-SW, diode-inductor-output capacitor loop를 작게 하고 FB 저항은 SW/인덕터에서 떨어뜨린다.

근거:

- TI, `DRV8320/DRV8323` datasheet, Layout Guidelines: <https://www.ti.com/lit/ds/symlink/drv8323r.pdf>
- TI, `Layout Guide for the DRV832x Family`: <https://www.ti.com/lit/an/slva951/slva951.pdf>
- TI, `BOOSTXL-DRV8323RS` reference hardware: <https://www.ti.com/tool/BOOSTXL-DRV8323RS>
- TI, `CSD18540Q5B` datasheet/recommended pattern: <https://www.ti.com/lit/ds/symlink/csd18540q5b.pdf>

## 전력부 배치

모터면에는 높이 4 mm 공극 안에 들어가는 저높이 전력부와 U4만 둔다.

- U2 DRV8323RS와 Q1~Q6, R201~R209는 같은 면이다.
- Phase U는 J2에 가장 가까운 우측 셀, Phase V는 상단 셀, Phase W는 좌측 셀이다.
- 각 셀은 `high-side MOSFET -> low-side MOSFET -> shunt` 순서로 바로 이어진다.
- R201~R206은 해당 MOSFET gate land 쪽에 고정했다.
- R207~R209 pad 1은 low-side source 쪽을 향한다.
- C14~C18, C20/C21과 C_BUS2/3은 U2의 실제 핀 방향을 기준으로 고정했다.
- C19는 U2 3.3VA 핀의 로컬 바이패스다.
- U4는 `(100,100)` 축 중심이며 12 x 12 mm 중앙 배치 금지 영역을 유지한다.

뚜껑면에는 높이가 큰 부품을 둔다.

- C_BUS1/4/5/6 120 uF 하이브리드 벌크, J2/J3/J5/J1, F1, D_TVS1, C_IN1, L1/D1
- U1 STM32와 U3 CAN transceiver, SW1/SW2
- 반대면 벌크와 MOSFET VMOT/GND plane은 라우팅 때 짧고 넓은 병렬 via array로 연결한다.

## 로컬 수동소자 배치

- U1의 C1/C3/C4 디지털 바이패스와 C6/C7 아날로그 바이패스를 U1 둘레에 고정했다.
- R10-C23, R11-C24, R12-C25는 U1 ADC 쪽에 한 줄의 전류센스 RC 필터로 묶었다.
- Y1, C11/C12와 R1은 한 클러스터로 묶었다. 기구 제약상 U1-Y1 총 경로는 약 18 mm이므로 라우팅 때 다른 신호가 사이를 통과하지 않게 한다.
- C301/C302는 U3 바로 아래, D301과 R301은 J3 바로 아래에 두었다.
- J5 pad 2에서 F1 pad 1, F1 출력에서 가장 가까운 벌크까지의 입력 경로를 짧게 유지했다.

## 자동 거리 검증 결과

값은 footprint 중심 거리가 아니라 관련 pad center 간 최솟값이다.

| 항목 | 결과 |
|---|---:|
| 각 상 QH source -> QL drain | 2.453 mm |
| gate resistor -> MOSFET gate | 3.303~3.825 mm |
| QL source -> shunt pad 1 | 3.965~4.163 mm |
| shunt pad 1 -> U2 SPx | 17.711~23.228 mm |
| C16 CPH/CPL -> U2 | 2.128 mm |
| C17 VCP/VM -> U2 | 4.167 mm |
| C18 DVDD -> U2 | 2.326 mm |
| C14 VM 100 nF -> U2 | 2.063 mm |
| C21 CB/SW -> U2 | 4.478 mm |
| C_BUS2 100 nF -> nearest high-side drain | 5.115 mm |
| C_BUS3 4.7 uF -> nearest high-side drain | 7.271 mm |
| current-sense resistor -> filter capacitor | 2.484 mm |
| current-sense filter -> U1 ADC | 9.729~11.005 mm |
| CAN ESD -> J3 | 1.395 mm |
| CAN termination -> J3 | 5.079 mm |
| J5 raw input -> F1 | 7.943 mm |
| F1 output -> nearest bulk | 6.845 mm |

SPx Kelvin 길이는 원형 보드와 중앙 자석 금지 영역 때문에 게이트 루프보다 길다. 라우팅 때 션트 pad 1에서 U2 SPx까지 별도 가는 선으로 직접 연결하고, phase/switch copper와 평행 장거리 배선을 피한다.

재검증 명령(KiCad GUI를 닫은 상태):

```powershell
& 'D:\Program Files\KiCad\10.0\bin\python.exe' hardware/controller/tools/validate_pcb_a3.py
```

이 PC에서는 예외 팝업이 반복된 `kicad-cli.exe`를 사용하지 않는다.

## 라우팅 순서

1. J5-F1-DC-link-GND 입력 루프와 TVS
2. 벌크 via array, VMOT/GND plane과 세 하프브리지
3. QH-QL commutation copper와 J2 U/V/W
4. U2-R201~R206-gate 및 SHx/SPx return
5. 션트 전력 경로와 SPx/SOx Kelvin
6. buck SW-D1-L1-output loop와 FB
7. U1 ADC/current sense, U4, CAN, SWD와 저속 신호
8. 연속 GND plane, power zone, thermal via, DRC/미배선 0, Fusion 3D 검증

## 라우팅 중 금지사항

- U4/자석 중심 영역으로 phase, gate 또는 고전류 via를 통과시키지 않는다.
- 게이트/소스 리턴을 서로 다른 층으로 불필요하게 왕복시키지 않는다.
- SPx를 임의의 GND plane 지점에 연결하지 않는다.
- switch node copper를 센서, ADC, crystal, CAN 아래까지 넓히지 않는다.
- 배치 거리 검증을 제거하거나 임계값을 완화해 회귀를 숨기지 않는다.
