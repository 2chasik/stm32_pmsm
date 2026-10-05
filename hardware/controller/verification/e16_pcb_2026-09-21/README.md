# E16 PCB 재개·배치 시험·선택 자동배선 증거 — 2026-09-21

기준 commit `7651662361549f6321c29c83047929957b319cca`. 상위 요구는 [배치/핵심 경로](../../docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions), [자동배선 계약](../../docs/ROUTING_PLAN.md#hybrid-routing). 사용자 승인에 따라 새 사본에서 진행했다. **최종 배치/배선/제작 합격본이 아니다.** 원본 S3/E16/외부 P7/IOC는 보존했다. 회로 부품 수/종류 변경 및 구매 없음.

## 2026-09-22 마감 — 내일 이어갈 정확한 상태

사용자가 현재 묶음까지만 검증·정리하고 다음 날 이어가도록 요청했다. 최신 저장본은 **[critical07 PCB](critical07/stm32G474.kicad_pcb)**이며 **부분 배선·P/R/A/I 미통과**다. 이 폴더의 프로젝트/회로/라이브러리를 함께 사용한다. 이후 작업은 새 폴더에 만들고 이 증거를 덮어쓰지 않는다.

- 입력 [placement08](placement08/stm32G474.kicad_pcb), [부품 이동 기록](placement08-changes.json), [전체 직접 배선 계획](critical-plan07.json), [쓰기/재로드 검사](critical07-write.json), [독립 마감 감사](critical07-audit.json).
- 172 footprint, **107선분/14via/0zone**. B01 입력·일부 벌크 왕복, B06 CP/VM/VREF/DVDD와 로컬 귀환, B07 벅 입출력·분압/출력 sense 일부, R201~206→Q1~6 gate 말단6개. 드라이버부터 게이트까지의 전체 경로·Kelvin·상전류·전체 공급/귀환은 미완료다. 이전 placement02의 HSE/LED 시험 배선은 이 리비전에 포함되지 않는다.
- [KiCad DRC](critical07-drc.json): **498위반/395미연결/parity0**, 실제 exit5/timeout없음/stderr빈값/입력hash불변. 동박 clearance/short/courtyard overlap은0. 남은 유형은 silk-over-copper199, silk-overlap174, library mismatch67, thermal drill25, text-height23, USB hole-clearance4, silk-edge4, dangling-via2다. 실패를 합격으로 바꾸거나 규칙을 완화하지 않았다.
- Gate 말단6개 native pad-edge 샘플 길이 **0.688~1.022mm**(해상도0.005mm), 양끝 접촉 확인. 2mm 국부 목표만 확인했으며 전체 gate/source loop 합격을 뜻하지 않는다.
- **별도 영역 검사 불합격:** B01 bulk5→J5 고전류 GND 선분4개가 `[94,106]²` 엔코더 배제 영역에 걸린다. 일반 GND라는 이유로 전력 귀환을 검사에서 빼면 안 된다. SW/PHASE의 HSE 투영 겹침은 이번144개 전력 객체 검사에서0이다.
- **전체 배치 재검토 필요:** DRV→Q2/Q3/Q4 gate는 pad 크기를 보수적으로 빼도 직선 하한이 각각22.871/22.026/20.762mm로20mm 목표를 넘는다. 실제 배선은 아직 없으며 더 길어진다. 국부 저항 배치만 끝내고 P 통과로 처리하지 않는다. 제13.5절의 목표 초과는 배치 수정 또는 근거 있는 대체 검증이 필요하며 아직 승인된 예외는 없다.
- sync01 대비 부품/패드/넷·고정 H1~4/J1/J2/J3/U4 변경0, 보호된 S3/E16 입력47파일 hash 일치. 계획의 기존95선분/12via 보존. 회로 부품/구매/제조 견적 변경0, 제조·통전·commit/push 없음.

마감 회귀: [검사 요약](close-checks.json), [채택 E16 3301 대조](close-e16-adopted.log), [이전 회로 정적382](close-schematic.log), [IOC self-test](close-ioc.log), [문서 검사](close-docs.log), [DRC 객체별 차이](critical06-to-07-drc-delta.json). 현재 PCB 폴더를 회로 전용 E16 검사기에 넣은 [실패 기록](close-e16.log)은 `Project settings changed` 1건이다. 검사기가 E14 프로젝트와 byte 동일성을 요구하기 때문이며, 새145넷/18클래스 프로젝트는 sync01과 정확히 동일하다. 검사기를 완화하지 않았다. DRC 차이는 신규70/제거77로, 신규 기록은 이동 좌표가 달라진 실크·글꼴·라이브러리 비교 항목과 재작성된 via 경고다. 신규 위반0이라고 기록하지 않는다. 외부P7/firmware의 git diff0, 문서/도구 텍스트 diff-check0을 확인했다. IOC strict8개 미구현 게이트는 그대로다.

**다음 순서:** (1) M0 고정물과 MCU/센서/고전류 통로를 함께 두고 U2–세 상–buck의 전역 배치 및20mm 경로 예산을 먼저 검사한다. B01의 중앙영역 침범도 이 단계에서 해결한다. 기존 미완료 경로를 한 선씩 우회하는 반복은 피한다. (2) 좌표가 유지된 로컬 배선만 재사용하고 전원 왕복·gate/source·shunt Kelvin 독립 탭과 면 격리를 완성한다. nSHDN, VDRAIN sense, VMOT 공급, 전체 MCU 전원/HSE/ADC도 남아 있다. (3) P/R/기준면 조건을 충족한 허용16넷을 A0→A1~A4 묶음으로 자동배선하고 보호 구리/도형·native DRC 차이를 검사한다. 도구 설치 및 A0 왕복 시험을 처음부터 반복하지 않는다.

[배치 F면](geometry-critical07/F_Cu.png) / [배치 B면](geometry-critical07/B_Cu.png)은 courtyard AABB 진단 그림이며 실제 배선은 PCB 또는 live8766에서 본다. 검증 로그와 다음 입력은 이 폴더에 보존했다. 아래 placement01/02 및 probe06은 이력이다.

## 이전 단계 파일과 판정

| 대상 | 실제 결과 / 근거 |
|---|---|
| 입력 확인 | [entry-audit.json](entry-audit.json): E16 168전기 부품, PCB 목표172=전기168+홀4. F1/C22/L1 land 교체, 신규54, 기존107패드 넷 변경 |
| [sync01](sync01/stm32G474.kicad_pcb) | [동기화 기록](sync01-sync.json): 634물리패드 대조,145넷/18클래스 적용. 기존 copper504개 유지/173개 제거(분할 넷·변경 land). [native DRC](sync01-drc-native.json)373/미연결382/parity0 |
| [placement01](placement01/stm32G474.kicad_pcb) | 172개 배치 시험,0copper/0zone. 변경된 양면 floorplan의 기존 copper는 sync01에 보존하고 시험본에서 제거. [plan](placement-plan.json), [기록](placement01-placement.json). 국부 거리/양면 관통홀 장애물을 충족하지 못해 **거절** |
| [placement02](placement02/stm32G474.kicad_pcb) | J5/F1/벌크/HSE 국부 수정, HSE 신호12선분/0via. [기록](placement02-refinement.json). OSC_IN9.513mm, OSC_MCU_OUT2.850mm, OSC_OUT3.967mm. cap GND/기준면·B면 스위칭 검토는 미완료 |
| [이전 자동배선 도구 시험본](router-probe06-gui/copper-only/stm32G474.kicad_pcb) | 수동12+LED자동6=18선분/0via/0zone. [native DRC](probe06-routed-drc.json)516/미연결428/parity0. **여전히 P/R/A/I 불합격·제작 금지** |

도구 시험 PCB SHA256 `64bd3f16163f38d3770e70c6c83e46f8e0e2ba25656db42449a3f274ed2daec3`. DRC 실행의 exit5는 위반 발견이며 crash가 아니다. 각 runtime의 result.json에 실제 exit/stderr/시간/hash가 있다. 최초 sync01 sandbox HKCU 실패 결과도 별도 보존했으며 성공 검사로 세지 않는다.

## 자동배선 도구 통합 시험

- KiCad10.0.5 + Freerouting2.3.0 JAR SHA256 `3cf18d608437740bc497db6b8ef5888e2e60a08de0def20691d1bad0c0e0ee24` + Temurin25.0.4.1+1. 추가 MCP/유료 서비스 없이 기존 로컬 도구를 사용했다.
- router-probe01/02는 실행 준비 오류(바인딩/DSN 넷 개수 검사)를 보존한다. router-probe03/04는 headless의 클래스 제외 미적용으로 각각120초에 종료, SES없음/채택0. 같은 설정을 무한 재시도하지 않았다.
- 공식 [GuiManager 소스](https://github.com/freerouting/freerouting/blob/v2.3.0/src/main/java/app/freerouting/gui/GuiManager.java)의 ignoreNetClasses 적용 위치를 확인했다. 진단용 [공식 소스 ZIP](https://codeload.github.com/freerouting/freerouting/zip/refs/tags/v2.3.0)은 작업 tools 폴더에만 저장했고 런타임을 교체하지 않았다.
- GUI 경로의 [probe05](router-probe05-gui/probe.json)는16.531초, [probe06](router-probe06-gui/probe.json)는12.625초, exit0/timeout없음/SES생성. 172개 전체 부품과145넷을 남겨 두고 STATUS_LED만 허용했다. fanout/optimizer OFF, F면,0.2mm,0via,36.886mm,6선분. 나머지18클래스 제외를 실제 결과로 확인했다.
- Raw SES 가져오기는 H1~4 좌표를 수십nm 반올림하여 exact preservation에 실패했다. [copper-only-import.json](router-probe06-gui/copper-only-import.json)에 차이를 남겼고, 원래 seed에 허용된 새 배선만 전달했다. 원본/GUI 파일은 건드리지 않는다.
- [독립 검증](route-probe-audit.json): 비동박 native 토큰 전체, 기존 copper 토큰 전체, 부품/패드/넷/홀·외곽 보존. [UUID·좌표·설명 기반 DRC 차이](probe06-drc-delta.json)는 신규 위반0/제거0, 미연결429→428. HSE 세 넷과 STATUS_LED 미연결 항목0. 전체516 위반을 숨기거나 완화하지 않았다.
- probe05의 최초 수동 보호 경로에는 Y1 OSC_OUT와의 short/clearance가 있었다. 도구 보존 시험과 전기적 배선 합격을 혼동하지 않고, placement02에서 경로를 다시 작성했다. probe06 HSE 신호에는 그 위반이 없다. 이력 파일을 덮어쓰지 않았다.

이 시험은 P/R/면 완성 전의 도구 검증 사본이다. A0 생산 배선 채택과 A1~A4 확대는 아직 보류한다. 벽시계 시간은 위와 같으며 GPT 토큰 절감량이나 전체 작업 효율은 미측정이다.

## 재현·화면

초기 동기화/시험 도구는 `hardware/controller/tools/`의 inspect_e16_pcb_entry.py → prepare_e16_pcb.py → place_e16_trial.py → refine_e16_placement.py다. 현재 묶음은 refine_e16_gate_placement.py → apply_routing_plan.py(critical-plan07) → 격리 native DRC → audit_e16_checkpoint.py로 작성/검사했다. 전부 새 출력 폴더를 사용한다. 현재 trial 전체를 합격 배치로 재생성/덮어쓰지 않는다. [도구 안내](../../tools/README.md)를 따른다.

검증:

```powershell
python hardware/controller/tools/verify_e16_route_probe.py --evidence hardware/controller/verification/e16_pcb_2026-09-21 --probe router-probe06-gui
```

`python`은 KiCad 포함 Python을 뜻한다. native DRC는 기존 격리 runner로 실행한다. 회로/IOC self-test/문서 회귀는 별도 로그에 남기며 IOC strict의 미구현8개 게이트를 완료 처리하지 않는다.

실시간 화면은 `http://127.0.0.1:8766`, 저장 사본의 PCB4면/회로12시트와 현재 상태를 보여 준다. `_review/live-e16/work`는 file-mode 미리보기 전용이며 GUI로 열지 않는다. 사용자에게 연 `_review/live-e16/inspection-placement02`는 고정 검토 사본으로 덮어쓰지 않는다. 최신 critical07은 위 링크를 직접 열어도 되며, 이후 작업은 새 폴더에서 한다. 브라우저 갱신은 저장/내보내기 기준이고 KiCad GUI의 미저장 편집 스트림이 아니다.
