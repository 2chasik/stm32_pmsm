# PCB 규칙 문서화 증거 — 2026-09-19 요청 / 09-20 마감

기술 원장은 [PCB_CONSTRAINTS의 현행 PCBR 계약](../../docs/PCB_CONSTRAINTS.md#pcb-rule-contract), 실행/제작 체크 연결은 [ROUTING_PLAN](../../docs/ROUTING_PLAN.md#e16-pcb-entry)이다. 이 폴더는 새 요구 원장이 아니라 이번 문서 변경의 보존/검사 기록이다.

- 사용자 지정 DXF/커넥터/축/면/3상 직납 조건과 YouTube 본문·10개 카드의 원칙을 대조해 **74개 규칙**을 작성했다. 제조사 자료와 프로젝트에서 선택한 수치를 구분했다.
- 이전 L1의1.8mm를 현재 XAL5050-223MEC의 최대5.1mm와 구분하고, 약4mm 모터측 공간 충돌을 배치 조건으로 명시했다.
- 문서9개를 변경 전 [before.json](before.json)의 경로/해시대로 snapshot했다. E16/P7 증거에서 현재 문서의 과거 hash를 확인할 때 이 snapshot을 사용한다. 과거 실행 결과/해시를 새 문서에 맞춰 덮어쓰지 않는다.
- [verification.json](verification.json)은 규칙 ID·새 문서 해시와 기존 CAD/프로젝트/룰/라이브러리·DXF·IOC/기존 증거57개 보존 대조를 기록한다.
- [docs.log](docs.log): 문서 검사 통과. 검사 범위는 로컬 링크·문법/기존 증거 조건이며 외부 사이트 접근/기술 내용 전체 합격은 아니다.
- [schematic_baseline.log](schematic_baseline.log): 저장소 지침의 **보존 E9** 정적382개 검사 통과. E16의 native ERC나 새 PCB 동기화 검사를 실행한 것으로 해석하지 않는다.
- [ioc.log](ioc.log): IOC baseline231개/변이7개 검사 통과, 미구현 firmware8개는 그대로 남음. 빌드/구동 검증이 아니다.

**변경 범위:** 규칙 문서와 상태/인수인계/사용자 안내. PCB·회로·KiCad 설정·IOC·감속기 모델 변경, 신규 DRC/렌더링, 구매·commit/push 없음. BOM 수량 변화0개. 실제 적층/공정·견적·높이/공차·USB/열/보호 실측의 완료를 주장하지 않는다.

다음: E16을 새 PCB 사본에 동기화하고 PCBR 규칙의 실제 KiCad 설정·양면 배치·영향받는 제조 조건을 확정한다. S3의 과거110net/17개 할당 class를 신규 E16 전체 회로에 검증 없이 복사하지 않는다.
