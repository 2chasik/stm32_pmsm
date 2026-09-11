# PCB 배선 계획 — S3-DRAFT-10A

갱신: 2026-09-11. 상위 요구: [하드웨어 요구](REQUIREMENTS.md), [PCB 제약 원장](PCB_CONSTRAINTS.md), [24V 전력 검토](POWER_DESIGN_24V.md). 사용자는 S2-08의 양면 배치를 확인한 뒤 실제 배선과 필요한 부품 이동을 승인했다.

현재 작업 파일은 [S3-DRAFT-10A PCB](../verification/s3/candidate10a/stm32G474.kicad_pcb)와 같은 폴더의 프로젝트·회로·라이브러리다. **배선 일부를 파일에 반영한 검토 사본이며, 전체 배선·제조·구동 검증은 미완료다.** 최신 파일과 검사 수치는 [S3 검증 증거](../verification/s3/S3_AUDIT_EVIDENCE.json)가 소유하며, 재개 입구는 [S3 안내](../verification/s3/README.md)와 [현재 상태](../../../docs/PROJECT_STATUS.md)다. 원본 P7 및 S2-08을 덮어쓰지 않는다.

## 1. 현재 파일 반영 범위와 검사 경계

| 항목 | S3-DRAFT-10A 상태 |
|---|---|
| 대상 PCB SHA-256 | `87757a82ca570801ee78f285fb145bbdc28a5552334e944d8d62df5f5aea5b91` |
| 배선 | segment381개, via36개, zone0개 |
| 배선 구성 | 전력95segment/24via + gate/SH/Kelvin/PGND17개 연결의234segment/12via + F.Cu 신호52segment |
| 기구·연결 | 외곽·4개 장착홀·U4 축/모터면·J2 3시 위치 및 기존 전기 연결 유지 |
| 배치 | 기존6개(C15, R201, R203, R204, TH501, R13)와 W상 묶음7개, 합계13개 이동. C11/R302 유지 |
| native 검사 | KiCad10.0.5, 위반205건·미연결231건·회로도 parity0건 |
| 통과한 도형 항목 | 구리 공간거리·단락·courtyard·동박 외곽·dangling 위반0건 |
| 남은205건 | U2 방열 드릴25, USB 홀 간격4, 라이브러리 불일치68, 실크/글자108 |
| 실물 검증 | 전류·온도·스위칭 파형·USB 신호·조립 시험 없음 |

DRC의 구리 간격 통과는 노이즈·게이트 왕복 루프·Kelvin 분리·상전류 정격의 합격이 아니다. 미연결231건과 남은 제조 규칙 위반을 숨기거나 ignore로 제거하지 않는다. 실제 검사 입력·출력과 보존 관계는 [최종 native 보고서](../verification/s3/native_drc10a.json) 및 S3 증거에서 추적한다.

2026-09-11 문서 정리 중 프로젝트 파일의 저장 표현 차이를 확인했다. [정확한 두 파일 비교](../verification/s3/implementation/project_serialization10a.json)에서 클래스 순서와 빈 legacy assignment의 `{}`→`null`만 달랐고, 클래스 값·priority·110개 할당 패턴·나머지 설정은 동일했다. native 결과는 [검사 당시 프로젝트 원본](../verification/s3/implementation/audited_project10a.kicad_pro)에 계속 결속한다. 현재 프로젝트와 PCB를 덮어쓰지 않았으며 새로운 native 검사 합격으로 바꾸지 않았다. 로컬 UI 상태인 `.prl`은 설계 입력에서 제외하고 [관찰된 차이](../archive/s3_10a_before_checklist/SNAPSHOT.json)를 보존한다.

[층간 투영 검사](../verification/s3/implementation/critical_layers10a.json)는 최종 PCB의 감시 대상92개 경로·34개 패드를 HSE4개 courtyard, F.Cu HSE 배선10개, MCU clock 패드2개와 대조해 경로/패드 겹침0을 확인했다. 이 특정 배치 문제는 해결했으며, 접지면·전체 귀환·EMI를 포함한 노이즈 검증은 여전히 미완료다.

