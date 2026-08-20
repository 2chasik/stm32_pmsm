# 설계 방향 전체 감사

- 기준일: 2026-08-21
- 하드웨어 기준: Rev E7

## 결론

현재 설계는 처음 의도한 5010 360KV 모터용 소형 관절 일체형 FOC 제어기 방향과 일치한다. STM32G474RE, DRV8323RS, 외장 60 V MOSFET 6개, 3-션트 전류 센싱, 온보드 AS5047P, CAN FD, 12 V 전류 제한 초기 시험 후 24 V/25.2 V로 확장하는 구조는 유지됐다.

원작 `sirojudinMunir/stm32-FOC`의 STM32F405 + DRV8302 회로와 모터선 직접 납땜 방식을 그대로 복제하지는 않았다. 현재 사용 조건에 맞춰 MCU/드라이버/센서/통신을 바꾸고, 모터 출력은 탈착식 MR60, CAN은 JST GH 입·출력 두 포트, SWD는 JST SH로 정리했다. 이 변경은 정비성과 다축 배선성을 높이므로 현재 프로젝트에 더 적합하다.

회로도 부품 96개의 풋프린트 미지정 항목은 0개이며, ERC와 핵심 네트 검증도 통과한다. 따라서 이제 PCB 외형·축 datum·커넥터 개구부를 잡고 부품 배치를 시작해도 된다. 다만 이는 곧바로 PCB 제작을 승인한다는 뜻은 아니다. 아래 기구·열·시스템 보호 항목을 PCB 단계에서 닫아야 한다.

## 설계 목표 대조

| 영역 | 현재 설계 | 판정 / 다음 확인 |
|---|---|---|
| MCU/FOC | STM32G474RET3, TIM1 3상 상보 PWM, ADC 전류/버스 입력, SPI1, FDCAN2, SWD | 방향 일치. ADC 동기 샘플링·DMA·ISR은 펌웨어/오실로스코프 검증 필요 |
| 게이트 드라이버 | DRV8323RSRGZR, 6~60 V, SPI, 3 CSA, 내장 벅 | 방향 일치. QFN EP/PGND, 게이트 루프, 스위칭 오버슈트가 PCB 핵심 |
| 전력단 | CSD18540Q5B 6개, 60 V, 3개 저측 션트 | 25.2 V 버스에 합리적. 20 A 연속/40 A 단시간 열·피크 시간 실측 필요 |
| 전류 센싱 | CRE2512 2 mOhm 3 W, Kelvin 배선 계획, CSA 10 V/V | 방향 일치. 40 A는 션트 3.2 W이므로 단시간 조건으로만 검증 |
| 3.3 V 벅 | L1 22 uH IHLP2525, D1 2 A/60 V SMA, FB 저항 33.2 k/10 k | DRV8323R/LMR16006 권장 범위와 일치. 인덕터 온도·포화와 50 V MLCC 유효용량 확인 |
| DC 입력 | XT60PW-M, 30 A Littelfuse 0463, SMCJ28A, VBUS ADC | 기본 방향 일치. 퓨즈 온도·차단용량과 상위 전원 보호 협조 필요 |
| 모터 출력 | MR60PW-M, `1/2/3=U/V/W` | 탈착식 요구와 일치. 실물 삽입 공간·35 A 접점 온도 확인 |
| DC 링크 | 4 x 120 uF/50 V 하이브리드 + 100 nF + 4.7 uF | 총 480 uF로 목표와 일치. 10.2 mm 높이와 실제 리플 전류 확인 |
| 엔코더 | AS5047P 온보드, SPI 절대각 + A/B/I | 방향 일치. 센서 중심, 직경 방향 자화 자석, 공극·편심이 PCB/기구 최우선 datum |
| CAN | TCAN3413 + ESD2CANFD24 + JST GH CAN_IN/CAN_OUT | 다축 데이지체인에 적합. 120 ohm은 버스 양 끝에서만 실장 |
| HSE/SWD/UI | 8 MHz ECS 3225, JST SH SWD, TL3301 버튼 | 생산 풋프린트 확정. C11/C12는 실제 발진 여유 측정 후 조정 |
| 기구 | 원작과 사용자 모델 모두 약 67 mm급 외형 | 방향 일치. PCB Edge.Cuts와 축/홀 datum을 사용자 최종 3D 모델에서 추출해야 함 |

## 이번 Rev E7에서 확정한 사항

