# 관절 PCB 설계·제작 규칙 — E16 회로 입력

<a id="pcb-rule-contract"></a>
## PCB 작업에 적용할 규칙 / 2026-09-20

상위 요구: [REQUIREMENTS](REQUIREMENTS.md)의 MEC-01, PCB-01, PWR-01~05, DRV-01~03, ENC-01/02, USB-01~04, CAN-01/02, UI-01, THM-01, MFG-01/02, VER-01. **이 절이 이후 배치·배선·제조 검토의 현행 규칙 원장**이다. 아래 S3/E9 기록은 당시 파일과 검사 결과이며, 현재 회로 입력은 [관절 E16](../verification/e16/README.md)과 별도 보드인 [외부 전원 P7](../../power_guard/verification/p7/README.md)이다. E15/P6 확대안을 다시 기본안으로 삼지 않는다.

이번에는 설계 계약과 검사 방법을 정했다. 기존 S3-11의 PCB/프로젝트/규칙 파일은 수정하지 않았으며 **E16 PCB 동기화와 새 규칙의 KiCad 적용은 다음 PCB 작업**이다. `규칙 확정`과 `그 규칙을 만족하는 PCB 완성`을 구분한다. 완료 체크는 [FAB-01~12](ROUTING_PLAN.md#jlcpcb-preflight) 한 곳에서 관리한다.

**표 읽는 법:** `고정`은 사용자/기존 설계 계약, `설계`는 이번에 선택한 작업 기준, `조건부`는 수치·공정을 확정해야 하는 항목이다. 세 종류 모두 해당 단계에서 확인해야 하며 권고만 늘어놓은 목록이 아니다. 각 표의 상위 요구·근거는 표 전체에 적용된다. 검사 칸의 `CAD`는 파일/DRC, `검토`는 실제 경로·계산, `조립`은 도면/3D/공차, `실측`은 제작 후 시험이다. 현재 완료 증거가 없는 항목을 통과로 표시하지 않는다.

<a id="pcb-source-map"></a>
### 참고 게시물의 10개 항목을 우리 보드에 적용

사용자가 준 [인사이드 임베디드 게시물](https://www.youtube.com/post/UgkxyjtT1xtFGl5NZRq2PRdFsxLIIRNAUl_t)의 본문과 카드 01~10을 2026-09-19~20에 확인했다. 아래는 마지막 카드의 확인 항목을 프로젝트에 맞게 요약한 대응표이며, 제조 한계나 부품 정격의 근거는 제조사 자료를 우선한다.

| 게시물 확인 주제 | 여기서 적용할 규칙 |
|---|---|
| 공급 경로 | PCBR-P01~P03: 입력부터 각 부하까지 공급/귀환을 함께 확인 |
| 접지 귀환 | PCBR-G01~G04: 전력 귀환·Kelvin 탭·신호 기준면 구분 |
| 로컬 바이패스 | PCBR-P04/P07, A01: 핀–캡–귀환의 실제 루프 |
| 전류에 맞는 구리 | PCBR-P02/P03: 폭·두께·병목·비아·온도·전압강하 |
| 신호의 기준면 | PCBR-G01/G05, I01: plane 공백과 층 전환 검사 |
| 민감부와 잡음원 | PCBR-A02~A05: ADC/HSE/센서와 SW/게이트/PHASE 분리 |
| 전력 스위칭 루프 | PCBR-P04~P08: 상별 MLCC/하프브리지와 buck 루프 |
| 비아 사용 | PCBR-P03, F04/F06: 전기·열·공정 역할 구분 |
| 외부 유입과 절연 간격 | PCBR-I03/I05, P01, F08: ESD/TVS 귀환과 전압 조건 |
| 설계 검사·제작성 | PCBR-F01~F12, V01~V06: 실제 공정·제조 출력 대조 |

비아의 인덕턴스가 개수에 정확히 반비례한다고 계산하지 않는다. 상호결합·전류 분배·접속 위치를 포함해 평가한다. 이 저전압 비절연 보드에 게시물의 고전압 절연 예시를 그대로 이식하거나, 간격 하나로 안전 인증을 주장하지 않는다.

<a id="pcb-mechanical-rules"></a>
### 1. 외곽·커넥터·엔코더·납땜 위치

상위 MEC-01, ENC-02, UI-01, MFG-01/02. 사용자 지정과 [Rev-B DXF](../mechanical/pcb_outline_rev_b_rotated.dxf), [기구 기준](../../../docs/MECHANICAL_BASELINE.md), [J2 조립 계약](MOTOR_SOLDER_PADS.md)이 근거다.

| ID / 상태 | 적용 규칙 | 확인 방법·시점 |
|---|---|---|
| PCBR-M01 / 고정 | Rev-B 외곽: 축(100,100), R29.5, 절단면 x77.5, 최대52×59mm. H1~H4 Ø3.5 NPTH/PCD52와 아래 원본 좌표 유지. 중심 표시는 가공 구멍이 아니다. | CAD: DXF 변환·폐곡선·4홀 비교, 동기화 및 최종 출력 때 |
| PCBR-M02 / 고정 | **J5 DC 전원과 J3 CAN을 직선 절단면에 우선 배치**. CAN은 J3 하나, J4 복원 금지. 플러그 삽입 방향은 하우징 바깥을 향하게 검토한다. | 조립: 몸체뿐 아니라 맞물림 플러그·잠금·손/도구·탈착 궤적, 배치 확정 전 |
| PCBR-M03 / 고정 | **J6 USB-C는 F.Cu 뚜껑 면, 곡면 배치 허용**. 입구만 내밀고 신호/실드 납땜부는 보드에 지지. USB 양방향 삽입 및 하우징 개구 확보. | 조립: GCT 도면+플러그/케이블 외형, 곡면 끝 동박 이격까지 |
| PCBR-M04 / 고정 | **U4 AS5047P는 B.Cu 모터/자석 면의 축 중심**. 실장 원점과 실제 센싱 중심·핀1·회전방향을 구분하고 footprint를 뒤집은 핀/패드도 대조한다. | CAD+조립: 중심/면/도면 대조. 실측: 편심·공극·한 바퀴 진단 |
| PCBR-M05 / 고정 | **J2 U/V/W 직납은 B.Cu, 절단면 반대 3시 출구**. 현재 (125.4,100), −90° 기준 보존. U/V/W 패드4×5mm, pitch5.5mm는 검토용 형상. MR60 복원 금지. | 조립: 전선 외경/피복 벗김/납량/인두 접근/굴곡·고정, 전류·강도 별도 검토 |
| PCBR-M06 / 고정 | J1은 VTref/IO/CLK/NRST/GND의 SWD용 PTH5개, 상시 커넥터 없음. 현재 홀 기준 보존, 원호 접근 허용. D3는 D2 왼쪽, LED·BOOT/RESET은 뚜껑 쪽에서 보이고 조작 가능. | CAD+조립: 극성·핀표시·핀셋/케이블 접근. SWD VTref를 외부 급전 허가로 해석하지 않음 |
| PCBR-M07 / 설계 | 나사 머리·와셔·스페이서 외경과 체결 도구의 통과 영역을 **양면** keepout으로 만든다. Ø3.5 드릴만 보고 keepout을 결정하지 않는다. 구리·노출패드와 금속 하우징 접촉 경로 포함. | 조립: 체결부품 도면+공차 누적, 배치 확정 전 |
| PCBR-M08 / 조건부 | 모터측 약4.0mm는 기존 모델 값. 실제 최대 부품 높이+납땜+기판 휨+조립 공차로 재검사한다. 벌크 EEHZV1H121P 몸체10.2mm에 맞춰 뚜껑 공간·벤트 위 여유 확보. | 조립: 정확한 MPN 치수표와 단면. STEP 모델 유무만으로 합격 금지 |
| PCBR-M09 / 설계 | **E16 L1=XAL5050-223MEC의 최대높이5.1mm**는 예전 LPS4018의1.8mm와 다르다. 기존4mm 모터측 공간에 적합 판정하지 않는다. 우선 뚜껑측에서 buck 전체 루프를 재구성하고, 불가하면 하우징 여유를 입증한다. | 조립+검토: [Coilcraft 도면](https://www.coilcraft.com/getmedia/49bc46c8-4b2c-45b9-9b6c-2eaa235ea698/xal50xx.pdf), 양면 루프·열 검토 후 배치 확정 |
| PCBR-M10 / 설계 | DC선은 선정한2×1.5mm²/편도≤1.5m 조건을 따르고 단자 수용 굵기를 대조한다. 모터선은 실제 모터 리드선으로 별도 확인. 두 선종 모두 당김·진동 하중은 하우징 고정부가 받고 PCB 패드가 받지 않게 한다. | 조립: 굽힘반경·마찰·가동 범위/꼬임·납땜 후 잔여 높이 확인 |
| PCBR-M11 / 설계 | 주요 블록은 절단면 기준0/90° 정렬을 기본으로 하되 전력 루프/귀환·접근성을 우선한다. 옛 위치와 라우팅은 필요하면 이동·재설계하고, datum과 사용자가 정한 면/출구를 보존한다. | 검토: 새 부품과 벌크 체적을 먼저 예약, 배치 비교 그림 |

<a id="pcb-fab-profile"></a>
### 2. 제조 프로파일과 KiCad 입력 수치

상위 PCB-01, MFG-01/02, COST-01. **설계 출발점은 4층 FR-4/공칭1.6mm, 외층1oz·내층0.5oz급**으로 유지한다. S3에 저장된 두께는35/15.2/15.2/35µm인 검토 모델이며 공급사의 완성 동박 보증값이 아니다. 외층2oz나 내층1oz는 전류/열 검토가 요구할 때 견적·간격·임피던스와 함께 변경한다. 처음부터 무조건 두꺼운 동박·6층·microvia를 구매 조건으로 만들지 않는다.

현재 공급사 근거: [JLCPCB 공정표](https://jlcpcb.com/capabilities/pcb-capabilities), [동박별 제조 조건](https://jlcpcb.com/help/article/jlcpcb-copper-weight), [조립용 공정 레일](https://jlcpcb.com/help/article/specifications-for-adding-process-edges-and-positioning-holes), 2026-09-19 열람. 공정표에는 홀 유형별 간격이 다르며, 주문 구성의 허용값이 바뀌면 재대조한다. 아래 **프로젝트 수치**는 제조사의 최소 가능치를 그대로 채운 표가 아니다.

| ID / 항목 | 이번 작업 기준 | S3-11 실제 설정과 다음 반영 |
|---|---|---|
| PCBR-F01 / 적층·재료 | 설계: 위4층/1.6mm를 시작점. 정확한 stackup 코드·유전체 두께/Dk·완성 동박/최소 도금·두께 공차를 제조 메모에 고정. | 검토 적층만 저장돼 있음. USB 최종 폭과 전류 계산 전 실제 주문 적층 확정 |
| PCBR-F02 / 구리 간격·폭 | 설계: 일반 최소 **0.20/0.20mm** 유지. 기본 신호 시작 폭0.20mm. 같은 넷 구리 neck·패드 출구도 육안/계산 검토. | 기존 최소와 일치. 고전압/민감 노드의 별도 간격을 이 값으로 대체하지 않음 |
| PCBR-F03 / 구리–외곽 | 고정: 모든 구리층에서 **0.50mm 이상**. 커넥터 몸체 돌출과 동박 돌출을 구분. | 기존0.50mm 유지. 최종 라우팅된 외곽/탭 잔여물 공차도 대조 |
| PCBR-F04 / 일반 비아 | 설계: 기본 **패드Ø0.60/드릴Ø0.30mm**, 공칭 환형링0.15mm. 전력은0.80/0.40mm부터 계산. | 기존 최소패드0.50/드릴0.30/링0.10mm는 하한, 기본값과 구분. 드릴은 완성홀 공차·도금 두께와 별도 |
| PCBR-F05 / 홀·주변 구리 | 설계: 일반 via–via 홀 가장자리≥0.25mm 유지. **부품 PTH끼리 홀 가장자리≥0.45mm**, PTH–다른 넷 동박은≥0.35mm 목표(공정표 최소0.28mm). NPTH–구리≥0.25mm에 M07 체결 keepout 추가. | 기존 전역 홀 간격/홀–동박0.25mm만으로는 모든 PTH 합격 아님. 홀 종류별 사용자 규칙/별도 검사 필요 |
| PCBR-F06 / 방열 홀·via-in-pad | 조건부: U2 EP의 기존Ø0.20mm 홀 및 조밀한 USB 실드 홀은 부품 도면·실장 공정별로 해결. 땜납 흡수/공극/반대면 돌출 검토. Tenting과 resin fill+capping은 다른 공정. | 전역 최소를 낮추거나 DRC 제외를 추가해 지우지 않음. 제조 승인 land로 수정하거나 명시한 국부 공정 규칙과 근거 기록 |
| PCBR-F07 / 마스크·스텐실 | 설계: 녹색 마스크를 기본 견적. pad별 mask 확장과 dam 확인. EP는 제조사 권장 분할 paste, via와 겹침/총개구 면적 기록. J1/J2 직납은 자동실장용 paste 제외 조건 대조. | 전역 mask-to-copper0 설정은 브리지 합격 증거 아님. 1oz 일반색 dam0.10mm와2oz0.20mm 공정 차이를 확인하고 미달은 실장 검토 |
| PCBR-F08 / 전압 간격 | 설계: VMOT/PHASE/SW는 정상24V만이 아니라 E16/P7 과도전압 한계와 오염/응결·고도·코팅 조건으로 판단. 보호 없는 mains를 이 보드에 넣지 않는다. | 구리 clearance·표면 creepage·절연 기능을 구분. 추가 절연 요구가 생기면 해당 규격/공정으로 재설계 |
| PCBR-F09 / 실크 | 설계: 글자 높이≥1.0mm, 선폭≥0.15mm, 노출패드/마스크 개구와≥0.20mm를 작업 목표로 선택. 극성/핀1/UVW/DC+/GND/보드rev를 가리지 않음. | 기존 높이0.8/선폭0.08/간격0은 더 느슨함. 새 사본에서 적용·간섭 수정, 공간이 없으면 조립도와 필수표시를 먼저 확보 |
| PCBR-F10 / 표면·패널 | 설계: fine-pitch/직납 평탄성을 고려한 ENIG를 우선 견적, 비용 때문에 변경하면 실장성 재검토. 곡면은 CNC 외곽+탭 라우팅, 완성 외곽을 V-cut 직선으로 바꾸지 않음. | 레일/툴링홀/fiducial은 조립사와 패널에 정의. 최종 PCB datum에 임의 체결홀 추가 금지 |
| PCBR-F11 / 양면 실장 | 조건부: F/B 양면, 무거운 벌크/커넥터·모터측 센서·QFN/전력 EP의 reflow 순서, 낙하·재가열·수작업 항목을 견적으로 확인. 최소 courtyard만으로 노즐/인두 접근 보장 안 됨. | 부품 간격·몸체 높이·CPL 면/회전·납땜 작업 지침을 같은 revision으로 검토 |
| PCBR-F12 / 조달·비용 | 고정: 정확한 MPN/공급 코드/정격/높이/land/DNP/대체품을 BOM과 대조. PCBA6개20만원 목표에 PCB·부품·양면/수작업·특수홀·배송을 포함해 비교. | 가격·재고·추가 공정비는 미견적. 승인 없이 자동 대체/구매하지 않음 |

층 역할은 **F.Cu의 MCU/USB 등 빠른 신호 아래 In1.Cu의 연속 GND**를 우선한다. B.Cu의 신호도 바로 인접한 In2.Cu에서 실제 귀환 경로를 확보한다. In2 전체를 전원 또는 PHASE로 채운 뒤 B.Cu 신호가 먼 In1을 알아서 기준으로 삼는다고 가정하지 않는다. 기존 In2 V/W 동박이 이 계약과 충돌하면 재배치·재배선한다. Plane 슬롯·홀의 anti-pad·비아 장벽까지 검토한다.

<a id="pcb-electrical-rules"></a>
### 3. 전력 경로·게이트·벅

상위 PWR-01~05, DRV-01~03, PCB-01. [E16 전원 계약](POWER_DESIGN_24V.md#e16-layout-baseline), [TI DRV8323R §11](https://www.ti.com/lit/ds/symlink/drv8323r.pdf), [TI 모터 PCB 지침](https://www.ti.com/lit/an/slva959b/slva959b.pdf)이 근거다. 아래 배치 요구는 해당 회로의 실제 핀/넷을 따라 적용한다.

| ID / 상태 | 적용 규칙 | 확인 방법·시점 |
|---|---|---|
| PCBR-P01 / 고정 | J5→입력 보호/F1→벌크→3상과 돌아오는 GND 경로를 먼저 예약. TVS는 보호 지점과 낮은 인덕턴스 귀환에 접속. 회생의 역방향 경로도 따로 그린다. | 검토: 정상·기동·차단·회생 모드별 전류 루프, FAB-01/05 |
| PCBR-P02 / 조건부 | DC6A RMS/10A·100ms 및 상전류 잠정5A RMS/10A 검토점을 구분. **VMOT/PHASE 시작 폭3.0mm는 정격 보증 아님**. 구리 두께/온도·병목 길이/폭·패드·퓨즈·단자·thermal relief마다 R, I²R, 전압강하/온도 검토. | 계산: 실제 배선 형상과 duty 기준. phase 피크 지속시간 미정을 DC100ms로 대입 금지. 제작 후 온도 확인 |
| PCBR-P03 / 조건부 | 층 전환 전력 비아는 barrel 도금/길이·패드 neck·전류 분배를 계산하고 공급과 귀환에 같이 배치. 넓은 면이 좁은 비아 한 개에서 끝나지 않게 한다. | 계산+CAD: via array/neck별 손실. 실측: 온도·전압강하. 단일 via 정격을 개수로만 곱하지 않음 |
| PCBR-P04 / 고정 | U:Q1/Q2/R207+C_BUS3/2, V:Q3/Q4/R208+C_BUS7/8, W:Q5/Q6/R209+C_BUS9/10을 상별 묶음으로 둔다. 각 MLCC→상 스위치→션트→MLCC의 commutation loop를 짧고 넓게 한다. | 검토: 실제 구리/비아/귀환을 강조한 상별 그림. bulk까지의 거리만으로 대신하지 않음 |
| PCBR-P05 / 설계 | Gate 저항 R201~206은 대응 gate 근처, gate와 해당 source 귀환을 함께 설계. GH–SH, GL–source/드라이버 기준 경로에 공통 전력 임피던스가 섞이지 않게 검토. gate 위/아래 PHASE/SW 중첩과 긴 stub 방지. | 검토: 게이트 왕복 경로·층 전환·저항 순서. 실측: VGS/링잉/오동작·deadtime |
| PCBR-P06 / 설계 | PHASE/SW는 전류·열에 필요한 면적을 확보하되 불필요하게 넓혀 ADC/센서/클록·USB 위아래를 덮지 않는다. 고전류 출력의 U/V/W 길이를 외관상 맞추려고 루프를 늘리지 않음. | 검토: 도형 투영·EMI/손실 절충. 단순 keepout 통과와 노이즈 합격 구분 |
| PCBR-P07 / 고정 | U2 VM bypass/PGND, C16 CPH–CPL, C17 VCP–VM, DVDD/AGND와 VREF 경로를 핀 가까이 유지. **C17의 반대편은 GND가 아니다.** EP·PGND·AGND 연결은 데이터시트와 실제 리턴을 함께 대조. | CAD+검토: 핀 기준 연결과 작은 루프, 잘못된 공통 GND shortcut 방지 |
| PCBR-P08 / 설계 | Buck C20 입력–U2 VIN/SW/BGND–D1 및 C21 CB–SW 루프, L1–출력 C22/C802를 먼저 묶는다. R3/R4 FB는 출력 캡의 조용한 지점에서 감지하고 SW/인덕터 아래를 피함. L1 면 변경 시 부품 하나만 옮기지 않음. | 검토: on/off 전류 경로·FB 귀환. 실측: 기동/단락·리플·고온 |
| PCBR-P09 / 고정 | E16의 BUCK_3V3/USB_3V3/시스템 +3.3V/스위칭 DRV_VREF를 같은3.3V라고 합치지 않는다. U4 전원은 BUCK_3V3, MCU 시스템 전원은 mux 뒤 +3.3V다. **DRV_VREF는 switched3.3VA이며2.5V가 아니다.** R7/R9 BUCK pull-up·NTC 공급도 최신 핀/넷대로 이동. | CAD: E16 native netlist와 전 부품 pin-set 비교, USB-only/DC-only/동시 전원 경로 검토 |
| PCBR-P10 / 설계 | 전력 패드의 plane 접속은 전류에 필요한 solid/thermal spoke 수·폭을 계산하고 실장 열평형과 절충. 몰래 fuse 역할을 하는 얇은 trace나 보강 납을 정격 동박 대신 사용하지 않음. | 계산+DFM: 접속부 단면·납땜성·열, FAB-05/07 |

### 4. GND·Kelvin·기준면

상위 DRV-01/03, PCB-01. S3의 `GND_SHARED`와 `SOURCE_KELVIN_SHARED`는 같은 net 안의 서로 다른 기능을 구분하기 위한 출발점이며, class 이름만으로 물리적 Kelvin 접속이 만들어지지 않는다.

| ID / 상태 | 적용 규칙 | 확인 방법·시점 |
|---|---|---|
| PCBR-G01 / 설계 | 디지털·아날로그를 배치로 분리하고 빠른 신호 아래의 GND 귀환은 연속으로 유지. 모든 GND를 별 모양으로 가늘게 연결하거나 기능별로 무조건 잘라놓지 않는다. | 검토: 각 신호와 인접 plane의 왕복, zone 채운 뒤 재검사 |
| PCBR-G02 / 고정 | R207~209의 **각 저항 패드 감지 지점에서 SP/SN을 독립 인출**. 고전류가 흐르는 패드 바깥 동박·GND 비아 뒤에서 감지하지 않는다. 감지쌍은 가까이, 스위칭 노드와 멀리. | 검토: 실제 pad contact/전력 합류점을 확대. 물리4선 부품이 아닌2단자 shunt라는 한계 포함 |
| PCBR-G03 / 고정 | S3 V_SN의 두 Kelvin 비아를 포함해 감지 가지가 중간 plane과 먼저 붙지 않도록 처리 후 GND fill. SN을 일반 GND에 임의 합류하거나 Kelvin와 병렬로 다른 귀환을 만들지 않는다. | CAD+검토: 채우기 전/후 net 및 실제 접점·모든층 도형 대조, FAB-02/04 |
| PCBR-G04 / 고정 | 좁은 SP 감지 분기만 별도로 검토. 동일 net의 MOSFET source→shunt 전력 구리, SH/PHASE까지 좁은 sense 예외를 확대하지 않음. | 분기별 전류 역할/선분·비아 ID 추적. netclass 전역 완화 금지 |
| PCBR-G05 / 설계 | 신호 층 전환 시 양쪽 기준면과 가까운 GND stitching을 확인. 무관한 먼 비아·부유 plane을 귀환으로 세지 않음. GND 비아 추가가 Kelvin를 망치지 않는지도 확인. | CAD+검토: 층 쌍별 귀환·anti-pad, FAB-03/04 |
| PCBR-G06 / 설계 | GND zone의 섬·긴 목·단절·원치 않는 열 스포크를 제거. bulk/션트의 큰 귀환이 MCU VSSA/HSE/USB 보호 접지 경로를 공유하지 않게 배치한다. | zone refill 후 연결/전류 경로 검토. 단순 연결선0개로 완료 금지 |

### 5. MCU·ADC·클록·엔코더

상위 MCU 요구, ENC-01/02, THM-01, PCB-01. [ST AN5093 §7](https://www.st.com/resource/en/application_note/an5093-getting-started-with-stm32g4-series--hardware-development-boards-stmicroelectronics.pdf), [AS5047P 자료](https://look.ams-osram.com/m/d05ee39221f9857/original/AS5047P-DS000324.pdf), E16 회로/부품 자료를 따른다. 자기장 적합성은 데이터시트 수치와 선정 자석·실측으로 판정하며 임의의 공극 mm를 확정하지 않는다.

| ID / 상태 | 적용 규칙 | 확인 방법·시점 |
|---|---|---|
| PCBR-A01 / 고정 | MCU 각 VDD/VSS, VDDA/VSSA·VREF 및 U4 전원/내부 레귤레이터 캡의 핀–캡–귀환을 짧게. 신호·전력 장벽 때문에 디커플링이 사실상 멀어지지 않도록 먼저 배치. | 핀별 CAD/실제 귀환 검토, rail ripple 측정점 준비 |
| PCBR-A02 / 설계 | HSE U1–Y1–R1–C11/C12는 짧고 via 없는 로컬 배선을 우선. 스위칭 구리/클록 이외 신호를 아래/사이에 통과시키지 않음. 부하용량은 기생용량 포함. | ST 지침+선택 수정 소자 자료/레이아웃 대조, 온도·기동 실측 계획 |
| PCBR-A03 / 설계 | CUR_U/V/W와 VMOT/NTC ADC 필터는 MCU ADC 핀 근처, 저잡음 귀환과 함께 둔다. 저항 앞/뒤 경로·수집 시간·시정수 및 보호 클램프 주입 전류를 검토. | 회로+레이아웃+ADC timing 계산. 스위칭 구리의 반대면 투영까지 확인 |
| PCBR-A04 / 고정 | 엔코더 축 주변 기존 **12×12mm 전력 배제 검토 영역**을 유지해 PHASE/VMOT·전력패드·고전류 via를 막는다. 이것은 자기장 오차 보증 영역이 아니다. | CAD 투영검사+자석/센서 중심 확인. 모터 통전/비통전 각도·진단값 비교 |
| PCBR-A05 / 조건부 | 자석 종류/자화·공극·편심·기울기·runout·철제 나사/축·L1 자속·모터 전류장을 함께 검토. 중심 주변 GND plane까지 일괄 없애지 말고 신호 귀환과 자기장 영향을 구분. | 조립 공차표+센서 진단·전기각 보정. 센서는 모터축각이며 감속기 출력축 직접 측정이 아님 |
| PCBR-A06 / 설계 | TH501은 감시하려는 전력부 열을 받을 위치, R507/C503은 ADC 가까이에 둔다. TH501과 L1/MCU 자기발열 관계를 기록하고 기판온도를 FET 접합/권선 온도로 간주하지 않는다. | 열 경로 검토+열전대/IR와 NTC 보정 시험 |
| PCBR-A07 / 고정 | RESET/BOOT/SWD·CS/STB/ENABLE pull의 최신 전원 기준과 기본 상태 보존. 꺼진 IC의 I/O로 우회 급전하지 않게 격리소자/저항 양쪽 전원을 확인한다. | E16 pin-set·power-mode 검토, USB 복구/전원 순서 시험 |

### 6. USB·CAN·외부 연결

상위 USB-01~04, CAN-01/02, PWR-04/05. [TI USB 지침 SLLA414A §2.1/3/4](https://www.ti.com/lit/an/slla414a/slla414a.pdf), [TCAN3413 §8.5](https://www.ti.com/lit/ds/symlink/tcan3413.pdf), [E16 USB 계약](POWER_DESIGN_24V.md#e16-layout-baseline) 기준이다. USB FS에 USB3의 AC 커플링/극성 반전/과도한 back-drill 규칙을 적용하지 않는다.

| ID / 상태 | 적용 규칙 | 확인 방법·시점 |
|---|---|---|
| PCBR-I01 / 조건부 | USB DP/DM은 **90Ω 차동 목표**로 실제 stackup/Dk/층/동박/마스크에 맞춰 폭·간격 계산. 공급사±10% 관리 가능 여부를 확인; TI USB2 지침의 허용범위는±15%. 기존0.30/0.20mm는 계산 완료값 아님. | 계산서/공정조건+쌍별 CAD. DRC만으로 임피던스 합격 금지 |
| PCBR-I02 / 설계 | USB는 짧고 대칭·동일 층/기준면, 동일한 via 수를 우선. 전체 연결 경로의 길이차 **≤0.5mm를 프로젝트 작업 목표**로 둠(USB 규격 인용값 아님). 불필요한 meander/stub/testpoint 분기 금지. | ESD/switch 앞뒤 여러 net 구간을 합산. connector 양면 D핀 접속과 mux 핀 순서까지 검토 |
| PCBR-I03 / 고정 | J6→U501 ESD→U502/MCU 경로에서 보호되지 않은 선이 내부로 먼저 돌아가지 않게 한다. TVS 접지는 짧고 넓게 귀환, 실드 접지는 E16 회로대로 구현. 임의 RC/CMC 추가는 회로 개정 사항. | CAD+검토: 입구 보호 순서·클램프 리턴·신호용량, 양방향 삽입/ESD 실측 계획 |
| PCBR-I04 / 고정 | USB VBUS/입력 보호/LDO/mux·감지·서비스 latch를 E16대로 배치. USB-only LED/업데이트 가능, USB 연결 중 모터 금지·복구 후 새 재승인 계약을 배선으로 우회하지 않는다. | 모드별 net 검토+VBUS/3.3V/ENABLE 측정점. 전류·suspend/ROM DFU는 실제 보드 시험 |
| PCBR-I05 / 고정 | J3 H/L/GND→D301 보호→U3 CAN으로 연결하고 C301/C302는 로컬 공급에 둔다. 외부 보호 전류가 MCU/ADC 기준을 통과하지 않게 한다. | CAD+검토: H/L 극성·TVS 귀환·공통모드/버스 standoff와 GND 전위차 |
| PCBR-I06 / 고정 | CAN R301은 기본 DNP. 케이블 양 끝만 적절히 종단하며 관절6개마다 모두120Ω을 실장하지 않는다. CAN_GND 포함, 단일 J3를 유지하고 하네스 분기는 별도 정의. | BOM variant/하네스 토폴로지 대조. 종단 두 개만 연결된 무전원 버스는 약60Ω 확인 |
| PCBR-I07 / 조건부 | CAN H/L은 가까운 쌍으로 짧게, 큰 길이차·stub·전력선 장거리 병주 방지. 버스 속도·총길이·분기길이·케이블 임피던스·종단을 함께 정한다. 보드 길이 matching만으로 CAN 합격 아님. | 케이블/토폴로지 예산+실제 파형/오류율/모터 구동 중 통신. IOC1Mbps는 최종 시스템 사양 보증 아님 |
| PCBR-I08 / 설계 | USB·CAN·DC 외부선과 모터 3상선을 하우징에서 분리하고 교차가 필요하면 긴 평행 구간을 피한다. 굴곡·실드/접지·노출부 보호와 서비스 접근 고려. | 조립도와 케이블 경로 검토, 전도/복사 잡음 진단 계획 |

### 7. 열·진동·조립 신뢰성

상위 THM-01, MEC-01, PWR-02, MFG-01/02. 부품 데이터시트의 최대 정격/평가보드 열저항을 이 작은 밀폐 하우징의 연속 정격으로 쓰지 않는다.

| ID / 상태 | 적용 규칙 | 확인 방법·시점 |
|---|---|---|
| PCBR-H01 / 조건부 | FET conduction/switching·션트·퓨즈·buck diode/L1·LDO 손실과 동박/비아 손실을 합산. 온도에 따른 RDS/DCR·저항/용량·주변 가열 포함. | 실제 면적·공기흐름·케이스 경계로 열 검토, 부품 허용값별 계산/온도측정표 |
| PCBR-H02 / 설계 | EP/방열동박의 양면 투영과 절연을 확인. 반대면 패드가 닿으면 방열 구리를 삭제해 숨기지 말고 재배치. 금속 하우징 방열 접촉은 전기 절연/압력·공차를 정의했을 때만 사용. | 양면 CAD overlay+조립 단면, 열 측정 |
| PCBR-H03 / 설계 | 벌크/커넥터/모터선의 질량·진동·플러그 하중을 지지. 보드 체결·탭 분리·전선 당김 응력 가까이에 큰 MLCC를 두지 않고 세라믹 균열 위험 검토. | 조립·운송/가동 진동·접속 반복 시험 계획 |
| PCBR-H04 / 설계 | 납땜 세척/잔류물·먼지/습기·금속가루·접착제/코팅이 센서·벤트·커넥터·재작업을 방해하지 않게 조건 명시. 코팅을 미확인 절연/방열 해결책으로 쓰지 않음. | 제조/조립 지침과 보관·사용 환경 확인 |
| PCBR-H05 / 설계 | J2 직납과 J1 서비스, 퓨즈 교체/측정에 인두·프로브가 닿도록 확보. 전력 copper에 납땜 가능한 공정과 wire strain relief를 포함. | 실물1:1/조립도 검토 후 수작업 지침, 샘플 조립 확인 |

### 8. 시험 접근성과 제작 후 검증 계획

상위 MFG-02, VER-01과 [요구사항 수락 시험](REQUIREMENTS.md). 측정점은 회로 변경이 필요한 새 TP인지 기존 패드 접근인지 먼저 구분한다. 빠른 신호에는 긴 test stub을 만들지 않는다.

| ID / 상태 | 준비할 것 | 완료 증거·시점 |
|---|---|---|
| PCBR-T01 / 설계 | DC 입력/퓨즈 뒤 VMOT, BUCK_3V3, 시스템 +3.3V, 센서/아날로그 공급, GND 측정 접근과 가까운 프로브 귀환 | 배치 단계 TP/프로브 지도, 라벨·전압범위·정상모드 |
| PCBR-T02 / 설계 | VGS/상노드·shunt 양단/CSA 출력·ADC·nFAULT/ENABLE/rearm 관측. VGS는 해당 source 기준 차동 측정, scope GND로 PHASE 단락 금지 | 측정점·기준/대역폭·장비/접속법을 포함한 시험표 |
| PCBR-T03 / 고정 | 무전원 단락/극성→전류 제한 로직 전원→USB-only LED/DFU→DC/USB 전환/절전·역급전→driver disabled 순서 | 제조 전 계획 완성, 제작 후 실제 전류/전압/열거/복구 로그 |
| PCBR-T04 / 고정 | 회전 전 encoder 진단·전류 오프셋/극성·PWM/차단/timeout 확인, 낮은 에너지부터. 요구가 미정인 팔 하중/속도 시험은 한 관절 시제품과 분리 | FW/벤치 통과 및 별도 구동 범위 확인. PCB 배선 완료가 운동 허가는 아님 |
| PCBR-T05 / 조건부 | 입력 기동/단락·회생 clamp/지연·퓨즈/분기·USB 연결 및 CAN/encoder 잡음·발열 시험을 정상/고장 모드별로 준비 | 계산/시험 절차는 주문 전, 실제 파형·온도는 G4. 케이블 단선 회생을 검증 완료로 표시하지 않음 |

### 9. 외부 전원 P7 PCB의 추가 규칙

상위 PWR-03/04와 [P7 입력 원장](../../power_guard/INPUT_STAGE_DESIGN.md#p7-current), [제동 원장](../../power_guard/BRAKE_STARTUP_CLOSURE.md#p7-current). 관절 DXF/축/커넥터 위치 규칙은 이 별도 보드에 복제하지 않는다. 외부 보드 외곽·장착/접근은 별도 기구 정의가 필요하다.

| ID / 상태 | 적용 규칙 | 확인 방법·시점 |
|---|---|---|
| PCBR-X01 / 고정 | 공통 LM5069-1 limiter와6분기 fuse/reverse diode의 방향·분기별 출구를 보존. Rsense는4선 감지·고전류 분리를 적용하고 입력 TVS/음전압 clamp 루프를 짧게 | P7 native netlist 대조+정상/고장/역회생 루프 검토 |
| PCBR-X02 / 고정 | 공통 최대 전류/시동 조건을6개×관절전류로 확대하지 않음. 외부 Q1~3 SOT1023, R30 전용land, U2 FE16 EP·C0G bank의 최신 footprint 사용 | [P7 land 검증](../../power_guard/verification/p7/land-validation.json)과 실제 PCB·paste 대조 |
| PCBR-X03 / 고정 | 제동 스위치–저항–귀환의 루프와전선 발열·체결을 검토. Ohmite HS100 10R F와 지정 방열판의 수직 자연대류/접촉 조건 확보, 뜨거운 저항을 관절 원형 PCB에 억지로 넣지 않음 | 회생 예산/실장 지침·조립도·온도시험. 저항100W 표기를 무방열100W로 해석 금지 |
| PCBR-X04 / 설계 | 분기 라벨·퓨즈 교체 접근·입출력 극성·1.5mm²선 단자 수용 및 케이블 하중 고정. AGND 감지와 공통 대전류 귀환의 합류점 기록 | CAD/조립 검토. 분기/로컬퓨즈/케이블/GND open마다 회생 경로 확인 |

<a id="pcb-rule-application"></a>
### 10. 적용·검사·제조 전달 방법

상위 PCB-01, MFG-01/02, VER-01. 상세 실행과 승인 단계는 [ROUTING_PLAN](ROUTING_PLAN.md#jlcpcb-preflight)이 소유한다.

| ID / 상태 | 반드시 수행할 일 | 수락 근거 |
|---|---|---|
| PCBR-V01 / 고정 | S3-11을 보존하고 새 사본에 **E16 전체** 동기화. old40개 할당이나110개 넷 목록을 신규 회로에 그대로 맞다고 가정하지 않음. 값/MPN/DNP·UUID·footprint·pin/net·TP/BOM 제외를 대조 | E16 native netlist와 새 PCB pin-set/동기화 보고서. 이전 E9 parity0 전용으로 인정 |
| PCBR-V02 / 설계 | 새 `.kicad_pro`/`.kicad_dru`에 제조 수치·명시적 netclass 할당·차동쌍·keepout을 적용하고 저장 후 native 재확인. 민감/전력/공유Kelvin·NC를 누락/유사 이름 오할당 없이 분류 | 실효 규칙 dump+net coverage/새 DRC. 이 문서를 썼다는 사실로 설정 적용 완료 처리 금지 |
| PCBR-V03 / 고정 | 핵심 전력·gate/Kelvin·buck·clock·ADC·USB/CAN 귀환을 직접 설계한 뒤 일반 신호만 허용목록으로 autorouter. DSN/SES 왕복은 작은 묶음부터 | [혼합 배선 계약](ROUTING_PLAN.md#hybrid-routing): 보호 구리/넷·규칙·배치 보존, 전후 DRC·실제 접점 비교 |
| PCBR-V04 / 고정 | ERC/DRC·미연결·회로/PCB parity, 겹침·edge/mask/silk·drill·NC·zone refill·부유구리·양면 courtyard/실물 body 검사 | 제작 대상 revision의 raw 결과·해시. 위반 제외/심각도 하향으로 통과시키지 않음 |
| PCBR-V05 / 고정 | Gerber 전 구리/마스크/실크/Edge.Cuts, PTH/NPTH drill, stackup/제조 메모, 양면 paste·BOM/DNP/CPL·조립도/수작업도 일치 | 새로 내보낸 파일을 독립 viewer로 확인. 원점/단위/면/회전·핀1·극성·NPTH·J1/J2 제외/직납 지시 대조 |
| PCBR-V06 / 고정 | FAB-01~12를 같은 제작 revision으로 닫고 변경 때 해당 검사 재개. 각 항목은 **ID→부품/구리→계산/사진/DRC→판정/날짜**로 추적 | 조달·견적·DFM·프로토타입 시험 계획과 미실측 위험을 포함한 최종 묶음. 사용자 발주 승인 별도 |

### 11. 배치 시작 전과 배치하면서 닫을 항목

요구사항을 다시 처음부터 검토하는 단계로 되돌리지 않는다. 다음 순서로 실제 PCB 작업에 연결한다.

1. **지금 정한 기구/설계 규칙으로 새 사본을 시작:** E16 동기화, 고정 datum과 J3/J5/J2/U4 출구·면 유지, bulk/신규 전원부 체적 예약, L1 높이 해결을 포함한 양면 배치.
2. **영향받는 배선 전에 확정:** 제조 적층·동박/USB 폭·간격, 방열/USB 홀 공정, 실제 패드 neck/전류·열 계산. 공급사 견적 선택 전에도 기구 블록 배치는 진행할 수 있다.
3. **배치 확정 전에 확인:** 플러그/전선 굴곡·나사 머리·하우징 양면 여유, 자석/센서 공차. 없는 치수는 실제 도면/모델로 확보하며 다른 부품의 비슷한 수치로 대체하지 않는다.
4. **주문 전 완료:** 모든 제조/연결·DFM·조립·BOM/견적과 시험 계획. **수령 후 완료:** USB/발열/보호 파형·encoder/모터 실측. 실측 미실시를 이유로 계속 같은 회로 검토를 반복하지 않는다.

대안/비용: 기존 배치를 무조건 보존하거나 전부 자동배선하는 대신, 기구 기준을 보존하고 전류·귀환 단위로 재배치한다. 제조사 한계까지 일괄 미세화하는 대신 일반0.20mm/0.30mm드릴을 유지하고 필요한 특수공정만 개별 검토한다. 이번 문서 변경에 따른 BOM 수량 변화0·구매0원, ENIG/양면/특수홀 포함 실제 제조비는 미견적이다. 변경 전 문서와 CAD 해시는 [보존 기록](../verification/pcb_rules_2026-09-19/before.json)에 있다. E16/P7의 과거 검사 증거를 이번 문서에 맞춰 재작성하지 않는다.

---

## 보존한 S3/E9 배치·배선 기록

이하의 '현재'·'작업 대상'은 기록 당시를 뜻한다. E16과 미동기화된 S3 파일의 상태를 보존하며 위 현행 계약이 다음 PCB 작업을 지시한다.

## 현재 S3 배선 / 2026-09-11

**S3-DRAFT-11 부분 배선 사본:** 선분607개·비아70개·zone0, native DRC201건·미연결218건·회로 parity0이다. 단락·구리 간격·courtyard·동박 외곽·dangling 위반은0건이며 전체 배선·전류/열·노이즈·제조 검증은 미완료다.

작업 대상은 [candidate11](../verification/s3/candidate11/stm32G474.kicad_pcb)와 같은 폴더의 프로젝트·회로·라이브러리다. S2-08 대비22개 부품의 배치가 바뀌었고 이번10A→11의 변경은16개다. 정확한 ref·좌표·각도·면은 [배치 계획](../verification/s3/implementation/placement_plan11.json)이 소유한다. 외곽·4홀·U4축/면·J2의3시 B.Cu 위치·J1 서비스 홀·패드/넷 계약을 보존했다. 부품 종류·구매 수량 변화0, 제조 공정 비용은 미견적이다.

[배선 원장](ROUTING_PLAN.md), [현재 증거](../verification/s3/S3_AUDIT_EVIDENCE.json), [최종 계획](../verification/s3/implementation/routing_plan11.json)을 따른다. 110넷/17클래스를 실제 적용했고 기존 최소 폭·간격과 위반 심각도를 완화하지 않았다. W→J2는 북측 우회30선분/12비아로 연결했으며 F1·TVS 회전과 퓨즈–벌크/TVS·입력 접지 일부를 반영했다. 전체 FET/로컬캡 공급·고전류 귀환은 아직 미완료다.

이전 Q6 전력 패드2개의 엔코더 중앙 영역 침범을 발견해 W 묶음을 추가로 왼쪽0.5mm 옮겼다. [영역 검사](../verification/s3/implementation/power_boundaries11.json)는 전력 패드89개·배선341개의 HSE/엔코더 겹침0을 확인한다. 이전 HSE 검사만으로 엔코더 패드까지 검증했다고 하지 않는다. 좁은 SP Kelvin은 실제 분기/동박으로 확인한 별도 분류이며 PHASE/SH·전력 패드는 면제하지 않는다.

[쓰기 기록](../verification/s3/implementation/write_report11.json), [게이트·측정 말단 연결](../verification/s3/implementation/gate_endpoints11.json), [합류·온도 필터 투영](../verification/s3/implementation/routing_contacts11.json)을 함께 본다. 20/24개 분기가 연결됐으며 U_SH/V_GL/V_GH/W_GH와 긴 왕복 경로는 남는다. V_SN 비아2개의 접지면 분리와 GND plane은 미구현이라 zone0을 유지한다. 필터의 반대층 투영23쌍·기준면, 전체 공급/귀환·통신·제조 문제를 해결하기 전 전체 노이즈·제작 합격으로 해석하지 않는다.

[S3-10A 보존본](../archive/s3_draft10a/ARCHIVE.md), [S2-08 보존 기록](../archive/s2_draft08/ARCHIVE.md)과 아래 S2/P7 절은 당시 상태다. 아래의 “현재”와 배선 전 지시는 역사적 범위이며 이 S3 절과 배선 원장이 현재 기준이다.

## 보존한 S2/P7 검토

이 문서는 **회로도 E9를 PCB로 옮기기 위한 배치 기준**이다. 설계 목표는 [요구사항](REQUIREMENTS.md), 전체 진행 상태는 [PROJECT_STATUS](../../../docs/PROJECT_STATUS.md), 기구 출처는 [MECHANICAL_BASELINE](../../../docs/MECHANICAL_BASELINE.md)이 상위 문서다. 이 문서의 좌표는 스크린샷이 아니라 실제 A6.1 PCB와 Rev-B DXF에서 읽었다.

**동기화 완료 ≠ 배치 완료 ≠ 배선 완료 ≠ 제작 승인.** 신규 부품을 보드 밖 검토 구역에 놓는 SYNC-only 단계에서는 회로와 PCB 연결을 맞출 수 있지만, 그 상태로 배선·주문하지 않는다. 아래 A6.1 차이표는 **P6 시작 시점의 기록**이며, 이후 파일 상태는 읽기 전용 검사 결과를 우선한다.

**P7 PCB `A8.1-E9-J2-SOLDER`**: 전기 기능114개+홀4개=118 footprint이며 구매 부품114개라는 뜻이 아니다. J2를 직납 패드로 바꾸고 **다른117개 footprint를 보존**, 신규19개는 외곽 밖 임시 배치를 유지했다. E9 연결은 불변이며 **tracks/vias/zones=0, 배치 완료가 아니다.** P7 native ERC0/parity0, DRC224건·미연결296건, J2 관련 위반0건이다. 입력 hash·회귀검사는 [P7 증거](../verification/p7/P7_AUDIT_EVIDENCE.json), 실제 폴더·Git 반영은 [마감 기록](../../../docs/SESSION_CLOSE_P7.md)을 따른다. P6 당시 숫자는 이력 문서에 보존한다.

**현재 S2 권한:** 2026-09-11 사용자가 PCB 작업 재개를 지시했다. 기존 부품 이동 허용 범위에서 사본을 재배치한다. P7의117개 보존은 과거 변경 범위의 증거이며 위치 잠금 조건이 아니다. 아래 외곽/홀/축·면/높이를 유지하고 중간 CAD를 사용자에게 보여준 뒤 배선 단계로 넘어간다.

## 0. S2 중간 배치 체크포인트 / 2026-09-11

**S2-DRAFT-08:** J1을 5개 도금 납땜 홀로 바꾸고, TI 도면을 잘못 옮긴 MOSFET 랜드·스텐실 위치를 바로잡았다. J2의 3시 B.Cu 위치와 외곽·4홀·U4축은 유지했다. native DRC 206건·미연결 296건, 단락/courtyard/동박 외곽/parity 0건이며 전체 배선·제조 검증은 미완료다.

작업 대상은 [candidate08 PCB](../verification/s2/candidate08/stm32G474.kicad_pcb)와 그 폴더의 회로·로컬 라이브러리다. 원본 P7 CAD와 이전 [S2-07](../archive/s2_draft07/ARCHIVE.md)은 보존한다. 후보 프로젝트 규칙은 원본과 같은 바이트다. 회로는 J1 구현 메타데이터만 바뀌고 E9 핀/넷 그래프는 유지했다. [검증 증거](../verification/s2/S2_AUDIT_EVIDENCE.json), [변경 계약](../verification/s2/implementation/revision_contract.json), [배치 계획](../verification/s2/placement_plan.json), [native DRC](../verification/s2/native_drc.json)를 함께 본다.

| 부품군 | 반영과 경로 의도 | 남은 조건 |
|---|---|---|
| J1 SWD | 북동 원호 (111.35,75.05),156°. 2.54mm 간격, 드릴1.0mm/패드2.0mm의 PTH5개. VTref/IO/CLK/NRST/GND 유지, 커넥터 구매·실장 제외 | 양면 구리와 납땜선·나사·도구 접근 공간. VTref는 디버거의 기준전압 연결 |
| Q1–6 | S/G 중심 X를 −1.786→−2.770mm로 수정해 drain과 간격1.100mm 복원. 스텐실·courtyard도 TI 도면으로 수정 | [풋프린트 근거](CSD18540Q5B_FOOTPRINT.md). 원본 P7 패턴은 당시 오류를 보존하므로 새 제작에 사용하지 않음 |
| U2/상별 전력부 | 수정된 FET의 바깥쪽 패드와 충돌하던 저항/션트 등을 재배치. 최종 이동 ref/좌표는 transform과 plan 소유 | VM/CP/buck, high gate–source return, low gate–PGND, SP/SN Kelvin를 실제 구리로 설계 |
| J2 | B.Cu (125.4,100),−90° U/V/W 직납 그대로 | W상의 중앙 엔코더 우회와 넓은 상전류 통로, 납땜 높이·전선 굽힘·고정 |
| U1/U4/기구 | 센서축·홀·외곽과 부품 면 유지. U2 EP/25개 관통 방열 홀의 양면 구리 보존 | 연속 GND 기준면, ADC/엔코더 신호 분리, 실제 몸체/높이·열 검증 |

요구는 MEC-01/PCB-01/DRV-01/02와 사용자 SWD 납땜 홀·계속 진행 지시다. 기존 커넥터 대신 추후 선을 납땜할 수 있게 하며 기능 접점은 유지한다. MOSFET 간격은 제조 예외가 아니라 TI 도면 전사 오류이므로 위치를 고쳤다. 규칙/ignore를 완화하지 않았다. J1 구매 커넥터는1장당1개,6장당6개 줄며 금액·추가 드릴/수작업 조립 비용은 미견적이다.

[배선 준비 검토](../verification/s2/ROUTING_READINESS_REVIEW.md)와 [110개 넷 분류 제안](../verification/s2/ROUTING_RULE_PROPOSAL.json)을 작성했지만 프로젝트에 적용하지 않았다. 상전류5A RMS는 잠정 PCB 검토점이고 모터 정격이 아니다. 10A 순간 검토점의 허용 지속시간은 정하지 않았다. 향후 첫 시험은 측정 오프셋·차단/로컬 제어 검증 후0.5A 피크부터 검토한다. 자세한 조건은 [전원 설계](POWER_DESIGN_24V.md)를 따른다.

[전력 패드 거리](../verification/s2/power_route_metrics.json)는 수정 FET+SWD 입력과 최종 배치의 비교다. 모든 길이는 직선 지표이며 배선 길이·인덕턴스·전류 용량이 아니다. USB 홀 간격과 U2 방열 홀 제조조건, 실효 netclass/차동쌍 이름, 혼합 전력/Kelvin 넷의 분기별 규칙을 먼저 닫고 실제 경로를 검증한다.

이번 배치에서 V 고측의 드라이버→저항→게이트와 source return의 합 지표는49.888→34.595mm, W는45.577→41.716mm다. V 100nF의 외부 연결 합은15.286→14.237mm로 줄었지만4.7µF는16.812→18.631mm, SNB Kelvin은9.850→16.285mm로 길어졌다. V 저측 source→shunt 직선은 게이트를 지나 우회가 필요하고 V/W 출력 직선은 다른 전력부·엔코더 영역을 가로지른다. 이는 남겨 둔 배선 과제이며 실제 통로 폭이 확보됐다는 뜻이 아니다. J1의5번 실크 `G`는GND이며 다른 표기는VT/IO/CK/RST다.

## 1. 이번에 확정한 사용자 의도

CAN 커넥터는 **J3 하나**이며 삭제된 J4를 복원하지 않는다. SWD는 최신 사용자 지시에 따라 **납땜용 PTH 5개**를 남기며 상시 커넥터를 실장하지 않는다. 벌크 커패시터는 다른 부품을 다 놓은 뒤 남은 공간에 끼워 넣지 않고, 초기 전력 블록 구상부터 체적과 공급·귀환 통로를 예약한다.

| 구분 | 유지할 규칙 | 양보할 수 있는 부분 |
|---|---|---|
| 외부 배선 | 직선 절단면은 **J3 CAN, J5 전원**을 우선 배치하는 통로 | 커넥터 간격은 플러그 몸체·탈착 공간까지 보고 결정 |
| USB-C | J6를 뚜껑 면에 두고 외부에서 접근 가능하게 | 직선부가 좁으면 **원형 외곽 사용 가능** |
| SWD / 모터 | J1은 추후 선을 납땜할 수 있는 서비스 홀. **J2는 승인된 U/V/W 직납 패드** | J1은 원형 외곽 사용 가능. 최신 사용자 확정: J2는 모터면에서 절단면 반대 3시 출구에 맞춤. 전선 고정은 하우징에서 처리 |
| 기준 축 | 직선 절단면에 평행·수직인 **0/90° 블록 배치**를 기본으로 | 곡선부 커넥터, 입증 가능한 루프 개선에는 다른 각도 허용 |
| 센서 / 높이 | U4 AS5047P는 축 중심의 모터 면. 높은 커패시터·스위치·LED는 뚜껑 면 | 저상 수동소자·전력부의 면은 실제 높이·전기적 루프를 함께 검토 |
| 표시등 | D3를 D2 왼쪽에 두어 두 LED를 나란히 보기 | 저항 위치보다 LED 가시성 우선; 전력 경로를 방해하면 소폭 이동 |

모든 부품을 통째로 30° 회전하는 작업은 요구하지 않는다. 과거 [회전 기준 문서](ROTATED_MECHANICAL_DATUM.md)의 A5 좌표와 ‘A5를 그대로 배선’ 결론은 현재 배치 지시가 아니다. 예전 문서의 ‘USB-C 반드시 직선부’도 위의 최신 허용 범위로 대체한다. 이 변경은 기구 선택의 유연화이며 전력 루프 제약을 완화한 것이 아니다.

## 2. 변경하면 안 되는 기구 기준

**P7 사용자 승인 반영:** J2는 [모터 직납 패드](MOTOR_SOLDER_PADS.md)로 변경한다. 공칭4×5mm/pitch5.5mm는 배치용 설계 초안이지 전류·선 굵기·납땜 강도 보증이 아니다. MR60 체결홀/슬롯/3D는 제거하지만 **아래 PCB 외곽·장착홀·센서축은 그대로 보존**한다. J2 선택을 다시 묻거나 과거 MR60 이력으로 복원하지 않는다.

원본: `mechanical/pcb_outline_rev_b_rotated.dxf`, DXF `$INSUNITS=4`(mm). 닫힌 2-정점 LWPOLYLINE의 bulge `2.725540575476987`로 원호를 재계산했다. Rev-A 또는 사진에서 치수를 추정하지 않는다.

| 항목 | DXF 기준 | KiCad 기준 |
|---|---:|---:|
| 축 중심 | (0, 0), POINT | **(100, 100)** |
| 원 반지름 | 29.5 mm | 실제 3점 원호 계산 29.500000057 mm |
| 직선 절단면 | x=−22.5 | **x=77.5** |
| 절단선 끝 | y=±19.078784028 | y=80.921215 / 119.078783 |
| 직선 길이 | 38.157568057 mm | 38.157568 mm |
| 남기는 원호 | 279.407713338° | 우측 원호; 중앙 구멍을 만드는 원이 아님 |
| 외곽 최대 크기 | 가로52 × 세로59 mm | x≈77.5…129.5, y≈70.5…129.5 |
| 장착홀 | 4×Ø3.5 mm, PCD52 | NPTH, 아래 표의 위치 유지 |
| 기판 | 4층 / 공칭1.6 mm | F.Cu / In1.Cu / In2.Cu / B.Cu |

좌표 변환은 `Xpcb=100+Xdxf`, `Ypcb=100−Ydxf`. PCB 원호 중심 계산값은 `(100.000000099, 99.999999000)`이다. 0.00001 mm의 비교 오차는 파일 좌표 반올림을 수용하는 **검사 오차**일 뿐, 가공 공차·구리 이격 규칙이 아니다.

| 홀 | 현재 PCB x, y (mm) | 대응 DXF x, y (mm) |
|---|---|---|
| H1 | 118.384776, 81.615223 | +18.384776311, +18.384776311 |
| H2 | 81.615224, 81.615223 | −18.384776311, +18.384776311 |
| H3 | 81.615223, 118.384775 | −18.384776311, −18.384776311 |
| H4 | 118.384776, 118.384776 | +18.384776311, −18.384776311 |

기판 중앙에는 U4가 필요하다. DWGS.User의 축 표시 원은 **가공 구멍이나 보장된 magnetic keepout이 아니다**. 모터 고정용 4개 구멍, 모터선 통과 구멍은 하우징 특징이며 위 PCB 장착홀과 혼동하지 않는다. 나사 머리·와셔·스페이서 지름은 DXF의 드릴 지름만으로 결정되지 않는다.

## 3. 부품 면과 높이

- **F.Cu = 뚜껑/정비 면**: U1, U3, J1/J3/J5/J6, C_BUS1/4/5/6, SW1/SW2, D2/D3.
- **B.Cu = 모터/자석 면**: U4를 `(100,100)`에 고정. 최신 사용자 요청으로 J2 직납 패드도 이 면에 둔다. 모터측 납땜 높이·굽힘·하우징 고정 공간을 확인한다. P7 원본의 F면 J2는 이력이다. 현재 U2, Q1–Q6, 션트, buck 등 저상 전력부도 이 면에 있으나, 이것은 현재 배치일 뿐 간섭·열 검증 완료를 의미하지 않는다.
- 모터측 **4.0 mm**는 이전 사용자 모델 기준이다. 부품 실장 높이, 납땜 돌출, 기판 휨, 자석/축 공차를 포함한 보장 여유가 아니다. 뚜껑측 이전 4.5 mm는 큰 커패시터를 수용하도록 변경할 예정이므로 현재 설계 상한으로 쓰지 않는다.
- C_BUS1/4/5/6의 EEHZV1H121P는 문서상 몸체 높이10.2 mm, 풋프린트 이름은 `CP_Elec_10x10.5`. 이름의 수치를 곧바로 완성 조립 높이로 쓰지 않는다. 뚜껑·플러그·전선 굽힘 공간은 최종 3D 조립에서 별도로 확인한다.
- **이력 정정:** 이 배치의 L1 높이1.8mm는 이전 LPS4018 자료다. 현재 E16의 XAL5050 최대5.1mm에는 적용할 수 없으며 PCBR-M09를 따른다. B3U/션트와 MLCC도 현재 MPN의 최대 조립 높이로 [선정 근거](FOOTPRINT_SELECTION.md)를 대조한다.

## 4. 배치 순서와 전기적 묶음

우선순위는 ‘중요 부품 하나씩’보다 **닫힌 전류 경로 전체를 묶는 것**이다. 여기에는 근거 없는 ‘모든 소자는 몇 mm 이내’ 규칙을 만들지 않는다. 아래 `인접`은 패드·동박·비아·귀환을 함께 검토할 계약이며 현재 중심 간 거리만으로 합격하지 않는다.

| 우선순위 / 분류 | 묶음 | 배치·배선에서 확인할 것 |
|---|---|---|
| 0 / 기구 고정 | 외곽, H1–H4, U4 축, 면 매핑 | 잠근 상태로 시작. 센서/자석 공극 및 체결 여유는 별도 검증 |
| 1 / 외부 접근 | J3·J5, J2·J6의 통로 예산 | J3/J5 직선부 우선. J6를 원형부로 옮기는 선택을 허용하여 전력 블록을 압박하지 않기 |
| 2 / 가장 빠른 전력 루프 | U상 Q1/Q2/R207 + C_BUS3(4.7u)/C_BUS2(100n) | MLCC+ → high-side → low-side → shunt → MLCC−의 스위칭 경로와 반대쪽 귀환을 짧고 넓게 |
| 2 / 같은 계약 | V상 Q3/Q4/R208 + **C_BUS7/C_BUS8** | U상만 로컬 용량이 있는 배치를 반복하지 않기 |
| 2 / 같은 계약 | W상 Q5/Q6/R209 + **C_BUS9/C_BUS10** | UVW 직납 출구보다 로컬 commutation loop 먼저. 그 뒤 3시 B.Cu PHASE 출구까지 전력 동박/필요한 층 전환 연결 |
| 2 / 게이트 및 측정 | U2 ↔ R201–R206 ↔ Q1–Q6, R207–R209 ↔ SPx/SNx | 게이트 저항은 해당 gate 경로에 붙이고 gate와 source 귀환을 쌍으로 검토. 션트 안쪽 패드에서 독립 Kelvin 취출 |
| 3 / 드라이버 로컬 | C14/C15 VM, C16 CPH–CPL, C17 VCP–VM, C18 DVDD, C19 VREF | 핀 번호·두 단자 귀환으로 판단. C17을 GND 디커플링으로 오인하지 않기 |
| 3 / buck | C20 입력, U2 VIN/SW/CB/BGND, C21 CB–SW, D1, L1, C22, R3/R4 FB | 입력 펄스 루프와 freewheel 루프 최소화. FB는 noisy SW가 아닌 출력 감지점에서 취출 |
| 3 / 벌크·입력 | C_BUS1/4/5/6, J5/F1/C_IN1/C_IN2/D_TVS1 | 벌크는 남은 자리에 무조건 넣는 부품이 아님. 세 상 전력부로 가는 저임피던스 공급·귀환과 체적을 초기에 예약 |
| 4 / 정밀 제어 | U1, VDD별 bypass, FB1/VDDA/VREF, Y1 및 load C, current ADC RC | 크리스털 두 신호·load C 귀환을 고속 전력 노드와 분리. ADC RC는 ADC측, 연속된 기준 GND 유지 |
| 4 / 엔코더 | U4, C303/C304, R303–R307 | 축 고정 상태에서 전원 귀환·SPI/ABI 길이와 스위칭 동박/자기 간섭 검토 |
| 4 / USB | J6 → U501 → U502 → U1 PA11/12 | 커넥터 ESD 귀환 우선, 짧은 DP/DM 쌍과 끊기지 않는 기준면. CC1/CC2는 각 독립 Rd. C502는 U502 전원 근처 |
| 4 / CAN | J3 → D301 → U3, C301/C302, R301/R302 | ESD를 커넥터측, CAN쌍은 짧고 대칭적으로. R301은 기본 DNP, R302는 안전 기본상태 pull-up |
| 4 / 온도 | TH501/R506, R507/C503 → U1 PB2 | TH501은 알고 싶은 보드 발열점에, ADC 필터는 ADC측에. 보드 온도는 FET 접합온도가 아님 |
| 5 / 서비스·정리 | J1, SW1/SW2, D2/D3/R13/R14 | 접근·가시성을 확보한 뒤 빈 경로를 활용. SWD를 위해 power loop를 늘리지 않기 |

이 배치 원칙은 기존 E9 요구사항을 구체적인 ref로 묶은 것이다. TI의 [motor-driver layout 지침](https://www.ti.com/lit/an/slva959b/slva959b.pdf) §5–7은 bypass·전력단·current-sense 경로를 다루며, §1은 신호/전력 영역 구분을 GND plane을 무작정 자르는 것으로 해석하지 않도록 한다. 실제 귀환면을 확인하고 `GND` 전체에 고전류 선폭을 일괄 강제하지 않는다. USB의 실제 차동선폭·간격은 제조사 stackup으로 정하고 [ST AN4879](https://www.st.com/resource/en/application_note/an4879-usb-hardware-and-pcb-guidelines-using-stm32-mcus-stmicroelectronics.pdf)를 따라 검토한다.

기존 A6.1은 Q1/Q2가 우측, Q3/Q4가 위쪽, Q5/Q6가 좌측인 분산형 배치다. E9 로컬 C 네 개는 아직 자리를 배정하지 않았고 C_BUS2는 `(106.5,79.8)`, Q1/Q2는 `(114.5,98)/(114.5,105.4)`이다. 따라서 **기존 부품이 같은 net에 있다는 이유로 U상 로컬 루프가 이미 짧다고 인정할 수 없다**. 이 위치는 다음 배치 개선의 입력이며 자동 거리 합격점이 아니다.

## 5. P6 시작 기록: A6.1 → E9 동기화 차이

P6 시작 시 실제 PCB는 **95개 전기 부품+홀4개=99 footprint**, E9는 **전기114개(R301 DNP 포함)**다. 최종 전기 부품을 동기화하면 **118 footprint**가 된다. 배선·비아·zone은 모두0개였다.

| 차이 | 필요한 반영 |
|---|---|
| USB 신규11개 | J6, U501, U502, Q501, R501–R505, C501/C502 |
| 온도 신규4개 | TH501, R506/R507, C503 |
| 상별 bypass 신규4개 | C_BUS7–C_BUS10 |
| 값 | R6 PCB4.7k → E9 **2.2k**, R7 PCB10k → E9 **4.7k** |
| 미실장 | R301은 회로도 DNP지만 A6.1 PCB의 attr에는 DNP가 없었음 |
| ENABLE | U1.22의 구 DRV_EN 연결 제거, **U1.59(PB6)**와 U2.33/R8로 동기화 |
| CAN 기본상태 | **U1.60(PB7)** CAN_STB 연결, R302를 pull-down에서 **+3.3V pull-up**으로 동기화 |
| LED | D2/D3의 K/A 연결이 바뀐 E8 수정을 PCB pad net에도 반영 |
| MCU 신규 기능 | U1.26 TEMP_BOARD, U1.45 USB_DM, U1.46 USB_DP 반영 |
| 라이브러리 링크 | A6.1의 bare footprint 이름을 정식 `Library:Name`과 대조. 기존 이름 일치만으로 출처/도형 일치를 보증하지 않음 |

기존95개 전기 부품의 **심볼 UUID와 PCB path 말단은 일치**한다. 이 식별자를 유지하고 원래 위치를 보존한 동기화가 가능하다. 회로도에서 바뀐 모든 핀은 native XML을 기준으로 동기화해야 하며 위 표만 수동 수정해서 끝내지 않는다. net 이름 변화와 연결 변화는 다르므로 보조 검사는 net 문자열만 비교하지 않고 핀 집합을 대조한다.

## 6. 풋프린트·핀 매핑: 알고 있는 것과 남은 것

설치된 `D:/Program Files/KiCad/10.0/share/kicad/footprints` 및 저장소 local `.pretty`에서 **E9 114개 모두 파일 존재, symbol pin-number 집합과 footprint 전기 pad-number 집합 일치**를 확인했다. 이는 MPN의 제조사 land pattern·높이·납땜성까지 모두 보증한 검사는 아니다.

| 대상 | 실제 지정과 주의점 |
|---|---|
| U1 | `Package_QFP:LQFP-64_10x10mm_P0.5mm`, STM32G474RET3의64핀 대응 |
| U2 | `Package_DFN_QFN:QFN-48-1EP_7x7mm_P0.5mm_EP5.15x5.15mm_ThermalVias`, **49=EP=GND**. thermal via/페이스트/제조사 공정 검토 필요 |
| U4 | `Package_SO:TSSOP-14_4.4x5mm_P0.65mm`, 14핀. footprint 원점 고정과 실제 센싱 중심 공차는 별개 |
| Q1–Q6 | `MotorDriver_Footprints:CSD18540Q5B_DNK`. **논리1=G → 제조사4, 논리2=D → 제조사5–8/clip, 논리3=S → 제조사1–3**. 외부 power_guard Q1의 물리 pin 번호와 혼동 금지. 무번호 paste aperture는 전기 pad 아님. [별도 근거](CSD18540Q5B_FOOTPRINT.md) |
| R207–R209 | `MotorDriver_Footprints:CRE2512_R002_3W`, pad1=SPx/low-side source, pad2=GND/SNx. 2단자 부품이므로 Kelvin는 배선으로 구현 |
| J1 | `Connector_JST:JST_SH_SM05B-SRSS-TB_1x05-1MP_P1.00mm_Horizontal`, 1=3V3 VTref,2=SWDIO,3=SWCLK,4=NRST,5=GND. **MP 두 개는 고정용** |
| J3 | `Connector_JST:JST_GH_SM03B-GHS-TB_1x03-1MP_P1.25mm_Horizontal`, 1=CANH,2=CANL,3=GND. MP는 고정용 |
| J5 | `Connector_AMASS:AMASS_XT60PW-M_1x02_P7.20mm_Horizontal`, **1=GND,2=VMOT_RAW**. 무번호 plated tab두 개에 전원을 임의 할당하지 않음 |
| J2 | `MotorDriver_Footprints:Motor_UVW_SolderPads_3x_4x5mm_P5.5mm`, 1=U,2=V,3=W. S2는 B.Cu/B.Mask, P7 원본·라이브러리 기본형은 F.Cu/F.Mask의4×5mm roundrect3개, pitch5.5mm/인접 gap1.5mm. F.Paste·구멍·커넥터3D 없음, BOM/실장좌표 제외. 상세는 [직납 원장](MOTOR_SOLDER_PADS.md) |
| J6 | `Connector_USB:USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal`, **16 전기핀+SH4 pad+NPTH2개**. A1/B12·A12/B1은 각각 겹친 GND pad, A4/B9·A9/B4는 각각 겹친 VBUS pad. SH는 GND. A8/B8은 NC 유지 |
| U502 | `Package_DFN_QFN:Texas_UQFN-10_1.5x2mm_P0.5mm`, 실제 stock은 **1–10만 있으며 EP/11 없음**. 1/2=port DP/DM,7/8=MCU DM/DP,5/9=GND,6=OE,10=3V3;3/4=NC |
| U501 / Q501 | SOT-23-6 USBLC6:1/6=DM,3/4=DP,2=GND,5=VBUS. SOT-23 2N7002:1=G,2=S,3=D |

J6 stock courtyard는 **10.64×8.94 mm**(local x±5.32, y−4.76…+4.18)이며 전선·플러그를 포함하지 않는다. 직선/곡선 어디에 놓더라도 신호 pad와 SH 납땜부를 보드 안에 받치고, 삽입구·맞물림 플러그·하우징 벽·홀 간섭을 따로 검토해야 한다. 새 공간 확인 없이 곡선부의 ‘빈 것처럼 보이는 자리’에 확정좌표를 주지 않는다. 도면 출처는 [GCT USB4105](https://gct.co/files/drawings/usb4105.pdf), U502 MPN 근거는 [기존 E8 검토](SCHEMATIC_REVIEW_2026-09-10.md)다.

### P6 native DRC 발견 기록 — J2는 P7에서 직납으로 대체

아래 MR60 홀/동박 내용은 P6 교훈으로 보존한다. **현재 J2에는 MR60 체결홀이나 아래5mm 동박을 사용하지 않는다.** U1/U2 양면 충돌은 현재도 남은 S2 문제다.

**J2: 라이브러리 자체의 동박 겹침.** 기존 pad1/2/3은5.50 mm pitch에5.60 mm 동박이어서 인접 U/V 및 V/W 패드가 각각0.10 mm 겹쳤다. 회전·net 이름·DRC 규칙의 문제가 아니다. P6에서 local footprint의 세 전력 pad 동박만 **5.00×5.00 mm**로 줄였으며 원래 roundrect/circle 모양,drill3.00 mm,pitch5.50 mm,고정 slot은 유지했다. nominal copper gap은0.50 mm, annular ring은1.00 mm였다. 이는 전류·열 정격 인증이 아니었다.

[AMASS 공식 2023V2 도면](https://www.china-amass.com/public/upload/20240530/b96cfb0ffabb422135a2a15093576222.pdf)의 PCB LAYOUT은 홀Ø2.90(+0.10/0),pitch5.50±0.05,slot0.80(+0.10/0)×1.90(+0.10/0)를 지정한다. **5.60 mm 동박 지시나 핀 몸통 직경 지시는 없다.** 당시3.00 mm drill은 도면상 완성홀 허용범위의 상한이므로 제조사 finished-hole 공차를 별도로 확인해야 했다. CAD nominal3.00 mm만으로2.90…3.00 mm 완성홀을 보증하지 않는다. `FOOTPRINT_SELECTION.md`의 E7 5.6mm 설명은 이 정정 이전 기록이다. P6에서는 embedded J2에도 같은 정정을 적용하고 gap 회귀검사를 추가했다.

**U2: 양면 방열 구리와 U1의 충돌.** canonical thermal-via library에는 원래 pad49가 실장면의5.15×5.15 mm EP, 반대면의5.15×5.15 mm 구리,25개의Ø0.50 mm pad/Ø0.20 mm 관통비아로 구성된다. 따라서 U2가 B.Cu일 때도 F.Cu GND 구리/비아가 존재한다. 현재 U1 SWD 등의 F.Cu 패드와 닿는 것은 뒤집기 실패가 아니라 **실제 양면 배치 충돌**이다. 일반 신호 pad1–48은 정상 B.Cu다. DRC를 없애려고 반대면 구리·비아를 삭제하지 않는다. 다음 S2에서 U1/U2 및 로컬 클러스터 위치를 함께 조정하여 양면 copper clearance를 확보해야 한다. 라이브러리 재로딩만으로 해결되지 않는다.

## 7. 실제로 다음 단계로 넘어가는 조건

| 단계 | 필요한 확인 | 보류와 구분 |
|---|---|---|
| S1 연결 동기화 | E9 native netlist,114전기+4홀,값/DNP/pin nets/UUID 확인,기존 외곽·기존 배치 보존 | 신규19개 외부 parking은 허용. **배치 완료는 아님** |
| S2 재배치 초안 | 기존 부품 이동 허용. 제1절 출구,모터/뚜껑 면,상별 local C,gate/Kelvin/buck/HSE 묶음과 J2 전선 고정을 실제 보드에 배치 | 외곽/홀/축 기준 유지. J6 공간·body/높이를 검토하고 사용자가 중간배치 확인 |
| S3 배선 | 먼저 netclass/규칙 재정의·실효 적용 확인. 공급/귀환/신호별 경로,전력 폭·비아·방열,USB stackup,DRC·schematic parity | 기존 .pro의40개 할당 부재를 무시하지 않음. 부품 중심거리나 ERC0만으로 통과하지 않음 |
| S4 제작 | BOM/footprint/polarity/assembly/DNP,Gerber 검토,기구 fitting,전류·열·보호 요구사항 검증 | F1/TVS/공유 전원보호 및 실측 미해결은 제작 승인에 남음 |

현재 F1=30A, D_TVS1=SMCJ28A, 기존 전류 목표 수치 등은 **선택·보호협조 확정이 아니다**. 이 문제를 문서에서 숨기지 않되, 무전원 CAD 연결 동기화 자체를 실제 부품 구매/고전류 시험과 같은 단계로 취급하지 않는다. 새 PCB를 공유 power_guard 회로와 혼동하지 않는다.

현재 `.pro`는 원본 파일을 보존했다. 기존40개 할당은 없고 패턴도 비어 있으므로 클래스 정의만 보고 적용됐다고 판단하지 않는다. 이전 POWER7/SENSITIVE11/CAN_DIFF2/GATE_DRIVE12/HIGH_CURRENT8의 의도를 대조하되, E9 변경·USB 및 실제 제조 stackup까지 반영하여 **배선 전에** 근거 있는 규칙으로 재정의한다. 전체 GND의 고전류 class 지정이나 과거 파일의 무조건 복원은 해법이 아니다.

## 8. 재검사와 유지관리

저장소 루트에서 실행:

```text
node hardware/controller/tools/check_pcb_constraints.js --self-test
node hardware/controller/tools/check_pcb_constraints.js --board <검토할-PCB-절대경로> --self-test
node hardware/controller/tools/check_pcb_constraints.js --strict
```

필요하면 `--dir <controller 폴더>` / `--library-root <KiCad footprint 폴더>`를 지정한다. S2 J2 뒷면 사본에는 `--expected-j2-layer B.Cu`를 명시한다. 기본은 P7 F.Cu이며 로컬 라이브러리는 계속 F.Cu로 검사한다. API는 `run(controllerDir,{board,libraryRoot,expectedJ2Layer})`, `selfTest(controllerDir,options)`다. 파일은 읽기만 하고 PCB를 저장하거나 KiCad를 실행하지 않는다. 파일별 SHA256와 현재 counts·missing/value/DNP/핀집합 차이·홀/축/면·보드 밖 원점,local/embedded J2 형상·인접 copper gap 등을 반환한다. 현재 회귀검사 수와 결과는 P7 증거에서 확인한다. `--strict`는 제작 미승인 상태를 나타내는 exit1이며 오류는 exit2다.

검사기는 pad 번호 집합과 net 연결만 보조 확인한다. 실제 pad 좌표·도형/중첩/면별 clearance, USB 신호 품질, 높이, 열, 자석, native DRC를 대신하지 않는다. 보드 밖 검사는 **원점만 검사**하므로 원점이 안쪽이라고 몸체가 안쪽이라는 뜻도 아니다. 새로운 parked부품은 outside 목록에 나타나야 한다. `qualified`는 항상 false다.

**이 원장의 역할:** MEC-01/PCB-01/DRV-01/02/USB-01/UI-01과 최신 사용자 조건을 다음 작업에서도 잊지 않도록 재사용한다. P7 J2 직납 변경은 MR60 구매 부품을 줄이지만 조립 인건비·선 고정·전류/열 검증을 없애지 않는다. 과거 기록은 보존하고 현재 규칙과 출발 차이를 분리한다. 다음 실행 결과는 이 문서에 과거 숫자를 누적하지 말고 해당 단계 검증 폴더와 상위 진행 문서에 남긴다.
