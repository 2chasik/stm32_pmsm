# 전체 작업 이력

- 기준일: 2026-08-21
- 현재 하드웨어 기준: Rev E7

## 1. 프로젝트 가져오기와 작업 기준 확립

- 다른 PC에서 진행하던 GitHub 저장소 `2chasik/stm32_pmsm`을 `D:\__PROJECT\manipulator\stm32_pmsm`에 가져와 기준 저장소로 사용했다.
- KiCad 10.0.5 설치와 `kicad-cli.exe` 동작을 확인했다.
- KiCad GUI가 열려 있는 상태에서 CLI와 파일을 동시에 다루지 않도록 작업 순서를 정했다. 이후에는 GUI를 닫고, 작업 사본에서 수정·검증한 파일만 원본에 반영했다.
- `.gitignore`에 KiCad 개인 상태, 잠금, 자동 백업, 임시 렌더, CubeIDE 빌드 결과를 제외하도록 정리했다.
- 기준 폴더를 회로도, 펌웨어, 문서, 데이터시트, 계산 자료로 분리했다.

## 2. 회로도 계층과 설계 목표 정리

회로도를 네 계층으로 정리했다.

- `stm32G474.kicad_sch`: STM32G474, DRV8323RS, 내장 벅, HSE, SWD, LED/버튼
- `power_stage.kicad_sch`: 3상 하프브리지, 션트, 게이트 저항, DC 링크, 모터 출력
- `interfaces.kicad_sch`: TCAN3413 CAN FD와 AS5047P 엔코더
- `power_input.kicad_sch`: XT60 입력, 퓨즈, TVS, 입력 커패시터, VBUS 측정

설계 목표를 다음으로 고정했다.

- 5010 360KV BLDC/PMSM 한 개
- 12 V 전류 제한 초기 시험, 24 V nominal / 25.2 V max normal input
- 20 kHz 중심 정렬 PWM
- 20 A 연속, 40 A 짧은 피크 목표
- PCB 장착 AS5047P와 약 67 mm급 감속기/커버
- 다축 CAN 데이지체인

## 3. MCU·드라이버 핀맵 감사와 중요 오류 수정

공식 STM32G474RE LQFP64와 DRV8323RS 데이터시트를 기준으로 핀을 다시 대조했다. 이 과정에서 다음 오류를 발견해 수정했다.

| 발견한 문제 | 수정 내용 | 문제가 되는 이유 |
|---|---|---|
| STATUS LED가 PC8에 연결 | PC6, 물리 핀 38로 이동 | IOC와 회로도 불일치로 펌웨어 제어 불가 |
| VBUS_SENSE가 PC11에 연결 | PC3/ADC1_IN9, 물리 핀 11로 이동 | PC11은 의도한 ADC 입력이 아님 |
| VBAT/VDD가 +3.3VA에 연결 | VBAT/VDD는 +3.3V, VDDA/VREF+만 +3.3VA | 디지털·아날로그 전원 도메인 혼선 |
| SWD 핀에 PA4/PA5가 잘못 연결 | `1=VTref`, `2=SWDIO`, `3=SWCLK`, `4=NRST`, `5=GND` | 디버거 연결 실패 및 신호 충돌 가능 |
| CAN ESD가 실제 CANH/CANL과 분리 | D301을 실제 버스에 연결 | 회로도에 있어도 보호 경로가 작동하지 않음 |
| 엔코더 보호 위치가 MCU 쪽 | 외부/커넥터 쪽 RAW net 기준으로 재배치 | 서지가 보호소자보다 먼저 내부 회로에 도달할 수 있음 |

모든 의도적으로 사용하지 않는 MCU 핀에는 no-connect를 넣고, 전원 플래그와 계층 라벨을 정리했다.

## 4. ERC 경고와 회로도 가독성 정리

- 잘못된 global label shape와 설치 라이브러리와 다른 심볼 정의를 고쳤다.
- 오프그리드 연결점, 중복 wire tail, 잘못된 footprint link와 겹치는 텍스트를 정리했다.
- CAN, 전원 입력, 전력단 계층을 기능 블록별로 다시 배치했다.
- 단순히 경고 클래스를 숨기지 않고 실제 연결·라이브러리 문제를 수정했다.
- 최종적으로 KiCad 10.0.5 ERC 오류 0개/경고 0개를 달성했다.

초기 CLI 검증 중 사용자 설정을 읽지 못하면 수백 개의 library lookup 경고가 발생한다는 점도 확인했다. 실제 KiCad 10 설정 경로를 사용해 재검증했으며, 현재 저장된 `ERC_REPORT.json`에는 위반이 없다.

## 5. AS5047P 온보드 엔코더와 SPI 공유

- 외부 엔코더 커넥터 방식 대신 AS5047P를 PCB에 직접 장착하는 방향으로 변경했다.
- 3.3 V 모드로 VDD와 VDD3V3를 묶고 100 nF + 1 uF 디커플링을 추가했다.
- SPI1을 DRV8323RS와 공유하고 `DRV_CS=PA4`, `ENC_CS=PA2`로 분리했다.
- A/B/I는 각각 PA0/PA1/PA15로 연결해 타이머 엔코더와 index/EXTI 사용 가능성을 유지했다.
- AS5047P MISO와 DRV8323RS SDO의 출력 특성 충돌을 줄이기 위해 AS5047P 쪽에 R307 100 ohm 직렬저항을 추가했다.
- 센서 중심을 PCB/축 datum으로 사용해야 한다는 기구 요구를 문서화했다.

