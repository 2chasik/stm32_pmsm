> 보존 이력 — 2026-09-10 top-down 정리 이전 문서. 아래의 현재/다음/완료 표현은 과거 기준이며 실행 지시가 아니다. 원본 내용은 보존하고 상대 링크만 새 위치에 맞췄다.

# 프로젝트 현재 상태

기준일: 2026-09-10

하드웨어 기준 리비전: **E8 REQUIREMENTS REVIEW**. 회로는 5시트/110개 부품, PCB는 E7 계열 A6.1의 99개 풋프린트(회로 95+홀 4) 그대로로 **서로 불일치**.

현재 우선 문서:

- [요구사항과 구성](../../hardware/controller/docs/REQUIREMENTS.md)
- [회로 검토 / 수정 / 미충족 사항](../../hardware/controller/docs/SCHEMATIC_REVIEW_2026-09-10.md)

E8에서 D2/D3 역극성, DRV_EN의 ROM 핀 충돌, CAN 기본 대기 상태를 수정하고 USB-C/기판 NTC를 추가했다. 355개 정적 검사 통과. 최신 KiCad ERC와 native 화면 검토, PCB 동기화/DRC, 외부 회생·전원 보호, 실제 전류/열 정격은 **미완료**이다. 과거 CLI crash를 피하기 위해 이번에는 KiCad CLI를 실행하지 않았다. 현재 파일을 발주하지 않는다.

PCB 배치 기준: PCB-A6.1 PLACEMENT (PCB-A5 회전 datum과 전기 배치를 유지하고 J1·D2·D3를 정리한 미배선 기준판)

## 목표

- STM32G474RE + DRV8323RS 기반 3상 PMSM/BLDC FOC 제어기
- 대상 모터: 5010 360KV
- 감속기: 1:20, 사용자 설계 3D 프린팅 구조
- 초기 시험 전원: 사용자 보유 Lumenlux 12V SMPS(정격 9A/최대 12A 설명), 별도 초기 전류 제한/보호 필요
- 최종 확장 전원: 24V 잠정, 25.2V는 과거 설계 가정이지 확정 운전 조건 아님
- 위치 센서: PCB 장착 AS5047P, 모터축 중심과 센서 중심 정렬

