# P6 — 외부 공통·분기 보호 검토 후보

2026-09-19. [candidate-final](candidate-final/power_guard.kicad_sch)은 **이번 작업 중 마지막 CAD 사본**이라는 이름이며 최종 설계 승인본이 아니다. 기존 루트 P5는 보존했다. 초기 candidate/중간 native v3/v4 출력은 작업 이력이며 현재 비교 파일과 섞지 않는다.

실제 11시트/188개: 6개의 LM5069-1 분기 차단과 역방향 회생 diode, source 16A/branch 10A fuse, 공통 4mΩ/10nF timer, 100V MOSFET 후보, SMCJ26A 입력 TVS, STPS30M60 음전압 clamp, LT3013 reverse-safe bias 및 TPS3700 reference window/PG buffer를 작성했다. Native ERC0·native 넷 대조 통과. [원본 증거](P6_AUDIT_EVIDENCE.json).

**아직 보호 기능이 검증됐거나 채택됐다는 뜻이 아니다.** 기본 단락/역극성/회생/재시작 보호 요구를 유지하되, 이 188개 구현이 최소·적정 구성인지는 원가·공간과 함께 추가 검토해야 한다. 6A 운용 예산을 12~15.5A 전자 제한과 동일시하지 않는다. 전선의 중간 과부하 보호, 공통/분기 선택 차단, 전체 fault SOA·음전압 peak, 제조사 SOT1023와 stock SOT669 패턴, 제동 기동 임계·동적 타이밍 계산은 닫히지 않았다. brake Ω/J/W와 케이블 단선 뒤 로컬 회생 처리는 하중·속도·관성이 미정인 상태다.

부품 pin 번호/정적 net 검사는 물리 land와 전기 동작 검증을 대체하지 않는다. 새 출력에만 생성하는 [builder](../../tools/build_p6_schematic.js), [독립 검사](../../tools/validate_p6_schematic.js)를 사용한다. native 원본은 native/erc-final.json, native/native-final.xml, native/svg-final 및 run-*.json이다. PCB, firmware, 통전, 발주는 수행하지 않았다.
