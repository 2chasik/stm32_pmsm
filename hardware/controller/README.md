# 관절 제어 하드웨어 — E16 회로 / S3 PCB

현재 PCB 설계 입력은 [E16](verification/e16/candidate/stm32G474.kicad_sch)이다. [회로도 단계 판정](docs/POWER_DESIGN_24V.md#e16-layout-baseline), [검사·부품 목록](verification/e16/README.md). PCB는 S3-11 보존본으로 아직 미동기화다. 아래 P7/E9는 과거 기록이다.

> **보존 PCB는 S3-DRAFT-11 부분 배선 사본.** [PCB](verification/s3/candidate11/stm32G474.kicad_pcb)와 [증거](verification/s3/S3_AUDIT_EVIDENCE.json)를 확인한다. W 출력·퓨즈/벌크/TVS·부분 입력 귀환 및 드라이버 배선을 추가했다. 전체 배선·전류/열·노이즈·제조 검증은 미완료다. P7/S2-08/S3-10A를 보존했으며 [현재 상태](../../docs/PROJECT_STATUS.md)와 [배선 원장](docs/ROUTING_PLAN.md)이 기준이다.

상위: [프로젝트 헌장](../../docs/PROJECT_CHARTER.md), [시스템 구성](../../docs/SYSTEM_ARCHITECTURE.md).
현재 상태 원본: [PROJECT_STATUS](../../docs/PROJECT_STATUS.md).

## 읽는 순서

제작까지의 진행표: [JLCPCB 제작 전 체크리스트](docs/ROUTING_PLAN.md#jlcpcb-preflight). 배선 원장이 단계별 체크와 검사 근거를 소유한다.

1. [하드웨어 요구·수락 조건](docs/REQUIREMENTS.md)
2. [E9 전기 보완](docs/ELECTRICAL_FIXES_E9.md) / [E8 회로 감사](docs/SCHEMATIC_REVIEW_2026-09-10.md)
3. [핀맵](docs/PINOUT_AUDIT.md) / [부품·풋프린트](docs/FOOTPRINT_SELECTION.md) / [J2 모터 직납](docs/MOTOR_SOLDER_PADS.md)
4. [IOC 감사](../../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)
5. 실제 회로/PCB와 [검증 도구](tools/README.md)

## 보존한 P7 설계 파일

아래 표와 그 직후의 미배치/규칙 설명은 이 폴더에 보존한 P7 원본의 상태다. 현재 배선 작업은 위 S3 후보와 배선 원장을 따른다.

| 파일 | 역할 |
|---|---|
| [stm32G474.kicad_sch](stm32G474.kicad_sch) | MCU·DRV8323R·벅·크리스털·리셋/BOOT·SWD·LED, 계층 루트 |
| [power_stage.kicad_sch](power_stage.kicad_sch) | 전력 MOSFET·션트·벌크·상별 로컬 bypass |
| [interfaces.kicad_sch](interfaces.kicad_sch) | AS5047P와 단일 CAN |
| [power_input.kicad_sch](power_input.kicad_sch) | DC 입력·퓨즈·TVS·버스 측정 |
| [usb_service.kicad_sch](usb_service.kicad_sch) | 외부 전원 USB-C·ESD·VBUS 차단/감지·NTC |
| [stm32G474.kicad_pcb](stm32G474.kicad_pcb) | A8.1-E9-J2-SOLDER,118 footprint=전기 기능114개+홀4개. 신규19개 외부 parking/미배선. 구매 부품118개가 아님 |
| [stm32G474.kicad_pro](stm32G474.kicad_pro) | 실제 파일 보존. 기존40개 netclass 할당 부재: 배선 전 E9 대상 net/규칙을 재정의하고 적용 검증 |

STM32G4/DRV8323R은 유지한다. 현재 MPN은 G474RET3/DRV8323RSRGZR이다.
USB-C는 회로와 PCB에 있고 아직 위치를 정하지 않았다. **예정 전원은 LRS-350-24 한 대24.0V, 구매는 나중**으로 채택했다. 초기12V 제한 시험과24V 실물 운전 검증은 별개다. [24V 전원 계약·분압/회생 계산·미해결 보호](docs/POWER_DESIGN_24V.md).
보드 가격 목표가6개20만 원으로 갱신되었으므로 발주 전 [원가 검토](../../docs/BUDGET.md)를 수행한다.

## 배치·시험 경계

기존 DXF/축/홀과 사용자 양면 배치 제약을 보존한다. 요구에 따라 전력 루프/Kelvin/벅/HSE/ADC/USB 리턴을 검토한다.
제조 발주는 최신 ERC·회로–PCB 동기화·DRC·제조 전 검토가 끝난 뒤 별도 승인하며, 실기 파형/열 검증은 시제품 단계다. 검증된 격리 실행 경로로 KiCad CLI를 사용할 수 있다. [CLI 실행 조건](../power_guard/tools/KICAD_CLI_RECOVERY.md)을 지키고 과거 memory crash의 근본 해결까지 주장하지 않는다.

절단면은 외부 배선용이며 CAN/DC를 우선한다. USB-C는 공간 부족 시 원형 외곽도 허용한다. [PCB 배치 제약 원장](docs/PCB_CONSTRAINTS.md)에 엔코더/면/높이/근접 부품군과 검증 상태를 기록한다.

P7은 J2를 **4×5mm/pitch5.5mm F.Cu 직납 패드3개**로 변경했다. 연결은1=U/2=V/3=W를 유지하며 BOM/실장좌표에서 제외한다. 다른117개 footprint와 기구 기준은 보존한다. [J2 조립·전류 경계](docs/MOTOR_SOLDER_PADS.md)를 따라 전선 고정과 상전류의 양면 연결을 검토해야 한다. **U2 반대면 방열부와 MCU 충돌, 신규19개 배치, 배선은 미완료**다. 최신 native 위반/회귀 수치는 P7 증거, [P6 결과](docs/PRE_PCB_REVIEW_P6.md)의 수치는 당시 이력이다.

과거 리비전의 상세 변경 내역은 [HISTORY_E7_A6](docs/HISTORY_E7_A6.md)에 보존했다. 현재 요구와 충돌하는 과거 문장을 작업 지시로 사용하지 않는다.
