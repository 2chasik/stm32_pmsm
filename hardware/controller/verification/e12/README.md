# E12 회로 검토 후보

2026-09-19. [회로](candidate/stm32G474.kicad_sch), [검사 증거](E12_AUDIT_EVIDENCE.json), [설계 근거와 잔여 조건](../../docs/POWER_DESIGN_24V.md#e12-review).

11시트160개 기능 심볼과5개 전원표식. E11의143개 부품 참조·UUID·footprint를 유지하고, 엔코더 DC 전원/8채널 신호 격리/DRV VREF 차단을 추가했다. R13 저항값 변경, 실장17개 증가. MCU 물리핀과 IOC는 유지하지만 버스전압 환산비는 약17.5이고 서비스/reset중 측정은 무효다.

최종 native 결과는 native-verified/이다. native/는 QOD 직결을 수정하기 전의 중간 결과(ERC1건), native-final/은 엔코더 도면 겹침 정리 전의 결과다. 기존 E11의 재승인 논리와 과거 CAD/검사 증거는 보존했다. 전원/요구 원장의 E11 해시는 [전원 사본](E11_POWER_DESIGN_SNAPSHOT.md)·[요구 사본](E11_REQUIREMENTS_SNAPSHOT.md)으로 재검증한다. 사본의 상대 링크는 당시 원장 위치를 기준으로 한다.

ROM DFU/USB suspend·전체전류/돌입·입력 역류, 보호부품/열/제조·firmware·PCB 동기화 및 실측 수락은 미완료다. **제작·통전 승인본이 아니다.**
