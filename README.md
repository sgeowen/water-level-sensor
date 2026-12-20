# Modular M4 Brass Rod & Axial Resistor Water Level Sensor — 3D CAD Pro

High-fidelity Three.js WebGL 3D CAD Pro viewer, 1D float/magnet/ADS1115 16-bit ratiometric simulator, spatial & electrical DRC analyzer, 4-sheet 2D parametric engineering drawings studio (SVG / AutoCAD R12 DXF / 1:1 PDF / Cut-List CSV), persistent BOM tracker, 5 watertight 3D-printable hardware & workshop jig STLs, and Home Assistant ESPHome firmware for a **3-tank (`~1.2 m`, `~2.0 m`, `~3.0 m`)** zero-PCB water level sensor system.

- **[Launch Live 3D CAD Pro Viewer (`water-sensor-cad.html`)](https://sgeowen.github.io/water-level-sensor/water-sensor-cad.html)**
- **Works everywhere:** `water-sensor-cad.html` is bundled as a single self-contained HTML file from modular ES modules under `src/` — opens directly on **GitHub Pages** and via local **double-click (`file://`)** with zero server or `npm install` required.
- **Units:** Strict metric (`1 Three.js unit = 1 mm`). See [`SPEC.md`](SPEC.md) for the complete technical specification and consolidated 3-tank BOM.

---

## 3-Tank System Summary (~4–5% Resolution)

| Tank | 500 mm Brass Rods | Node Pitch | Active Reeds | `1 kΩ` (1%) Resistors | DIN 439 Jam Nuts | Top Rod Tail | Coupler Margin | ADS1115 Step @ 3.3 V |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Tank 1 (~1.2 m)** | `3` (trim top to `1,260 mm`) | `62.5 mm` | `20` | `21` (`21 kΩ`) | `47` | `41.25 mm` | `+14.6 mm/side` | `157.1 mV` (~`1,257` cts) |
| **Tank 2 (~2.0 m)** | `4` (`2,000 mm`) | `100.0 mm` | `20` | `21` (`21 kΩ`) | `49` | `50.00 mm` | `+33.3 mm/side` | `157.1 mV` (~`1,257` cts) |
| **Tank 3 (~3.0 m)** | `6` (`3,000 mm`) | `125.0 mm` | `24` | `25` (`25 kΩ`) | `61` | `62.50 mm` | `+45.8 mm/side` | `132.0 mV` (~`1,056` cts) |
| **3-Tank Totals** | **`13` rods** (order 15) | — | **`64`** (100-pk) | **`67`** (100-pk) | **`157`** (200-pk) | No stub needed | Zero overlap | `> 1,050` cts/step |

---

## Key Features

- **High-Fidelity Three.js PBR 3D Assembly:** `RoomEnvironment` studio IBL, ACES Filmic tone mapping, 2K PCF soft shadows, procedural M4 helical thread & 5-band `1 kΩ` metal-film resistor textures, cutaway AS/NZS 1477 `15 mm` Class 18 PVC pipe, animated internal reed-switch blades & magnetic flux ring, amber marine-epoxy vapour seal, translucent `85 × 58 mm` IP65 enclosure with `ESP32 + ADS1115` carrier tray, X/Y section clipping planes, and lazy `GTAO + Bloom` PostFX.
- **1D Float, Magnetic Hysteresis & ADS1115 Simulator:** Continuous auto-cycle or node-stepping with `±9.5 / ±12.0 mm` magnetic hysteresis, deterministic `±1%` resistor tolerance & `1 MΩ` pull-down loading, exact `esphome/water_tank_common.yaml` matching logic, and fault injection (`VDD 3.05V`, `±Tol Skew`, `Power Cycle`, `Open GND`).
- **Spatial & Electrical DRC Analyzer:** Live 5-rule verification (`Ø16.5 mm` radial stack vs hex nut rotation `0°` flat / `30°` corner, `y = 500 mm` coupler-to-reed glass clearance, washer fit & web thickness, top-cap rod tail budget, and ADS1115 tolerance window) with click-to-focus 3D beacons.
- **4-Sheet 2D Engineering Drawings Studio:** Live-synced **SVG**, **AutoCAD R12 DXF**, **1:1 Printable A4 PDF**, and **Cut-List & Node-Table CSV** across 4 sheets (3-Tank General Assembly, `y = 500` Coupler & Radial Cross-Section, 1:1 Fabrication/Drill Templates, and ESP32 + ADS1115 Ratiometric Schematic & Ratio Table).
- **5 Watertight, Support-Free 3D-Printable STLs (`exports/` + In-Browser Generator):**

| STL File | Dimensions | Role | Mesh Check |
| :--- | :--- | :--- | :--- |
| [`centering_washer_15.8mm.stl`](exports/centering_washer_15.8mm.stl) | `Ø15.8 × 2.0 mm` | Notched centering disc (`Ø4.2` bore, `5.4 mm` front slot, `2.2 mm` rear notch, `0.3 mm` glide chamfers) | `Euler = 0`, `bad_edges = 0` |
| [`soldering_pitch_jig_140mm.stl`](exports/soldering_pitch_jig_140mm.stl) | `140 × 28 × 12 mm` | Bench soldering fixture indexing `0 / 62.5 / 100 / 125 mm` and locking hex DIN 439 jam nuts flat-aligned | `Euler = 2`, `bad_edges = 0` |
| [`ip65_esp32_ads1115_tray.stl`](exports/ip65_esp32_ads1115_tray.stl) | `77 × 50 × 8.5 mm` | Drop-in IP65 internal sled holding ESP32 (antenna at `+X`), ADS1115, JST-XH, and `1 MΩ / 100 nF` clear of M4 anchor | `Euler = 0`, `bad_edges = 0` |
| [`pvc15_floor_stabilizer_foot.stl`](exports/pvc15_floor_stabilizer_foot.stl) | `Ø90 × 28 mm` | Anti-sway floor foot over DN15 PVC bottom cap (`Ø27.6` socket) with 4× `8 mm` radial silt-flush slots | `Euler = 0`, `bad_edges = 0` |
| [`top_cap_epoxy_potting_collar.stl`](exports/top_cap_epoxy_potting_collar.stl) | `Ø24 × 14 mm` | Print-bed-ready concentric M4 (`Ø4.2`) + wire-port (`Ø3.3 @ +5.5`) drill guide & 15 mm epoxy potting collar | `Euler = -2`, `bad_edges = 0` |

---

## Developing, Building & Running Tests

No `npm install` is required — everything runs on built-in Node.js 22+ and Python 3.12 stdlib:

```bash
# Regenerate all 5 STLs + SVGs, bundle water-sensor-cad.html, and run full DRC/parity tests
npm test

# Rebuild single-file 3D CAD viewer only
npm run build
```

### Keyboard Controls

| Input | Action |
| :--- | :--- |
| **Left-drag / Scroll** | Orbit / Zoom 3D camera |
| **W / A / S / D** | Pan camera (`Shift` for 3× speed) |
| **Q / E** | Zoom out / Zoom in |
| **1 / 2 / 3** | Switch active tank preset (`1.2 m` / `2.0 m` / `3.0 m`) |
| **F** | Toggle 1D Float & ADS1115 Simulator HUD |
| **D** | Open 2D Engineering Drawings / DXF Studio |
| **B** | Open Persistent BOM Tracker |
| **J** | Fly camera to 5-part Workshop Jigs Showcase Bench |
| **P** | Toggle lazy GPU PostFX (`GTAO + Bloom`) |
| **Esc** | Close open modal |

---

## Flashing Home Assistant (ESPHome)

Copy [`esphome/secrets.yaml.example`](esphome/secrets.yaml.example) to `esphome/secrets.yaml` (git-ignored), fill in Wi-Fi / API / OTA credentials (and optional `tank_capacity_l`), then flash each controller:

```bash
esphome run esphome/tank_1_2m.yaml
esphome run esphome/tank_2m.yaml
esphome run esphome/tank_3m.yaml
```

---

## Project Structure

```text
├── water-sensor-cad.html               # Self-contained built 3D CAD Pro app (GitHub Pages + file://)
├── index.html                          # GitHub Pages root redirect to water-sensor-cad.html
├── SPEC.md                             # Full v2 technical specification & consolidated 3-tank BOM
├── package.json                        # Zero-dependency build & test scripts
├── scripts/build.mjs                   # Topological ES module + CSS single-file bundler
├── styles/cad.css                      # Responsive dark industrial CAD stylesheet + 1:1 print media
├── src/
│   ├── template.html                   # Source HTML shell with Three.js 0.160.0 import map
│   ├── main.js                         # Three.js studio setup, demand render loop, window.__WATER_CAD__
│   ├── config/constants.js             # Locked metric dimensions, 3-tank presets & ADS1115 constants
│   ├── state/appState.js               # Reactive UI, simulator, clipping & scene context
│   ├── three/                          # Procedural PBR textures, physical materials, camera & lazy PostFX
│   ├── scene/                          # Spine, PVC/float, IP65 ESP32 top box, jigs bench, dims & STL exporter
│   ├── analysis/clashCheck.js          # 5-rule spatial & electrical DRC analyzer
│   ├── simulation/sensorSim.js         # 1D reed hysteresis, ADS1115 solver & ESPHome parity matcher
│   ├── drawings/drawingsStudio.js      # 4-sheet SVG / AutoCAD R12 DXF / 1:1 PDF / Cut-List CSV studio
│   ├── bom/bomTracker.js               # 18-line persistent BOM tracker & CSV exporter
│   └── ui/controls.js                  # DOM controls, modals & keyboard navigation
├── esphome/                            # Shared ESPHome package + 3 per-tank YAML configs
├── openscad/                           # Parametric OpenSCAD sources (washer, jigs & full assembly)
├── exports/                            # 5 verified watertight binary STLs, 3 blueprint SVGs & audit JSON
├── generate_cad_assets.py              # Pure Python stdlib STL/SVG generator & manifold verifier
├── tests/                              # Automated Node.js DRC tests & Python STL/ESPHome parity checks
├── docs/ARCHITECTURE.md                # Coordinate system, bundler & topology invariants
└── .github/workflows/ci.yml            # GitHub Actions CI running `npm test`
```