## E7/PCB-A6.1 작업 이력 (아래 검증 수치는 과거 리비전)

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
- 전체 계층 회로도, IOC, BOM, 공식 데이터시트를 처음 설계 방향과 다시 대조하고 [`DESIGN_DIRECTION_AUDIT.md`](../../hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md)에 결과 기록
- Rev E6 최종 검증에서 KiCad 10.0.5 ERC 오류 0개/경고 0개, J5와 TVS 극성을 포함한 핵심 네트 30개 통과, 계층 BOM 92개 중 풋프린트 미지정 42개, 네 계층 시트 SVG 육안 검토 완료
- J2 모터 출력을 탈착식 AMASS `MR60PW-M.G.B`로 확정하고 제조사 PCB 도면 기반 프로젝트 로컬 풋프린트 작성; `J2.1/2/3=PHASE_U/V/W` 검증
- J1 SWD를 원형 외곽의 JST SH 측면형 5핀으로 확정하고, 사용하지 않을 J4를 제거해 J3 JST GH 단일 CAN으로 단순화
- DC 링크를 Panasonic `EEHZV1H121P` 120 uF/50 V 4개, 총 480 uF nominal로 확정하고 모든 부품에서 `pin 1=VMOT`, `pin 2=GND` 검증
- F1을 Littelfuse `0463030.ER` 30 A, Y1을 ECS `ECS-080-8-33AQ-JEN-TR3`로 확정. L1/D1의 최초 선정은 PCB-A4에서 저상형 Coilcraft `LPS4018-223MRC`와 Nexperia `SS2FH6`로 교체
- 나머지 일반 수동소자, 버튼, 페라이트 비드, U1~U4의 생산 풋프린트와 BOM 메타데이터 반영
- Rev E7 최종 검증에서 KiCad ERC 오류 0개/경고 0개, 핵심 네트 32개, 계층 BOM 96개 중 풋프린트 미지정 0개, 96개 풋프린트 파일 존재 확인
- PCB-A2에서 중복 CAN J4를 제거해 현재 계층 BOM/PCB 회로 부품은 95개이며 핵심 네트 수는 32개로 유지
- 사용자 Fusion 360 DXF에서 R29.5 mm 원호/straight chord 외곽, Ø3.5 mm 장착홀 4개 PCD52와 축 중심 datum을 PCB-A2에 유지
- 4층/1.6 mm 보드에 95개 풋프린트와 100개 넷을 불러오고 U4 AS5047P를 하단 축 중심에 고정
- J5/J3는 직선 절단면이며 J3는 법선 방향 300도, J2 모터 3상과 J1 SWD는 지정 원형 외곽으로 방향 수정
- STM32/CAN/RESET/BOOT/SWD/큰 커패시터는 뚜껑면, AS5047P와 저높이 드라이버·MOSFET·션트/수동소자는 모터면 외곽에 둔 PCB-A2 배치 완료
- SW1/SW2를 1.6 mm급 Omron B3U-1000P로 변경해 모터면 버튼 간섭 제거
- KiCad 10.0.5 내장 Python 검증에서 닫힌 외곽 1개, 장착홀/축 위치 일치, 같은 면 courtyard 0.25 mm 충돌 0개, 관통홀/반대면 부품 충돌 0개 확인
- PCB-A3에서 세 하프브리지를 QH-QL-shunt 독립 셀로 재구성하고 commutation pad 2.453 mm, gate resistor-to-gate 3.303~3.825 mm, QL-source-to-shunt 3.965~4.163 mm를 달성
- DRV8323 필수 C14/C16/C17/C18/C20/C21, U1 전류센스 RC/디커플링/크리스털, U3/J3 CAN 로컬 부품과 J5-F1-bulk 입력 경로를 실제 패드 거리로 검증
- PCB-A3 자동 검증에서 95개 풋프린트/100개 넷/장착홀 4개/닫힌 외곽 1개, 0.25 mm 물리 충돌 0개와 전기적 거리 오류 0개 확인
- PCB-A4에서 U1-Y1 HSE 클러스터, C1~C9 바이패스, 전류센스/버스 ADC RC, CAN 로컬 부품과 U2 nSHDN을 담당 핀 쪽으로 재배치
- 내부 벅 L1/D1을 저상형 `LPS4018-223MRC`/`SS2FH6`로 변경하고 U2-SW/L1/D1/output loop를 재구성. SW-L1 8.952 mm, SW-D1 7.627 mm, L1-D1 2.749 mm
- PCB-A4 자동 검증에서 95개 풋프린트/100개 넷/장착홀 4개/닫힌 외곽 1개, 0.25 mm 물리 충돌 0개와 전기 거리 66개 오류 0개 확인
- PCB-A5에서 `pcb_rotate.dxf`의 수직 절단면과 `(±18.384776, ±18.384776)` 장착홀을 적용하고 PCB-A4 배치를 축 중심 기준 강체 회전
- J3/J5 하우징 출구를 새 수직 절단면에 맞추고 전기 거리 66개, 0.25 mm 물리 여유, 외곽/홀 검증 오류 0개 확인
- PCB-A5의 30도 강체 회전 배치는 라우팅 차단 항목이 아니며, 검증된 상대 배치를 유지한 채 배선하는 것으로 결정
- PCB-A6.1에서 J1을 상단 우측 원형 외곽의 측면 인출 방향으로 고정하고 D3/D2를 윗면에서 좌우로 정렬
- 4층 역할, netclass 시작값, 전력/게이트/Kelvin/벅/HSE 고정 순서와 완료 조건을 `ROUTING_PLAN.md`에 통합
- Freerouting 2.3.0 topology 시험은 로컬 복사본에서만 수행. 완성 세션이 생성되지 않아 저장소 PCB에는 트랙·via·zone을 반영하지 않았고, 네트클래스만 별도의 라우팅 진입 체크포인트에서 확정
- 별도 A7 로컬 작업본에서 MOSFET 게이트 저항 이후, 세 하프브리지 commutation, low-side source-to-shunt의 34트랙을 작성하고 사용자 정의 간격/최소 폭 검사를 통과했지만 전체 라우팅이 아니므로 저장소 PCB에는 반영하지 않음
- PCB-A6.1 라우팅 진입용 `SENSITIVE`, `CAN_DIFF`, `GATE_DRIVE`, `POWER`, `HIGH_CURRENT` 네트클래스와 명시적 넷 할당을 프로젝트 파일에 반영
- 전역 최소 트랙 폭 0.20 mm와 충돌하지 않도록 Default/SENSITIVE 시작 폭을 0.20 mm로 통일하고, 공통 GND는 클래스 일괄 승격 대신 plane/pour와 국부 라우팅으로 처리하도록 고정
- KiCad 없이도 네트클래스 값·넷 할당·비제작 경고·트랙/via/zone 수를 확인하는 `tools/validate_routing_readiness.py` 추가; 현재 99개 보드 풋프린트, 트랙 0, via 0, zone 0 통과

