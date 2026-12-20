# Architecture — Modular M4 Water Level Sensor 3D CAD Pro

## Coordinate System & Units

- **Units:** Strict metric (`1 Three.js unit = 1 mm`, `1 STL unit = 1 mm`).
- **3D Scene Convention (Y-Up, Right-Handed):**
  - `+Y`: Vertical probe axis (`Y = 0` bottom of Segment 1 brass rod, `Y = 500` first DIN 6334 hex coupler, `Y = rodLen` top of brass rod, `Y = -29` tank floor plane resting under the `Ø90 mm` stabilizer foot).
  - `+Z`: Front sensor/ladder face (glass reed switches, 5-band `1 kΩ` resistors, PVC pipe cutaway window facing the viewer).
  - `-Z`: Rear `24 AWG` insulated GND return wire side.
  - `X`: Lateral axis (`MKA-14103` reed at `x = -1.30 mm`, `1 kΩ` axial resistor at `x = +1.25 mm`; Workshop Jigs Showcase Bench positioned cleanly at `X = +255 mm, Y = -29 mm`).
- **STL Print-Bed Convention (Z-Up):**
  - Every printable part in `exports/*.stl` and `src/scene/stlExporter.js` is exported flat on `Z = 0` with **zero supports and zero slicer rotation required**.
  - `meshDataToThreeGeo()` converts STL `(x, y_front, z_up)` into right-handed Three.js `(-x, z_up, y_front)` so every rendered washer, jig, tray, floor foot, and potting collar matches its exported binary STL vertex-for-vertex.

## Zero-Dependency Bundling (`scripts/build.mjs`)

- `src/main.js` and all submodules use standard ES Modules (`import` / `export`).
- `node scripts/build.mjs` performs a topological DFS over local `./` imports, verifies zero circular dependencies, deduplicates external `three` / `three/addons/*` imports at the top of `<script type="module">`, inlines `styles/cad.css` into `src/template.html`, and outputs a single self-contained `water-sensor-cad.html`.
- This guarantees identical execution on **GitHub Pages (HTTPS)** and via local **double-click (`file://`)** with no `npm install` or dev server required.

## Pure Logic vs Rendering Separation

To keep automated testing (`tests/run_drc_tests.mjs`) fast and dependency-free in plain Node.js:
- **Pure ES Modules (Node + Browser):** `src/config/constants.js`, `src/analysis/clashCheck.js`, `src/simulation/sensorSim.js`, `src/drawings/drawingsStudio.js`, `src/bom/bomTracker.js`, `src/scene/stlExporter.js`.
- **WebGL / DOM Modules (Browser):** `src/state/appState.js`, `src/three/*`, `src/scene/{spineAssembly,housingAndFloat,topBoxEsp32,jigsBench,dimensions3d,rebuild}.js`, `src/ui/controls.js`, `src/main.js`.

## Rendering Performance Architecture

- **Studio Lighting & PBR:** `RoomEnvironment` PMREM IBL, ACES Filmic tone mapping (`exposure: 1.08`), 3-point studio lighting, and `2048×2048` `PCFSoftShadowMap`.
- **On-Demand Shadows & Rendering:** `renderer.shadowMap.autoUpdate = false` (recomputed only when geometry rebuilds or the float moves) combined with demand-driven `ctx.needsRender` frame gating delivers 60fps orbit/animation with near-zero idle GPU/CPU usage and instant crisp captures even on software WebGL.
- **Lazy PostFX:** `src/three/postfx.js` lazily creates `EffectComposer` (`RenderPass → GTAOPass → UnrealBloomPass → OutputPass`) only when enabled by the user and skips gracefully on software renderers.

## STL Topology Guarantees

Both `generate_cad_assets.py` and `src/scene/stlExporter.js` construct solids via either a T-junction-free 3D rectilinear slab solidifier or multi-hole Eberly ear-clipped annular extrusions, verified automatically for `bad_edges == 0`, positive signed volume, and exact Euler characteristic (`V - E + F = 2 - 2g`):

| STL File | Dimensions (mm) | Genus `g` | Expected Euler `V - E + F` |
|---|---|---|---|
| `centering_washer_15.8mm.stl` | `15.8 × 15.25 × 2.0` | 1 | `0` |
| `soldering_pitch_jig_140mm.stl` | `140.0 × 28.0 × 12.0` | 0 | `2` |
| `ip65_esp32_ads1115_tray.stl` | `77.0 × 50.0 × 8.5` | 1 | `0` |
| `pvc15_floor_stabilizer_foot.stl` | `89.64 × 89.64 × 28.0` | 1 | `0` |
| `top_cap_epoxy_potting_collar.stl` | `23.31 × 23.99 × 14.0` | 2 | `-2` |
