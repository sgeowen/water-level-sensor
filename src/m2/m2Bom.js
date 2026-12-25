/**
 * Dynamic Bill of Materials (BOM) for the 3 × M2 Brass Rod + AliExpress 2×20 mm Nylon Spacer
 * Water Level Sensor (v4.0 · 1.2 m / 2.0 m / 3.0 m Tanks). Pure JS (testable in Node.js).
 */
import { M2, M2_SHROUDS, getM2Layout } from './m2Constants.js';

export function buildM2BomItems(st = {}) {
  const layout = getM2Layout(st);
  const rodLen = layout.rodLen;
  const totalNodes = layout.totalNodes;
  const segCount = layout.segCount;
  const standoffs = layout.jointYs.length * 3 + (st.topStub !== false ? 3 : 0);
  const rodCount = segCount * 3 + (st.topStub !== false ? 1 : 0);
  const spacerDiscCount = Math.ceil(totalNodes / M2.spacerIntervalNodes) + 1;
  const clampWashers = totalNodes * 4 + 12;
  const totalWashers = clampWashers + layout.midWashers;
  const nutCount = totalNodes * 4 + 18;
  const shroud = M2_SHROUDS[st.shroud] || M2_SHROUDS['80'];
  const isDn40 = shroud.id === '65';

  const items = [
    {
      id: 'm2_rods',
      name: `M2 Brass Threaded Rod (${layout.rodSegLen} mm · 0.4 mm pitch)`,
      spec: `${segCount * 3} truss rods${st.topStub !== false ? ' + 1 cut for 3×40 mm top stubs' : ''} · ${layout.tank.label} (${rodLen} mm) · 100% non-magnetic`,
      qty: `${rodCount} pcs`,
      cam: 'overview',
      focusY: rodLen / 2
    },
    {
      id: 'nylon_spacers_20',
      name: 'AliExpress M2 Unthreaded Nylon Spacers (Ø4.5 × 20.0 mm, ID 2.2 mm)',
      spec: `${layout.pitchMode.stackFormula}${layout.trimmedJointSpacers ? ` · trim ${layout.trimmedJointSpacers} spacers ~10 mm at rod couplers` : ''}`,
      qty: `${layout.spacers20Mm} pcs`,
      cam: 'node',
      focusY: layout.firstNodeY + layout.pitchMm * 2
    },
    {
      id: 'nylon_spacers_5',
      name: 'AliExpress M2 Unthreaded Nylon Spacers (Ø4.5 × 5.0 mm, ID 2.2 mm)',
      spec: layout.pitchMode.gndSpacers5 > 0
        ? 'Pads each 2×20 mm GND span to exact 50.0 mm + bridges Rod 2/3 spans'
        : 'Bridges 90 mm Rod 2 (ODD) & Rod 3 (EVEN) spans (4×20 mm + 1×5 mm + washer)',
      qty: `${layout.spacers5Mm} pcs`,
      cam: 'node',
      focusY: layout.firstNodeY + layout.pitchMm * 2
    },
    {
      id: 'm2_standoffs',
      name: `M2 F-F Round Brass Standoffs (Ø4.0 × ${st.couplerLen || 10} mm)`,
      spec: `3 per ${layout.rodSegLen} mm rod splice (${layout.jointYs.length} joints)${st.topStub !== false ? ' + 3 at top anchor stub' : ''} · continuous electrical bus`,
      qty: `${standoffs} pcs`,
      cam: 'coupler',
      focusY: layout.jointYs[0] || 250
    },
    {
      id: 'm2_nuts',
      name: 'M2 Brass Hex Nuts (DIN 934, 4.0 mm AF)',
      spec: '2 per clamp × 2 clamps/node (zip on via rubber drill mandrel) + 6 top lock nuts',
      qty: `${nutCount} pcs`,
      cam: 'node',
      focusY: layout.firstNodeY + layout.pitchMm * 2
    },
    {
      id: 'm2_washers',
      name: 'M2 Brass Flat Washers (Ø5.0 × 0.4–0.5 mm)',
      spec: `${clampWashers} for all-metal U-hook clamps + ${layout.midWashers} middle washers between pairs of 20 mm nylon spacers`,
      qty: `${totalWashers} pcs`,
      cam: 'node',
      focusY: layout.firstNodeY + layout.pitchMm * 2
    },
    {
      id: 'reed_switches',
      name: 'Mini Glass Reed Switches (MKA-14103 · 15–20 AT)',
      spec: `2.0 × 14.0 mm normally open · ${layout.pairCount} ODD + ${layout.pairCount} EVEN @ ${layout.pitchMm.toFixed(1)} mm (${layout.effectiveResMm} mm res)`,
      qty: `${totalNodes} pcs`,
      cam: 'node',
      focusY: layout.firstNodeY + layout.pitchMm * 2
    },
    {
      id: 'e24_resistors',
      name: `1/4W 1% Metal-Film E24 Resistors (${layout.pairCount} Values × 2)`,
      spec: `Identical ${layout.pairCount}-step E24 set on Rod 2 (ODD) & Rod 3 (EVEN) · download exact E24 CSV`,
      qty: `${totalNodes} pcs`,
      cam: 'node',
      focusY: layout.firstNodeY + layout.pitchMm * 2
    },
    {
      id: 'pullup_caps',
      name: 'Top-Box Pull-Ups (2 × 10 kΩ 1%) + Filter Caps (2 × 100 nF)',
      spec: '10 kΩ pull-up + 100 nF ceramic cap on ODD (A0) and EVEN (A1); wire VDD ref to ADS1115 A2',
      qty: '2 + 2 pcs',
      cam: 'topcap',
      focusY: rodLen + 45
    },
    {
      id: 'spacer_discs',
      name: `3D-Printed Centering Discs (Ø${(st.discOd || 15.5).toFixed(1)} × 2.0 mm, PETG)`,
      spec: `3 × Ø${(st.discBore || 2.2).toFixed(1)} mm bores on 9.5 mm PCD · every ~${(M2.spacerIntervalNodes * layout.pitchMm).toFixed(0)} mm · badEdges = 0`,
      qty: `${spacerDiscCount} pcs`,
      cam: 'section',
      focusY: Math.min(250, rodLen / 2)
    },
    {
      id: 'top_epoxy_collar',
      name: '3D-Printed Top-Cap Epoxy Collar + IP65 Tray + Floor Foot',
      spec: 'Genus-3 epoxy potting collar (Ø24×14 mm), IP65 ESP32+ADS1115 tray & DN15 stabilizer foot',
      qty: '1 set (3 STLs)',
      cam: 'topcap',
      focusY: rodLen + 20
    },
    {
      id: 'ring_lugs',
      name: 'M2 Brass Ring Terminals + Potable Marine Epoxy',
      spec: '3 × M2 lugs inside IP65 box + 15 mm marine-epoxy vapour seal plug at top of DN15 pipe',
      qty: '3 lugs + 15 mL',
      cam: 'topcap',
      focusY: rodLen + 36
    },
    {
      id: 'controller_kit',
      name: st.controller === 'nano5v'
        ? 'Arduino Nano (ATmega328P · 5.0 V · 10-bit ADC)'
        : 'ESP32 DevKit + ADS1115 16-bit I2C ADC (3.3 V / 5 V Ratiometric)',
      spec: st.controller === 'nano5v'
        ? 'I2C slave on A4/A5 · A0=ODD, A1=EVEN (recommended for ≤20 pairs/ch)'
        : 'Wi-Fi ESPHome (esphome/tank_*.yaml) · ADS1115 0x48: A0=ODD, A1=EVEN, A2=VDD Ref',
      qty: st.controller === 'nano5v' ? '1 board' : '1 + 1 boards',
      cam: 'topcap',
      focusY: rodLen + 48
    },
    {
      id: 'ip65_box',
      name: 'IP65 Junction Box (85 × 58 mm) + PG7 Gland + EPDM Gasket',
      spec: 'Bolted atop 15 mm PVC reducer cap; rigid top anchor for all 3 × M2 rods',
      qty: '1 set',
      cam: 'topcap',
      focusY: rodLen + 42
    },
    {
      id: 'inner_pvc',
      name: '15 mm AS/NZS 1477 Class 18 Pressure PVC Pipe + Bottom Cap',
      spec: `Ø21.3 OD / ~Ø${(st.pipeId || 17.0).toFixed(1)} ID · length ${((rodLen + 80) / 1000).toFixed(2)} m · solvent-welded dry tube`,
      qty: `${((rodLen + 120) / 1000).toFixed(2)} m`,
      cam: 'overview',
      focusY: rodLen * 0.4
    },
    {
      id: 'tall_float',
      name: isDn40
        ? 'Sealed DN40 Tall 9-Deck Float (27× Ø6 N35 + 12-Part PETG Plate)'
        : 'Sealed DN50 Tall 9-Deck Float (27× Ø8 N35 + 12-Part PETG Plate ★)',
      spec: isDn40
        ? '164 mm DN40 jacket + DN20 core + 40×20 reducers · +34.1 g lift · fits 65 mm shroud'
        : '176 mm DN50 jacket + DN25 core + 50×25 reducers · +70.9 g lift · Golden Ratio @ 45 mm!',
      qty: '1 assembly',
      cam: 'bottom',
      focusY: 60
    },
    {
      id: 'thermal_silica',
      name: 'Silicone Floating Pad (8 mm) + Silica Gel Desiccant Packs',
      spec: `Unbolted bottom pad absorbs ${((rodLen / 1000) * 1.53).toFixed(1)} mm PVC expansion; keeps nylon & high-Z resistors bone-dry`,
      qty: '1 pad + 2 packs',
      cam: 'bottom',
      focusY: -6
    },
    {
      id: 'outer_shroud',
      name: shroud.id === 'none' ? 'Outer Shroud (Omitted — Sheltered Tank)' : `${shroud.label} (Ø${shroud.idMm} mm ID)`,
      spec: shroud.id === 'none'
        ? 'Optional — switch Shroud option to 80 mm (DN50) or 65 mm (DN40) for outdoor tanks'
        : 'Drill Ø6 mm holes every 50 mm + 2 × Ø8 mm top vents · 28 mm open floor gap',
      qty: shroud.id === 'none' ? '0 m' : `${((rodLen + 80) / 1000).toFixed(2)} m`,
      cam: 'overview',
      focusY: rodLen * 0.3
    }
  ];

  return items;
}

export function buildM2BomCsv(st = {}) {
  const items = buildM2BomItems(st);
  const hdr = 'ID,Component,Specification,Quantity';
  const rows = items.map((it) => `"${it.id}","${it.name.replace(/"/g, '""')}","${it.spec.replace(/"/g, '""')}","${it.qty}"`);
  return [hdr, ...rows].join('\n');
}
