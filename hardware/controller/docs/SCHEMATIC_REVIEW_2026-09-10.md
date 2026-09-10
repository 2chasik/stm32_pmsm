# E8 요구사항 기반 회로 검토

검토일: 2026-09-10. 시작 기준: Git `3eb40ae1194a1c6f06dc289f2ccce3c762541ffb`의 Rev E7 회로 / PCB-A6.1 미배선 보드.

결론: **기존 핵심 FOC 연결은 유지할 수 있으나, 그대로 제작할 상태는 아니었다.** LED 역극성, USB 누락, ROM 부트로더와 구동 허용/CAN 기본 상태 충돌을 이번 초안에서 수정했다. 전원/회생/열 정격과 최신 KiCad 검증은 아직 열려 있다. 기준 요구사항은 [REQUIREMENTS.md](REQUIREMENTS.md).

## 1. 발견 사항과 실제 수정

| 요구 ID | 발견한 내용 / 증거 | E8 처리 |
|---|---|---|
| UI-01 | D2/D3 pin 1=K가 저항을 통해 +3.3V, pin 2=A가 GND/PC6로 연결. 이전 PCB에도 같은 역극성 존재 | 두 심볼을 180° 반전해 `+3.3V→저항→A→K→GND/PC6`로 수정. 위치/MPN 유지, PCB 패드 넷 갱신 필요 |
| USB-01/02 | PA11/PA12가 NC이고 USB 포트/CC/보호 회로 없음 | 새 `usb_service.kicad_sch`, J6 USB-C, CC 5.1kΩ 2개, ESD, VBUS 감지/데이터 차단 추가 |
| USB-03/SYS-02 | U1 PC4→DRV_EN. ROM은 PC4를 I2C2 SCL open-drain pull-up으로 초기화 | DRV_EN을 ROM 자원 목록에 없는 PB6(pin 59)로 이동, R8 10kΩ pulldown 유지, PC4는 NC |
| USB-03/CAN-01 | ROM은 PB13을 SPI2 SCK 입력/pulldown으로 사용. 기존 CAN STB는 R302로 GND, 기본 정상 모드 | R302를 +3.3V pullup으로 변경, PB7(pin 60) `CAN_STB` 추가. reset/DFU에서는 standby, 펌웨어가 LOW로 허용 |
| USB-03 | DRV_CS=PA4는 ROM SPI1 NSS pulldown과 겹침 | R7 pullup을 10k→4.7kΩ, BOM 설명도 4.7kΩ로 수정. 드라이버 disabled 상태와 CS high를 실물 확인해야 함 |
| THM-01 | MCU 내부 온도 외에 외부 전력부 온도 경로 없음 | TH501 10k NTC, R506 10k bias, R507 1k + C503 100nF, PB2/ADC2_IN12 추가 |
| VER-01 | interfaces 시트에서 4개 핀 UUID가 다른 객체/핀과 중복 | 핀 UUID만 새로 발급. 배치 심볼 UUID는 유지하여 PCB 연계 보존 |
| PWR-04 | F1이 저항 심볼, 단방향 TVS가 Schottky 심볼로 표시 | F1=Device:Fuse, TVS=Device:D_Zener(단방향 avalanche 표기). 실제 MPN·극성·풋프린트·용량은 유지 |
| PWR-01/02/03 | 시트 제목의 24V 및 20A/40A 목표가 실제 정격처럼 오해 가능 | 12V SMPS 초기 조건과 미검증 정격, 외부 보호 미구현 경고로 수정 |

CAN R301은 확인 결과 **이미 120Ω DNP**였다. 불필요하게 새 점퍼를 추가하거나 기본 장착으로 바꾸지 않았다. J4도 복원하지 않았다. 과거 “MISO 직렬저항으로 출력 충돌 제거”라는 설명은 ERC상의 형식 충돌과 실제 전기적 충돌을 구분하지 못한다. R307은 유지하되 독립 CS 및 비선택 high-Z 검증을 명시했다.

## 2. 유지한 연결의 검토 결과

