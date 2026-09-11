# CSD18540Q5B DNK 풋프린트 — S2-DRAFT-08 전사 오류 수정

2026-09-11 / 상위: [요구사항](REQUIREMENTS.md)의 DRV-01, PCB-01, MFG-01. 근거: [Texas Instruments SLPS488B §7.1–7.3](https://www.ti.com/lit/ds/symlink/csd18540q5b.pdf). **P7와 DRAFT-07의 source/gate land 좌표에는 제조사 도면 전사 오류가 있었다.** 현재 수정 대상은 [S2 검토사본](../verification/s2/candidate08/stm32G474.kicad_pcb)과 그 [로컬 footprint](../verification/s2/candidate08/MotorDriver_Footprints.pretty/CSD18540Q5B_DNK.kicad_mod)이며 원본 P7 PCB와 `hardware/controller/MotorDriver_Footprints.pretty`의 당시 파일은 역사 검증을 위해 보존한다. 보존본을 새 배치·제작용으로 사용하지 않는다.

## 부품과 논리 핀

- 부품: `CSD18540Q5B`, TI `DNK` VSON-CLIP-8, 5×6 mm.
- 프로젝트 footprint ID: `MotorDriver_Footprints:CSD18540Q5B_DNK`.
- 회로의 세 논리 핀과 실제 package 접점을 아래와 같이 묶는다. 수정 전후 이 대응과 net은 유지한다.

| 회로 pad | 기능 | 제조사 package 핀 |
|---:|---|---|
| 1 | Gate | 4 |
| 2 | Drain | 5–8 및 drain clip land |
| 3 | Source | 1–3 |

프로젝트 라이브러리의 위에서 본 local 좌표에서는 source/gate가 왼쪽, drain이 오른쪽이다. B.Cu embedded footprint는 면을 뒤집은 형상이며 논리 핀을 다시 매기지 않는다.

## 실제 오류와 수정 치수

TI §7.2의 **1.100 mm는 drain copper edge부터 source/gate inner edge까지의 간격**이다. 패키지 중심선에서 drain edge까지의0.984 mm를 빼먹고 source/gate inner edge를 중심선에서1.100 mm로 배치한 결과, 과거 gap이0.116 mm가 됐다. 이는 좁은 패키지의 제조 예외가 아니라 land 전사 오류다. DRC를 무시하거나 clearance를0.1 mm로 낮춰 해결하지 않는다.

| 항목 | 과거 P7/DRAFT-07 local 값 | S2-DRAFT-08 수정 값 |
|---|---|---|
| Gate1 및 Source3 세 pad의 center x | -1.786 mm | **-2.770 mm** |
| Source/gate copper 크기·y pitch | 1.372×0.710 mm, 1.270 mm | 유지 |
| Main drain center x·크기 | +0.941 mm, 3.850×4.520 mm | 유지 |
| Drain finger4개 center x·크기 | +3.161 mm, 0.590×0.710 mm | 유지 |
| Source/gate↔drain gap | 0.116 mm | **1.100 mm** |
| Courtyard local x | -3.300…+3.750 mm | **-3.750…+3.750 mm** |

수정 후 source/gate inner edge=-2.084 mm, drain near edge=-0.984 mm다. 새 source/gate outer edge=-3.456 mm에 대해 courtyard까지0.294 mm를 남긴다. 패키지 본체6.00×5.00 mm와 3D model 변환, copper pad 크기, 논리 pin, net, UUID는 유지한다. 커진 courtyard와 이동한 접점으로 전력·게이트 배치를 다시 확인해야 한다.

## 페이스트

TI §7.3의 전체 stencil 폭6.586 mm를 좌우±3.293 mm로 재구성했다. Source/gate aperture center x=-2.757 mm, drain finger aperture x=+2.910 mm, main drain8개 aperture의 두 열은 x=-0.050/+1.594 mm다. aperture 크기와 y 좌표는 유지한다. 도면에 개별 반올림된1.525 mm gap은 재구성하면1.524 mm여서 **1 µm 치수 폐합 차이**를 기록했다. 최종 paste 감소율·solder mask web·voiding은 선택한 조립 공정에서 확인한다.

## 검증·대안·비용

[수정 도구](../tools/correct_fet_land_pattern.py)는 새 파일만 만들며 입력 덮어쓰기를 거부한다. 최초 수정 기준 보드에서 다른112개 footprint와 전체118개 배치 metadata, pad UUID/net/layer/size/drill, board의 비-footprint AST가 보존되는지 독립 대조했다. 이후 부품 재배치를 포함한 **최종 대상 hash와 native 결과는 [S2 증거](../verification/s2/S2_AUDIT_EVIDENCE.json)**를 따른다. 최초 수정 사본의 결과를 최종 배치의 합격으로 재사용하지 않는다. 도면 대조와 남은 제조 항목은 [배선 준비 검토](../verification/s2/ROUTING_READINESS_REVIEW.md)에 기록한다.

기존 land 유지/clearance 예외 또는 최소0.15 mm만 확보하는 임의 축소보다 제조사 권장 형상 복구를 선택했다. BOM 부품 추가나 FET 상향은 없으며 여섯 보드의 실제 공정 비용은 미견적이다. Footprint 수정은 허용전류·열·스위칭 overshoot·실장 수율 보증이 아니다. Source/drain 방열 동박, 전력 neck, gate/return 및 Kelvin 분기, thermal via, stackup과 실측을 배선 단계에서 검증한다.
