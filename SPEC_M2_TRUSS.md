# Technical Specification v4.0: `3 × M2` Brass Rod + `2 × 20 mm` Nylon Spacer Water Level Sensor & Tall 9-Deck Sealed Float

## 1. System Overview
A zero-PCB, non-magnetic, interlaced dual-channel reed-switch water tank level sensor designed for **1.2 m, 2.0 m, and 3.0 m** tanks. Three M2 brass threaded rods form a rigid equilateral triangular truss (`9.5 mm` PCD) inside a hermetically sealed `15 mm` Class 18 AS/NZS 1477 pressure PVC pipe (`Ø21.3 OD / ~17.0 ID`).

Consistent node pitch is achieved cheaply with **off-the-shelf AliExpress unthreaded M2 nylon spacers (`2 × 20.0 mm` separated by a middle M2 washer)** sitting loosely between all-metal brass electrical clamps (`45.0 mm` natural pitch → `22.5 mm` effective interlaced resolution). An external **Hardened 12-Part Tall 9-Deck Tapered Sealed PVC Air Pontoon** slides along the outside of the `15 mm` pipe, delivering `0%` dead zones and `0%` 3-switch collisions across `±15%` reed AT scatter.

## 2. Mechanical Stack-Up (`3 × M2` + `2 × 20 mm` Nylon Spacers)
| Parameter | Specification | Notes |
|---|---|---|
| Spine Rods | `3 × M2` Brass Threaded Rod (`0.4 mm` pitch) | `500 mm` (fewer joints) or `250 mm` modular stock; 100% non-magnetic. |
| Triangular Layout | Equilateral triangle on `9.5 mm` PCD | `8.23 mm` C-to-C · `Ø14.50 mm` washer envelope (`+2.50 mm` clearance in `Ø17.0` ID). |
| Electrical Clamps | All-metal: `M2 Nut → Washer → U-Hook → Washer → M2 Nut` | `~4.50 mm` stack height; nylon spacers are NEVER clamped inside electrical contact! |
| **Default Pitch (`45.0 mm`)** | `2 × 20.0 mm` nylon spacers (`Ø4.5 OD / ID 2.2`) + `0.5 mm` M2 middle washer + `4.5 mm` clamp | **Hits 50/50 Golden Ratio on Tall 9-Deck DN50 Float (`22.5 mm` effective res)!** Trim 1 spacer (`~10 mm`) at each brass rod coupler. |
| **Modular Pitch (`50.0 mm`)** | Add `1 × 5.0 mm` nylon spacer per GND node | Exact `5` symmetric nodes per `250 mm` rod (`25.0 mm` effective res). |
| Rod 2 (ODD) & Rod 3 (EVEN) | Resistor clamps sit every 2nd node (`90.0 mm` @ `45 mm` pitch) | Bridged by `4 × 20.0 mm` + `1 × 5.0 mm` nylon spacers + middle washers. |
| Centering Discs | `Ø15.5 × 2.0 mm` 3D-printed PETG (`m2_truss_spacer_disc_15.5mm.stl`) | Genus 3 (`Euler = -4`), `3 × Ø2.2 mm` holes on `9.5 mm` PCD, every `~5` nodes (`~225 mm`). |
| Moisture & Thermal Guard | Top-anchored only; bottom floats on `8 mm` silicone pad + `2×` silica gel packs | Absorbs `~1.53 mm/m` PVC expansion (`30 °C` swing) and keeps nylon & high-Z E24 resistors dry. |

## 3. Hardened 12-Part Tall 9-Deck Tapered Float Carrier (`src/float/tallCarrierStl.js`)
- **Gaussian Taper Profile:** 9 interlocking snap-stack decks in a **60° Poka-Yoke helix** carrying `3` axial `N↑` N35 magnets per deck: `TAPER = [1, 2, 4, 5, 5, 5, 4, 2, 1] mm` (`27` magnets, exact **`87 mm`** total magnet height).
- **Hardened FDM Geometry (0 Supports, `badEdges = 0`):**
  - Real entry through-slots under every catch housing (`90°/210°/330°`) + solid magnet-retention pads at `60°/180°/300°`.
  - Cantilever snap barbs (`t = 1.05 mm`, undercut `δ = 0.42 mm`, `baseH = 6.50 mm`): peak PETG Z-layer strain **`1.16%` (`base_1mm`) / `1.02%` (`decks 1..8`)** (`< 1.3%` delamination limit).
  - **DN50 (`80 mm` Shroud · Recommended):** `176 mm` outer DN50 jacket, `Ø8` N35 (`32.8 g`), `48.6 cm³` (`61.8 g` solid PETG), **`+70.9 g`** net lift, `0.90/1.20 mm` turret walls, `48% 1-sw / 52% 2-sw` @ `45.0 mm` (`±15%` AT robust).
  - **DN40 (`65 mm` Shroud · Compact):** `164 mm` outer DN40 jacket, `Ø6` N35 (`18.4 g`), `29.2 cm³` (`37.1 g` solid PETG), **`+34.1 g`** net lift, `0.81/0.98 mm` turret walls, `62% 1-sw / 38% 2-sw` @ `45.0 mm` (`±15%` AT robust).

## 4. 3-Tank Electrical & ESPHome Configuration (`45.0 mm` Pitch)
- **Top IP65 Box:** `ESP32 + ADS1115 (0x48)` reading `A0 = Rod 2 (ODD)`, `A1 = Rod 3 (EVEN)`, `A2 = VDD Ref` (`gain: 6.144` supports both `3.3 V` and external `5.0 V` power). `10 kΩ 1%` pull-ups + `100 nF` ceramic filter caps on both A0 and A1.
- **Tank 1 (`1.2 m` / `1,260 mm`, `28` reeds / `14` pairs):** `360, 1200, 2200, 3300, 4700, 6200, 8200, 11000, 15000, 20000, 30000, 43000, 82000, 240000 Ω`.
- **Tank 2 (`2.0 m` / `2,000 mm`, `44` reeds / `22` pairs):** `360, 910, 1500, 2000, 2700, 3300, 4300, 5100, 6200, 7500, 9100, 11000, 13000, 16000, 18000, 22000, 27000, 36000, 47000, 68000, 110000, 240000 Ω`.
- **Tank 3 (`3.0 m` / `3,000 mm`, `66` reeds / `33` pairs):** `360, 680, 1000, 1300, 1800, 2200, 2700, 3000, 3600, 4300, 4700, 5600, 6200, 6800, 8200, 9100, 10000, 11000, 13000, 15000, 16000, 18000, 20000, 24000, 27000, 30000, 36000, 43000, 56000, 68000, 91000, 130000, 240000 Ω`.
