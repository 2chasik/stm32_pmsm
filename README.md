# STM32G4 PMSM 관절 제어기

5010 360KV 모터와 1:20 사이클로이드 감속기로 **로봇팔 관절 하나가 목표 각도를 따라가게 하는 제어기**를 설계합니다. STM32G474가 모터축 각도와 상전류를 읽고, DRV8323RS와 3상 인버터로 모터를 구동하는 구조입니다.

> **시제품 제작 전** · 두 회로도는 전기 규칙 검사(ERC)를 통과했습니다. 관절 PCB는 부분 배선 상태이며, 엔코더 기반 벡터 제어(FOC)와 CAN 제어 펌웨어는 아직 구현 전입니다. 현재 파일로 제작하거나 구동할 단계가 아닙니다.

[설계 자료 열기](docs/README.md) · [시스템 구성도](docs/VISUAL_OVERVIEW.md) · [커넥터와 핀](docs/INTERFACES.md) · [검증 결과](docs/VERIFICATION.md)

## 무엇을 볼 수 있나요?

| 설계 | 브라우저에서 보기 | 원본과 상태 |
| --- | --- | --- |
| 관절 제어 회로 E16 | [전체 회로도](hardware/controller/preview/stm32G474.png) · [3상 전력단](hardware/controller/preview/06.png) | [KiCad 12시트](hardware/controller/kicad/E16/) · 전류 측정, USB-C 서비스, 구동 허가 회로 |
| 관절 PCB critical07 | [뚜껑 면](hardware/controller/preview/front.png) · [모터 면](hardware/controller/preview/back.png) 배치 개요 | [PCB 프로젝트](hardware/controller/kicad/critical07/) · 미연결 395건 |
| 외부 전원 보호 회로 P7 | [전체 회로도](hardware/power_guard/preview/power_guard.png) | [KiCad 6시트](hardware/power_guard/kicad/P7/) · 24 V 공통 보호와 6개 분기 |
| STM32 펌웨어 | [주변장치 설정과 남은 기능](firmware/stm32g474_foc/README.md) | [CubeMX 설정](firmware/stm32g474_foc/stm32g474.ioc) · 이전 E9 회로 기준 |

## 한 관절이 움직이기까지

```mermaid
flowchart LR
    PC["PC · 목표 각도"] -->|CAN| MCU["STM32G474"]
    MCU -->|PWM| DRV["DRV8323RS"]
    DRV --> Q["3상 인버터"]
    Q --> M["5010 모터"]
    M --> G["1:20 감속기"]
    G --> OUT["관절 출력축"]
    M --> ENC["AS5047P"]
    ENC -->|모터축 각도| MCU
    Q -->|상전류 측정| MCU
```

모터축이 360° 돌면 설계 감속비 기준 출력축은 18° 움직입니다. 모터축 엔코더는 한 바퀴 뒤 같은 값을 가리키므로 전원을 다시 켰을 때 출력축 위치를 복구할 방법이 필요합니다.

먼저 한 관절에서 부하에 따른 각도 오차와 전류·온도, 통신이 끊겼을 때의 정지 동작을 측정할 계획입니다. 다음 단계는 다관절 CAN 제어와 영상·언어 기반 목표 생성입니다. 최종 가반하중, 도달 거리, 속도와 위치 정밀도는 아직 정해지지 않았습니다.

[관절 보드](hardware/controller/README.md) · [전원 보호 보드](hardware/power_guard/README.md) · [기구 기준](hardware/controller/mechanical/README.md) · [참고 자료](reference/README.md)
