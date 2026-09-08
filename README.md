# STM32G474 PMSM/BLDC Motor Controller

STM32G474RE와 DRV8323RS를 사용해 5010 360KV 모터 한 개를 FOC로 제어하기 위한 하드웨어·펌웨어 프로젝트입니다. 12 V 전류 제한 전원으로 먼저 검증한 뒤 24 V 시스템과 1:20 감속기 기반 매니퓰레이터 관절로 확장하는 것이 목표입니다.

현재 하드웨어 기준은 **Rev E7 + PCB-A6.1 PLACEMENT**입니다. PCB-A5의 회전 기구 datum과 검증된 전력/HSE/ADC/내부 벅 상대 배치를 유지하면서 J1 측면 SWD와 D2/D3 LED 위치를 사용자 기구 요구에 맞게 정리했습니다. 2026-08-22에 전체 라우팅 규칙과 로컬 부분배선 시험까지 진행했지만, 검증된 34트랙 부분 작업은 저장소 밖 작업본에만 보관하고 저장소 PCB는 안전한 미배선 배치 기준판으로 유지했습니다. 아직 제작 가능한 PCB 레이아웃은 아닙니다.

## 먼저 읽을 문서

- [문서 전체 색인](docs/README.md)
- [현재 상태와 다음 작업](docs/PROJECT_STATUS.md)
- [지금까지의 전체 작업 이력](docs/WORK_HISTORY.md)
- [회로·FOC 학습 가이드](docs/STUDY_GUIDE.md)
- [다음 세션 작업 인수인계](docs/HANDOFF.md)
- [2026-08-22 라우팅 인수인계](docs/ROUTING_HANDOFF_2026-08-22.md)
- [두 PC에서 안전하게 작업하는 Git 절차](docs/GIT_WORKFLOW.md)

## 현재 기준본

- KiCad 프로젝트: [`hardware/controller/stm32G474.kicad_pro`](hardware/controller/stm32G474.kicad_pro)
- 계층 루트 회로도: [`hardware/controller/stm32G474.kicad_sch`](hardware/controller/stm32G474.kicad_sch)
- CubeMX 설정: [`firmware/stm32g474_foc/stm32g474.ioc`](firmware/stm32g474_foc/stm32g474.ioc)
- 전체 핀맵: [`hardware/controller/docs/PINOUT_AUDIT.md`](hardware/controller/docs/PINOUT_AUDIT.md)
- 전체 풋프린트 선정: [`hardware/controller/docs/FOOTPRINT_SELECTION.md`](hardware/controller/docs/FOOTPRINT_SELECTION.md)
- 설계 방향 감사: [`hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md`](hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md)
- 검증 이력: [`hardware/controller/docs/VERIFICATION_REPORT.md`](hardware/controller/docs/VERIFICATION_REPORT.md)
- PCB-A3 전력 루프 배치: [`hardware/controller/docs/POWER_LOOP_PLACEMENT.md`](hardware/controller/docs/POWER_LOOP_PLACEMENT.md)
- PCB-A4 저노이즈 로컬 배치: [`hardware/controller/docs/LOW_NOISE_PLACEMENT.md`](hardware/controller/docs/LOW_NOISE_PLACEMENT.md)
- PCB-A5 회전 기구 기준: [`hardware/controller/docs/ROTATED_MECHANICAL_DATUM.md`](hardware/controller/docs/ROTATED_MECHANICAL_DATUM.md)
- PCB-A5 전체 라우팅 계획: [`hardware/controller/docs/ROUTING_PLAN.md`](hardware/controller/docs/ROUTING_PLAN.md)

## Rev E7 요약

- STM32G474RET3 + DRV8323RSRGZR + CSD18540Q5B 6개
- 3개 저측 2 mOhm 션트와 3상 전류 센싱
- PCB 장착 AS5047P: SPI 절대각 + A/B/I 보조 출력
- 3.3 V CAN FD 송수신기 TCAN3413, JST GH 단일 CAN 포트
- DC 입력: AMASS XT60PW-M, `1=GND`, `2=VMOT_RAW`
- 모터 출력: AMASS MR60PW-M, `1/2/3=U/V/W`
- DC 링크: 120 uF/50 V 하이브리드 4개, 총 480 uF nominal
- Littelfuse 0463 30 A 입력 퓨즈와 SMCJ28A TVS
- 계층 회로 부품 95개, 풋프린트 미지정 0개
- KiCad 10.0.5 ERC 오류 0개/경고 0개
- 자동 핵심 네트 32개와 풋프린트 파일 95개 검증 통과

## 저장소 구조

```text
hardware/controller/       KiCad 회로도, 로컬 심볼/풋프린트, 검증 도구
firmware/stm32g474_foc/    STM32CubeMX IOC와 이후 생성할 펌웨어
docs/                      상태, 작업 이력, 학습 자료, 인수인계와 Git 절차
reference/datasheets/      핵심 부품 데이터시트
reference/calculations/    설계 계산 자료
```

## 중요한 한계

- PCB-A6.1은 PCB-A5 회전 외곽·장착홀과 전력/저노이즈 배치를 이어받고 J1·LED를 정리한 미배선 기준판입니다. 배선, zone, thermal via, DRC와 3D 간섭 검증이 남아 있습니다.
- 라우팅용 네트클래스와 명시적 넷 할당은 프로젝트 파일에 반영되어 있으며, `hardware/controller/tools/validate_routing_readiness.py`로 값과 미배선 상태를 점검할 수 있습니다.
- Freerouting 시험 파일과 Java 런타임은 로컬 임시 작업물이며 저장소/제작 데이터가 아닙니다.
- MR60·XT60·JST, 10.2 mm급 벌크 커패시터와 커버의 실물 간섭을 확인해야 합니다.
- AS5047P와 직경 방향 자화 자석의 중심·공극·자계 세기를 확정해야 합니다.
- 20 A 연속/40 A 단시간 목표는 MOSFET·션트·퓨즈·커넥터·동박·via 열 검증 전까지 제작 정격이 아닙니다.
- 6축 24 V 전원의 역극성, 돌입/프리차지와 회생 에너지 대책은 시스템 수준에서 결정해야 합니다.
- IOC는 핀맵과 주변장치 시작 설정입니다. 완성된 FOC 펌웨어는 아직 없습니다.

## 첫 전원 인가 원칙

처음에는 모터를 분리하고 12 V 벤치 전원의 전류 제한을 2~3 A로 설정합니다. 3.3 V, SWD, DRV8323RS SPI, nFAULT와 게이트 파형을 확인하기 전에는 PWM이나 24 V를 사용하지 않습니다. 단계별 절차는 [학습 가이드](docs/STUDY_GUIDE.md)와 [인수인계 문서](docs/HANDOFF.md)를 참고하세요.

## 권장 도구

- KiCad 10.0.x
- STM32CubeMX 6.18.1
- STM32Cube FW_G4 V1.6.3
- Git for Windows

다른 주요 버전으로 열기 전 커밋을 남기고, 자동 마이그레이션은 기능 변경과 분리된 커밋으로 관리합니다.
