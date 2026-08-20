# 작업실과 집에서 이어서 작업하기

## 집에서 처음 한 번

```powershell
git clone https://github.com/2chasik/stm32_pmsm.git
Set-Location stm32_pmsm
git status
```

KiCad 10.0.x와 STM32CubeMX 6.18.1을 설치한다. 다른 주요 버전은 KiCad 파일 자동 변환 차이를 만들 수 있다.

## 매번 작업을 시작할 때

```powershell
git status --short --branch
git pull --rebase
```

`git pull --rebase`는 working tree가 clean일 때 실행한다. 수정 파일이 있다면 먼저 내용을 확인하고 commit하거나 별도 안전한 위치에 보존한다.

두 PC에서 같은 KiCad 시트를 동시에 수정하지 않는다. 특히 `.kicad_sch`와 `.kicad_pcb` 충돌은 텍스트 병합보다 한쪽 기준본에서 변경을 다시 적용하는 편이 안전하다.

## 기능 브랜치 만들기

`main`에서 직접 큰 수정을 시작하지 않는다.

```powershell
git switch main
git pull --rebase
git switch -c codex/작업-이름
```

예:

```text
codex/pcb-outline
codex/power-stage-placement
codex/bringup-firmware
```

## 작업을 끝낼 때

먼저 변경 범위를 확인한다.

```powershell
git status --short
git diff --stat
git diff
```

관련 파일만 명시적으로 추가한다. `git add -A`, `git add .`, `git add --all`은 사용하지 않는다.

```powershell
git add -- hardware/controller/stm32G474.kicad_sch
git add -- hardware/controller/power_stage.kicad_sch
git add -- docs/PROJECT_STATUS.md docs/HANDOFF.md
git diff --cached --stat
git diff --cached
```

검토 후 commit하고 현재 브랜치를 push한다.

```powershell
git commit -m "hardware: 변경 내용을 설명"
git push -u origin HEAD
```

회로도, PCB, 펌웨어와 문서 변경은 가능하면 작은 commit으로 나눈다.

```text
hardware: AS5047P footprint와 alignment datum 추가
pcb: gate loop와 shunt Kelvin placement 수정
firmware: AS5047P SPI parity check 추가
docs: 12 V bring-up 측정 결과 기록
```

## 충돌이나 이상이 생겼을 때

- `git status`와 `git diff`를 먼저 확인하고 파일을 강제로 덮어쓰지 않는다.
- `git reset --hard`, `git checkout -- <file>`은 보존되지 않은 작업을 잃을 수 있으므로 사용 전에 반드시 백업한다.
- KiCad 자동 마이그레이션으로 많은 줄이 바뀌면 기능 수정과 섞지 않고 별도 commit으로 관리한다.
- 회로도 충돌은 양쪽 파일을 보존한 뒤 한쪽 기준본에서 KiCad로 다시 적용한다.
- 의심스러운 untracked 파일을 무조건 삭제하지 않는다. 생성 도구와 재생성 가능 여부를 확인한다.

## GitHub에 올려야 하는 파일

- `.kicad_pro`, `.kicad_sch`, `.kicad_pcb`, `.kicad_sym`, `.kicad_mod`, library table
- `.ioc`와 직접 작성한 firmware source
- 설계 결정, 핀맵, 검증 결과, PCB review와 bring-up 기록
- 회로를 재현하는 데 필요한 계산 자료와 핵심 데이터시트
- 검증 자동화 스크립트

## 올리지 않는 파일

- `.kicad_prl`, 잠금 파일, `*-backups/`, `*.bak`
- `_review/`과 임시 netlist/render
- CubeIDE `Debug/`, `Release/`, `build/`
- editor 개인 설정, `node_modules/`, OS thumbnail
- 로컬 백업 디렉터리

이 항목들은 `.gitignore`에 포함돼 있다. 작업 종료 때 `git status --ignored --short`로 의도대로 제외되는지 확인할 수 있다.
