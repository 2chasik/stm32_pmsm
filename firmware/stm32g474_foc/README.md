# STM32G474 관절 펌웨어

상위: [시스템 구성](../../docs/SYSTEM_ARCHITECTURE.md). 현재 상태: [PROJECT_STATUS](../../docs/PROJECT_STATUS.md).

현재 [stm32g474.ioc](stm32g474.ioc)는 **E9 회로의 시작 설정**이다.
[IOC 감사](docs/IOC_AUDIT_2026-09-10.md)에서 32개 실제 핀과3개 가상 설정, 초기값·주변장치 배정을 대조했다. E9에서 SPI 분주값/표시 속도 두 줄만 /256·664.0625kHz로 변경했다. 핀·ADC·PWM·안전 초기값은 보존했다.

## 작성된 것 / 남은 것

| 작성된 설정 | 아직 구현·검증되지 않은 것 |
|---|---|
| 170MHz / TIM1 상보 중심정렬 약20kHz / deadtime 시작값 | MOSFET 파형·ADC 유효 샘플 window·전류 루프 |
| SPI1 Mode1 16bit, DRV/엔코더 독립 CS | 드라이버 wake/config/readback·센서 패리티/보정 |
| TIM2 ABI, ADC 전류/버스 핀 | DMA/ISR/전류 획득·각도/속도/위치 제어 |
| CAN 핀/nominal timing + PB7 standby | 통신 protocol·필터·수신·timeout·복구 |
| PB6 ENABLE LOW / CS HIGH / 상태 LED HIGH | nFAULT 대응·IWDG·안전 정지·명시적 재무장 |
| PB2/PA11/PA12 analog 예약 + PC13 VBUS 입력 | NTC ADC 변환 / 앱 USB. ROM DFU는 별도 |

E9 회로/핀 일치와 native CubeMX 검증은 다르다. 현재 생성 C 코드/빌드 결과/FOC 구현은 없다.
IOC는 EWARM 대상으로 남아 있으며, 설치된 CubeIDE/GCC 활용을 우선 검토한다. CubeMX/G4 패키지 버전 차이는 감사 보고서에 기록했다. 코드 생성/툴체인 전환은 복사본에서 검증한 뒤 반영한다.

## 재검사

저장소 루트에서:

```powershell
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node firmware/stm32g474_foc/tools/validate_ioc.js --strict
```

기본 PASS는 시작 설정 일치만 뜻한다. `--strict`는 미완료 실행 요구 때문에 현재 실패한다.
**ENABLE LOW에서는 DRV SPI도 비활성**이다. PWM 입력 모두 OFF 보장 → 드라이버 wake/준비 대기 → 설정·보정·검사 → 명시적 arm 순서를 구현해야 한다.

- [정적 감사 증거](docs/IOC_AUDIT_EVIDENCE.json)
- [전체 실행 계획](../../docs/ROADMAP.md)
- [문서/변경 근거 규칙](../../docs/DOCUMENTATION_POLICY.md)
