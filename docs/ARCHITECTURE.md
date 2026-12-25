# Repository Architecture — Water Level Sensor CAD Pro (v4.0)

Zero third-party build dependencies: pure ES modules, Node.js 22 built-ins, and Python 3.12 stdlib.

## Directory Layout
```text
├── index.html                   # 2-card v4.0 mobile-first landing hub
├── m2-truss-cad.html            # Self-contained bundle: 3×M2 Nylon-Spacer Truss CAD Pro
├── float-cad.html               # Self-contained bundle: Tall 9-Deck Float & 3D Magnetic Field Studio
├── SPEC_M2_TRUSS.md             # Master v4.0 mechanical, magnetic & electrical specification
├── src/
│   ├── m2/                      # 3×M2 Brass Truss + 2×20 mm Nylon Spacers (3 tanks)
│   │   ├── m2Constants.js       # 3-tank presets, 45/50/25 mm spacer math, dynamic E24 LUT
│   │   ├── m2Drc.js             # 7-rule spatial, nylon-spacer, thermal & ADC DRC
│   │   ├── m2Sim.js             # Dual-channel interlaced ODD/EVEN P/2 simulator
│   │   ├── m2Bom.js             # Option-reactive BOM (exact 20mm/5mm spacer & washer counts)
│   │   ├── m2Scene.js           # Three.js PBR 3D truss + translucent nylon spacers
│   │   ├── m2HeroNode.js        # Extreme-fidelity single-reed & nylon-spacer exploded macro
│   │   ├── m2Drawings.js        # 4-sheet SVG blueprints, R12 DXF & E24 CSV
│   │   ├── m2StlExporter.js     # Pure-JS watertight Genus-3 spacer disc & epoxy collar STLs
│   │   └── ...                  # m2Main.js, m2State.js, m2Camera.js, m2Controls.js, m2Materials.js, m2Textures.js, m2Template.html
│   └── float/                   # Unified Tall 9-Deck Float & 3D Magnetic Field Studio
│       ├── tallCarrierStl.js    # Hardened 12-part watertight manifold STL engine (DN40 & DN50, badEdges=0)
│       ├── floatPhysics.js      # Exact Archimedes hydrostatics, SI 3D dipole + RK4 streamlines, finite-blade sweep, 8-rule audit
│       ├── floatScene.js        # WYSIWYG 12-part carrier, 3×M2 nylon-spacer core, 3D RK4 field, section cuts, solo inspector
│       ├── floatBom.js          # AS/NZS 1477 pontoon + 27-magnet taper + PETG plate BOM
│       └── ...                  # floatMain.js, floatState.js, floatControls.js, floatTemplate.html
├── styles/m2-mobile.css         # Shared mobile-first bottom-sheet / desktop right-dock CSS
├── esphome/                     # Dual-channel interlaced 3-tank ESPHome firmware (A0=ODD, A1=EVEN, A2=VDD)
├── openscad/                    # Parametric OpenSCAD references for 3×M2 truss & spacer disc
├── exports/                     # 6 verified watertight STLs, 2 M2 SVGs, tolerance_audit.json
├── scripts/build.mjs            # Zero-dep bundler + Tall 9-Deck DN50/DN40 build plate STL exporter
├── generate_cad_assets.py       # Python manifold generator for 3×M2 & shared DN15/IP65 STLs + SVGs
└── tests/
    ├── run_drc_tests.mjs        # Node.js unit, physics, RK4, 16-mesh manifold & bundle verification
    └── verify_assets.py         # Python binary STL manifold, SVG XML & 3-tank ESPHome parity checks
```
