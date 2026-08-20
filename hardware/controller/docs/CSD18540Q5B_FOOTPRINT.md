# CSD18540Q5B DNK footprint verification

Source: Texas Instruments `SLPS488B`, sections 7.1 through 7.3.

## Selected part and package

- Part: `CSD18540Q5B`
- Package: TI `DNK`, VSON-CLIP-8, 5 mm x 6 mm
- Project footprint: `MotorDriver_Footprints:CSD18540Q5B_DNK`

## Pin grouping

The schematic keeps its existing three logical MOSFET pins. The project footprint groups the physical contacts as follows:

| Schematic pad | Function | Physical package pins |
|---:|---|---|
| 1 | Gate | 4 |
| 2 | Drain | 5, 6, 7, 8 and the drain clip land |
| 3 | Source | 1, 2, 3 |

In the KiCad top view, source/gate pads are on the left and the drain land is on the right, matching the package top-view orientation and pin-1 mark.

## Copper pattern

- Source/gate copper pads: 1.372 mm x 0.710 mm on 1.270 mm pitch.
- Main drain copper: 4.440 mm x 4.520 mm overall, formed from the 3.850 mm main rectangle plus four 0.590 mm drain fingers.
- Horizontal gap between source/gate pads and the main drain land: 0.116 mm.
- Package body used for fabrication/3D alignment: 6.00 mm x 5.00 mm.

The paste layer uses reduced, divided apertures based on the TI recommended stencil dimensions. Confirm the final paste reduction and minimum solder-mask web with the selected PCB assembler before ordering.

## Layout requirements

- Keep the gate resistor and DRV8323 gate-return loop short.
- Give the drain and source copper enough area for heat spreading; the footprint alone does not provide the thermal design.
- Do not place signal traces through the switch-node copper.
- Review copper current density, thermal vias, layer stack and assembly voiding after board placement.