## 현재 기준 파일

| 구분 | 경로 | 상태 |
|---|---|---|
| KiCad 프로젝트 | `hardware/controller/stm32G474.kicad_pro` | 기준본 |
| PCB | `hardware/controller/stm32G474.kicad_pcb` | PCB-A6.1 PLACEMENT, 회전 외곽/전력/로컬 배치/J1·LED 정리 완료, 미배선 |
| PCB 원본 DXF | `hardware/controller/mechanical/pcb_outline_rev_b_rotated.dxf` | Fusion 360 제공 현재 기구 기준 |
| PCB 배치 문서 | `hardware/controller/docs/PCB_LAYOUT_BASELINE.md` | 좌표/양면 배치/검증/높이 조건 |
| 저노이즈 배치 문서 | `hardware/controller/docs/LOW_NOISE_PLACEMENT.md` | HSE/바이패스/ADC/CAN/내부 벅 거리와 라우팅 조건 |
| 회전 기구 문서 | `hardware/controller/docs/ROTATED_MECHANICAL_DATUM.md` | 새 DXF, 홀, 커넥터 좌표와 강체 회전 검증 |
| 전체 라우팅 계획 | `hardware/controller/docs/ROUTING_PLAN.md` | 층 역할, netclass, 순서, 금지사항과 완료 판정 |
| 루트 회로도 | `hardware/controller/stm32G474.kicad_sch` | E8, LED 극성/ENABLE/새 핀 수정 |
| 인터페이스/엔코더 | `hardware/controller/interfaces.kicad_sch` | E8, 단일 CAN / 기본 standby |
| 전원 입력 | `hardware/controller/power_input.kicad_sch` | E8, 12V SMPS/미구현 보호 경고 |
| 파워 스테이지 | `hardware/controller/power_stage.kicad_sch` | E8, 정격 미검증 표시. 전력 소자는 유지 |
| USB/기판 온도 | `hardware/controller/usb_service.kicad_sch` | E8 신설, 15개 부품. 외부 전원 필요 |
| CubeMX 설정 | `firmware/stm32g474_foc/stm32g474.ioc` | PB6/PB7 안전 초기값, 새 핀 예약. 생성/빌드 미검증 |
| 핀맵 검토 | `hardware/controller/docs/PINOUT_AUDIT.md` | 기준 문서 |
| 검증 보고서 | `hardware/controller/docs/VERIFICATION_REPORT.md` | ERC/네트 결과 |
| 설계 방향 감사 | `hardware/controller/docs/DESIGN_DIRECTION_AUDIT.md` | PCB 진입 조건/남은 차단 항목 |
| J5 선정 문서 | `hardware/controller/docs/XT60PW_INPUT.md` | MPN/풋프린트/극성/배치 기준 |
| 전체 풋프린트 선정 | `hardware/controller/docs/FOOTPRINT_SELECTION.md` | MPN/메이트/패드/기구·배치 기준 |
| 전체 작업 이력 | `docs/WORK_HISTORY.md` | 오류·수정·판단의 시간순 기록 |
| 학습 자료 | `docs/STUDY_GUIDE.md` | 회로 구조·계산·bring-up 설명과 질문 |
| 다음 작업 인수인계 | `docs/HANDOFF.md` | 재개 명령·PCB 작업 순서·체크리스트 |
| 라우팅 시험 인수인계 | `docs/ROUTING_HANDOFF_2026-08-22.md` | 로컬 작업본, 시험 결과와 다음 재개 지점 |

## 제작 전에 반드시 확정할 항목

1. PCB-A5와 Fusion 조립체의 MR60/XT60/JST 개구부, 체결·삽입 거리, 케이블 굽힘 반경
2. 10.2 mm급 벌크 커패시터 4개와 커버 내부 높이·조립 공차
3. 윗면 B3U-1000P RESET/BOOT와 원형 외곽 측면 SWD의 접근 공간
4. AS5047P용 직경 방향 자화 자석의 직경, 공극, 중심 편차와 자계 세기
5. 모터면 저높이 U2/MOSFET/션트/수동소자와 4 mm 공극의 실물 간섭
6. 실제 모터/하중에 맞는 연속·피크 전류와 열 정격. 과거 20A/40A는 검증된 운전 정격이 아님
7. 초기 12V부터 적용할 역극성, 돌입전류/전류 제한과 회생 처리. 향후 24V 및 다축 조건은 별도
8. 배선 후 션트 Kelvin, 게이트/스위치/입력 고전류 루프, 아날로그 접지와 CAN return path 검토
9. C11/C12 10 pF 시작값과 R1 0 ohm의 실제 HSE 발진 여유 측정·조정

