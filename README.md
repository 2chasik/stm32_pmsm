# AI 로봇팔 / STM32G4 PMSM 관절 제어기

> **현재 회로: [E16](hardware/controller/verification/e16/candidate/stm32G474.kicad_sch), 작업 PCB: [critical07 부분 배선](hardware/controller/verification/e16_pcb_2026-09-21/critical07/stm32G474.kicad_pcb).** [문서 운영 규칙](docs/DOCUMENTATION_POLICY.md)을 먼저 확인한다. 원본 S3-DRAFT-11은 보존하며, 현재 판정과 남은 실패는 [상태표](docs/PROJECT_STATUS.md)와 [E16 PCB 증거](hardware/controller/verification/e16_pcb_2026-09-21/README.md)를 따른다.

**사용자용:** [파트와 흐름으로 보는 프로젝트](docs/VISUAL_OVERVIEW.md). **작업자용:** [문서 규칙](docs/DOCUMENTATION_POLICY.md) → [헌장](docs/PROJECT_CHARTER.md) → [인수인계](docs/HANDOFF.md) → 관련 분야 요구·설계 원장. 설명 문서에는 일상적인 진행 로그를 넣지 않는다.

## 완료 / 남은 일 / 다음 시작

제작 전 진행표: **[JLCPCB 체크리스트](hardware/controller/docs/ROUTING_PLAN.md#jlcpcb-preflight)**. 완료 조건·검사 근거·확인일을 기록하며 하나씩 체크한다. [S2·S3 문서/GitHub 반영 기록](docs/WORK_HISTORY.md#github-s3-checkpoint).

- **이번 회로 반영:** 관절 E16/외부 P7을 시제품 PCB 입력으로 채택했다. USB 전원 연결3곳과 공통/분기 보호를 정리했다. 두 ERC0·native대조3301/893개. [판정표](hardware/controller/docs/POWER_DESIGN_24V.md#e16-layout-baseline), [E16 증거](hardware/controller/verification/e16/README.md), [외부 P7](hardware/power_guard/verification/p7/README.md).
- **현재 PCB 반영:** E16 동기화와 전력/드라이버/벅 일부 직접 배선, 게이트 저항6개 말단 연결. 이전 사본에서 LED 자동배선 도구 왕복 시험을 마쳤다. 원본 S3는 보존했다.
- **미완료:** 전역 배치의 gate 거리·중앙 전력 배제 영역, 전체 전원/상전류/귀환·Kelvin·기준면·제어/통신·제조 검사. 현재 PCB는 P/R/A/I 미통과다.
- **다음 시작:** 사용자의 오늘 마감 요청으로 저장·검증·인수인계를 마치고 멈췄다. [정확한 재개 파일과 첫 수정](docs/HANDOFF.md#pcb-resume-2026-09-22)을 따른다. 기존 도구 설치/A0 시험을 반복하지 말고 전역 배치·고전류 통로 검사를 먼저 닫은 뒤 핵심 직접 배선과 허용16넷 자동배선을 진행한다.

사람 팔 정도 크기에서 ChatGPT가 영상과 언어 지시를 이해하고 관절 목표각을 조정하며 결과를 다시 관찰하는 매니퓰레이터를 만든다. 구체적인 하중·도달거리·속도·정밀도는 아직 미정이다.
기반은 **STM32G4 + DRV8323R + 5010 360KV + AS5047P + 기존 1:20 사이클로이드 감속기**다. AI는 기존 PC에서 목표를 제안하고, 로컬 제어기와 관절 MCU가 제한된 동작을 실행하도록 설계한다.

## 여기서 시작

PCB 작업 지침은 [파트별 배치·직접 배선·합격 기준](hardware/controller/docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions)과 [자동배선 허용 넷·실행 순서](hardware/controller/docs/ROUTING_PLAN.md#hybrid-routing)에 구체화했다. 문서 계약과 실제 실행 결과는 구분한다. 현재 부분 배선·도구 시험과 남은 실패는 위 E16 PCB 증거가 소유한다.

| 목적 | 읽을 문서 |
|---|---|
| 새 컴퓨터에서 설치하고 이어서 작업한다 | **[프로그램·버전·설치 확인](#development-environment)** |
| 도식으로 전체를 보고 싶다 | **[한눈에 보는 프로젝트](docs/VISUAL_OVERVIEW.md)** |
| 목표와 예산 원칙을 알고 싶다 | [프로젝트 헌장](docs/PROJECT_CHARTER.md), [예산](docs/BUDGET.md) |
| 지금까지 / 앞으로의 작업을 알고 싶다 | [현재 상태](docs/PROJECT_STATUS.md), [로드맵](docs/ROADMAP.md) |
| 회로·IOC를 자세히 보고 싶다 | [하드웨어 요구](hardware/controller/docs/REQUIREMENTS.md), [IOC 감사](firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md) |
| 다음 세션에서 이어서 작업한다 | [인수인계](docs/HANDOFF.md), [문서 색인](docs/README.md) |

<a id="development-environment"></a>
## 다른 컴퓨터에서 작업하기 — 설치 프로그램과 환경

이 절이 **프로그램·필수 패키지·버전·설정의 기준 목록**이다. 새 도구나 플러그인을 사용하기 시작하면 이 목록도 갱신한다. 아래는 2026-09-19에 저장소 코드·기존 검사 기록·현재 설치 정보를 대조한 Windows x64 기준이며, 새 PC 전체 설치/실행을 이미 검증했다는 뜻은 아니다. 새 PC는 Windows 11을 기준으로 준비한다. Linux/macOS는 일부 프로그램을 사용할 수 있어도 현재 Windows 전용 실행 도구와 경로까지 동일하게 동작한다고 보장하지 않는다.

### 1. 기본 설치 — 문서·회로·PCB 작업

| 프로그램 / 공식 설치 경로 | 필요한 이유 | 기준 버전·함께 준비할 것 | 설치 확인 |
|---|---|---|---|
| [Git for Windows](https://git-scm.com/install/windows) | 저장소 받기·변경 비교·컴퓨터 간 동기화 | 유지보수되는 안정판 Git 2.x, 터미널 PATH. private 저장소 접근 계정/인증도 준비 | `git --version`, 저장소에서 `git status` |
| [PowerShell 7](https://learn.microsoft.com/en-us/powershell/scripting/install/install-powershell-on-windows) | 격리된 KiCad 검사 도구 실행 | **7.2 이상**, 실행 명령은 `pwsh`. Windows 기본 PowerShell 5.1로는 해당 도구를 실행할 수 없음 | `pwsh --version` |
| [Node.js + npm](https://nodejs.org/en/download/archive/v22.17.1) | 문서·회로·IOC·증거의 JavaScript 검사 | 검사 기준 **Node 22.17.1 / npm 10.9.2**. 다른 22.x 패치 사용 시 아래 검사를 다시 확인. npm은 Node와 함께 설치 | `node --version`, `npm.cmd --version` |
| [KiCad Windows](https://www.kicad.org/download/windows/) | 회로/PCB 편집·ERC/DRC·출력·3D 확인 | native 기준 **10.0.5**. 기본 심벌·풋프린트·3D 라이브러리와 CLI/Python 구성 포함. [이전 버전](https://downloads.kicad.org/kicad/windows/explore/stable)에서 기준판 확인. 다른 판으로 변경 시 사본에서 호환성 검증 | GUI About 버전, 아래 격리 CLI 확인 |
| **KiCad에 포함된 Python + pcbnew** | 실제 PCB 패드·배선·규칙을 읽고 검사하는 Python 도구 | 위 KiCad와 같은 설치의 `bin/python.exe`, 이 PC 기준 **Python 3.11.5**. 일반 Python 3.13을 대신 쓰거나 `pip install pcbnew`로 대체하지 않음 | 해당 `python.exe --version`; PCB 도구는 이 실행파일로 호출 |
| [VS Code](https://code.visualstudio.com/download) 또는 동등한 편집기 | UTF-8 Markdown·스크립트·설정 편집과 변경 비교 | Markdown 표·링크 확인. 도식은 Mermaid를 표시하는 미리보기/뷰어 사용 | README와 [파트 설명](docs/VISUAL_OVERVIEW.md)의 한글·표·도식 확인 |
| 웹 브라우저·PDF/SVG 뷰어 | 제조사 자료·부품 규격·내보낸 회로도 열기 | 기존 Edge/Chrome 등 활용 가능. 별도 유료 PDF 편집기는 필수 아님 | 저장소의 PDF/SVG 및 공식 자료 링크 열기 |

**라이브러리와 경로도 설치의 일부다.** 2026-09-19 준비한 현재 PC의 KiCad는 `A:/_manipulator/tools/KiCad/10.0`, 이전 PC는 `D:/Program Files/KiCad/10.0`, 일반 설치 예시는 `C:/Program Files/KiCad/10.0`이다. 본인 경로를 사용한다. `KICAD10_SYMBOL_DIR`, `KICAD10_FOOTPRINT_DIR`, `KICAD10_3DMODEL_DIR`을 실제 기본 라이브러리와 대조하고, Node 회로 검사의 `KICAD10_FOOTPRINT_DIR`도 해당 폴더로 지정한다. 프로젝트의 `fp-lib-table`, `sym-lib-table`, `MotorDriver_Custom.kicad_sym`, `MotorDriver_Footprints.pretty`는 함께 받아야 한다. `${KIPRJMOD}` 경로는 프로젝트 기준으로 유지한다. PCB 파일 하나만 옮기면 동일 환경이 아니다.

**현재 PC 확인 범위:** Windows 10 빌드 19045에서 KiCad 10.0.5/기본 라이브러리, Python 3.11.5/pcbnew, Node 22.17.1/npm 10.9.2, PowerShell 7.6.5, Git 2.39.3을 확인했다. 설치·보조 도구는 `A:/_manipulator/tools`, 프로세스별 환경 설정은 저장소 밖의 `A:/_manipulator/pcb-environment.ps1`에 있다. 격리 SVG 출력과 문서·회로·IOC 정적 검사를 통과했다. 사용자가 선택한 범위는 PCB·자동배선·미리보기이며 아래 펌웨어 도구 설치는 이번에 수행하지 않았다. 이전 PC의 펌웨어 설치 이력을 현재 PC 설치 확인으로 해석하지 않는다.

### 2. 펌웨어 작업 전에 추가 설치

| 프로그램 / 공식 자료 | 역할 | 이 프로젝트의 준비 기준·확인 |
|---|---|---|
| [STM32CubeMX](https://www.st.com/en/development-tools/stm32cubemx.html) | IOC 핀/클록/주변장치 설정 및 코드 생성 | IOC 기록은 **6.18.1 / DB 6.0.181**. 해당 조합 확보 또는 명시적 버전 변경 검토 필요. IDE 설치만으로 CubeMX 준비 완료로 보지 않음 |
| **STM32Cube MCU Package for STM32G4** ([ST 공식 저장소](https://github.com/STMicroelectronics/STM32CubeG4)) | G474의 HAL/LL·CMSIS·시작 코드 등 | IOC 요구는 **FW_G4 V1.6.3**. CubeMX 패키지 관리에서 설치·선택 확인. 현재 PC 기본 Repository의 V1.6.2는 이 요구와 다르며 자동 다운그레이드하지 않음 |
| [STM32CubeIDE](https://www.st.com/en/development-tools/stm32cubeide.html)와 제공되는 ARM 컴파일러·디버거 | C 코드 편집·빌드·SWD 디버깅 | 기존 설치 **Eclipse판 2.2.0**을 우선 검토(2.1.1도 설치 이력). IOC는 아직 `EWARM V8.50` 대상이므로 사본에서 CubeIDE/GCC 대상으로 생성·빌드 검증 후 전환. 단순 VS Code 설치나 IDE 설치 자체가 빌드 검증은 아님 |
| [STM32CubeProgrammer](https://www.st.com/en/development-tools/stm32cubeprog.html) | SWD/USB DFU 기록·읽기·검증·복구 | 현재 설치 **2.22.0**, GUI/CLI와 해당 USB 드라이버 준비. 실제 보드 연결·DFU 시험은 아직 별도 |
| [ST-LINK Windows 드라이버 STSW-LINK009](https://www.st.com/en/development-tools/stsw-link009.html) 및 CubeProgrammer의 USB DFU 드라이버 | ST-LINK와 ROM USB bootloader를 Windows에서 인식 | 사용할 ST-LINK/DFU 장치별 드라이버를 확인. SWD 프로브와 데이터 USB 케이블은 별도 하드웨어이며 프로그램 설치만으로 대체되지 않음 |

펌웨어 준비 완료는 **IOC 사본 열기 → 선택한 버전·G4 패키지 확인 → 코드 생성 → 빌드 → 변경 비교**로 판정한다. 현재 IOC 정적 검사는 통과하지만 이 과정과 FOC 구현은 미완료다. 유료 IAR/EWARM 구입은 기본 요구가 아니다. 버전/툴체인 불일치의 근거는 [IOC 감사 FW-07](firmware/stm32g474_foc/docs/IOC_AUDIT_2026-09-10.md)에서 관리한다.

### 3. 해당 작업을 할 때만 필요한 도구

| 작업 | 프로그램·패키지 | 준비 조건 |
|---|---|---|
| 선택적 자동배선 | [Freerouting](https://github.com/freerouting/freerouting/releases/tag/v2.3.0) + 필요한 Java 런타임 | **2.3.0** GUI 모드의 E16 A0 도구 왕복/보호 보존 검증을 수행했다. 실제 전체 PCB 채택은 미완료다. 공식 [해당 버전 빌드 설정](https://raw.githubusercontent.com/freerouting/freerouting/v2.3.0/build.gradle)은 **Java 25** 대상이다. JAR 방식은 대응 Java 25 런타임 필요; 런타임 포함 배포판은 포함 여부 확인. 현재 PATH의 Java 21을 충분하다고 간주하지 않음. 설치 후 작은 DSN→SES 왕복으로 규칙/보호 배선 보존 검사 |
| SVG를 PNG 미리보기로 변환 | Node 패키지 [sharp](https://sharp.pixelplumbing.com/install/) | 현재 PC **0.35.4**, `A:/_manipulator/tools/image-tools`의 package.json/lockfile로 고정하고 변환 확인. `render_svg.js`의 외부 의존성이며 저장소 공통 lockfile은 아직 없음. 아래 분리 설치 방법 사용 |
| PCB·회로도 작업 과정 보기 | [로컬 live_view 도구](hardware/controller/tools/README.md#작업-화면-자동-갱신) + [kicad-python](https://pypi.org/project/kicad-python/) | **0.8.0**, 현재 PC venv는 `A:/_manipulator/tools/kicad-ipc`. PCB IPC 연결·미저장 변경→SVG 자동 갱신과 회로도 저장 변경 감지를 작업 사본에서 검증한다. 브라우저 미리보기는 수초 단위이며 CLI 출력은 기존 격리 runner 사용 |
| 감속기 원본 편집·조립 간섭 확인 | [Autodesk Fusion](https://www.autodesk.com/products/fusion-360/overview) | `final_cycloid.f3d` 원본용. 계정·사용 라이선스와 원본 열기 확인, 기준 앱 버전은 미기록. [감속기 private 저장소·기준 commit](docs/MECHANICAL_BASELINE.md)을 별도로 받음. STL 보기만으로 원본 편집을 대신하지 않음 |
| 빠른 파일/본문 검색 | [ripgrep](https://github.com/BurntSushi/ripgrep#installation) | `rg --version`. 작업 도구로 권장하며 PCB/펌웨어 실행 의존성은 아님 |
| AI와 함께 설계·문서 작업 | 평소 사용하는 AI 작업 앱·계정 | 저장소 폴더 접근과 해당 계정 로그인을 별도 준비. 앱 대화/로컬 설정은 Git으로 자동 이동하지 않으므로 AGENTS/인수인계를 기준으로 재개. 현재 설계 검사에 AI API 키는 필요 없음 |
| 실물 CAN·카메라·계측 시험 | 선택한 PC–CAN 장치/카메라/계측기의 제조사 드라이버·SDK·프로그램 | 장비가 아직 미선정이므로 제품명/버전을 확정할 수 없음. 선정 시 이 표에 추가. ROS·CUDA·PyTorch·VLA SDK·Motor Control Workbench·Docker 등을 현 단계 필수 설치로 임의 추가하지 않음 |

현재 PC에는 Freerouting 2.3.0과 Temurin JRE 25.0.4.1+1을 `A:/_manipulator/tools/freerouting`, `java25`에 준비했고 도움말 실행을 확인했다. E16 이전 배치 사본에서 GUI A0 DSN/SES 왕복·허용 외 배선0·보호 구리/비동박 보존을 확인했다. headless 클래스 제외는 실패했고 raw SES는 홀 좌표를 반올림하므로 검증된 copper-only 전달을 사용한다. [실행 증거](hardware/controller/verification/e16_pcb_2026-09-21/README.md).

E16 live8766은 저장 사본을 읽는 file 모드이며 GUI 미저장 변경은 표시하지 않는다. 기존 S3 IPC 보기와 별도다.

현재 PCB 검사 도구는 KiCad Python과 표준 모듈/pcbnew를 사용하며, 공통 `requirements.txt`는 없다. 실시간 연결에만 별도 venv와 [전용 의존성 파일](hardware/controller/tools/live_view/requirements.txt)을 사용한다. 기본 Node 정적 검사에는 추가 npm 패키지가 필요 없다. sharp는 이미지 변환에만 필요하며 브라우저 SVG 표시에 필수는 아니다.

### 4. 새 PC에서 프로젝트를 여는 순서

1. **이동할 변경의 버전을 맞춘다.** 작업하던 PC의 미커밋/미푸시 변경은 다른 PC의 pull에 포함되지 않는다. 반영할 변경을 보존·원격 반영한 뒤 두 PC의 `git rev-parse HEAD`와 `git status --short`를 비교한다.
2. [PCB 저장소](https://github.com/2chasik/stm32_pmsm)를 프로젝트 폴더에 clone한다. 기구 작업이면 감속기 저장소도 별도로 clone하고 접근 권한·기준 버전을 확인한다. 기존 작업 폴더를 덮어쓰지 않는다.
3. AGENTS → 문서 운영 규칙 → 헌장 → STATUS/HANDOFF를 읽는다. 현재 PCB는 `hardware/controller/verification/e16_pcb_2026-09-21/critical07`의 프로젝트·회로·PCB·규칙·라이브러리 묶음으로 연다. `s3/candidate11`은 보존 이력이다. 일반 실행 경로와 과거 증거 재현 경로는 아래 구분을 따른다.
4. 새 **PowerShell 7 터미널**에서 경로·버전을 확인하고 아래 읽기 전용 검사를 실행한다. KiCad 파일은 먼저 사본으로 열고, 프로그램 버전 차이에 의한 저장 변경을 기존 설계 변경으로 혼동하지 않는다.

```powershell
# 이 터미널은 pwsh로 연다. 두 경로는 본인 설치 위치로 바꾼다.
$taskRepo = 'D:/__PROJECT/manipulator/stm32_pmsm'
$taskKiCad = 'C:/Program Files/KiCad/10.0'
Set-Location -LiteralPath $taskRepo
git --version
node --version
npm.cmd --version
$PSVersionTable.PSVersion
& "$taskKiCad/bin/python.exe" --version
$env:KICAD10_FOOTPRINT_DIR = "$taskKiCad/share/kicad/footprints"
node docs/check_docs.js
node hardware/controller/tools/validate_schematic_requirements.js
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
```

각 검사 종료코드가 0인지 확인한다. IOC의 `PASS_BASELINE_ONLY`는 현재 설정 기준만 뜻하고 `--strict`는 미완료 펌웨어 때문에 아직 실패한다. 원인 미확인 실패를 설치 완료로 표시하지 않는다.

**KiCad CLI 확인**은 [격리 실행 절차](hardware/power_guard/tools/KICAD_CLI_RECOVERY.md)를 읽은 뒤 실행한다. 아래는 파일 편집이나 모터 동작 없이 버전을 확인하며, 보고서의 종료코드뿐 아니라 stderr/실패 사유도 확인한다. 일반 프로필과 분리된 쓰기 가능한 임시 폴더를 사용한다.

```powershell
$taskRuntime = Join-Path $env:TEMP ('stm32-pmsm-kicad-' + [guid]::NewGuid().ToString('N'))
pwsh -NoProfile -File hardware/power_guard/tools/run_kicad_isolated.ps1 -Action Version -Executable "$taskKiCad/bin/kicad-cli.exe" -RuntimeRoot $taskRuntime
```

**전체 S3 증거 검사의 경로 제한:** 보존 native 보고서에는 `C:/manipulator`가 기록되어 있고 현재 검증기가 실제 checkout 경로와 비교한다. 같은 경로에서의 재현을 택하거나, 다른 경로라면 명시적 매핑 구현·검증이 필요하다. CAD를 열 수 있다는 것과 모든 증거 검사가 경로와 무관하게 통과한다는 것은 다르다. 원본 보고서의 경로/해시를 치환해 통과시키지 않는다. [현재 재현 범위](hardware/controller/verification/s3/README.md#검사-환경과-보관-파일)를 확인한 뒤 `node hardware/controller/tools/verify_pre_pcb.js --self-test`를 실행한다.

**sharp가 필요한 경우:** 저장소 밖의 전용 도구 폴더에 선택한 정확한 버전을 설치하고 그 폴더의 `package.json`/lockfile과 버전을 보관한다. 아래 버전 값은 예시 숫자로 채우지 않았으며 설치할 실제 버전으로 바꿔야 한다. 전역 설치만 하고 자동 인식된다고 가정하지 않는다.

```powershell
$taskImageTools = Join-Path $env:LOCALAPPDATA 'stm32-pmsm-image-tools'
$taskSharpVersion = '<확인한 sharp 버전>'
npm.cmd install --prefix "$taskImageTools" --save-exact "sharp@$taskSharpVersion"
$env:NODE_PATH = Join-Path $taskImageTools 'node_modules'
node -e "console.log(require('sharp').versions)"
```

기존 `implementation/render_native.js`는 과거 사용자 번들의 절대경로를 포함한 재현 자료다. 새 PC에서는 [일반 변환 도구](hardware/controller/tools/render_svg.js)를 위 의존성 경로와 함께 사용한다. PowerShell/Node/sharp 등의 AI 앱 번들 경로도 다른 PC의 공통 설치 경로로 복사하지 않는다. 추가 기술 경계는 [도구 안내](hardware/controller/tools/README.md)에 연결한다.

**환경 준비 기록:** OS/프로그램·패키지의 실제 버전, 설치 경로, 저장소 commit/dirty 상태, 실행한 검사와 남은 불일치를 WORK_HISTORY에 짧게 남긴다. 현재 남은 환경 항목은 CubeMX/G4/IDE 생성·빌드 조합, 새 PCB 일반 신호 묶음의 실제 채택, sharp 공통 버전 고정과 새 PC 전체 재현이다. 설치 목록 작성과 이 항목들의 검증 완료를 구분한다.

## 보존한 원본 P7의 경계

2026-09-10 P7: **PCB A8.1-E9-J2-SOLDER**에서 사용자 승인에 따라 J2를 U/V/W 직접 납땜 패드로 바꿨다. E9 전기 연결은 유지하며 **118 footprint=전기 기능114개+홀4개**, 신규19개는 보드 밖 임시 배치, 배선은0개다. 114개는 구매 부품 수가 아니다. 최종 배치·제작·구동 승인 상태가 아니며 실제 FOC 펌웨어와 AI 실행 인터페이스도 없다. 수치·검증 결과의 현재 기준은 [PROJECT_STATUS](docs/PROJECT_STATUS.md)에서 관리한다.

최신 변경의 근거·치수·남은 조립 조건은 [모터 직납 패드](hardware/controller/docs/MOTOR_SOLDER_PADS.md), 배치 우선순위는 [PCB 제약 원장](hardware/controller/docs/PCB_CONSTRAINTS.md)을 본다. 이 P7 당시의 U1/U2·신규 부품·규칙 미적용 상태를 현재 S3에 그대로 적용하지 않는다. S3의 배치와 110넷/17클래스 적용 및 남은 검토는 [현 요구 대조](hardware/controller/docs/REQUIREMENTS.md#design-crosscheck)를 따른다. 별도 공통 전원부 CAD는 P5 초안 그대로이며 [입력 보호](hardware/power_guard/INPUT_PROTECTION_REVIEW.md)와 [기동 보완안](hardware/power_guard/BRAKE_STARTUP_CLOSURE.md)은 아직 조건부 검토다.

PCBA 6개 합계 20만 원 미만이 목표이며, 필요 시 근거 있는 초과 비용을 검토한다. 실제 견적 전 가격/첫 제작 성공을 보장하지 않는다.

## 원본 위치

- 회로·PCB: [hardware/controller](hardware/controller/README.md)
- 별도 공통 전원 보호부 P5 초안·학습: [hardware/power_guard](hardware/power_guard/README.md)
- IOC·펌웨어: [firmware/stm32g474_foc](firmware/stm32g474_foc/README.md)
- 감속기: [cycloid_Reducer 저장소](https://github.com/2chasik/cycloid_Reducer), [기준 버전·기구 조건](docs/MECHANICAL_BASELINE.md)
- 자료: [학습 가이드](docs/STUDY_GUIDE.md), [작업 이력](docs/WORK_HISTORY.md)
- 판단/기록 규칙: [결정 기록](docs/DECISIONS.md), [문서 운영](docs/DOCUMENTATION_POLICY.md)

파일·부품·예산을 바꿀 때는 요구, 이유, 비용 영향, 검사 결과와 남은 위험을 함께 기록한다. 기존 모델과 전력 부품을 근거 없이 바꾸지 않는다.
