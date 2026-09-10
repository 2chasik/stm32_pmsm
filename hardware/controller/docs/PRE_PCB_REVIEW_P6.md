# P6 — PCB 진입 검토와 A8 연결 동기화

2026-09-10 · 상위 [요구](REQUIREMENTS.md) / [배치 제약 원장](PCB_CONSTRAINTS.md) / [상태](../../../docs/PROJECT_STATUS.md).

**결과: 회로–PCB 연결은 맞췄고 J2 풋프린트의 실제 상간 short를 수정했다. 그러나 전제 검토 전부가 끝난 것은 아니다. 배치/DRC/보호 설계 미정이 있어 배선·제조 단계로 확정하지 않는다.**

## 1. 이번 요구와 파일 반영

| 요구/발견 | 실제 반영 | 아직 아닌 것 |
|---|---|---|
| 직선 절단면은 외부 전선용 | J3 CAN/J5 DC 우선, J6 USB는 원형부 허용을 원장/기구/요구/인수인계에 기록 | J6 최종 위치 결정 |
| 기존 PCB가 E9와 다름 | 95→114전기부품, 홀4 포함118. native XML 전체 핀/값/DNP/path/필드 반영 | 부품19개 위치·배선 완료 |
| R6/R7/LED/ENABLE/CAN 등 변경 누락 | E9의 저항값, D2/D3 극성, DRV_EN PB6, CAN_STB PB7/pull-up, USB/NTC/캡 반영 | 실제 펌웨어 동작 |
| J2 pad5.6>pitch5.5 | local 및 embedded pad1–3 **5.0mm**, 명목Cu gap0.50mm | 제조공차·열/전류 정격 승인 |
| 기존 기구 보존 | arc/chord/홀/U4축, 기존99개 원점/각도/면/UUID 보존 | 양면 부품 간섭이 없다는 뜻 |
| 공통 보호부 마감 검토 | [입력 후보/열](../../power_guard/INPUT_PROTECTION_REVIEW.md), [PG 보완안](../../power_guard/BRAKE_STARTUP_CLOSURE.md) 작성 | 해당 후보의 CAD 적용·실측·보호 승인 |

관절 회로5장/프로젝트/IOC/DXF는 이번에 변경하지 않았다. 임의 고가 부품 상향·구매도 없으며 관절 BOM은 **기존 E9와 동일**하다. PCB에 뒤늦게 추가한19개를 회로 BOM에 또 추가한 것으로 세지 않는다.

## 2. 기구와 전기적 요구를 어떻게 유지하나

고정: Rev-B R29.5mm, cut x77.5mm, 중심(100,100),4×Ø3.5 NPTH, 공칭4층/1.6mm. U4는 B.Cu 모터면, 높은부품/스위치/LED는 F.Cu 뚜껑면이다.

기능 블록은0/90° 기본축으로 놓되 **MLCC–high/low FET–shunt 왕복 루프, gate/source 귀환, Kelvin, buck, crystal, ADC, USB 리턴**을 함께 검토한다. 벌크는 나머지 부품을 넣은 뒤 남은 공간에만 넣는 부품이 아니다. 세부 ref/핀/우선순위와 검증 한계는 PCB_CONSTRAINTS가 단일 기준이다.

## 3. J2 패드 수정의 근거

