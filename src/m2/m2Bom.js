/**
 * Dynamic Bill of Materials (BOM) for the 3 x M2 (250 mm) Interlaced Truss Sensor.
 * Scales automatically with Module Count (2/4/5/8), Controller Option (Nano 5V vs ESP32+ADS1115),
 * Outer Shroud (65/80/None), and Top Stub option. Pure JS (testable in Node.js).
 */
import { M2, M2_SHROUDS } from './m2Constants.js';

export function buildM2BomItems(st) {
  const mods = st.modules ?? 4;
  const rodLen = mods * M2.modLen;
  const totalNodes = mods * M2.nodesPerMod;
  const standoffs = (mods - 1) * 3 + (st.topStub ? 3 : 0);
  const rodCount = mods * 3 + (st.topStub ? 1 : 0); // +1 cut into 3 x 40 mm top anchor stubs
  const spacerCount = mods * 3 + 1;
  const washerCount = totalNodes * 4 + 12; // 2 washers per clamp x 2 clamps/node + spares
  const nutCount = totalNodes * 4 + 18;    // 2 nuts per clamp x 2 clamps/node + top lock nuts
  const shroud = M2_SHROUDS[st.shroud] || M2_SHROUDS['65'];

  const items = [
    {
      id: 'm2_rods',
      name: 'M2 Brass Threaded Rod (0.4 mm pitch)',
      spec: `250 mm modular lengths (${mods * 3} truss${st.topStub ? ' + 1 cut for 3×40 mm top stubs' : ''}) · 100% non-magnetic`,
      qty: `${rodCount} pcs`,
      cam: 'overview',
      focusY: rodLen / 2
    },
    {
      id: 'm2_standoffs',
      name: `M2 F-F Round Brass Standoffs (Ø4.0 × ${st.couplerLen} mm)`,
      spec: `3 per 250 mm inter-module joint${st.topStub ? ' + 3 at top anchor stub' : ''} · continuous electrical bus`,
      qty: `${standoffs} pcs`,
      cam: 'coupler',
      focusY: 250
    },
    {
      id: 'm2_nuts',
      name: 'M2 Brass Hex Nuts (DIN 934, 4.0 mm AF)',
      spec: '2 per clamp × 2 clamps/node (zip on via rubber drill mandrel) + 6 top lock nuts',
      qty: `${nutCount} pcs`,
      cam: 'node',
      focusY: 237.5
    },
    {
      id: 'm2_washers',
      name: 'M2 Brass Flat Washers (Ø5.0 × 0.3 mm)',
      spec: 'Nut → Washer → U-Hook → Washer → Nut clamp sandwich (3.23 mm clear air gap)',
      qty: `${washerCount} pcs`,
      cam: 'node',
      focusY: 237.5
    },
    {
      id: 'reed_switches',
      name: 'Mini Glass Reed Switches (MKA-14103 / GPS-14A)',
      spec: `2.0 × 14.0 mm normally open · ${totalNodes / 2} ODD + ${totalNodes / 2} EVEN (form flat 180° U-hook on GND lead)`,
      qty: `${totalNodes} pcs`,
      cam: 'node',
      focusY: 237.5
    },
    {
      id: 'e24_resistors',
      name: `1/4W 1% Metal-Film E24 Resistors (${mods * 5} Values × 2)`,
      spec: 'Identical E24 set on Rod 2 (ODD) & Rod 3 (EVEN): 470 Ω to 240 kΩ (see E24 CSV)',
      qty: `${totalNodes} pcs`,
      cam: 'node',
      focusY: 212.5
    },
    {
      id: 'pullup_caps',
      name: 'Top-Box Pull-Ups (2 × 10 kΩ 1%) + Filter Caps (2 × 100 nF)',
      spec: '10 kΩ pull-up + 100 nF ceramic cap on A0 (ODD) and A1 (EVEN) to stabilize 9.60 kΩ Z_src',
      qty: '2 + 2 pcs',
      cam: 'topcap',
      focusY: rodLen + 45
    },
    {
      id: 'spacer_discs',
      name: `3D-Printed Spacer Discs (Ø${st.discOd.toFixed(1)} × 2.0 mm, PETG/Nylon)`,
      spec: `3 × Ø${st.discBore.toFixed(1)} mm bores on 9.5 mm PCD · every 125 mm + above/below each 250 mm standoff`,
      qty: `${spacerCount} pcs`,
      cam: 'section',
      focusY: 125
    },
    {
      id: 'top_epoxy_collar',
      name: '3D-Printed Top-Cap Epoxy Potting Collar (Ø24 × 14 mm)',
      spec: 'Aligns all 3 × M2 rods on 9.5 mm PCD through cap + marine-epoxy pour funnel',
      qty: '1 pc',
      cam: 'topcap',
      focusY: rodLen + 20
    },
    {
      id: 'ring_lugs',
      name: 'M2 Brass Ring Terminals / Solder Lugs + Marine Epoxy',
      spec: '3 × M2 lugs inside IP65 box + 15 mm marine-epoxy vapour seal plug at top of pipe',
      qty: '3 lugs + 15 ml',
      cam: 'topcap',
      focusY: rodLen + 36
    },
    {
      id: 'controller_kit',
      name: st.controller === 'nano5v'
        ? 'Arduino Nano (ATmega328P · 5.0 V · 10-bit ADC)'
        : 'ESP32 DevKit + ADS1115 16-bit I2C ADC (3.3 V)',
      spec: st.controller === 'nano5v'
        ? 'I2C slave on A4/A5 · A0 = ODD, A1 = EVEN · 38-count min E24 step gap'
        : 'Wi-Fi ESPHome telemetry · ADS1115 0x48 reads ODD (A0) & EVEN (A1)',
      qty: st.controller === 'nano5v' ? '1 board' : '1 + 1 boards',
      cam: 'topcap',
      focusY: rodLen + 48
    },
    {
      id: 'ip65_box',
      name: 'IP65 Junction Box (85 × 58 mm) + PG7 Gland + EPDM Gasket',
      spec: 'Bolted atop 15 mm PVC reducer cap; houses rigid M2 rod anchor + controller',
      qty: '1 set',
      cam: 'topcap',
      focusY: rodLen + 42
    },
    {
      id: 'inner_pvc',
      name: '15 mm AS/NZS 1477 Class 18 Pressure PVC Pipe + Bottom Cap',
      spec: `Ø21.3 OD / ~Ø${st.pipeId.toFixed(1)} ID · length ${(rodLen + 70) / 1000} m · solvent-welded bottom cap`,
      qty: `${((rodLen + 100) / 1000).toFixed(2)} m`,
      cam: 'overview',
      focusY: rodLen * 0.4
    },
    {
      id: 'ring_float',
      name: 'Magnetic Ring Float (Ø26 ID / Ø48 OD PP/PE + Ferrite Magnet)',
      spec: 'Glides freely outside 15 mm pipe (~2.4 mm radial gap) + nylon bottom stop collar',
      qty: '1 pc',
      cam: 'bottom',
      focusY: 20
    },
    {
      id: 'thermal_silica',
      name: 'Silicone Floating Pad (8 mm) + Silica Gel Desiccant Packets',
      spec: 'Unbolted bottom pad prevents PVC thermal bowing; desiccant protects 120–240 kΩ steps',
      qty: '1 pad + 2 packs',
      cam: 'bottom',
      focusY: -6
    },
    {
      id: 'outer_shroud',
      name: shroud.id === 'none' ? 'Outer Shroud (Omitted — Sheltered Tank)' : `${shroud.label} (Ø${shroud.idMm} mm ID)`,
      spec: shroud.id === 'none'
        ? 'Optional — switch Shroud option to 65 mm or 80 mm for outdoor/algal tanks'
        : 'Drill Ø6 mm holes every 50 mm + 2 × Ø8 mm top vents · 28 mm open floor gap',
      qty: shroud.id === 'none' ? '0 m' : `${((rodLen + 80) / 1000).toFixed(2)} m`,
      cam: 'overview',
      focusY: rodLen * 0.3
    }
  ];

  return items;
}

export function buildM2BomCsv(st) {
  const items = buildM2BomItems(st);
  const hdr = 'ID,Component,Specification,Quantity';
  const rows = items.map((it) => `"${it.id}","${it.name.replace(/"/g, '""')}","${it.spec.replace(/"/g, '""')}","${it.qty}"`);
  return [hdr, ...rows].join('\n');
}
