# 작업실과 집에서 이어서 작업하기

## 집에서 처음 한 번

```powershell
git clone https://github.com/2chasik/stm32_pmsm.git
cd stm32_pmsm
```

KiCad 10.0.x와 STM32CubeMX 6.18.1을 설치합니다. 다른 주요 버전을 사용하면 파일 자동 변환 차이가 크게 발생할 수 있습니다.

## 매번 작업을 시작할 때

```powershell
git status
git pull --rebase
```

두 PC에서 같은 KiCad 시트를 동시에 수정하지 않습니다. 특히 `.kicad_sch`와 `.kicad_pcb` 충돌은 텍스트 파일이어도 수동 병합이 위험합니다.

## 작업을 끝낼 때

```powershell
git status
git add -A
git commit -m "변경 내용을 설명하는 메시지"
git push
```

회로도, PCB, 펌웨어 변경은 가능한 한 서로 다른 작은 커밋으로 나눕니다. 예:

```text
hardware: AS5047P footprint and alignment datum 추가
pcb: gate loop와 shunt Kelvin routing 수정
firmware: AS5047P SPI read and parity check 추가
docs: 12 V bring-up 결과 기록
```

## 충돌이나 이상이 생겼을 때

- `git status` 결과를 먼저 확인하고 파일을 강제로 덮어쓰지 않습니다.
- KiCad 자동 마이그레이션으로 많은 줄이 바뀌었다면 기능 수정과 섞지 말고 별도 커밋으로 남깁니다.
- 회로도 충돌이 발생하면 양쪽 파일을 보존한 뒤 한쪽 변경을 KiCad에서 다시 적용하는 편이 안전합니다.
- `.kicad_prl`, 잠금 파일, 백업 폴더와 빌드 결과는 `.gitignore`로 제외됩니다.

## GitHub에 올려야 하는 파일

- `.kicad_pro`, `.kicad_sch`, `.kicad_pcb`, `.kicad_sym`, `sym-lib-table`
- `.ioc`와 직접 작성한 펌웨어 소스
- 설계 결정, 핀맵, 검증 결과와 bring-up 기록
- 회로를 재현하는 데 필요한 계산 자료와 핵심 데이터시트

잠금 파일, KiCad 개인 UI 상태, 자동 백업, 임시 렌더링, CubeIDE 빌드 산출물은 올리지 않습니다.
