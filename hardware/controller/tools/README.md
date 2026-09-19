# 회로/PCB 검증 도구

## 다른 컴퓨터의 실행 환경

설치 목록·공식 링크·버전·기본 확인 명령의 소유자는 **[메인 README 개발 환경](../../../README.md#development-environment)**이다. 아래 역사 기록의 “이 PC” 경로는 새 컴퓨터의 기본값이 아니다.

- 현재 Node 정적 도구는 표준 모듈/저장소 내부 코드를 사용하며 PNG 변환의 sharp만 별도 외부 패키지다. package.json/lockfile은 아직 공통 관리되지 않으므로 이미지 도구용 분리 폴더와 정확한 버전·lockfile을 기록한다.
- 현재 PCB Python 도구는 KiCad와 함께 설치된 Python/pcbnew를 사용한다. ctypes의 Windows API와 Windows 전용 PowerShell 실행 도구가 있으므로 일반 Python 설치나 OS 변경만으로 같은 실행 환경이 되지 않는다.
- 두 격리 실행 도구는 PowerShell 7.2 이상이며 기본 KiCad 실행 경로는 D 드라이브다. 다른 설치 위치는 -Executable 인자로 전달한다. Python 도구에도 모든 입력/새 출력 경로를 지정한다.
- S3 보고서의 C:/manipulator 및 구현 기록의 과거 sharp 절대경로는 보존한다. 경로 한계를 해소할 때 원본 증거의 해시/문자열을 치환하지 않고 실제 실행/명시적 매핑을 별도로 검증한다.

**현재 S3-DRAFT-11:** [verify_s3_routing.js](verify_s3_routing.js)는 [현재 증거](../verification/s3/S3_AUDIT_EVIDENCE.json)의 설계·계획·native 기록·이전 입력 보존을 읽기 전용으로 대조한다. [s3_routing_contract.js](s3_routing_contract.js)는22개 허용 배치와 모든 실제 동박을 검사하고13개 변조 검사를 지원한다. [apply_routing_plan.py](apply_routing_plan.py)는 명시한 미배선 사본과 전체 계획에서 새 PCB만 작성하며 넷/UUID·패드·적층의 저장 보존을 확인한다.

- [말단 검사](audit_s3_gate_endpoints.py): 최종 게이트20/24개·필터2/2개의 실제 패드 접촉과 분기별 동박 그래프. [gate 결과](../verification/s3/implementation/gate_endpoints11.json), [filter 결과](../verification/s3/implementation/filter_endpoints11.json).
- [전체 합류 검사](audit_routing_contacts.py): 계획/실제 동박677개 전수, 션트 탭 밖의 SP/SN/PGND 중간 합류, 로컬6개 가지 보존과 필터 반대층 투영. [기록](../verification/s3/implementation/routing_contacts11.json).
- [입력 검사](audit_input_power.py): 입력50선분/18비아 실제 존재·패드 극성/연속성·게이트 GND 중간 합류. [기록](../verification/s3/implementation/input_kelvin11.json).
- [영역 검사](audit_power_boundaries.py): 기존 전력 패드와 모든 배선을 포함한 엔코더/HSE 투영. 검증된 좁은 SP Kelvin만 실제 저장 UUID로 별도 분류하며 PHASE/SH·전력 패드는 제외하지 않는다. [기록](../verification/s3/implementation/power_boundaries11.json).
- [HSE 검사](audit_critical_layers.py): courtyard4개·기존 clock 배선10개·U1 clock pad2개를 대조한다. [실효 규칙 검사](audit_native_routing_rules.py)는110넷/17클래스의 실제 폭/간격/비아와 유사 이름220개를 대조한다.

이 검사들은 전체 배선·전류/열·노이즈·제조 합격을 의미하지 않는다. 특히 필터와 게이트/SH의 다른 층 겹침23쌍 및 긴 게이트 왕복은 미완료다. 현재 수치와 남은 작업은 [배선 원장](../docs/ROUTING_PLAN.md)이 소유한다. 기본 verify_pre_pcb.js는11,10A는 [보관 도구](../archive/s3_draft10a/hardware/controller/tools/verify_pre_pcb.js), S2는 --historical-s2-08로 구분한다.

회로 요구 검사에서 라이브러리 기본 경로가 없으면 해당 프로세스의 KICAD10_FOOTPRINT_DIR만 설치 경로로 지정한다. 당시 검사 PC는 C:/Program Files/KiCad/10.0/share/kicad/footprints였으며 현재/새 PC 경로는 메인 설치 안내에 따라 확인한다. SVG 변환용 sharp는 당시 번들 NODE_PATH를 사용했으며 저장소 의존성을 설치하지 않았다.

## 현재 검사 재현 조건

현재 S3 검증에는 실행 당시 `C:/manipulator` 절대경로와 실제 checkout 경로를 대조하는 부분이 있다. 다른 위치/운영체제에서의 경로 매핑은 아직 구현·검증하지 않았다. [S3 재현 범위](../verification/s3/README.md#검사-환경과-보관-파일)를 먼저 읽는다. 기록된 원본 보고서의 경로나 해시는 임의로 바꾸지 않는다.

`audit_input_power.py`의 기본 인자 일부는 과거 작업용 `_review`를 가리킨다. 기본값을 사용하지 말고 저장소 루트에서 모든 입력과 **존재하지 않는 새 출력 경로**를 지정한다. 아래는11 입력 감사의 명시적 실행 예시이며 출력이 이미 있으면 다른 새 이름을 쓴다. 기존 native 증거의 새 실행 여부는 별도 기록한다.

```powershell
& 'C:/Program Files/KiCad/10.0/bin/python.exe' hardware/controller/tools/audit_input_power.py --source hardware/controller/verification/s3/candidate10a/stm32G474.kicad_pcb --candidate hardware/controller/verification/s3/candidate11/stm32G474.kicad_pcb --input-plan hardware/controller/verification/s3/implementation/input_routes11.json --gate-plan hardware/controller/verification/s3/implementation/gate_routes11.json --drc hardware/controller/verification/s3/native_drc11.json --output _review/input_kelvin11_recheck.json
```

실행 전 `_review` 출력 폴더를 준비한다. KiCad native 접근에 격리가 필요한 환경이면 위 인자 그대로 기존 격리 실행 절차를 사용한다. 이는 현재 증거를 읽는 기본 Node 검사에 필요한 단계는 아니다.

## 보존한 S2/P7 도구 설명

아래 수치와 “현재”는 해당 역사 단계의 기록이다. 현재 검사 입구는 위 S3 절을 따른다.

S2-DRAFT-08은 J2 3시 B.Cu를 유지하고 J1을 PTH5개로 바꾼다. 제약 검사에 --schematic-dir로 candidate08 폴더를 명시한다. correct_fet_land_pattern.py는 TI 도면 오독을 수정한 새 PCB/라이브러리만 만들고, replace_swd_with_solder_holes.py는 J1의 PCB/회로 구현을 새 출력에 바꾼다. s2_revision_contract.js는 허용된 변경과 기존 전기/기구 계약을 읽기 전용으로 대조한다. 제약 검사에 `--expected-j2-layer B.Cu` 또는 `expectedJ2Layer:"B.Cu"`를 명시하며 기본 P7/로컬 라이브러리 검사는 F.Cu다. 자체검사56개. 배치 도구의 `j2PhaseLabels`와 `referenceLabels`는 지정된 기존 B.SilkS 글자의 위치·각도만 바꾸며 크기/획/면/가시성을 유지한다. `measure_power_placement.js <pcb> [<pcb>...] --phase U`는 U/V/W의 패드 기하 비교이며 DRC·전류·배선 합격 도구가 아니다.

**2026-09-11 S2:** `verify_pre_pcb.js`는 S2 증거가 있을 때 검토 사본과 원본 보존·native 기록을 검사한다. `--historical-p7`은 `archive/p7_baseline` changed-input overlay로 P7 원본 기록을 검증한다. `make_s2_placement.py`는 명시적 좌표 계획과 기대 source hash를 받아 새 PCB/변경 기록만 만들며, 원본·회로·규칙·배선을 바꾸지 않는다. [S2 증거](../verification/s2/S2_AUDIT_EVIDENCE.json). 현재 PC의 stock footprint 경로는 `C:/Program Files/KiCad/10.0/share/kicad/footprints`다.

상위: [하드웨어 입구](../README.md). 현재 결과는 [PROJECT_STATUS](../../../docs/PROJECT_STATUS.md).
KiCad CLI는 [격리 실행 절차](../../power_guard/tools/KICAD_CLI_RECOVERY.md)로 버전·전체 P5 ERC·넷리스트·SVG 정상 실행을 확인했다. 과거 메모리 오류의 근본 원인은 미확정이다. 기본 Node 검사는 CLI를 호출하지 않으며, native 실행은 사본·별도 설정/출력·종료코드 기록·시간 제한을 사용한다. HKCU 접근 거부는 필요한 범위의 sandbox 밖 실행 권한으로 처리하며 관리자 실행/보안 해제를 전제하지 않는다.

## 현재 읽기 전용 회귀검사

저장소 루트에서:

```powershell
node hardware/controller/tools/validate_schematic_requirements.js
node firmware/stm32g474_foc/tools/validate_ioc.js --self-test
node hardware/controller/tools/check_power_contract.js --self-test
node hardware/controller/tools/check_pcb_constraints.js --self-test
node hardware/controller/tools/verify_pre_pcb.js
node docs/check_docs.js
```

회로 정적 검사와 IOC 감사는 native KiCad ERC/CubeMX 생성/실물 시험을 대신하지 않는다.

[check_power_contract.js](check_power_contract.js)는 실제E9 전원 넷/정격 표기·분압·벌크/응답 예시·정상 벅을24V 예정 전원 계약과 대조한다. `--self-test`는 메모리 오류주입만 수행하며 파일을 바꾸지 않는다. `--repo 경로`로 검사 대상 저장소를 지정할 수 있다. `--strict`는 외부 보호/실물 검증 미완료로 현재 의도적으로 실패한다. 정적 PASS를 보호 회로가 구현된 것으로 해석하지 않는다. [가정과 근거](../docs/POWER_DESIGN_24V.md).
[schematic_static.js](schematic_static.js)는 현재 회로의 제한된 S-expression/pin graph 분석기이며 모든 KiCad 문법/전기 규칙을 구현한 것은 아니다.
[validate_routing_readiness.py](validate_routing_readiness.py)는 과거 배치용이다. 현재 P7의 [check_pcb_constraints.js](check_pcb_constraints.js)로 E9 연결·기구 기준·J2 납땜 패드/층/구매·실장 제외를 검사한다. 45개 자체검사 통과가 전체 DRC/제조 통과는 아니다. 신규19개 외부 parking과 미배선은 명시적으로 남는다.

## native 결과가 있을 때의 후속 검사

GUI 또는 문제가 해결된 검증 환경에서 **새 리비전의** netlist/ERC를 내보낸 뒤:

```powershell
node hardware/controller/tools/verify_netlist.js path/to/fresh-project.net
node hardware/controller/tools/verify_footprints.js path/to/fresh-project.net path/to/kicad/footprints
```

과거 E7의32 nets/95 components 결과를 E9 기대값으로 쓰지 않는다. P5 native 결과는 **외부 모듈** 이력이다. P6의 별도 [관절 E9 native ERC/XML/PCB DRC](../verification/p6/)와 혼용하지 않는다.
ERC JSON은 실행할 때만 갱신한다. 경고를 일괄 숨기지 않는다.

## 변경 도구와 과거 배치 도구

- clean_schematic_layout.js는 파일을 변경하므로 백업·diff 검토 없이 실행하지 않는다.
- validate_pcb_a3/a4/a5.py와 과거 생성/라우팅 도구는 해당 배치 리비전용이다. E8 회로를 덮어쓰는 근거로 사용하지 않는다.
- render_svg.js는 내보낸 SVG를 PNG로 변환하는 보조 도구이며 전기 검사가 아니다.
- run_kicad_board_isolated.ps1은 Version/읽기전용DRC/SVG만 허용한다. 별도runtime·새output·timeout≤60초·native exit/stderr/source hash 기록. 상세 [P6 실행/한계](../docs/PRE_PCB_REVIEW_P6.md).
- sync_native_netlist_to_pcb.py는 immutable A6.1→새파일의 **일회성** native 동기화/기록 도구다. 기존좌표/면/UUID 보존,19개 parking,확인된J2패드 수정만 수행한다. 현재 배치를 덮는 일반 업데이터가 아니며 45초 watchdog을 둔다.
- replace_j2_with_solder_pads.py는 A8 사본의 J2만 교체해 새 파일을 생성한다. 핀/넷/UUID와 다른117개 풋프린트 배치를 보존하며 기존 보드를 직접 덮지 않는다.
- verify_pre_pcb.js는 현재 [P7 증거](../verification/p7/P7_AUDIT_EVIDENCE.json)와 정적검사를 대조한다. `--historical-p6`는 변경 입력의 보관 사본으로 P6 기록 해시만 검증한다. 새 native 실행은 하지 않으며 exit0도 배치/배선/제조 준비를 뜻하지 않는다. `--strict`는 미완료 상태로 exit1이다.