## 2. 배선 때문에 바꾼 배치

| Ref | S2-08 → S3-10A 위치/각도/면 | 이유와 남은 조건 |
|---|---|---|
| C15 | (107,95,180°,B) → (107,96.5,180°,B) | U2 아래 출력 핀의 초기 탈출 공간 확보. 드라이버 VMOT 디커플링 왕복은 아직 검토 중 |
| R201 | (108.5,98.4,0°,B) → (108.5,98.9,0°,B) | C15와의 도형 간섭을 피하고 U상 게이트 저항 연결 유지 |
| R203 | (111,105.6,-90°,B) → (111,103.7,-90°,B) | V상 source–션트 전력 통로 확보. 길어진 게이트 경로는 재검토 대상 |
| R204 | (109.1,105.6,-90°,B) → (109.1,103.5,-90°,B) | 기존 위치와 y104.5 시험안으로는1.5mm SPB 통로가 막힘; 북쪽 이동으로 도형 간섭 해소 |
| TH501 | (119,100.5,90°,F) → (118,100.5,90°,F) | Q2 반대면의 온도 센서 위치를 유지하며 U상3mm F.Cu 통로 확보 |
| R13 | (117,100,90°,F) → (108,104,90°,F) | 이동한 TH501과 courtyard 충돌 해소. 전원 LED D2까지 직선거리5.00→5.66mm |
| Q5 | (86.5,92,90°,B) → (85.5,91.5,90°,B) | 아래 W상 묶음 이동 사유 적용 |
| Q6 | (93,92,-90°,B) → (92,91.5,-90°,B) | 동일 |
| R205 | (84.6,97.4,90°,B) → (83.6,96.9,90°,B) | 동일 |
| R206 | (97,91.8,90°,B) → (96,91.3,90°,B) | 동일 |
| R209 | (91.9,84.1,90°,B) → (90.9,83.6,90°,B) | 동일 |
| C_BUS9 | (87.2,85,90°,B) → (86.2,84.5,90°,B) | 동일 |
| C_BUS10 | (84.6,86.6,90°,B) → (83.6,86.1,90°,B) | 동일 |

W상7개는 상대 배치·각도·면을 유지한 채 **전체를 왼쪽1.0mm·위쪽0.5mm** 옮겼다. W 로컬 전력 배선14개도 같은 만큼 이동하고 해당 게이트·측정 연결의 말단을 보완했다. x방향만1mm 옮긴 안에서는 Q6 drain finger와 로컬 halfbridge 배선이 C11의 투영 영역에 남았고, y방향0.5mm 보완으로 HSE 부품 및 MCU clock 핀 아래의 phase 구리를 피했다. HSE 부품을 움직이는 대안은 채택하지 않아 C11/R302를 유지했다. 좌표는 [최종 배치 계획](../verification/s3/implementation/placement_plan10.json)을 따른다.

부품을 추가하거나 교체하지 않아 **S2-08 대비 구매 부품 수·BOM 수량 변화는1장당0개,6장 합계0개**다. 앞선 S2의 J1 구매 커넥터 제거는 이번 배치 변경과 별도 이력이다. 새 배선·비아·적층의 실제 제조비 영향은 미견적이며6개 PCBA20만 원 목표의 달성을 보장하지 않는다.

기존 배치를 유지하면서 모든 상을 B.Cu3mm로 연결하는 안은 통로가 막혔다. 이번에는 고정 기구와 J2를 유지하고 소수 부품 이동·층 전환으로 구체적인 경로를 만들었다. 이것을 최종 전기적 배치로 고정하지 않는다. 다음 검토에서는 게이트·SH·Kelvin·전력 귀환을 함께 줄이기 위해 해당 묶음의 배치를 다시 조정할 수 있다.

## 3. 실제 규칙과 검토용 적층

S3의 **새 프로젝트에110개 넷과17개 클래스의 실효 적용을 확인**했다. 원본 P7/S2 `.pro`에 사라졌던40개 할당을 복원한 것이 아니며 원본 프로젝트는 보존한다. [규칙 적용 기록](../verification/s3/implementation/applied_rule_record.json), [최종 native 할당 검사](../verification/s3/implementation/native_assignment_audit10a.json), [폭 규칙 해석](../verification/s3/implementation/width_rule_compatibility.json)을 함께 본다.

