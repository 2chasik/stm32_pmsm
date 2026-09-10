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

## 2. 이번 P7 작업까지 어디에 왔나

모터 연결 J2를 커넥터에서 **U/V/W 납땜 패드3개**로 바꿨다. 기존 배치/전기 연결은 보존하고, 구매 부품1개/장을 제외했다. 패드 치수는 전선 실물에 맞춰 확정해야 한다. [패드·조립 조건](../hardware/controller/docs/MOTOR_SOLDER_PADS.md).

현재 순서: **회로–PCB 동기화 및 J2 변경 완료 → 배선 규칙 분류 복구·19개 부품 배치·MCU/DRV 간섭 해결 → 배선 → 제조/실물 검증**. 아래 P6의 보호 검토 결과는 계속 유효한 미완료 항목이며, 현재 DRC는224/미연결296이다.

**관절 PCB의 최신 회로 동기화까지 진행했다. 아직 최종 배치·배선은 아니다.**

| 구분 | 완료 | 다음 |
|---|---|---|
| 사용자 기구 의도 | 직선부 CAN/DC 우선, USB는 원형부 허용. 축/홀/면/루프 원장 작성 | 실제 커넥터 탈착/높이 대조 |
| 회로 검사 | E9 5시트 native ERC0, 전체 XML export | 보호·실물 동작 검증 |
| PCB 갱신 | 118 footprint, 회로 parity0. 새19개는 외부 대기구역 | 전력/MCU/USB/NTC 부품군 재배치 |
| 실제 오류 수정 | J2의 이웃 상 동박 겹침 제거 | 완성홀 제조공차/전류·열 검증 |
| 남은 PCB 문제 | DRC231/미연결296 공개. U2 반대면 방열부–U1 충돌 확인 | 방열 영역을 보존해 클러스터 이동 |
| 공통 전원 검토 | D4/D5 후보·Q3 timer/고온 경계·PG 보완안 계산 | CAD 적용 전 기동/단락/운용 범위 검토 |

[PCB 제약 원장](../hardware/controller/docs/PCB_CONSTRAINTS.md)은 위치를 고를 때의 기준이고, [P6 검토 보고서](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md)는 실제 변경/검사/미완료를 담는다. 단순한 부품 번호 일치만으로 패드 간섭이 없다고 인정하지 않는다.

```text
E9 회로 ERC → A8 연결 동기화 + J2 패드 수정  [이번 완료]
                         ↓
      양면 방열 영역 + 전력/센서/USB 부품군 배치 [다음]
                         ↓
           중간 CAD 확인 → 배선 → 제조 검토
공통 보호부: clamp / 단락·열 / PG·REF 기동 검토를 병행
```

공통 모듈 CAD는 기존 P5(4시트58개) 그대로다. [입력 보호 검토](../hardware/power_guard/INPUT_PROTECTION_REVIEW.md)와 [PG 보완안](../hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)은 조건부 제안이며 아직 CAD 적용/실측하지 않았다. 고가 부품을 자동 추가하거나100nF/125°C 고온 단락을 통과했다고 하지 않는다.

회로/IOC/기구·전원부 CAD는 이번에 그대로 보존했다. 실제FOC·SPICE·파형/열 시험·구매·발주·commit/push는 하지 않았다.

## 3. 바로 앞선 E8 회로 작업은 무엇이었나

| 발견/요구 | 수정한 내용 | 왜 필요한가 |
|---|---|---|
| 전원/상태 LED 역극성 | D2/D3 방향 수정 | 의도한 순방향 전류 경로 확보 |
| 부트로더가 기존 ENABLE 핀 사용 | DRV_EN을 PC4→PB6 | 서비스 중 모터 enable 영향 줄이기 |
| CAN 부트 기본 상태 | PB7 CAN_STB + 기본 HIGH | 앱이 준비될 때까지 정상 송신 상태 방지 |
| USB-C 펌웨어 업데이트 | J6, CC 저항, ESD, VBUS 감지/데이터 차단 | 외부 전원 ROM DFU 경로 마련 |
| 보드 온도 관측 | NTC + RC + PB2 경로 | 발열 제한을 위한 관측 입력; 실제 온도 기능 미구현 |

E8에서 15개 부품이 추가되어 회로는 110개다. 전력 MOSFET/벌크 용량은 임의로 상향하지 않았다.
위 표는 E8 당시 기록이다. 이후 E9의 native ERC0은 P6에서 확인했으며, 실물 검증과 부품/조립 비용 재검토는 남아 있다.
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
  NOW["현재: E9 ERC / A8 연결 동기화 / 신규19개 대기·미배선"] --> CHECK["병행: 클램프·고온 단락·제동 기동 검토"]
  NOW --> PCB["다음: 양면 방열·전력 루프 중심 재배치 → 확인 → 배선"]
  CHECK --> PCB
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
