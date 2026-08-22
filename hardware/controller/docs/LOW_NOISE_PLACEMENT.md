# PCB-A4 저노이즈 로컬 배치 기준

> PCB-A5는 이 전기 배치를 축 중심 기준으로 강체 회전해 새 DXF에 옮겼다. 아래 패드 거리는 그대로 유지되며 현재 기구 좌표는 [`ROTATED_MECHANICAL_DATUM.md`](ROTATED_MECHANICAL_DATUM.md)를 따른다.

- 기준 보드: `stm32G474.kicad_pcb`, PCB-A4 LOW NOISE, 4층/1.6 mm, 미배선
- 기준 회로도: Rev E7 + L1/D1 저상형 벅 부품 변경
- 자동 검사: `tools/validate_pcb_a4.py`
- 판정: 회로 부품 95개, 넷 100개, 장착홀 4개, 물리 오류 0개, 전기 거리 66개 모두 통과

## 이번 재검토의 목적

PCB-A3의 하프브리지 전력 셀은 유지하되, HSE 크리스털과 MCU 로컬 수동소자, 전류센스 ADC 필터, CAN 로컬 부품, DRV8323R 내부 벅을 다시 감사했다. 기준은 부품 중심이 아니라 실제 담당 패드 중심 거리다. 이 배치는 미배선 출발점이며, 아래 라우팅 규칙을 지키지 않으면 배치 검증을 통과했더라도 저노이즈 보드가 되지 않는다.

## HSE 크리스털 클러스터

Y1, R1, C11, C12를 U1의 OSC_IN/OSC_OUT 핀 쪽에 한 개의 작은 섬으로 묶었다. C13은 NRST 핀 쪽에 별도로 고정했다.

| 검사 항목 | 패드 중심 거리 | 제한 |
|---|---:|---:|
| U1 OSC_IN -> Y1 | 5.074 mm | 6.0 mm |
| C11 -> Y1 OSC_IN | 4.509 mm | 5.0 mm |
| U1 OSC_OUT -> R1 | 2.665 mm | 4.0 mm |
| R1 -> Y1 OSC_OUT | 3.379 mm | 5.0 mm |
| C12 -> Y1 OSC_OUT | 4.616 mm | 5.0 mm |
| C13 NRST -> U1 | 3.550 mm | 5.0 mm |

라우팅할 때 OSC_IN/OSC_OUT은 같은 층에서 짧게 연결하고 via를 사용하지 않는다. 두 트레이스 사이에 다른 신호를 통과시키지 않고, SW/PHASE/gate/CAN/클록 트레이스를 이 클러스터 아래나 바로 옆으로 보내지 않는다. C11/C12의 GND는 각각 짧은 접지 via로 연속 GND plane에 연결한다. 크리스털 아래에는 전력 copper를 두지 않는다.

## MCU 전원과 ADC 로컬 수동소자

- C1~C4 디지털 전원 바이패스의 U1 패드 기준 최악 거리는 2.263~4.313 mm다.
- C6~C9 아날로그 전원 바이패스의 최악 거리는 3.707~5.602 mm다.
- FB1의 아날로그측 패드에서 U1 VDDA/VREF+까지는 1.855 mm다.
- 전류센스 U/V/W의 직렬 저항-필터 커패시터는 모두 2.408 mm다.
- 전류센스 필터 커패시터에서 ADC 핀까지는 9.085~10.456 mm다.
- VBUS 필터 C401, 하단 R402, 상단 R401에서 ADC까지는 각각 5.276, 7.275, 9.425 mm다.

디지털 바이패스는 `VDD pad -> capacitor -> GND via` 순으로 짧게 라우팅한다. VDDA/VREF 영역은 FB1 뒤에서 독립된 작은 island로 만들고, 전류센스와 VBUS_SENSE는 PHASE/SW copper에서 떨어진 조용한 경로로 U1에 들어간다. ADC RC 커패시터의 접지는 파워 MOSFET/션트 전류가 흐르는 PGND 경로와 공유하지 않는다.

## DRV8323R 로컬 수동소자와 내부 벅

C14 VM 100 nF, C15 VM 10 uF, C16 CPH-CPL, C17 VCP-VM, C18 DVDD, C20 buck VIN, C21 CB-SW와 R5 nSHDN을 U2의 담당 핀 방향에 고정했다. R5 nSHDN에서 U2까지는 2.340 mm다.

기존 L1 `IHLP2525`와 D1 SMA는 높이와 면적 때문에 SW-D1-L1 루프가 18~23 mm로 벌어졌다. PCB-A4에서는 다음 저상형 부품으로 변경했다.