[AMASS MR60PW-M 2023V2 도면](https://www.china-amass.com/public/upload/20240530/b96cfb0ffabb422135a2a15093576222.pdf)의 PCB LAYOUT은 pitch5.50±0.05mm, 홀Ø2.90(+0.10/0)이다. 핀지름이나 동박 외경을 지정한 수치로 오인하지 않는다.

- 기존 land5.6mm는 nominal pitch보다0.1mm 커서 이웃U/V 및V/W 구리가 겹쳤다. **배선이0개여도 실제 short가 생기는 풋프린트**였다.
- pad1(roundrect)/pad2·3(circle) 외경을 모두5.0mm로 조정했다. 중심/각도/형상/홀3.0/slots0.9×2.0은 유지했다. nominal annular ring1.0mm/gap0.50mm다.
- 도면의 Cu외경은 미지정이므로5.0mm는 우리 선택이다. 현재hole/slot nominal은 도면 허용상한에 있어 **JLC 완성홀 공차와 실제 삽입을 제조 전 확인**한다. 이 수정으로35A 동작까지 승인하지 않는다.
- local/embedded land 치수와gap, 이전5.6mm 오류를 검출하는 회귀검사를 추가했다.

## 4. native 검사 — 실제 실행과 실패도 기록

KiCad10.0.5, 별도runtime/config, 새output, 각 작업≤60초. source hash가 보존됐으며 registry 초기화·관리자 실행·추가DRC ignore는 하지 않았다.

| 실행 | 결과 |
|---|---|
| E9 native ERC | **5시트,위반0,exit0,stderr없음** |
| E9 native XML | 114전기부품,110nets,exit0 |
| A6.1 첫DRC30초 | timeout, own worker종료, 출력없음. 무한 반복하지 않음 |
| A6.1 SVG → DRC60초 재시도 | SVG 정상, DRC13.35초 종료.173위반/241미연결/228parity |
| 첫동기화 DRC | netescape3개 불일치 및sandbox HKCU stderr. 불완전 실행기록 보존 |
| exact U4 netescape 보완 후 | 일반 사용자 격리 재검사,247위반/296미연결/**parity0**,exit5,stderr없음 |
| **최종 J2 수정 후 DRC** | **231위반/296미연결/parity0**,13.29초 종료,exit5,stderr없음 |
| 최종 양면Cu/Fab SVG | exit0,4개 SVG. 도형 확인용이며 assembly 도면이 아님 |

ERC 기본 ignored4: single_global_label,four_way_junction,simulation_model_issue,footprint_filter.
DRC 기본 ignored5: missing_courtyard,track_not_centered_on_via,tuning_profile_track_geometries,footprint_filters_mismatch,footprint_type_mismatch. 원래 정책 그대로이며 각각 보고서에도 들어 있다.

자료: [native ERC](../verification/p6/native_erc_initial.json), [native XML](../verification/p6/native_netlist.xml), [최종 native DRC](../verification/p6/native_drc_final.json), [run records](../verification/p6/run_records/), [최종 정적 체크](../verification/p6/constraints_final.json), [현재 입력/hash 증거](../verification/p6/P6_AUDIT_EVIDENCE.json).

보조 Python 동기화는 native LoadBoard/SaveBoard를 사용하고45초 watchdog·새output·baseline hash검사를 둔다. 두번째 board load에서 이미지 handler 중복 등록 메시지가13줄 나왔으나 process exit0이고, 이어서 별도 CLI에서 저장본을 다시 읽어 DRC/parity를 검사했다. 이 메시지를 memory crash로 오인하거나 감추지 않는다.

XML의 pin이름 속 slash는 board 내부 escape와 다르게 export되어 U4의 자동net2개에 한정해 정확한alias를 적용했다. 계층구분 slash를 일괄 치환하지 않았으며 native parity0으로 대조했다.

## 5. 남은 DRC를 읽는 법

| 유형 | 보고 항목 수 | 처리 |
|---|---:|---|
| shorting_items |14| U2 반대면EP/thermal via와MCU 영역 충돌. **실제 재배치 필요** |
| clearance / hole_clearance |30 /4| 양면·관통패드·홀 주변 실제 이격 검토 |
| courtyards_overlap / copper_edge_clearance |1 /8| 실제 외곽/몸체/동박 확인. 커넥터 몸체 외부 돌출과 납땜패드 경계 구분 |
| drill_out_of_range |25| U2 footprint내 thermal via의0.2mm drill과현재project규칙 충돌. 제조 공정/방열과 함께검토; 무조건rule낮추지않음 |
| solder_mask_bridge |14| 실제 패드/마스크 의도·조립 공정 확인 |
| lib_footprint_mismatch |70| 기존 embedded 도형과 현재 library 비교 필요. 이번에 bareID를 fullID로복구해 비교가가능해짐. 일괄재생성으로배치변경금지 |
| text_height / silk_overlap / silk_over_copper / silk_edge_clearance |27 /7 /27 /4| 배치 고정 후 실제 실크/문자 정리 |

이 수는 독립 결함 수가 아니라 native보고 항목 수다. 같은 패드쌍이 여러층에 중복 집계된다. 새19개/필드/넷 동기화 때문에 시작173과끝231을 단순 품질 점수로 비교하지 않는다. **미연결296개는 아직배선0인 상태의 연결 요구**다.

U2 신호pad1–48은정상B.Cu다. stock QFN ThermalVias footprint 자체에49=GND 반대면5.15×5.15mm패드와25개관통 thermal via가 있어 F.Cu U1과충돌한다. **잘못된뒤집기나 회전이라고단정하지않고,방열부를보존한클러스터이동으로해결**한다. 이번은연결동기화범위여서위치는아직바꾸지않았다.

native SVG Cu에서J2 copper분리/U2양면충돌을시각확인했다. Fab SVG는기존필드문자겹침이많고fit-page-to-board로외부parking이범위밖일수있다. 깨끗한assembly그림/전체부품배치검증으로사용하지않는다. parking은actualCAD와정적outside목록으로확인한다.

## 6. 다음 단계와 문서 재개

다음은 **S2 실제부품군배치**다. U2양면방열영역→MCU/전력단분리→세상로컬C/gate/Kelvin→buck/센서/HSE→신규USB/NTC→서비스정리 후 중간CAD를사용자가확인한다. 외곽/홀/축을바꾸거나thermalvia를지워빈공간을만들지않는다.

보호검토는병행한다. D4/D5 clamp·Q3고온/차단꼬리·제동PG/REF기동·L1/분기보호가남으므로 'PCB전제전체완료'로표시하지않는다. 실측은시제품이필요하며 **설계초안/시험용제작/최종제조/통전ARM**을구분한다.

읽기전용 재현:

```powershell
node hardware/controller/tools/verify_pre_pcb.js
node hardware/controller/tools/check_pcb_constraints.js --self-test
node hardware/power_guard/tools/check_input_protection.js --self-test
node hardware/power_guard/tools/check_brake_pg_clamp.js --self-test
```

새 정적 도구의 strict는 qualified=false/exit1을 유지한다. 기본 자체검사24/34/20개는 각각geometry·입력계산·PG계산 회귀다. 실물성공률/정격보증이아니다. 원본반영은hash확인·복구백업후대상파일만복사하며,배포기록은로컬작업stage에남긴다. commit/push/발주/실물실행은하지않았다.
