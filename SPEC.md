# Technical Specification (v2): Modular M4 Brass Rod 3-Tank Water Level Sensor System

A zero-PCB, non-magnetic, ratiometric reed-switch water tank level sensor family designed for **3 tanks (~1.2 m, ~2.0 m, ~3.0 m)** at **~4–5% step resolution (~20–24 reeds per tank)**, feeding **Home Assistant via ESPHome** on individual wired **ESP32 + ADS1115 (16-bit I2C)** controllers.

## 1. 3-Tank Modular Sizing (500 mm Rod Architecture)

Every probe stacks off-the-shelf `500.0 mm` M4 brass threaded rod segments (AliExpress/Bunnings) with **integer node counts per 500 mm** and `pitch / 2` end margins so every inter-segment joint maintains exact uniform pitch.

| Parameter | Tank 1 (~1.2 m) | Tank 2 (~2.0 m) | Tank 3 (~3.0 m) |
|---|---|---|---|
| **500 mm Brass Segments** | `3` (trim top to `1,260 mm`, or leave blank tail) | `4` (`2,000 mm`) | `6` (`3,000 mm`) |
| **Inter-Segment Couplers** | `2` | `3` | `5` |
| **Node Pitch** | `62.5 mm` | `100.0 mm` | `125.0 mm` |
| **Nodes per 500 mm Seg** | `8` (`31.25, 93.75 … 468.75`) | `5` (`50, 150, 250, 350, 450`) | `4` (`62.5, 187.5, 312.5, 437.5`) |
| **Active Reed Switches** | **`20`** (`31.25 .. 1,218.75 mm`) | **`20`** (`50 .. 1,950 mm`) | **`24`** (`62.5 .. 2,937.5 mm`) |
| **Active Span** | `1,187.5 mm` | `1,900.0 mm` | `2,875.0 mm` |
| **Step Resolution** | `5.26%` per step (`19` intervals) | `5.26%` per step (`19` intervals) | `4.35%` per step (`23` intervals) |
| **Top Rod Tail (> top node)** | `41.25 mm` (if cut to `1,260 mm`) | `50.0 mm` | `62.5 mm` |
| **Min Gap to Coupler+Jams** | `+14.6 mm/side` (clear!) | `+33.3 mm/side` (clear!) | `+45.8 mm/side` (clear!) |
| **Axial Resistors (`1 kΩ`, 1%)** | `21` (`21 kΩ` total) | `21` (`21 kΩ` total) | `25` (`25 kΩ` total) |
| **Current @ 3.3 V** | `0.157 mA` | `0.157 mA` | `0.132 mA` |
| **Step Size @ 3.3 V (ADS1115)** | `157.1 mV` (~`1,257` cts) | `157.1 mV` (~`1,257` cts) | `132.0 mV` (~`1,056` cts) |
| **Thin M4 Brass Jam Nuts** | `47` (`40` node + `4` coupler + `3` top) | `49` (`40` + `6` + `3`) | `61` (`48` + `10` + `3`) |

> **Why every tank clears the coupler:** Worst-case `15 mm` DIN 6334 hex coupling nut + `2 × 2.2 mm` DIN 439 jam nuts = `19.4 mm` (`±9.7 mm` from joint). Even Tank 1's tightest `62.5 mm` pitch leaves `48.5 mm` between 14 mm reed glass bulbs (`+14.6 mm/side` margin).

> **Top-cap rod tail:** Every tank has `≥ 41.25 mm` of clean M4 rod above the highest node—comfortably clearing the `32.5 mm` stack (`15 mm` epoxy plug + `4 mm` PVC cap + `2 mm` EPDM gasket + `3 mm` IP65 floor + `8.5 mm` washer/ring-lug/double-nut). No extra anchor stub is required.

---

## 2. Mechanical Design Decisions

