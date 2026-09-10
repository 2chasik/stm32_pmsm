# 한눈에 보는 우리 로봇팔 프로젝트

**2026-09-10 요약.** 사람이 읽는 안내서이며, 최신 상태 원본은 [PROJECT_STATUS](PROJECT_STATUS.md).
목표 → 구성 → 지금 한 일 → 부족한 것 → 다음 일 순서로 읽으면 된다.

## 1. 최종 목표와 지금 만드는 부분

```mermaid
flowchart TB
  GOAL["최종 목표: 사용자가 지시하면 AI가 실제 팔로 작은 작업 수행"] --> HOST["기존 PC: AI 계획 + 로컬 실행 검증"]
  HOST --> ARM["계획 6관절 로봇팔: 기구학·통신·홈·정지 정책"]
  ARM --> JOINT["지금 만드는 것: 1개 관절용 공통 제어 PCB"]
  JOINT --> BASE["STM32G4 + DRV8323R + 5010 360KV + AS5047P"]
  BASE --> GEAR["사용자 기존 1:20 사이클로이드 감속기"]
```

**지금은 팔 전체가 움직이는 단계가 아니라, 관절 제어기의 설계 파일을 검토하는 단계다.**
회로 하나가 맞아도 FOC 펌웨어, 감속기 원점/하중, CAN, 로컬 실행기까지 검증해야 AI 로봇팔이 된다.

## 2. 이번 작업은 무엇을 했나

**최신 P5: 입력 충전·차단을 실제 회로 초안에 반영했다.** 전원은 LRS-350-24 한 대(24.0V), 구매는 나중이다. 기존 제동부+새 입력부로 **4시트58개 부품**이며 관절 E9/PCB/IOC는 그대로다. [P5 회로·식·다음 설계](../hardware/power_guard/INPUT_STAGE_DESIGN.md).

| 질문 | 이번에 얻은 답 | 다음 판단 |
|---|---|---|
| 충전할 커패시터가 얼마나 있나? |6축+공통부 명목3.0791mF → 공차/내구 민감도 → 계산 예산5mF | 실제 최대 보증·추가 커패시터가 아님 |
| 모터를 끄면 소비전력도 없나? | 로직buck은 켜질 수 있음. 충전9W/wake12W 조건부 예산 | 실제 부하/효율·기동은 검증 필요 |
| 전력 제한을 작게 하면 안전하지 않나? | 너무 작으면 충전 정체; 크게 하면 단락FET 부담 증가 | P5는330nF slew와100nF TIMER 분리, hot-SOA 미승인 |
| SMPS를 끄면 입력부도 꺼지나? | BUS가 body diode를 통해 중간노드X를 공급할 수 있음 | rawPSU·PGD·충전완료·ARM 분리 |

**외부 공통 모듈에21개 부품과 전원 flag4개를 추가했다.** 격리 KiCad에서 ERC·넷리스트·4시트 SVG를 확인했지만 SPICE·실측·PCB 배선·구매는 하지 않았다. 계산 사례는 하드웨어 성공률이 아니다. [최종 실행 증거](../hardware/power_guard/P5_AUDIT_EVIDENCE.json), [CLI 실행 절차](../hardware/power_guard/tools/KICAD_CLI_RECOVERY.md).

```text
P4 입력C/부하 예산 → P5 dV/dt + 짧은 fault timer → 실제 CAD/ERC
                                                     ↓
                     다음: 클램프·유효C·고온 SOA·기동/고장/복구 검증
```

