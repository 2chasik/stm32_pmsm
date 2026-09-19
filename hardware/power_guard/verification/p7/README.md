# 외부 P7 — 시제품 PCB 입력

현재 파일은 [candidate-final](candidate-final/power_guard.kicad_sch) 하나다. 관절의 역사적 P7 PCB와 별개다. candidate와candidate-v2는 이번 작업 중간본으로 재개하지 않는다.

6시트88전기심볼, 공통LM5069-1/6분기퓨즈·회생다이오드. P6대비100개 감소. Q1~3SOT1023/R30WSLP 전용 land, U8Schmitt buffer, C31/34/35C0G3병렬. [선정 수치](../../INPUT_STAGE_DESIGN.md#p7-current), [제동](../../BRAKE_STARTUP_CLOSURE.md#p7-current).

- [최종 ERC](native-final/erc.json):0건. [native대조](validation-final.json):893개 통과.
- [계산](calculations.json):15개 검사/216기동조건 통과. 할당과 실물미검증 항목을 함께 기록.
- [CAD BOM](bom.json), [land](land-patterns.png), [증거](P7_AUDIT_EVIDENCE.json).
- native와preview는중간본; 최종은native-final과preview-final.

제조사 소스: sources/sot1023.pdf와sources/wslp.pdf. LT3013FE16 EP도stock2.94×3.58mm에 대조했다. 물리핀 일치·land도면검토는 실제 stencil/실장/열 qualification과 다르다. 제조·통전승인은 없다.

재현: build_p7_schematic.js를새출력폴더에실행→격리runner ERC/Netlist/SVG→validate_p7_schematic.js(candidate-final,native-final/netlist.xml)→check_p7_design.js. P5원본과P6미채택안은보존한다.
