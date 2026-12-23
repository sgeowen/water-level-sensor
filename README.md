# Brass Rod Water Level Sensor — Mobile-First 3D CAD Pro

Three self-contained interactive Three.js WebGL 3D CAD apps for zero-PCB, non-magnetic brass-rod water tank level sensing — designed **mobile-first** with full touch UX, interactive simulators, spatial/hydrostatic/magnetic DRC analyzers, 4-sheet 2D engineering drawings/DXF studios, dynamic BOM trackers, and **verified watertight 3D-printable STLs**:

- **[Open Mobile-First Architecture Launcher (`index.html`)](https://sgeowen.github.io/water-level-sensor/)**
- **[Sealed PVC Magnetic Float & Buoyancy CAD Pro (`float-cad.html`)](https://sgeowen.github.io/water-level-sensor/float-cad.html)** — includes **[★ Configurable Reed Spacing & Rising-Float Sweep Simulator](https://sgeowen.github.io/water-level-sensor/float-cad.html?tab=reedsim)** (`10–60 mm` pitch incl. **Tall 9-Deck Tapered `50 mm` Puck**, `10–25 AT` reeds, `±15%` AT batch tolerance, Helmholtz `Δy` wide-band 2-ring spacing & 1-tap winning presets) and **[★ 2-Part Permanent Snap-Lock Magnet Carrier Macro](https://sgeowen.github.io/water-level-sensor/float-cad.html?mode=carrier)** (Archimedes balance, 3D Biot-Savart `B_y(y)` plotter, 7-rule Critical Engineering Audit, 4 switchable float mechanisms, and ready-to-slice Part A Base & Part B Lid PETG STLs)
- **[Option 1 (Latest · Mobile-First v3): `3 × M2 (250 mm)` Interlaced Triangular Truss (`m2-truss-cad.html`)](https://sgeowen.github.io/water-level-sensor/m2-truss-cad.html)** — includes **[★ Single-Reed Exploded Hero Macro](https://sgeowen.github.io/water-level-sensor/m2-truss-cad.html?mode=hero)**
- **[Option 2 (Preserved · v2.1): `M4 (500 mm)` Single-Rod 3-Tank System (`water-sensor-cad.html`)](https://sgeowen.github.io/water-level-sensor/water-sensor-cad.html)**

All three single-file apps work directly on **GitHub Pages** and via local double-click (`file://`) with zero server or `npm install` required. All geometry uses strict metric scale (`1 Three.js unit = 1 mm`).

---

## Architecture Options Side-by-Side

| Feature | Option 1: `3 × M2` Interlaced Truss (v3 · Mobile-First) | Option 2: `M4` Single-Rod 3-Tank (v2.1 · Preserved) |
| :--- | :--- | :--- |
| **Spine & Modules** | `3 × M2` brass rods (`250 mm` segments) on `9.5 mm` PCD (`8.23 mm` C-to-C) | `1 × M4` brass rod (`500 mm` segments) + rear `24 AWG` GND wire |
| **Resolution** | **`12.5 mm` effective** (`25.0 mm` physical pitch, ODD/EVEN overlap) | `~4–5%` (`62.5` / `100` / `125 mm` pitch for `1.2 / 2.0 / 3.0 m` tanks) |
| **Insulation** | **Zero heat-shrink needed** (`4.73 mm` washer→rod / `3.23 mm` washer→washer air gap) | `5–6 mm` heat-shrink sleeves + notched centering washers |
| **Electrical** | Dual-channel `A0` (ODD) + `A1` (EVEN), **20-value E24 LUT** (`470 Ω–240 kΩ`), `10 kΩ` PU + `100 nF` filter caps | 3-wire ratiometric `1 kΩ` ladder (`21–25 kΩ`) + `1 MΩ` pull-down |
| **Controller Options** | Arduino Nano (`5V 10-bit`) **or** ESP32 + ADS1115 (`3.3V 16-bit`) switchable in-app | ESP32 + ADS1115 (`3.3V 16-bit`) + ready-to-flash ESPHome YAMLs |
| **Thermal & Moisture** | Rigid top-only epoxy anchor, **unbolted silicone bottom float pad**, **silica gel pack** | Rigid top epoxy anchor + `Ø90 mm` floor stabilizer foot |
| **Specification** | [`SPEC_M2_TRUSS.md`](SPEC_M2_TRUSS.md) | [`SPEC.md`](SPEC.md) |

---

## Mobile-First UX Highlights (`m2-truss-cad.html`)

- **Full-Bleed `100dvh` Touch Viewport:** Portrait-calibrated camera presets frame the full truss and close-up macros cleanly between the compact `48px` top bar and thumb-zone bottom rail.
- **Always-Visible 3-Chip Mini Telemetry:** Decoded `12.5 mm` level & state (`ODD` / `EVEN` / `MIDPOINT` / `FAULT`), `A0` ODD ADC/V, and `A1` EVEN ADC/V stay live even when panels are dismissed.
- **Thumb-Zone Camera Rail + 5-Tab Bottom Sheet:** Tap `Sim`, `Options`, `DRC`, `Drawings`, or `STL/BOM` to slide up the `56dvh` sheet on phones (promotes automatically to a sleek `376px` right-docked inspector on desktop `>= 960px`).
- **Keep Options Built Right In:** Switch `2 / 4 / 5 / 8 × 250 mm` modules, `Arduino Nano 5V` vs `ESP32 + ADS1115 16-bit`, `65 mm / 80 mm / None` outer shroud, `17.0 / 16.5 mm` Class 18 pipe ID, `8 / 10 mm` standoffs, `40 mm` top anchor stub, and live spacer OD/bore tolerances — or hop directly to `M4 v2 ↗` via the top bar.

---

## 11 Watertight, Support-Free 3D-Printable STLs (`exports/` + In-Browser Generators)

### Sealed PVC Float — 2 Modular Print Designs (Permanent Snap-Lock Magnet Carriers)

| STL File | Dimensions | Role | Topology Check |
| :--- | :--- | :--- | :--- |
| [`float_carrier_partA_base_dn40.stl`](exports/float_carrier_partA_base_dn40.stl) | `Ø42.2 × Ø27.0 × 10.4 mm` | **Print Design 1A (Horizontal Seat Base):** 2 stacked horizontal decks (`3 / 6 / 9 / 12` flat `N↑` discs), 6 castle turrets, 3 entombed snap caverns (`0 supports`) | Genus-1, `Euler = 0`, `bad_edges = 0` |
| [`float_carrier_partB_lid_dn40.stl`](exports/float_carrier_partB_lid_dn40.stl) | `Ø42.2 × Ø27.0 × 11.4 mm` | **Print Design 1B (Horizontal Snap Lid · roof-down):** 6 anti-rattle plungers, 3 crown lugs, `90°` Poka-Yoke key & 3 twin-tine split harpoons (`0 supports`) | Genus-1, `Euler = 0`, `bad_edges = 0` |
| [`float_carrier_vert2ring_core_dn40.stl`](exports/float_carrier_vert2ring_core_dn40.stl) | `Ø42.2 × Ø27.0 × 22.0 mm` | **Print Design 2A (Vertical 2-Ring Push-Pull Core):** 12 vertical edge pockets in 2 vertically stacked rings (`Δy = 11 mm`, `R = 15.4 mm`, `+15–24% mT/mag`, `0 supports`) | Genus-1, `Euler = 0`, `bad_edges = 0` |
| [`float_carrier_vert2ring_sleeve_dn40.stl`](exports/float_carrier_vert2ring_sleeve_dn40.stl) | `Ø42.2 × Ø33.6 × 21.0 mm` | **Print Design 2B (Outer Snap-Over Sleeve · top-down):** Seals all 12 vertical pocket mouths flush with 3 permanent bottom split harpoons (`0 supports`) | Genus-1, `Euler = 0`, `bad_edges = 0` |

### 3 × M2 Interlaced Truss (v3)

| STL File | Dimensions | Role | Topology Check |
| :--- | :--- | :--- | :--- |
| [`m2_truss_spacer_disc_15.5mm.stl`](exports/m2_truss_spacer_disc_15.5mm.stl) | `Ø15.5 × 2.0 mm` | Equilateral `9.5 mm` PCD spacer disc (`3 × Ø2.2 mm` bores, `0.30 mm` glide chamfer) | Genus-3, `Euler = -4`, `bad_edges = 0` |
| [`m2_truss_top_epoxy_collar.stl`](exports/m2_truss_top_epoxy_collar.stl) | `Ø24.0 × 14.0 mm` | 3-hole M2 top-cap drill guide & marine-epoxy potting collar with `-Y` pour funnel | Genus-3, `Euler = -4`, `bad_edges = 0` |

### M4 Single-Rod 3-Tank (v2.1)

| STL File | Dimensions | Role | Topology Check |
| :--- | :--- | :--- | :--- |
| [`centering_washer_15.8mm.stl`](exports/centering_washer_15.8mm.stl) | `Ø15.8 × 2.0 mm` | Notched centering disc (`Ø4.2` bore, `5.4 mm` front slot, `2.2 mm` rear notch) | Genus-1, `Euler = 0`, `bad_edges = 0` |
| [`soldering_pitch_jig_140mm.stl`](exports/soldering_pitch_jig_140mm.stl) | `140 × 28 × 12 mm` | Bench soldering fixture indexing `0 / 62.5 / 100 / 125 mm` & flat-locking hex nuts | Genus-0, `Euler = 2`, `bad_edges = 0` |
| [`ip65_esp32_ads1115_tray.stl`](exports/ip65_esp32_ads1115_tray.stl) | `77 × 50 × 8.5 mm` | Drop-in IP65 internal sled for ESP32 + ADS1115 + JST-XH clear of M4 anchor | Genus-1, `Euler = 0`, `bad_edges = 0` |
| [`pvc15_floor_stabilizer_foot.stl`](exports/pvc15_floor_stabilizer_foot.stl) | `Ø90 × 28 mm` | Anti-sway floor foot over DN15 PVC bottom cap with 4× `8 mm` silt-flush slots | Genus-1, `Euler = 0`, `bad_edges = 0` |
| [`top_cap_epoxy_potting_collar.stl`](exports/top_cap_epoxy_potting_collar.stl) | `Ø24 × 14 mm` | M4 + wire-port drill guide & 15 mm marine-epoxy potting collar | Genus-2, `Euler = -2`, `bad_edges = 0` |

---

## Developing, Building & Running Tests

Zero third-party packages — runs on built-in Node.js 22+ and Python 3.12 stdlib:

```bash
# Regenerate all 7 STLs + 5 SVGs, bundle ALL 3 CAD apps, and run full DRC/sim/float/parity tests
npm test

# Rebuild single-file CAD bundles (water-sensor-cad.html, m2-truss-cad.html & float-cad.html)
npm run build
```

---

## Project Structure

```text
├── index.html                          # Mobile-first multi-option launcher (GitHub Pages root)
├── float-cad.html                      # Built Sealed PVC Magnetic Float & Buoyancy CAD Pro
├── m2-truss-cad.html                   # Built 3×M2 Interlaced Truss Mobile-First 3D CAD Pro (v3 + Hero)
├── water-sensor-cad.html               # Built M4 Single-Rod 3-Tank 3D CAD Pro (v2.1)
├── SPEC_M2_TRUSS.md                    # Complete 3×M2 specification, E24 LUT & 5 pre-build checks
├── SPEC.md                             # Complete M4 v2 3-tank specification & consolidated BOM
├── scripts/build.mjs                   # Zero-dependency bundler building all 3 self-contained HTML apps
├── styles/
│   ├── m2-mobile.css                   # Mobile-first full-bleed + bottom-sheet CSS (v3 + Float Studio)
│   └── cad.css                         # Desktop/tablet dark industrial CAD CSS (v2.1)
├── src/
│   ├── float/                          # Sealed PVC Float & Buoyancy ES modules (physics, STL, BOM, scene, controls, main)
│   ├── m2/                             # 3×M2 Truss & Single-Reed Hero ES modules (constants, state, STL, PBR, scene, hero, camera, sim, DRC, drawings, BOM, controls, main)
│   └── {main,template.html,config,state,three,scene,analysis,simulation,drawings,bom,ui}/  # M4 v2.1 ES modules
├── openscad/                           # Parametric OpenSCAD models for both M2 truss & M4 assemblies
├── exports/                            # All 7 verified watertight binary STLs, 5 SVGs & tolerance_audit.json
├── esphome/                            # Shared ESPHome package + 3 per-tank YAML configs
├── generate_cad_assets.py              # Pure Python stdlib STL/SVG generator & manifold verifier
└── tests/                              # Automated Node.js DRC/sim/float/bundle tests & Python STL/ESPHome checks
```