| 작업 | 어떻게 했나 | 결과 / 남은 경계 |
|---|---|---|
| 최종 목표 갱신 | 사용자의 AI 로봇팔·기존 MCU/DRV/감속기·예산 조건 반영 | [헌장](PROJECT_CHARTER.md), [예산](BUDGET.md) 작성 |
| IOC 확인 | IOC 실제 핀과 E9 회로의 MCU 물리 핀/넷, 주변장치·초기값 대조 | 231개 검사 통과, 실제 32핀 + 가상 3개 |
| 검사 신뢰성 확인 | 메모리에서 ENABLE/CAN/ADC/SPI/중복 키 오류 주입 | 7개 오류 모두 검출, E9에서 SPI2줄 변경 |
| 실행 준비 감사 | ADC/PWM/SPI/CAN/USB/온도/고장 처리와 설치 환경 확인 | 핀 일치와 FOC 완료가 다름을 보고서에 분리 |
| 회로 재확인 | 기존 회로 회귀검사 재실행 | 382개 정적 검사 통과, 새 ERC 아님 |
| 기구 자산 연결 | GitHub/로컬 감속기 파일·commit 확인 | f3d/stl 원본 확인, 간섭·하중 성능은 미검증 |
| 문서 구조 개편 | 상위 목표→시스템→요구/감사→파일·검사로 계층화 | 오래된 상태/인수인계는 archive로 보존 |
| 이번에 안 한 일 | PCB·기구 변경, 실제 구동, 주문 | 수행하지 않음. commit/push도 별도 |

E9 추가 보완: **R6=2.2kΩ + SPI /256(664kHz), V/W상 로컬 캡4개 추가**. 기존 U상 pair와 벌크 유지. L1 조건부 유지/전원 보호 미완료. [변경 전후 표·계산](../hardware/controller/docs/ELECTRICAL_FIXES_E9.md). 현재 회로114개와 기존 PCB99개는 불일치다.

## 3. 바로 앞선 E8 회로 작업은 무엇이었나

| 발견/요구 | 수정한 내용 | 왜 필요한가 |
|---|---|---|
| 전원/상태 LED 역극성 | D2/D3 방향 수정 | 의도한 순방향 전류 경로 확보 |
| 부트로더가 기존 ENABLE 핀 사용 | DRV_EN을 PC4→PB6 | 서비스 중 모터 enable 영향 줄이기 |
| CAN 부트 기본 상태 | PB7 CAN_STB + 기본 HIGH | 앱이 준비될 때까지 정상 송신 상태 방지 |
| USB-C 펌웨어 업데이트 | J6, CC 저항, ESD, VBUS 감지/데이터 차단 | 외부 전원 ROM DFU 경로 마련 |
| 보드 온도 관측 | NTC + RC + PB2 경로 | 발열 제한을 위한 관측 입력; 실제 온도 기능 미구현 |

E8에서 15개 부품이 추가되어 회로는 110개다. 전력 MOSFET/벌크 용량은 임의로 상향하지 않았다.
이 회로도 아직 native ERC/실물 검증 전이며, 새 예산 조건으로 부품/조립 비용을 재검토할 대상이다.
상세 근거: [회로 감사](../hardware/controller/docs/SCHEMATIC_REVIEW_2026-09-10.md).

## 4. IOC: 들어가 있는 것과 아직 없는 것

| 분야 | 들어가 있음 | 아직 없음 |
|---|---|---|
| 안전 초기 GPIO | ENABLE LOW, CAN standby HIGH, CS HIGH, 상태 LED OFF | 실행 중 고장 정지/재무장 코드 |
| PWM | 6개 상보 출력, 중심 정렬 약20kHz, deadtime 시작값 | MOSFET 파형 검증, ADC 유효 window 확정 |
| 전류 | U/V/W와 VBUS ADC 핀·시퀀스 | 세 상 동시 측정 보장, DMA/ISR/FOC 처리 |
| 엔코더 | SPI 공유·독립 CS, A/B/index | 패리티·각도 보정·극쌍수·원점/방향 |
| CAN | RX/TX/STB 핀, 1Mbps nominal 계산 | 6관절 프로토콜·필터·수신·timeout |
| USB | PA11/PA12 예약, VBUS 입력 | 앱 USB는 없음. ROM DFU는 별도 검증 필요 |
| 온도 | PB2 analog 예약 | ADC2_IN12 변환·환산·고장 판정 |
| 개발 환경 | IOC 파일과 설치된 CubeIDE | 지정 CubeMX/패키지 조합의 native 생성·빌드 |

