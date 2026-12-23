# STM32G474 펌웨어 준비 상태

[설계 자료](../../docs/README.md) · [CubeMX 설정](stm32g474.ioc) · [E9 정적 검사 기록](docs/IOC_AUDIT_EVIDENCE.json)

현재 제공하는 파일은 **이전 E9 회로 기준의 초기 IOC**입니다. E16으로 검증된 실행 코드나 기록 가능한 바이너리는 없습니다. 아래 핀은 E16 회로에서 읽은 값입니다.

| 기능 | E16의 U1 핀 | 확인할 사항 |
| --- | --- | --- |
| 3상 PWM | PA8·PA9·PA10, PA7·PB0·PB1 | TIM1 상보 출력, 데드타임과 차단 상태 |
| 전류·버스·온도 | PC0·PC1·PC2, PC3, PB2 | ADC 트리거와 유효 샘플 시점, 서비스 중 측정 무효 처리 |
| SPI1 | PA5 SCK, PA6 MISO, PB5 MOSI, PA4 DRV_CS, PA2 ENC_CS | 장치별 모드, 선택 타이밍, 엔코더 보정 |
| 구동 허가와 고장 | PB6 MCU_DRV_EN, PC5 DRV_nFAULT | PB6는 구동 요청입니다. 최종 DRV_EN은 U606의 출력입니다. |
| CAN | PB12 RX, PB13 TX, PB7 STB | 수신 처리, 명령 시간 초과, 버스 오류 복구 |
| USB-C와 상태 표시 | PA11 DM, PA12 DP, PC13 USB_NO_VBUS, PC6 STATUS_LED | USB 단독 업데이트·복구, 전원 전환 및 표시 상태 |

[MCU 시트](../../hardware/controller/preview/04.png)와 [구동 재승인 시트](../../hardware/controller/preview/10.png)에서 MCU 핀과 실제 구동 허가 경로를 함께 확인할 수 있습니다.

## 구현 순서

1. E16과 IOC를 대조하고 코드 생성 대상, 클럭·타이머·ADC와 기동 상태를 검증합니다.
2. 센서·전류 측정·통신과 고장 처리를 확인합니다.
3. 한 관절에서 전기각 정렬, 전류·속도·위치 제어를 검증한 뒤 여러 축으로 확장합니다.

기존 E9 검사 결과는 초기 설정에 한정됩니다. 코드 생성·빌드, FOC, CAN 응용 통신과 USB 부팅 시험은 아직 남아 있습니다.
