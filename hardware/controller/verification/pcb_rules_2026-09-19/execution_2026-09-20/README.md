# 파트별 PCB 작업 명세의 문서 대조 증거

2026-09-20. 사용자 요청: 파트별 배치·자동배선·검증에 사용할 문서를 구체적인 실행 기준으로 수정한다. **CAD 배치·배선·새 native ERC/DRC·자동배선 왕복은 이번 범위가 아니다.**

현행 지침은 [관절 제14절](../../../docs/PCB_CONSTRAINTS.md#pcb-part-work-instructions), [배선 원장 제6절](../../../docs/ROUTING_PLAN.md#hybrid-routing), [외부 P7 지침](../../../../power_guard/INPUT_STAGE_DESIGN.md#p7-layout-work-instructions)이 소유한다. 수치·공정·기구 미정은 관절 문서 제13절을 따른다.

| 파일 | 범위 |
|---|---|
| [변경 전 목록](before.json) / baseline 폴더 | 9개 소유 문서의 원문 snapshot과 보호 입력 57개의 SHA-256. 과거 증거를 덮어쓰지 않음 |
| [문서 명세](execution-manifest.json) / [부품표](part-index.md) | 관절 168부품/18블록, 외부 88부품/5블록의 소속. 핵심 연결 72개와 실제 native pin/net 대조. 전체 PCB 연결 검사 아님 |
| [명세 생성·대조 코드](build_manifest.cjs) | 누락·중복·알 수 없는 ref/pin/net 및 중복 허용 넷 거부. E16은 BOM과 native 부품 목록 모두 대조 |
| [E16 추출](e16-native.json) / [P7 추출](p7-native.json) | 보존한 native XML의 부품과 넷 멤버. 원본 XML hash는 명세에 저장 |
| [최종 확인](verification.json) | 실제 검사 종료 코드/로그, 보호 입력의 전후 hash, 변경 문서 hash. 실패·미실시와 통과 구분 |

자동배선 후보는 E16의 정확한 16넷(A0~A4), 나머지 연결 90넷은 직접 설계/보호, NC 39넷은 배선 금지다. P7에는 자동배선 허용 batch가 없다. 이 정책과 pin 목록은 **KiCad에 적용한 규칙이나 구현된 전체 형상 검사기가 아니다.**

기존 필수 회귀는 `validate_schematic_requirements.js`(역사 E9), `validate_ioc.js --self-test`, `docs/check_docs.js`다. E9 회귀를 E16의 새 native 검사라고 표시하지 않는다. 문서 연결 검사는 의미적·전기적 정확도나 Mermaid 렌더 검증이 아니다.

최종 PCB 작업에는 native parity/DRC, 실제 pad·구리 경로/귀환·기준면·기구 간섭, DSN/SES의 규칙 전달·보호 도형 보존 검사가 추가로 필요하다. 현재 미실시이며 새 PCB를 만든 뒤 실제 증거로 판정한다. 부품·구매·CAD/IOC 변화는 없다.
