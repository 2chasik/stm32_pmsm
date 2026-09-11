# S2 배치·배선 준비 사본 / 2026-09-11

**보존한 S2-08 배치 이력. 현재 작업은 [S3-DRAFT-10A 배선 사본](../s3/README.md)이다.** S2 증거의 당시 입력은 [보관본](../../archive/s2_draft08/ARCHIVE.md)에서 검사한다. 아래의 “현재”는 S2 당시 상태를 뜻한다.

**S2-DRAFT-08:** J1을 5개 도금 납땜 홀로 바꾸고, TI 도면을 잘못 옮긴 MOSFET 랜드·스텐실 위치를 바로잡았다. J2의 3시 B.Cu 위치와 외곽·4홀·U4축은 유지했다. native DRC 206건·미연결 296건, 단락/courtyard/동박 외곽/parity 0건이며 전체 배선·제조 검증은 미완료다.

[현재 PCB](candidate08/stm32G474.kicad_pcb)는 같은 candidate08 폴더의 회로·프로젝트·라이브러리와 함께 연다. 프로젝트 규칙은 P7과 바이트 동일하다. 회로는 J1 구현 메타데이터만 변경했고 연결 그래프는 유지했다. 원본 P7과 [S2-07 보관](../../archive/s2_draft07/ARCHIVE.md)은 이력이다.

[검증 증거](S2_AUDIT_EVIDENCE.json), [수정 계약](implementation/revision_contract.json), [배치 계획](placement_plan.json), [변경 목록](transform.json), [native DRC](native_drc.json), [실행 기록](run_records/drc.json)을 따른다. native DRC 206건·미연결 296건, 단락/courtyard/동박 외곽/parity 0건. 전체 DRC는 미통과이며 남은 모든 위반은 OPEN이다. 규칙/ignore 변경은 없다.

[제조·배선 준비 검토](ROUTING_READINESS_REVIEW.md)와 [110넷 분류 제안](ROUTING_RULE_PROPOSAL.json)은 실제 프로젝트에 미적용이다. [전력 지표](power_route_metrics.json)와 [신호 거리](signal_metrics.json)는 직선/도형 지표이며 배선·노이즈·열 합격을 의미하지 않는다. SWD·모터선 납땜과 나사·부품 높이는 실제 조립 검토가 필요하다.

J1 실크의 `1 VT / 2 IO / 3 CK / 4 RST / 5 G`는 각각 3.3V 기준전압, SWDIO, SWCLK, NRST, GND다. GND 글자가 USB 패드와 겹쳐 `G`로 축약했다. [최종 정적 화면·핀 확인](implementation/visual_review.json).

[앞면](svg/stm32G474-F_Cu.svg), [뒷면](svg/stm32G474-B_Cu.svg)은 native 패드 출력이다. KiCad10.0.5 DRC exit5는 위반 존재를 뜻하며 stderr/timeout 없이 종료했다. 원본 승격·commit/push·제조·통전은 하지 않았다. verify_pre_pcb.js는 현 사본, --historical-p7은 보존 이력 검사다.