현재 전역 최소 배선 폭/구리 간격은 각각0.20/0.20mm, 일반 홀 최소0.30mm, 홀 간격0.25mm다. netclass의 선호 폭은 모든 분기에 강제되는 최소 폭이 아니다. GND·SPA/B/C·PHASE 넷은 전력과 드라이버/측정 가지가 섞여 있어 실제 목적과 병목을 별도로 검사한다. 넷 분류 통과만으로3mm 전력 폭이나 Kelvin 분리가 보장되지 않는다.

| 층 | 현재 검토용 두께 | 현재 반영/다음 역할 |
|---|---:|---|
| F.Cu | 0.035mm | MCU·HSE·ADC 등의 일부 신호와 U상 출력 경로 |
| In1.Cu | 0.0152mm | 끊기지 않는 GND 기준면으로 예약. 현재 zone0이므로 접지면이 완성된 상태가 아님 |
| In2.Cu | 0.0152mm | V상 출력 경로 반영. W상 출력은 삭제했으며 VMOT 및 다른 전원 분배·귀환과의 관계는 미완료 |
| B.Cu | 0.035mm | 하프브리지·션트·로컬 캡과 일부 게이트/측정 신호 |

JLC4층 검토 적층은 공칭1.6mm이며 구리4층·유전체3층, 합계7개 재료층의 두께는1.5862mm다. 최종10A의 [native 저장·재로드 기록](../verification/s3/implementation/write_report10a.json)에서 입력과 저장 PCB 모두 적층 존재 및 각 층 값의 보존을 확인했다. **제조사가 확정한 주문 적층이나 임피던스 검증 결과가 아니다.** 이 검토 적층을 기준으로 USB 차동 폭/간격과 실제 제조 조건을 확정해야 한다. 과거에 가정한 내층35µm 손실 계산을 현재 In2의15.2µm에 그대로 적용하지 않는다.

수정 이력: 초기10은 CRLF 줄바꿈으로 인해 적층 삽입 치환이 실행되지 않았으며,10A에서 줄바꿈을 정규화해 적층을 정확히 삽입하고 저장 후 적층·DRC·층간 투영·연결을 다시 검사했다; 부품 배치와381segment/36via의 기하는 유지했다.

## 4. 반영한 전력 경로와 미완성 루프

[최종 전력 경로 기록](../verification/s3/implementation/power_routes10.json)은 MOSFET의 병렬 source 패드, 세 상의 high-source→low-drain, low-source→션트 pad1, 로컬 MLCC 양극→VMOT drain 및 J2의 **U/V 출구**를 포함한다. 합계95segment/24via이며 **W상 회로에서 J2.3까지 출력 연결은 아직 없다.**

| 상 | 주 출력 경로 | 여전히 필요한 검토 |
|---|---|---|
| U | F.Cu3mm,9.36mm; 양끝6개씩0.60/0.30mm 비아 | 2mm collector·source 팬아웃·층 전환의 전류 분담과 발열 |
| V | In2.Cu3mm,22.81mm; 양끝6개씩 비아 | 15.2µm 내층 동박·로컬1.5mm 경로·게이트 우회와의 관계 |
| W | 로컬 halfbridge·션트·MLCC 양극만 반영; J2.3 출력 미연결 | HSE와 중앙 엔코더 구역을 피하는 출력 경로를 새로 설계 |

패드 팬아웃은0.65mm의 병렬 가지이며1.0/1.5/2.0mm 구간도 있다. 이들을3mm 주경로에 포함해 폭을 과장하지 않는다. U/V 비아 배열의 전류가 균등하다고 가정하지 않는다. 현재 남은 선의 폭과 실제 길이는 최종 전력 기록의 `segmentGroups`에서 확인한다.

