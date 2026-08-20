# 프로젝트 현재 상태

기준일: 2026-08-21

하드웨어 기준 리비전: Rev E7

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
- 계층 회로도 핵심 네트 28개 검증과 KiCad 10.0.5 ERC 오류 0개/경고 0개 확인
- CubeMX IOC를 회로도 핀맵에 맞게 갱신
- IOC에 20 kHz 중심 정렬 PWM, 상보 출력/데드타임, SPI1 Mode 1 16-bit, TIM2 엔코더 모드, FDCAN2 및 ADC 입력의 시작 설정 반영
- CSD18540Q5B의 TI DNK VSON-CLIP-8 공식 권장 동박 패턴을 프로젝트 로컬 풋프린트로 작성하고 Q1-Q6에 지정
- DNK 물리 핀 `1-3=Source`, `4=Gate`, `5-8=Drain`을 회로도 논리 핀 `3=S`, `1=G`, `2=D`에 그룹 매핑하고 KiCad 렌더/ERC/27개 핵심 네트 재검증 완료
- R207-R209를 Bourns `CRE2512-FZ-R002E-3`(2 mOhm, 3 W, 1%, 50 ppm/degC)으로 확정하고 제조사 권장 랜드 패턴의 프로젝트 로컬 풋프린트 지정
- 20 A 연속 시 0.8 W, 40 A 피크 시 3.2 W를 확인하고 DRV8323RS `CSA_GAIN=01b`(10 V/V) 적용 필요성 문서화
- KiCad 10.0.5에서 CRE2512 풋프린트를 렌더하고, 이후 ERC 경고 199개를 회로·라이브러리·좌표 수정으로 모두 정리해 최종 오류 0개/경고 0개와 핵심 네트 28개 재검증 완료
- D301 CAN ESD 보호소자를 실제 CANH/CANL 본선에 연결하고, AS5047P MISO에 R307 100 Ohm 직렬저항을 추가해 DRV8323RS SDO와의 출력형 충돌을 제거
- J5 전원 입력을 탈착식 AMASS `XT60PW-M30.G.Y` 수평형 PCB male로 확정하고 KiCad 표준 풋프린트 지정
- 기존 generic J5의 핀 순서가 XT60 풋프린트 극성과 반대인 문제를 발견해 `J5.1=GND(-)`, `J5.2=VMOT_RAW(+)`로 수정하고 핵심 네트 검증에 포함
- 단방향 SMCJ28A의 캐소드/애노드가 반대로 연결된 문제를 발견해 `K=VMOT`, `A=GND`로 수정하고 VMOT/GND 핵심 네트 검증에 포함
- 전체 계층 회로도, IOC, BOM, 공식 데이터시트를 처음 설계 방향과 다시 대조하고 [`DESIGN_DIRECTION_AUDIT.md`](../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md)에 결과 기록
- Rev E6 최종 검증에서 KiCad 10.0.5 ERC 오류 0개/경고 0개, J5와 TVS 극성을 포함한 핵심 네트 30개 통과, 계층 BOM 92개 중 풋프린트 미지정 42개, 네 계층 시트 SVG 육안 검토 완료
- J2 모터 출력을 탈착식 AMASS `MR60PW-M.G.B`로 확정하고 제조사 PCB 도면 기반 프로젝트 로컬 풋프린트 작성; `J2.1/2/3=PHASE_U/V/W` 검증
- J1 SWD를 JST SH 5핀, J3/J4 CAN IN/OUT을 JST GH 3핀으로 확정해 다축 데이지체인 배선 지원
- DC 링크를 Panasonic `EEHZV1H121P` 120 uF/50 V 4개, 총 480 uF nominal로 확정하고 모든 부품에서 `pin 1=VMOT`, `pin 2=GND` 검증
- F1을 Littelfuse `0463030.ER` 30 A, Y1을 ECS `ECS-080-8-33AQ-JEN-TR3`, L1을 Vishay `IHLP2525CZER220M51`, D1을 `B260A-13-F`로 확정
- 나머지 일반 수동소자, 버튼, 페라이트 비드, U1~U4의 생산 풋프린트와 BOM 메타데이터 반영
- Rev E7 최종 검증에서 KiCad ERC 오류 0개/경고 0개, 핵심 네트 32개, 계층 BOM 96개 중 풋프린트 미지정 0개, 96개 풋프린트 파일 존재 확인

## 현재 기준 파일

| 구분 | 경로 | 상태 |
|---|---|---|
| KiCad 프로젝트 | `hardware/controller/stm32G474.kicad_pro` | 기준본 |
| 루트 회로도 | `hardware/controller/stm32G474.kicad_sch` | Rev E7, 생산 풋프린트 반영 |
| 인터페이스/엔코더 | `hardware/controller/interfaces.kicad_sch` | Rev E7, CAN IN/OUT 확정 |
| 전원 입력 | `hardware/controller/power_input.kicad_sch` | Rev E7, XT60PW-M/0463 확정 |
| 파워 스테이지 | `hardware/controller/power_stage.kicad_sch` | Rev E7, MR60/480 uF 벌크 확정 |
| CubeMX 설정 | `firmware/stm32g474_foc/stm32g474.ioc` | 회로도 핀맵 기준 |
| 핀맵 검토 | `hardware/controller/docs/PINOUT_AUDIT.md` | 기준 문서 |
| 검증 보고서 | `hardware/controller/docs/VERIFICATION_REPORT.md` | ERC/네트 결과 |
| 설계 방향 감사 | `hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md` | PCB 진입 조건/남은 차단 항목 |
| J5 선정 문서 | `hardware/controller/docs/XT60PW_INPUT.md` | MPN/풋프린트/극성/배치 기준 |
| 전체 풋프린트 선정 | `hardware/controller/docs/FOOTPRINT_SELECTION.md` | MPN/메이트/패드/기구·배치 기준 |
| 전체 작업 이력 | `docs/WORK_HISTORY.md` | 오류·수정·판단의 시간순 기록 |
| 학습 자료 | `docs/STUDY_GUIDE.md` | 회로 구조·계산·bring-up 설명과 질문 |
| 다음 작업 인수인계 | `docs/HANDOFF.md` | 재개 명령·PCB 작업 순서·체크리스트 |

