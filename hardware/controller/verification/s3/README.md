# S3 실제 배선 검토 사본

현재는 **S3-DRAFT-11**이다. [프로젝트](candidate11/stm32G474.kicad_pro)와 [PCB](candidate11/stm32G474.kicad_pcb)를 같은 폴더의 회로·라이브러리와 함께 연다. 전체 배선·제작·구동 검증은 미완료다.

수치/해시는 [S3 증거](S3_AUDIT_EVIDENCE.json), 판단과 다음 단계는 [배선 원장](../../docs/ROUTING_PLAN.md), 제작 진행은 [FAB-01~12](../../docs/ROUTING_PLAN.md#jlcpcb-preflight)가 소유한다. 체크리스트12개는 모두 미완료다.

## 이번 사본

- 선분607개·비아70개·zone0. W 출력, 퓨즈–벌크/TVS 및 입력 접지 일부를 추가했고 드라이버 출구와 온도 필터를 조정했다. 전력125/36 + 입력50/18 + 게이트360/16 + F 신호72/0이며 전체 전류 루프의 완성은 아니다.
- 게이트·측정20/24개와 필터2/2개의 실제 연결을 확인했다. 미연결은 U_SH/V_GL/V_GH/W_GH다. 기존17개에서4개 추가·V_GH1개 미연결 전환이며 긴 SH/PGND는 전기 검토가 남는다.
- S2-08 대비22개 배치 변경(이번10A 대비16개).118 footprint·582pad·110net·외곽/H1–4/U4/J2/J1 계약을 보존했다. W7을 추가로 왼쪽0.5mm 옮겨 이전 Q6 패드2개의 엔코더 영역 침범을 수정했다.
- 최종 native DRC는201위반/218미연결/parity0. 단락·구리 간격·courtyard·동박 외곽·dangling은0이며 방열 드릴25·USB 홀4·라이브러리68·실크/글자104건은 남는다.
- 전력 패드89개·배선341개의 HSE/엔코더 예약 영역 겹침0, 입력 GND와 측정선의 중간 합류0을 확인했다. TEMP_BOARD와 게이트/SH/측정선의 반대층 투영23쌍은 노이즈 미완료 항목이다. GND plane과 V_SN 비아2개의 면 격리는 아직 없다.

[DRC](native_drc11.json), [실행 기록](run_records/drc11.json), [계약](implementation/routing_contract11.json), [gate 연결](implementation/gate_endpoints11.json), [같은 넷 합류/필터 투영](implementation/routing_contacts11.json), [W 전용 출력 연결](implementation/power_saved_copper11.json)을 따른다. 실제 DRC 종료 코드5는 남은 위반을 뜻한다. PCB/프로젝트/규칙의 실행 전후 해시도 기록했다.

미리보기: [앞면 동박](svg11/stm32G474-F_Cu.png), [뒷면 동박](svg11/stm32G474-B_Cu.png), [앞면 부품](svg11/stm32G474-F_Fab.png), [뒷면 부품](svg11/stm32G474-B_Fab.png). 외층 도면에는 내부 전력층이나 아직 없는 접지면이 표시되지 않는다.

## 보존과 재개

P7·S2-08 및 [S3-10A의 당시 입력/증거](../../archive/s3_draft10a/ARCHIVE.md)를 보존했다. candidate09/09b/10/10a와 해당 보고서는 중간안/이력이다. 09b의 HSE 침범,10의 적층 누락,10A의 프로젝트 저장 표현 차이는 당시 기록에 남겨 두며11의 새 native 합격으로 바꾸지 않았다. 이전10A의 HSE 감사가 엔코더 전력 패드까지 확인한 것은 아니었다.

저장소 루트에서 읽기 전용 검사를 실행한다.

```powershell
$env:KICAD10_FOOTPRINT_DIR = 'C:/Program Files/KiCad/10.0/share/kicad/footprints'
node hardware/controller/tools/verify_pre_pcb.js --self-test
node hardware/controller/tools/validate_schematic_requirements.js
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node docs/check_docs.js
```

다음은 남은 gate4개/긴 왕복, FET·로컬캡 전원 분배와 고전류 귀환, MCU/DRV·통신·기준면 및 제조 문제다. 5A RMS/상은 모터 정격이 미상인 상태의 잠정 검토점이며 파형·열·전류 실측은 수행하지 않았다. [인수인계](../../../../docs/HANDOFF.md)에서 이어간다.

## 검사 환경과 보관 파일

이번 S2·S3의 [문서/GitHub 반영 범위](../../../../docs/WORK_HISTORY.md#github-s3-checkpoint)를 함께 확인한다. 원본 보고서에는 실행 당시 `C:/manipulator` 절대경로가 기록돼 있고 현재 검증기는 이를 실제 checkout 경로와 비교한다. 따라서 위 검사는 Windows의 `C:/manipulator`에서 확인한 절차다. 다른 위치/운영체제의 checkout에서는 CAD 열기와 별개로 검증기의 명시적 근거 경로 매핑을 구현·검사해야 한다. 원본 보고서의 경로나 해시를 단순 치환하지 않는다.

기본 증거 검사는 저장소에 보관한 파일만 읽고 `_review`를 사용하지 않는다. 개별 native 도구를 재실행할 때는 [도구 안내](../../tools/README.md)의 모든 입력 인자와 존재하지 않는 새 출력 파일을 지정한다. 기존 보고서는 덮어쓰지 않는다. 일반 `.prl`/잠금 파일은 제외하지만 역사 입력/대응표에 결속된 UI 파일8개와 잠금 파일1개는 `archive` 아래 증거로 보관한다. 현재 사본의 UI 설정이나 활성 잠금으로 사용하지 않는다.