**채택하지 않은09B 출력 이력:** W의 In2 3mm/50.45mm 출력과 전환 비아 가지가 HSE 아래를 지나, 관련30segment·12via를 최종10A에 채택하지 않았다. 당시0.65mm의7.74/7.04mm W 비아 분기도 함께 삭제되어 현재 배선이 아니다. 새 픽업 위치를 시험한59.88mm 북쪽 우회도 채택하지 않았다. 출력 삭제와 위의 W 부품 묶음 이동으로 확인된 HSE 층간 교차를 해소했으며, W 출력을 미연결 상태로 명확히 남겼다.

현재 모터의 확인된 정격 상전류는 없다. **5A RMS/상은 잠정 PCB 검토점이고, 향후0.5A 피크부터 시작하는 안은 전류 offset·추종·차단·발열 및 로컬 제어를 검증한 뒤의 시험 제안**이다. 1A 피크 단계도 같은 조건을 갖는다. 과거20A 연속/40A 단시간 수치는 현재 요구나 확인된 모터 사양이 아니다. 10A 순간 상한 검토안에도 허용 지속시간은 확정하지 않았다.

전류·열 검토는 현재 남은 U/V 경로와 새로 설계할 W 경로의 실제 동박 두께·길이·폭으로 다시 진행한다. 폐기된 W 출력의 손실 계산을 현10A의 성능 근거로 사용하지 않는다. 저항 손실 계산만으로 실제 기판 온도나5A 정격을 예측할 수 없으며 비아·목·스위칭 손실·방열 경로와 제조 편차를 포함한 후 실측해야 한다.

VMOT_RAW의 J5.2→F1.1, F1.2 이후 VMOT의 입력/벌크 캡·TVS·세 상 분배, 각 션트 pad2→로컬 캡 pad2→벌크→J5.1의 **고전류 GND 귀환은 아직 완성되지 않았다.** 일부 가는 PGND·SN 배선이 존재해도 그 선이 상전류를 운반하는 귀환망을 대신하지 않는다. zone0 상태이므로 로컬 스위칭 전류 루프가 닫혔다고 할 수 없다. 다음 전원 배선에서는 F1을 제자리180° 회전해 RAW를 북쪽, fused VMOT를 남쪽으로 두는 대안을 비교할 수 있으나 현재 파일에는 반영하지 않았다.

## 5. 게이트·SH·Kelvin의 다음 수정

게이트·SH·Kelvin·PGND의 계획24개 연결 중 최종 CAD에 남긴 것은17개,234segment/12via다. 최초 후보의 **W_SH31.44mm/22개 segment는 엔코더 중앙 구역을 통과해 제거했으며 최종10A에도 없다.** 미연결은 `U_SH`, `V_SH`, `W_SH`, `W_GH`, `V_GL`, `U_SP`, `W_SP`의7개다. [최종 적용 계획](../verification/s3/implementation/routing_plan10a.json), [최종 게이트 경로](../verification/s3/implementation/gate_routes10a.json), [말단 연결 검사](../verification/s3/implementation/gate_endpoints10a.json)를 따른다. 앞선18개 연결 후보를 최종17개의 완료 증거로 사용하지 않는다.

남아 있는 선도 전기적 검토를 완료한 것이 아니다. 예를 들어 V_PGND34.45mm, V_SN27.52mm, V 저항→gate 우회 등은 공간거리만 확인한 긴 경로다. GH–SH 왕복, GL–PGND/source 왕복, SP–SN Kelvin 두 선을 묶어 재배치·재배선하고 길이·가까운 리턴·상전류 경로와의 분리를 다시 확인한다. 낮은 쪽 gate의 기준은U2.2 PGND이며 SP/SN을 gate 리턴으로 대신 사용하지 않는다.

U2 아래 핀 탈출부에서 기존 신호끼리 막히는 지점이 있어, 미연결 한 선씩을 추가하기보다 **U2 탈출부와 V/W 게이트 저항·션트 탭의 묶음을 함께 조정**하는 것이 다음 작업이다. [이전 미연결 진단](../verification/s3/implementation/gate_unrouted_diagnosis.json)은 당시 배치에서 빈 비아 자리를 찾은 기록이며, 현재 완성 경로가 아니다. 그 결과만으로 추가 게이트 경로가 확보됐다고 판정하지 않는다.

