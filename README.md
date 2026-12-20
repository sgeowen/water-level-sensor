# Modular M4 Brass Rod & Axial Resistor Water Level Sensor

Parametric CAD models, watertight 3D-printable centering washer STL, 1:1 printable SVG templates, tolerance audit script, and a standalone interactive 3D CAD viewer for a zero-PCB, non-magnetic, ratiometric reed-switch water tank level sensor (`2 × 500 mm = 1,000 mm` active span, 40 nodes @ `25.0 mm` pitch inside AS/NZS 1477 15 mm Class 18 pressure PVC).

## Contents

| Path | Description |
|---|---|
| [`water_sensor_cad_viewer.html`](water_sensor_cad_viewer.html) | Self-contained interactive CAD workbench (2D/3D coupler macro, parametric centering washer with live STL/SVG/SCAD export, top-cap anchor & vapour seal, exploded 2 × 500 mm assembly, cross-section clearance check, and 10-bit ADC ladder chart). |
| [`openscad/centering_washer.scad`](openscad/centering_washer.scad) | Parametric OpenSCAD model for the `15.8 mm OD × 2.0 mm` notched centering washer (PETG/Nylon). |
| [`openscad/sensor_assembly.scad`](openscad/sensor_assembly.scad) | Parametric OpenSCAD full assembly (`view_mode`: `"assembled"`, `"exploded"`, `"coupler_macro"`, `"top_cap"`, `"cross_section"`). |
| [`exports/centering_washer_15.8mm.stl`](exports/centering_washer_15.8mm.stl) | Verified watertight binary STL (`V=1040`, `F=2080`, `Euler=0`, `bad_edges=0`, `15.8 × 15.247 × 2.0 mm`, `296.0 mm³`). |
| [`exports/centering_washer_15.8mm.svg`](exports/centering_washer_15.8mm.svg) | 1:1 print/drill template with `20.0 mm` calibration bar and `3:1` dimensioned detail. |
| [`exports/coupler_clearance_section.svg`](exports/coupler_clearance_section.svg) | `y = 500 mm` cross-section clearance comparison inside `Ø16.5 mm` ID pipe. |
| [`exports/tolerance_audit.json`](exports/tolerance_audit.json) | Generated mesh topology stats and dimensional/electrical audit summary. |
| [`generate_cad_assets.py`](generate_cad_assets.py) | Pure Python (stdlib) generator that rebuilds and verifies the STL, SVGs, and audit JSON. |

## Regenerating Assets

```bash
python3 generate_cad_assets.py
```

## Key Engineering Audit Catches

1. **Hex Coupler Across-Corners is `8.08 mm` (not `7.0 mm`):** A DIN 6334 M4 hex coupling nut measures `7.0 mm` AF (`±3.50 mm`) but `8.08 mm` AC (`±4.04 mm`). Corner-aligned stack with heat-shrink + reed/resistor side-by-side + 24 AWG PVC GND hits `12.68 mm` (`+1.11 mm` radial wall clearance); flat-aligned is `11.60 mm` (`+1.62 mm`). A **round Ø6.0 mm × 10 mm coupler** reduces the stack to `9.80 mm` (`+3.29 mm` margin).
2. **Longitudinal Overlap at `y = 500 mm`:** Nodes 20 (`487.5 mm`) and 21 (`512.5 mm`) hold 14 mm glass reed switches, leaving only `11.0 mm` between glass ends (`494.5–505.5 mm`). A 15 mm coupler + 2 × 2.2 mm jam nuts spans `19.4 mm` (`4.2 mm/side` overlap). Using a `10 mm` coupler with Loctite/solder tack (no jam nuts) leaves `+0.5 mm/side`; wrap the coupler with thin `0.4 mm` heat-shrink regardless.
3. **Top-Cap Rod Tail Shortfall (`20.0 mm`):** With `2 × 500 mm` rods, Node 40 (`987.5 mm`) leaves only `12.5 mm` of rod above it vs `~32.5 mm` needed for a `15 mm` epoxy vapour-seal plug + `4 mm` PVC cap + `2 mm` EPDM gasket + `3 mm` IP65 floor + `8.5 mm` washer/ring-lug/double-nut stack. Couple a **`50 mm` M4 brass anchor stub** at `y = 1,000 mm` to preserve all 40 nodes.
4. **Washer Bore vs Heat-Shrink Sleeves:** `5–6 mm` heat-shrink brings rod OD to `~4.8 mm`, so stop sleeves at the `Ø4.2 mm` bore washers (clamp with jam nuts) or export a `Ø4.9 mm` bore variant from `water_sensor_cad_viewer.html`.
5. **Node 1 vs `0 V` Dead-Zone Collision:** With `40 × 1 kΩ` starting directly at `0 V`, Node 1 reads `0` ADC counts—indistinguishable from an open-circuit reed gap (`1 MΩ` pull-down). Using **`41 × 1 kΩ` resistors** (`1 kΩ` below Node 1 + `1 kΩ` above Node 40) shifts Node 1 to `0.122 V` (~25 counts) and Node 40 to `4.878 V` (~998 counts) at `0.122 mA` (`25.0` counts/step).
