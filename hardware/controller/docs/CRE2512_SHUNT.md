# CRE2512 2 mOhm phase-current shunt

## Selected part

- Manufacturer: Bourns
- Manufacturer part number: `CRE2512-FZ-R002E-3`
- LCSC part number: `C840614`
- Resistance: 2 mOhm, +/-1%
- Rated power: 3 W at 70 degC, linearly derated to zero at 170 degC
- TCR: +/-50 ppm/degC
- Construction: Mn/Cu metal strip, less than 5 nH, two terminals, AEC-Q200 compliant
- Body: 6.40 x 3.20 x 0.90 mm
- Datasheet: <https://www.bourns.com/docs/Product-Datasheets/CRE.pdf>

The exact order code follows the current Bourns datasheet: `F` is 1% tolerance, `Z` is 50 ppm/degC, `R002` is 0.0020 ohm, `E` is reel packaging, and the final `3` is the 3 W rating.

## Electrical check

The controller target is 20 A continuous phase current and a 40 A short peak.

| Phase current | Shunt voltage | Shunt dissipation | Fraction of 3 W rating |
|---:|---:|---:|---:|
| 20 A | 40 mV | 0.8 W | 26.7% |
| 40 A | 80 mV | 3.2 W | 106.7% |

The 20 A continuous target has substantial nominal power margin. The 40 A point is valid only as a short peak and still requires temperature testing on the finished PCB. The Bourns qualification test applies five times rated power for five seconds with less than +/-0.5% resistance change, but that qualification result is not a substitute for measuring the real board temperature and pulse profile.

With DRV8323RS bidirectional sensing, VREF = 3.3 V, 2 mOhm, and CSA gain = 10 V/V, zero current is centered at 1.65 V and +/-40 A produces approximately 0.85 V to 2.45 V. This is inside the specified SOx linear range of 0.25 V to VREF - 0.25 V. The SPI reset default is 20 V/V, which would drive the same range to approximately 0.05 V to 3.25 V and outside the guaranteed linear range. Firmware must therefore write `CSA_GAIN=01b` (10 V/V), perform CSA offset calibration, and verify the register before PWM is enabled.

The lowest DRV8323RS sense-OCP threshold is 0.25 V, equivalent to 125 A with a 2 mOhm shunt. It does not implement the intended 40 A operating limit. Use the ADC/FOC current limit for controlled limiting and configure the MOSFET VDS monitor as the fast hardware fault path.

## Project-local footprint

R207-R209 use `MotorDriver_Footprints:CRE2512_R002_3W`. The footprint follows the Bourns recommended layout for R001-R004 values:

- Copper pad size: 3.10 x 4.00 mm
- Copper gap: 1.30 mm
- Pad centers: x = +/-2.20 mm
- Pad 1: low-side MOSFET source and `SPx`
- Pad 2: GND and `SNx`

The stock KiCad `R_2512_6332Metric` footprint is not used because its 1.225 x 3.35 mm pads and 4.70 mm inner gap do not match the Bourns low-ohmic metal-strip recommendation.

## PCB routing requirements

- Route the high-current copper into the outside edges of the two pads.
- Pick off `SPx` and `SNx` as a matched Kelvin pair from the inside pad edges shown in the Bourns drawing.
- Do not share either sense pickup with a high-current neck, thermal spoke, or via transition before the pickup point.
- Keep the three phase channels geometrically consistent and keep the Kelvin pair away from switch-node and gate-drive copper.
- Confirm stencil aperture, solder voiding, pad temperature balance, copper thickness, and measured shunt temperature with the PCB assembler before fabrication release.