GND와 같은 넷인 SN의 Kelvin 비아가 나중에 In1 GND plane에 중간 접속하면 별도 측정 경로가 훼손될 수 있다. 접지층을 채우기 전에 해당 비아/탭의 plane 연결과 전력 귀환의 합류 위치를 명시적으로 검토한다. 엔코더 중앙12×12mm 구역은 고전류/스위칭 경로에서 제외하고, HSE·ADC 아래의 분할/스위칭 구리도 별도 확인한다.

## 6. 이어갈 순서와 완료 기준

아래는 배선 작업의 기술적 순서다. 제작까지의 체크 상태는 [제7절의 FAB-01~12](#jlcpcb-preflight) 한 곳에서 관리한다. 전력 통로와 드라이버 탈출부는 함께 조정한다.

1. 최종10A와 증거 hash를 확인하고 새 사본에서 시작한다. 기존 파일을 연 GUI에 덮어쓰지 않는다.
2. U2의 gate/SH/PGND/SP/SN 탈출부를 묶어 짧게 다시 배선하고7개 미연결을 해결한다. 기존 긴17개를 전기적 검토 없이 고정하지 않는다.
3. W상→J2.3 출력, J5→F1→DC-link/TVS의 공급과 고전류 GND 귀환, 상별 로컬 MLCC 왕복, U2 VMOT/charge-pump 및 buck 공급·귀환을 완성한다. HSE/MCU clock 핀/중앙 엔코더의 층간 금지 영역을 지키고, 좁은 목·층 전환·비아 전류 분담을 실제 두께로 재계산한다.
4. 일부 반영된 HSE/ADC/로컬 신호를 기준면과 함께 확인하고, 남은 MCU·엔코더·SWD·전원 배선을 잇는다. USB/CAN은 쌍 이름 인식, 실제 적층에 따른 차동 조건, ESD 위치·stub·리턴·전원 조건을 확인해 배선한다. USB는 외부 DC self-powered 조건을 유지하며 클래스 적용만으로90Ω을 달성했다고 하지 않는다.
5. Kelvin 연결 의도를 지킨 In1 GND plane과 전원 구리 영역·stitching을 작성하고 native DRC·미연결·회로도 parity를 다시 검사한다. USB NPTH0.1944mm 및 방열 홀25개의 제조 공정 문제를 해결하고 실크/라이브러리도 정리한다.
6. 미연결0과 DRC 정리 외에 전력·게이트·Kelvin·buck·USB의 전기 검토, 전선/나사/납땜·높이의 조립 검토와 실제 제작 견적을 완료해야 제조 승인 검토로 넘어간다. 실제 통전·ARM·모터 동작은 검증된 로컬 제어와 별도의 해당 시험 범위가 필요하다.

---

<a id="jlcpcb-preflight"></a>
## 7. JLCPCB 시제품 PCBA 제작 전 체크리스트

등록: **2026-09-11 / S3-DRAFT-10A**. 상위: [하드웨어 요구](REQUIREMENTS.md), [PCB 제약](PCB_CONSTRAINTS.md), [로드맵 G2~G3](../../../docs/ROADMAP.md), [예산](../../../docs/BUDGET.md). 사용자가 합의한 제작 전 순서를 실제 진행표로 관리한다. 현재는 **기존 작업 8개 확인 / 제작 전 12단계 모두 미완료**다. 이 숫자는 배선 완료율이 아니다.

### 체크하는 방법

각 FAB 항목은 완료 조건을 만족한 뒤 `[ ]`를 `[x]`로 바꾸고 **검사한 리비전·근거 파일·확인일**을 함께 기록한다. 일부만 끝났으면 미완료를 유지하고 현재 상태만 갱신한다. PCB·회로·부품·배치·적층이 바뀌면 영향을 받는 항목과 최종 검사/제조 파일/제작본 확정을 다시 연다. 상위 문서는 이 절로 연결하며 같은 체크박스를 복제하지 않는다.

FAB-01과 02는 함께 반복하고, 부품 조달·제조 공정·기구 검토는 배선과 병행해 교체 여부를 일찍 확인한다. 번호는 완료까지의 의존 순서이며, 모든 확인을 뒤로 미루는 작업 지시가 아니다. 제작 전에는 설계 계산과 시험 계획을 닫고, 실제 전류·온도·스위칭 파형·DFU·FOC 시험은 시제품 수령 후 로드맵 G4에서 진행한다. **5A RMS/상은 잠정 설계 검토점이며 모터나 PCB의 확인된 정격이 아니다.**

### 지금까지 확인한 작업

아래 체크는 S2-08에서 이어받은 변경과 S3-10A의 제한된 검사 범위다. 모든 항목의 확인일은 **2026-09-11**이며, 제조 적합성이나 실물 성능의 완료를 뜻하지 않는다.

- [x] **기구 기준 유지:** 외곽·장착홀 4개·U4 축/모터면. 리비전 S3-10A / [기구·연결 계약](../verification/s3/implementation/routing_contract10a.json).
- [x] **접속 방식 반영:** J2 3시 B.Cu 직납 패드, J1 SWD 납땜 홀 5개. 리비전 S3-10A / [기구·연결 계약](../verification/s3/implementation/routing_contract10a.json).
- [x] **FET 랜드 치수 수정:** CSD18540Q5B 간격 1.100mm 복원. 리비전 S2-08 → S3-10A 유지 / [치수 수정 근거](CSD18540Q5B_FOOTPRINT.md), [보존 S2 증거](../archive/s2_draft08/hardware/controller/verification/s2/S2_AUDIT_EVIDENCE.json).
- [x] **국부 배치 조정:** 13개 부품 이동 및 확인된 HSE 층간 투영 겹침 해소. 리비전 S3-10A / [배치](../verification/s3/implementation/placement_plan10.json), [클록 영역 검사](../verification/s3/implementation/critical_layers10a.json).
- [x] **배선 규칙·검토 적층 반영:** 110넷/17클래스, 4층·공칭 1.6mm 저장. 리비전 S3-10A / [native 규칙 검사](../verification/s3/implementation/native_assignment_audit10a.json), [적층 검사](../verification/s3/implementation/stackup_native_audit.json). 공급사 적층 확정은 FAB-05/07에 남는다.
- [x] **1차 부분 배선 작성:** U/V 출력·세 상 로컬 하프브리지·게이트/측정 17개 분기·일부 신호, 선분 381개/비아 36개/zone 0개. 리비전 S3-10A / [실제 저장 기록](../verification/s3/implementation/write_report10a.json).
- [x] **부분 배선 검사:** 구리 간격·단락·courtyard·동박 외곽·dangling·parity 0, 작성한 17개 분기의 연속성 확인. 리비전 S3-10A / [native DRC](../verification/s3/native_drc10a.json), [분기 검사](../verification/s3/implementation/gate_endpoints10a.json). 전체 DRC 205건과 미연결 231건은 남는다.
- [x] **재개 자료 보존:** 현재 배선 원장·증거와 P7/S2 이력 연결. 리비전 S3-10A / [S3 증거](../verification/s3/S3_AUDIT_EVIDENCE.json), [이번 정리 전 보존본](../archive/s3_10a_before_checklist/ARCHIVE.md). 제조 파일 묶음은 FAB-10/12에서 별도로 만든다.

### 제작 전 남은 12단계

- [ ] **FAB-01 · 전력 배선 완성**

  완료 조건: W상→J2, J5→F1→VMOT/DC-link/TVS 분배, 각 상 로컬 커패시터와 션트→벌크→입력의 고전류 GND 귀환을 완성한다. 실제 목 폭·층 전환·귀환 경로를 기록하고 기구/클록/엔코더 금지 영역을 지킨다. 현재 U/V 출력과 로컬 배선은 일부 존재하며 W 출력·공급·귀환은 미완료다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-02 · 게이트·전류 측정 배선 완성**

  완료 조건: U_SH/U_SP/V_GL/V_SH/W_GH/W_SP/W_SH의 7개 분기와 긴 기존 경로를 U2 탈출부·게이트 저항·션트 탭과 함께 수정한다. GH–SH, GL–PGND/source 왕복과 SP–SN Kelvin의 연속성·경로 길이·전력 귀환 분리를 검토한다. 현재 17개 분기의 연결 확인만으로 이 항목을 체크하지 않는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-03 · 나머지 전원·신호 배선 완성**

  완료 조건: MCU/DRV 공급·바이패스, charge-pump/buck, reset/BOOT, PWM/SPI/엔코더/SWD, USB/CAN을 연결한다. HSE/ADC의 민감 경로, USB self-powered 조건·ESD·차동쌍과 각 기준면을 확인한다. 실제 적층에 따른 USB 임피던스 검토는 FAB-05와 함께 닫는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-04 · 접지면·전원 구리 영역 작성**

  완료 조건: [쓰기 기록](../verification/s3/implementation/write_report10a.json)의 V_SN 관통 비아 2개에 대해 면 분리 또는 경로 재설계를 실제 구현한 다음 GND/전원 zone과 stitching을 작성한다. Kelvin 합류 위치, 민감 신호 아래 기준면 연속성, 분할면·전력 귀환을 확인한다. 현재 zone 0이며 비아 격리는 미구현이다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-05 · 전류·열·노이즈 설계 검토**

  완료 조건: 선택한 제조 적층/동박과 실제 경로로 목·비아 분담·도통/스위칭 손실·방열 및 USB 차동 조건을 검토한다. 전력·게이트·Kelvin·buck·HSE/ADC의 루프/귀환을 확인하고, [24V 전원 계약](POWER_DESIGN_24V.md)의 외부 전원·회생·보호 의존성 중 제작을 바꾸는 미정을 해소한다. 초기 허용 시험 범위·측정점·차단 조건·합격 기준과 남은 실측 항목을 문서화한다. 실물 온도/파형 합격은 시제품 수령 후 확인한다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-06 · 제조 규칙 문제 해결**

  완료 조건: 현재 U2 방열 드릴 25건·USB 홀 간격 4건·라이브러리 68건·실크/글자 108건과 이후 생긴 문제를 정리한다. 실제 주문 공정의 최소 치수·드릴·홀 간격·마스크/실크 조건과 대조하고, 수정 또는 검토 판정의 근거를 남긴다. 임의 규칙 완화나 일괄 제외로 위반을 숨기지 않는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-07 · 부품·조립 공정 확정**

  완료 조건: 정확한 MPN/LCSC 부품·재고/납기·핀/풋프린트와 정격을 대조한다. MLCC의 DC bias/높이, L1·퓨즈 등 미정과 양면 SMT·THT/수작업·스텐실·방열 비아 막음/충전 조건을 선택 공정에 맞춰 확정한다. R301 DNP/버스 종단 실장 구분을 기록한다. J1/J2는 구매 BOM·자동 실장좌표에서 제외하되 PCB 접점·넷·수작업 조립 지침은 유지한다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-08 · 실제 조립 가능성 확인**

  완료 조건: 실제 치수 또는 신뢰할 수 있는 모델로 케이스·모터·자석 간격, 양면 부품 높이, 나사/홀·플러그 간섭, 전선 출구·피복 제거·납땜 접근·장력 고정, SWD/BOOT/RESET 접근을 확인한다. 누락된 3D 모델은 실제 부품 치수로 보완한다. 현재 3D 화면만으로 조립 합격을 판정하지 않는다.

  완료 기록: 리비전 — / 근거 — / 확인일 —

- [ ] **FAB-09 · 최종 설계 검사**

  완료 조건: 모든 설계 수정과 zone 채우기 후 동일 리비전의 최신 native ERC/DRC를 실행한다. 미연결 0·회로 parity 0, 제조를 막는 오류 0, 남은 경고 전수 검토/판정과 기구·전기 연결·민감 경로 검사를 기록한다. 과거 S3-10A의 일부 0건 결과를 최종 전체 합격으로 사용하지 않는다.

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
