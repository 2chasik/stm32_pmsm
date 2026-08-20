# STM32G474 FOC firmware baseline

`stm32g474.ioc`는 현재 Rev E7 하드웨어의 MCU 핀맵과 주변장치를 반영한 STM32CubeMX 시작 설정입니다. Rev E7의 풋프린트·커넥터 변경은 MCU 핀 할당을 바꾸지 않았습니다. 아직 생성된 HAL 프로젝트나 완성된 FOC 제어 코드는 포함하지 않습니다.

## 주요 설정

- STM32G474RETx, LQFP64, 170 MHz 시스템 클록
- TIM1: CH1/1N, CH2/2N, CH3/3N 상보 PWM, 중심 정렬, 20 kHz 시작값
- SPI1: 16-bit, Mode 1, 약 5.3125 Mbit/s, DRV8323RS와 AS5047P 공유
- TIM2: PA0/PA1 엔코더 A/B
- PA15: 엔코더 I/Z EXTI 상승 에지
- FDCAN2: PB12 RX, PB13 TX
- 전류 센스: PC0/ADC1_IN6, PC1/ADC2_IN7, PC2/ADC1_IN8
- 버스 전압: PC3/ADC1_IN9
- 안전 초기 출력: DRV_EN low, DRV_CS/ENC_CS high, STATUS_LED high(꺼짐)

## 코드 생성 전에 결정할 사항

IOC의 프로젝트 생성 대상은 현재 기존 값인 `EWARM V8.50`입니다. IAR를 사용할지 STM32CubeIDE를 사용할지 결정한 뒤 CubeMX에서 Target Toolchain을 변경하세요. 이 변경은 회로도 핀맵과 무관합니다.

FOC를 구동하기 전 ADC injected/regular 변환 구조, PWM 중앙점 샘플링, DMA/ISR 우선순위와 TIM1 break 입력을 실제 제어 구조에 맞게 다시 검토해야 합니다.
