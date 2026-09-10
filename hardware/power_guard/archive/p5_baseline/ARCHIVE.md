# P5 입력 보관 overlay

P6에서 바뀐 P5 pinned 파일만 **수정 전 바이트 그대로** 보관한다. 빠진 파일은 저장소의 변경되지 않은 파일에서 읽는 overlay이며 독립 완전 프로젝트가 아니다. 기존 P5_AUDIT_EVIDENCE.json은 수정하지 않는다.

저장소 루트에서:

```powershell
node hardware/power_guard/tools/verify_p5.js --overlay hardware/power_guard/archive/p5_baseline
```

P6 현재 PCB/문서의 검사는 controller/tools/verify_pre_pcb.js다. P5 보관 PCB를 현재 설계로 되돌려 덮어쓰지 않는다. 모든 검증은 이력/정적 검증이며 실물 자격이 아니다.
