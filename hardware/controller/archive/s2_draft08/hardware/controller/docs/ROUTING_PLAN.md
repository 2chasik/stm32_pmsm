# E9 라우팅 보류 / 로컬 소자 추가

A6.1 PCB는 그대로다. E9의 C_BUS7–10과 E8 USB/NTC, R6 값·기존 핀 변경이 아직 보드에 반영되지 않았다. U상=C_BUS2/3, V상=C_BUS7/8, W상=C_BUS9/10을 해당FET/션트의 전력 귀환과 같은 로컬 루프로 배치한다. R6=2.2kΩ는 U2 SDO 가까이 둔다. [전기 보완의 배치 경계](ELECTRICAL_FIXES_E9.md)를 읽고 회로-보드 동기화·최신 ERC·보호/원가 결정을 거친다. 아래는 이전 리비전 이력이다.

# E8 routing hold — 2026-09-10

Do not start routing the current A6.1 file as if it matched the schematic. E8 adds USB-C/NTC and changes D2/D3 polarity, DRV_EN and CAN_STB. Complete [requirements/review](SCHEMATIC_REVIEW_2026-09-10.md), latest ERC and schematic-to-PCB synchronization first. USB needs a stackup-derived 90Ω differential class and a new placement review. The historical rules below remain reference material, not E8 routing clearance.

# PCB-A5 전체 라우팅 계획

- 기준일: 2026-08-22
- 기준 PCB: `../stm32G474.kicad_pcb`, PCB-A5 ROTATED DATUM
- 보드: 4층, 1.6 mm
- 현재 상태: 배치 검증 완료, 트랙 0개, zone 0개

## 1. 배치 유지 결정

PCB-A5는 PCB-A4의 검증된 전력/HSE/ADC/벅 배치를 축 중심 기준으로 30도 강체 회전한 보드다. 부품이 보드의 수직 절단면 축과 모두 평행하지는 않지만, 패드와 로컬 수동소자의 상대 위치 및 빠른 전류 루프 길이는 유지된다. KiCad는 회전된 패드에서 짧게 탈출한 뒤 45도 또는 임의각으로 전환해 배선할 수 있으므로 부품의 30도 회전 자체는 제작·전기적 차단 항목이 아니다.

직교 재배치 시험에서는 회전된 PCD52 장착홀과 J3/J5 때문에 다수의 부품 간섭이 발생했다. 따라서 배선 직전에는 PCB-A5 배치를 고정하고, 실제 라우팅 중 확인되는 국부적인 차단 요인이 없는 한 부품을 다시 움직이지 않는다.

## 2. 제안 적층 역할

정확한 유전체 두께와 동박 두께는 제조사 stack-up으로 다시 확정해야 한다.

| 층 | 우선 용도 |
|---|---|
| F.Cu | 커넥터, MCU/HSE/CAN, 윗면 로컬 신호와 DC-link/입력 구리 영역 |
| In1.Cu | 가능한 한 끊기지 않는 GND plane |
| In2.Cu | VMOT 및 3.3 V 계열 전원 분배; HSE/ADC 아래 분할 경계 금지 |
| B.Cu | DRV8323, MOSFET, 션트, AS5047P의 짧은 로컬 루프와 전력 구리 영역 |

HSE 아래에는 스위치 노드나 전력 구리 영역을 두지 않는다. U4와 자석 중심의 12 x 12 mm 영역에는 고전류 phase/VMOT 경로와 고전류 via array를 통과시키지 않는다.

## 3. 초기 라우팅 규칙

아래 폭은 배선 topology를 찾기 위한 시작값이다. 특히 `HIGH_CURRENT`의 0.60 mm는 최종 전류용 폭이 아니며, 외층 copper pour·병렬 via·열 계산으로 대체 또는 보강해야 한다.

| 클래스 | 대상 | clearance | 시작 폭 | via / drill |
|---|---|---:|---:|---:|
| Default | 일반 GPIO/SPI/SWD | 0.15 mm | 0.18 mm | 0.60 / 0.30 mm |
| SENSITIVE | HSE, ADC, SOx/CURx, VBUS sense | 0.20 mm | 0.18 mm | 0.60 / 0.30 mm |
| CAN_DIFF | CANH/CANL | 0.20 mm | 0.20 mm, pair gap 0.20 mm | 0.70 / 0.35 mm |
| GATE_DRIVE | GHx/GLx와 MOSFET gate | 0.20 mm | 0.25 mm | 0.70 / 0.35 mm |
| POWER | 3.3 V, DVDD/VCP/CPH/CPL/CB/SW | 0.20 mm | 0.50 mm | 0.80 / 0.40 mm |
| HIGH_CURRENT | VMOT/RAW, PHASE_U/V/W, SPA/B/C | 0.20 mm | 0.60 mm topology seed | 1.00 / 0.50 mm |

20 A 연속/40 A 단시간 목표의 최종 구리 폭과 via 개수는 제조사 동박 두께, 허용 온도 상승, 동박 면적, 병목 구간과 실측 온도를 포함해 계산한다. 자동배선 결과의 폭만으로 정격을 주장하지 않는다.

