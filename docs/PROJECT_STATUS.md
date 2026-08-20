# 프로젝트 현재 상태

기준일: 2026-08-20

하드웨어 기준 리비전: Rev E5

## 목표

- STM32G474RE + DRV8323RS 기반 3상 PMSM/BLDC FOC 제어기
- 대상 모터: 5010 360KV
- 감속기: 1:20, 사용자 설계 3D 프린팅 구조
- 초기 시험 전원: 12 V 전류 제한 벤치 전원
- 최종 확장 전원: 24 V 계통(정상 최대 입력 25.2 V 가정)
- 위치 센서: PCB 장착 AS5047P, 모터축 중심과 센서 중심 정렬

## 완료된 항목

- MCU, 게이트 드라이버, 전력 입력, 3상 파워 스테이지, CAN과 인터페이스 계층 회로도 정리
- AS5047P TSSOP-14의 PCB 직접 장착 회로 추가
- DRV8323RS와 AS5047P가 SPI1 SCK/MISO/MOSI를 공유하고 별도 CS를 사용하도록 구성
- AS5047P `ENC_CS=PA2`, `A=PA0/TIM2_CH1`, `B=PA1/TIM2_CH2`, `I/Z=PA15/EXTI` 구성
- `STATUS_LED=PC6`, `VBUS_SENSE=PC3/ADC1_IN9`, SWD와 전원 핀 오류 수정
- 계층 회로도 핵심 네트 검증과 KiCad ERC 오류 0개 확인
- CubeMX IOC를 회로도 핀맵에 맞게 갱신
- IOC에 20 kHz 중심 정렬 PWM, 상보 출력/데드타임, SPI1 Mode 1 16-bit, TIM2 엔코더 모드, FDCAN2 및 ADC 입력의 시작 설정 반영

## 현재 기준 파일

| 구분 | 경로 | 상태 |
|---|---|---|
| KiCad 프로젝트 | `hardware/controller/stm32G474.kicad_pro` | 기준본 |
| 루트 회로도 | `hardware/controller/stm32G474.kicad_sch` | Rev E5 |
| 인터페이스/엔코더 | `hardware/controller/interfaces.kicad_sch` | Rev E5 |
| 전원 입력 | `hardware/controller/power_input.kicad_sch` | Rev E4 이후 기준 |
| 파워 스테이지 | `hardware/controller/power_stage.kicad_sch` | Rev E4 이후 기준 |
| CubeMX 설정 | `firmware/stm32g474_foc/stm32g474.ioc` | 회로도 핀맵 기준 |
| 핀맵 검토 | `hardware/controller/docs/PINOUT_AUDIT.md` | 기준 문서 |
| 검증 보고서 | `hardware/controller/docs/VERIFICATION_REPORT.md` | ERC/네트 결과 |

## 제작 전에 반드시 확정할 항목

1. CSD18540Q5B의 TI DNK 5x6 SON 실제 풋프린트와 다중 G/D/S 패드 매핑
2. 2 mOhm 션트의 정확한 부품 번호, 풋프린트, 정격과 온도 상승
3. 전원 및 모터 커넥터의 부품 번호, 허용 전류, 케이블 굵기와 체결 방식
4. 470 uF/50 V 벌크 커패시터의 리플 전류, ESR, 높이와 풋프린트
5. 퓨즈와 홀더의 실제 부품 및 정격
6. HSE 크리스털, C11/C12 부하 용량과 R1 값
7. 24 V 시스템의 역극성, 돌입전류/프리차지와 회생 에너지 처리 방식
8. AS5047P 중심 기준, 직경 방향 자화 자석, 공극과 자계 세기

## 펌웨어에서 추가 검증할 항목

- 현재 IOC는 핀맵과 주변장치의 시작점이며 완성된 FOC 설정이 아닙니다.
- PWM 중앙점에 맞춘 전류 ADC 샘플링과 ADC1/ADC2 동기화 방식을 오실로스코프로 검증해야 합니다.
- ADC injected/regular 변환, DMA, ISR 우선순위는 실제 제어 루프 구조에 맞춰 확정해야 합니다.
- DRV8323RS 초기 레지스터, CSA 이득, OCP, 게이트 전류와 nFAULT 복구 정책이 필요합니다.
- AS5047P SPI 패리티/에러 비트 확인, 영점 오프셋, 회전 방향과 전기각 정렬이 필요합니다.
- 과전류, 과전압, 저전압, 과열과 통신 상실 시 PWM을 즉시 차단하는 상태 머신이 필요합니다.
- IOC의 코드 생성 대상은 기존 설정인 `EWARM V8.50`으로 남아 있습니다. 실제 펌웨어 작업을 시작할 때 IAR 또는 STM32CubeIDE 중 사용할 툴체인을 정하고 한 번만 변경해야 합니다.

## 다음 작업 순서

1. 미확정 실제 부품과 풋프린트 선정
2. 회로도에 제조사 부품 번호와 풋프린트 반영 후 ERC/네트 재검증
3. PCB 외형과 AS5047P 축 중심/자석 기구 기준 확정
4. PCB 배치·배선, 전력/아날로그 접지·켈빈 센싱·게이트 루프·열 설계 검토
5. PCB DRC와 3D/mechanical 간섭 검증
6. CubeMX 코드 생성 및 최소 bring-up 펌웨어 작성
7. 모터 미연결 상태에서 12 V/2~3 A 제한 전원으로 전원부와 게이트 파형 검증
8. 전류 제한을 약 2 A부터 시작해 엔코더 및 폐루프 전류 제어 검증
9. 열과 과도응답을 확인한 뒤 5 A, 10 A 순서로 단계 상승
10. 충분한 보호 검증 뒤 24 V 및 매니퓰레이터 관절 시험

## 알려진 한계

- 이전 저장소의 `stm32G474.kicad_pcb`는 보드 항목만 있는 80바이트짜리 빈 파일이어서 최종 PCB로 사용할 수 없습니다.
- ERC 경고는 모두 제거되지 않았습니다. 라이브러리/풋프린트 환경, 생성 좌표의 off-grid와 미확정 풋프린트 관련 경고가 남아 있으므로 제작 전 다시 검토해야 합니다.
- 회로도 논리 검증이 전력 PCB의 열·EMI·절연·과도응답 안전성을 보장하지는 않습니다.
