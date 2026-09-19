# 문서용 부품 소속표

실제 배치/라우팅 결과가 아니다. 현행 작업 지침은 PCB_CONSTRAINTS 제14절과 ROUTING_PLAN 제6절이다.

| 블록 | 이름 | 소유 부품 | 함께 검토할 블록 |
|---|---|---|---|
| B01 | 입력 보호·bulk | J5, F1, D_TVS1, C_IN1, C_IN2, C_BUS1, C_BUS4, C_BUS5, C_BUS6 | M0 |
| B02 | U상 전력·gate·shunt | Q1, Q2, R201, R202, R207, C_BUS2, C_BUS3 | B01, B06, B10 |
| B03 | V상 전력·gate·shunt | Q3, Q4, R203, R204, R208, C_BUS7, C_BUS8 | B01, B06, B10 |
| B04 | W상 전력·gate·shunt | Q5, Q6, R205, R206, R209, C_BUS9, C_BUS10 | B01, B06, B10 |
| B05 | 모터 직납 | J2 | M0, B02, B03, B04 |
| B06 | DRV·charge pump | U2, C14, C15, C16, C17, C18, C19, R6, R7, R9 | B02, B03, B04, B07, B13, B17 |
| B07 | buck | C20, C21, L1, D1, R3, R4, C22, C802, R5 | B01, B06 |
| B08 | MCU·디지털/아날로그 전원 | U1, C1, C2, C3, C4, C5, C10, FB1, C6, C7, C8, C9 | B09, B10, B11, B16, B17 |
| B09 | HSE | Y1, R1, C11, C12 | B08 |
| B10 | 3상 ADC 필터 | R10, C23, R802, R11, C24, R803, R12, C25, R804 | B02, B03, B04, B06, B08 |
| B11 | 버스·온도 측정 | R401, R402, C401, R709, R506, TH501, R507, C503 | B01, B08, B13 |
| B12 | 엔코더 | U4, R306, R307, R303, R304, R305, C303, C304 | M0, B07, B13 |
| B13 | 주변부 격리·VREF 스위치 | U701, C701, U702, R701, C702, R702, R703, R704, R705, R706, R707, R708, U703, C703, R710, R711 | B07, B08, B11, B12, B17 |
| B14 | CAN | U3, J3, D301, R301, C301, C302, R302 | M0, B08 |
| B15 | USB 포트·데이터 | J6, U501, U502, R501, R502, C501, C502, R503, R504, Q501, R505 | M0, B08, B16, B17 |
| B16 | USB 보호·LDO·전원 mux | U801, U802, R801, C801, U601, C601, C602, R604, U602, R601, R602, C603 | B07, B08, B15 |
| B17 | 전원감시·arm latch | U603, C604, R605, R606, C608, U604, R607, C605, R608, R609, C610, U607, C609, TP601, U605, R603, C606, TP602, U606, R8, C607, TP603 | B06, B08, B13, B15, B16 |
| B18 | 버튼·LED·SWD | SW1, C13, SW2, R2, J1, R13, D2, R14, D3 | M0, B08, B09, B17 |

## 외부 P7 — 참조번호는 관절 보드와 별개

| 블록 | 시트 | 소유 부품 |
|---|---|---|
| P1 | /02 / Source isolation, common bus and brake switch/ | C1, C2, C3, D1, F0, J1, J2, J3, Q1, Q2, R1, R2, U1 |
| P2 | /03 / Brake supply, reference and delayed power-good/ | C10, C11, C12, C13, C41, R10, R11, R12, R13, R14, R15, R16, R43, U2, U3, U8 |
| P3 | /04 / Brake hysteresis and independent reference window/ | C20, C21, C22, C40, R20, R21, R22, R23, R24, R25, R26, R27, R40, R41, R42, U4, U5, U7 |
| P4 | /05 / Common input slew and latch-off protection/ | C30, C31, C32, C33, C34, C35, D2, D3, D4, D5, J4, J5, Q3, Q4, R30, R31, R32, R33, R34, R35, R36, R37, U6 |
| P5 | /06 / Fused distribution and regeneration return/ | D103, D203, D303, D403, D503, D603, F1, F2, F3, F4, F5, F6, J100, J200, J300, J400, J500, J600 |