| 블록 | 확인한 사항 | 아직 증명하지 못한 사항 |
|---|---|---|
| MCU | VDD/VSS/VBAT, VDDA/VREF, NRST/BOOT/SWD, HSE, ADC/TIM/SPI 핀 대응 | 전원 시퀀스/리플, HSE 기동·구동레벨, 소프트웨어 |
| DRV8323RS | 6PWM, charge pump C16/C17, DVDD C18, VM C14, VREF C19, VIN C20, CB C21, buck FB/D1/L1, nFAULT 및 pullup/down | IDRIVE/VDS_OCP/gain, 실제 gate/ADC 파형, 포화·과도응답 |
| 3상 전력부 | 각 QH/QL의 D/S, U/V/W, gate 저항과 2mΩ 션트, SPA/SPB/SPC 및 SNA/SNB/SNC | Kelvin 배선 품질, phase RMS/peak 정격, 열/EMI, 상별 로컬 MLCC의 충분성 |
| 전원 입력 | J5 1=GND/2=+, F1 직렬, TVS K=VMOT/A=GND, 480µF 극성, x16 VBUS 분압 | 12V SMPS 회생 허용, 역극성·돌입·단락 보호 협조, 고전류 정격 |
| AS5047P | 전원·TEST·GND·SPI 독립 CS·A/B/I 경로 | 실제 극쌍수/방향·자석·공극·노이즈·SPI 스케줄 |
| CAN | TCAN3413 pin 5=VIO, H/L/GND, D301 ESD, R301 DNP | bus speed/케이블/종단/공통모드/USB PC 접지 결합 |

전력 경로의 연결 검사는 통과했지만, 하나의 GND 넷이라고 Kelvin 센스나 고전류 리턴이 올바르게 배선된 것은 아니다. 배선 전 [요구사항 5절](REQUIREMENTS.md)을 적용한다.

## 3. 새 USB 회로의 구체 구성

