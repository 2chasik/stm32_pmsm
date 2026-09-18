# PCB 배선 계획 — S3-DRAFT-11

문서 갱신: 2026-09-18 / CAD·native 기록: 2026-09-11. 상위 요구: [하드웨어 요구](REQUIREMENTS.md), [PCB 제약](PCB_CONSTRAINTS.md), [24V 전력 검토](POWER_DESIGN_24V.md). 사용자 지시에 따라 [JLCPCB 제작 전 체크리스트](#jlcpcb-preflight)의 FAB-01/02를 이어가며 실제 배선과 필요한 국부 배치를 수정했다.

현재 파일은 [S3-DRAFT-11 PCB](../verification/s3/candidate11/stm32G474.kicad_pcb)와 같은 폴더의 프로젝트·회로·라이브러리다. **부분 배선 검토 사본이며 전체 배선·전류/열·노이즈·제조 검증은 미완료다.** [S3 증거](../verification/s3/S3_AUDIT_EVIDENCE.json)가 최종 파일과 검사 수치를 소유한다. P7·S2-08·S3-10A의 당시 입력과 증거는 보존한다.

다음 작업은 [제6절의 핵심 직접 설계·일반 신호 자동배선 방식](#hybrid-routing)을 기본으로 재개한다. 이번 문서 갱신으로 CAD나 제작 완료 상태가 바뀐 것은 아니다.

## 1. 반영 범위와 검사 경계

| 항목 | 최종11 기록 |
|---|---|
| PCB SHA-256 | `a3b589b0ff623116508aad31e232457516567ab7bae7cbf3e3510c2c7ff685f5` |
| 배선 | 선분 607개 / 비아 70개 / zone 0개 |
| 이번 전력 변경 | W 로컬14선분 교체 + W 출력30선분/12비아 + 입력/부분 귀환50선분/18비아 |
| 게이트·측정 | 20/24개 실제 연결 확인, 미연결 U_SH, V_GL, V_GH, W_GH; 360선분/16비아 |
| S2-08 대비 배치 변경 | 22개: C15, R201, R203, R204, TH501, R13, Q5, Q6, R205, R206, R209, C_BUS9, C_BUS10, U2, C21, D1, L1, FB1, C503, R507, F1, D_TVS1. 10A 대비 이번 실제 이동/회전은16개. 위치와 문구/실크 이동은 구분 |
| 보존 계약 | 정적 계약 265개 및 변조 검사 13개 통과 — 외곽·H1–4·U4 축/면·J2 3시·J1 서비스 홀 |
| Native ERC/DRC | KiCad 10.0.5; 5개 회로 파일 불변·이번 ERC 재실행 없음 / 위반 201건·미연결 218건·parity 0건 |
| 도형 검사 | 구리 간격/단락/courtyard/동박 외곽/dangling: 해당 위반 각0건. 기존 USB 홀 간격4건은 별도 미해결 |
| 영역 예약 검사 | HSE 및 엔코더의 전력 패드/배선 투영: 전력 패드89개·경로341개 전수, 겹침0. 검증된 SP Kelvin88개 객체의 실제 예외 겹침도0 |
| 실물 검증 | 전류·온도·스위칭 파형·USB/DFU·조립 실측은 수행하지 않음 |

검사 근거는 [최종 native 보고서](../verification/s3/native_drc11.json), [배치·패드·연결 계약](../verification/s3/implementation/routing_contract11.json), [영역 예약 검사](../verification/s3/implementation/power_boundaries11.json)다. 개발 사본의 부분 검사 결과를 최종 통합 검사로 대체하지 않는다. 남은 위반의 종류/수량은 **방열 드릴25·USB 홀 간격4·라이브러리68·실크/글자104건**이며, 임의 제외나 전역 규칙 완화로 숨기지 않았다. 연결·간격 통과는 전기적 루프 품질이나 허용전류의 합격이 아니다.

## 2. 배선에 맞춘 배치 수정과 원인

| 대상 | S3-10A → 이번 확정 전력 계획 | 이유 |
|---|---|---|
| W 묶음7개 | Q5(85,91.5), Q6(91.5,91.5), R205(83.1,96.9), R206(95.5,91.3), R209(90.4,83.6), C_BUS9(85.7,84.5), C_BUS10(83.1,86.1)mm. 전체 x−0.5mm, 각도/면 유지 | Q6의 기존 PHASE_W 패드가 엔코더 예약 영역에 들어간 문제 해소. 로컬 전력14선분도 함께 이동 |
| F1 | 중심(91,108.5)mm/F.Cu 유지, **90°→−90°** | J5의 RAW 입력을 위쪽 pad1로 짧게 연결하고 아래쪽 pad2에서 VMOT를 분배 |
| D_TVS1 | 중심(100.5,119)mm/B.Cu 유지, **180°→0°** | VMOT/GND 패드의 물리적 방향을 벌크·귀환 경로에 맞춤. pad1=VMOT, pad2=GND 계약 유지 |
| U2/게이트·벅 묶음 | U2/C21/D1/L1 및 F면 FB1(108,95.75,90°), C503(106.5,91,90°), R507(108,92,−90°). [전체22개 좌표](../verification/s3/implementation/placement_plan11.json) | 드라이버 탈출 공간과 로컬 소자의 양면 간섭·게이트 경로를 함께 정리 |

W03은 U2(106,88,180°,B), C21(103.6,82.3,0°,B), D1(107.4,82.6,0°,B), L1(107.1,78.8,90°,B)을 사용한 사본에서 검사했다. 이 좌표는 **최종 배치/패드/넷 계약 통과**로 최종 파일과 대조한다. 최종 배치 전체와 추가 게이트 소자 변경은 [배치 계획](../verification/s3/implementation/placement_plan11.json)을 따른다.

이번에 S3-10A의 **Q6 drain 주패드와 오른쪽 finger 패드2개가 엔코더 중앙 `[94,106]×[94,106]mm` 구역에 x방향0.26mm 침범**한 사실을 native 형상으로 확인했다. 이전 `critical_layers10a`는 HSE 부품·배선·MCU clock 패드를 검사했으며 엔코더 구역의 상속 패드까지 확인한 검사가 아니었다. 기존 기록을 소급해서 합격으로 바꾸지 않고 [이전 입력 검사](../verification/s3/implementation/inherited_encoder_pad_failure10a.json)와 최종 수정 검사를 함께 보존한다. Q6만 옮기는 대신 W7의 상대 배치를 유지하는 안을 택했고, 확장 검사는 새 배선뿐 아니라 기존 전력 패드·배선·비아까지 포함한다.

엔코더의 금지 대상은 고전류·스위칭 동박이다. 0.2mm SP Kelvin 측정선은 최종 게이트 가지·말단·통합 계획·저장 UUID가 일치할 때만 별도로 분류한다. 이번에는 U_SP/V_SP/W_SP의88개 객체를 검증했으며 실제 예약 영역 예외 겹침은0개다. 모든 전력 패드와 PHASE/SH는 계속 검사하고, 같은 넷이라는 이유로 전체 경로를 면제하지 않는다. 작은 측정선의 전력 동박 중간 합류도 별도로 검사한다.

부품 종류·구매 수량 변화는 이번 계획에서 **1장당0개,6장 합계0개**다. 배치·비아·공정의 실제 비용은 미견적이다. 이전 J1 구매 커넥터 제거는 S2 이력이며 이번 절감으로 다시 세지 않는다. 6개 PCBA20만 원 목표의 달성이나 첫 제작 성공을 보장하지 않는다.

## 3. 실제 규칙과 적층

S3의 110개 넷/17개 클래스 적용과 기존 최소 폭/구리 간격0.20/0.20mm, 일반 홀 최소0.30mm, 홀 간격0.25mm를 유지한다. 원본 P7에서 사라졌던40개 할당을 복원한 것이 아니다. 최종11의 실제 적용/저장 보존은 [native 규칙·적층 검사](../verification/s3/implementation/native_assignment_audit11.json)에서 **110넷/17클래스 및 유사 이름220개 부정 검사 통과; [저장 기록](../verification/s3/implementation/write_report11.json)에서 입력·저장 적층의 모든 층 값 일치**로 확인한다.

| 층 | 검토 동박 두께 | 반영/남은 역할 |
|---|---:|---|
| F.Cu | 0.035mm | MCU/HSE/ADC 일부 신호, U 출력, 입력 VMOT/벌크 분배 및 일부 귀환 |
| In1.Cu | 0.0152mm | GND 기준면 예약. Kelvin 비아/합류 위치 검토 전 임의로 채우지 않음 |
| In2.Cu | 0.0152mm | V/W 출력. 게이트 관통비아와 기준면·다른 전원 경로의 관계 확인 필요 |
| B.Cu | 0.035mm | 하프브리지·션트·로컬 캡·게이트 및 입력 GND 귀환 일부 |

공칭1.6mm, 구리4층/유전체3층,7개 재료층 합계1.5862mm의 **검토 적층**이다. 제조사 주문 적층과 USB90Ω 검증은 미확정이다. 기존10의 CRLF 치환 오류로 적층이 누락되어10A에서 수정한 이력과 `.pro` 클래스 순서/빈 legacy 값의 저장 표현 차이는 [10A 보존 기록](../archive/s3_draft10a/ARCHIVE.md)에 남긴다. 새로운 CAD/프로젝트 차이를 당시의 직렬화 예외로 간주하지 않는다.

## 4. 실제 전력 연결과 손실 검토

W 전력 계획은 [교체/추가 기록](../verification/s3/implementation/w_output_integration11.json), 입력은 [input05 계획](../verification/s3/implementation/input_routes11.json)을 따른다. 기존 전력95선분 중 W의14개(PHASE_W6,SPC6,VMOT2)를 교체하고 W 출력30선분/12비아를 추가해 전력 묶음은125선분/36비아가 된다. 입력/부분 귀환의50선분/18비아는 별도 추가분이다. 이는 전체 보드 합계가 아니다.

| 연결 | 실제 반영 경로 | 남은 해석 |
|---|---|---|
| U 출력 | 유지한 F.Cu3mm/9.36mm, 양끝 비아6개씩 | 2mm collector·source neck·비아 분담 검토 |
| V 출력 | 유지한 In2.Cu3mm/22.81mm, 양끝 비아6개씩 | 15.2µm 동박과 게이트/귀환 관계 검토 |
| W 출력 | Q6 drain→패드 밖6비아→In2.Cu3mm/51.480mm→J2.3 옆6비아→W 패드 | 출발 B.Cu0.65mm 가지1.10~1.15mm, 도착 가지0.95mm. 기존 Q5→Q6의1.5mm 로컬 연결도 남음 |
| RAW 입력 | J5.2(85.2,102.3)→F1.1(91,103.825), F.Cu3mm/5.997mm | 퓨즈는 무극성이지만 pad1 RAW/pad2 VMOT 연결 계약 보존 |
| VMOT 벌크 분배 | F1.2(91,113.175)→C_BUS5.1(96.8,109), C_BUS6.1(93.8,122.5), C_BUS4.1(114.5,111.7); F.Cu3mm, 각7.146/11.030/23.546mm | 모든 벌크·로컬 캡·FET 전원 연결이 끝난 것은 아님 |
| TVS와 부분 GND 귀환 | C_BUS6↔D_TVS1의 VMOT/GND 각각6비아, TVS pad1(97.1,119)=VMOT/pad2(103.9,119)=GND. B.Cu3mm GND는 J5.1(85.2,109.5)에서 TVS까지21.039mm | TVS 연결 완료가 clamp/회생/퓨즈 협조 검증을 뜻하지 않음 |
| C_BUS5 GND 귀환 | C_BUS5.2(105.2,109)에서6비아로 B.Cu로 전환, (100.5,109) 합류점↔J5.1의3mm 경로15.308mm | 실제 전류 분담과 전체 션트/PGND 귀환은 별도 |

W의 짧은 대안은47.129mm였지만 U2 아래2.9mm 동박이 하단10핀의 관통비아 탈출을 막았다. 게이트 연결을 위한 공간을 우선해 북측51.480mm 경로를 채택했다. B.Cu3mm 직통은 막혔고 추가 F층 전환도 더 짧은 합법 통로를 제공하지 못했다. [W 손실/대안 기록](../verification/s3/implementation/w_output_loss11.json)에서 주경로는20°C 기준19.463mΩ,5A RMS에서0.487W이며 동박100°C 가정에서는25.582mΩ/0.640W이다. 짧은 대안보다0.038/0.050W 증가한다. **100°C는 계산 입력이지 예측 온도가 아니다.** 0.65mm 가지·pad spreading·비아 도금과 분담은 별도이며 전체 경로를3mm라고 부르지 않는다.

[입력 동박 손실 기록](../verification/s3/implementation/input_loss11.json)은 외층35µm/20°C에서 RAW 구간0.985mΩ, F1→C_BUS4 구간3.866mΩ를 계산했다. 해당 도체에5A DC가 흐른다는 예시에서 각각0.0246/0.0967W다. 이5A DC는 모터의5A RMS 상전류와 다른 양이며 각 분기에 동시에5A가 흐른다는 전원 예산도 아니다. TVS의 정상 연속 전류나 과도 clamp 성능을 이 저항 계산으로 판정하지 않는다.

확인된 모터 정격 상전류는 없다. **5A RMS/상은 잠정 PCB 검토점**, 향후0.5A 피크부터 시작하는 안은 계측·전류 보정·차단·로컬 제어 조건을 갖춘 뒤의 시험 계획이다. 과거20A/40A는 현재 요구가 아니며10A 순간안의 지속시간도 미확정이다.

## 5. 게이트·Kelvin·전원부의 남은 범위

게이트·SH·SP/SN·PGND는 [최종 게이트 계획](../verification/s3/implementation/gate_routes11.json)과 [실제 말단 검사](../verification/s3/implementation/gate_endpoints11.json)에서 **20/24개 실제 연결 확인, 미연결 U_SH, V_GL, V_GH, W_GH**로 기록한다. 기존10A의17개 연결을 그대로 유지한 수나 계획만의 성공 수를 새 완료 개수로 사용하지 않는다. [DRV8323 데이터시트11.1](https://www.ti.com/lit/ds/symlink/drv8323.pdf)의 짧은 gate/source 왕복과 최소 층 전환 지침에 따라 다음 전기 검토를 진행한다. 새 경로 길이·왕복/탭 분리·실효 연결의 확인 범위는 **실제 패드·분기 동박의 연속성만 통과. V_SH 35.79mm, W_SH 49.07mm, V_PGND 39.29mm의 긴 왕복은 미완료 전기 검토**이다.

입력05의 새 GND와 기존 GND/Kelvin 동박115개 사이에 새 접촉이 없다는 개발 단계 검사가 있었으나, 최종 게이트가 바뀌면 다시 검사해야 한다. 최종 같은 넷의 합류/격리 결과는 **[입력 합류 검사](../verification/s3/implementation/input_kelvin11.json)에서 새 입력68개 동박과 게이트 GND85개 계획 항목의 중간 접촉0. [전체 분기 접촉 검사](../verification/s3/implementation/routing_contacts11.json)는 션트 탭 밖의 동일 넷 중간 합류를 별도 확인하며, GND 면 격리는 아직 미구현**다. 특히 V_SN 관통비아의 접지면 중간 접속을 막는 설계와 션트 탭의 전력 귀환 분리를 검토하기 전 GND zone을 채우지 않는다.

VMOT의 전체 FET/로컬캡/U2 분배, C_BUS1과 C_BUS4의 남은 연결, 션트→벌크→입력의 고전류 GND/PGND 귀환, charge-pump/buck/MCU 전원·신호·USB/CAN과 기준면은 **여전히 미완료**이다. 입력06의 Q5 공급 시도는 비아의 기구 간격과 약66mm 우회 문제로 제외했으며 입력05의 일부 벌크 연결을 전체 공급 완료로 표시하지 않는다. F1/TVS 및 공통 전원·회생 보호의 사양 미정은 [24V 전원 계약](POWER_DESIGN_24V.md)을 따른다.

이번 게이트 작업은 기존17개에서 U_SP·V_SH·W_SP·W_SH를 추가하고 V_GH를 미연결로 남겨 총20개가 됐다. 기존 여섯 저항→gate 로컬 가지는 W의 좌표 이동 외 선분57개·비아2개를 보존했다. 통합 초안에서 이 비아2개 누락을 말단 검사가 검출하여 복원했고, V_SH의 두 구간을 우회시킨 최종 사본으로 재검사했다. 미연결4개와 긴 왕복의 품질 문제는 FAB-02에 남는다.

온도 필터의 두 연결은 1.503→1.926mm, 11.837→12.149mm로 바뀌었고 비아는 모두0개다. [실제 말단 검사](../verification/s3/implementation/filter_endpoints11.json)는 2개 연결을 확인했다. [반대층 투영 기록](../verification/s3/implementation/routing_contacts11.json)에는 TEMP_BOARD와 게이트/SH/측정선 사이23개 선분쌍의 겹침이 있다. 서로 다른 층의 이 겹침은 같은 층 단락은 아니지만, 특히 V_SH/W_SH와의 결합·아직 없는 GND 기준면을 포함한 ADC 노이즈 검토는 미완료다. 부품 이동을 노이즈 개선 완료로 표시하지 않는다.

<a id="hybrid-routing"></a>
## 6. 다음 작업 방식 — 핵심 직접 설계 + 일반 신호 자동배선

**2026-09-18 사용자 합의 / 다음 작업의 기본 방식.** Codex가 노이즈·전류·기구 조건을 고려해 소자 배치와 중요한 배선을 직접 설계하고, 지정한 일반 신호는 로컬 자동배선 도구에 맡긴 뒤 결과를 검증·수정한다. 모든 일반 신호의 경로를 Codex가 하나씩 작성하는 방식보다 반복 작업과 사용량을 줄이는 것이 목적이다. 실제 절감률은 아직 측정하지 않았다. 이번 변경은 작업 방식의 문서화이며, 현재11 CAD 변경·자동배선 실행·새 native 검사 결과는 없다.

상위 요구는 FAB-01~05와 [PCB 제약](PCB_CONSTRAINTS.md)이다. 배치만으로 노이즈 설계가 끝나는 것은 아니며 전류 루프와 귀환 경로를 함께 정한다. 근거: [TI 모터 드라이버 배치·배선 지침](https://www.ti.com/lit/an/slva959b/slva959b.pdf). 후보 도구는 **로컬 Freerouting**이며 [KiCad의 DSN 내보내기/SES 가져오기](https://docs.kicad.org/10.0/en/pcbnew/pcbnew.html#importing-specctra-session-files)와 [Freerouting의 배선 그룹 제외 기능](https://github.com/freerouting/freerouting#command-line-interface-cli)을 검토한다. 현재 PC의 설치·버전·동작과 S3 규칙 보존은 다음 작업에서 확인한다. 아래에 보존한2026-08-22 시험은 완성 SES/import가 없었던 별도 보드 이력이며 S3 자동배선 성공 증거가 아니다.

### 6.1 배선 역할 분담

| 분류 | 대상 | 처리 방식 |
|---|---|---|
| 직접 설계·보호 | VMOT_RAW/VMOT/PHASE와 고전류 GND 귀환, GH–SH/GL–PGND 왕복, SP–SN Kelvin | 부품 배치·패드 접속 위치·폭·층 전환·전류 루프를 직접 정한다. 자동 탐색/최적화로 변경하지 않도록 보호하고 실제 보존 여부를 검사한다. |
| 직접 설계·보호 | charge-pump/buck, 전원 바이패스, HSE, ADC·온도 측정의 민감 경로, 접지 기준면 | 짧은 로컬 연결·노이즈 분리·귀환 경로를 먼저 정한다. GND를 일반 자동배선 대상으로 넣지 않는다. |
| 첫 자동배선 대상 | LED·버튼·일반 상태/제어 신호 중 검토한 작은 묶음 | 실제 넷 이름으로 허용 목록을 만든다. 위 민감 경로와 공유하는 전원/접지 부분은 제외한다. |
| 조건부 자동화 | PWM·SPI·엔코더·SWD·reset/BOOT 등 | 속도/에지·길이·층 전환·귀환 조건과 보호 경로를 확인한 넷만 추가한다. 이름이 디지털 신호라는 이유만으로 일괄 허용하지 않는다. |
| 별도 통신 검토 | USB D+/D−·CANH/CANL | 해당 인터페이스의 차동·기준면·ESD·길이 조건을 정하고 조건을 지원하는 배선 도구로 처리한다. USB는 실제 적층에 따른 임피던스도 검토한다. 일반 신호 자동배선 완료만으로 합격시키지 않는다. |

### 6.2 다음 세션 실행 순서

1. **현재11 확인 → 새 사본 준비.** 현재 증거/해시·기구/J2/J1·패드/넷·110넷/17클래스·층 구성을 확인하고 다음 리비전 사본을 만든다. 현재11과 GUI에 열린 CAD를 덮어쓰지 않는다. 기존10A 프로젝트 저장 표현 예외를 새 규칙 변경 근거로 사용하지 않는다.
2. **배치·핵심 배선 먼저 정리.** 남은 U_SH/V_GL/V_GH/W_GH 및 긴 GH–SH/GL–PGND/SP–SN 왕복, FET/로컬캡 VMOT 공급과 션트 고전류 귀환을 직접 설계한다. W 출력이 비운 U2 하단 통로를 유지하고 buck/charge-pump/바이패스/HSE·ADC의 로컬 연결을 검토한다. 현재20/24 연결은 전기적 품질 합격이 아니다.
3. **기준면 계획과 보호 조건 확정.** Kelvin 합류 위치·V_SN 비아2개의 면 격리 또는 경로 재설계를 실제 구현하기 전에는 GND zone을 채우지 않는다. 자동배선 전에 기준면·귀환 통로·허용 층·금지 영역을 계획하고, 구현 조건을 충족한 면은 시험 사본에서 함께 검사한다. 보호할 배선은 잠금·제외 대상으로 기록한다.
4. **작은 묶음으로 도구/왕복 시험.** Freerouting/Java/KiCad 버전을 확인하고 로컬 실행을 준비한다. 실제 넷 허용 목록·폭/간격·비아·허용 층·keepout·시간/pass 제한을 기록한 뒤 DSN→자동배선→SES 가져오기를 새 사본에서 시험한다. KiCad 사용자 규칙·잠금·면·custom pad가 자동 전달된다고 가정하지 않는다. 지원하지 않는 제약은 동등하게 강제할 방법을 확인하고, 확인하지 못한 넷은 직접 설계 대상으로 남긴다. 과거 시험의0.60mm 전력 seed를 재사용하거나 배선 폭/간격을 완화해 완료율을 올리지 않는다.
5. **검사 통과한 범위만 확대.** 시험에서 보호 대상 보존·제약 준수·실제 연결을 확인하면 일반 신호 허용 목록을 단계적으로 늘린다. 자동 최적화도 같은 제한을 적용한다. 새 단락/간격·금지 영역 위반, 잘못된 Kelvin 합류, 기준면 단절, 과도한 우회/비아 또는 보호 대상 변경이 나오면 해당 결과를 채택하지 않고 설정·배치·수동 배선을 수정한다. 같은 실패를 무제한 반복하지 않는다.
6. **결과 검증·선별 반영·기록.** 아래 수락 조건을 새 리비전에서 확인하고 계획·실제 저장 동박·native 실행 기록을 함께 남긴다. 구역 채움/층 전환 후에도 귀환과 Kelvin 분리를 재검사한다. 도구가 완료했다고 표시하거나 미연결이 줄었다는 이유만으로 제작 체크를 닫지 않는다.

### 6.3 자동배선 결과의 수락 조건과 효율 기록

- 내보내기/가져오기 전후의 footprint·패드/넷·외곽/H1–4/U4축/면·J2 3시·J1 서비스 홀·적층과110넷/17클래스 및 실효 규칙을 대조한다. 보호한 배선의 넷·좌표·층·폭·비아·패드 접속·도형과 전류/귀환 의도가 보존돼야 한다. 잠금 표시만으로 보존을 확정하지 않는다.
- native DRC·미연결·회로 parity와 실제 말단 연속성을 다시 확인한다. 전력 패드/배선의 HSE·엔코더 영역, 같은 넷의 Kelvin 중간 합류, GND 기준면 연속성, 층 전환 귀환·비아 병목을 검사한다. 기존201위반/218미연결은11의 비교 기준이며 새 결과로 복사하지 않는다. 기존 미완료 항목을 유지하면서 신규 위반/연결 회귀가 없는지 구분한다.
- 새 사본의 허용 변경 계약과 증거를 작성한다. 현재11에 고정된 검증 숫자/해시를 새 PCB에 맞춰 단순 변경하지 않는다. 전체 제조 판정은 [FAB-01~12](#jlcpcb-preflight)를 그대로 따른다. 도형 검사와 연결 완료는 노이즈·전류/열·실물 성능 합격이 아니다.
- 실행 기록에는 입력 PCB/DSN·설정·허용/제외 넷·보호 대상·도구 버전·출력 SES/PCB와 해시, 실행 시간·종료 상태, 전후 미연결/비아/DRC, 채택·거절 이유·수정량을 남긴다. 확인 가능한 AI 사용량도 기록하되 측정값이 없으면 미측정으로 적는다. 초기 설정·검사·재작업까지 포함해 효율을 비교하고 절감률을 미리 보장하지 않는다.

대안은 모든 배선을 직접 작성하거나 모든 넷을 자동배선하는 방식이다. 위 역할 분담은 중요한 전기 경로를 통제하면서 일반 연결의 반복 탐색을 줄이기 위해 선택했다. 문서화에 따른 부품 종류/수량 변화0개/장·0개/6장, 구매0원이며 제조 견적 변화는 없다. 이번 요청으로 문서의 기존 GitHub main 반영을 수행하며, 자동배선 실행·완료와 구분한다. FAB-01~12는 계속 미완료다.

---

<a id="jlcpcb-preflight"></a>
## 7. JLCPCB 시제품 PCBA 제작 전 체크리스트

등록: **2026-09-11 / S3-DRAFT-10A**. 현재 검토 **S3-DRAFT-11 / 갱신2026-09-11**. 상위: [하드웨어 요구](REQUIREMENTS.md), [PCB 제약](PCB_CONSTRAINTS.md), [로드맵 G2~G3](../../../docs/ROADMAP.md), [예산](../../../docs/BUDGET.md). 사용자가 합의한 제작 전 순서를 실제 진행표로 관리한다. 현재는 **기존 작업 8개 확인 / 제작 전 12단계 모두 미완료**다. 이 숫자는 배선 완료율이 아니다.

### 체크하는 방법

각 FAB 항목은 완료 조건을 만족한 뒤 `[ ]`를 `[x]`로 바꾸고 **검사한 리비전·근거 파일·확인일**을 함께 기록한다. 일부만 끝났으면 미완료를 유지하고 현재 상태만 갱신한다. PCB·회로·부품·배치·적층이 바뀌면 영향을 받는 항목과 최종 검사/제조 파일/제작본 확정을 다시 연다. 상위 문서는 이 절로 연결하며 같은 체크박스를 복제하지 않는다.

FAB-01과 02는 함께 반복하고, 부품 조달·제조 공정·기구 검토는 배선과 병행해 교체 여부를 일찍 확인한다. 번호는 완료까지의 의존 순서이며, 모든 확인을 뒤로 미루는 작업 지시가 아니다. 제작 전에는 설계 계산과 시험 계획을 닫고, 실제 전류·온도·스위칭 파형·DFU·FOC 시험은 시제품 수령 후 로드맵 G4에서 진행한다. **5A RMS/상은 잠정 설계 검토점이며 모터나 PCB의 확인된 정격이 아니다.**

### 지금까지 확인한 작업

아래 체크는 보존한 S2-08/S3-10A 당시의 제한된 검사 범위다. 최종11의 새 결과는 앞1절을 따른다. 모든 항목의 확인일은 **2026-09-11**이며, 제조 적합성이나 실물 성능의 완료를 뜻하지 않는다.

- [x] **기구 기준 유지:** 외곽·장착홀 4개·U4 축/모터면. 리비전 S3-10A / [기구·연결 계약](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/routing_contract10a.json).
- [x] **접속 방식 반영:** J2 3시 B.Cu 직납 패드, J1 SWD 납땜 홀 5개. 리비전 S3-10A / [기구·연결 계약](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/routing_contract10a.json).
- [x] **FET 랜드 치수 수정:** CSD18540Q5B 간격 1.100mm 복원. 리비전 S2-08 → S3-10A 유지 / [치수 수정 근거](CSD18540Q5B_FOOTPRINT.md), [보존 S2 증거](../archive/s2_draft08/hardware/controller/verification/s2/S2_AUDIT_EVIDENCE.json).
- [x] **국부 배치 조정:** 13개 부품 이동 및 확인된 HSE 층간 투영 겹침 해소. 리비전 S3-10A / [배치](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/placement_plan10.json), [클록 영역 검사](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/critical_layers10a.json).
- [x] **배선 규칙·검토 적층 반영:** 110넷/17클래스, 4층·공칭 1.6mm 저장. 리비전 S3-10A / [native 규칙 검사](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/native_assignment_audit10a.json), [적층 검사](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/stackup_native_audit.json). 공급사 적층 확정은 FAB-05/07에 남는다.
- [x] **1차 부분 배선 작성:** U/V 출력·세 상 로컬 하프브리지·게이트/측정 17개 분기·일부 신호, 선분 381개/비아 36개/zone 0개. 리비전 S3-10A / [실제 저장 기록](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/write_report10a.json).
- [x] **부분 배선 검사:** 구리 간격·단락·courtyard·동박 외곽·dangling·parity 0, 작성한 17개 분기의 연속성 확인. 리비전 S3-10A / [native DRC](../archive/s3_draft10a/hardware/controller/verification/s3/native_drc10a.json), [분기 검사](../archive/s3_draft10a/hardware/controller/verification/s3/implementation/gate_endpoints10a.json). 전체 DRC 205건과 미연결 231건은 남는다.
- [x] **재개 자료 보존:** 현재 배선 원장·증거와 P7/S2 이력 연결. 리비전 S3-10A / [S3 증거](../archive/s3_draft10a/hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json), [이번 정리 전 보존본](../archive/s3_10a_before_checklist/ARCHIVE.md). 제조 파일 묶음은 FAB-10/12에서 별도로 만든다.

### 제작 전 남은 12단계

- [ ] **FAB-01 · 전력 배선 완성**

  완료 조건: W상→J2, J5→F1→VMOT/DC-link/TVS 분배, 각 상 로컬 커패시터와 션트→벌크→입력의 고전류 GND 귀환을 완성한다. 실제 목 폭·층 전환·귀환 경로를 기록하고 기구/클록/엔코더 금지 영역을 지킨다. 현재 U/V/W 출력과 J5/F1→C_BUS4/5/6·TVS 및 C_BUS5/6의 일부 GND 귀환을 반영했다. 전체 FET/로컬캡 공급과 션트 고전류 귀환은 미완료다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-02 · 게이트·전류 측정 배선 완성**

  완료 조건: 남은 U_SH/V_GL/V_GH/W_GH의4개 분기와 긴 기존 경로를 U2 탈출부·게이트 저항·션트 탭과 함께 수정한다. GH–SH, GL–PGND/source 왕복과 SP–SN Kelvin의 연속성·경로 길이·전력 귀환 분리를 검토한다. 현재20개 분기의 연결 확인만으로 이 항목을 체크하지 않는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-03 · 나머지 전원·신호 배선 완성**

  완료 조건: MCU/DRV 공급·바이패스, charge-pump/buck, reset/BOOT, PWM/SPI/엔코더/SWD, USB/CAN을 연결한다. HSE/ADC의 민감 경로, USB self-powered 조건·ESD·차동쌍과 각 기준면을 확인한다. 실제 적층에 따른 USB 임피던스 검토는 FAB-05와 함께 닫는다. 일반 신호의 자동배선은 [제6절](#hybrid-routing)의 허용 목록과 왕복 검증을 따른다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-04 · 접지면·전원 구리 영역 작성**

  완료 조건: [쓰기 기록](../verification/s3/implementation/write_report11.json)의 V_SN 관통 비아 2개에 대해 면 분리 또는 경로 재설계를 실제 구현한 다음 GND/전원 zone과 stitching을 작성한다. Kelvin 합류 위치, 민감 신호 아래 기준면 연속성, 분할면·전력 귀환을 확인한다. 현재 zone 0이며 비아 격리는 미구현이다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-05 · 전류·열·노이즈 설계 검토**

  완료 조건: 선택한 제조 적층/동박과 실제 경로로 목·비아 분담·도통/스위칭 손실·방열 및 USB 차동 조건을 검토한다. 전력·게이트·Kelvin·buck·HSE/ADC의 루프/귀환을 확인하고, [24V 전원 계약](POWER_DESIGN_24V.md)의 외부 전원·회생·보호 의존성 중 제작을 바꾸는 미정을 해소한다. 초기 허용 시험 범위·측정점·차단 조건·합격 기준과 남은 실측 항목을 문서화한다. 실물 온도/파형 합격은 시제품 수령 후 확인한다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-06 · 제조 규칙 문제 해결**

  완료 조건: 현재 U2 방열 드릴 25건·USB 홀 간격 4건·라이브러리 68건·실크/글자104건과 이후 생긴 문제를 정리한다. 실제 주문 공정의 최소 치수·드릴·홀 간격·마스크/실크 조건과 대조하고, 수정 또는 검토 판정의 근거를 남긴다. 임의 규칙 완화나 일괄 제외로 위반을 숨기지 않는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-07 · 부품·조립 공정 확정**

  완료 조건: 정확한 MPN/LCSC 부품·재고/납기·핀/풋프린트와 정격을 대조한다. MLCC의 DC bias/높이, L1·퓨즈 등 미정과 양면 SMT·THT/수작업·스텐실·방열 비아 막음/충전 조건을 선택 공정에 맞춰 확정한다. R301 DNP/버스 종단 실장 구분을 기록한다. J1/J2는 구매 BOM·자동 실장좌표에서 제외하되 PCB 접점·넷·수작업 조립 지침은 유지한다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-08 · 실제 조립 가능성 확인**

  완료 조건: 실제 치수 또는 신뢰할 수 있는 모델로 케이스·모터·자석 간격, 양면 부품 높이, 나사/홀·플러그 간섭, 전선 출구·피복 제거·납땜 접근·장력 고정, SWD/BOOT/RESET 접근을 확인한다. 누락된 3D 모델은 실제 부품 치수로 보완한다. 현재 3D 화면만으로 조립 합격을 판정하지 않는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-09 · 최종 설계 검사**

  완료 조건: 모든 설계 수정과 zone 채우기 후 동일 리비전의 최신 native ERC/DRC를 실행한다. 미연결 0·회로 parity 0, 제조를 막는 오류 0, 남은 경고 전수 검토/판정과 기구·전기 연결·민감 경로 검사를 기록한다. 전력 패드·배선의 HSE/엔코더 예약 영역과 동일 넷 Kelvin 중간 합류도 확인한다. 과거 S3-10A의 일부 0건 결과를 최종 전체 합격으로 사용하지 않는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-10 · 제조 파일 생성·대조**

  완료 조건: 같은 확정 설계에서 Gerber·드릴·BOM·CPL 및 조립 지침을 생성한다. 별도 뷰어로 층/외곽/홀/마스크/페이스트를 확인하고, 양면 실장면·회전·1번 핀·극성·부품 매칭·DNP/J1/J2 제외가 CAD와 일치하는지 대조한다. 파일명·리비전·해시를 묶어 기록한다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-11 · 견적·발주 조건 확인**

  완료 조건: 실제 PCB/조립 수량, 선택 적층·동박·공정, 양면/THT/수작업·스텐실·부품 여유 수량·조달비·배송/세금을 포함한 견적을 확인한다. JLCPCB 미리보기의 부품 매칭·회전과 제조 파일을 대조하고, [PCBA 6개 20만 원 미만 목표](../../../docs/BUDGET.md) 대비 총액과 필요 시 소량 시제품 우선안을 정리한다. 견적 확인과 결제를 구분한다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-12 · 제작본 확정·발주 승인 기록**

  완료 조건: FAB-01~11을 같은 제작 리비전 기준으로 닫고 CAD·제조 파일·BOM/CPL·견적·검사·조립 지침의 최종 묶음과 해시를 보존한다. 상위 문서의 현재 상태, 남은 시제품 실측 위험과 수령 후 시험 계획을 맞춘다. 사용자가 실제 제출 파일·수량·금액을 검토한 최종 발주 승인을 기록한다. 체크리스트 작성 자체는 구매 승인이 아니다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

출력·주문 시 다시 대조할 공식 안내: [KiCad Gerber/드릴 생성](https://jlcpcb.com/help/article/how-to-generate-gerber-and-drill-files-in-kicad-9), [BOM/CPL 생성](https://jlcpcb.com/help/article/how-to-generate-the-bom-and-centroid-file-from-kicad), [부품 매칭 문제](https://jlcpcb.com/help/article/common-bom-and-cpl-matching-issues-and-explanations), [제조 가능 범위](https://jlcpcb.com/capabilities/pcb-capabilities). 실제 주문 옵션의 조건을 적용한다.

---

## 보존 이력 — 아래 E9/E8/A5/A6.1 내용은 현재 작업 지시가 아님

아래에는 당시의 동기화 보류, A5 배치 고정, 초기 선호 폭과20A/40A 제안을 보존한다. P7의 E9 동기화 및 S2/S3 배치·배선은 이후 작업이며, 현재 파일·전류·클래스·미완료 판정은 위 S3 절과 최신 증거를 따른다. 과거의 “현재”, “배치 검증 완료”, “프로젝트에 할당 반영” 표현은 각각 그 리비전의 상태다.

### [이력] E9 라우팅 보류 / 로컬 소자 추가

A6.1 PCB는 그대로다. E9의 C_BUS7–10과 E8 USB/NTC, R6 값·기존 핀 변경이 아직 보드에 반영되지 않았다. U상=C_BUS2/3, V상=C_BUS7/8, W상=C_BUS9/10을 해당FET/션트의 전력 귀환과 같은 로컬 루프로 배치한다. R6=2.2kΩ는 U2 SDO 가까이 둔다. [전기 보완의 배치 경계](ELECTRICAL_FIXES_E9.md)를 읽고 회로-보드 동기화·최신 ERC·보호/원가 결정을 거친다. 아래는 이전 리비전 이력이다.

### [이력] E8 routing hold — 2026-09-10

Do not start routing the current A6.1 file as if it matched the schematic. E8 adds USB-C/NTC and changes D2/D3 polarity, DRV_EN and CAN_STB. Complete [requirements/review](SCHEMATIC_REVIEW_2026-09-10.md), latest ERC and schematic-to-PCB synchronization first. USB needs a stackup-derived 90Ω differential class and a new placement review. The historical rules below remain reference material, not E8 routing clearance.

### [이력] PCB-A5 전체 라우팅 계획

- 기준일: 2026-08-22
- 기준 PCB: `../stm32G474.kicad_pcb`, PCB-A5 ROTATED DATUM
- 보드: 4층, 1.6 mm
- 현재 상태: 배치 검증 완료, 트랙 0개, zone 0개

## 1. 배치 유지 결정

PCB-A5는 PCB-A4의 검증된 전력/HSE/ADC/벅 배치를 축 중심 기준으로 30도 강체 회전한 보드다. 부품이 보드의 수직 절단면 축과 모두 평행하지는 않지만, 패드와 로컬 수동소자의 상대 위치 및 빠른 전류 루프 길이는 유지된다. KiCad는 회전된 패드에서 짧게 탈출한 뒤 45도 또는 임의각으로 전환해 배선할 수 있으므로 부품의 30도 회전 자체는 제작·전기적 차단 항목이 아니다.

직교 재배치 시험에서는 회전된 PCD52 장착홀과 J3/J5 때문에 다수의 부품 간섭이 발생했다. 따라서 배선 직전에는 PCB-A5 배치를 고정하고, 실제 라우팅 중 확인되는 국부적인 차단 요인이 없는 한 부품을 다시 움직이지 않는다.

## 2. 제안 적층 역할

정확한 유전체 두께와 동박 두께는 제조사 stack-up으로 다시 확정해야 한다.

| 층 | 우선 용도 |
|---|---|
| F.Cu | 커넥터, MCU/HSE/CAN, 윗면 로컬 신호와 DC-link/입력 구리 영역 |
| In1.Cu | 가능한 한 끊기지 않는 GND plane |
| In2.Cu | VMOT 및 3.3 V 계열 전원 분배; HSE/ADC 아래 분할 경계 금지 |
| B.Cu | DRV8323, MOSFET, 션트, AS5047P의 짧은 로컬 루프와 전력 구리 영역 |

HSE 아래에는 스위치 노드나 전력 구리 영역을 두지 않는다. U4와 자석 중심의 12 x 12 mm 영역에는 고전류 phase/VMOT 경로와 고전류 via array를 통과시키지 않는다.

## 3. 초기 라우팅 규칙

아래 폭은 배선 topology를 찾기 위한 시작값이다. 특히 `HIGH_CURRENT`의 0.60 mm는 최종 전류용 폭이 아니며, 외층 copper pour·병렬 via·열 계산으로 대체 또는 보강해야 한다.

| 클래스 | 대상 | clearance | 시작 폭 | via / drill |
|---|---|---:|---:|---:|
| Default | 일반 GPIO/SPI/SWD | 0.15 mm | 0.18 mm | 0.60 / 0.30 mm |
| SENSITIVE | HSE, ADC, SOx/CURx, VBUS sense | 0.20 mm | 0.18 mm | 0.60 / 0.30 mm |
| CAN_DIFF | CANH/CANL | 0.20 mm | 0.20 mm, pair gap 0.20 mm | 0.70 / 0.35 mm |
| GATE_DRIVE | GHx/GLx와 MOSFET gate | 0.20 mm | 0.25 mm | 0.70 / 0.35 mm |
| POWER | 3.3 V, DVDD/VCP/CPH/CPL/CB/SW | 0.20 mm | 0.50 mm | 0.80 / 0.40 mm |
| HIGH_CURRENT | VMOT/RAW, PHASE_U/V/W, SPA/B/C | 0.20 mm | 0.60 mm topology seed | 1.00 / 0.50 mm |

**이력 수치이며 현재 정격/목표가 아님:** 당시 제안한20 A 연속/40 A 단시간에 대한 최종 구리 폭과 via 개수는 제조사 동박 두께, 허용 온도 상승, 동박 면적, 병목 구간과 실측 온도를 포함해 계산할 대상으로 남았다. 자동배선 결과의 폭만으로 정격을 주장하지 않는다.

### PCB-A6.1 라우팅 진입 체크포인트

프로젝트 파일에 `SENSITIVE`, `CAN_DIFF`, `GATE_DRIVE`, `POWER`, `HIGH_CURRENT` 네트클래스와 명시적 넷 할당을 반영했다. 현재 프로젝트의 전역 최소 트랙 폭이 0.20 mm이므로 표의 0.18 mm 시작값은 `Default`와 `SENSITIVE` 모두 0.20 mm로 보수적으로 올렸다. `HIGH_CURRENT`의 0.60 mm는 경로 탐색용 시작 폭일 뿐이며 최종 20 A 정격을 의미하지 않는다.

공통 `GND`는 로직·아날로그·전력 귀환이 한 넷에 함께 있으므로 `HIGH_CURRENT`로 일괄 지정하지 않았다. In1 연속 GND plane, 션트 전력 귀환의 국부 copper pour와 병렬 via, 민감 신호의 귀환 경로를 실제 라우팅에서 구분해야 한다.

KiCad를 열기 전후에 다음 검사로 클래스 값, 넷 할당, 보드의 트랙·via·zone 수와 비제작 경고를 확인한다.

```powershell
python hardware/controller/tools/validate_routing_readiness.py
```

## 4. 고정 라우팅 순서

1. `J5 -> F1 -> DC-link` 입력과 TVS의 VMOT/GND 루프
2. 벌크 커패시터와 B.Cu 하프브리지를 연결하는 VMOT/GND via array
3. 각 상 `QH source -> QL drain` commutation copper와 J2 U/V/W
4. U2 GHx/GLx에서 R201~R206과 MOSFET gate까지 같은 면의 짧은 배선
5. QL source에서 R207~R209까지의 전력 경로와, 션트 패드에서 U2 SPx/SOx로 분리한 Kelvin 배선
6. U2의 C14/C16/C17/C18/C20/C21 및 `SW-D1-L1-C5/C22` 벅 루프
7. HSE, MCU bypass, ADC RC와 VBUS sense
8. U4 SPI/전원, CAN 차동쌍, SWD와 나머지 저속 신호
9. In1 GND plane, In2 전원 분배, stitching/thermal via와 zone 정리
10. 미연결 0, DRC 0, 전류밀도·열·3D 조립 검증

## 5. 절대 지켜야 할 경로

- R207~R209의 전력 패드와 Kelvin pickup을 같은 좁은 목으로 공유하지 않는다.
- U2 SPx는 임의의 GND plane이나 션트 뒤쪽이 아니라 해당 low-side source/션트 pickup에서 직접 되돌린다.
- GHx/GLx와 source return은 가능한 한 B.Cu에서 via 없이 짧게 만든다.
- PHASE/SW 구리 영역은 필요한 면적만 사용하고 U1 HSE/ADC, U3 CAN, U4 센서 아래로 확장하지 않는다.
- C14/C16/C17/C18/C20/C21은 먼저 담당 U2 패드에 연결한 후 plane으로 나간다.
- HSE `U1-Y1-R1-C11-C12`는 F.Cu에서 via 없이 짧게 연결한다.
- CANH/CANL은 `J3-D301-R301/U3` 사이를 분기 stub 없이 차동쌍으로 유지한다. R301은 실제 bus end일 때만 실장한다.
- GND plane을 신호 경로 아래에서 분할하지 않으며, 층 전환 신호 옆에는 return stitching via를 둔다.

## 6. 2026-08-22 자동배선 준비 시험

공식 Freerouting 2.3.0과 KiCad Specctra DSN 교환을 작업용 복사본에서 시험했다. 저장소 PCB에는 반영하지 않았다.

- 1차 시험: `HIGH_CURRENT=1.5 mm`까지 maze router에 맡기자 fanout 뒤 고전류 경로 탐색이 지나치게 길어 중단했다.
- 2차 시험: 고전류를 최종 폭이 아닌 0.60 mm topology seed로 변경했다. 첫 fanout pass에서 SMD 365개 중 238개를 fanout하고 87개가 남은 시점에 작업을 종료했다.
- 두 시험 모두 완성 `.ses` 파일이 생성되지 않았고, 저장소 PCB로 import하지 않았다.
- 결론: 자동배선은 일반 신호 topology 보조 용도로만 사용하고, 전력·게이트·Kelvin·벅·HSE는 수동 고정 경로로 다시 검토해야 한다.

## 7. 완료 판정

다음 조건을 모두 만족하기 전에는 제작 승인본이 아니다.

- 의도적으로 NC인 단일 패드 넷을 제외하고 미연결 0개
- DRC 오류 0개와 `validate_pcb_a5.py`의 배치 계약 유지
- GND return path, Kelvin pickup, gate/source, buck와 HSE 경로 육안 검토
- VMOT/PHASE/GND 병목·via array의 전류밀도와 정상상태 온도 검토
- 제조사 stack-up과 최소 rule 반영
- Fusion 360에서 커넥터 삽입, 케이블 굽힘, 캡 높이, 모터면 공극 확인