### PCB-A6.1 라우팅 진입 체크포인트

프로젝트 파일에 `SENSITIVE`, `CAN_DIFF`, `GATE_DRIVE`, `POWER`, `HIGH_CURRENT` 네트클래스와 명시적 넷 할당을 반영했다. 현재 프로젝트의 전역 최소 트랙 폭이 0.20 mm이므로 표의 0.18 mm 시작값은 `Default`와 `SENSITIVE` 모두 0.20 mm로 보수적으로 올렸다. `HIGH_CURRENT`의 0.60 mm는 경로 탐색용 시작 폭일 뿐이며 최종 20 A 정격을 의미하지 않는다.

공통 `GND`는 로직·아날로그·전력 귀환이 한 넷에 함께 있으므로 `HIGH_CURRENT`로 일괄 지정하지 않았다. In1 연속 GND plane, 션트 전력 귀환의 국부 copper pour와 병렬 via, 민감 신호의 귀환 경로를 실제 라우팅에서 구분해야 한다.

KiCad를 열기 전후에 다음 검사로 클래스 값, 넷 할당, 보드의 트랙·via·zone 수와 비제작 경고를 확인한다.

```powershell
python hardware/controller/tools/validate_routing_readiness.py
```

## 4. 고정 라우팅 순서

1. `J5 -> F1 -> DC-link` 입력과 TVS의 VMOT/GND 루프
2. 벌크 커패시터와 B.Cu 하프브리지를 연결하는 VMOT/GND via array
3. 각 상 `QH source -> QL drain` commutation copper와 J2 U/V/W
4. U2 GHx/GLx에서 R201~R206과 MOSFET gate까지 같은 면의 짧은 배선
5. QL source에서 R207~R209까지의 전력 경로와, 션트 패드에서 U2 SPx/SOx로 분리한 Kelvin 배선
6. U2의 C14/C16/C17/C18/C20/C21 및 `SW-D1-L1-C5/C22` 벅 루프
7. HSE, MCU bypass, ADC RC와 VBUS sense
8. U4 SPI/전원, CAN 차동쌍, SWD와 나머지 저속 신호
9. In1 GND plane, In2 전원 분배, stitching/thermal via와 zone 정리
10. 미연결 0, DRC 0, 전류밀도·열·3D 조립 검증

## 5. 절대 지켜야 할 경로

- R207~R209의 전력 패드와 Kelvin pickup을 같은 좁은 목으로 공유하지 않는다.
- U2 SPx는 임의의 GND plane이나 션트 뒤쪽이 아니라 해당 low-side source/션트 pickup에서 직접 되돌린다.
- GHx/GLx와 source return은 가능한 한 B.Cu에서 via 없이 짧게 만든다.
- PHASE/SW 구리 영역은 필요한 면적만 사용하고 U1 HSE/ADC, U3 CAN, U4 센서 아래로 확장하지 않는다.
- C14/C16/C17/C18/C20/C21은 먼저 담당 U2 패드에 연결한 후 plane으로 나간다.
- HSE `U1-Y1-R1-C11-C12`는 F.Cu에서 via 없이 짧게 연결한다.
- CANH/CANL은 `J3-D301-R301/U3` 사이를 분기 stub 없이 차동쌍으로 유지한다. R301은 실제 bus end일 때만 실장한다.
- GND plane을 신호 경로 아래에서 분할하지 않으며, 층 전환 신호 옆에는 return stitching via를 둔다.

## 6. 2026-08-22 자동배선 준비 시험

공식 Freerouting 2.3.0과 KiCad Specctra DSN 교환을 작업용 복사본에서 시험했다. 저장소 PCB에는 반영하지 않았다.

- 1차 시험: `HIGH_CURRENT=1.5 mm`까지 maze router에 맡기자 fanout 뒤 고전류 경로 탐색이 지나치게 길어 중단했다.
- 2차 시험: 고전류를 최종 폭이 아닌 0.60 mm topology seed로 변경했다. 첫 fanout pass에서 SMD 365개 중 238개를 fanout하고 87개가 남은 시점에 작업을 종료했다.
- 두 시험 모두 완성 `.ses` 파일이 생성되지 않았고, 저장소 PCB로 import하지 않았다.
- 결론: 자동배선은 일반 신호 topology 보조 용도로만 사용하고, 전력·게이트·Kelvin·벅·HSE는 수동 고정 경로로 다시 검토해야 한다.

## 7. 완료 판정

다음 조건을 모두 만족하기 전에는 제작 승인본이 아니다.

- 의도적으로 NC인 단일 패드 넷을 제외하고 미연결 0개
- DRC 오류 0개와 `validate_pcb_a5.py`의 배치 계약 유지
- GND return path, Kelvin pickup, gate/source, buck와 HSE 경로 육안 검토
- VMOT/PHASE/GND 병목·via array의 전류밀도와 정상상태 온도 검토
- 제조사 stack-up과 최소 rule 반영
- Fusion 360에서 커넥터 삽입, 케이블 굽힘, 캡 높이, 모터면 공극 확인
