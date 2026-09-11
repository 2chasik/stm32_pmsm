# S2 배치 검토 사본 / 2026-09-11

**S2-DRAFT-06:** 사용자 요청으로 J2를 엔코더와 같은 B.Cu 모터면 하단 원호 `(100,125.4),180°`로 옮겼다. 동쪽 원위치에서 단순 flip하면 Q2와 겹쳐 하단을 선택했다. DRAFT-05 대비 다른117개 footprint는 불변이며 U/V/W 실크만 함께 정리했다. 전선 굽힘·납땜 높이·하우징 고정과 하단까지의 상전류 경로는 검토가 남는다. [J2 변경 기록](j2_motor_face.json), [이전05 보관](../../archive/s2_draft05/ARCHIVE.md).

현재 후보는 **S2-DRAFT-06**다. [PCB](candidate/stm32G474.kicad_pcb)는 P7에서 재배치한 무배선 중간안이며 [배치 계획](placement_plan.json)과 [실제 변경 목록](transform.json)이 연결된다. 후보 폴더의 회로·프로젝트·로컬 라이브러리는 원본 P7과 바이트가 같은 사본이다. 원본 CAD와 IOC는 변경하지 않았다.

[기계 판독 증거](S2_AUDIT_EVIDENCE.json), [native DRC](native_drc.json), [실행 기록](run_records/drc.json), [정적 제약 검사](constraints.json), [ADC/HSE 보완 거리](signal_metrics.json)를 참조한다. 실행 당시 임시 경로와 보존한 후보 경로는 다르지만 SHA256이 동일함을 검증한다.

KiCad10.0.5 native DRC는 exit5, stderr 없음, timeout 없음이다. 단락0/courtyard0/copper-edge0/parity0이며 전체 위반250·미연결296이다. 남은 항목은 FET 내부 간격24, 방열 비아 드릴25, USB 내부 홀4, 라이브러리 차이72, 실크 모서리2/동박 겹침55/실크 겹침42, 문자 크기26이다. **해결하거나 허용한 항목이 아니다.** 원본 `.pro`, embedded setup과 ignore 목록을 보존했다.

footprint 원점은 모두 보드 안에 있지만 커넥터 입구 몸체는 돌출할 수 있다. 원점/courtyard 검사는 플러그/전선/나사/자석/높이 검증을 대신하지 않는다. [native 앞면](svg/stm32G474-F_Cu.svg), [native 뒷면](svg/stm32G474-B_Cu.svg)은 실제 패드이며 배선이 없다. 시각화의 단순 도형 근사는 검사 근거가 아니다.

중간 배치 확인 → 전력/게이트/Kelvin/ADC/HSE 공급·귀환과 제조 규칙 검토 → netclass 재정의·실효 적용 확인 → 배선 순서다. U상 로컬 루프와 외측100nF, CP/VM/buck FB, 센서 옆 통로, W상 ADC 필터 및 NRST/분압 배치를 계속 검토한다. 거리 수치는 패드 중심의 직선거리이며 배선 길이·루프 인덕턴스나 실물 성능이 아니다.

검사: `node hardware/controller/tools/verify_pre_pcb.js`. `--strict`는 미완료 상태를 표시하는 exit1이다. `--historical-p7`은 과거 증거 검사이며 원본 JSON을 새 실행처럼 수정하지 않는다. 원본 CAD 승격·commit/push·제조·통전은 수행하지 않았다.