특히 현재 ADC1은 **U→W→VBUS 순차 변환**이다. 샘플을 받는 코드가 없어 이 설정 그대로 PWM을 켜면 안 된다.
[IOC 상세 보고서](../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)를 보면 핀표·계산·8개 후속 항목을 확인할 수 있다.

## 5. 앞으로의 길

```mermaid
flowchart TB
  NOW["현재: 외부 P5 입력부 CAD/ERC / 관절 E9 유지 / A6.1 미배선"] --> CHECK["다음: 클램프·유효C·고온 SOA·복구/제동 기동 검증"]
  CHECK --> PCB["최신 ERC → 회로-PCB 동기화 → 루프 중심 배선"]
  PCB --> ORDER["제조 검토 + 6개 총견적 + 남은 위험 설명 → 사용자 발주 승인"]
  ORDER --> ONE["단일 관절: 전원·센서·저속 FOC·고장 시험"]
  ONE --> SIX["6관절: 홈/좌표계·CAN·수동/궤적 제어"]
  SIX --> AI["마지막: AI가 승인된 로컬 명령 API 사용"]
```

상세 작업 순서와 통과 기준은 [ROADMAP](ROADMAP.md).
“배치가 끝났으니 바로 주문”도, “IOC 파일이 있으니 FOC 완성”도 아니다.

## 6. 예산과 첫 제작 성공에 대한 약속

- 목표는 PCBA 6개 총20만 원 미만, 장당 약3만3천 원. 필요 시 근거 있는 초과를 논의한다.
- 모터·감속기·전원/보호부·PC-CAN 등 외부 비용은 별도로 공개한다.
- MOSFET은 총36개, 벌크는 총24개이므로 단가/사양 검토 영향이 크다.
- 실제 견적은 아직 없다. “20만 원에 확실히 가능” 또는 “한 번에 성공”을 약속하지 않는다.
- 불필요한 부품 상향보다 검증, 적절한 부하 제한, 기존 장비 활용을 우선한다.

## 7. 원하는 깊이로 읽기

| 알고 싶은 것 | 문서 |
|---|---|
| 우리가 결국 무엇을 만드는가 | [프로젝트 헌장](PROJECT_CHARTER.md) |
| AI·PC·CAN·관절의 역할은 무엇인가 | [시스템 구성](SYSTEM_ARCHITECTURE.md) |
| 지금 정확히 어디까지 되었는가 | [현재 상태](PROJECT_STATUS.md) |
| 다음에 무엇을 어떤 기준으로 할 것인가 | [로드맵](ROADMAP.md) |
| 부품을 왜 선택했고 비용을 어떻게 줄이는가 | [예산](BUDGET.md), [결정 기록](DECISIONS.md) |
| 회로의 요구·핀·부품별 근거 | [하드웨어 요구사항](../hardware/controller/docs/REQUIREMENTS.md) |
| 24V SMPS·회생 보호를 어떻게 구성할지 | [24V 전원 설계](../hardware/controller/docs/POWER_DESIGN_24V.md) |
| 이번에 추가한 실제 회로와 동작을 공부하기 | [외부 공통 전원부 P5: 경로·부품·계산·고장표](../hardware/power_guard/README.md) |
| 전원을 켤 때의 문제와 예비 충전 선택 | [P3: 기동·정전력 부하·수동/자동 입력부 비교](../hardware/power_guard/STARTUP_INPUT_REVIEW.md) |
| 다른 날/다른 PC에서 이어서 하기 | [인수인계](HANDOFF.md) |
| 나중에 질문하면서 공부하기 | [학습 가이드](STUDY_GUIDE.md) |

공부 질문 예: “IOC의 ADC1이 U/W/VBUS 순서면 왜 FOC에 바로 못 쓰지?”, “1:20인데 전원 켜면 관절 절대각을 왜 모르지?”, “AI와 MCU가 제어를 나눠야 하는 이유가 뭐지?”
