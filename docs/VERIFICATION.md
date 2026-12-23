# 검증 결과와 남은 과제

[설계 자료](README.md) · [회로 구성](VISUAL_OVERVIEW.md) · [관절 보드](../hardware/controller/README.md) · [외부 보호 회로](../hardware/power_guard/README.md)

**아직 제작 전입니다.** 아래 숫자는 해당 버전에서 저장한 검사 보고서에 근거합니다. 회로도 검사, PCB 검사와 실물 시험의 범위를 구분합니다.

| 대상 | 확인한 범위 | 남은 검증 |
| --- | --- | --- |
| 관절 E16 | [ERC 0건](../hardware/controller/reports/erc.json) · [회로 대조 3,301개](../hardware/controller/reports/validation.json) · [USB 조건 계산](../hardware/controller/reports/usb-calculations.json) | 실물 전원 전환, USB 기록·복구, 센싱과 차단 동작 |
| 외부 P7 | [ERC 0건](../hardware/power_guard/reports/erc.json) · [회로 대조 893개](../hardware/power_guard/reports/validation.json) · [기동 및 제동 계산](../hardware/power_guard/reports/calculations.json) | 열·단락·회생 과도응답, PCB와 실장 검증 |
| 관절 PCB critical07 | [DRC 위반 498건, 미연결 395건, 회로 대조 차이 0건](../hardware/controller/reports/critical07-drc.json) | 전력·접지·신호 배선, 배치 수정과 제조 검토 |
| E9 IOC | [초기 설정 정적 검사 231개](../firmware/stm32g474_foc/docs/IOC_AUDIT_EVIDENCE.json) · 미완료 8항목 | E16과의 일치, 코드 생성·빌드, FOC·CAN·실기 검증 |

## 부분 배선에서 확인한 문제

[critical07 배치 검사 발췌](../hardware/controller/reports/critical07-layout.json)에는 172개 풋프린트, 107개 선분, 14개 비아, 구리 영역 0개가 기록돼 있습니다. 다음 두 항목은 설계자가 설정한 배치 기준으로 확인한 결과입니다.

- 고전류 GND 4개 선분이 중앙 엔코더의 전력 경로 배제 영역에 걸립니다. 전력단과 귀환 통로를 같이 조정해야 합니다.
- U2에서 Q2·Q3·Q4 게이트까지의 거리는 직선 하한만 각각 22.871, 22.026, 20.762 mm입니다. 내부 목표 20 mm를 이미 초과합니다. 실제 배선 길이는 아직 확정되지 않았습니다.

DRC 위반에는 실크와 동박 중첩 199건, 실크끼리 겹침 174건, 라이브러리 불일치 67건, 드릴 규격 25건, 글자 높이 23건, 홀 간격 4건, 실크 외곽 4건, 연결이 끊긴 비아 2건이 포함됩니다. 미연결 395건은 별도로 집계합니다.

## 같은 자료 확인하기

1. [프로젝트 선택표](README.md)에서 회로도는 E16 또는 외부 P7, PCB는 critical07을 엽니다. 저장된 KiCad 보고서의 버전은 10.0.5입니다.
2. 회로도 편집기의 전기 규칙 검사와 PCB 편집기의 설계 규칙 검사를 구분합니다. PCB에서는 같은 디렉터리의 회로도와 대조합니다. 버전과 라이브러리가 바뀌면 결과가 달라질 수 있습니다.
3. 저장된 결과와 비교할 때는 오류 수 외에 대상 부품·위치와 제외한 규칙도 봅니다. 보고서는 새 이름으로 저장합니다.

[검사 도구 안내](../hardware/controller/tools/README.md)에서 E16 USB 조건과 PCB 검사 결과를 별도로 비교할 수 있습니다. 제작용 파일, 완성 펌웨어와 실물 시험 성적서는 아직 제공하지 않습니다.

연결표 XML의 설계 원본 경로는 파일명만 표시했습니다. 부품과 연결 목록은 유지했습니다. PCB 배치 검사 자료는 경로와 작업용 기록을 제외한 발췌본입니다.
