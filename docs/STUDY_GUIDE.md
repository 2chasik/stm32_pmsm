# 회로와 FOC 공부 가이드

이 문서는 나중에 “왜 이렇게 연결했는지”, “PCB에서 무엇을 조심해야 하는지”, “실물 시험은 어떤 순서인지”를 다시 공부하기 위한 출발점이다. 세부 핀과 부품 번호는 링크된 근거 문서를 함께 본다.

## 1. 전체 시스템을 한 문장으로 보기

24 V DC 전원을 3상 인버터가 PWM으로 U/V/W 전압으로 바꾸고, STM32G474가 세 상의 전류와 AS5047P 회전자 각도를 읽어 원하는 토크가 나오도록 전류 벡터를 제어한다.

```text
24 V 입력
  -> XT60 -> 퓨즈 -> TVS/커패시터 -> VMOT
  -> DRV8323RS + MOSFET 6개 -> U/V/W -> 5010 BLDC
                 |                 |
                 +-- 3개 션트 ----+--> STM32 ADC

AS5047P 각도 --------------------------> STM32 SPI/A-B-I
CAN J3 <------> TCAN3413 <-------------> STM32 FDCAN2
```

## 2. FOC에서 각 블록의 역할

### STM32G474

- TIM1이 서로 보완되는 6개의 PWM을 만든다.
- ADC가 U/V/W 전류와 DC bus 전압을 읽는다.
- SPI1이 DRV8323RS 설정/상태와 AS5047P 절대각을 읽는다.
- TIM2는 AS5047P의 A/B 증분 출력을 보조적으로 읽을 수 있다.
- FDCAN2는 다른 관절 또는 상위 제어기와 통신한다.

### DRV8323RS

- MCU의 3.3 V PWM을 상·하 MOSFET gate 구동 전압으로 바꾼다.
- 3개의 current-shunt amplifier로 작은 션트 전압을 ADC가 읽을 수 있게 증폭한다.
- SPI로 gate current, OCP, CSA gain과 fault 상태를 설정한다.
- 내장 buck으로 VMOT에서 3.3 V를 만드는 시작 회로를 제공한다.

### MOSFET 6개

각 상은 high-side와 low-side MOSFET 한 쌍이다. 두 MOSFET이 동시에 켜지면 VMOT-GND가 단락되는 shoot-through가 발생하므로 deadtime과 gate loop가 중요하다.

### AS5047P

축 끝의 직경 방향 자화 자석을 감지한다. SPI 절대각이 FOC의 주 위치 정보이고, A/B/I는 보조 엔코더 또는 진단 경로다. 회로보다 축 중심·공극·편심이 더 큰 오차 원인이 될 수 있다.

## 3. 현재 핵심 핀맵

| 기능 | STM32 핀 | 연결 대상 |
|---|---|---|
| U 전류 | PC0 / ADC12_IN6 | CUR_U |
| V 전류 | PC1 / ADC2_IN7 | CUR_V |
| W 전류 | PC2 / ADC1_IN8 | CUR_W |
| Bus 전압 | PC3 / ADC1_IN9 | VBUS_SENSE |
| U high/low PWM | PA8 / PA7 | DRV INHA/INLA |
| V high/low PWM | PA9 / PB0 | DRV INHB/INLB |
| W high/low PWM | PA10 / PB1 | DRV INHC/INLC |
| DRV CS | PA4 | DRV8323RS nSCS |
| SPI1 SCK/MISO/MOSI | PA5 / PA6 / PB5 | DRV8323RS + AS5047P 공유 |
| Encoder CS | PA2 | AS5047P CSn |
| Encoder A/B/I | PA0 / PA1 / PA15 | AS5047P A/B/I |
| CAN RX/TX | PB12 / PB13 | TCAN3413 |
| Status LED | PC6 | active-low LED |

전체 표는 [`../hardware/controller/docs/PINOUT_AUDIT.md`](../hardware/controller/docs/PINOUT_AUDIT.md)에 있다.

## 4. 전류 센싱 계산

션트는 2 mOhm이다.

```text
P = I²R
20 A: 20² x 0.002 = 0.8 W
40 A: 40² x 0.002 = 3.2 W
```

선정한 션트가 3 W이므로 20 A 연속은 계산상 여유가 있지만 PCB 동박과 주변 온도를 포함한 실측이 필요하다. 40 A는 정격을 넘는 단시간 조건이다.

CSA gain을 10 V/V로 설정하면 40 A에서 션트 신호 크기는 다음과 같다.

```text
Vshunt = 40 A x 0.002 ohm = 0.08 V
Vamp = 0.08 V x 10 = 0.8 V
```

중앙 기준을 약 1.65 V로 두면 대략 0.85~2.45 V 범위가 된다. 실제 offset, gain error와 ADC sampling 시점은 보드에서 보정해야 한다.