### Spine, Couplers & Reed Attachment
- **Spine:** M4 brass threaded rod (`CuZn39Pb3 / C36000`), 100% non-magnetic.
- **Inter-Segment Couplers:** **Hex 7.0 mm AF M4 brass coupling nuts** (DIN 6334, `10–15 mm` long; **`8.08 mm` AC across corners**) locked with **thin DIN 439 M4 brass jam nuts** (`2.2 mm` thick). Wrap each coupler + jam-nut group in thin `0.4 mm` heat-shrink tubing to prevent ladder/GND shorts.
- **Reed-to-Rod Attachment (Option 1 — Solder Tags):** At every node, clamp an **M4 brass solder tag (ring lug)** between **two thin M4 brass hex jam nuts** (`4.9 mm` stack thickness). Solder the reed switch's `SIG` lead to the tag on the bench (away from the rod heat sink) to prevent cracked glass bulbs.
- **Flat Alignment Rule:** Orient all hex coupling nuts and jam-nut pairs with **flat faces parallel to the front/rear ladder plane**.
  - Flat-aligned radial stack: `±3.50 mm` nut + `0.4 mm` barrier + `2.3 mm` reed/resistor side-by-side (front) / `1.5 mm` 24 AWG PVC GND (rear) = **`11.60 mm`** (`+1.62 mm` min radial wall clearance inside `Ø16.5 mm` ID).
  - Corner-aligned worst case (`8.08 mm` AC): **`12.68 mm`** (`+1.11 mm` clearance) — still fits, though flat-aligned is recommended.
- **Rod Insulation & Centering:** Cover bare brass rod between node nut pairs with `5–6 mm` heat-shrink tubing. Install `15.8 mm OD × 2.0 mm` notched PETG/nylon centering washers (`exports/centering_washer_15.8mm.stl`, `Ø4.2 mm` M4 bore clamped on bare rod) adjacent to each coupler and roughly every `250–300 mm`.

### Housing (No Outer Shroud)
- **Inner Pipe (Sealed):** AS/NZS 1477 `15 mm` Class 18 pressure PVC (`21.3 mm OD`, conservative `~16.5 mm ID`), solvent-welded end cap at the bottom.
- **Outer Shroud:** **Omitted** (sheltered/indoor/potable tanks). Cuts `~6.5 m` of bulky `65–80 mm` pressure PVC.
- **3.0 m Pipe Stiffness / Sway:** Add a simple flat weighted base cap or loose PVC floor locator disc at the bottom of the 3.0 m pipe and position away from high-velocity tank inflows.
- **Magnetic Ring Float:** Toroidal PP/PE + embedded ring magnet (`25–28 mm ID / 45–55 mm OD`). Set a nylon cable-tie / PVC bottom stop `25–40 mm` above the tank floor / sediment layer, aligned with Node 1.
- **Top-Cap Vapour Seal:** `15 mm` two-part marine epoxy plug poured inside the upper 15 mm pipe around the M4 brass rod, `+5V` (`+3.3V`), and `GND` wires → PVC reducer cap (`4 mm`) → EPDM gasket (`2 mm`) → IP65 box (`85 × 58 mm`) bolted with separate M3/M4 stainless fasteners + neoprene washers → internal brass flat washer + M4 ring terminal (`SIG → ADS1115 A0`) + double jam nuts. Route ladder `VCC` & `GND` through a separate `Ø3.2 mm` epoxy-potted bore to a 3-pin JST-XH connector.

---

## 3. Electrical Specification (ESP32 + ADS1115, 3.3 V Software Ratiometric)

- **Why ADS1115 @ 3.3 V (no PC817, no level shifter):**
  - The ESP32's internal ADC is nonlinear near `0–0.15 V` and `2.6–3.3 V` and is non-ratiometric.
  - A PC817 optocoupler is digital/nonlinear and is **not needed** (the sealed PVC wall already galvanically isolates the electronics from tank water).
  - Running **both the resistor ladder and an ADS1115 (16-bit I2C, PGA `±4.096 V` → `0.125 mV/LSB`) at `3.3 V`**, sampling `A0 = SIG` and `A1 = VDD` (`ratio = V_sig / V_dd`), achieves true software ratiometric immunity to rail drift with **>1,050 ADC counts per step** even on the 24-node 3.0 m tank.
- **Guard-Band Resistors (`N + 1` × `1 kΩ`, 1%):** Put **one `1 kΩ` below Node 1** AND **one `1 kΩ` above Node `N`**.
  - Node 1 reads `~0.0476` (20-node tanks) or `~0.0400` (24-node tank), cleanly separated from the `0.000` dead-zone pull-down.
  - Top resistor prevents shorting `3.3 V` directly to `SIG` during wiring faults.