1. J2를 `MR60PW-M.G.B`로 확정하고 제조사 PCB 도면의 3.0 mm 전력 홀, 5.50 mm pitch, 두 고정 슬롯을 프로젝트 로컬 풋프린트로 작성했다.
2. J3/J4를 JST GH 3핀 CAN IN/OUT으로 확정해 데이지체인 배선을 지원했다. 두 커넥터 모두 `1=CANH`, `2=CANL`, `3=GND`이다.
3. J1을 JST SH 5핀 수평형 SWD로 확정했다.
4. C_BUS1/4/5/6에 Panasonic `EEHZV1H121P` 120 uF/50 V를 지정해 총 480 uF 벌크 뱅크를 구성했다. 각 부품은 `pin 1=VMOT`, `pin 2=GND`이다.
5. F1을 Littelfuse `0463030.ER` 30 A SMD 퓨즈로 확정하고 제조사 랜드 패턴의 로컬 풋프린트를 작성했다.
6. Y1을 ECS `ECS-080-8-33AQ-JEN-TR3` 8 MHz/8 pF로 확정하고 2패드 3225 랜드 패턴을 작성했다.
7. L1, D1, FB1, SW1/SW2, 일반 수동소자와 U1/U2/U3/U4의 값·풋프린트·주요 BOM 메타데이터를 채웠다.
8. 모든 회로도 부품의 풋프린트 파일 존재 여부를 검사하는 `tools/verify_footprints.js`를 추가했다.

상세 부품표와 패드 치수는 [`FOOTPRINT_SELECTION.md`](FOOTPRINT_SELECTION.md)에 기록했다.

## PCB 배치 시작 조건

아래 항목은 충족했다.

- 계층 BOM 96개 부품의 풋프린트 미지정 0개.
- 방향성/극성 핵심 부품의 핀-패드 매핑 문서화.
- KiCad 10.0.5 ERC 오류 0개, 경고 0개.
- 핵심 네트 32개 자동 검증 통과.
- 프로젝트 로컬 풋프린트 5개와 사용한 모든 표준 풋프린트 파일 존재 확인.
- 네 계층 시트 렌더링과 육안 확인.

따라서 빈 PCB 파일을 채우기 시작할 수 있다. 첫 단계는 라우팅이 아니라 PCB 외형, 장착홀, AS5047P 중심, 커넥터 개구부, 부품 높이 구역을 만드는 것이다.

## PCB 제작 승인 전 차단 항목

1. 사용자 최종 3D 모델에서 PCB 외형·장착홀·축 중심 datum 추출.
2. MR60/XT60/JST 실물 또는 신뢰 가능한 STEP로 커버 개구부와 케이블 굽힘 공간 확인.
3. 10.2 mm급 벌크 커패시터 4개와 커버 내부 높이/조립 공차 확인.
4. AS5047P 자석 직경, 공극, 중심 편차, 자계 세기 확인.
5. 20 A 연속에서 MOSFET, 션트, 퓨즈, 커넥터, 동박, via의 전류밀도와 정상상태 온도 계산.
6. 40 A 피크 허용 시간과 OCP/펌웨어 전류 제한의 일치 검증.
7. 6축 공용 전원에서 역극성, 돌입/프리차지, 지속 회생 에너지 처리 방침 확정.
8. PCB 배치 후 DRC, 3D 간섭, 게이트/스위치/입력 루프, Kelvin 센스, 아날로그 접지, CAN return path 검토.

## Rev E7 검증 결과

- KiCad 10.0.5 ERC: 오류 0개, 경고 0개.
- 계층 넷리스트: 핵심 네트 32개 통과.
- 계층 BOM: 96개 부품, 풋프린트 미지정 0개.
- 모든 풋프린트 링크: 프로젝트 로컬 및 설치된 KiCad 라이브러리에서 96개 모두 확인.
- 사용자 정의 풋프린트: KiCad `fp upgrade` 파서 검증과 SVG 출력 성공.
- 판정: 설계 방향 일치, PCB 외형·기구 datum·초기 배치 단계 진입 가능. 제작 발주는 아직 불가.

## 주요 공식 자료

- STM32G474RE: https://www.st.com/en/microcontrollers-microprocessors/stm32g474re.html
- DRV8323R: https://www.ti.com/product/DRV8323R/part-details/DRV8323RSRGZR
- TCAN3413: https://www.ti.com/product/TCAN3413/part-details/TCAN3413DR
- AS5047P: https://look.ams-osram.com/m/d05ee39221f9857/original/AS5047P-DS000324.pdf
- MR60: https://www.china-amass.com/public/upload/20240530/b96cfb0ffabb422135a2a15093576222.pdf
- ECS ECX-33AQ: https://ecsxtal.com/store/pdf/ECX-33AQ.pdf
- Littelfuse 0463: https://www.littelfuse.com/assetdocs/littelfuse_fuse_463_datasheet?assetguid=88712508-4e84-47b4-8b7a-48de59683a3a