공부할 질문:

1. 왜 션트 저항이 너무 크면 손실이 커지는가?
2. 왜 너무 작으면 ADC 분해능과 noise가 문제가 되는가?
3. Kelvin sense를 고전류 동박의 어느 지점에서 분기해야 하는가?
4. PWM edge 근처가 아니라 중앙의 안정된 구간에서 ADC를 읽는 이유는 무엇인가?

## 5. DC bus와 보호

### 입력 경로

`XT60 -> F1 -> VMOT` 순서다. SMCJ28A와 입력 커패시터는 퓨즈 뒤의 VMOT에 있다.

- XT60 pad 1은 GND, pad 2는 VMOT_RAW다.
- F1은 Littelfuse 0463 30 A다.
- 단방향 TVS는 cathode가 VMOT, anode가 GND다.
- TVS는 짧은 과도전압을 제한할 뿐 지속적인 회생 에너지를 소비하는 braking resistor가 아니다.

### VBUS 측정

150 kOhm/10 kOhm 분압이므로 축소 비율은 16:1이다.

```text
25.2 V / 16 = 1.575 V
```

ADC 범위 안이지만 과도전압, 저항 오차, ADC 입력 sampling 특성도 확인해야 한다.

### DC 링크 커패시터

120 uF/50 V hybrid 4개를 병렬로 사용해 nominal 480 uF를 만든다. 큰 커패시터가 배선 인덕턴스로 인한 bus 변동과 모터의 순간 에너지 교환을 완화한다. MOSFET bridge와 멀어지면 효과가 크게 떨어지므로 “값”보다 “루프 면적”이 중요하다.

공부할 질문:

1. 퓨즈 정격 30 A와 phase current 20 A를 단순 비교하면 안 되는 이유는?
2. 6축이 동시에 감속할 때 회생 에너지는 어디로 가는가?
3. TVS의 standoff, breakdown, clamp voltage 차이는 무엇인가?
4. MLCC의 DC bias 때문에 실제 capacitance가 감소하는 이유는?

## 6. 모터 출력과 커넥터

원작은 U/V/W를 PCB에 납땜했다. 현재는 정비성을 위해 MR60PW-M을 사용한다.

- pin 1 = PHASE_U
- pin 2 = PHASE_V
- pin 3 = PHASE_W
- 케이블 측은 MR60 female

MR60 제조사 표기 35 A max는 40 A peak를 연속으로 허용한다는 의미가 아니다. 접점 온도, 케이블 굵기, 삽입 상태와 피크 지속시간을 함께 검증한다.

상 순서가 바뀌어도 소프트웨어로 방향을 바꿀 수 있지만, 회로도·PCB·케이블 표기는 고정해야 조립 오류를 막을 수 있다.

## 7. CAN 단일 포트와 종단

PCB-A2에서는 아직 데이지체인을 사용하지 않으므로 J4를 제거하고 J3 하나만 사용한다. CAN은 TX/RX 선을 따로 쓰지 않고 CANH/CANL 차동 2선에서 양방향으로 통신한다. GND는 통신 신호선은 아니지만 장치 사이 공통모드 기준을 안정시키기 위해 커넥터에 함께 둔다.

- `1=CANH`
- `2=CANL`
- `3=GND`

R301 120 ohm은 이 보드가 물리적인 bus 끝일 때만 실장한다. 나중에 다축 데이지체인을 구현하더라도 커넥터를 무조건 두 개로 늘려야 하는 것은 아니며, 하네스 분기 방식과 stub 길이를 함께 설계해야 한다. 커넥터-ESD-트랜시버 경로를 짧게 두고 CANH/CANL을 차동쌍으로 라우팅한다.

공부할 질문:

1. CAN bus 중간에 stub가 길면 어떤 반사가 생기는가?
2. 종단 저항이 하나, 두 개, 너무 많을 때 bus 저항과 파형은 어떻게 달라지는가?
3. CAN GND는 왜 필요하며 큰 motor current GND와 어떻게 배치해야 하는가?

## 8. HSE 크리스털

Y1은 8 MHz, 8 pF load 부품이다. C11/C12는 10 pF C0G 시작값이고 R1은 0 ohm tuning link다.

실제 load capacitance는 두 커패시터와 PCB stray capacitance의 조합이다. 값이 데이터시트의 CL과 같다고 단순히 C11=C12=CL로 놓으면 안 된다. 발진 시작 여유, 주파수 오차와 파형을 측정해 8.2~12 pF 범위에서 조정한다.

## 9. 회로도·풋프린트·PCB의 차이

