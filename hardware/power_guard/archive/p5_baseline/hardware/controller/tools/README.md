# 회로/PCB 검증 도구

상위: [하드웨어 입구](../README.md). 현재 결과는 [PROJECT_STATUS](../../../docs/PROJECT_STATUS.md).
KiCad CLI는 [격리 실행 절차](../../power_guard/tools/KICAD_CLI_RECOVERY.md)로 버전·전체 P5 ERC·넷리스트·SVG 정상 실행을 확인했다. 과거 메모리 오류의 근본 원인은 미확정이다. 기본 Node 검사는 CLI를 호출하지 않으며, native 실행은 사본·별도 설정/출력·종료코드 기록·시간 제한을 사용한다. HKCU 접근 거부는 필요한 범위의 sandbox 밖 실행 권한으로 처리하며 관리자 실행/보안 해제를 전제하지 않는다.

## 현재 읽기 전용 회귀검사

저장소 루트에서:

```powershell
node hardware/controller/tools/validate_schematic_requirements.js
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node hardware/controller/tools/check_power_contract.js --self-test
node docs/check_docs.js
```

회로 정적 검사와 IOC 감사는 native KiCad ERC/CubeMX 생성/실물 시험을 대신하지 않는다.

[check_power_contract.js](check_power_contract.js)는 실제E9 전원 넷/정격 표기·분압·벌크/응답 예시·정상 벅을24V 예정 전원 계약과 대조한다. `--self-test`는 메모리 오류주입만 수행하며 파일을 바꾸지 않는다. `--repo 경로`로 검사 대상 저장소를 지정할 수 있다. `--strict`는 외부 보호/실물 검증 미완료로 현재 의도적으로 실패한다. 정적 PASS를 보호 회로가 구현된 것으로 해석하지 않는다. [가정과 근거](../docs/POWER_DESIGN_24V.md).
[schematic_static.js](schematic_static.js)는 현재 회로의 제한된 S-expression/pin graph 분석기이며 모든 KiCad 문법/전기 규칙을 구현한 것은 아니다.
[validate_routing_readiness.py](validate_routing_readiness.py)는 현재 E8 새 부품이 없는 PCB에서 실패한다. 이를 숨겨서 라우팅 준비 완료라 하지 않는다.

## native 결과가 있을 때의 후속 검사

GUI 또는 문제가 해결된 검증 환경에서 **새 리비전의** netlist/ERC를 내보낸 뒤:

```powershell
node hardware/controller/tools/verify_netlist.js path/to/fresh-project.net
node hardware/controller/tools/verify_footprints.js path/to/fresh-project.net path/to/kicad/footprints
```

과거 E7의32 nets/95 components 결과를 E9 기대값으로 쓰지 않는다. 이번 native 넷리스트/ERC는 **외부 P5 모듈**이며 관절 E9 검사를 수행한 것으로 재사용하지 않는다.
ERC JSON은 실행할 때만 갱신한다. 경고를 일괄 숨기지 않는다.

## 변경 도구와 과거 배치 도구

- clean_schematic_layout.js는 파일을 변경하므로 백업·diff 검토 없이 실행하지 않는다.
- validate_pcb_a3/a4/a5.py와 과거 생성/라우팅 도구는 해당 배치 리비전용이다. E8 회로를 덮어쓰는 근거로 사용하지 않는다.
- render_svg.js는 내보낸 SVG를 PNG로 변환하는 보조 도구이며 전기 검사가 아니다.
