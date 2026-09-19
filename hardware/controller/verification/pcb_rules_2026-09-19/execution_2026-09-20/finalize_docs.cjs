// One-time documentation edits. No CAD/IOC or native tool writes.
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../../../../..');
function replace(file,from,to){const p=path.join(root,file),s=fs.readFileSync(p,'utf8');if(!s.includes(from)){if(s.includes(to))return;throw Error('Missing text in '+file+': '+from);}fs.writeFileSync(p,s.replace(from,to));}
replace('docs/HANDOFF.md','제조 적층·비아 공정·부품 크기/조달 미정은 배선과 병행해 확인한다.','배치·배선에 영향을 주는 제조 적층·비아 공정·부품 크기/조달 미정은 해당 작업 전에 문서로 확정한다.');
replace('hardware/controller/docs/ROUTING_PLAN.md','**다음 세션의 첫 산출물:**','**문서 입력 확정 후 CAD 단계의 첫 산출물:**');
replace('hardware/controller/docs/ROUTING_PLAN.md','이번 요청으로 문서의 기존 GitHub main 반영을 수행하며, 자동배선 실행·완료와 구분한다.','이번 문서 수정에는 원격 저장소 반영이나 자동배선 실행이 포함되지 않는다.');
replace('hardware/controller/docs/ROUTING_PLAN.md','배선은 [핵심 직접 설계·일반 신호 자동배선](#hybrid-routing)을 따른다.','실제 ref/pad의 상대 배치와 판정은 [파트별 작업 명세](PCB_CONSTRAINTS.md#pcb-part-work-instructions), 배선은 [핵심 직접 설계·일반 신호 자동배선](#hybrid-routing)을 따른다.');
replace('hardware/controller/docs/PCB_CONSTRAINTS.md','상위 요구는 기존 PCBR-M/P/G/A/I/H/T/V 및 FAB-01~12에 연결한다.','상위 요구는 기존 PCBR-M/P/G/A/I/H/T/V 및 FAB-01~12에 연결한다. M0는 PCBR-M/H, B01~B07은 PCBR-P/G/H, B08~B13은 PCBR-A/I/G, B14~B18은 PCBR-I/T에 대응하고, 전체 통합·제조 판정은 PCBR-V를 따른다. 외부 P7은 PCBR-X를 따른다.');
replace('hardware/controller/docs/PCB_CONSTRAINTS.md','P/R/A/I는 **PCB 구현 확인**이다.','자동배선 대상이 없는 블록의 A는 `해당 없음`으로 기록하며, 나머지 P/R/I를 생략하지 않는다. P/R/A/I는 **PCB 구현 확인**이다.');
replace('hardware/power_guard/INPUT_STAGE_DESIGN.md','source isolation시트의13부품: J1/2/3, F0, Q1/2, U1, C1/2/3, D1, R1/2 중 실제 목록은소속표참조','source isolation 시트의 13부품: J1/2/3, F0, Q1/2, U1, C1/2/3, D1, R1/2');
console.log('Documentation cross-links and scope updated.');