- L1: Coilcraft `LPS4018-223MRC`, 22 uH, shielded, 4 mm square, 높이 1.8 mm 미만, `Inductor_SMD:L_Coilcraft_LPS4018`
- D1: Nexperia `SS2FH6`, 2 A/60 V, low-profile Schottky, `Diode_SMD:D_SOD-123F`
- 제조사 자료: [Coilcraft LPS4018 datasheet](https://www.coilcraft.com/getmedia/31b05c96-4c4c-4498-8dbb-fe092de76bad/lps4018.pdf), [Nexperia SS2FH6 datasheet](https://assets.nexperia.com/documents/data-sheet/SS2FH6.pdf)

| 벅 검사 항목 | 패드 중심 거리 | 제한 |
|---|---:|---:|
| U2 SW -> L1 SW | 8.952 mm | 10.0 mm |
| U2 SW -> D1 cathode/SW | 7.627 mm | 8.0 mm |
| L1 SW -> D1 SW | 2.749 mm | 4.0 mm |
| L1 output -> C5 | 2.536 mm | 4.0 mm |
| L1 output -> C22 | 4.018 mm | 5.0 mm |
| D1 GND -> 두 출력 커패시터 GND 중 최악 | 8.523 mm | 9.0 mm |

C22는 L1과 같은 모터면, C5는 바로 맞은편 lid 면에 있다. 라우팅 시 L1 출력 패드 옆에 굵은 +3.3 V via pair를, C5/C22 GND와 D1 anode 옆에 GND via cluster를 둔다. U2 SW-D1-L1 copper는 필요한 면적만 사용하고 FB R3/R4 아래나 크리스털/ADC 쪽으로 확장하지 않는다. [DRV8323R 데이터시트](https://www.ti.com/lit/ds/symlink/drv8323r.pdf)와 [TI DRV832x layout guide](https://www.ti.com/lit/an/slva951/slva951.pdf)의 부품 근접·작은 고주파 루프·연속 접지 원칙을 유지한다.

## CAN 로컬 부품

- R302 STB pulldown -> U3: 1.770 mm
- C301 bypass -> U3 최악: 6.823 mm
- C302 bypass -> U3 최악: 2.620 mm
- D301 ESD -> J3: 1.395 mm
- R301 termination -> J3: 5.079 mm

CANH/CANL은 J3-D301-R301-U3 순서로 분기 stub 없이 차동 배선한다. 종단 120 ohm은 이 보드가 물리적 버스 끝일 때만 실장한다.

## 기구·높이 조건

- AS5047P U4는 모터축 중심 `(100, 100)`의 motor side를 유지한다.
- HSE/MCU/커넥터와 일반 로직은 가능한 lid side에 둔다.
- L1/D1은 4 mm 명목 모터면 공극을 고려한 저상형 부품이지만, 공차와 자석/모터 형상까지 포함한 Fusion 조립체 검증은 남아 있다.
- D_TVS1은 motor side 외곽에 있다. 명목 몸체 높이는 공극 안에 들어가지만 해당 위치의 실제 로컬 공극을 Fusion에서 확인해야 한다.
- J2는 큰 회전 사각 관통 패드 때문에 L1과 0.25 mm 여유가 빡빡하다. L1을 임의로 외곽 쪽으로 이동하지 않는다.

## 자동 재검증

KiCad GUI를 닫고 `kicad-cli.exe` 대신 KiCad 내장 Python을 사용한다.

```powershell
& 'D:\Program Files\KiCad\10.0\bin\python.exe' `
  'hardware\controller\tools\validate_pcb_a4.py'
```

검증기는 4층/1.6 mm, 외곽, 장착홀, U4 축 중심, J4 부재, J1/J3 인터페이스, L1/D1 부품·면, 0.25 mm courtyard/관통홀 여유와 66개 전기 거리 계약을 검사한다.

## 남은 작업

1. 입력/F1/TVS/DC-link와 세 하프브리지 고전류 copper
2. gate/source return, shunt Kelvin, U2 local bypass와 buck SW-D1-L1-output
3. ADC/VDDA/HSE/CAN/U4/SWD 신호
4. L2 연속 GND plane, L3 전원 분배, stitching/thermal via
5. 미배선 0, DRC 0, 전류밀도·열·과도응답 검토
6. Fusion 3D 공극·커넥터 삽입·케이블 굽힘 검증

PCB-A4는 저노이즈 배치 기준판이지 제작 승인본이 아니다.
