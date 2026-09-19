# E14-DRAFT — 제조사 모델 기반 전원 검토

2026-09-19. [설계 소유 원장](../../docs/POWER_DESIGN_24V.md#e14-review), [증거](E14_AUDIT_EVIDENCE.json), [회로](candidate/stm32G474.kicad_sch).

- E13에서 추가 C80222µF, R802~804100k 및 C22/C602 MPN 교체. 12시트168개 기능 심볼/5개전원flag.
- sources의 Murata CSV는 실제 UI에서 받은3.6V/10mVrms 온도 모델이다. 사용자 승인 후 SimSurfing 약관에 동의했다. 모델과 계산은 실물 보증이 아니다.
- ERC0,3263개 핀/연결 검사,31개 모델/산술 검사. 기존 E13 input/report hash와 owner 사본을 보존한다.
- 첫 정적 검사는 새 저항3개의 미연결을 검출했다. builder의 link가2핀만 연결하는 점을 수정한 뒤 새 사본에서 정적/native 검증을 통과했다. 검사 제외는 추가하지 않았다.
- native는 격리된 복사본에서 실행했다. 실제 exit/stderr/timeout은 run-*.json을 따른다. MCU/DRV/USB power 시트를 렌더링해 배치를 확인했다.
- USB ROM/suspend/전원 전환, 모든 off-domain 누설, 외부P5 분기보호/퓨즈 열, 실제조달/PCB/firmware는 미완료다. PCB동기화·공간 검토 가능, 제조 승인 아님.

재실행: KiCad stock 환경변수를 설정하고 build_e14_schematic.js에 새 출력 디렉터리 지정 → 격리 runner ERC/Netlist/SVG → validate_e14_schematic.js에 candidate와 native.xml을 전달하고 check_e14_power.js를 실행한다. 현재/과거 candidate를 직접 덮어쓰는 재생성은 하지 않는다.
