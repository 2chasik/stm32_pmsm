# 관절 보드와 공통 전원 보드의 인터페이스

[설계 자료](README.md) · [장착 방향](../hardware/controller/mechanical/README.md) · [E16 연결표](../hardware/controller/reports/netlist.xml) · [P7 연결표](../hardware/power_guard/reports/netlist.xml)

표의 번호는 **회로도 핀 번호**입니다. 플러그를 마주 본 순서나 케이블 색상은 표시하지 않습니다. 보드마다 같은 J 번호가 다른 기능을 가집니다.

## 관절 E16

| 참조 | 용도 | 핀과 연결망 |
| --- | --- | --- |
| J1 | SWD 디버그용 도금 홀 5개 | 1 = +3.3V 기준 전압, 2 = SWDIO, 3 = SWCLK, 4 = NRST, 5 = GND |
| J2 | 모터 3상 직접 납땜 패드 | 1 = PHASE_U, 2 = PHASE_V, 3 = PHASE_W |
| J3 | CAN 단일 커넥터 | 1 = CANH, 2 = CANL, 3 = GND |
| J5 | 모터 전원 입력 | 1 = GND, 2 = VMOT_RAW |
| J6 | 서비스용 USB-C | A6/B6 = D+, A7/B7 = D−, A5/B5 = CC1/CC2. VBUS와 GND는 [서비스 회로](../hardware/controller/preview/09.png) 참조 |

- J3의 CANH와 CANL 사이 R301은 120 Ω이며 [E16 부품표](../hardware/controller/reports/bom.json)에서 미실장(DNP)으로 지정했습니다. 실제 버스 종단 구성을 따로 확인해야 합니다.
- D2는 3.3 V 전원, D3는 PC6 상태 표시입니다. SW1은 RESET, SW2는 BOOT입니다. D2 점등만으로 모터 전원이나 구동 허가 여부를 알 수 없습니다.
- J1의 기준 전압은 디버거 연결용입니다. J6의 서비스 전원은 모터 공급용으로 설계하지 않았습니다.

## 외부 P7

| 참조 | 1번 | 2번 | 3번 |
| --- | --- | --- | --- |
| J1 전원 입력 | PSU_RAW | PGND | — |
| J2 공통 버스 | MOTOR_BUS | PGND | — |
| J3 외부 제동 저항 | MOTOR_BUS | BRK_SW | — |
| J4 제어 | RUN_FEED | HS_UVLO | — |
| J5 진단 | DIAG_3V3 | HS_PGD | PGND |
| J100, J200, …, J600 분기 | B1_OUT, B2_OUT, …, B6_OUT | PGND | — |

**분기와 관절의 양극 핀 번호가 다릅니다.** P7 분기의 출력은 1번이고 관절 J5의 VMOT_RAW는 2번입니다. 두 보드의 핀 번호를 그대로 맞추지 않도록 [분배 회로](../hardware/power_guard/preview/06.png)와 [관절 입력](../hardware/controller/preview/02.png)을 함께 보세요. 하네스와 실물 연결은 아직 검증 전입니다.