- **Dead-Zone & Noise Protection (Inside Top IP65 Box):**
  - `1 MΩ` pull-down resistor from `A0` (`SIG`) to `GND` (ESPHome matches the exact `R_pd`-loaded ratio curve, removing the `6.5–9.2%` loading error mathematically!).
  - `100 nF` ceramic capacitor from `A0` to `GND` right at the ADS1115/JST-XH header (filters coupled noise on the 3 m rod).
  - Keep the ESP32 PCB antenna oriented clear of the top brass rod and metal gland.
- **Power:** Wired DC supply through a `PG7` cable gland at each tank (e.g., `5 V` regulated USB-style supply or `12 V` → buck converter to `5 V` feeding ESP32 `VIN`).
- **Dead-Zone Latching & Power-Cycle Persistence:** With `62.5–125 mm` pitch and a `~10–15 mm` ring magnet, the float spends most travel between reeds (`A0 = 0 V`). ESPHome holds the last valid step in flash/RTC (`restore_value: true`) so power-cycling mid-tank preserves the previous level until the float crosses another reed.

---

## 4. Consolidated 3-Tank Bill of Materials

| Item | Specification | Total Qty Needed | Recommended Order |
|---|---|---|---|
| **Brass Threaded Rod** | M4 × `500 mm` (`CuZn39Pb3`) | `13` (`3 + 4 + 6`) | `15` pcs (AliExpress) |
| **Brass Coupling Nut** | M4 Hex `7 mm` AF × `10–15 mm` (DIN 6334) | `10` (`2 + 3 + 5`) | `15` pcs |
| **Brass Thin Jam Nuts** | M4 Hex `7 mm` AF × `2.2 mm` (DIN 439) | `157` (`47 + 49 + 61`) | `200`-pack |
| **Brass Solder Tags** | M4 Ring Lug (`SIG` tap) | `64` (`20 + 20 + 24`) | `100`-pack |
| **Glass Reed Switches** | MKA-14103 / GPS-14A (`2 × 14 mm`, NO) | `64` | `100`-pack |
| **Axial Resistors** | `1 kΩ`, `1%` metal film, `1/4 W` | `67` (`21 + 21 + 25`) | `100`-pack |
| **Pull-Down Resistors** | `1 MΩ`, `1/4 W` (in IP65 box) | `3` | `10`-pack |
| **Filter Capacitors** | `100 nF` ceramic (in IP65 box, `A0–GND`) | `3` | `10`-pack |
| **Return Wire** | `24 AWG` insulated (PVC or PTFE) | `~7.0 m` (`1.3 + 2.1 + 3.1 + spare`) | `10 m` roll |
| **Heat-Shrink Tubing** | `5 mm / 6 mm` (+ short `10 mm` over couplers) | `~6.5 m` | `10 m` assorted |
| **Centering Washers** | `15.8 mm OD × 2.0 mm` PETG/Nylon (`Ø4.2 mm` bore) | `~24` (`5 + 8 + 11`) | 3D print STL |
| **Inner Pipe (Sealed)** | AS/NZS 1477 `15 mm` Class 18 PVC (`21.3 OD`) | `~6.5 m` | `2 × 3 m` + `1 × 1.5 m` |
| **PVC Fittings** | `15 mm` bottom caps, reducer caps, EPDM gaskets | `3` sets | Hardware store |
| **Magnetic Ring Floats** | PP/PE toroidal (`25–28 mm ID / 45–55 mm OD`) | `3` | AliExpress |
| **Microcontroller** | ESP32 DevKit / S3 / C3 (wired power) | `3` | AliExpress |
| **External ADC** | ADS1115 16-bit I2C breakout (`0x48`) | `3` | AliExpress |
| **Top Enclosure** | IP65 box (`85 × 58 mm`), `PG7` gland, 3-pin JST-XH | `3` sets | AliExpress / Jaycar |
| **Marine Epoxy** | 2-part potting / vapour-seal plug | `~50 mL` | Hardware store |
