# E16 — 시제품 PCB 입력

현재 관절회로: [candidate](candidate/stm32G474.kicad_sch), 12시트168전기심볼. E14 대비 R7.2/R9.2/R506.1만 전원망 변경, 부품 추가0. E15는 미채택. 원장은 [전원 계약](../../docs/POWER_DESIGN_24V.md#e16-layout-baseline).

- [Native ERC](native/erc.json):0건. [native대조](validation.json):3301개 통과.
- [USB 조건 계산](usb-calculations.json):6개 검사 통과, 실제 USB 적합성 미검증.
- [CAD BOM](bom.json):고유 MPN 필드가 없는 수동소자는 구매 BOM 확정이 아님.
- [감사 증거](E16_AUDIT_EVIDENCE.json), [이전 문서 보존](preserved-owners.json).
- SVG/PNG는 native/svg와preview-final. S3 PCB와IOC는 변경하지 않았다.

재현: build_e16_schematic.js는 새 폴더로 생성한다. KiCad 격리 runner로ERC/Netlist/SVG, validate_e16_schematic.js에candidate와native/netlist.xml을 전달한다. USB검사는check_e16_usb.js. 원본 E14 감사의 engineeringSources는 당시 E15/baseline 보존 문서로 확인하고 현재 owner hash로 바꾸지 않는다.
