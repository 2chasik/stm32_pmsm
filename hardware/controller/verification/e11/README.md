# E11 회로 검토 후보

2026-09-19. [회로](candidate/stm32G474.kicad_sch), [검사 증거](E11_AUDIT_EVIDENCE.json), [설계 판단·수락 조건](../../docs/POWER_DESIGN_24V.md#e11-review).

10시트143개 기능 심볼과 전원 표식5개. E10 대비 USB LDO 교체, USB/reset/BUCK/VMOT 감시, 새 Enable 상승을 요구하는 latch/AND, 시험패드3개를 추가했다. 실장15개 증가. 원본/E10/S3/IOC는 보존했다.

정적/native 연결·ERC와 이상적 상태 모델을 검사했다. USB 부하/suspend·역류/과도·ROM DFU, firmware·PCB 동기화, 보호/열/제조 및 실물 수락은 미완료다. **제작/통전 승인본이 아니다.**

최종 native 결과는 `native-verified/`다. `native/`, `native-final/`는 BOM 속성·도면 위치 정리 전의 중간 결과이며 현재 파일 합격 근거로 쓰지 않는다. S3 파일 해시는 보존됐지만 현 PC의 전체 S3 verifier 재실행은 과거 절대경로 결속에서 중단됐다. 자세한 범위와 검사 결과는 위 증거를 따른다.

이전 원장 [사본](E10_POWER_DESIGN_SNAPSHOT.md)은 E10 증거에 기록된 POWER_DESIGN_24V.md 해시와 일치하며, 사본 안 상대 링크는 당시 원장 위치를 기준으로 한다. 현재 설계는 위 원장 링크에서 읽는다.