## 6. 전력단 핵심 풋프린트 확정

### CSD18540Q5B MOSFET

- TI DNK 권장 패턴을 기반으로 `MotorDriver_Footprints:CSD18540Q5B_DNK`를 만들었다.
- 회로도 논리 패드는 `1=Gate`, `2=Drain`, `3=Source`로 유지하고 실제 패키지 접점을 그룹 매핑했다.
- Q1~Q6에 동일하게 지정하고 KiCad 파서·렌더·넷리스트로 검증했다.

### CRE2512 2 mOhm 션트

- R207~R209를 `CRE2512-FZ-R002E-3`, 2 mOhm, 3 W로 확정했다.
- 제조사 권장 랜드 패턴의 프로젝트 로컬 풋프린트를 만들었다.
- 20 A에서 `I²R = 0.8 W`, 40 A에서 `3.2 W`임을 계산해 40 A는 짧은 피크로만 취급하도록 했다.
- 고전류 경로와 Kelvin 센스 경로를 서로 다른 패드 영역에서 가져와야 한다는 배치 규칙을 문서화했다.
- DRV8323RS의 CSA gain은 PWM 전에 10 V/V로 설정하고 오프셋을 보정하도록 펌웨어 요구사항을 남겼다.

## 7. 전원 입력과 보호 수정

- J5를 AMASS `XT60PW-M30.G.Y` 수평형 PCB male로 확정했다.
- 기존 generic 심볼 핀 순서가 실제 XT60 풋프린트 극성과 반대인 것을 발견해 `J5.1=GND(-)`, `J5.2=VMOT_RAW(+)`로 수정했다.
- 단방향 SMCJ28A의 방향이 반대로 연결돼 정상 전원에서 순방향 도통할 수 있던 오류를 수정했다. 현재는 `pin 1/K=VMOT`, `pin 2/A=GND`이다.
- VBUS 분압은 150 kOhm/10 kOhm으로 25.2 V 입력 시 약 1.575 V가 되도록 유지했다.
- 역극성, 프리차지/돌입과 지속 회생 에너지는 한 축 TVS만으로 해결하지 않고 6축 중앙 전원에서 결정하도록 남겼다.

## 8. 원작 비교와 전체 풋프린트 선정

참고 계보는 `sirojudinMunir/stm32-FOC`와 `sirojudinMunir/3D-printed-cycloidal-actuator`이다. 원작은 STM32F405 + DRV8302이고 모터 U/V/W를 PCB 납땜 패드로 직접 연결한다. 현재 설계는 STM32G474 + DRV8323RS, 3-션트, AS5047P, CAN FD로 확장됐으므로 원작을 그대로 복사하지 않았다.

사용자가 탈착식을 선호해 다음을 확정했다.

- J2: AMASS `MR60PW-M.G.B`, `1/2/3=U/V/W`
- J1: JST SH 5핀 SWD
- J3/J4: JST GH 3핀 CAN IN/OUT
- F1: Littelfuse `0463030.ER` 30 A
- C_BUS1/4/5/6: Panasonic `EEHZV1H121P` 120 uF/50 V 4개
- Y1: ECS `ECS-080-8-33AQ-JEN-TR3` 8 MHz/8 pF
- L1: Vishay `IHLP2525CZER220M51` 22 uH
- D1: `B260A-13-F` 2 A/60 V
- FB1: `BLM18AG601SN1D`
- SW1/SW2: `TL3301NF160QG`
- 나머지 일반 수동소자와 U1~U4 생산 패키지

MR60, 0463 퓨즈, ECS 크리스털은 제조사 2D 도면으로 로컬 풋프린트를 만들었다. MR60 고정 탭은 회로 핀이 아니므로 번호 없는 도금 슬롯으로 만들어 phase net에 들어가지 않게 했다.

## 9. Rev E7 최종 검증

- 계층 부품: 96개
- 풋프린트 미지정: 0개
- 실제 풋프린트 파일 확인: 96개 통과
- 핵심 전기 네트: 32개 통과
- KiCad 10.0.5 ERC: 오류 0개, 경고 0개
- 프로젝트 로컬 풋프린트 5개: KiCad 파서 통과
- 네 계층 시트: PDF/PNG 렌더와 육안 확인
- 새 벌크 커패시터와 phase-A 블록의 최초 겹침을 발견해 재배치
- 오래된 “J2/F1 미정” 주석을 실제 선정 부품으로 수정

검증 도구는 `hardware/controller/tools/verify_netlist.js`와 `verify_footprints.js`에 있다.

## 10. 정리 결과와 현재 경계

### 완료된 것

- 회로도 논리 구조
- 핀맵과 주요 극성
- 생산 풋프린트 선정
- 주요 부품 MPN과 제조사 근거
- ERC, 핵심 네트와 풋프린트 파일 자동 검증
- 다음 작업을 위한 상태·학습·인수인계 문서

### 아직 하지 않은 것

- 최종 PCB Edge.Cuts와 장착홀
- 부품 실제 배치와 배선
- PCB DRC와 3D 간섭 검증
- 전류밀도·열·EMI·회생 에너지 검증
- 제조 Gerber/BOM/PnP 생성
- STM32 HAL 프로젝트와 실제 FOC 제어 코드 생성
- 실물 보드 bring-up과 모터 시험

따라서 현재 상태는 “PCB 초기 배치를 시작할 수 있는 회로도 기준본”이지 “제작 발주 가능한 컨트롤러”가 아니다.
