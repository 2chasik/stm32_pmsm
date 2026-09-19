# GitHub 재개 체크포인트 / 2026-09-20

사용자가 작업 문서를 정리해 GitHub에 보관하도록 요청한 범위다. 대상은 `2chasik/stm32_pmsm`의 `main`이다. 다음 시작은 [HANDOFF](../../../../../docs/HANDOFF.md#pcb-resume-2026-09-20)를 따른다.

- 현재 문서와 함께 참조되는 E10~E16/외부 P6~P7 설계·계산·검증 증거, 문서 snapshot, 재현 도구를 보관한다. 현행 회로는 E16/외부 P7 candidate-final이다. 중간본과 미채택본은 이력이다.
- 보존 PCB S3-11과 IOC를 새로 설계하거나 수정하지 않았다. 이번 체크포인트에는 새 native ERC/DRC·자동배선·실측이 없다.
- [변경 전 문서 목록](before.json)은 이번에 다듬은 4개 문서의 원문을 보존한다. 과거 검사 보고서의 hash를 현재 문서에 맞춰 덮어쓰지 않는다.
- [검사 결과](verification.json)는 필수 회귀, 현행 회로와 기존 native 넷리스트 대조, 보호 입력 해시와 게시 목록 확인 결과다. 과거 문서 검사 범위는 [직전 증거](../execution_2026-09-20/README.md)를 따른다.
- Git 전송은 설치된 Git 2.53.0.windows.3의 명시적 exec-path로 수행했다. 기본 GitHub Desktop Git은 HTTPS helper를 찾지 못했다. 저장소 전역 설정이나 사용자 인증 정보는 변경하지 않았다.

실제 원격 게시 여부는 이 파일을 포함한 commit과 GitHub `main`의 일치 여부로 판정한다. 검사 통과나 로컬 commit만으로 push 성공을 주장하지 않는다.
