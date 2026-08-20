# J5 detachable power-input selection

Date: 2026-08-20

## Selected part

- Manufacturer: AMASS
- Schematic value / ordering candidate: `XT60PW-M30.G.Y`
- Family model: `XT60PW-M`
- Board side: right-angle PCB male
- Cable mate: XT60 female, with the source-side cable polarity checked before insertion
- KiCad footprint: `Connector_AMASS:AMASS_XT60PW-M_1x02_P7.20mm_Horizontal`

AMASS lists the XT60PW series at 35 A maximum with a temperature-rise condition, 80 VDC, -20 to 120 degC, 100 mating cycles, and UL94 V-0. The 25.2 V maximum normal bus is comfortably inside the voltage rating. The 35 A connector rating is not the same quantity as the 20 A continuous phase-current target: DC-bus current depends on torque, speed, PWM duty, and efficiency. Connector and cable temperature must therefore be measured at the worst real DC-bus operating point. A 40 A phase-current peak must not be treated as an automatically approved 40 A connector current.

## Polarity and pad mapping

| KiCad pad | Schematic net | Connector marking |
|---:|---|---|
| 1 | GND | `-` |
| 2 | VMOT_RAW | `+` |

The earlier generic J5 wiring used pin 1 for VMOT_RAW and pin 2 for GND. The installed KiCad XT60PW-M footprint marks pad 1 as negative and pad 2 as positive, so assigning the footprint without changing the schematic would reverse the input polarity. This revision swaps the J5 nets and adds `J5.1` and `J5.2` to the critical-net verifier.

Do not infer polarity from the generic two-pin symbol orientation. Verify the actual ordered connector, the KiCad 3D model, the PCB silkscreen, and the cable assembly before fabrication and again before first power.

## Footprint and placement notes

- Power-pad pitch: 7.20 mm
- Finished drill shown by the KiCad footprint: 2.70 mm
- Copper pad diameter shown by the KiCad footprint: 4.10 mm
- Two mechanical support tabs are included in the footprint.
- Place J5 at a board edge with an unobstructed mating path and enough finger clearance for removal.
- Keep the J5-to-F1-to-VMOT path short and use pours sized from the PCB copper weight, temperature-rise limit, and measured bus current. Do not route the connector current through narrow thermal-relief spokes.
- Keep the post-fuse TVS and local bus capacitors close to the protected VMOT path. The TVS is for transients, not continuous regenerative-energy dissipation.
- Add clearly visible `+` and `-` silkscreen marks that agree with pads 2 and 1 respectively.
- Check the connector body, retaining tabs, enclosure, cable bend radius, and insertion/removal force in the final 3D mechanical review.

The KiCad library footprint filename and 3D model identify `XT60PW-M`. Its current description string contains the word "Female"; that description text is not used as the procurement identifier. Procurement is controlled by the AMASS part number and the physical sample.

## Remaining system decisions

J5 resolves only the detachable board input. F1 and its holder, cable gauge, upstream supply connector, reverse-polarity protection, inrush/precharge, and sustained regenerative-energy handling still have to be selected as one coordinated 24 V distribution design.

## Sources

- AMASS product page: https://www.china-amass.com/biao/289.html
- AMASS connector catalog: https://www.china-amass.com/public/upload/20240723/c1ae9604bbe795ebfd366c9063019e3e.pdf
- KiCad library footprint: https://gitlab.com/kicad/libraries/kicad-footprints/-/blob/master/Connector_AMASS.pretty/AMASS_XT60PW-M_1x02_P7.20mm_Horizontal.kicad_mod
