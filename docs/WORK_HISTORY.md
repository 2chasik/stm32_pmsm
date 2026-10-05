# 전체 작업 이력

## 2026-10-05 E16 PCB 최신 저장본 GitHub 보관

- 사용자 요청에 따라 critical07 부분 배선, 관련 배치/배선/자동배선 시험과 검증 원본, 보기 도구, 상태·인수인계를 기존 origin/main에 게시하는 체크포인트다. CAD 자체를 변경하거나 배선 합격 판정을 바꾸지 않는다.
- 회로/IOC/문서 회귀 및 PCB·보호 입력 해시를 확인하고 [게시 검사](../hardware/controller/verification/e16_pcb_2026-09-21/publication-2026-10-05.json)에 남긴다. native DRC/자동배선은 재실행하지 않으며 기존 실패를 보존한다.
- KiCad/Freerouting의 기기별 임시 profile과 잠금·캐시는 Git에서 제외하고, run result.json·DSN/SES·검사 로그는 보존한다. 구매·제조·통전 없음. 게시 결과는 이 체크포인트의 Git commit/origin/main으로 확인한다.

## 2026-09-22 E16 전력 배치·로컬 배선 마감

- B01/B06/B07의 입력·CP/VM·벅과 귀환 일부, gate 저항6개 말단·벅 출력 sense를 critical07에 저장했다. 국부 gate 연결과 native copper/short/courtyard 검사 결과, 중앙 배제 영역·전체 gate 길이의 실패를 구분해 [증거](../hardware/controller/verification/e16_pcb_2026-09-21/README.md)에 기록했다. 전체 P/R/A/I는 미통과다.
- 기구·전기 계약/원본 해시와 정적 회귀를 확인하고 환경/상태/인수인계를 최신 사본에 맞췄다. 사용자의 오늘 마감 요청에 따라 다음 배선은 중단했다. 다음 시작은 전역 배치·중앙 고전류 귀환 통로 수정이며 도구 설치/A0 시험 반복이 아니다.
- 부품 종류/수량·구매 변화0. 외부 P7/IOC·원본 CAD 보존, 새 native ERC/제조/통전/commit/push 미실시.

## 2026-09-21 E16 PCB 동기화·배치 시험·선택 자동배선

- 사용자7651662 재개 요청과 F14/B4mm+중앙 포켓 승인을 반영하고, 자석/리드 실측은 독립적인 CAD와 분리해 미정으로 유지했다. [입력 원장](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-concrete-inputs).
- E16 새 사본 동기화, 부품172개 배치 시험, J5/벌크/HSE 국부 수정 및 HSE12선분 직접 작성. 전력부 국부 거리와 USB 간섭 때문에 배치 완료로 판정하지 않았다. [증거](../hardware/controller/verification/e16_pcb_2026-09-21/README.md).
- Freerouting headless2회 timeout 뒤 공식 소스를 확인해 GUI 경로의 넷 제외 설정을 사용했다. LED만 자동배선하고 SES 반올림을 막는 copper-only 전달/비동박·보호 copper native 토큰 대조/DRC 차이 검사를 구현했다. 도구 통합 시험 통과, 전체 배치/배선 합격 아님. 사용량 절감은 미측정이다.
- localhost8766 저장본 미리보기와 고정 KiCad 사본을 제공했다. 원본 S3/E16/외부P7/IOC 보존, 회로/IOC self-test/문서 회귀 수행. 제조/통전/commit/push/구매 없음. 다음은 U2/buck/USB 클러스터 재배치와 핵심 귀환 설계다.

<a id="pcb-docs-publication-2026-09-20"></a>
## 2026-09-20 PCB 작업 문서와 재개 자료 GitHub 보관

