import { M, TANKS, TANK_KEYS } from '../config/constants.js';
import { expectedNodeRatio } from '../simulation/sensorSim.js';

/**
 * 4-Sheet Parametric 2D Engineering Drawings Studio
 * Exports:
 *  - Clean scale-accurate SVG (Sheets 1-4)
 *  - AutoCAD R12 DXF (LINES, CIRCLES, TEXT on structured layers)
 *  - Cut-List & ADS1115 Node Ratio CSV
 */

export function buildDrawingSvg(sheetNum = 1, { tankKey = '2.0m', washerOd = M.washerOd, washerBore = M.washerBore } = {}) {
  const tk = TANKS[tankKey] || TANKS['2.0m'];
  const s = Number(sheetNum) || 1;
  const header = (title, sub) => `
    <rect width="297" height="210" fill="#ffffff"/>
    <rect x="6" y="6" width="285" height="198" fill="none" stroke="#0f172a" stroke-width="0.45"/>
    <rect x="6" y="6" width="285" height="16" fill="#f8fafc" stroke="#0f172a" stroke-width="0.35"/>
    <text x="11" y="13.5" font-size="4.4" font-weight="bold" fill="#0f172a" font-family="Arial,sans-serif">${title}</text>
    <text x="11" y="19.0" font-size="2.5" fill="#475569" font-family="monospace">${sub}</text>
    <text x="286" y="13.5" font-size="3.2" font-weight="bold" text-anchor="end" fill="#0284c7" font-family="monospace">SHEET ${s}/4 · REV v2.1</text>
    <text x="286" y="19.0" font-size="2.3" text-anchor="end" fill="#64748b" font-family="monospace">UNITS: MILLIMETERS · AS/NZS 1477 DN15</text>
  `;

  if (s === 1) {
    // Sheet 1: 3-Tank General Assembly, Rod Cut Schedule & Modular 500 mm Architecture
    const cols = TANK_KEYS.map((key, idx) => {
      const t = TANKS[key];
      const cx = 42 + idx * 54;
      const sc = 135 / 3000;
      const h = t.rodLen * sc;
      const yBot = 178;
      const yTop = yBot - h;
      const segLines = [];
      for (let sg = 1; sg < t.segments; sg++) {
        const sy = yBot - sg * 500 * sc;
        segLines.push(`<line x1="${cx - 7}" y1="${sy.toFixed(1)}" x2="${cx + 7}" y2="${sy.toFixed(1)}" stroke="#d97706" stroke-width="0.5"/>`);
      }
      const nodeTicks = [];
      for (let k = 1; k <= t.nodes; k++) {
        const ny = yBot - (t.firstNodeY + (k - 1) * t.pitch) * sc;
        nodeTicks.push(`<line x1="${cx + 2}" y1="${ny.toFixed(1)}" x2="${cx + 5.5}" y2="${ny.toFixed(1)}" stroke="#0284c7" stroke-width="0.3"/>`);
      }
      return `
        <rect x="${cx - 4}" y="${yTop.toFixed(1)}" width="8" height="${h.toFixed(1)}" fill="#e2e8f0" stroke="#475569" stroke-width="0.35"/>
        <line x1="${cx}" y1="${yBot}" x2="${cx}" y2="${yTop.toFixed(1)}" stroke="#b45309" stroke-width="0.9"/>
        ${segLines.join('')}
        ${nodeTicks.join('')}
        <rect x="${cx - 9}" y="${(yTop - 7).toFixed(1)}" width="18" height="7" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.35"/>
        <rect x="${cx - 10}" y="${yBot}" width="20" height="3.2" fill="#0d9488" stroke="#0f172a" stroke-width="0.3"/>
        <text x="${cx}" y="188" font-size="3.1" font-weight="bold" text-anchor="middle" fill="#0f172a">${t.label}</text>
        <text x="${cx}" y="193" font-size="2.3" text-anchor="middle" fill="#0284c7" font-family="monospace">${t.rodLen} mm · ${t.nodes}R @ ${t.pitch}</text>
        <text x="${cx}" y="197.5" font-size="2.1" text-anchor="middle" fill="#475569" font-family="monospace">${t.segments}×500 · ${t.resistors}×1kΩ</text>
      `;
    }).join('');

    const rows = TANK_KEYS.map((key, idx) => {
      const t = TANKS[key];
      const ry = 56 + idx * 14;
      const tail = (t.rodLen - (t.firstNodeY + (t.nodes - 1) * t.pitch)).toFixed(1);
      const gap = ((t.pitch - 14 - 19.4) / 2).toFixed(1);
      return `
        <rect x="182" y="${ry}" width="102" height="12" fill="${key === tankKey ? '#eff6ff' : '#ffffff'}" stroke="#cbd5e1" stroke-width="0.25"/>
        <text x="185" y="${ry + 7.5}" font-size="2.5" font-family="monospace" fill="#0f172a">${t.shortLabel}  ${t.segments}×500  ${t.pitch}mm  ${t.nodes}R  ${t.resistors}kΩ  Tail ${tail}  Gap +${gap}</text>
      `;
    }).join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 297 210">
  ${header('SHEET 1 — 3-TANK GENERAL ASSEMBLY & MODULAR 500 mm ROD SCHEDULE', 'Active Preset: ' + tk.label + ' · Hex 7 mm AF Couplers · Option 1 Solder Tags · No Outer Shroud')}
  ${cols}
  <text x="182" y="38" font-size="3.6" font-weight="bold" fill="#0f172a">MODULAR 500 mm CUT &amp; PITCH SCHEDULE</text>
  <text x="182" y="45" font-size="2.3" fill="#475569" font-family="monospace">Every tank uses integer nodes/500 mm and pitch/2 ends.</text>
  <rect x="182" y="48" width="102" height="7" fill="#0f172a"/>
  <text x="185" y="52.8" font-size="2.3" font-family="monospace" fill="#ffffff">TANK  RODS   PITCH   N    R_TOT  TAIL     CLR</text>
  ${rows}
  <rect x="182" y="106" width="102" height="84" fill="#f8fafc" stroke="#94a3b8" stroke-width="0.3"/>
  <text x="186" y="114" font-size="3.1" font-weight="bold" fill="#0f172a">ASSEMBLY NOTES (ALL 3 TANKS)</text>
  <text x="186" y="122" font-size="2.4" fill="#334155">1. Trim Tank 1 top rod to 1,260 mm (leaves 41.25 mm tail).</text>
  <text x="186" y="129" font-size="2.4" fill="#334155">2. Lock hex 7 mm AF couplers &amp; Option 1 jam nuts FLAT to</text>
  <text x="186" y="135" font-size="2.4" fill="#334155">   ladder plane using soldering_pitch_jig_140mm.stl.</text>
  <text x="186" y="142" font-size="2.4" fill="#334155">3. Wrap every coupler + jam-nut group in 0.4 mm HS sleeve.</text>
  <text x="186" y="149" font-size="2.4" fill="#334155">4. Seat DN15 PVC end cap in pvc15_floor_stabilizer_foot.stl.</text>
  <text x="186" y="156" font-size="2.4" fill="#334155">5. Pour 15 mm marine epoxy using top_cap_epoxy_potting_collar.</text>
  <text x="186" y="163" font-size="2.4" fill="#334155">6. Wire ADS1115 A0=SIG (1M + 100nF), A1=3.3V, SDA21/SCL22.</text>
  <text x="186" y="176" font-size="2.5" font-weight="bold" fill="#0284c7" font-family="monospace">TOTALS: 13 Rods · 10 Couplers · 64 Reeds · 67×1kΩ · 157 Nuts</text>
</svg>`;
  }

  if (s === 2) {
    // Sheet 2: y = 500 mm Coupler Macro & Radial Cross-Section
    const sc = 4.5, cx = 212, cy = 116;
    const hexPoly = (rot) => {
      const rc = (M.hexAc / 2) * sc;
      return Array.from({ length: 6 }, (_, k) => {
        const a = ((rot + k * 60) * Math.PI) / 180;
        return `${(cx + rc * Math.cos(a)).toFixed(2)},${(cy - rc * Math.sin(a)).toFixed(2)}`;
      }).join(' ');
    };
    const gapMm = ((tk.pitch - 14 - 19.4) / 2).toFixed(1);
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 297 210">
  ${header('SHEET 2 — y = 500 mm COUPLER JUNCTION & RADIAL CROSS-SECTION', `Active Preset: ${tk.label} · Pitch ${tk.pitch} mm · Axial End Margin +${gapMm} mm/side`)}
  <!-- Left: Longitudinal Elevation @ y=500 -->
  <text x="16" y="34" font-size="3.4" font-weight="bold" fill="#0f172a">LONGITUDINAL CUTAWAY @ y = 500.0 mm</text>
  <line x1="16" y1="116" x2="106" y2="116" stroke="#dc2626" stroke-width="0.35" stroke-dasharray="2,1.2"/>
  <text x="108" y="117" font-size="2.5" text-anchor="start" fill="#dc2626" font-family="monospace">y = 500.0 mm BUTT</text>
  <!-- PVC Pipe Walls -->
  <rect x="44" y="42" width="6" height="148" fill="#e2e8f0" stroke="#64748b" stroke-width="0.3"/>
  <rect x="96" y="42" width="6" height="148" fill="#e2e8f0" stroke="#64748b" stroke-width="0.3"/>
  <!-- M4 Brass Rod -->
  <rect x="68" y="42" width="10" height="148" fill="#eab308" stroke="#854d0e" stroke-width="0.35"/>
  <!-- DIN 6334 Coupler + 2x DIN 439 Jam Nuts + HS -->
  <rect x="62" y="96" width="22" height="40" fill="#fef3c7" fill-opacity="0.55" stroke="#d97706" stroke-width="0.35" stroke-dasharray="1.2,0.8"/>
  <rect x="64" y="104" width="18" height="24" fill="#d97706" stroke="#78350f" stroke-width="0.4"/>
  <rect x="64" y="99" width="18" height="5" fill="#ca8a04" stroke="#78350f" stroke-width="0.35"/>
  <rect x="64" y="128" width="18" height="5" fill="#ca8a04" stroke="#78350f" stroke-width="0.35"/>
  <!-- Adjacent Option 1 Nodes -->
  <rect x="64" y="54" width="18" height="11" fill="#ca8a04" stroke="#78350f" stroke-width="0.35"/>
  <rect x="82" y="50" width="5" height="19" fill="#bae6fd" stroke="#0284c7" stroke-width="0.35"/>
  <rect x="88" y="55" width="4.5" height="9" fill="#2563eb" stroke="#1e3a8a" stroke-width="0.3"/>
  <rect x="64" y="167" width="18" height="11" fill="#ca8a04" stroke="#78350f" stroke-width="0.35"/>
  <rect x="82" y="163" width="5" height="19" fill="#bae6fd" stroke="#0284c7" stroke-width="0.35"/>
  <rect x="88" y="168" width="4.5" height="9" fill="#2563eb" stroke="#1e3a8a" stroke-width="0.3"/>
  <!-- Bridge & GND wires -->
  <line x1="90.2" y1="64" x2="90.2" y2="168" stroke="#ef4444" stroke-width="0.8"/>
  <line x1="57" y1="42" x2="57" y2="190" stroke="#1e293b" stroke-width="1.1"/>
  <text x="73" y="198" font-size="2.5" text-anchor="middle" fill="#0f172a" font-family="monospace">Pitch ${tk.pitch} mm · Clear Margin +${gapMm} mm/side</text>

  <!-- Right: True-Scale 4.5x Cross Section @ y = 500 mm -->
  <text x="${cx}" y="34" font-size="3.4" font-weight="bold" text-anchor="middle" fill="#0f172a">CROSS-SECTION @ COUPLER (4.5× SCALE)</text>
  <circle cx="${cx}" cy="${cy}" r="${(M.pipeOuterR * sc).toFixed(2)}" fill="#e2e8f0" stroke="#64748b" stroke-width="0.4"/>
  <circle cx="${cx}" cy="${cy}" r="${(M.pipeInnerR * sc).toFixed(2)}" fill="#ffffff" stroke="#0f172a" stroke-width="0.5"/>
  <circle cx="${cx}" cy="${cy}" r="${((washerOd / 2) * sc).toFixed(2)}" fill="none" stroke="#0284c7" stroke-width="0.3" stroke-dasharray="1.8,1.0"/>
  <circle cx="${cx}" cy="${cy}" r="${((M.hexAc / 2 + 0.4) * sc).toFixed(2)}" fill="#fef3c7" fill-opacity="0.5" stroke="#d97706" stroke-width="0.35"/>
  <polygon points="${hexPoly(0)}" fill="#eab308" stroke="#78350f" stroke-width="0.45"/>
  <circle cx="${cx}" cy="${cy}" r="${(M.rodR * sc).toFixed(2)}" fill="#ca8a04" stroke="#713f12" stroke-width="0.3" stroke-dasharray="1.2,0.8"/>
  <circle cx="${(cx - 1.3 * sc).toFixed(2)}" cy="${(cy - 4.9 * sc).toFixed(2)}" r="${(1.0 * sc).toFixed(2)}" fill="#bae6fd" stroke="#0369a1" stroke-width="0.35"/>
  <circle cx="${(cx + 1.25 * sc).toFixed(2)}" cy="${(cy - 5.05 * sc).toFixed(2)}" r="${(1.15 * sc).toFixed(2)}" fill="#2563eb" stroke="#1e3a8a" stroke-width="0.35"/>
  <circle cx="${cx}" cy="${(cy + 4.65 * sc).toFixed(2)}" r="${(0.75 * sc).toFixed(2)}" fill="#1e293b"/>
  <text x="${cx}" y="176" font-size="2.6" text-anchor="middle" fill="#0f172a" font-family="monospace">Ø21.3 OD / Ø16.5 ID · Flat-Aligned Hex Stack 11.60 mm</text>
  <text x="${cx}" y="182" font-size="2.5" text-anchor="middle" fill="#16a34a" font-family="monospace">Min Wall Clearance: +1.62 mm (Corner AC 8.08 = +1.11 mm)</text>
</svg>`;
  }

  if (s === 3) {
    // Sheet 3: 1:1 Printable Fabrication Templates (Washer, Top-Cap Drill Pattern, 140 mm Jig, 20 mm scale bar)
    const rW = washerOd / 2, rB = washerBore / 2;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 297 210">
  ${header('SHEET 3 — 1:1 TRUE-SCALE PRINTABLE FABRICATION & DRILL TEMPLATES', 'PRINT AT 100% SCALE (DO NOT FIT TO PAGE) · VERIFY 20.0 mm & 100.0 mm CALIBRATION BARS')}
  <!-- 1:1 Centering Washer -->
  <text x="44" y="36" font-size="3.2" font-weight="bold" text-anchor="middle" fill="#0f172a">1:1 CENTERING WASHER</text>
  <circle cx="44" cy="54" r="8.25" fill="none" stroke="#dc2626" stroke-width="0.25" stroke-dasharray="1.2,0.8"/>
  <circle cx="44" cy="54" r="${rW.toFixed(2)}" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.35"/>
  <rect x="${(44 - 2.7).toFixed(2)}" y="${(54 - rW - 0.5).toFixed(2)}" width="5.4" height="${(rW - 3.4 + 0.5).toFixed(2)}" fill="#ffffff" stroke="#0f172a" stroke-width="0.25"/>
  <rect x="${(44 - 1.1).toFixed(2)}" y="${(54 + 4.0).toFixed(2)}" width="2.2" height="${(rW - 4.0 + 0.5).toFixed(2)}" fill="#ffffff" stroke="#0f172a" stroke-width="0.25"/>
  <circle cx="44" cy="54" r="${rB.toFixed(2)}" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>
  <text x="44" y="70" font-size="2.3" text-anchor="middle" font-family="monospace" fill="#475569">Ø${washerOd.toFixed(1)} OD · Ø${washerBore.toFixed(1)} Bore</text>

  <!-- 1:1 Top-Cap & IP65 Floor Drill Template -->
  <text x="120" y="36" font-size="3.2" font-weight="bold" text-anchor="middle" fill="#0f172a">1:1 TOP-CAP &amp; IP65 DRILL GUIDE</text>
  <rect x="77.5" y="42" width="85" height="58" fill="#f8fafc" stroke="#0f172a" stroke-width="0.35"/>
  <circle cx="120" cy="71" r="17.0" fill="none" stroke="#64748b" stroke-width="0.3" stroke-dasharray="1.5,1"/>
  <circle cx="120" cy="71" r="2.1" fill="#ffffff" stroke="#dc2626" stroke-width="0.35"/>
  <circle cx="120" cy="65.5" r="1.65" fill="#ffffff" stroke="#0284c7" stroke-width="0.35"/>
  <circle cx="107.5" cy="71" r="1.6" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>
  <circle cx="132.5" cy="71" r="1.6" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>
  <text x="120" y="106" font-size="2.3" text-anchor="middle" font-family="monospace" fill="#475569">85×58 IP65 · Center Ø4.2 M4 · +5.5mm Ø3.3 Wire · ±12.5mm M3 Mount</text>

  <!-- 1:1 Soldering Pitch Jig (140 x 28 mm) -->
  <text x="148" y="128" font-size="3.2" font-weight="bold" text-anchor="middle" fill="#0f172a">1:1 SOLDERING PITCH &amp; HEX-FLAT JIG (140.0 × 28.0 mm)</text>
  <rect x="78" y="134" width="140" height="28" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.4"/>
  <rect x="78" y="145.8" width="140" height="4.4" fill="#cbd5e1" stroke="#475569" stroke-width="0.25"/>
  ${[7.5, 70.0, 107.5, 132.5].map((d) => `
    <rect x="${(78 + d - 3.3).toFixed(2)}" y="144.42" width="6.6" height="7.15" fill="#fde68a" stroke="#b45309" stroke-width="0.3"/>
    <text x="${(78 + d).toFixed(2)}" y="168" font-size="2.4" text-anchor="middle" font-family="monospace" fill="#0284c7">+${(d - 7.5).toFixed(1)}</text>
  `).join('')}

  <!-- 20.0 mm & 100.0 mm Scale Calibration Bars -->
  <g transform="translate(22, 184)">
    <line x1="0" y1="0" x2="20" y2="0" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="0" y1="-3" x2="0" y2="3" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="20" y1="-3" x2="20" y2="3" stroke="#0f172a" stroke-width="0.5"/>
    <text x="10" y="6" font-size="2.5" text-anchor="middle" font-weight="bold" font-family="monospace">20.0 mm CHECK</text>
  </g>
  <g transform="translate(98, 184)">
    <line x1="0" y1="0" x2="100" y2="0" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="0" y1="-3" x2="0" y2="3" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="50" y1="-2" x2="50" y2="2" stroke="#0f172a" stroke-width="0.35"/>
    <line x1="100" y1="-3" x2="100" y2="3" stroke="#0f172a" stroke-width="0.5"/>
    <text x="50" y="6" font-size="2.5" text-anchor="middle" font-weight="bold" font-family="monospace">100.0 mm TRUE-SCALE CHECK</text>
  </g>
</svg>`;
  }

  // Sheet 4: IP65 Tray Wiring Schematic & Expected ADS1115 Node Ratio Table
  const tableRows = [];
  const half = Math.ceil(tk.nodes / 2);
  const drawCols = (x0, y, k) => {
    const r = expectedNodeRatio(k, tk.nodes);
    const v = r * M.vddNom;
    const c = Math.round(v / M.adsLsbV);
    return `
      <text x="${x0}" y="${y}" font-size="2.35" font-family="monospace" fill="#0f172a">N${String(k).padStart(2, '0')}</text>
      <text x="${x0 + 11}" y="${y}" font-size="2.35" font-family="monospace" fill="#0284c7">${r.toFixed(4)}</text>
      <text x="${x0 + 27}" y="${y}" font-size="2.35" font-family="monospace" fill="#0f172a">${v.toFixed(3)}V</text>
      <text x="${x0 + 44}" y="${y}" font-size="2.35" font-family="monospace" fill="#16a34a">${c}</text>
    `;
  };
  for (let i = 0; i < half; i++) {
    const k1 = i + 1;
    const k2 = i + 1 + half;
    const y = (51 + i * 11.4).toFixed(1);
    const bg = i % 2 === 0 ? `<rect x="160" y="${(46.2 + i * 11.4).toFixed(1)}" width="126" height="7.4" fill="#f8fafc"/>` : '';
    tableRows.push(bg + drawCols(162, y, k1) + (k2 <= tk.nodes ? drawCols(225, y, k2) : ''));
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="210mm" viewBox="0 0 297 210">
  ${header('SHEET 4 — ESP32 + ADS1115 RATIOMETRIC SCHEMATIC & NODE TABLE', `Active Preset: ${tk.label} · ${tk.resistors}×1 kΩ (1%) + 1 MΩ Pull-Down + 100 nF · Zero PC817`)}
  <!-- Wiring Block Diagram -->
  <rect x="14" y="34" width="54" height="50" fill="#eff6ff" stroke="#1e3a8a" stroke-width="0.45"/>
  <text x="41" y="42" font-size="3.2" font-weight="bold" text-anchor="middle" fill="#1e3a8a">ESP32 DEVKIT</text>
  <text x="17" y="51" font-size="2.35" font-family="monospace">3V3   -&gt; Ladder + ADS VDD</text>
  <text x="17" y="59" font-size="2.35" font-family="monospace">IO21  -&gt; ADS1115 SDA</text>
  <text x="17" y="67" font-size="2.35" font-family="monospace">IO22  -&gt; ADS1115 SCL</text>
  <text x="17" y="75" font-size="2.35" font-family="monospace">GND   -&gt; Common GND</text>

  <rect x="84" y="34" width="66" height="50" fill="#fefce8" stroke="#b45309" stroke-width="0.45"/>
  <text x="117" y="42" font-size="3.2" font-weight="bold" text-anchor="middle" fill="#92400e">ADS1115 (0x48)</text>
  <text x="87" y="51" font-size="2.35" font-family="monospace">VDD = 3.3V · PGA ±4.096V</text>
  <text x="87" y="59" font-size="2.35" font-family="monospace">A0 &lt;- M4 SIG + 1M + 100nF</text>
  <text x="87" y="67" font-size="2.35" font-family="monospace">A1 &lt;- 3.3V Rail Reference</text>
  <text x="87" y="75" font-size="2.35" font-family="monospace">Ratio = V(A0) / V(A1)</text>

  <line x1="68" y1="59" x2="84" y2="59" stroke="#16a34a" stroke-width="0.65"/>
  <line x1="68" y1="67" x2="84" y2="67" stroke="#0284c7" stroke-width="0.65"/>

  <!-- Vector 3-Wire Ratiometric Ladder Schematic -->
  <rect x="14" y="96" width="136" height="98" fill="#f8fafc" stroke="#64748b" stroke-width="0.35"/>
  <text x="20" y="104.5" font-size="3.0" font-weight="bold" fill="#0f172a">3-WIRE RATIOMETRIC LADDER (${tk.nodes} NODES, ${tk.resistors}×1 kΩ)</text>
  <!-- +3.3V top rail & resistor chain -->
  <line x1="22" y1="114" x2="40" y2="114" stroke="#dc2626" stroke-width="0.6"/>
  <text x="20" y="112" font-size="2.2" font-family="monospace" fill="#dc2626">+3.3V</text>
  <rect x="40" y="111.5" width="16" height="5" fill="#dbeafe" stroke="#1d4ed8" stroke-width="0.35"/>
  <text x="48" y="115" font-size="2.0" text-anchor="middle" font-family="monospace">1kΩ Top</text>
  <line x1="56" y1="114" x2="56" y2="152" stroke="#0f172a" stroke-width="0.5"/>
  <!-- Mid ladder block -->
  <rect x="48" y="124" width="16" height="16" fill="#dbeafe" stroke="#1d4ed8" stroke-width="0.35"/>
  <text x="56" y="133" font-size="2.1" text-anchor="middle" font-family="monospace">${tk.nodes - 1}×1kΩ</text>
  <!-- Bottom guard resistor to GND -->
  <rect x="40" y="150" width="16" height="5" fill="#dbeafe" stroke="#1d4ed8" stroke-width="0.35"/>
  <text x="48" y="153.5" font-size="2.0" text-anchor="middle" font-family="monospace">1kΩ Bot</text>
  <line x1="22" y1="152.5" x2="40" y2="152.5" stroke="#1e293b" stroke-width="0.6"/>
  <text x="20" y="150.5" font-size="2.2" font-family="monospace" fill="#1e293b">GND</text>
  <!-- Reed taps into M4 Brass Rod (SIG) -->
  <line x1="56" y1="118" x2="94" y2="118" stroke="#0284c7" stroke-width="0.5"/>
  <line x1="56" y1="146" x2="94" y2="146" stroke="#0284c7" stroke-width="0.5"/>
  <text x="75" y="116.5" font-size="2.0" text-anchor="middle" font-family="monospace" fill="#0284c7">Reed N${tk.nodes}</text>
  <text x="75" y="144.5" font-size="2.0" text-anchor="middle" font-family="monospace" fill="#0284c7">Reed N01</text>
  <line x1="94" y1="114" x2="94" y2="150" stroke="#ca8a04" stroke-width="1.4"/>
  <text x="98" y="128" font-size="2.2" font-weight="bold" font-family="monospace" fill="#854d0e">M4 BRASS</text>
  <text x="98" y="132" font-size="2.2" font-weight="bold" font-family="monospace" fill="#854d0e">ROD (SIG)</text>
  <!-- Output to ADS1115 A0 with 1M & 100nF -->
  <line x1="94" y1="138" x2="142" y2="138" stroke="#ca8a04" stroke-width="0.6"/>
  <text x="142" y="136" font-size="2.2" text-anchor="end" font-family="monospace" fill="#92400e">ADS1115 A0</text>
  <line x1="116" y1="138" x2="116" y2="154" stroke="#334155" stroke-width="0.45"/>
  <rect x="112" y="142" width="8" height="7" fill="#fef3c7" stroke="#b45309" stroke-width="0.3"/>
  <text x="116" y="146.5" font-size="1.9" text-anchor="middle" font-family="monospace">1MΩ</text>
  <line x1="130" y1="138" x2="130" y2="154" stroke="#334155" stroke-width="0.45"/>
  <rect x="125" y="143" width="10" height="5" fill="#dcfce7" stroke="#16a34a" stroke-width="0.3"/>
  <text x="130" y="146.5" font-size="1.8" text-anchor="middle" font-family="monospace">100nF</text>
  <line x1="110" y1="154" x2="136" y2="154" stroke="#1e293b" stroke-width="0.5"/>
  <text x="123" y="158.5" font-size="2.0" text-anchor="middle" font-family="monospace">GND</text>
  <!-- Summary Specs -->
  <text x="20" y="170" font-size="2.35" fill="#0284c7">Dead-Zone Gate: ratio &lt; ${(0.5 / tk.resistors).toFixed(4)} -&gt; ESPHome holds last_valid_step</text>
  <text x="20" y="177.5" font-size="2.35" fill="#16a34a">Nominal Step: ${(3300 / tk.resistors).toFixed(1)} mV (~${Math.round(3300 / tk.resistors / 0.125)} ADS1115 cts @ 0.125 mV/LSB)</text>
  <text x="20" y="185" font-size="2.3" fill="#475569">Config: ${tk.esphomeFile} + esphome/water_tank_common.yaml</text>

  <!-- Expected Ratio Table (Aligned Explicit Columns) -->
  <text x="160" y="34" font-size="3.2" font-weight="bold" fill="#0f172a">EXPECTED 1 MΩ-LOADED RATIOS (3.3 V)</text>
  <rect x="160" y="38" width="126" height="6.8" fill="#0f172a"/>
  <text x="162" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">NODE</text>
  <text x="173" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">RATIO</text>
  <text x="189" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">VOLTS</text>
  <text x="206" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">CTS</text>
  <text x="225" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">NODE</text>
  <text x="236" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">RATIO</text>
  <text x="252" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">VOLTS</text>
  <text x="269" y="42.6" font-size="2.2" font-family="monospace" fill="#ffffff">CTS</text>
  ${tableRows.join('')}
</svg>`;
}

/** Generate clean AutoCAD R12 ASCII DXF matching the selected sheet (mm units). */
export function generateDxfForSheet(sheetNum = 1, { tankKey = '2.0m', washerOd = M.washerOd, washerBore = M.washerBore } = {}) {
  const tk = TANKS[tankKey] || TANKS['2.0m'];
  const entities = [];
  const addLine = (layer, x1, y1, x2, y2) => {
    entities.push(`0\nLINE\n8\n${layer}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0`);
  };
  const addCircle = (layer, cx, cy, r) => {
    entities.push(`0\nCIRCLE\n8\n${layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${r.toFixed(3)}`);
  };
  const addRect = (layer, x, y, w, h) => {
    addLine(layer, x, y, x + w, y);
    addLine(layer, x + w, y, x + w, y + h);
    addLine(layer, x + w, y + h, x, y + h);
    addLine(layer, x, y + h, x, y);
  };
  const addText = (layer, x, y, h, text) => {
    entities.push(`0\nTEXT\n8\n${layer}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n40\n${h.toFixed(2)}\n1\n${text}`);
  };

  const s = Number(sheetNum) || 1;
  if (s === 3) {
    // True 1:1 Fabrication DXF (Washer + Top-Cap Drill Pattern + 140x28 Jig)
    addCircle('PIPE_REF', 20, 20, M.pipeInnerR);
    addCircle('WASHER_OUTER', 20, 20, washerOd / 2);
    addCircle('WASHER_BORE', 20, 20, washerBore / 2);
    addRect('WASHER_SLOTS', 20 - 2.7, 20 + 3.4, 5.4, washerOd / 2 - 3.4);
    addRect('WASHER_SLOTS', 20 - 1.1, 20 - washerOd / 2, 2.2, washerOd / 2 - 4.0);
    // IP65 & Top-Cap drill template (1:1)
    addRect('IP65_BOX', 60, 0, M.ip65W, M.ip65D);
    addCircle('DRILL_M4', 60 + 42.5, 29.0, 2.1);
    addCircle('DRILL_WIRE', 60 + 42.5, 29.0 + 5.5, 1.65);
    addCircle('DRILL_MOUNT', 60 + 30.0, 29.0, 1.6);
    addCircle('DRILL_MOUNT', 60 + 55.0, 29.0, 1.6);
    // 140 x 28 mm Soldering Pitch Jig (1:1)
    addRect('SOLDER_JIG', 0, -48, 140.0, 28.0);
    [7.5, 70.0, 107.5, 132.5].forEach((d) => addRect('HEX_POCKETS', d - 3.3, -34 - 3.575, 6.6, 7.15));
    addText('ANNOT', 0, -56, 3.0, 'WATER LEVEL SENSOR v2 - 1:1 FABRICATION DXF (mm)');
  } else if (s === 2) {
    // True 1:1 Cross-Section @ y = 500 mm Coupler
    addCircle('PVC_OD', 0, 0, M.pipeOuterR);
    addCircle('PVC_ID', 0, 0, M.pipeInnerR);
    addCircle('ROD_M4', 0, 0, M.rodR);
    const rc = M.hexAc / 2;
    for (let k = 0; k < 6; k++) {
      const a0 = (k * 60 * Math.PI) / 180, a1 = ((k + 1) * 60 * Math.PI) / 180;
      addLine('HEX_COUPLER', rc * Math.cos(a0), rc * Math.sin(a0), rc * Math.cos(a1), rc * Math.sin(a1));
    }
    addCircle('REED_SWITCH', M.reedX, 4.9, M.reedR);
    addCircle('RESISTOR_1K', M.resX, 5.05, M.resR);
    addCircle('GND_WIRE', 0, -4.65, M.gndWireOd / 2);
    addText('ANNOT', -14, -16, 2.0, `CROSS SECTION y=500mm (${tk.label})`);
  } else {
    // General Assembly / Rod Cut Schedule DXF
    addRect('PIPE_OUTLINE', -M.pipeOuterR, 0, M.pipeOd, tk.rodLen);
    addRect('BRASS_ROD', -M.rodR, 0, M.rodOd, tk.rodLen);
    for (let k = 1; k <= tk.nodes; k++) {
      const y = tk.firstNodeY + (k - 1) * tk.pitch;
      addLine('REED_NODES', -12, y, 12, y);
    }
    for (let sg = 1; sg < tk.segments; sg++) {
      addLine('COUPLER_JOINTS', -18, sg * 500, 18, sg * 500);
    }
    addText('ANNOT', 20, tk.rodLen / 2, 12.0, `${tk.label} ROD ${tk.rodLen}mm PITCH ${tk.pitch}mm`);
  }

  return `0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n${entities.join('\n')}\n0\nENDSEC\n0\nEOF\n`;
}

/** Generate Cut-List & Expected ADS1115 Node Table CSV for the active tank. */
export function generateCutListCsv(tankKey = '2.0m') {
  const tk = TANKS[tankKey] || TANKS['2.0m'];
  const lines = [
    'Section,Index,Height_mm,Segment,Expected_Ratio,Voltage_3V3,ADS1115_Counts,Level_Pct,Notes',
    `Rod_Assembly,0,${tk.rodLen.toFixed(1)},${tk.segments}x500mm,1.0000,${M.vddNom.toFixed(3)},${Math.round(M.vddNom / M.adsLsbV)},100.0,"Top tail ${(tk.rodLen - (tk.firstNodeY + (tk.nodes - 1) * tk.pitch)).toFixed(2)} mm (>32.5 mm req)"`
  ];
  for (let k = 1; k <= tk.nodes; k++) {
    const y = tk.firstNodeY + (k - 1) * tk.pitch;
    const seg = Math.floor(y / 500) + 1;
    const ratio = expectedNodeRatio(k, tk.nodes);
    const v = ratio * M.vddNom;
    const cts = Math.round(v / M.adsLsbV);
    const pct = ((k - 1) / (tk.nodes - 1)) * 100;
    lines.push(`Reed_Node,${k},${y.toFixed(2)},Seg_${seg},${ratio.toFixed(5)},${v.toFixed(4)},${cts},${pct.toFixed(1)},"Option 1 M4 tag + 2x DIN 439 jam nuts"`);
  }
  return lines.join('\n') + '\n';
}
