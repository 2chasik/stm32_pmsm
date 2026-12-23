# 설계 자료 열기

[프로젝트 소개](../README.md) · [전체 동작](VISUAL_OVERVIEW.md) · [인터페이스](INTERFACES.md) · [검사 결과](VERIFICATION.md)

## 어떤 파일을 열어야 하나요?

저장소 전체를 내려받아 압축을 풀거나 Git으로 복제합니다. KiCad에서 아래 표의 프로젝트 파일을 연 뒤 회로도 편집기 또는 PCB 편집기를 선택합니다. 프로젝트 옆의 하위 시트, 라이브러리 폴더와 표 파일을 함께 유지해야 합니다.

| 목적 | 열 파일 | 확인할 부분 |
| --- | --- | --- |
| 관절 회로 읽기 | [E16/stm32G474.kicad_pro](../hardware/controller/kicad/E16/stm32G474.kicad_pro) | 전원에서 전력단까지 [시트별 안내](../hardware/controller/README.md) |
| 보드 배치와 실제 배선 확인 | [critical07/stm32G474.kicad_pro](../hardware/controller/kicad/critical07/stm32G474.kicad_pro) | 같은 폴더의 [PCB](../hardware/controller/kicad/critical07/stm32G474.kicad_pcb)와 회로도 |
| 외부 공통 전원 회로 읽기 | [P7/power_guard.kicad_pro](../hardware/power_guard/kicad/P7/power_guard.kicad_pro) | [전원 입력·분배·제동](../hardware/power_guard/README.md) |
| MCU 초기 설정 확인 | [stm32g474.ioc](../firmware/stm32g474_foc/stm32g474.ioc) | [E9 설정과 E16 회로의 차이](../firmware/stm32g474_foc/README.md) |

**E16과 critical07은 회로도 12장이 동일합니다.** 두 프로젝트의 네트 클래스 등 설정이 달라 PCB를 검토할 때는 critical07 프로젝트를 사용합니다. 서로의 프로젝트 파일을 덮어쓰면 기존 검사 조건이 달라집니다.

## 개발 환경

- 보관된 ERC·DRC 보고서의 KiCad 버전은 **10.0.5**입니다. 표준 심볼·풋프린트 라이브러리와 프로젝트 안의 사용자 라이브러리를 함께 사용합니다.
- IOC에 기록된 버전은 **STM32CubeMX 6.18.1**, **STM32CubeG4 1.6.3**입니다. 코드 생성과 빌드는 아직 검증하지 않았습니다.
- 도구 설치 없이 [관절 회로 미리보기](../hardware/controller/preview/)와 [전원 회로 미리보기](../hardware/power_guard/preview/)를 볼 수 있습니다. 번호는 각 프로젝트의 시트 번호입니다.

## 검토 순서

1. [시스템 구성](VISUAL_OVERVIEW.md)에서 모터로 가는 전력과 MCU로 돌아오는 정보를 구분합니다.
2. [핀과 커넥터](INTERFACES.md), [기구 기준](../hardware/controller/mechanical/README.md)에서 두 보드의 접속과 장착 조건을 봅니다.
3. [검증 결과와 남은 과제](VERIFICATION.md)를 보고 어떤 판단이 회로 검사, 계산 또는 실측에 근거하는지 확인합니다.