- **요청·범위:** 사용자가 현재 작업 문서를 GitHub에 올려 다음 작업을 이어가도록 요청했다. 기존 main에 문서와 연결된 E10~E16/외부 P6~P7의 회로·계산·검증 이력, PCB 규칙 증거와 재현 도구를 함께 반영한다. 현재 채택본은 E16/외부 P7이며 나머지는 이력이다.
- **재개 지점:** [HANDOFF](HANDOFF.md#pcb-resume-2026-09-20)에 기준 파일, 남은 입력, 새 PCB 사본 준비, 파트별 직접 설계/자동배선/통합 검사 순서를 모았다. S3-11의 과거 작업 메모는 현행 지침과 구분했다.
- **검증·보존:** 문서/회로/IOC 회귀와 보존한 native 넷리스트 대조, 보호 입력 해시 및 게시 파일의 누락 여부를 확인한다. 실제 결과는 [게시 검사 기록](../hardware/controller/verification/pcb_rules_2026-09-19/publication_2026-09-20/README.md)을 따른다. 이번에는 CAD/IOC를 수정하거나 새 native ERC/DRC·자동배선을 실행하지 않는다.
- **비용·게시:** 부품/구매 변화 0. 원격 반영 결과는 이 체크포인트를 포함한 Git commit 및 origin/main으로 확인한다. 배치·제조·구동 완료를 뜻하지 않는다.

## 2026-09-20 파트별 배치·배선·검증 작업 명세

사용자의 문서 수정 요청에 따라 [관절 제14절](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions)에 18개 블록의 부품 소속, 상대 배치, 실제 pad 경로, P/R/A/I 판정과 변경 시 재검사를 추가했다. [외부 P7](../hardware/power_guard/INPUT_STAGE_DESIGN.md#p7-layout-work-instructions)은 별도 5개 블록으로 정리했다. [배선 원장](../hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)에 넷별 조건부 허용 목록, 층·폭·길이·via 예산, 보호 경로 보존과 실패 결과 거절 절차를 명시했다. 넷리스트 기반 문서 대조는 실제 PCB 배치/배선 검사와 구분한다. 기존 공통 수치를 반복하는 대신 실제 부품/핀에 연결하는 방식을 선택했다. 부품 종류·수량 변화 0, 구매 0원, CAD/IOC 수정 및 원격 반영 없음. [이전 문서·검증 결과](../hardware/controller/verification/pcb_rules_2026-09-19/execution_2026-09-20/README.md). 남은 실물·제조 입력은 제13.8절에서 계속 관리한다.

## 2026-09-20 설계 입력 구체화 — 문서 우선으로 순서 정정

사용자는 배치가 아니라 수치·근거·판정 기준이 갖춰진 문서 작성이 현재 목표라고 명확히 했다. 기존 Ø4×2mm 자석/M3/하우징 간격 조정 가능을 확인하고 [구체 입력 제13절](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-concrete-inputs)을 작성했다. 제조사 계산기에서 표준7628/USB90Ω의0.2906mm 폭·0.1999mm 간격을 확인했다. 동박/비아·ADC 시간 예산을 계산하고 E16의145넷(연결106/NC39)을 명시적으로 분류했다. 입력과 목표를 선택한 것이며 실제 PCB 배치/열/제조 합격이 아니다. 자석/하우징 단면·mating plug·전부품 MPN/최대치·제조회신·외부P7 기구표가 남았다. [직전 문서 보존·계산·회귀 결과](../hardware/controller/verification/pcb_rules_2026-09-19/inputs_2026-09-20/README.md). CAD/IOC/BOM 변경 없음, 구매0원. 다음은 남은 문서 입력 확보이며 CAD 작업은 시작하지 않는다.

## 2026-09-20 PCB 설계·제작 규칙 정리

**후속 상세 보완:** 기존74개 규칙을 유지하고 [8개 수락 검토표](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-detailed-acceptance)에 공차/하네스·실제 copper 손실/열·전류 오차/ADC timing·gate 과도전압·전원 공진/전환·외부 접지 우회·제조 공정·시험 기록 필드를 추가했다. 계산 예시와 미실행 실제 평가를 분리했다. 배선 원장에 남은 E9 USB 선정 재검토 지시를 E16 이후 실행으로 바로잡았다. CAD/BOM/구매 변화 없음. [직전 문서와 후속 검사](../hardware/controller/verification/pcb_rules_2026-09-19/detail_2026-09-20/README.md).

2026-09-19 사용자 요청의 DXF 절단면 J5/J3·곡면 USB 허용·B.Cu 중앙 U4/3시 J2 조건을 [PCB 규칙 원장](../hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-rule-contract)에 고정했다. 지정 YouTube 게시물의 본문/카드10장과 TI/ST/JLCPCB/부품 자료를 대조하여 기구·제조 수치·전력/귀환/Kelvin·신호·열·조립/측정·외부 P7·제조전달 규칙을 작성했다. L1의 옛1.8mm 자료를 현재 XAL5050 최대5.1mm와 구분하고 모터측4mm 충돌 해결을 배치 조건으로 추가했다. 사용자 시각 안내와 FAB/상태/인수인계도 연결했다. 규칙 작성과 실제 KiCad 적용을 구분하며 기존 CAD/IOC·감속기 모델은 수정하지 않았다. BOM 변경0·구매0원, 특수공정/제조비 미견적. [문서 변경 전 스냅샷과 CAD 해시](../hardware/controller/verification/pcb_rules_2026-09-19/before.json), 검사 결과는 같은 폴더의 README를 따른다. 다음은 E16→새 PCB 사본 동기화·규칙 적용·양면 배치다.

## 2026-09-19 E16 / 외부 P7 회로도 정리

E16의USB관련3연결 변경과 외부P7 공통차단/분기퓨즈 간소화를 채택했다. P7의FET/션트land를 제조사 도면으로 수정하고, PG Schmitt buffer와300nFC0G bank를 확정했다. Native ERC0/0, 핀대조3301/893, 외부216기동조건/15설계검사, USB6검사 통과(USB전류는 할당·실측아님). 회로도SVG를 확인하고 P7 테두리 밖 라벨을 수정한 뒤 최종검사를 재실행했다. 이전CAD/증거와 S3 PCB/IOC 보존. 다음은PCB동기화·배치. [E16](../hardware/controller/verification/e16/README.md), [외부P7](../hardware/power_guard/verification/p7/README.md).


<a id="e15-review-decision"></a>
**2026-09-19 후속 판단:** 모든 신호의 완전 격리를 필수로 확정하지 않는다. 현재 E14는 유지하고, IC 2개/17부품이 늘어난 [E15 비교안](../hardware/controller/verification/e15/README.md)과 [외부 P6 후보](../hardware/power_guard/verification/p6/README.md)는 미채택 검토본으로 보존했다. 두 후보의 ERC0은 확인했지만 필요성·전기 동작·제작 적합성 합격이 아니다. 사용자는 하중/속도 미정, 대략 성인 남성 팔 크기라고 답했다. 이를 제동 에너지 확정값으로 사용하지 않는다. 다음은 실제 핀 정격·상태와 USB 소비전류를 구분한 최소 변경안 선택이다.

실행: E15 독립/native 대조3534, P6 독립/native 대조 결과 JSON, 양쪽 native ERC·SVG 생성. 원본 E14/P5·S3 PCB·IOC 및 live 보존. 부품 추가가 필수라는 초기 설명을 정정했고 제작 완료를 선언하지 않았다.

## 2026-09-19 E13 USB 입력·부품·전원선 검토

- [E13 회로](../hardware/controller/verification/e13/README.md)에 LM66100/TPS2553 입력 보호, TPS709 LDO와 부품값/MPN·퓨즈/인덕터/커패시터 footprint를 반영했다. E12 대비 실장4개 추가,12시트164개. 비변경 연결/식별자는 보존했다.
- 사용자 위임으로 각 도체1.5mm²/편도1.5m 이하/DC6A RMS를 설계 기준으로 정하고 30A 대신10A UMT-H 후보를 반영했다. 분배기 출구 분기 퓨즈는 외부 P5 후속 구현 대상으로 명시했다. 전류/전압강하·누설/돌입·공차와 부품 근거는 [전원 원장](../hardware/controller/docs/POWER_DESIGN_24V.md#e13-review)이 소유한다.
- 최종 native ERC0건·12시트 렌더링, 정적/native 대조3160개와 산술18개 통과. 첫 SVG 명령은 기존 출력 폴더 때문에 wrapper에서 거절되어 새 경로로 수정했다. 실제 exit/stderr/timeout과 회귀·보존 해시는 [E13 증거](../hardware/controller/verification/e13/E13_AUDIT_EVIDENCE.json)를 따른다.
- E12 당시 원장3개를 exact 사본으로 보존했다. PCB/IOC·통전·구매·commit/push 변경 없음. ROM DFU 전류/suspend·전환·MLCC DC bias·열/고장·조달/비용·firmware·PCB 동기화는 남았다.

## 2026-09-19 E12 주변부 전원·신호 분리와 문서 병행

- [E12 회로](../hardware/controller/verification/e12/README.md)에 엔코더 DC 전원·8채널 격리·DRV VREF 차단·LED 저전류화를 반영했다. E11 부품143개 식별자/footprint 보존,17핀 재연결·R13 값 변경, 실장17개 추가.
- [전원 원장](../hardware/controller/docs/POWER_DESIGN_24V.md#e12-review)에 전원 상태, 제조사 핀·누설·저항 계산, ADC 환산비17.5, 비용/대안과 남은 USB 경계를 기록했다. 요구/핀맵/상태/인수인계와 사용자 전원 그림도 갱신했다.
- 첫 ERC는 U703 QOD/OUT 직결 오류1건으로 exit5였다.100Ω 방전저항 경유로 수정했으며 검사 제외는 추가하지 않았다. 최종 native/ERC·전체핀 대조·산술/상태·기존 E9/IOC 회귀는 [E12 증거](../hardware/controller/verification/e12/E12_AUDIT_EVIDENCE.json)를 따른다.
- E11 당시 전원/요구 문서는 해시가 일치하는 사본으로 보존했다. PCB/IOC·통전·구매·commit/push 변경 없음. 남은 작업은 USB 입력 역류/돌입·ROM 절전·전체부하, 나머지 DRV I/O, 보호/열/제조와 firmware/PCB다.

## 2026-09-19 E11 요구 대조·회로 보완·문서 동시 갱신

- [E11](../hardware/controller/verification/e11/README.md)에 TPS73133 LDO, USB/reset/BUCK/VMOT clear와 Schmitt latch/AND 재승인 회로를 작성했다. E10 참조/UUID/footprint 보존, U601 값 교체·의도한4핀 재연결, 실장15개/시험패드3개 추가. S3/원본/IOC는 보존했다.
- [전원 원장](../hardware/controller/docs/POWER_DESIGN_24V.md#e11-review)에 요구·제조사 근거·공차·부품/비용·firmware 계약·남은 USB 조건을 기록했다. 요구사항/헌장/상태/인수인계의 E9 미반영 문구를 현재 회로·PCB 상태로 구분하고 사용자 설명에 재승인 동작을 반영했다.
- 검사는 [E11 증거](../hardware/controller/verification/e11/E11_AUDIT_EVIDENCE.json)의 최종 native/ERC·전체 넷리스트 대조·24개 논리 사례/3개 계산 및 기존 E9/IOC 회귀 결과를 따른다. 전원 감시기 stock 심볼의 RESET output 타입을 제조사의 open-drain에 맞춰 프로젝트 심볼로 수정했으며 새 ERC 제외는 없다. 첫 PowerShell5 호출은 버전 요구에서 종료됐고 이후 PowerShell7 격리 runner를 사용했다.
- USB 최대 부하·suspend·역류/전환·ROM DFU, 재승인 firmware, 보호/열/제조와 PCB 동기화는 미완료다. 통전·구매·commit/push 없음. 다음은 공유 주변부의 USB 부하/꺼진 I/O·전원 격리 계약을 닫는 것이다.
- 최종 E11 ERC0/정적·native 대조2433개, 상태 모델24사례+계산3개, E9 회귀382개·IOC231개/오류주입7개, 문서921개 통과. 10시트 렌더링을 확인하고 J2 제목란 겹침을 정리했으며 라이브 화면에 반영했다. S3 입력111개/과거 보존39개의 파일 해시는 확인했으나 추가 실행한 S3 전체 verifier는 과거 `C:/manipulator` 절대경로 때문에659개 검사 후 중단됐다. 이를 새 PCB 합격으로 기록하지 않았으며 과거 native/CAD 기록은 변경하지 않았다.

## 2026-09-19 E10 회로 요구 대조·재구성

- 사용자 허용 범위에서 E9/S3 보존본을 대조해 USB-only 전원 경로 부재를 확인했다. [E10](../hardware/controller/verification/e10/README.md)에 USB LDO/mux·서비스 inhibit와9개 기능 시트를 작성했다. 원래114개 기능 심볼 유지,11개 추가. PCB 배치/배선은 변경하지 않았다.
- [전원 원장](../hardware/controller/docs/POWER_DESIGN_24V.md#e10-review)에 대안·핀·임계/열 계산·추가 수량과 USB 전류/suspend/전환/역급전, 재arm 래치 및 미견적 조건을 기록했다. 사용자 설명과 현재 상태/인수인계를 갱신했다.
- 검증: 최종 KiCad10.0.5 ERC0, native 넷리스트/정적 대조2115개 통과,9시트 SVG 확인, 기존 E9 정적382개와 IOC231개/변조7개 통과. 후보 초기에 전원 공급원 표식 누락5건과 배선 그리드3건을 수정했고 검사 제외를 추가하지 않았다. 새 native 원시 결과/해시는 E10 증거에 별도 보관한다.
- 라이브 작업 사본에 회로9장을 반영했다. PCB는 S3-11 그대로여서 회로/PCB 미동기화다. 실제 USB·전류·열·보호·제조 수락은 미완료, 구매·통전·commit/push 없음. 다음은 잔여 USB 운용 조건과 E10 PCB 동기화/넷 클래스/기구·보존 배선 검토다.

## 2026-09-19 현재 PC 설치·작업 화면 자동 갱신

- 사용자 요청 범위인 PCB·자동배선·미리보기 환경을 Windows 10/19045, `A:/_manipulator`에 준비했다. KiCad 10.0.5 전체 라이브러리/Python 3.11.5, Node 22.17.1/npm 10.9.2, sharp 0.35.4, Freerouting 2.3.0/Java 25.0.4.1+1, kicad-python 0.8.0을 확인했다. [설치 원장](../README.md#development-environment)에 경로·검증 범위를 반영했다. 펌웨어 도구는 이번 설치 범위 밖이다.
- [live_view](../hardware/controller/tools/README.md#작업-화면-자동-갱신)를 추가했다. 전용 작업 사본과 KiCad IPC, 읽기 전용 localhost 미리보기를 연결하며 기존 격리 SVG 실행기를 재사용한다. 원본 파일 덮어쓰기 대신 열린 PCB의 메모리 상태를 별도 사본으로 출력한다. 새 유료 서비스·구매 비용은 없다.
- PCB 임시 F.Fab 표시의 추가/제거→SVG 갱신과 메모리 내용 복원, 회로도 제목 시험 변경의 4.6초 내 자동 출력·원본 바이트 복원을 확인했다. PCB 4개 레이어/회로도 5시트 출력, 브라우저 표시와 IPC 118풋프린트/607트랙을 확인했다. 시험 기록은 로컬 `_review/live/runtime/exports`와 `schematic-check.json`에 남긴다. 설치 확인 때 문서898·회로382·IOC231 및 변조7 검사를 통과했다. 실제 자동배선/DSN-SES 왕복·새 DRC/ERC·제조 검증은 수행하지 않았다.
- 기준 commit은 `6e17e274a56696a4b812a3b531eabce5b144c6e4`; 도구·안내는 로컬 미커밋 변경이다. candidate11·IOC·과거 native 기록은 보존한다. 다음 실제 설계 작업은 기존 우선순위인 USB 단독 업데이트 전원 요구 구체화다.

<a id="requirements-env-publication"></a>
## 2026-09-19 요구사항·문서 운영·설치 안내의 GitHub 반영

- 게시 범위: 사용자의 업로드 요청에 따라 두 관점의 문서 운영, 한 관절 우선/비전 목표/USB 단독 업데이트 요구, 파트별 수락 기준·미정 관리, 다른 PC 설치 안내와 연결 문서를 origin/main에 반영한다. 대상은 문서16개와 S3 문서 메타데이터1개다.
- 검증: 검토본과 실제17개 변경 파일 일치, 문서 검사·Git 공백 검사·S3 입력/보존 해시150개 대조 통과. 원격 최신 상태를 조회했고 시작 시 main과 origin/main은 같은 efc4f7c였다. 기존 회로/IOC 정적 검사 결과를 유지하며 새 native/실물 검사는 수행하지 않았다.
- 게시 확인: 이 항목을 포함한 Git 커밋이 게시 단위다. push 후 로컬 HEAD와 원격 refs/heads/main의 일치 및 작업 트리 상태로 확인한다. 자기 커밋 해시를 문서에 미리 쓰거나 원격 확인 전에 게시 성공으로 기록하지 않는다.
- 다음: USB 전원 상세 설계와 미정 수치 보완. CAD·IOC·기존 native 결과·구매 변화 없음. 앞의 로컬 작성 단계 기록에 있는 “commit/push 없음”은 각 단계 당시 상태이며 이번 게시 요청과 구분한다.

## 2026-09-19 DOC-01 — 다른 PC의 설치 환경을 메인 문서에 기록

- 판단·변경: README에 기본/펌웨어/작업별 프로그램, 기준 버전·공식 설치 링크, 라이브러리/드라이버, sharp 분리 설치와 확인 명령을 모았다. AGENTS/문서 규칙에 의존성 변경 시 같은 목록을 갱신하도록 기록하고 인수인계/색인/도구 안내를 연결했다.
- 근거: 현행 스크립트 의존성과 native/IOC 기록, 현재 설치 목록·버전과 공식 문서를 대조했다. KiCad10.0.5/Python3.11.5, Node22.17.1/npm10.9.2, CubeIDE2.1.1/2.2.0, CubeProgrammer2.22.0을 확인했다. G4 V1.6.2만 있는 기본 Repository와 IOC V1.6.3 요구의 차이를 유지한다.
- 검증: 문서/기존 증거 검사 898항목·38문서·709링크 통과. 실제 파일의 의존성·경로/버전 제약과 변경 범위, S3 보존 입력 해시를 대조했다. 문서와 S3의 현재 문서 해시/갱신 정보만 변경하며 설치·새 native 검사·펌웨어 빌드·CAD 수정은 수행하지 않았다.
- 미정·다음: 새 PC 전체 재현, CubeMX/G4/IDE 생성·빌드 조합, S3 경로 매핑/자동배선 조합, sharp 공통 버전 고정은 미완료다. 원격 동기화는 별도 요청 범위이며 이번 commit/push·구매 없음. 설계의 다음 행동은 기존 USB 전원 상세 검토를 유지한다.

## 2026-09-19 요구 보완 — ARM-01 / USB-04

- 판단·변경: 사용자 Q-01~03 답변을 반영해 한 관절→6축→비전·언어/목표각 흐름과 USB 단독 업데이트를 확정 요구로 기록했다. 기존 원장에 상위/파트 수락 기준·O-01~12·S3 대조를 추가하고 전원·시스템·사용자 설명·재개 안내를 맞췄다.
- 검증: 문서/기존 증거 887항목·38문서·698링크, 회로 정적382항목, IOC 기준231항목·변조7개 통과. 요구 ID 보존·미정 항목 연결과 S3 보존 입력 해시를 대조했다. CAD·IOC·native 기록은 보존하며 S3 현재 문서 해시/갱신 정보만 반영한다. 새 native 실행이나 실물 검증은 아니다.
- 미정·다음: USB 전원 부하/선택·역급전/I/O를 상세 설계하고 첫 관절의 전류/열·측정 성능/시간·통신/제조 조건을 채운다. 수치 미정은 허용값이 아니며 USB 요구는 실제 회로에 미반영이다.
- 비용·범위: 기존 PCBA6개/20만 원 목표 유지, 추가 USB 부품 미선정·미견적. 이번 구매·CAD/부품 변경·commit/push 없음. 자세한 변경은 각 원장에만 두고 사용자용에는 작업 로그를 넣지 않았다.

## 2026-09-19 DOC-01 — 문서 두 관점과 요구사항 재검토 순서

- 판단·변경: [문서 규칙](DOCUMENTATION_POLICY.md)에 작업용 top-down/사용자용 파트 설명, 매 시작 읽기와 짧은 체크포인트를 명문화했다. 사용자 안내서를 파트 표·흐름도로 정리하고 AGENTS/입구/색인/STATUS/HANDOFF를 연결했다.
- 검증: 문서/기존 증거 검사 통과(823항목·38문서·634링크), 변경 범위와 S3 입력 해시 일치 확인. CAD·회로·IOC·native 실행 결과는 보존하며 새 native 검사는 수행하지 않는다. S3 증거의 현재 문서 해시/갱신 메타데이터만 맞춘다.
- 미정·다음: 첫 시제품의 요구·가정·미정·합격 기준을 기존 원장에 보완한 뒤 파트별 요구와 현재 CAD를 대조한다. 이번에 요구사항 전체 검토가 완료된 것은 아니다. 부품/수량 변화0, 구매0원, commit/push 없음.

## 2026-09-18 PCB 작업 효율 개선 추가 기록

- 사용자 요청에 따라 [배선 원장 제6.4절](../hardware/controller/docs/ROUTING_PLAN.md#workflow-efficiency)에 배선→검사→비교/요약 실행 묶기, 전체 검사 유지와 변경점 중심 검토, 반복 회로의 조건부 재사용, 제작 조건 조기 확인을 기록했다. 다음 세션 첫 산출물과 실패/시간 초과 처리·비교 기준·효율 측정 범위를 명시했다.
- 결정/현재 상태/인수인계/README/AGENTS에서 같은 원장으로 연결했다. 이번에 실행 절차나 복제 도구를 구현한 것은 아니며 CAD·회로·IOC·작성/검증 도구·기존 native 결과를 보존했다. 부품/수량 변화0, 구매0원, FAB-01~12 미완료 상태 유지다.
- 현재 S3 증거에는 변경한 문서 해시와 문서 갱신 메타데이터만 반영한다. 수정 전 지침과 증거는 [62448eb](https://github.com/2chasik/stm32_pmsm/commit/62448eb15474b4f94319645bfe20696c01cff59c)에 보존돼 있다. 이번 범위는 문서·기존 설계 근거의 정적 검사이며 새 native 검사나 자동배선 성공을 주장하지 않는다.
- 정적 검사 통과: 문서/증거803항목·38문서·614링크, S3 보존 근거/변조2731항목, 회로382항목, IOC231항목과 변조7개 및 Git 공백 검사. 변경 범위는 문서7개와 문서 해시/메타데이터1개이며 기존 origin/main에 반영한다. 게시 결과는 원격 커밋과 로컬 HEAD 일치로 확인한다.

## 2026-09-18 다음 라우팅 방식 문서화·GitHub 기록

- 사용자 요청에 따라 다음 작업의 기본 방식을 “배치·핵심 배선 직접 설계 → 일반 신호 선택적 자동배선 → 검증·수정”으로 기록했다. [배선 원장 제6절](../hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)에 역할 분담·현재11에서 재개할 순서·도구/규칙 왕복 시험·수락 조건·효율 기록을 추가하고 FAB-03에서 연결했다.
- 원장 → 결정 기록 → 현재 상태/인수인계 → README/AGENTS의 재개 안내를 갱신했다. 지침의 소유자는 원장 한 곳이며 기존 FAB-01~12 완료표를 복제하거나 체크하지 않았다. 근거와 대안·비용 영향은 원장과 결정 기록을 따른다.
- 현재 CAD·회로·IOC·작성/검증 도구·native 결과는 변경하지 않았다. 로컬 자동배선 도구의 설치/왕복 시험·실제 자동배선과 사용량 측정은 다음 작업에 남는다. 부품/수량 변화0, 구매0원이다.
- 현재 S3 증거의 변경 문서 해시와 문서 갱신 메타데이터만 업데이트한다. CAD 리비전·native 검사 날짜/수치와 기존 보존 입력은 유지한다. 수정 전 문서/증거는 기존 게시 커밋 [3b07940](https://github.com/2chasik/stm32_pmsm/commit/3b079408a3d22aa7cefc406343ba90d35eea19e7)에서 재현할 수 있다.
- 정적 검사 통과: 문서/증거798항목·38문서·609링크, S3 부분 배선 근거/변조2731항목, 회로382항목, IOC231항목과 변조7개. Git 공백 검사도 통과했으며 변경 범위는 문서7개와 현재 문서 해시/메타데이터1개다. 이번 작업의 새 native ERC/DRC 실행은 없다. 해당 문서 변경을 기존 `origin`의 `main`에 커밋·푸시하고 원격 커밋 일치로 게시를 확인한다.

<a id="github-s3-checkpoint"></a>
## 2026-09-11 S2·S3 문서 정리와 GitHub 반영

- 사용자 요청: “지금까지 한거 문서 작업 진행해주고 깃허브에 올려줘”. 현재 작업 폴더는 `C:/manipulator`, 게시 대상은 기존 [저장소](https://github.com/2chasik/stm32_pmsm)의 `main`이다. P7 이후의 S2 배치/J2 3시/SWD 납땜 홀/FET 랜드 수정부터 S3-DRAFT-11 부분 배선까지 묶어 보관한다.
- 문서는 [현재 상태](PROJECT_STATUS.md) → [인수인계](HANDOFF.md) → [PCB 제약](../hardware/controller/docs/PCB_CONSTRAINTS.md)·[배선 원장과 제작 체크리스트](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight) → 실제 CAD·검사 증거 순서로 정리했다. PCB 제약 입구에 남아 있던10A/W 출력 미연결 설명을11의 실제 상태로 수정했다. 완료표는 원장의 FAB-01~12만 사용한다.
- 게시 범위: 변경 문서·검증/작성 도구, `hardware/controller/verification/s2/`와 `s3/`의 CAD·라이브러리·계획·native 기록·미리보기, P7/S2/S3의 변경 입력 보관본이다. 이번 마감 작업에서는 CAD·회로·IOC·기존 native 결과를 수정하지 않았다. 부품 수량/설계 비용 변화0, 제조 견적은 미확정이다.
- 기록 보존: 현재 [S3 증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json)의 문서 해시만 새 문서와 결속하고 이전 결과를 재작성하지 않는다. 일반 UI/잠금/백업·`_review`는 제외한다. 다만 역사 입력/대응표에 결속된 UI 파일8개와 잠금 파일1개는 보관 증거로 함께 포함한다. S2-05/06/07의 각 원본·candidate UI6개, S3 체크리스트 전 UI1개와 그10A 중첩 보관본1개,10A 보관 잠금1개다. 현재 작업 폴더의 UI 상태나 활성 잠금이 아니다.
- 재현 범위: 기본 검사는 보관된 저장소 파일로 실행되며 `_review` 파일을 읽지 않는다. 당시 보고서의 `C:/manipulator` 절대경로는 보존했고, 현재 검증기는 그 경로와 checkout 위치가 같아야 한다. 다른 위치/운영체제로 옮길 때는 근거 경로의 명시적 매핑을 추가 검증해야 한다. [도구 안내](../hardware/controller/tools/README.md)에 입력 감사의 모든 인자와 새 출력 경로를 명시했다.
- 마감 정적 검사 통과: S3 증거/변조2731항목, 원본·candidate11 회로 각각382항목, IOC231항목과 변조7개, 문서/증거793항목·38문서·604링크. Git 등록본840개가 작업 파일과 바이트 단위로 같고 현재/보존 입력144개의 SHA가 일치함을 확인했다. 유지보수 문서·도구의 Git 공백 검사도 통과했다. 전체 보관본 검사에는 native 회로/SVG의 기존 줄 끝 공백과 보관 Python3개의 끝 빈 줄이 남으며, 해시가 고정된 원본을 포맷 변경하지 않고 보존했다. 원격 반영은 푸시 후 별도로 대조한다. 이번 문서 정리를 native DRC 재실행으로 기록하지 않는다. 모터 운전·제조 발주는 하지 않았고 [다음 배선 작업](HANDOFF.md)과 미완료 제작 조건을 유지한다.
- 이 기록을 포함해 커밋·푸시하고 `HEAD`와 원격 `refs/heads/main`의 일치 및 작업 트리 상태로 반영을 확인한다. 자신의 커밋 해시는 같은 커밋의 문서에 미리 쓰지 않으며, 해당 기록의 식별자/게시 결과는 Git 이력과 원격 브랜치가 소유한다. 아래 각 작업의 “commit/push 없음”은 그 작업 당시의 이력이다.

## 2026-09-11 S3-DRAFT-11 전력·게이트 배선 진행

- [candidate11](../hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb)에 W 출력·퓨즈/벌크/TVS·입력 귀환 일부와 드라이버/필터 조정을 반영했다.607선분/70비아/zone0, S2-08 대비22개 배치 변경이며 이번10A 대비16개다. 부품·패드·넷·기구/J2/SWD 계약을 보존하고 부품 수량 변화는0이다.
- 새 native DRC는201위반/218미연결/parity0, 단락·구리 간격·courtyard·동박 외곽·dangling0. 실제 exit5·stderr없음과 PCB/프로젝트/규칙의 실행 전후 해시를 기록했다. 게이트20/24·필터2/2 연결, 전력125선분/36비아 전수, W 출력 전용30선분/12비아의 연속성을 확인했다. [최종 증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json).
- 기존 Q6 패드의 엔코더 영역 침범2개를 검출해 W 묶음 이동으로 수정했다. 통합 초안의 V 게이트 비아2개 누락도 말단 검사로 찾아 복원했다. 최종 HSE/엔코더 전력 패드·경로 겹침0과 션트 탭 밖의 같은 넷 중간 합류0을 기록했다.
- 남은 gate4개와 긴 SH/PGND, ADC 필터의 반대층 투영23쌍·기준면, 전체 공급/고전류 귀환·통신·제조 문제를 [배선 원장](../hardware/controller/docs/ROUTING_PLAN.md)에 남겼다. 정적 계약265개·변조13개 통과는 전류/열/노이즈 합격이 아니다.
- [S3-10A 보존본](../hardware/controller/archive/s3_draft10a/ARCHIVE.md)을 만들고 원장→결정/이력→상태/인수인계→입구/색인을 갱신했다. FAB-01~12는 모두 미완료다. 회로/IOC 보존, 제조·통전·commit/push 없음.

## 2026-09-11 JLCPCB 제작 전 진행표 문서화

- 사용자 요청과 [문서 운영 규칙](DOCUMENTATION_POLICY.md)에 따라 [배선 원장 제7절](../hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight)에 기존 작업 8개 확인과 미완료 FAB-01~12를 기록했다. 각 제작 단계의 완료 조건·리비전·근거·확인일 및 변경 시 재검사 규칙을 추가했다.
- README·현재 상태·인수인계·로드맵·하드웨어 입구·문서 색인·S3 안내에서 원장으로 연결했다. 색인의 과거 P7 현재 표기와 S3 프로젝트 링크 이름을 바로잡았다. 결정·인수인계가 체크박스를 중복 소유하지 않도록 했다.
- [정리 전 문서/증거](../hardware/controller/archive/s3_10a_before_checklist/ARCHIVE.md)를 보존했다. 부품·회로·배선·IOC 변경과 구매/통전/게시 없음. 전류/열/노이즈 및 제작 전 단계는 여전히 미완료다. 이번 검사는 문서·정적 회귀이며 기존 native DRC를 새로 실행한 것으로 기록하지 않는다.
- 관찰한 `.pro` 저장 차이에 대해 감사 당시 프로젝트를 보존하고 정확한 해시 쌍·설정 동등성·11개 변경 거절 검사를 추가했다. `.prl` UI 상태의 이전 바이트는 복원하지 못했음을 보존본에 명시했다. [비교 기록](../hardware/controller/verification/s3/implementation/project_serialization10a.json)과 [이번 문서/회귀 검사 기록](../hardware/controller/verification/s3/implementation/checklist_validation10a.json)을 따른다.

## 2026-09-11 S3-DRAFT-10A 1차 실제 배선

- 사용자 배선·국부 재배치 지시에 따라 [새 배선 사본](../hardware/controller/verification/s3/candidate10a/stm32G474.kicad_pcb)을 작성했다. C15/R201/R203/R204/TH501/R13의6개와 W상 Q5/Q6/R205/R206/R209/C_BUS9/C_BUS10의7개, 합계13개를 이동했다. W 묶음은 상대 배치·각도·면을 유지하고(-1.0,-0.5)mm 이동했으며 C11/R302는 유지했다. 패드/넷·기구/J2/SWD 구현은 유지했다. 부품 추가/삭제·종류 변화0, 실제 제조 공정 비용은 미견적이다.
- 110넷/17클래스와 공칭4층1.6mm 검토 적층을 적용했다. 선분381개/비아36개/zone0, U/V 출력·세 상 로컬 하프브리지·게이트/Kelvin17개 분기·HSE/ADC 및 일부 로컬 신호를 반영했다. [최종 계획](../hardware/controller/verification/s3/implementation/routing_plan10a.json), [저장 기록](../hardware/controller/verification/s3/implementation/write_report10a.json), [실제 말단 연결 검사](../hardware/controller/verification/s3/implementation/gate_endpoints10a.json).
- 09B의 W 출력50.45mm 경로와 관련30선분/12비아는 HSE 아래 투영 문제로 삭제했다. 현재는 U/V 출력과 세 상 로컬 하프브리지만 반영했으며 W→J2는 미연결이다. 엔코더 중앙을 통과한 W_SH22선분도 제외했다. 전력 경로·패드 투영과 클록4개 courtyard·10개 배선·2개 U1 클록 패드 사이 겹침0을 확인했다. 이 특정 도형 검사는 전체 노이즈 합격을 뜻하지 않는다.
- native DRC205/미연결231/parity0; 단락·구리 간격·courtyard·동박 외곽0. W 출력→J2, 게이트/SH/SP7개 분기, VMOT_RAW/VMOT 공급·고전류GND/PGND 귀환, 접지층·통신과 나머지 로컬 연결은 미완료다. 기존 제조/실크205건과 전류/열·전체 노이즈 검증도 남는다. [증거](../hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json), [배선 원장](../hardware/controller/docs/ROUTING_PLAN.md).
- 원본P7·S2-08·IOC 보존. 모터 정격은 미상이며5A RMS는 잠정 PCB 검토점이다. 제조·통전·commit/push는 수행하지 않았다.

## 2026-09-11 S2-DRAFT-08 SWD 납땜 홀·FET 패턴 수정

- 사용자 SWD 서비스 홀·PCB 계속 진행 지시와 MEC-01/PCB-01/DRV-01/02에 따라 candidate08을 작성했다. J1은 도금 홀5개로 바꾸고 J2 3시 위치는 고정했다.
- TI 도면1.100mm 치수를 중심 좌표로 잘못 옮긴 CSD18540Q5B 랜드/스텐실 오류를 수정했다. 기존0.116mm 간격을 예외 처리하지 않았다. 수정된 넓은 패턴에 맞춘 주변 재배치와 실제 핀/넷·기구 계약 검사를 수행했다.
- native DRC 206건·미연결 296건, 단락/courtyard/동박 외곽/parity 0건. 방열 드릴·USB 홀과 라이브러리/실크 위반은 남는다. 배선0, 실제 열/노이즈 검증 없음. [검증 입력·결과](../hardware/controller/verification/s2/S2_AUDIT_EVIDENCE.json).
- 상전류 사양을 확인하지 못한 사용자 답변에 따라 PCB5A RMS·순간10A 검토점, 향후0.5A 피크→1A 피크 시험 단계를 제안했다. 모터 정격·10A 지속시간·구동 승인이 아니다. [계산·조건](../hardware/controller/docs/POWER_DESIGN_24V.md).
- J1 커넥터1개/장,6개/6장 감소. 가격·드릴/수작업 조립비 미견적. 원본 P7/이전07·IOC 보존, 제조·통전·commit/push 없음.

## 2026-09-11 S2-DRAFT-07 3시 모터선 출구

**S2-DRAFT-07:** 사용자가 모터선 출구를 3시 방향으로 확인하여 J2를 **절단면 반대쪽 B.Cu `(125.4,100),−90°`**에 배치했다. DRAFT-06 대비 J2와 주변9개, 합10개 위치·각도를 조정했다. 부품 모델/값/넷·면·외곽·홀·U4축·프로젝트 규칙은 유지했다. C_BUS7/R208은 참조 글자만 추가로 옮겼다. 새 native 위반0, J2 관련0이며 전체 배선·제조 검증은 미완료다.

- MEC-01/PCB-01 및 사용자 출구 확정. 기존 위치 단순 이동은 Q2와 충돌했고 첫 션트 이동안은 전류 경로가 길어져, 두 로컬 커패시터·션트·게이트를 다시 묶었다. U상 Q1/Q2/R201/R202/R207/C_BUS2/C_BUS3를 다시 묶었고 C15(10uF)는 U2 아래, C_BUS8은 B.Cu에서 소폭 이동·180°로 두었다. 패드 중심의 외부 연결 합은 U상100nF 23.525→16.831mm,4.7uF 17.375→13.492mm, V상100nF 16.862→16.472mm다. 이것은 실제 배선 길이·루프 합격이 아니다. 100nF GND·gate/source의 우회, 독립 SPA/SNA Kelvin, Q2와 J2 사이의 상전류 경로 및 C15 VM 거리 증가(4.58→6.285mm)는 다음 배선 검토 대상이다.
- 부품 추가/교체0, BOM비 증분0/장·0/6장. 검토 사본·배치 계획·표기·검사도구·원장을 갱신했다. 원본 P7/회로/IOC 보존. native DRC243/미연결296, 기존250 대비 새 위반0. 단락/courtyard/외곽/parity/J2 관련0. [현재 후보·증거](../hardware/controller/verification/s2/README.md). 제조·통전·commit/push 없음.

## 2026-09-11 S2-DRAFT-06 J2 모터면 이동

**S2-DRAFT-06:** 사용자 요청으로 J2를 엔코더와 같은 B.Cu 모터면 하단 원호 `(100,125.4),180°`로 옮겼다. 동쪽 원위치에서 단순 flip하면 Q2와 겹쳐 하단을 선택했다. DRAFT-05 대비 다른117개 footprint는 불변이며 U/V/W 실크만 함께 정리했다. 전선 굽힘·납땜 높이·하우징 고정과 하단까지의 상전류 경로는 검토가 남는다.

- MEC-01/PCB-01 및 사용자 최신 요청. 부품비 증분0/장·0/6장, 실제 전선 조립비 미견적. PCB 사본과 배치 계획·검사 도구·면 계약·문서를 갱신했다.
- native DRC250/미연결296, J2 관련0, 단락/courtyard/외곽/parity0. 원본 P7·회로·프로젝트·IOC 보존. [후보·새 증거](../hardware/controller/verification/s2/README.md), [이전05 보관](../hardware/controller/archive/s2_draft05/ARCHIVE.md). 배선·제조·통전·commit/push는 수행하지 않았다.

## 최신 추가 — 2026-09-11 S2 PCB 배치 중간안

- 사용자 재개 지시와 MEC-01/PCB-01/DRV-01/02/USB-01/UI-01에 따라 **S2-DRAFT-05 후보 사본**을 작성했다. 원본 P7 PCB/.pro/회로/IOC는 그대로다. [후보·증거](../hardware/controller/verification/s2/README.md), [블록별 근거](../hardware/controller/docs/PCB_CONSTRAINTS.md).
- U1/U2 양면 충돌과 신규19개 parking을 해소했다. USB 북쪽 원호, CAN/DC 절단면, SWD 북동, 직납 J2 동쪽. 벌크4개를 먼저 예약하고 세 상 FET/션트/MLCC와 드라이버·buck·MCU·센서를 재배치했다. C_BUS7–10과 DNP R301은 B.Cu로 이동했다.
- 독립 배치 검토에서 ADC/HSE의 큰 거리를 발견해 F면16개를 추가 조정했다. ADC 캡–MCU 핀 직선거리 U/V/W는 중간04의7.84/10.65/11.72mm에서05의1.95/2.37/5.88mm로 줄었다. HSE 양단 load C 방향을 정리했고 C13 거리 증가·W 필터·분압기 분산은 남은 조건으로 기록했다. 이 수치는 실제 배선 길이나 신호 성능이 아니다.
- KiCad10.0.5 native DRC exit5, stderr/timeout 없음, 회로 parity0. 부품 간 단락0/courtyard0/copper-edge0, 전체252/미연결296. FET 내부24·방열 드릴25·USB 내부 홀4·라이브러리72·실크/문자127건은 미해결이다. 원본 ignore/규칙을 완화하지 않았다.
- 정적 회로/IOC와 제약 검사, 원본·사본·기록 hash를 검증했다. 첫 버전 검사 sandbox HKCU 거부는 별도 설정을 쓰는 일반 사용자 범위 실행으로 해결했다. 회로 정적 검사 첫 실행의 예전 D: 라이브러리 경로는 프로세스의 실제 C: 경로 지정으로 수정해 재검사했다. 시스템 설정이나 설치는 바꾸지 않았다.
- 문서·검증 도구의 P7 변경 전 입력은 archive/p7_baseline overlay에 보존했다. 과거 증거 JSON은 수정하지 않고 현재 후보 검사와 역사 검사를 구분했다.
- 추가 부품비0(1장/6장), 조립 견적 미정. 기존 전기 연결·값·DNP·외곽·홀·U4축·방열 구조 유지. 사용자 중간 CAD 확인, 전력/신호 경로·netclass·남은 제조 규칙을 검토한 뒤 배선한다. 원본 승격·commit/push·발주·통전 없음.

## 최신 추가 — 2026-09-10 P7 모터 직납

- 2026-09-11 첫 마감 배포는 자동 권한 검토에서 첫 복사 전에 거부됐다. 이후 사용자가 **“전부 승인함”**으로 기존22개 갱신·신규102개 추가 및 GitHub 업로드를 명시 승인했다. 실제 원본 반영과 Git 결과는 [마감 기록](SESSION_CLOSE_P7.md)으로 구분한다.

- 사용자 승인으로 J2 MR60를 U/V/W 납땜 패드로 바꿨다. J2 핀/넷/UUID/원점과 다른117개 풋프린트의 배치를 보존했다. 회로도에서는 J2를 PCB에 유지하고 BOM·실장 좌표에서만 제외했다.
- 4×5mm 패드3개/5.5mm pitch, F.Cu/F.Mask만 사용한다. MR60의 기계 슬롯·구멍·몸체 모델이 없어졌다. 전선 굵기·전류 정격·하우징 고정과 층간 전력 연결은 미확정이다.
- 첫 사본의 J2 글씨가 LED 저항/실크와 겹친 것을 DRC로 확인해 원형 외곽 쪽으로 옮겼다. 최종 native ERC0, parity0, J2 관련 DRC0. 보드 전체는 DRC224/미연결296으로 제조 불가다. CLI stderr/timeout/오류창 없이 완료했다.
- Python API의 UUID 속성이 읽기 전용이라 첫 변환은 저장 전에 중단됐고, 제공되는 Clone 메서드로 수정했다. 최종 변환·native 실행·45개 정적 오류주입 검사 기록은 [P7 증거](../hardware/controller/verification/p7/P7_AUDIT_EVIDENCE.json)에 고정한다.
- 실제 `.pro`에서 과거40개 netclass 할당이 사라진 내용 차이를 확인했다. 이번에는 실제 설정을 보존하고 배포에서 제외한다. 배선 전에 분류를 재정의해야 한다. 이전 P6 배포는 첫 복사 전 중단되어 실제 변경이 없었다.
- 신규19개 외부 parking, MCU와 DRV thermal copper 간섭, 미배선 상태를 숨기지 않았다. 구매·통전·ARM·commit/push 없음. 원본 반영 결과는 PROJECT_STATUS와 별도 배포 기록으로 구분한다.

## 최신 추가 — 2026-09-10 P5

- 외부 power_guard에 입력 충전·순방향 차단 시트를 추가했다. 기존37개 부품과 제동부를 유지하고21개를 추가했다. U1.4/Q1.5의 net만 MOTOR_BUS→INPUT_X로 바꾸고 U6/Q3를 직렬로 연결했다.
- C31→GND의 dV/dt 보조,100nF fault TIMER,raw-PSU UV/OV,maintained RUN,진단 PGD,클램프 미선정 위치를 회로화했다. Q3 풋프린트·D4/D5와 물리 정격을 허위 확정하지 않았다.
- KiCad10.0.5에서 별도 설정/필요한 sandbox 밖 권한으로 native ERC·넷리스트·4시트 SVG를 실행했다.3개의 기존 전원 선언 오류는 power flags로 수정했고 라이브러리 경고는 프로젝트 파일로 해결했다. 과거 메모리 오류 원인까지 확정한 것은 아니다.
- 새 시트 링크를 잘못된 중첩 위치에 삽입한 사본 작성 오류는 native 로드 실패로 검출 후 수정했다. 처음 SVG 출력은 시간 제한 종료됐으며, 출력 폴더를 사전 생성한 단일·전체 내보내기는 정상 완료했다. 이 실패도 [진단 기록](../hardware/power_guard/tools/KICAD_CLI_RECOVERY.md)에 남긴다.
- 부품/핀 독립 대조·오류주입·계산 자체시험·native 넷 교차검사 및 문서/해시 검사를 수행한다. 실제 최종 결과는 [P5 증거](../hardware/power_guard/P5_AUDIT_EVIDENCE.json)가 원본이다.
- E9·A6.1·IOC·기구와 기존 P2/P3/P4 증거를 보존했다. 구매·통전·모터 ARM·Git commit/push는 하지 않았다.

## 아래는 과거 단계의 기록

## 최신 추가 — 2026-09-10 P4

- E9/P2 실제 넷에서 관절 직결 버스C 511.5µF와6축+P2 3.0791mF를 재현했다. 공차/내구 민감도 기반5mF는 계산 예산이지 부품 추가가 아니다.
- 실제 IC·전원핀·저항·Panasonic 벌크 근거를 대조하여250mA/관절과 효율65% 등에서 충전9W/wake12W 예산을 만들었다. 대표값/할당을 보증 최대와 분리했다.
- LM5069 자동 충전/차단 후보를810개 이상 모델 사례로 계산했다. 82kΩ/2.2µF 후보는 충전 여유가 있으나 약197ms 단락 고온 SOA는 미해결이다.
- Qpass OFF에서도BUS→X 역충전이 가능하고 PGD는PSU 존재/ARM 증명이 아니라는 경계와 clamp 지도를 문서화했다.
- 계산 자체시험·회로 부품/넷 메모리 오류주입·기존 정적 회귀와 hash 검사를 수행했다. [실행 증거](../hardware/power_guard/P4_AUDIT_EVIDENCE.json), [상세 근거·다음 작업](../hardware/power_guard/INPUT_STAGE_DESIGN.md).
- 변경: Markdown 문서와 읽기 전용 Node 계산/검증 도구. **E9/P2 CAD·IOC·PCB·P2/P3 증거는 보존**, 구매·통전·native KiCad/SPICE·Git commit/push는 수행하지 않았다.

아래는 이전 작업의 이력이다. 과거 정격/완료 표현을 현재 제작 승인으로 사용하지 않으며, 최신 상태는 [PROJECT_STATUS](PROJECT_STATUS.md)를 따른다.

- 기준일: 2026-08-22
- 현재 하드웨어 기준: Rev E7

## 1. 프로젝트 가져오기와 작업 기준 확립

- 다른 PC에서 진행하던 GitHub 저장소 `2chasik/stm32_pmsm`을 `D:\__PROJECT\manipulator\stm32_pmsm`에 가져와 기준 저장소로 사용했다.
- KiCad 10.0.5 설치와 `kicad-cli.exe` 동작을 확인했다.
- KiCad GUI가 열려 있는 상태에서 CLI와 파일을 동시에 다루지 않도록 작업 순서를 정했다. 이후에는 GUI를 닫고, 작업 사본에서 수정·검증한 파일만 원본에 반영했다.
- `.gitignore`에 KiCad 개인 상태, 잠금, 자동 백업, 임시 렌더, CubeIDE 빌드 결과를 제외하도록 정리했다.
- 기준 폴더를 회로도, 펌웨어, 문서, 데이터시트, 계산 자료로 분리했다.

## 2. 회로도 계층과 설계 목표 정리

회로도를 네 계층으로 정리했다.

- `stm32G474.kicad_sch`: STM32G474, DRV8323RS, 내장 벅, HSE, SWD, LED/버튼
- `power_stage.kicad_sch`: 3상 하프브리지, 션트, 게이트 저항, DC 링크, 모터 출력
- `interfaces.kicad_sch`: TCAN3413 CAN FD와 AS5047P 엔코더
- `power_input.kicad_sch`: XT60 입력, 퓨즈, TVS, 입력 커패시터, VBUS 측정

설계 목표를 다음으로 고정했다.

- 5010 360KV BLDC/PMSM 한 개
- 12 V 전류 제한 초기 시험, 24 V nominal / 25.2 V max normal input
- 20 kHz 중심 정렬 PWM
- 20 A 연속, 40 A 짧은 피크 목표
- PCB 장착 AS5047P와 약 67 mm급 감속기/커버
- 다축 CAN 데이지체인

## 3. MCU·드라이버 핀맵 감사와 중요 오류 수정

공식 STM32G474RE LQFP64와 DRV8323RS 데이터시트를 기준으로 핀을 다시 대조했다. 이 과정에서 다음 오류를 발견해 수정했다.

| 발견한 문제 | 수정 내용 | 문제가 되는 이유 |
|---|---|---|
| STATUS LED가 PC8에 연결 | PC6, 물리 핀 38로 이동 | IOC와 회로도 불일치로 펌웨어 제어 불가 |
| VBUS_SENSE가 PC11에 연결 | PC3/ADC1_IN9, 물리 핀 11로 이동 | PC11은 의도한 ADC 입력이 아님 |
| VBAT/VDD가 +3.3VA에 연결 | VBAT/VDD는 +3.3V, VDDA/VREF+만 +3.3VA | 디지털·아날로그 전원 도메인 혼선 |
| SWD 핀에 PA4/PA5가 잘못 연결 | `1=VTref`, `2=SWDIO`, `3=SWCLK`, `4=NRST`, `5=GND` | 디버거 연결 실패 및 신호 충돌 가능 |
| CAN ESD가 실제 CANH/CANL과 분리 | D301을 실제 버스에 연결 | 회로도에 있어도 보호 경로가 작동하지 않음 |
| 엔코더 보호 위치가 MCU 쪽 | 외부/커넥터 쪽 RAW net 기준으로 재배치 | 서지가 보호소자보다 먼저 내부 회로에 도달할 수 있음 |

모든 의도적으로 사용하지 않는 MCU 핀에는 no-connect를 넣고, 전원 플래그와 계층 라벨을 정리했다.

## 4. ERC 경고와 회로도 가독성 정리

- 잘못된 global label shape와 설치 라이브러리와 다른 심볼 정의를 고쳤다.
- 오프그리드 연결점, 중복 wire tail, 잘못된 footprint link와 겹치는 텍스트를 정리했다.
- CAN, 전원 입력, 전력단 계층을 기능 블록별로 다시 배치했다.
- 단순히 경고 클래스를 숨기지 않고 실제 연결·라이브러리 문제를 수정했다.
- 최종적으로 KiCad 10.0.5 ERC 오류 0개/경고 0개를 달성했다.

초기 CLI 검증 중 사용자 설정을 읽지 못하면 수백 개의 library lookup 경고가 발생한다는 점도 확인했다. 실제 KiCad 10 설정 경로를 사용해 재검증했으며, 현재 저장된 `ERC_REPORT.json`에는 위반이 없다.

## 5. AS5047P 온보드 엔코더와 SPI 공유

- 외부 엔코더 커넥터 방식 대신 AS5047P를 PCB에 직접 장착하는 방향으로 변경했다.
- 3.3 V 모드로 VDD와 VDD3V3를 묶고 100 nF + 1 uF 디커플링을 추가했다.
- SPI1을 DRV8323RS와 공유하고 `DRV_CS=PA4`, `ENC_CS=PA2`로 분리했다.
- A/B/I는 각각 PA0/PA1/PA15로 연결해 타이머 엔코더와 index/EXTI 사용 가능성을 유지했다.
- AS5047P MISO와 DRV8323RS SDO의 출력 특성 충돌을 줄이기 위해 AS5047P 쪽에 R307 100 ohm 직렬저항을 추가했다.
- 센서 중심을 PCB/축 datum으로 사용해야 한다는 기구 요구를 문서화했다.

## 6. 전력단 핵심 풋프린트 확정

### CSD18540Q5B MOSFET

- TI DNK 권장 패턴을 기반으로 `MotorDriver_Footprints:CSD18540Q5B_DNK`를 만들었다.
- 회로도 논리 패드는 `1=Gate`, `2=Drain`, `3=Source`로 유지하고 실제 패키지 접점을 그룹 매핑했다.
- Q1~Q6에 동일하게 지정하고 KiCad 파서·렌더·넷리스트로 검증했다.

### CRE2512 2 mOhm 션트

- R207~R209를 `CRE2512-FZ-R002E-3`, 2 mOhm, 3 W로 확정했다.
- 제조사 권장 랜드 패턴의 프로젝트 로컬 풋프린트를 만들었다.
- 20 A에서 `I²R = 0.8 W`, 40 A에서 `3.2 W`임을 계산해 40 A는 짧은 피크로만 취급하도록 했다.
- 고전류 경로와 Kelvin 센스 경로를 서로 다른 패드 영역에서 가져와야 한다는 배치 규칙을 문서화했다.
- DRV8323RS의 CSA gain은 PWM 전에 10 V/V로 설정하고 오프셋을 보정하도록 펌웨어 요구사항을 남겼다.

## 7. 전원 입력과 보호 수정

- J5를 AMASS `XT60PW-M30.G.Y` 수평형 PCB male로 확정했다.
- 기존 generic 심볼 핀 순서가 실제 XT60 풋프린트 극성과 반대인 것을 발견해 `J5.1=GND(-)`, `J5.2=VMOT_RAW(+)`로 수정했다.
- 단방향 SMCJ28A의 방향이 반대로 연결돼 정상 전원에서 순방향 도통할 수 있던 오류를 수정했다. 현재는 `pin 1/K=VMOT`, `pin 2/A=GND`이다.
- VBUS 분압은 150 kOhm/10 kOhm으로 25.2 V 입력 시 약 1.575 V가 되도록 유지했다.
- 역극성, 프리차지/돌입과 지속 회생 에너지는 한 축 TVS만으로 해결하지 않고 6축 중앙 전원에서 결정하도록 남겼다.

## 8. 원작 비교와 전체 풋프린트 선정

참고 계보는 `sirojudinMunir/stm32-FOC`와 `sirojudinMunir/3D-printed-cycloidal-actuator`이다. 원작은 STM32F405 + DRV8302이고 모터 U/V/W를 PCB 납땜 패드로 직접 연결한다. 현재 설계는 STM32G474 + DRV8323RS, 3-션트, AS5047P, CAN FD로 확장됐으므로 원작을 그대로 복사하지 않았다.

사용자가 탈착식을 선호해 다음을 확정했다.

- J2: AMASS `MR60PW-M.G.B`, `1/2/3=U/V/W`
- J1: JST SH 5핀 SWD
- J3/J4: JST GH 3핀 CAN IN/OUT
- F1: Littelfuse `0463030.ER` 30 A
- C_BUS1/4/5/6: Panasonic `EEHZV1H121P` 120 uF/50 V 4개
- Y1: ECS `ECS-080-8-33AQ-JEN-TR3` 8 MHz/8 pF
- L1: Vishay `IHLP2525CZER220M51` 22 uH
- D1: `B260A-13-F` 2 A/60 V
- FB1: `BLM18AG601SN1D`
- SW1/SW2: `TL3301NF160QG`
- 나머지 일반 수동소자와 U1~U4 생산 패키지

MR60, 0463 퓨즈, ECS 크리스털은 제조사 2D 도면으로 로컬 풋프린트를 만들었다. MR60 고정 탭은 회로 핀이 아니므로 번호 없는 도금 슬롯으로 만들어 phase net에 들어가지 않게 했다.

## 9. Rev E7 최종 검증

- 계층 부품: 96개
- 풋프린트 미지정: 0개
- 실제 풋프린트 파일 확인: 96개 통과
- 핵심 전기 네트: 32개 통과
- KiCad 10.0.5 ERC: 오류 0개, 경고 0개
- 프로젝트 로컬 풋프린트 5개: KiCad 파서 통과
- 네 계층 시트: PDF/PNG 렌더와 육안 확인
- 새 벌크 커패시터와 phase-A 블록의 최초 겹침을 발견해 재배치
- 오래된 “J2/F1 미정” 주석을 실제 선정 부품으로 수정

검증 도구는 `hardware/controller/tools/verify_netlist.js`와 `verify_footprints.js`에 있다.

## 10. 정리 결과와 현재 경계

### 완료된 것

- 회로도 논리 구조
- 핀맵과 주요 극성
- 생산 풋프린트 선정
- 주요 부품 MPN과 제조사 근거
- ERC, 핵심 네트와 풋프린트 파일 자동 검증
- 다음 작업을 위한 상태·학습·인수인계 문서

### 아직 하지 않은 것

- PCB 배선, copper zone와 thermal via 설계
- PCB DRC와 3D 간섭 검증
- 전류밀도·열·EMI·회생 에너지 검증
- 제조 Gerber/BOM/PnP 생성
- STM32 HAL 프로젝트와 실제 FOC 제어 코드 생성
- 실물 보드 bring-up과 모터 시험

따라서 현재 상태는 “기구 외곽과 수정 양면 배치를 가진 PCB-A2 기준본”이지 “제작 발주 가능한 컨트롤러”가 아니다.

## 11. PCB-A0 외곽과 초기 양면 배치

- 사용자가 Fusion 360에서 만든 `pcb.dxf`를 기준으로 R29.5 mm 원호와 straight chord의 최대 59 mm 외곽을 만들었다.
- Ø3.5 mm NPTH 장착홀 4개를 PCD52에 배치하고, U4 AS5047P를 하단 모터축 중심에 고정했다.
- PCB를 4층/1.6 mm로 설정하고 Rev E7의 96개 풋프린트와 100개 넷을 불러왔다.
- MR60/XT60/JST와 4개의 120 uF 벌크 캡은 상단, MOSFET 6개·션트 3개·DRV8323RS·STM32·TCAN3413·AS5047P는 하단으로 나눴다.
- 하단 전력단은 모터 플레이트 방향 thermal interface를 만들 수 있게 배치했고, U4 중심 주변에는 자동 배치 금지 구역을 적용했다.
- 실제 KiCad courtyard polygon 기준 0.25 mm 같은 면 충돌, 커넥터 관통홀과 반대면 부품 충돌, 관통 드릴의 Edge.Cuts 침범을 모두 0건으로 정리했다.
- 모든 전기 핀/넷과 회로도 reference를 다시 대조해 96개 부품과 100개 넷이 보존됐음을 확인했다.
- 원본 DXF는 `hardware/controller/mechanical/pcb_outline_rev_a.dxf`, 결과는 `hardware/controller/stm32G474.kicad_pcb`, 상세 판단은 `hardware/controller/docs/PCB_LAYOUT_BASELINE.md`에 기록했다.

### 이번 단계에서 발견한 기구 조건

- 기존 하부 공극 4.0 mm보다 TL3301NF160QG actuator height 4.3 mm가 크다.
- SW1/SW2 위치에 4.8~5.0 mm 국부 pocket을 만들거나 더 낮은 스위치/테스트 패드로 바꿔야 한다.
- MOSFET 구역은 4 mm 간격과 절연 thermal gap pad 방향을 유지하는 편이 열저항에 유리하므로, 버튼 때문에 하부 전체를 일괄 높이는 것은 우선안이 아니다.
- 상단 벌크 캡은 약 10.2 mm이므로 조립 공차를 포함한 11 mm 이상, 권장 약 13 mm의 뚜껑 여유가 필요하다.

### KiCad CLI 충돌 대응

- 이 PC의 `kicad-cli.exe`가 `C:\Users\guswn\Documents\KiCad` 설정 폴더 접근 거부 뒤 Windows memory-write 예외 팝업을 발생시켰다.
- 사용자 파일 손상은 확인되지 않았고 잔류 `kicad-cli.exe` 프로세스도 없었다.
- 이후 `kicad-cli.exe` 사용을 중단하고 KiCad 10.0.5 내장 Python의 `pcbnew` API로 PCB 생성·파싱·검증·SVG 출력을 수행했다.
- 같은 팝업 재발을 막기 위해 원인이 해결되기 전 이 PC에서는 CLI를 실행하지 않는 규칙을 인수인계 문서에 추가했다.

## 12. PCB-A1 실제 조립 방향 수정

사용자 Fusion 조립 이미지를 대조한 결과 PCB-A0는 모터면과 뚜껑면을 지나치게 전기/열 기준으로 해석해 다음 문제가 있었다.

- STM32, CAN IC와 4.3 mm RESET/BOOT 스위치가 모터면에 있었다.
- J3/J4/J5가 직선 절단면을 일관되게 향하지 않았다.
- 5핀 SWD가 큰 JST 하우징에 가려져 펌웨어 업로드 포트가 설계에서 빠진 것처럼 보였다.

PCB-A1에서 다음과 같이 고쳤다.

- J2 MR60만 모터선 인출 위치의 우측 상단 원형 외곽에 배치했다.
- J5 XT60과 J3/J4 CAN은 직선 절단면을 향하도록 정렬했다.
- J1은 `1=3V3`, `2=SWDIO`, `3=SWCLK`, `4=NRST`, `5=GND`를 유지한 1.27 mm 수직 5핀 헤더로 변경했다. USB-C 회로는 추가하지 않았다.
- SW1/SW2를 높이 1.6 mm급 Omron B3U-1000P로 바꾸고 STM32/TCAN3413과 함께 뚜껑면으로 이동했다.
- 모터면 중앙은 U4 AS5047P와 12 x 12 mm 금지 영역으로 보호하고, U2·MOSFET·션트와 저높이 수동소자만 외곽 공극 영역에 남겼다.
- 4개의 120 uF/50 V 벌크 캡과 모든 커넥터·큰 전원 부품은 뚜껑면에 유지했다.

KiCad 내장 Python 검증 결과는 96개 풋프린트, 100개 넷, 닫힌 외곽 1개, 0.25 mm 같은 면 courtyard 충돌 0개, 관통홀/반대면 부품 충돌 0개, Edge.Cuts 침범 0개다. PCB-A1은 미배선이므로 다음 작업은 고전류 입력/하프브리지/션트 Kelvin 라우팅이다.

## 13. PCB-A2 단일 CAN·측면 SWD·전체 재배치

사용 계획이 없는 CAN 데이지체인을 위해 J3/J4 두 커넥터를 유지할 필요가 없다는 결정을 반영했다. `interfaces.kicad_sch`에서 J4 심볼과 전용 CANH/CANL/GND 접속을 제거하고, J3를 `1=CANH`, `2=CANL`, `3=GND` 단일 포트로 남겼다. R301 120 ohm 선택 종단과 D301 ESD 보호는 유지했다.

PCB-A1에서 J3가 직선 절단면에 대해 60도 비뚤어져 보이던 원인은 회전값 240도였다. PCB-A2에서는 절단면 법선과 정확히 일치하는 300도로 수정하고, 한 개의 CAN 하우징이 절단면을 곧게 향하도록 재배치했다.

J1은 임시 수직 1.27 mm 핀헤더에서 JST SH `SM05B-SRSS-TB` 5핀 측면형으로 되돌렸다. 핀 순서는 `3V3/SWDIO/SWCLK/NRST/GND`를 유지하고, 직선 절단면 대신 상단 원형 외곽으로 케이블이 빠지게 했다. USB-C 회로는 추가하지 않았다.

윗면은 서비스/SWD, MCU 제어, CAN, DC-link/입력 전력 구역으로 다시 정리했고 네 벌크 커패시터의 방향을 통일했다. 아랫면은 U2 게이트 드라이버, 중앙 U4 엔코더, Q1~Q6 두 줄과 R207~R209 순으로 읽히게 유지했다. 소형 수동소자 레퍼런스는 BOM/F.Fab에 남기되 양산 실크에서는 숨겨 중첩을 줄였다.

검증 결과는 회로 부품 95개, 넷 100개, 보드 전용 장착홀 4개, 닫힌 외곽 1개, 0.25 mm 같은 면 courtyard 충돌 0개, 관통홀/반대면 충돌 0개, Edge.Cuts 위반 0개다. PCB-A2도 아직 미배선이므로 제작 발주 전 고전류·Kelvin·CAN·센서 라우팅, zone, DRC와 Fusion 3D 확인이 남아 있다.

## 14. PCB-A3 TI 기준 전력 루프 재배치

PCB-A2를 패드 기준으로 다시 측정한 결과 Q1-Q2와 Q3-Q4가 각각 약 20 mm와 22 mm 떨어져 있고, 일부 low-side MOSFET-to-shunt가 14~17 mm, C_BUS2-to-U2가 22 mm인 문제가 확인됐다. 따라서 PCB-A2를 기구 기준으로만 보존하고 전력 배치는 전면 재작성했다.

TI DRV8323R 데이터시트와 `SLVA951` layout guide를 기준으로 다음을 반영했다.

- U2와 여섯 MOSFET, 게이트 저항, 션트, C14~C18/C20/C21을 같은 면에 배치
- U/V/W 각 상을 QH-QL-shunt 독립 셀로 만들고 실제 source/drain/gate pad 방향에 맞춰 회전
- Phase U는 J2 인접 우측, V는 상단, W는 좌측으로 배치
- CPH/CPL, VCP/VM, DVDD, VM 100 nF, CB/SW 커패시터를 담당 U2 핀 쪽에 고정
- U1 전류센스 RC/디커플링/크리스털, U3 바이패스와 J3 ESD/종단, J5-F1-bulk 입력 경로도 로컬 클러스터로 고정

자동 검증을 center distance가 아닌 pad-center distance로 확장했다. 최종 결과는 QH-source-to-QL-drain 2.453 mm, gate-resistor-to-gate 3.303~3.825 mm, QL-source-to-shunt 3.965~4.163 mm다. C16/CPH-CPL 2.128 mm, C18/DVDD 2.326 mm, C14/VM 2.063 mm이며, 물리 충돌과 전기적 거리 오류는 모두 0개다.

외곽, 장착홀, U4 축 중심, J1/J2/J3/J5 위치와 4층/1.6 mm 구조는 유지했다. PCB-A3는 미배선이므로 다음 작업은 입력/DC-link, 하프브리지, gate/source return, shunt Kelvin, buck, ADC/센서/CAN 순의 라우팅이다.

## 15. PCB-A4 크리스털·로컬 수동소자·내부 벅 재감사

PCB-A3에서 HSE 클러스터와 로컬 수동소자를 다시 패드 기준으로 측정했다. U1-Y1은 약 18 mm, OSC_OUT-R1은 약 17 mm이던 이전 배치가 노이즈에 불리했고, DRV8323R 내부 벅은 U2 SW-L1/D1이 약 19~23 mm로 벌어져 있었다.

U1을 안쪽으로 옮기고 Y1/R1/C11/C12, C13, C1~C9/FB1, 전류센스 U/V/W RC, VBUS divider/filter를 해당 U1 핀 주위에 고정했다. CAN R302/C301/C302는 U3, D301/R301은 J3 쪽에 유지했다. 최종 HSE 거리는 U1-Y1 5.074 mm, U1-R1 2.665 mm, R1-Y1 3.379 mm, load cap-Y1 4.509/4.616 mm다.

기존 L1 `IHLP2525CZER220M51`와 D1 `B260A-13-F` SMA는 크기와 높이 때문에 사용자 4 mm 모터측 공극과 작은 SW 루프에 불리했다. 회로도와 PCB를 Coilcraft `LPS4018-223MRC` 22 uH 및 Nexperia `SS2FH6` 2 A/60 V로 변경했다. L1/D1은 motor side, C22는 같은 면, C5는 바로 맞은편 lid side에 배치했다.

J2의 회전된 5.6 mm 사각 패드는 유효 바운딩박스가 약 7.03 mm라 L1과의 간격을 별도로 확인했다. L1을 회전·미세이동해 J2 패드 및 C21 양쪽 모두 0.25 mm courtyard 규칙을 만족시켰다. 최종 벅 거리는 U2 SW-L1 8.952 mm, U2 SW-D1 7.627 mm, L1-D1 2.749 mm, L1-C5/C22 2.536/4.018 mm다.

`hardware/controller/tools/validate_pcb_a4.py`는 4층/1.6 mm, 외곽/홀/축, J4 부재, 인터페이스, L1/D1 부품·면, 0.25 mm 물리 여유와 66개 전기 거리 계약을 검사한다. 최종 결과는 물리 오류 0개, 전기 거리 오류 0개다. PCB-A4도 미배선이며 다음 작업은 power/buck/Kelvin/HSE/ADC 라우팅과 DRC/열/Fusion 검증이다.

## 16. PCB-A5 회전 DXF 적용

사용자가 직선 절단면을 수직으로 정렬한 `pcb_rotate.dxf`를 제공했다. Rev A와 비교한 결과 크기와 원호는 같고 외곽·장착홀 전체가 축 중심 기준 30도 회전한 형상이었다. 외곽과 홀만 바꾼 첫 시험은 새 홀과 기존 U1/J2/SW2/전력부, J3/J5 주변에서 27건의 충돌을 만들었다.

PCB-A4의 모든 부품, 장착홀과 도면을 축 중심 `(100,100)` 기준으로 강체 회전하는 방식으로 변경했다. 이 방법은 새 DXF와 정확히 일치하면서 전력/HSE/ADC/CAN/벅 상대 배치와 66개 전기 거리를 보존한다. 회전 좌표 반올림으로 0.25 mm 경계에 걸린 C14만 C16에서 멀어지는 방향으로 0.10 mm 이동했다.

최종 PCB-A5는 장착홀 `(±18.384776, ±18.384776) mm`, 수직 절단면, J3/J5 절단면 출구, U4 축 중심을 만족한다. `validate_pcb_a5.py` 결과는 물리 오류 0개, 전기 거리 오류 0개다. 새 DXF는 `hardware/controller/mechanical/pcb_outline_rev_b_rotated.dxf`에 보관한다.

## 17. PCB-A5 전체 라우팅 준비와 자동배선 시험

사용자가 PCB 전체 배선을 요청했다. 먼저 저장소 PCB-A5를 재검증해 95개 회로도 풋프린트, 보드 전용 홀 4개, 넷 100개, 트랙 0개, zone 0개와 물리/전기 거리 오류 0개를 확인했다. 전체 30도 회전 배치는 패드와 로컬 클러스터의 상대 관계를 보존하며 KiCad의 임의각/45도 배선을 막지 않으므로, 장착홀 간섭을 만드는 직교 재배치 대신 현재 배치를 유지하기로 했다.

로컬 복사본에서 Default/SENSITIVE/CAN_DIFF/GATE_DRIVE/POWER/HIGH_CURRENT netclass 시작값과 Specctra DSN을 만들었다. 공식 Freerouting 2.3.0과 휴대용 Adoptium Java 25를 저장소 밖 임시 폴더에서만 사용했다. 첫 시험은 HIGH_CURRENT 1.5 mm까지 maze router에 맡겨 탐색이 지나치게 길어 중단했고, 두 번째는 0.60 mm topology seed로 낮춰 첫 fanout pass에서 238개 SMD 패드를 fanout했다. 사용자의 당일 작업 종료 요청으로 두 번째 시험도 중단했으며 완성 SES는 생성되지 않았다.

자동배선 시험 결과는 저장소 PCB에 import하지 않았다. 따라서 현재 기준본은 계속 트랙/zone이 없는 PCB-A5다. 다음 작업은 `hardware/controller/docs/ROUTING_PLAN.md` 순서에 따라 전력·게이트/source return·Kelvin·벅·HSE를 먼저 수동 고정하고, 자동배선은 나머지 일반 신호 topology 보조에만 사용하는 것이다. 로컬 재개 지점과 도구 주의사항은 `docs/ROUTING_HANDOFF_2026-08-22.md`에 기록했다.

## 18. PCB-A6.1 외곽 인터페이스 정리와 핵심 34트랙 시험

사용자 검토에 따라 J1 SWD를 상단 우측 원형 외곽에서 하우징이 보드 밖을 향하도록 재배치했고, D3 STATUS와 D2 PWR LED를 윗면에서 좌우로 정렬했다. PCB 파일 리비전은 `PCB-A6.1-PLACEMENT`이며 PCB-A5의 회전 외곽, 장착홀, 전력/HSE/ADC/벅 상대 배치는 유지한다. `validate_pcb_a5.py` 재검증 결과 95개 회로도 풋프린트, 보드 전용 홀 4개, 넷 100개와 물리/전기 거리 오류 0개다.

저장소 밖 A7 작업본에서 게이트 저항 이후 MOSFET gate, U/V/W 하프브리지 commutation, low-side source-to-shunt에 총 34트랙을 작성했다. 사용자 정의 clearance/min-width 검사는 위반 0건이지만 미연결 219개, zone 0개 상태다. 0.60 mm 병렬 연결은 topology seed일 뿐 20 A 최종 동박이 아니므로 저장소 기준 PCB에는 반영하지 않았다. 다음 작업은 DRV8323 로컬 루프, Kelvin, 벅, HSE, ADC, CAN과 plane/pour를 KiCad 인터랙티브 라우터로 완성하는 것이다.
# 2026-09-10 — E8 요구사항 재정리 및 회로 검토

- 사용자 실제 조건(5010 360KV, 초기 12V SMPS, USB-C, 단일 CAN)을 기준으로 요구사항과 수락 조건을 통합했다.
- D2/D3 역극성, ROM 부트로더와 PC4 ENABLE/CAN 기본 상태 충돌을 발견해 수정했다.
- DRV_EN=PB6, CAN_STB=PB7, USB_NO_VBUS=PC13, TEMP_BOARD=PB2를 반영했다.
- USB-C/ESD/하드웨어 VBUS 차단과 PCB NTC 등 15개 부품을 추가했다. 총 110개 인스턴스, R301은 기존 DNP 유지.
- 퓨즈/TVS 도식과 중복 핀 UUID 4개를 정리했다. 전력 부품의 용량은 임의로 변경하지 않았다.
- 355개 정적 회귀검사를 통과했다. 반복 crash 이력 때문에 KiCad CLI/최신 ERC는 실행하지 않았고 과거 ERC를 재사용하지 않았다.
- PCB/외곽/홀/기존 배치/배선은 수정하지 않았다. E8과 미동기화 상태임을 기록했다.
- 상세 근거와 남은 결정: [E8 회로 검토](../hardware/controller/docs/SCHEMATIC_REVIEW_2026-09-10.md).

## 2026-09-10 — AI 로봇팔 목표·IOC 감사·top-down 문서화

- 사용자 목표를 AI가 로컬 실행 경로를 통해 제어하는 실제 팔로 갱신했다. STM32G4/DRV8323R/기존1:20 사이클로이드 유지 조건을 재확인했다.
- 예산을 기존 PCBA5장 논의에서 6개20만 원 목표로 갱신했다. 필요 시 초과 검토 가능하나 최초 제작 성공 보장/자동 구매 승인이 아님을 명시했다.
- 실제 IOC와 E8 MCU 물리핀/넷·초기 상태·주변장치/계산을 대조: 229개 검사, 32실제+3가상핀, 메모리 오류주입5개 검출. IOC 원문은 변경하지 않았다.
- ADC1 U/W/VBUS 순차 변환과 수집 코드 부재, break/IWDG·기동/정지·CAN 프로토콜·온도/앱 USB·native 환경 미완료를 구분했다. ENABLE LOW일 때 DRV SPI도 OFF라는 기동 순서를 문서화했다.
- 회로355개 정적 검사 재확인. native KiCad ERC/CubeMX 생성·빌드·실기 검증은 실행하지 않았다.
- 별도 cycloid_Reducer main과 로컬 HEAD f1c75cce34aca45136a1072805063899a2c942a9, f3d/stl 파일 존재를 확인했다. 치수/성능 검증은 하지 않았다.
- 헌장→시스템/로드맵/예산→분야별 감사→실제파일/증거 구조와 사용자용 도식, 작업자용 AGENTS/HANDOFF를 작성했다. 오래된 USB 부재·배선부터 재개 문장을 현재 문서에서 제거하고 원본은 archive에 보존했다.
- 검토/문서/검사 도구만 반영. 회로·PCB·기구 추가 수정, 설치/구동/발주/commit/push 없음.
- 근거: [IOC 감사](../firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md), [결정 기록](DECISIONS.md), [문서 운영](DOCUMENTATION_POLICY.md).


## 2026-09-10 — E9 공유 SPI 및 로컬 전력 커패시터 보완

- 사용자의 파일 수정 승인에 따라 사본/백업에서 수정했다. R6=2.2kΩ, SPI /256·664.0625kHz로 변경하고 U상 기존 캡을 유지하면서 V/W상 C_BUS7–10을 추가했다.
- L1 정상상태를250mA 계획 부하로 계산해 조건부 유지했다. 시동/단락/고온과 SMPS 회생/역극성/퓨즈 선정은 미완료로 남겼다.
- 회로382개/IOC231개 assertion, 오류주입7개, 계산 회귀 통과. 기존488핀의 넷/위치와 배치 UUID 불변, IOC 논리 변경2줄 확인.
- 최신 native ERC/CubeMX 생성·빌드·실물은 미실행. PCB/기구 변경·발주·구동·commit/push 없음.
- [변경 근거·비용·가정·남은 gate](../hardware/controller/docs/ELECTRICAL_FIXES_E9.md).

## 2026-09-10 — 예정24V SMPS 채택 및 전원 설계 검토 P1

- 사용자: LRS-350-24는 나중에 구매하고 그 제품 기반으로 다음 작업 진행. 24.0V/시스템 한 대의 계획을 요구/헌장/구성/예산에 반영했다. 6축 총용량은 보증하지 않음.
- TI/민웰/퓨즈/TVS 공식 자료와 실제 E9 전원 넷/부품을 대조했다. 명목24V 때문에 즉시 상향할 전력소자·분압 오류는 발견하지 않았다. 기존30A F1과SMCJ28A를 보호 완료로 인정하지 않았다.
- 공통 모터측 초퍼+제동저항, 공급원측 역류/돌입/차단, VM/VDRAIN 공통 유지, 분기 단선으로 고립된 관절이라는 실패 모드를 문서화했다. 상세 외부 회로/부품 구현은 아직 없음.
- 27V ON/26V OFF/28V 목표를 공차 검토 후보로 계산했다. ±1%는 부품으로 검증해야 할 총오차 예산이며 확정 하드웨어값이 아니다. 벌크24→28V49.92mJ, 분압24V→1.5V, RC93.75µs, 조건부 정상 벅 계산을 재현하는 도구를 추가했다.
- 새 검사57개/오류주입7개, 기존 회로382개/IOC231개·오류주입7개 통과. native KiCad ERC/CubeMX/생성·빌드·SPICE·실물은 미실행. 문서 링크/기록 hash 검사는 별도 재실행한다.
- 사본에서 문서/검사 도구만 수정, 원본 hash 확인과 백업 후 반영. 회로/IOC/PCB/기구는 변경하지 않음. 관절 BOM 증가0개, 외부 보호부 비용 미견적. 구매·발주·구동·commit/push 없음.
- 상세: [전원 설계·근거·다음 회로 작성 기준](../hardware/controller/docs/POWER_DESIGN_24V.md), [전원 검사](../hardware/controller/tools/check_power_contract.js).

## 2026-09-10 — 외부 공통 전원부 P2 회로 작성과 학습 자료

- 사용자: 다음 실제 작업을 진행하면서 판단/학습/재개 문서를 함께 관리. PWR-03/04/SYS-02/COST-01에 따라 별도 `hardware/power_guard`에3시트37개/18넷 초안을 추가했다. 기존 E9 관절 회로·IOC·PCB·기구는 변경하지 않았다.
- 공식 TI 핀맵으로 LM74700+Q1, TPS7A1601, LM4040A25, LM393B, UCC27517+Q2를 연결했다. PG분압을 사용해 정상 및 reference-open의 PG과전압을 정적으로 검토했다. 저항/D1/커넥터/퓨즈/차단·돌입·열·기동 검증은 남겼다.
- P1±1% 가정 대신 실제 후보 공차를 계산해 ON26.62~27.42V/OFF25.60~26.47V,384µF/100W 예시62µs로 갱신했다. 피드백 수준/유효C/노이즈/배선 가정을 명시해 실제 보호 정격으로 과장하지 않았다.
- 새 결선289개·오류주입10개, 계산20개 self-test·11개 static screen 통과. 별도 검토자가 IC 핀과 핵심 넷/극성을 재대조했다. 기존 회로382/IOC231·오류주입7/P1전원57·오류주입7 회귀 통과. P2 strict는 미완료9그룹으로 exit1 유지.
- 기존 정적 parser는 rootFilename 선택 인자만 추가해 다른 외부 회로도 읽게 했다. 기본 stm32G474 동작은 유지했다. P1 도구는 비교 이력임을 출력하고 P2로 안내하며 계산값은 보존했다.
- 임시 비-native 도식 렌더로3시트의 큰 잘림/겹침만 보조 확인했다. KiCad CLI/native ERC/SPICE/PCB/실물 검증은 미실행. 실제 CAD 형태는 labels 중심 초안이며 native 가독성/전원flag·land-pattern 검토가 남는다.
- 회로별 설명·에너지 경로·공차식·기동 순서·고장/시험표·공부 질문과 top-down 상태/인수인계를 갱신했다. 대상 hash/검증은 [P2 증거](../hardware/power_guard/P2_AUDIT_EVIDENCE.json)에 기록했다. 구매·발주·구동·commit/push 없음.
- 다음은 [P2 §6](../hardware/power_guard/README.md)의 기동/고장 transient 및 입력 돌입·차단 회로 구체화. 하중 정보가 필요한 Ω/J/W 항목만 미확정으로 남긴다.

## 2026-09-10 — P3 기동·brownout·공통 입력 충전 검토

- 사용자 요청에 따라 전원 기동/입력 보호 후속 검토를 진행했다. 해당 요구 PWR-03/04/05, SYS-02, COST-01. P2 외부 CAD와 관절 E9/IOC/PCB/기구는 유지했다.
- LM393B 정확도 보증 공급범위와 UCC27517 UVLO 최소값의 차이를 기록했다. TLV1822DR의 POR/핀 호환성만으로 교체하지 않고12V 시험 조건·입력 clamp 역급전·출력 인터페이스를 미검증으로 남겼다. R25=74k 후보도 미적용이다.
- 읽기 전용 기동 도구는12개 조건부 상태와 분압/가상 선형 ramp/에너지 민감도를 계산한다. 독립 검토로 부분 brownout 재상승의 UVLO 이력 누락과0V 분압 코너를 수정했고28개 자체 시험을 통과했다. **SPICE 또는 관측한 오류 파형이 아니다.**
- 입력 충전 도구는24/28V·33/47Ω±5%의12조합을 정전력/정전류/무부하로 계산한다.24V 최대 전달 전력4.36/3.06W는6축 로직 계획 예산4.95W보다 작으므로 저항값을 확정하지 않았다.4mF/Δ0.5V도 예시이며 실제 부하·용량/접점 정격이 아니다.27개 자체 검사 통과.
- 수동 OFF/PRE/RUN은 동작 요구만 정의, 자동 중단/전압차·투입 전류 인터록은 미구현이다. LM5069-1 자동 입력 후보를 선정 전 비교 대상으로 기록했고, ideal diode 앞뒤 순서·역극성·회생/복구·고온 SOA를 다음 계산에 남겼다.
- 기존 회로/IOC/P1/P2 회귀와 각 strict 실패를 재확인하고 [P3 증거](../hardware/power_guard/P3_AUDIT_EVIDENCE.json)에 결과/입력 hash를 기록한다. 문서 상위 요약·판단·학습·인수인계까지 연결했다. 반복 crash KiCad CLI/native ERC/SPICE/실물은 미실행.
- 이번 BOM 변화0, 부품 구매/발주/구동/commit/push 없음. 다음은 **E9 standby·시동/총C 상한 → 자동 입력부 전류·전력·타이머와 FET 고온 SOA 수치화**, 아날로그 기동 모델의 유효성 확인이다.

## 2026-09-10 — P6 PCB 준비와 연결 동기화

- 입력 시점은 실제 P5 공통 전원부(4시트58개)·E9 관절·A6.1 PCB였다. P5 구현/검사 이력은 P5_AUDIT_EVIDENCE에 보존하며, 이번에 바뀐 pinned 파일만 P5 baseline overlay로 보관한다.
- 사용자 직선부 외부전선 목적/J6 원형부 허용을 top-down 요구·기구·PCB 원장에 기록했다. 외곽/홀/U4축/기존99개 위치·방향·면·UUID는 유지했다.
- 격리 KiCad10 native E9 ERC0/5시트와114부품/110nets XML을 확인. PCB에 새19개를 외부parking하고 값/DNP/핀넷/path/필드를 동기화했다. A8-E9-SYNC118footprint,track/via/zone0.
- native DRC에서J2 Cu5.6>pitch5.5 실제short를발견해local/embedded Cu5.0으로수정했다. U2 stockthermal-via의반대면Cu가MCU와충돌하는문제는재배치과제로확인했다. 도형/비아를지워회피하지않았다.
- 최종native DRC231/미연결296/parity0,exit5·stderr없음. 첫30초timeout/sandboxHKCU오류/재시도결과를구분해보존했다. 이미지handler중복로그와native최종로드확인도기록했다. 기본ignore추가없음.
- geometry24/입력보호34/PG계산20 자체검사를추가했다. 정적PASS·ERC0을배치/제조/보호승인으로해석하지않았다. D4/D5작은후보·Q3타이머열민감도·PG저항1개보완안은CAD미적용검토다.
- 회로/IOC/기구/공통전원CAD불변. 현재상태/재개/학습질문/판단근거/파일hash를연결했다. 사본검사후원본hash확인·복구백업을거쳐대상파일만배포한다. 구매/발주/통전/commit/push없음.
- 다음은 [P6 보고서](../hardware/controller/docs/PRE_PCB_REVIEW_P6.md)의S2 실제부품군재배치, 양면방열영역과전력루프우선. 신규부품대기상태를완성배치로보여주지않는다.

## 2026-09-19 — E14 제조사 모델·부품·off-domain 검토

E14에 제조사 실효용량 모델을 적용해 C602교체·C22/C802병렬과 전류입력100k3개를 반영했다. 12시트168개, native ERC0·핀대조3263개·계산31개 통과. 기존 E13·S3 PCB/IOC를 보존했다. USB 절전·역류/전환·ROM GPIO 실측과 외부 분기 보호/퓨즈 열·실제 제조/BOM 조건은 미완료다. [설계 판단](../hardware/controller/docs/POWER_DESIGN_24V.md#e14-review), [검사/보존 증거](../hardware/controller/verification/e14/E14_AUDIT_EVIDENCE.json). PCB 작업·통전·구매·commit/push는 하지 않았다. 다음은 E14 PCB 사본 동기화/공간 검토 및 외부 분기 보호/적층 조건 해소다.