## 펌웨어에서 추가 검증할 항목

- 현재 IOC는 핀맵과 주변장치의 시작점이며 완성된 FOC 설정이 아닙니다.
- PWM 중앙점에 맞춘 전류 ADC 샘플링과 ADC1/ADC2 동기화 방식을 오실로스코프로 검증해야 합니다.
- ADC injected/regular 변환, DMA, ISR 우선순위는 실제 제어 루프 구조에 맞춰 확정해야 합니다.
- DRV8323RS 초기 레지스터에서 PWM 활성화 전 `CSA_GAIN=01b`(10 V/V) 설정과 오프셋 보정을 수행하고, OCP·게이트 전류·nFAULT 복구 정책을 확정해야 합니다.
- AS5047P SPI 패리티/에러 비트 확인, 영점 오프셋, 회전 방향과 전기각 정렬이 필요합니다.
- 과전류, 과전압, 저전압, 과열과 통신 상실 시 PWM을 즉시 차단하는 상태 머신이 필요합니다.
- IOC의 코드 생성 대상은 기존 설정인 `EWARM V8.50`으로 남아 있습니다. 실제 펌웨어 작업을 시작할 때 IAR 또는 STM32CubeIDE 중 사용할 툴체인을 정하고 한 번만 변경해야 합니다.

## 다음 작업 순서

1. E8 요구사항/최신 ERC/USB 방식과 외부 보호 조건 확인 → 회로–PCB 동기화/새 부품 배치 검토 → 그 뒤 입력/DC-link/하프브리지 라우팅
2. 게이트/source return, 션트 Kelvin, U2 로컬 커패시터와 벅 SW-D1-L1-output 루프 고정
3. HSE/ADC/CAN/U4/SWD와 나머지 신호를 라우팅하고 일반 신호에만 자동배선 보조 사용
4. In1 연속 GND, In2 전원 분배, outer power pour와 병렬/thermal via 추가
5. 제조사 4층 stack-up·동박 두께·최소 rule에 맞춰 폭/간격/via 재확정
6. PCB 미배선 0개, DRC 0개, 전류밀도·열과 3D/mechanical 간섭 검증
7. CubeMX 코드 생성 및 최소 bring-up 펌웨어 작성
8. 모터 미연결 상태에서 12 V/2~3 A 제한 전원으로 전원부와 게이트 파형 검증
9. 전류 제한을 약 2 A부터 시작해 엔코더 및 폐루프 전류 제어 검증
10. 열과 과도응답을 확인한 뒤 5 A, 10 A 순서로 단계 상승
11. 충분한 보호 검증 뒤 24 V 및 매니퓰레이터 관절 시험

다음 세션은 [E8 검토](../../hardware/controller/docs/SCHEMATIC_REVIEW_2026-09-10.md)부터 재개한다. 과거 ROUTING_HANDOFF의 “배선부터 시작” 지시는 E8 동기화 전 적용하지 않는다.

## 알려진 한계

- `stm32G474.kicad_pcb`는 PCB-A6.1 회전 기구/저노이즈 배치 기준판이지만 아직 배선·zone·DRC가 끝나지 않아 최종 PCB로 사용할 수 없습니다.
- 과거 E7 ERC는 오류/경고 0이었지만 E8 ERC는 미실행입니다. 최신 검증 없이 통과라고 판단하지 않습니다.
- 회로도 논리 검증이 전력 PCB의 열·EMI·절연·과도응답 안전성을 보장하지는 않습니다.
- 풋프린트 미지정은 0개이지만 MR60과 0463 로컬 풋프린트에는 검증된 제조사 STEP가 포함되지 않습니다. 2D 제조사 도면 치수는 반영했으므로 실제 샘플 또는 신뢰 가능한 STEP로 커버 간섭을 확인해야 합니다.
- PCB 초기 배치는 완료했지만, 열·전류밀도·회생 에너지·기구 공차·배선/DRC 검증 전에는 제작 발주하면 안 됩니다.

