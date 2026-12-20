import { M, TANKS, TOTALS_3_TANK } from '../config/constants.js';

export const BOM_STORAGE_KEY = 'water_sensor_cad_pro_bom_v2';

/**
 * Pure BOM generator supporting both Consolidated 3-Tank Build and Single Active Tank.
 * Every line carries a 3D focus coordinate for click-to-fly camera beacon navigation.
 */
export function getBomItems(tankKey = '2.0m', scope = 'all') {
  const tk = TANKS[tankKey] || TANKS['2.0m'];
  const isAll = scope === 'all';
  const topY = tk.rodLen;

  return [
    { id: 'brass-rods', cat: 'Spine', name: 'M4 × 500 mm Brass Threaded Rod (CuZn39Pb3)', spec: isAll ? '3 + 4 + 6 = 13 rods (order 15 pcs; trim Tank 1 top to 1,260 mm)' : `${tk.segments} × 500 mm segments (${tk.rodLen} mm total)`, qty: isAll ? TOTALS_3_TANK.rods500mm : tk.segments, unit: 'pcs', source: 'AliExpress', focus: [0, topY * 0.45, 0] },
    { id: 'hex-couplers', cat: 'Spine', name: 'M4 Brass Hex Coupling Nut (DIN 6334, 7 mm AF × 10–15 mm)', spec: 'Flat-aligned with 0.4 mm heat-shrink barrier; zero reed glass overlap', qty: isAll ? TOTALS_3_TANK.couplers : tk.couplers, unit: 'pcs', source: 'AliExpress / Bunnings', focus: [0, 500, 0] },
    { id: 'jam-nuts', cat: 'Hardware', name: 'M4 Thin Brass Hex Jam Nuts (DIN 439, 2.2 mm)', spec: isAll ? '47 + 49 + 61 = 157 nuts (order 200-pack): Option 1 tags + couplers + top' : `${2 * tk.nodes} node + ${2 * tk.couplers} coupler + 3 top-cap`, qty: isAll ? TOTALS_3_TANK.jamNuts : tk.jamNuts, unit: 'pcs', source: 'AliExpress', focus: [0, tk.firstNodeY + tk.pitch * 2, 0] },
    { id: 'solder-tags', cat: 'Spine', name: 'M4 Brass Solder Ring Tags (Option 1 SIG Tap)', spec: 'Clamped between twin DIN 439 jam nuts; bench-soldered away from glass', qty: isAll ? TOTALS_3_TANK.solderTags : tk.nodes, unit: 'pcs', source: 'AliExpress / Jaycar', focus: [0, tk.firstNodeY + tk.pitch * 2, 3] },
    { id: 'reeds', cat: 'Sensing', name: 'Glass Reed Switches (MKA-14103 / GPS-14A, 2×14 mm NO)', spec: isAll ? '20 + 20 + 24 = 64 reeds (order 100-pack); parallel to rod facing +Z' : `${tk.nodes} reeds @ ${tk.pitch} mm uniform pitch`, qty: isAll ? TOTALS_3_TANK.reeds : tk.nodes, unit: 'pcs', source: 'AliExpress', focus: [M.reedX, tk.firstNodeY + tk.pitch * 4, 5] },
    { id: 'resistors-1k', cat: 'Sensing', name: '1.00 kΩ 1% Metal-Film Axial Resistors (1/4 W)', spec: isAll ? '21 + 21 + 25 = 67 pcs (N+1 guard bands; order 100-pack)' : `${tk.resistors} pcs (1 below N1 + 1 above N${tk.nodes})`, qty: isAll ? TOTALS_3_TANK.resistors1k : tk.resistors, unit: 'pcs', source: 'AliExpress / Jaycar', focus: [M.resX, tk.firstNodeY + tk.pitch * 4, 5] },
    { id: 'pulldown-1m', cat: 'Electronics', name: '1 MΩ 1/4 W Pull-Down + 100 nF Ceramic Filter Cap', spec: 'Mounted inside IP65 box across ADS1115 A0–GND for dead-zone hold & EMI', qty: isAll ? 3 : 1, unit: 'sets', source: 'Jaycar', focus: [-22, topY + 4, 10] },
    { id: 'gnd-wire', cat: 'Spine', name: '24 AWG Insulated Return Wire (PVC Ø1.5 / PTFE Ø1.15)', spec: 'Rear spine GND bus + internal IP65 harness (order 10 m roll)', qty: isAll ? TOTALS_3_TANK.wireTotalM : tk.wireLenM, unit: 'm', source: 'Jaycar / AliExpress', focus: [0, 500, -5] },
    { id: 'heat-shrink', cat: 'Spine', name: '5–6 mm + 10 mm Polyolefin Heat-Shrink Tubing', spec: 'Insulates bare M4 rod between node pairs & wraps DIN 6334 couplers', qty: isAll ? 6.5 : Number((tk.rodLen / 1000).toFixed(1)), unit: 'm', source: 'Jaycar / Bunnings', focus: [0, 500, 0] },
    { id: 'pvc-pipe', cat: 'Housing', name: 'AS/NZS 1477 15 mm Class 18 Pressure PVC Pipe (21.3 OD)', spec: 'Watertight inner housing (~16.5 mm min ID); no outer shroud required', qty: isAll ? TOTALS_3_TANK.pipeTotalM : Number((tk.pipeLenMm / 1000).toFixed(2)), unit: 'm', source: 'Bunnings', focus: [0, topY * 0.5, 10] },
    { id: 'pvc-fittings', cat: 'Housing', name: 'DN15 Solvent-Weld Bottom Cap + Top Reducer Cap + EPDM Gasket', spec: 'Primer + Blue Type-P PVC solvent cement at bottom end cap', qty: isAll ? 3 : 1, unit: 'sets', source: 'Bunnings', focus: [0, -14, 0] },
    { id: 'ring-float', cat: 'Sensing', name: 'Toroidal PP/PE Magnetic Ring Float (26 ID / 50 OD)', spec: 'Glides freely along outside of 21.3 mm OD DN15 pipe; cable-tie stop at N1', qty: isAll ? 3 : 1, unit: 'pcs', source: 'AliExpress', focus: [0, tk.firstNodeY + tk.pitch * 4, 15] },
    { id: 'esp32', cat: 'Electronics', name: 'ESP32 DevKit Controller (Wired DC Power, ESPHome)', spec: 'Dedicated Wi-Fi + Home Assistant controller per tank; antenna at far +X', qty: isAll ? 3 : 1, unit: 'pcs', source: 'AliExpress / Core Elec', focus: [22, topY + 6, 0] },
    { id: 'ads1115', cat: 'Electronics', name: 'ADS1115 16-Bit I2C ADC Breakout (0x48 @ 3.3 V)', spec: 'Software-ratiometric (A0=SIG, A1=3.3V); >1,050 counts/step, no PC817', qty: isAll ? 3 : 1, unit: 'pcs', source: 'AliExpress / Core Elec', focus: [-25, topY + 5, -12] },
    { id: 'ip65-box', cat: 'Enclosure', name: 'IP65 Junction Box (85×58×35 mm) + PG7 Gland + 3-Pin JST-XH', spec: 'Bolted to top PVC reducer cap over EPDM gasket; wired DC supply entry', qty: isAll ? 3 : 1, unit: 'sets', source: 'Jaycar / AliExpress', focus: [0, topY + 12, 0] },
    { id: 'marine-epoxy', cat: 'Sealing', name: 'Two-Part Marine Epoxy Potting Compound (~50 mL)', spec: '15 mm vapour-seal plug poured through top_cap_epoxy_potting_collar.stl', qty: 1, unit: 'kit', source: 'Bunnings', focus: [0, topY - 22, 0] },
    { id: 'printed-washers', cat: '3D Print', name: 'Notched Centering Washers (centering_washer_15.8mm.stl)', spec: 'PETG/Nylon 100% infill, zero supports; Ø4.2 bore clamped on bare M4 rod', qty: isAll ? TOTALS_3_TANK.washers : tk.washers, unit: 'pcs', source: '3D Print (exports/)', focus: [0, 513, 0] },
    { id: 'printed-jigs', cat: '3D Print', name: 'Workshop Jigs & Mounts Pack (4 Watertight STLs)', spec: '1× Pitch Jig + 3× IP65 Trays + 3× Ø90 Floor Feet + 3× Potting Collars', qty: isAll ? 10 : 4, unit: 'pcs', source: '3D Print (exports/)', focus: [M.jigsBenchX, M.floorY + 14, 0] }
  ];
}

export function generateBomCsv(tankKey = '2.0m', scope = 'all') {
  const items = getBomItems(tankKey, scope);
  const rows = ['ID,Category,Item,Qty,Unit,Source,Specification'];
  items.forEach((it) => {
    rows.push(`${it.id},"${it.cat}","${it.name.replace(/"/g, '""')}",${it.qty},${it.unit},"${it.source}","${it.spec.replace(/"/g, '""')}"`);
  });
  return rows.join('\n') + '\n';
}
