# 관절 제어 하드웨어 — E9

상위: [프로젝트 헌장](../../docs/PROJECT_CHARTER.md), [시스템 구성](../../docs/SYSTEM_ARCHITECTURE.md).
현재 상태 원본: [PROJECT_STATUS](../../docs/PROJECT_STATUS.md).

## 읽는 순서

1. [하드웨어 요구·수락 조건](docs/REQUIREMENTS.md)
2. [E9 전기 보완](docs/ELECTRICAL_FIXES_E9.md) / [E8 회로 감사](docs/SCHEMATIC_REVIEW_2026-09-10.md)
3. [핀맵](docs/PINOUT_AUDIT.md) / [부품·풋프린트](docs/FOOTPRINT_SELECTION.md)
4. [IOC 감사](../../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)
5. 실제 회로/PCB와 [검증 도구](tools/README.md)

## 설계 파일

| 파일 | 역할 |
|---|---|
| [stm32G474.kicad_sch](stm32G474.kicad_sch) | MCU·DRV8323R·벅·크리스털·리셋/BOOT·SWD·LED, 계층 루트 |
| [power_stage.kicad_sch](power_stage.kicad_sch) | 전력 MOSFET·션트·벌크·상별 로컬 bypass |
| [interfaces.kicad_sch](interfaces.kicad_sch) | AS5047P와 단일 CAN |
| [power_input.kicad_sch](power_input.kicad_sch) | DC 입력·퓨즈·TVS·버스 측정 |
| [usb_service.kicad_sch](usb_service.kicad_sch) | 외부 전원 USB-C·ESD·VBUS 차단/감지·NTC |
| [stm32G474.kicad_pcb](stm32G474.kicad_pcb) | A8-E9-SYNC,118 footprint. E9 동기화/신규19개 외부 parking/미배선 |
| [stm32G474.kicad_pro](stm32G474.kicad_pro) | 프로젝트 규칙. E9 USB 규칙 등 후속 검토 필요 |

STM32G4/DRV8323R은 유지한다. 현재 MPN은 G474RET3/DRV8323RSRGZR이다.
USB-C는 회로와 PCB에 있고 아직 위치를 정하지 않았다. **예정 전원은 LRS-350-24 한 대24.0V, 구매는 나중**으로 채택했다. 초기12V 제한 시험과24V 실물 운전 검증은 별개다. [24V 전원 계약·분압/회생 계산·미해결 보호](docs/POWER_DESIGN_24V.md).
보드 가격 목표가6개20만 원으로 갱신되었으므로 발주 전 [원가 검토](../../docs/BUDGET.md)를 수행한다.

## 배치·시험 경계

기존 DXF/축/홀과 사용자 양면 배치 제약을 보존한다. 요구에 따라 전력 루프/Kelvin/벅/HSE/ADC/USB 리턴을 검토한다.
제조 발주는 최신 ERC·회로–PCB 동기화·DRC·제조 전 검토가 끝난 뒤 별도 승인하며, 실기 파형/열 검증은 시제품 단계다. 검증된 격리 실행 경로로 KiCad CLI를 사용할 수 있다. [CLI 실행 조건](../power_guard/tools/KICAD_CLI_RECOVERY.md)을 지키고 과거 memory crash의 근본 해결까지 주장하지 않는다.

절단면은 외부 배선용이며 CAN/DC를 우선한다. USB-C는 공간 부족 시 원형 외곽도 허용한다. [PCB 배치 제약 원장](docs/PCB_CONSTRAINTS.md)에 엔코더/면/높이/근접 부품군과 검증 상태를 기록한다.

[P6 실제 변경/검사](docs/PRE_PCB_REVIEW_P6.md): E9 native ERC0 및 schematic parity0, J2 Cu패드 겹침 수정. **DRC231·미연결296·U2 반대면 방열부와 MCU 충돌이 남아** 배치 완료나 제조 준비로 보지 않는다.

과거 리비전의 상세 변경 내역은 [HISTORY_E7_A6](docs/HISTORY_E7_A6.md)에 보존했다. 현재 요구와 충돌하는 과거 문장을 작업 지시로 사용하지 않는다.
