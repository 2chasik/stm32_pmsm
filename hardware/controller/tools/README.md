# 관절 보드 검사 도구

[현재 결과](../../../docs/VERIFICATION.md) · [프로젝트 선택](../../../docs/README.md)

저장소 루트에서 실행합니다. 이 도구는 전원 동작이나 실제 구동을 검증하지 않습니다.

| 용도 | 실행과 출력 |
| --- | --- |
| E16 USB 회로의 조건 검사 | Node.js로 `node hardware/controller/tools/check_e16_usb.js hardware/controller/kicad/E16` 실행. 결과는 [저장된 계산](../reports/usb-calculations.json)과 비교합니다. |
| E16 시트·넷 확인 | `node hardware/controller/tools/schematic_static.js hardware/controller/kicad/E16` 실행. 연결망을 텍스트로 출력합니다. KiCad ERC와 별도입니다. |
| 두 DRC 보고서 비교 | Python 3으로 `python hardware/controller/tools/compare_native_drc.py --before hardware/controller/reports/critical07-drc.json --after new-drc.json --output diff.json` 실행. 새 보고서가 필요하며 출력 파일은 이미 존재하면 안 됩니다. |
| 배치 그림 생성 | KiCad의 pcbnew 모듈을 사용하는 Python 환경에서 `python hardware/controller/tools/inspect_pcb_geometry.py --board hardware/controller/kicad/critical07/stm32G474.kicad_pcb --output placement-review` 실행. 새 디렉터리를 지정합니다. |

비교용으로 저장된 [배치 그림](../mechanical/README.md)은 부품 외곽과 패드 범위를 나타냅니다. 실제 간격과 배선은 PCB 파일에서 검사합니다.
