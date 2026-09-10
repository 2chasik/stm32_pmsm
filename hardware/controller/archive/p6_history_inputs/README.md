# P6의 과거 회로도 입력 4개

P6 증거에 기록된 `hardware/controller/.history/{파일명}`의 원본 바이트를 이 폴더에 보관한다. 원래 `.history`는 별도 Git 저장소이므로 상위 저장소에 gitlink로 추가하면 회로도 파일이 함께 내려오지 않는다. 원래 폴더·내부 Git 저장소는 변경하지 않았다.

`verify_pre_pcb.js --historical-p6`는 이 네 경로만 여기로 매핑해 **기존 P6 manifest의 SHA-256 그대로** 대조한다. P6 manifest를 재작성하거나 옛 검사 결과를 현재 회로의 검증으로 바꾸지 않는다. 이 사본은 현재 설계 파일이 아니다.
