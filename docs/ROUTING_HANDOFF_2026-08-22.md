# 2026-08-22 라우팅 작업 인수인계

## 오늘 확정한 결론

- 저장소의 `hardware/controller/stm32G474.kicad_pcb`는 PCB-A6.1 미배선 기준판을 그대로 유지한다.
- 전체 30도 회전 배치는 실제 라우팅을 막지 않으며, 검증된 전력/HSE/ADC/벅 상대 배치를 보존하는 편이 안전하다.
- 실제 저장소 보드 재검증 결과: 회로도 풋프린트 95개, 보드 전용 홀 4개, 넷 100개, 트랙 0개, zone 0개, 물리/전기 거리 오류 0개.
- 직교 재배치 시험본과 미완성 자동배선 결과는 저장소에 반영하지 않았다.

## 로컬 작업본

동일 PC에서 이어서 작업할 때만 사용하는 경로다. Git에 추가하지 않는다.

```text
C:\Users\guswn\OneDrive\문서\ChatGPT\New project\tmp\pcb_a7_routing_20260822
```

주요 파일:

| 파일 | 용도 |
|---|---|
| `controller/stm32G474-a7-prepared.kicad_pcb` | PCB-A6.1에서 복사한 미배선 라우팅 기준본 |
| `controller/stm32G474-a7-routing.kicad_pcb` | 검증된 핵심 34트랙 부분 작업본; zone 없음, 전체 배선 아님 |
| `route_critical.py` | 위 34트랙을 기준본에서 재생성하는 스크립트 |
| `custom_drc.py` | 부분 작업의 간격·최소 폭 검사 |
| `connectivity_audit.py` | 남은 미연결 수와 연결 상태 검사 |

Freerouting JAR SHA-256:

```text
3CF18D608437740BC497DB6B8EF5888E2E60A08DE0DEF20691D1BAD0C0E0EE24
```

Java 25는 설치하지 않고 다음 임시 폴더에만 풀었다.

```text
C:\Users\guswn\AppData\Local\Temp\codex-pcb-routing-jre25-20260822
```

## 부분배선·자동배선 시험 상태

1. 1차 시험은 고전류 폭 1.5 mm가 포함돼 routing stage 탐색이 지나치게 길어 중단했다.
2. `prepare_routing.py`에서 고전류를 0.60 mm topology seed로 변경했다.
3. 2차 시험은 fanout pass #1에서 238개 SMD 패드 fanout, 87개 미완료 상태에서 사용자의 작업 종료 요청으로 중단했다.
4. 완성된 `stm32G474-routing.ses`는 없다.
5. 저장소 PCB에는 트랙, via, zone 또는 netclass 변경을 반영하지 않았다.
6. 이후 수동 스크립트로 게이트 저항 이후 MOSFET gate, U/V/W 각 QH-source-to-QL-drain, 각 low-side source-to-shunt에 총 34트랙을 작성했다.
7. 34트랙 작업본은 사용자 정의 clearance/min-width 검사에서 위반 0건이지만 미연결 219개가 남아 있어 제작본이 아니다.
8. 0.60 mm 병렬 트랙은 topology/finger 연결이며 20 A 최종 동박을 의미하지 않는다. 최종 phase/VMOT는 넓은 copper pour와 via/열 검토가 필요하다.

## 다음 재개 순서

1. `hardware/controller/docs/ROUTING_PLAN.md`와 이 문서를 먼저 읽는다.
2. 저장소 보드에 트랙/zone이 0개이며 `validate_pcb_a5.py` 오류가 0개인지 재확인한다.
3. `stm32G474-a7-routing.kicad_pcb`의 34트랙을 육안 검토한 뒤 계속 사용할지 결정한다. 저장소 PCB에 옮길 때는 전체 파일을 무조건 덮어쓰지 말고 PCB-A6.1 배치와 비교한다.
4. DRV8323 로컬 커패시터와 gate/source return, 션트 Kelvin, buck, HSE, 전류센스, CAN 순으로 수동 고정한다.
5. 고정 경로를 잠근 뒤 Freerouting은 나머지 일반 신호 보조에만 사용한다.
6. `.ses` import 뒤 미연결과 충돌을 검사하고, 자동 생성된 전력·Kelvin·HSE 경로는 그대로 신뢰하지 않는다.
7. In1 GND plane, In2 power distribution, 전력 copper pour와 via array를 추가한다.
8. 배치 검증, DRC 대체 검사, 육안 렌더, 열/전류밀도와 Fusion 조립 검증을 모두 통과한 뒤에만 저장소 PCB를 교체한다.

## 도구 주의사항

- 이 PC에서 `kicad-cli.exe`를 실행하지 않는다. 이전에 Windows memory-write 예외 팝업이 반복됐다.
- KiCad 10 내장 Python `D:\Program Files\KiCad\10.0\bin\python.exe`와 `pcbnew` API를 사용한다.
- KiCad GUI가 PCB를 열고 있거나 `~*.lck` 파일이 있을 때 스크립트로 같은 파일을 저장하지 않는다.
- Freerouting/JRE/DSN/SES/임시 렌더는 Git에 추가하지 않는다.
- 자동배선 완료와 제작 가능 상태는 같은 의미가 아니다.
