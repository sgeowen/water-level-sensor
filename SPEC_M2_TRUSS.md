# Technical Specification: 3 × M2 (250 mm) Interlaced Brass Rod Water Level Sensor (v3)

> **Interactive Mobile-First 3D CAD Viewer:** [`m2-truss-cad.html`](https://sgeowen.github.io/water-level-sensor/m2-truss-cad.html)
> **Alternative Single-Rod M4 3-Tank Architecture (Preserved):** [`SPEC.md`](SPEC.md) · [`water-sensor-cad.html`](https://sgeowen.github.io/water-level-sensor/water-sensor-cad.html)

---

## 1. System Overview

A zero-PCB, non-magnetic, interlaced reed-switch water tank level sensor built from **250 mm M2 brass threaded rods** arranged in a rigid equilateral triangular truss inside a sealed **15 mm AS/NZS 1477 Class 18 pressure PVC pipe**. An external toroidal magnetic ring float slides along the outside of the 15 mm pipe, protected by an optional perforated **65 mm or 80 mm outer PVC shroud**.

Interlacing **ODD** (`Rod 2 → A0`) and **EVEN** (`Rod 3 → A1`) channels onto separate ADC pins places same-channel reeds `50.0 mm` apart (eliminating parallel-resistor collisions), doubles ADC margin, and delivers **12.5 mm effective resolution** from a **25.0 mm physical reed pitch** via simultaneous overlap detection.

---

## 2. Mechanical & Modularity Specs (250 mm M2 Truss)

| Parameter | Specification | Notes |
| :--- | :--- | :--- |
| **Spine Rods** | `3 × M2` Brass Threaded Rod (`0.4 mm` pitch) | 100% non-magnetic; zero float drag or latching. |
| **Module Length** | `250.0 mm` per segment | Default `4 modules = 1,000 mm` (12 rods). Configurable for `2 / 4 / 5 / 8` modules. |
| **Segment Couplers** | M2 Female-Female Round Brass Standoffs (`Ø4.0 mm × 8–10 mm`) | 3 per `250 mm` joint (`9` for 1 m + `3` for optional `40 mm` top anchor stub). |
| **Triangular Layout** | Equilateral triangle on `9.50 mm` pitch circle (`R = 4.75 mm`) | `8.23 mm` center-to-center between rods (`90°`, `210°`, `330°`). |
| **Outer Envelope** | `Ø14.50 mm` max diameter (with `Ø5.0 mm` M2 washers) | Slides cleanly inside 15 mm Class 18 PVC (`~17.0 mm` nom / `16.5 mm` min ID) with `2.50 mm` / `2.00 mm` clearance. |
| **Electrical Air Gaps** | `4.73 mm` (washer→rod) / `3.23 mm` (washer→washer) | Zero risk of shorting; **no heat-shrink insulation required**. |
| **Node Pitch** | `25.0 mm` physical (`12.5 mm` effective via overlap) | 10 nodes per `250 mm` module (`12.5, 37.5 … 237.5 mm`). |
| **Spacer Discs (STL)** | `Ø15.5 mm OD × 2.0 mm` PETG/Nylon disc (`3 × Ø2.2 mm` bores) | Placed every `125 mm` and directly above/below each `250 mm` standoff (`0.30 mm` chamfer; `1.90 mm` outer rim wall). |
| **Top-Cap Anchor (STL)** | `40 mm` M2 top stub + `Ø24 × 14 mm` Epoxy Collar + `15 mm` marine-epoxy plug | Rigid top-only anchor via 3 × M2 ring lugs & double lock nuts inside `85 × 58 mm` IP65 box. |
| **Bottom Thermal Float** | Unbolted silicone/closed-cell foam pad (`8 mm`) + 1–2 Silica Gel packs | Accommodates ~`1.2 mm/m` PVC-vs-brass summer expansion without bowing the M2 rods. |

### Assembly Workflow (Centered Vertical Stack · Clamp First, Solder Center)

1. **Degrease & Pre-Nut:** Wipe M2 brass rods and washers with IPA. Zip M2 brass hex nuts (`4.0 mm` AF) to pitch using a cordless drill with a rubber sanding drum mandrel.
2. **Rod 1 (GND — Lower Y Clamps):** Form a flat 180° U-hook on the bottom lead of each glass reed switch and clamp at the **lower Y position (`y_node - 8.2 mm`)**: `Nut → Ø5.0 Washer → U-Hook → Ø5.0 Washer → Nut`, with the reed standing **strictly vertical and centered on `(0, 0)`** (`+1.25 mm` radial air gap to all three washers).
3. **Rod 2 (ODD) & Rod 3 (EVEN — Higher Y Clamps):** Clamp the top lead of the 5 odd E24 resistors on Rod 2 and 5 even E24 resistors on Rod 3 at the **higher Y position (`y_node + 9.0 mm`, `+17.2 mm` above the reed clamp nuts)** so each resistor hangs **strictly vertical and centered on `(0, 0)`** coaxially above its reed switch (`+1.10 mm` radial air gap).
4. **Assemble Truss & Solder Center:** Slide all three rods through the `Ø15.5 mm` PETG spacer discs so each vertical reed top lead and vertical resistor bottom lead meet cleanly along the center axis `(0, 0)`. Apply a 1-second open-air center solder tack and trim tails flush.
5. **Lock & Bench Test:** Dab nail polish or Loctite 222 on the outside face of each outer nut. Slide the ring float over Module 1 inside scrap 15 mm PVC to verify crisp ODD/EVEN overlap before building Modules 2–4.

---

## 3. Electrical Architecture & 20-Value E24 Lookup Table

- **Rod 1 (GND):** Shared ground bus to controller `GND`.
- **Rod 2 (ODD):** Connects to `A0` with one `10 kΩ (1%)` pull-up resistor to `+Vdd` and one `100 nF` ceramic filter capacitor to `GND` inside the top IP65 box.
- **Rod 3 (EVEN):** Connects to `A1` with one `10 kΩ (1%)` pull-up resistor to `+Vdd` and one `100 nF` ceramic filter capacitor to `GND` inside the top IP65 box.
- **Controller Options:**
  - **Default (Spec):** **Arduino Nano** (`5.0 V`, 10-bit ADC `0–1023`, I2C slave on `A4/A5`, minimum E24 step gap = `38` ADC counts).
  - **Wi-Fi / High-Resolution Option:** **ESP32 + ADS1115** (`3.3 V`, 16-bit I2C ADC `0x48` at PGA `±4.096 V`, recommended when extending beyond 4 modules / 20 steps per channel).

### Interlaced 12.5 mm Decoding Logic

- `A0 = Step k`, `A1 = Open (>1005)` → **ODD height** (`2k - 1`), `y = 50k - 37.5 mm`
- `A0 = Step k`, `A1 = Step k` → **Exact 12.5 mm midpoint** between Odd `k` and Even `k`
- `A0 = Open (>1005)`, `A1 = Step k` → **EVEN height** (`2k`), `y = 50k - 12.5 mm`
- `A0 = Step k+1`, `A1 = Step k` → **Exact 12.5 mm midpoint** between Even `k` and Odd `k+1`
- `|Step(A0) - Step(A1)| > 1` (or non-adjacent pair) → **Stuck-Reed Fault Flag**

### 20-Value E24 Resistor Table (Duplicate Identically on ODD and EVEN)

*(Calculated for $R_{\text{pu}} = 10\text{ k}\Omega$, 5.0 V 10-bit ADC `0–1023`; minimum step gap = `38` ADC counts; max $Z_{\text{src}} = 9.60\text{ k}\Omega$ at Step 20)*

| Step ($k$) | ODD Height (mm) | EVEN Height (mm) | E24 Resistor ($R_k$, 1%) | Expected Voltage (V) | Expected 10-Bit ADC | $Z_{\text{src}}$ ($\text{k}\Omega$) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| 1 | 12.5 | 37.5 | `470 Ω` | `0.22 V` | `46` | `0.45` |
| 2 | 62.5 | 87.5 | `1.0 kΩ` | `0.45 V` | `93` | `0.91` |
| 3 | 112.5 | 137.5 | `1.6 kΩ` | `0.69 V` | `141` | `1.38` |
| 4 | 162.5 | 187.5 | `2.2 kΩ` | `0.90 V` | `184` | `1.80` |
| 5 | 212.5 | 237.5 | `3.0 kΩ` | `1.15 V` | `236` | `2.31` |
| 6 | 262.5 | 287.5 | `3.9 kΩ` | `1.40 V` | `287` | `2.81` |
| 7 | 312.5 | 337.5 | `5.1 kΩ` | `1.69 V` | `346` (`345` spec) | `3.38` |
| 8 | 362.5 | 387.5 | `6.2 kΩ` | `1.91 V` | `392` | `3.83` |
| 9 | 412.5 | 437.5 | `7.5 kΩ` | `2.14 V` | `438` | `4.29` |
| 10 | 462.5 | 487.5 | `9.1 kΩ` | `2.38 V` | `487` | `4.76` |
| 11 | 512.5 | 537.5 | `11 kΩ` | `2.62 V` | `536` | `5.24` |
| 12 | 562.5 | 587.5 | `13 kΩ` | `2.83 V` | `578` | `5.65` |
| 13 | 612.5 | 637.5 | `16 kΩ` | `3.08 V` | `630` | `6.15` |
| 14 | 662.5 | 687.5 | `20 kΩ` | `3.33 V` | `682` | `6.67` |
| 15 | 712.5 | 737.5 | `27 kΩ` | `3.65 V` | `747` | `7.30` |
| 16 | 762.5 | 787.5 | `36 kΩ` | `3.91 V` | `801` | `7.83` |
| 17 | 812.5 | 837.5 | `51 kΩ` | `4.18 V` | `855` | `8.36` |
| 18 | 862.5 | 887.5 | `75 kΩ` | `4.41 V` | `903` | `8.82` |
| 19 | 912.5 | 937.5 | `120 kΩ` | `4.62 V` | `944` | `9.23` |
| 20 | 962.5 | 987.5 | `240 kΩ` | `4.80 V` | `982` | `9.60` |

---

## 4. Five Final Pre-Build Checks

1. **Drop a silica gel packet in the bottom:** At `120–240 kΩ`, even minor internal condensation can create leakage paths that skew top-end ADC readings. Drop 1–2 small desiccant packs into the pipe before solvent-welding the bottom cap.
2. **Anchor the truss at the top only (let the bottom float):** PVC expands roughly `3×` more than brass (`~1.2 mm/m` over a `30 °C` swing). Bolt the three M2 rods rigidly at the top IP65 cap and let the bottom rest freely on an `8 mm` silicone/foam pad inside the bottom cap.
3. **Add `100 nF` filter caps on `A0` and `A1`:** Stabilizes the ATmega328P sample-and-hold capacitor at Step 20 (`9.60 kΩ` source impedance) and rejects EMI picked up by the 1 m brass rods.
4. **Degrease brass & threadlock outer nuts:** Wipe rods and washers with IPA before clamping, snug with a `4 mm` nut driver, and dab nail polish or Loctite 222 on the outside face of the outer nut.
5. **Test magnet polarity on Module 1 first:** Slide your magnetic ring float over the first completed `250 mm` section inside scrap 15 mm PVC to verify crisp ODD/EVEN overlap and zero dead spots before assembling Modules 2–4.

---

## 5. Watertight 3D-Printable M2 Assets

| File | Dimensions | Topology Verification | Print Settings |
| :--- | :--- | :--- | :--- |
| [`exports/m2_truss_spacer_disc_15.5mm.stl`](exports/m2_truss_spacer_disc_15.5mm.stl) | `Ø15.5 × 2.0 mm`, `9.5 mm` PCD, `3 × Ø2.2 mm` bores, `0.30 mm` chamfer | Genus-3, `Euler = -4`, `bad_edges = 0` | PETG/Nylon, flat, 0 supports, 100% infill |
| [`exports/m2_truss_top_epoxy_collar.stl`](exports/m2_truss_top_epoxy_collar.stl) | `Ø24.0 × 14.0 mm` flange/spigot, `3 × Ø2.2 mm` bores, `-Y` pour funnel | Genus-3, `Euler = -4`, `bad_edges = 0` | PETG/Nylon, flat flange-down, 0 supports |
| [`openscad/m2_truss_spacer_disc.scad`](openscad/m2_truss_spacer_disc.scad) | Parametric OpenSCAD spacer disc & top epoxy collar | — | Customizable OD/bore/PCD |
| [`openscad/m2_truss_assembly.scad`](openscad/m2_truss_assembly.scad) | Full parametric 3 × M2 modular assembly in OpenSCAD | — | Cutaway + explode toggles |
