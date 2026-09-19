# KiCad CLI 격리 실행·진단 기록

2026-09-10 · 대상 KiCad **10.0.5** (`--version`:10.0.5) · Windows.
상위: [공통 전원부](../README.md), [현재 P5 설계](../INPUT_STAGE_DESIGN.md).

## 확인한 결과와 확인하지 못한 것

| 실행 | 실제 결과 |
|---|---|
| sandbox 안, 별도 설정, `--version` | exit0이나 HKCU/Software/kicad-cli 접근 오류. exit0만으로 성공 처리하면 안 됨 |
| 같은 격리 실행을 허용된 sandbox 밖에서 실행 | 버전/넷리스트 정상, stderr 없음. 관리자 승격을 뜻하지 않음 |
| P2 단일/전체 ERC | 정상 종료. 위반 존재로 exit5; 프로세스 충돌과 다름 |
| P2 프로젝트 파일 추가 후 | 심벌 라이브러리 경고 사라짐. 전원 공급 선언 오류3건만 남음 |
| P5 전원 flags4개 포함 전체 ERC | 위반0,exit0,stderr 없음. 기본 비활성 규칙4개는 아래에 공개 |
| P5 새 시트 링크 작성 실수 | 잘못된 중첩 위치를 native가 로드 실패exit3으로 검출. 사본에서 수정 후 정상 |
| 첫 전체 SVG, 출력 폴더 미생성 | 30초 timeout으로 해당 자식만 종료. 메모리 충돌로 단정하지 않음 |
| 폴더 사전 생성 후 단일/전체 SVG | 정상 종료,4시트 출력. 출력 폴더 준비는 재현 절차에 포함 |
| 로컬 실행 서비스 응답 지연 중 재사용 도구 ERC | worker timeout, 원본 hash 유지. 단순 echo까지 지연됐으며 서비스 복구 후 단 한 번 재검사하여 정상 ERC 완료 |

사용자 설정 초기화·프로그램 재설치·버전 변경·시스템 보안 해제는 하지 않았다. 과거 null-address memory-write 대화상자의 원인은 로그에서 확정하지 못했다. **검증한 명령의 안정적인 실행 경로 확보**와 **모든 KiCad 기능의 완전한 복구**를 구분한다. GUI 편집/3D/PCB DRC의 정상 동작까지 이번 결과로 보증하지 않는다.

Windows SetErrorMode는 이 helper/child의 오류창 대기를 방지한다. 실패를 숨기지 않도록 실제 종료코드·stderr·timeout을 기록하고 실패 시 nonzero로 끝낸다. 이미 켜져 있는 다른 KiCad 프로세스를 종료하지 않는다.

## 재현 방법

[run_kicad_isolated.ps1](run_kicad_isolated.ps1)은 KiCad10의 읽기 전용 Version/Netlist/ERC/SVG만 제공한다. **원본 전체 프로젝트를 작업 가능한 사본으로 복사**해 사용한다. 프로젝트 파일과 심벌 라이브러리도 함께 복사한다. 새 출력 경로를 사용하고, 원본 CAD를 연 GUI와 동시에 저장하지 않는다.

```powershell
$runner = 'D:/__PROJECT/manipulator/stm32_pmsm/hardware/power_guard/tools/run_kicad_isolated.ps1'
& $runner -Action Version -RuntimeRoot 'C:/Temp/p5-check'
& $runner -Action ERC -RuntimeRoot 'C:/Temp/p5-check' -Schematic 'C:/Temp/guard-copy/power_guard.kicad_sch' -Output 'C:/Temp/p5-check/erc.json'
& $runner -Action Netlist -RuntimeRoot 'C:/Temp/p5-check' -Schematic 'C:/Temp/guard-copy/power_guard.kicad_sch' -Output 'C:/Temp/p5-check/native.xml'
& $runner -Action SVG -RuntimeRoot 'C:/Temp/p5-check' -Schematic 'C:/Temp/guard-copy/power_guard.kicad_sch' -Output 'C:/Temp/p5-check/svg'
```

예시 경로는 사용자가 쓰기 가능한 위치로 바꾼다. `-Executable`로 설치 경로를 지정할 수 있다. sandbox에서 HKCU 접근이 거부되면 해당 진단 명령만 범위를 설명하고 권한을 요청한다. 레지스트리 ACL을 바꾸거나 보안 프로그램을 끄지 않는다. 오류가 반복되면 중단하고 명령/버전/시트/종료코드를 기록한다.

## ERC 0의 범위

최종 native JSON과 넷리스트는 [P5 증거](../P5_AUDIT_EVIDENCE.json)에 해시로 연결한다. `--severity-all`은 error/warning/exclusion 심각도를 포함하지만 기본 비활성 검사까지 활성화하지는 않는다. 현재 비활성은 `single_global_label`, `four_way_junction`, `simulation_model_issue`, `footprint_filter` 네 가지다. 경고를 없애려고 새로 무시/제외 규칙을 추가하지 않았다.

ERC0은 정격·열·SOA·기동·브레이크 에너지·미정 MPN/풋프린트·물리 안전을 증명하지 않는다. power flag는 알려진 전원 유입/귀환을 검사기에 선언하는 **비실장 심벌**이지 회로에 우회 전원을 추가하는 부품이 아니다.

근거: [KiCad 공식 CLI](https://docs.kicad.org/10.0/en/cli/cli.html), [설정·환경 경로](https://docs.kicad.org/10.0/en/kicad/kicad.html#advanced-environment-variables).