- J6: GCT `USB4105-GF-A`, 16핀 USB2.0 Type-C. GCT 도면 대응 KiCad 풋프린트를 지정했다. JLC 재고·가격·기구 공간은 미확정이다. [GCT 도면](https://gct.co/files/drawings/usb4105.pdf)
- R501/R502: 각 CC에 별도 5.1kΩ/1%. DP A6/B6, DM A7/B7를 각각 연결. SBU1/2는 NC. PD/고전압 협상/USB 호스트 기능 없음.
- U501: `USBLC6-2SC6`, pin 1/6=DM, 3/4=DP, 2=GND, 5=USB_VBUS. C501 100nF는 USB VBUS 로컬. [ST 보호소자 데이터시트](https://www.st.com/resource/en/datasheet/usblc6-2.pdf)
- Q501 2N7002와 R503/R504/R505: VBUS가 들어오면 `USB_NO_VBUS`를 LOW로 만든다. MCU PC13에는 5V를 직접 넣지 않는다. VBUS는 MOSFET gate 감지와 보호 회로에만 연결된다.
- U502: `TS3USB221ARSER`, S=GND로 port 1 사용, OE=`USB_NO_VBUS`. 외부 USB 전원이 없으면 MCU 내부 DP pullup이 켜져 있어도 데이터선을 끊는다. ROM이 사용자 GPIO 감지 코드를 실행하지 않는다는 점을 고려한 하드웨어 경로이다. 전원 OFF 누설 및 truth table은 TI 규격으로 확인했다. [TI 데이터시트](https://www.ti.com/lit/ds/symlink/ts3usb221a.pdf)
- MCU D-/D+는 PA11/PA12. 외부 1.5k DP pullup이나 22Ω 직렬저항을 일괄 추가하지 않았다. USB FS 임피던스/내장 pullup을 고려하며 최종 배선·파형은 따로 확인한다. [ST AN4879](https://www.st.com/resource/en/application_note/an4879-usb-hardware-and-pcb-guidelines-using-stm32-mcus-stmicroelectronics.pdf)
- USB 전원으로 보드를 켜는 기능은 없다. 초기안은 외부 12V 전원이 필요하다. USB만으로 업데이트하려면 buck 출력과 USB 전원을 직접 묶지 말고 전원 mux/역류 방지 및 motor-off 경계를 다시 설계해야 한다.

새 부품 15개를 추가하여 총 110개 심볼 인스턴스가 되었다(R301 DNP 포함). 이는 PCBA 실장 수량이나 제조 BOM 확정 수량과 동일한 표현이 아니다.

### ROM DFU / reset 정책

ST AN2606 Rev 70의 STM32G47xxx/48xxx 절(§53, Table 117)을 대조했다. PA8/9/10 및 PA7 등 PWM 관련 핀도 ROM 초기화 중 용도가 바뀌므로 **PWM 핀 상태만 믿지 않고 DRV_EN을 LOW로 유지**한다. SPI MISO/CS와 CAN 핀도 표에 따라 검토했다. 이전 MCU 설정인 PC4 ENABLE를 재사용하지 않는다. [ST AN2606](https://www.st.com/resource/en/application_note/an2606-introduction-to-system-memory-boot-mode-on-stm32-mcus-stmicroelectronics.pdf)

1. 최초 SWD 검사 시 현재 option bytes를 읽어 기록한다. 물리 BOOT 버튼을 이용하려면 해당 문서 Pattern 14의 `BOOT_LOCK=0`, `nBOOT1=1`, `nSWBOOT0=1` 등 조건을 맞춰야 한다. 보호 옵션은 무조건 변경하지 않는다.
2. 외부 저전류 전원 ON, 모터/하중은 초기 DFU 시험에서 분리. USB 데이터 케이블 연결.
3. BOOT(SW2)를 누른 상태에서 RESET(SW1) 누름/해제, 그 다음 BOOT 해제. USB DFU 장치 열거와 CubeProgrammer 연결 확인.
4. 이미지 기록/검증 후 BOOT를 놓은 채 reset. 부팅했다고 모터를 자동 활성화하지 않는다.
5. 케이블 역삽입·분리, PC만 켜짐/보드만 켜짐/둘 다 켜짐, reset 반복, USB 오류 시 gate/CAN 상태를 실제 측정한다. 구현됨을 곧 검증됨으로 보지 않는다.

CAN 기본 standby는 TI의 STB HIGH 모드에 근거한다. RXD의 저전력 wake 경로는 남아 있으므로 “완전 절연”이라 부르지 않는다. [TI TCAN3413 데이터시트](https://www.ti.com/lit/ds/symlink/tcan3413.pdf)

## 4. 검증과 한계

- `node hardware/controller/tools/validate_schematic_requirements.js`: 수정 사본에서 **355개 정적 assertion 통과**, 5시트/110개 부품. 모든 부품 풋프린트 파일 및 전기 패드 번호 집합 대조(J1/J3의 비신호 MP 제외).
- 같은 검사를 수정 전 Git 기준 회로에 적용하면 LED 역극성, ENABLE 구 핀, CAN 기본 상태, USB/온도 누락, UUID 중복 등을 실패로 검출했다. 새 검사도 실제 결함을 놓칠 수 있으므로 보조 수단이다.
- 원래 32-net export 검사도 E8 핀/USB/온도/LED 검사로 갱신했다. **E8 KiCad export netlist는 아직 생성하지 않았으므로 이 export 검사를 새 ERC처럼 통과했다고 주장하지 않는다.**
- 정적 연결 분석기는 프로젝트의 single-unit/global-label 구조를 처리한다. 버스/복잡한 계층/전기적 시뮬레이션/신호 무결성/온도/제조성을 검증하는 도구가 아니다.
- 과거 `kicad-cli.exe`가 반복적으로 crash dialog를 냈으므로 이번 수정에 CLI를 재실행하지 않았다. `ERC_REPORT.json`과 `VERIFICATION_REPORT.md`의 E7 결과는 역사 자료이며 **E8 최신 ERC는 미실행**이다. 원인도 이번에 해결했다고 주장하지 않는다.
- PCB 파일은 변경하지 않았다. E8과 PCB-A6.1의 연결 및 부품 수가 다르다. 특히 D2/D3, R302, U1 ENABLE를 동기화해야 하므로 이전 배치를 바로 배선/발주하면 안 된다.
- IOC는 PB6/PB7의 안전 초기값 및 새 핀 예약을 반영했다. PB2 ADC 채널 추가, 애플리케이션 USB, FOC 제어 코드는 아직 구현/빌드하지 않았다.

## 5. 다음 작업

1. USB 외부 전원 방식의 사용자 선호와 SMPS 라벨을 확인한다.
2. KiCad GUI에서 루트 회로를 열어 새 USB 시트와 LED/CAN/ENABLE를 확인하고, 최신 ERC를 실행한다. CLI crash 반복 실행은 피한다.
3. 외부 회생·전원 보호 요구를 수치화하고 미충족 항목을 해결한다. 고출력 시험과 제작 승인은 보류한다.
4. E8 회로를 PCB에 업데이트하고, 새 부품 배치와 USB 공간/높이를 검토한다. 그 다음 전력 루프와 GND를 기준으로 배선한다.
5. [초기 시험 순서](REQUIREMENTS.md)를 따라 펌웨어·보드 검증을 진행한다.
