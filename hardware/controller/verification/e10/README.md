# E10-DRAFT 회로 검토본

[회로도](candidate/stm32G474.kicad_sch)와 같은 폴더의 프로젝트·라이브러리를 함께 사용한다. 9시트125개 기능 심볼이며 **E10 PCB는 아직 없다**. S3-11 보존 PCB와 바로 일치하지 않는다.

설계 이유·전원 계산·남은 USB/보호 조건의 소유자는 [전원 설계 제11절](../../docs/POWER_DESIGN_24V.md#e10-review)이다. 실제 검사 결과와 입력 해시는 [E10_AUDIT_EVIDENCE.json](E10_AUDIT_EVIDENCE.json), 전기 규칙 결과는 [native/erc.json](native/erc.json), 독립 연결 대조는 [static-validation.json](static-validation.json)을 본다. native/svg에9개 벡터 도면을 보관했다.

검사는 KiCad10.0.5 격리 runner로 수행했다. 원래 프로젝트의 제외4항목을 유지했고 추가 제외는 없다. ERC0/넷리스트 일치는 제조·전류·열·USB 실물 시험 합격이 아니다. 기존 S3 CAD·원본·IOC는 보존했다.
