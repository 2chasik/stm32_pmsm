# STM32G474 PMSM/BLDC Motor Controller

STM32G474RE와 DRV8323RS를 사용해 5010 360KV 모터 한 개를 FOC로 제어하기 위한 하드웨어·펌웨어 프로젝트입니다. 12 V 전류 제한 전원으로 먼저 검증한 뒤 24 V 시스템과 1:20 감속기 기반 매니퓰레이터로 확장하는 것이 목표입니다.

## 현재 기준본

- 회로도: [`hardware/controller/stm32G474.kicad_pro`](hardware/controller/stm32G474.kicad_pro)
- CubeMX 설정: [`firmware/stm32g474_foc/stm32g474.ioc`](firmware/stm32g474_foc/stm32g474.ioc)
- 핀맵 검토: [`hardware/controller/docs/PINOUT_AUDIT.md`](hardware/controller/docs/PINOUT_AUDIT.md)
- 회로 검증 결과: [`hardware/controller/docs/VERIFICATION_REPORT.md`](hardware/controller/docs/VERIFICATION_REPORT.md)
- 전체 진행 상태와 다음 작업: [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md)
- 두 PC에서 작업하는 방법: [`docs/GIT_WORKFLOW.md`](docs/GIT_WORKFLOW.md)

최신 회로도 리비전은 **Rev E5**입니다. AS5047P가 PCB에 직접 장착되며 DRV8323RS와 SPI1 버스를 공유하고, 각각 별도의 CS를 사용합니다.

## 저장소 구조

```text
hardware/controller/       KiCad 회로도, 계층 시트, 사용자 심볼, 검증 도구
firmware/stm32g474_foc/    STM32CubeMX IOC와 이후 생성할 펌웨어
docs/                      프로젝트 상태 및 작업 절차
reference/datasheets/      주요 부품 데이터시트
reference/calculations/    설계 계산 자료
```

## 중요 상태

- 회로도 계층 연결과 핵심 네트는 검증됐고 KiCad ERC 오류는 0개입니다.
- 남아 있는 ERC 경고와 제작 전 미확정 항목은 검증 문서에 기록돼 있습니다.
- 현재 저장소에는 제작 가능한 최종 PCB 레이아웃이 없습니다. 이전 PCB 파일은 내용이 없는 빈 보드였기 때문에 기준본에서 제외했습니다.
- IOC는 회로도 핀맵과 주변장치의 시작 설정입니다. 실제 FOC 구동 전 ADC 동기화, 전류 샘플링 시점, 보호 로직과 제어 파라미터를 펌웨어에서 검증해야 합니다.
- MOSFET·션트·전원/모터 커넥터·벌크 커패시터·퓨즈·크리스털의 정확한 부품과 풋프린트가 확정되기 전에는 PCB를 제작하면 안 됩니다.

## 첫 전원 인가 원칙

처음에는 모터를 분리하고 12 V 벤치 전원의 전류 제한을 2~3 A로 설정합니다. 3.3 V 전원, SWD, DRV8323RS SPI, nFAULT와 게이트 파형을 순서대로 검증한 뒤 낮은 전류 제한부터 모터 시험을 진행합니다. 자세한 순서는 프로젝트 상태 문서를 참고하세요.

## 권장 도구 버전

- KiCad 10.0.x
- STM32CubeMX 6.18.1
- STM32Cube FW_G4 V1.6.3
- Git for Windows

다른 버전으로 열기 전 커밋을 남기고, 자동 마이그레이션이 발생하면 변환 결과를 별도 커밋으로 관리합니다.