## 제작 전에 반드시 확정할 항목

1. 사용자 최종 3D 모델의 PCB 외형, 장착홀, AS5047P 축 중심 datum
2. MR60/XT60/JST 실물 또는 신뢰 가능한 STEP와 커버 개구부, 체결·삽입 거리, 케이블 굽힘 반경
3. 10.2 mm급 벌크 커패시터 4개와 커버 내부 높이·조립 공차
4. AS5047P용 직경 방향 자화 자석의 직경, 공극, 중심 편차와 자계 세기
5. 20 A 연속에서 MOSFET·션트·퓨즈·커넥터·동박·via의 온도, 40 A 피크 허용 시간
6. 24 V 6축 시스템의 역극성, 돌입전류/프리차지와 감속 회생 에너지 처리 방식
7. PCB 배치 후 션트 Kelvin, 게이트/스위치/입력 고전류 루프, 아날로그 접지와 CAN return path 검토
8. C11/C12 10 pF 시작값과 R1 0 ohm의 실제 HSE 발진 여유 측정·조정

## 펌웨어에서 추가 검증할 항목

- 현재 IOC는 핀맵과 주변장치의 시작점이며 완성된 FOC 설정이 아닙니다.
- PWM 중앙점에 맞춘 전류 ADC 샘플링과 ADC1/ADC2 동기화 방식을 오실로스코프로 검증해야 합니다.
- ADC injected/regular 변환, DMA, ISR 우선순위는 실제 제어 루프 구조에 맞춰 확정해야 합니다.
- DRV8323RS 초기 레지스터에서 PWM 활성화 전 `CSA_GAIN=01b`(10 V/V) 설정과 오프셋 보정을 수행하고, OCP·게이트 전류·nFAULT 복구 정책을 확정해야 합니다.
- AS5047P SPI 패리티/에러 비트 확인, 영점 오프셋, 회전 방향과 전기각 정렬이 필요합니다.
- 과전류, 과전압, 저전압, 과열과 통신 상실 시 PWM을 즉시 차단하는 상태 머신이 필요합니다.
- IOC의 코드 생성 대상은 기존 설정인 `EWARM V8.50`으로 남아 있습니다. 실제 펌웨어 작업을 시작할 때 IAR 또는 STM32CubeIDE 중 사용할 툴체인을 정하고 한 번만 변경해야 합니다.

## 다음 작업 순서

1. 사용자 최종 3D 모델에서 PCB 외형, 장착홀, AS5047P 축 중심과 커넥터 개구부 datum 확정
2. PCB에 풋프린트 불러오기 후 MR60/XT60/AS5047P와 10.5 mm 벌크 캡의 3D/높이 배치 검증
3. 전력단·게이트 드라이버·션트 Kelvin·입력 루프 우선 배치
4. MCU/아날로그·엔코더·CAN 배치 후 4층 stack-up, 동박 두께, via/current-density/열 검토
5. PCB 배선, DRC와 3D/mechanical 간섭 검증
6. CubeMX 코드 생성 및 최소 bring-up 펌웨어 작성
7. 모터 미연결 상태에서 12 V/2~3 A 제한 전원으로 전원부와 게이트 파형 검증
8. 전류 제한을 약 2 A부터 시작해 엔코더 및 폐루프 전류 제어 검증
9. 열과 과도응답을 확인한 뒤 5 A, 10 A 순서로 단계 상승
10. 충분한 보호 검증 뒤 24 V 및 매니퓰레이터 관절 시험

다음 세션에서는 [`HANDOFF.md`](HANDOFF.md)의 순서대로 1번부터 진행한다. 최종 3D 모델 없이 임의로 PCB 외형이나 커넥터 위치를 확정하지 않는다.

## 알려진 한계

- 이전 저장소의 `stm32G474.kicad_pcb`는 보드 항목만 있는 80바이트짜리 빈 파일이어서 최종 PCB로 사용할 수 없습니다.
- 현재 ERC 오류와 경고는 0개이지만, 부품·풋프린트가 바뀌거나 KiCad 라이브러리 버전이 달라지면 제작 전에 ERC와 핵심 넷 검증을 다시 실행해야 합니다.
- 회로도 논리 검증이 전력 PCB의 열·EMI·절연·과도응답 안전성을 보장하지는 않습니다.
- 풋프린트 미지정은 0개이지만 MR60과 0463 로컬 풋프린트에는 검증된 제조사 STEP가 포함되지 않습니다. 2D 제조사 도면 치수는 반영했으므로 실제 샘플 또는 신뢰 가능한 STEP로 커버 간섭을 확인해야 합니다.
- PCB 초기 배치는 시작할 수 있지만, 열·전류밀도·회생 에너지·기구 공차 검증 전에는 제작 발주하면 안 됩니다.
