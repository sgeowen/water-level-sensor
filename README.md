# Modular `3 × M2` Brass Rod + Tall 9-Deck Float Water Level Sensor (v4.0)

A zero-PCB, 100% non-magnetic, interlaced reed-switch water tank level sensor engineered for **1.2 m, 2.0 m, and 3.0 m** rainwater tanks using off-the-shelf AliExpress hardware, AS/NZS 1477 pressure PVC, and verified watertight 3D-printable PETG parts (`badEdges = 0`).

### Live Mobile-First 3D CAD Pro Suite (GitHub Pages)
- **Suite Hub:** [index.html](https://sgeowen.github.io/water-level-sensor/)
- **`3 × M2` Brass Truss CAD Pro (`m2-truss-cad.html`):** [Launch Truss Viewer](https://sgeowen.github.io/water-level-sensor/m2-truss-cad.html) · [Single-Reed Exploded Hero Macro](https://sgeowen.github.io/water-level-sensor/m2-truss-cad.html?mode=hero)
- **Tall 9-Deck Float & 3D Magnetic Field Studio (`float-cad.html`):** [Launch Float Studio](https://sgeowen.github.io/water-level-sensor/float-cad.html) · [Snap-Lock 30° Section Cutaway](https://sgeowen.github.io/water-level-sensor/float-cad.html?mode=snap)

---

## Core v4.0 Architecture

### 1. Sensor Spine (`3 × M2` Brass Rods + `2 × 20 mm` AliExpress Nylon Spacers)
- **Triangular Truss:** 3 × M2 brass threaded rods on a `9.5 mm` pitch circle (`8.23 mm` center-to-center; `Ø14.50 mm` washer envelope inside `15 mm` Class 18 PVC `~17.0 mm` ID → `3.23 mm` air gap, zero heat-shrink!).
- **Consistent Spacing with `2 × 20 mm` Nylon Spacers:**
  - Every reed & E24 resistor U-hook is clamped strictly all-metal (`M2 Nut → Washer → U-Hook → Washer → M2 Nut ≈ 4.5 mm`).
  - Between clamps on **Rod 1 (GND)**, slide **`2 × 20.0 mm` unthreaded nylon spacers** (`Ø4.5 OD / ID 2.2 mm`) separated by **1 middle M2 washer (`0.5 mm`)** → **`45.0 mm` exact natural pitch** (`22.5 mm` effective interlaced resolution!).
  - Optional **`50.0 mm` modular toggle** adds `1 × 5.0 mm` nylon spacer per node for exact `5` nodes per `250 mm` rod.
  - On **Rods 2 (ODD)** & **3 (EVEN)**, resistor clamps sit every 2nd reed (`90.0 mm`), bridged by `4 × 20 mm + 1 × 5 mm` spacers + middle washers.
  - **2 Silica Gel Desiccant Packs** sit in the sealed bottom cap on top of an unbolted `8 mm` silicone thermal-float pad.

| Tank Preset | Active Span | Reeds (`45 mm` Pitch) | Effective Res | E24 Pairs / Ch | `20 mm` / `5 mm` Spacers | ESPHome Config |
|---|---|---|---|---|---|---|
| **1.2 m Tank** | `1,260 mm` | **28 reeds** (`14` ODD + `14` EVEN) | `22.5 mm` | `14` | `158` / `26` | [`esphome/tank_1_2m.yaml`](esphome/tank_1_2m.yaml) |
| **2.0 m Tank** | `2,000 mm` | **44 reeds** (`22` ODD + `22` EVEN) | `22.5 mm` | `22` | `254` / `42` | [`esphome/tank_2m.yaml`](esphome/tank_2m.yaml) |
| **3.0 m Tank** | `3,000 mm` | **66 reeds** (`33` ODD + `33` EVEN) | `22.5 mm` | `33` | `386` / `64` | [`esphome/tank_3m.yaml`](esphome/tank_3m.yaml) |

### 2. Hardened 12-Part Tall 9-Deck Sealed PVC Float (`float-cad.html`)
- **Gaussian-Tapered 60° Poka-Yoke Snap-Stack (`[1, 2, 4, 5, 5, 5, 4, 2, 1] mm`):** `27×` N35 disc magnets (`87 mm` exact total magnet stack) hermetically sealed inside an AS/NZS 1477 pressure PVC air pontoon:
  - **DN50 Recommended (`80 mm` Shroud · `176 mm` jacket · `Ø8` N35 = `32.8 g`):** **`+70.9 g`** net lift even at 100% solid PETG; hits the **50/50 Golden Ratio** at `45.0 mm` pitch (`0%` dead, `48%` 1-sw, `52%` 2-sw, `0%` 3-sw across `±15%` AT scatter!).
  - **DN40 Compact (`65 mm` Shroud · `164 mm` jacket · `Ø6` N35 = `18.4 g`):** **`+34.1 g`** net lift even at 100% solid PETG; **`8/8 PASS`** at `45.0 mm` pitch (`0%` dead, `62%` 1-sw, `38%` 2-sw, `0%` 3-sw across `±15%` AT scatter!).
- **Hardened PETG FDM Geometry (`src/float/tallCarrierStl.js`):**
  - Real entry through-slots under every catch housing (`90°/210°/330°`) + solid magnet-retention pads at `60°/180°/300°`.
  - Peak PETG Z-layer cantilever strain **`1.16%` (`base_1mm`) / `1.02%` (`decks 1..8`)** (`< 1.3%` limit); thickened sector-arc turret walls (`0.90/1.20 mm` DN50; `0.81/0.98 mm` DN40); zero supports required.
  - Strictly watertight single-shell manifold STLs (`badEdges = 0`, exact Euler) for both individual parts and full 12-part build plates.

### 3. Dual-Channel Software-Ratiometric ESPHome Firmware (`esphome/`)
- Uses `ESP32 + ADS1115 (0x48)` with `gain: 6.144` (`A0_GND = ODD`, `A1_GND = EVEN`, `A2_GND = VDD Ref`), supporting **both `3.3 V` and external `5.0 V` regulated supplies** with zero supply-drift error.
- Decodes ODD-only, EVEN-only, and dual-reed `22.5 mm` midpoints, persists `last_valid_height_mm`, and flags `Stuck Reed Fault` if non-adjacent switches ever close simultaneously.

---

## Exported Watertight 3D-Printable STLs (`exports/`)
All 6 exported binary STLs are mathematically verified (`badEdges = 0`, exact Euler, positive volume, 0 supports):
- [`exports/tall9deck_dn50_plate.stl`](exports/tall9deck_dn50_plate.stl) — Full 12-part Tall 9-Deck DN50 build plate (`48.6 cm³`, `Euler = -224`)
- [`exports/tall9deck_dn40_plate.stl`](exports/tall9deck_dn40_plate.stl) — Full 12-part Tall 9-Deck DN40 build plate (`29.2 cm³`, `Euler = -170`)
- [`exports/m2_truss_spacer_disc_15.5mm.stl`](exports/m2_truss_spacer_disc_15.5mm.stl) — `Ø15.5 × 2.0 mm` 9.5 mm PCD centering disc (Genus 3, `Euler = -4`)
- [`exports/m2_truss_top_epoxy_collar.stl`](exports/m2_truss_top_epoxy_collar.stl) — Top-cap drill guide & marine-epoxy potting collar (Genus 3, `Euler = -4`)
- [`exports/ip65_esp32_ads1115_tray.stl`](exports/ip65_esp32_ads1115_tray.stl) — Drop-in ESP32 + ADS1115 tray for `85 × 58 mm` IP65 box (`Euler = 0`)
- [`exports/pvc15_floor_stabilizer_foot.stl`](exports/pvc15_floor_stabilizer_foot.stl) — `Ø90 mm` silt-slotted DN15 floor stabilizer foot (`Euler = 0`)

---

## Build & Automated Verification (Zero Third-Party Dependencies)
```bash
npm test
```
Runs `generate_cad_assets.py` → `scripts/build.mjs` (bundles `m2-truss-cad.html`, `float-cad.html`, and both 12-part build plate STLs) → `tests/run_drc_tests.mjs` → `tests/verify_assets.py` (manifold, Euler, bbox, SVG XML, and 3-tank ESPHome parity).
