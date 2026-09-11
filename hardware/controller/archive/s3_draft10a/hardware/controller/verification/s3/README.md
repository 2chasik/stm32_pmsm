# S3 실제 배선 검토 사본

현재 리비전은 **S3-DRAFT-10A**이다. [candidate10a 프로젝트](candidate10a/stm32G474.kicad_pro)와 [PCB](candidate10a/stm32G474.kicad_pcb)를 같은 폴더의 회로·라이브러리와 함께 연다. 원본 P7과 S2-08은 보존했다. 이 사본은 배선 진행 중이며 제조·통전용이 아니다.

제작까지의 진행은 [JLCPCB 체크리스트 FAB-01~12](../../docs/ROUTING_PLAN.md#jlcpcb-preflight)에서 완료 조건·리비전·근거·확인일을 붙여 관리한다.

수치와 파일 식별은 [S3_AUDIT_EVIDENCE.json](S3_AUDIT_EVIDENCE.json), 전기적 판단·대안·비용·남은 작업은 [배선 원장](../../docs/ROUTING_PLAN.md), 재개 순서는 [HANDOFF](../../../../docs/HANDOFF.md)가 소유한다.

## 파일에 반영한 범위

- 118개 footprint와 기존 패드·넷·회로를 보존했다. J2는 3시 B.Cu, J1은 납땜 가능한 5개 홀이다. 외곽·장착홀 4개·U4 축은 고정했다.
- C15/R201/R203/R204/TH501/R13을 이동하고, W상 Q5/Q6/R205/R206/R209/C_BUS9/C_BUS10을 왼쪽 1mm·위쪽 0.5mm 이동했다. 총 13개이며 C11/R302는 이동하지 않았다. [위치 계획](implementation/placement_plan10.json), [실제 변환 기록](implementation/placement_transform10.json).
- 배선 381개 선분·36개 비아·접지면을 포함한 zone 0개. U/V 출력과 3개 상의 일부 로컬 전력 연결 95선분/24비아, 게이트·측정 관련 17개 분기 234선분/12비아, HSE/ADC와 일부 로컬 신호 52선분이다. 완성된 전원 루프를 뜻하지 않는다.
- 110개 넷에 17개 클래스를 실제 적용했다. 공칭 4층/1.6mm 적층은 검토값이며 제조사 확정·USB 임피던스 검증은 남는다.

## 검증 결과와 범위

| 검사 | 최종 candidate10a 결과 |
|---|---|
| PCB SHA-256 | `87757a82ca570801ee78f285fb145bbdc28a5552334e944d8d62df5f5aea5b91` |
| KiCad 10.0.5 전체 DRC | 위반 205, 미연결 231, 회로도 parity 0 |
| 동박·배치 DRC | 단락, 구리 간격, courtyard, 동박 외곽, dangling 위반 0 |
| 남은 205건 | U2 드릴 25, USB 홀 간격 4, 라이브러리 불일치 68, 실크/글자 108 |
| 기구/패드/넷/배선 계약 | 265개 검사 및 13개 변조 검사 통과 |
| 게이트·측정 분기 | 작성한 17개 모두 실제 패드 접촉과 저장된 동박 연속성 통과; 미작성 7개는 제외 |
| 클록 영역의 층간 동박 투영 | Y1/C11/C12/R1 courtyard, HSE 배선 10개, U1 클록 패드 2개와 전력 route/pad 겹침 0 |
| 전류·노이즈·열·제조 적합성 | 미검증 |

[native DRC](native_drc10a.json), [격리 실행 기록](run_records/drc10a.json), [계약 검사](implementation/routing_contract10a.json), [분기 연속성](implementation/gate_endpoints10a.json), [클록 층간 검사](implementation/critical_layers10a.json), [규칙 실효 검사](implementation/native_assignment_audit10a.json)를 확인한다. DRC 종료 코드 5는 미해결 위반이 있다는 실제 결과이며 전체 합격으로 바꾸지 않는다.

도면은 [앞면 동박](svg10a/stm32G474-F_Cu.png), [뒷면 동박](svg10a/stm32G474-B_Cu.png), [앞면 부품](svg10a/stm32G474-F_Fab.png), [뒷면 부품](svg10a/stm32G474-B_Fab.png)이다. F/B 도면은 내부층을 표시하지 않으며 전체 노이즈/귀환 검증을 대신하지 않는다.

## 남은 배선과 판단

1. W상에서 J2까지의 출력 배선은 미연결이다. 기존 긴 내부층 출력은 HSE 아래를 지나 삭제했다. W 부품군의 층간 겹침은 이동으로 해소했지만 새 출력 경로는 아직 작성하지 않았다.
2. U_SH/U_SP/V_GL/V_SH/W_GH/W_SP/W_SH 7개 분기는 미작성이다. W_SH의 엔코더 중앙 통과 경로도 삭제했다. 드라이버 출구·게이트 귀환·Kelvin을 함께 짧게 재배치해야 한다.
3. VMOT_RAW 입력–F1, VMOT 공급망·벌크/로컬캡, 션트 고전류 GND와 PGND 귀환이 남는다.
4. V_SN의 GND 관통 비아 2개는 향후 GND 면에 그대로 연결되면 측정 귀환의 의도가 깨질 수 있다. [쓰기 기록](implementation/write_report10a.json)의 실제 UUID를 기준으로 면 격리 또는 경로 재설계를 구현한 뒤 접지면을 만든다. 현재 zone 0은 격리 구현 완료가 아니다.
5. MCU와 드라이버 전원·디커플링·리셋, SPI/PWM/엔코더/SWD/USB/CAN 등이 남는다. 긴 V/W 게이트·측정 분기와 ADC/NTC 선은 전기적 검토가 필요하다.
6. U2 방열 구멍과 USB 홀 간격의 제조 조건, 실크와 라이브러리 불일치를 해결해야 한다. 오류를 숨기거나 규칙을 낮추지 않았다.
7. 모터 상전류 정격은 미상이다. 5A RMS/상은 PCB의 잠정 검토점이며 허용 정격이 아니다. 전류 측정·보호·온도·파형을 포함한 실제 시험은 실행하지 않았다. 시험 순서와 조건은 배선 원장에 있다.

## 보존한 중간안과 재검사

`candidate09`(433선분/48비아)와 `candidate09b`(411선분/48비아)는 이번 작업 중간안이다. `native_drc_initial.json`은 09, `native_drc.json`과 `svg_final`은 09b의 기록이다. 09b는 같은 층 DRC가 통과했어도 클록 아래 전력 동박 겹침이 있었으므로 현재 후보로 사용하지 않는다. 후속 `candidate10`은 적층 정보 누락을 최종 대조에서 발견한 중간안이다. CRLF 줄바꿈 때문에 적층 삽입이 실행되지 않아, 10A에서 정확한 삽입 및 네이티브 저장 전후의 층·두께·재료·유전율 검사를 추가했다. 이름에 `10a`가 붙은 최종 보고서와 S3 증거가 현재 대상이다.

`implementation`의 원본 실행 기록에는 당시 `_review` 절대경로가 남아 있을 수 있다. 동일 바이트의 보존 사본과 현재 입력의 SHA 매핑을 S3 증거에 기록했다. 원본 실행 기록의 경로나 과거 결과를 현재 실행처럼 고치지 않았다.

저장된 결과와 현재 사본은 저장소 루트에서 다음 명령으로 읽기 전용 검사한다.

```powershell
$env:KICAD10_FOOTPRINT_DIR = 'C:/Program Files/KiCad/10.0/share/kicad/footprints'
node hardware/controller/tools/verify_pre_pcb.js --self-test
node hardware/controller/tools/verify_pre_pcb.js --historical-s2-08
node hardware/controller/tools/validate_schematic_requirements.js
node hardware/controller/tools/validate_schematic_requirements.js hardware/controller/verification/s3/candidate10a
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node docs/check_docs.js
```

위 환경변수는 이 컴퓨터의 실제 KiCad 라이브러리 경로다. 검사 도구의 과거 기본값인 D: 경로는 이 컴퓨터에 없어, 프로세스에 C: 설치 경로를 지정해 검사했다. 다른 컴퓨터에서는 실제 설치 위치에 맞춘다. 원본 및 candidate10a 회로 모두 382개 정적 검사를 통과했고, IOC는 231개 검사·7개 변조 검사를 통과했으나 기존 구현 부족 8개는 남아 있다.

현재 검사의 PASS는 이 부분 배선 사본의 증거 일치만 뜻한다. native 재검사는 [격리 실행 도구](../../tools/run_kicad_board_isolated.ps1)와 새 출력 경로를 사용한다. 열린 CAD를 덮어쓰지 않는다. S2 당시 입력은 [보관본](../../archive/s2_draft08/ARCHIVE.md)으로 검사한다.