| 항목 | 답하는 질문 |
|---|---|
| Symbol | 회로에서 무슨 기능이고 핀 번호가 무엇인가? |
| Footprint | 실제 부품이 PCB의 어떤 pad/hole에 납땜되는가? |
| Netlist | 어떤 부품의 어떤 핀이 전기적으로 같은 net인가? |
| ERC | 회로도 핀 타입과 연결에 논리적 문제가 있는가? |
| PCB | 부품이 어디 있고 동박이 어떤 형상으로 연결되는가? |
| DRC | 간격, 폭, via, 미연결, board rule 위반이 있는가? |
| 3D/MCAD | 커버·축·커넥터·부품 높이가 실제로 맞는가? |

ERC 0개는 PCB 열·EMI·전류밀도가 안전하다는 뜻이 아니다. 현재 프로젝트가 PCB 배치 단계로 넘어갈 수는 있지만 제작 승인이 아닌 이유다.

## 10. PCB에서 우선순위

1. Edge.Cuts, 장착홀, AS5047P 축 중심을 고정한다.
2. MR60, XT60, CAN, SWD의 커버 개구부와 삽입 방향을 잡는다.
3. MOSFET 6개, 션트 3개, 벌크 커패시터, 퓨즈를 배치한다.
4. DRV8323RS와 gate resistor를 MOSFET 가까이에 배치한다.
5. 입력 loop, high-side/low-side gate loop, switch node, shunt Kelvin loop를 최소화한다.
6. MCU/ADC/AS5047P를 switching node에서 떨어뜨린다.
7. CAN과 저속 인터페이스를 마지막에 배치한다.

권장 시작점은 4층 보드다. 정확한 stack-up, 동박 두께와 via 개수는 제조사 조건과 열 계산으로 결정한다.

## 11. 안전한 bring-up 순서

1. 현미경으로 극성, bridge, QFN/VSON 납땜을 검사한다.
2. 전원 없이 VMOT-GND, 3.3V-GND 저항을 확인한다.
3. 모터를 분리하고 12 V, 2~3 A current limit으로 켠다.
4. 3.3 V와 소비 전류를 확인한다.
5. SWD 연결과 MCU ID를 확인한다.
6. DRV SPI 통신, nFAULT와 fault register를 확인한다.
7. PWM을 끈 상태에서 CSA offset을 측정·보정한다.
8. 저 duty/제한 조건에서 gate 파형, deadtime, overshoot를 확인한다.
9. 낮은 전류 제한 약 2 A에서 motor/encoder 방향을 확인한다.
10. 5 A, 10 A 순서로 올리며 MOSFET, 션트, 퓨즈, 커넥터 온도를 기록한다.
11. 충분한 보호 검증 후에만 24 V로 이동한다.

## 12. 나중에 질문하며 공부하기

다음처럼 파일과 질문을 함께 지정하면 이전 판단을 빠르게 복원할 수 있다.

- “`PINOUT_AUDIT.md` 기준으로 TIM1 상보 PWM 핀을 하나씩 설명해줘.”
- “`CRE2512_SHUNT.md`를 보면서 20 A/40 A 손실 계산을 다시 해보자.”
- “`FOOTPRINT_SELECTION.md`의 MR60 홀 치수가 제조사 도면과 어떻게 대응되는지 알려줘.”
- “왜 SMCJ28A 방향이 지금처럼 K=VMOT, A=GND인지 설명해줘.”
- “AS5047P와 DRV8323RS가 SPI를 공유할 때 R307이 왜 필요한지 설명해줘.”
- “현재 회로도를 기준으로 PCB 초기 배치 순서를 한 단계씩 같이 진행하자.”

## 13. 우선 참고할 자료

- 프로젝트 핀맵: [`../hardware/controller/docs/PINOUT_AUDIT.md`](../hardware/controller/docs/PINOUT_AUDIT.md)
- 부품/풋프린트: [`../hardware/controller/docs/FOOTPRINT_SELECTION.md`](../hardware/controller/docs/FOOTPRINT_SELECTION.md)
- 전력 션트: [`../hardware/controller/docs/CRE2512_SHUNT.md`](../hardware/controller/docs/CRE2512_SHUNT.md)
- 전체 검증: [`../hardware/controller/docs/VERIFICATION_REPORT.md`](../hardware/controller/docs/VERIFICATION_REPORT.md)
- DRV8323R 데이터시트: [`../reference/datasheets/drv8323r.pdf`](../reference/datasheets/drv8323r.pdf)
- STM32G474 데이터시트: [`../reference/datasheets/stm32g474cb.pdf`](../reference/datasheets/stm32g474cb.pdf)
- ST AN2867 crystal guide: https://www.st.com/resource/en/application_note/cd00221665-oscillator-design-guide-for-stm8afals-stm32-mcus-and-mpus-stmicroelectronics.pdf
- AS5047P 데이터시트: https://look.ams-osram.com/m/d05ee39221f9857/original/AS5047P-DS000324.pdf
