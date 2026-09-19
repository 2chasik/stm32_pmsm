# E13 회로 검토 후보

2026-09-19. [회로](candidate/stm32G474.kicad_sch), [검사 증거](E13_AUDIT_EVIDENCE.json), [설계 근거·선정·잔여 조건](../../docs/POWER_DESIGN_24V.md#e13-review), [계산](power-review.json).

12시트164개 기능 심볼과5개 전원표식. E12 기능과 기존 식별자를 유지하고 USB 입력 역류/전류 제한4개 부품을 추가했다. U601 TPS709, R505/R607=47k, F1=10A UMT-H, L1=XAL5050, C22=22µF/1210, C602=4.7µF/0805 및 구체 MPN을 반영했다. U601.1/.3, C601.1만 기존 VBUS에서 USB_LDO_IN으로 이동했다. MCU 물리핀/IOC, PCB는 변경하지 않았다.

관절 DC 케이블은 각 도체1.5mm²/편도1.5m 이하/6A RMS 설계 기준이다. 보드 퓨즈 앞 전선의 단락 보호를 위해 분배기 출구 분기 퓨즈도 필요하며 외부 P5 반영은 남았다.

최종 native 결과는 native-verified/이다. native/는 TPS731/30A 퓨즈 단계, native-final/은 TPS709/부품 변경 후 30A 퓨즈 단계의 중간 결과다. 최종 ERC0건·12시트 렌더링, 정적/native 대조3160개·산술18개 통과. 원본 입력·실행 exit/stderr/timeout과 회귀 결과는 위 증거를 따른다. 렌더에서 루트, DC 입력, 로직전원, 드라이버, USB guard의 배치를 확인했다.

E12 입력/검사 해시는 그대로 보존했다. 당시 원장 해시는 [전원 사본](E12_POWER_DESIGN_24V.md), [요구 사본](E12_REQUIREMENTS.md), [핀맵 사본](E12_PINOUT_AUDIT.md)으로 재검증한다. 사본의 상대 링크는 당시 원장 위치 기준이다. S3의 현재 문서 해시만 갱신하고 과거 native/CAD는 변경하지 않는다.

USB45mA/6A DC는 검증할 운용 예산이다. ROM suspend·소비전류/돌입/전환/역류 실측, MLCC 유효용량, 퓨즈/전선/인덕터 열·고장 보호, 실제 조달/비용·firmware·PCB 동기화는 미완료다. **제작·통전 승인본이 아니다.**
