# Modular M4 Brass Rod & Axial Resistor Water Level Sensor (v2)

Parametric CAD models, watertight 3D-printable centering washer STL, 1:1 printable SVG templates, ESPHome YAML configs, tolerance audit script, and a standalone interactive 3D CAD viewer for a **3-tank (`~1.2 m`, `~2.0 m`, `~3.0 m`)** modular reed-switch water level sensor system (~4–5% steps, **ESP32 + ADS1115 16-bit I2C + Home Assistant**).

See [`SPEC.md`](SPEC.md) for the full v2 specification, design rationale, and consolidated 3-tank BOM.

## 3-Tank Summary

| Tank | Segments (`500 mm`) | Pitch | Nodes | Resistors (`1 kΩ`, 1%) | Top Tail | Coupler Margin |
|---|---|---|---|---|---|---|
| **~1.2 m** | `3` (cut top to `1,260 mm`) | `62.5 mm` | `20` | `21` (`21 kΩ`) | `41.25 mm` | `+14.6 mm/side` |
| **~2.0 m** | `4` (`2,000 mm`) | `100.0 mm` | `20` | `21` (`21 kΩ`) | `50.0 mm` | `+33.3 mm/side` |
| **~3.0 m** | `6` (`3,000 mm`) | `125.0 mm` | `24` | `25` (`25 kΩ`) | `62.5 mm` | `+45.8 mm/side` |

## Key Mechanical & Electrical Choices

- **Hex `7 mm` AF brass couplers + thin DIN 439 jam nuts** (zero longitudinal reed overlap across all 3 tanks).
- **Option 1 reed attachment:** M4 brass solder tags clamped between twin thin M4 brass jam nuts at every node (flat-aligned → `11.60 mm` stack, `+1.62 mm` min radial wall clearance inside `Ø16.5 mm` ID).
- **No outer shroud** on sheltered/indoor/potable tanks (15 mm Class 18 PVC + ring float only; flat floor locator cap advised on `3.0 m` pipe).
- **Wired ESP32 + ADS1115 (`3.3 V`, `A0 = SIG`, `A1 = VDD`):** Software-ratiometric 16-bit readout (`~1,056–1,257` counts/step), exact `1 MΩ` pull-down loading compensation, `100 nF` filter cap, **no PC817 / no level shifter**, persistent last-valid step across dead-zones & power cycles.

## Contents

| Path | Description |
|---|---|
| [`SPEC.md`](SPEC.md) | Full v2 technical specification & consolidated 3-tank BOM. |
| [`esphome/`](esphome/) | Reusable ESPHome package (`water_tank_common.yaml`) + `tank_1_2m.yaml`, `tank_2m.yaml`, `tank_3m.yaml`, `secrets.yaml.example`. |
| [`water_sensor_cad_viewer.html`](water_sensor_cad_viewer.html) | Standalone interactive CAD workbench with 3-tank presets (`1.2 m / 2.0 m / 3.0 m`), Option 1 solder tags/jam nuts, washer STL/SVG/SCAD exporter, top-cap anchor, exploded view, clearance checker, and ADS1115 ratio chart. |
| [`openscad/centering_washer.scad`](openscad/centering_washer.scad) | Parametric OpenSCAD model for the `15.8 mm OD × 2.0 mm` notched centering washer (PETG/Nylon). |
| [`openscad/sensor_assembly.scad`](openscad/sensor_assembly.scad) | Parametric OpenSCAD assembly supporting `tank_preset = "1.2m" | "2.0m" | "3.0m"`, hex couplers, Option 1 solder tags & twin jam nuts, and optional shroud. |
| [`exports/centering_washer_15.8mm.stl`](exports/centering_washer_15.8mm.stl) | Verified watertight binary STL (`V=1040`, `F=2080`, `Euler=0`, `bad_edges=0`, `15.8 × 15.247 × 2.0 mm`). |
| [`exports/centering_washer_15.8mm.svg`](exports/centering_washer_15.8mm.svg) | 1:1 print/drill template with `20.0 mm` calibration bar and `3:1` detail. |
| [`exports/coupler_clearance_section.svg`](exports/coupler_clearance_section.svg) | `y = 500 mm` cross-section clearance comparison inside `Ø16.5 mm` ID pipe. |
| [`exports/tolerance_audit.json`](exports/tolerance_audit.json) | Generated mesh stats & 3-tank dimensional/electrical audit summary. |
| [`generate_cad_assets.py`](generate_cad_assets.py) | Pure Python (stdlib) generator that rebuilds and verifies the STL, SVGs, and audit JSON. |

## Regenerating Assets

```bash
python3 generate_cad_assets.py
```

## Flashing ESPHome

Copy `esphome/secrets.yaml.example` to `esphome/secrets.yaml`, set Wi-Fi/API/OTA keys (and optional `tank_capacity_l`), then run:

```bash
esphome run esphome/tank_2m.yaml
```
