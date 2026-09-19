# 관절 PCB 배치 제약과 동기화 체크포인트 — S3 배선 검토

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
- L1 높이1.8 mm, B3U 스위치1.6 mm, 션트0.9 mm 등의 기존 자료는 [선정 근거](FOOTPRINT_SELECTION.md)와 [션트 자료](CRE2512_SHUNT.md)에 있다. 미선정 MLCC의 최대 높이를 유사 제품 하나로 확정하지 않는다.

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
