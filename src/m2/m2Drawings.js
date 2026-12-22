/**
 * 4-Sheet Parametric Engineering Drawings Studio + AutoCAD R12 DXF + E24 LUT CSV Exporter
 * for the 3 x M2 (250 mm) Interlaced Brass Rod Water Level Sensor.
 * Pure JS (zero DOM / Three.js dependencies) — directly verified by Node.js unit tests.
 */
import { M2, M2_CONTROLLERS, M2_SHROUDS, getActiveE24Table } from './m2Constants.js';

function svgFrame(title, subtitle, body, w = 297, h = 210) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="#ffffff"/>
  <rect x="4" y="4" width="${w - 8}" height="${h - 8}" fill="none" stroke="#0f172a" stroke-width="0.45"/>
  <rect x="4" y="4" width="${w - 8}" height="15" fill="#f1f5f9" stroke="#0f172a" stroke-width="0.35"/>
  <text x="9" y="10.8" font-family="Arial,Helvetica,sans-serif" font-size="4.4" font-weight="bold" fill="#0f172a">${title}</text>
  <text x="9" y="16.2" font-family="Arial,Helvetica,sans-serif" font-size="2.6" fill="#475569">${subtitle}</text>
  <text x="${w - 8}" y="12.5" font-family="monospace" font-size="2.5" text-anchor="end" fill="#0369a1" font-weight="bold">3×M2 TRUSS v3 · UNITS: mm</text>
  ${body}
</svg>`;
}

/** Sheet 1: General Arrangement — N × 250 mm Modular Truss, Top-Cap Rigid Anchor & Bottom Thermal Float */
export function buildM2Sheet1Svg(st) {
  const mods = st.modules;
  const rodLen = mods * M2.modLen;
  const ctrl = M2_CONTROLLERS[st.controller] || M2_CONTROLLERS.nano5v;
  const shroud = M2_SHROUDS[st.shroud] || M2_SHROUDS['65'];

  // Scale full column vertically inside y = [38 .. 176]
  const topY = 44;
  const botY = 176;
  const spanPx = botY - topY;
  const yToSvg = (mm) => botY - (mm / rodLen) * spanPx;

  let modLines = '';
  for (let m = 0; m < mods; m++) {
    const y0 = yToSvg(m * 250);
    const y1 = yToSvg((m + 1) * 250);
    const ym = (y0 + y1) / 2;
    modLines += `<rect x="64" y="${y1.toFixed(1)}" width="12" height="${(y0 - y1).toFixed(1)}" fill="#fef9c3" fill-opacity="0.35" stroke="#ca8a04" stroke-width="0.3"/>`;
    modLines += `<text x="50" y="${ym.toFixed(1)}" font-family="monospace" font-size="2.5" text-anchor="end" fill="#334155">MOD ${m + 1}</text>`;
    // Mid-module spacer disc
    const yMid = yToSvg(m * 250 + 125);
    modLines += `<rect x="61" y="${(yMid - 0.9).toFixed(1)}" width="18" height="1.8" fill="#0ea5e9" stroke="#0369a1" stroke-width="0.2"/>`;
    // 250 mm standoff joint + abutting spacers
    if (m < mods - 1) {
      const yJ = yToSvg((m + 1) * 250);
      modLines += `<rect x="62.5" y="${(yJ - 2.2).toFixed(1)}" width="15" height="4.4" fill="#d97706" stroke="#78350f" stroke-width="0.3"/>`;
      modLines += `<rect x="61" y="${(yJ - 4.0).toFixed(1)}" width="18" height="1.6" fill="#0ea5e9"/>`;
      modLines += `<rect x="61" y="${(yJ + 2.4).toFixed(1)}" width="18" height="1.6" fill="#0ea5e9"/>`;
      modLines += `<line x1="82" y1="${yJ.toFixed(1)}" x2="104" y2="${yJ.toFixed(1)}" stroke="#0284c7" stroke-width="0.25" stroke-dasharray="1.2,0.8"/>`;
      modLines += `<text x="106" y="${(yJ + 0.9).toFixed(1)}" font-family="monospace" font-size="2.4" fill="#0284c7">y = ${(m + 1) * 250} mm · 3× Ø4.0×${st.couplerLen} Standoffs</text>`;
    }
  }

  const shroudRect = shroud.id !== 'none'
    ? `<rect x="46" y="${(topY - 2).toFixed(1)}" width="48" height="${(spanPx + 12).toFixed(1)}" fill="none" stroke="#64748b" stroke-width="0.4" stroke-dasharray="2.5,1.5"/>
       <text x="106" y="156" font-family="Arial,sans-serif" font-size="2.5" fill="#475569">Outer Shroud: ${shroud.label} (Ø${shroud.idMm} ID · 50 mm perfs · 28 mm floor gap)</text>`
    : `<text x="106" y="156" font-family="Arial,sans-serif" font-size="2.5" fill="#475569">Outer Shroud: None (Sheltered Tank)</text>`;

  const body = `
    <!-- Left Elevation Column -->
    ${shroudRect}
    <!-- 15 mm Inner Class 18 PVC Pipe -->
    <rect x="59" y="${(topY - 6).toFixed(1)}" width="22" height="${(spanPx + 18).toFixed(1)}" fill="#e2e8f0" fill-opacity="0.45" stroke="#0f172a" stroke-width="0.45"/>
    <!-- 3 x M2 Rods -->
    <line x1="66" y1="${(topY - 12).toFixed(1)}" x2="66" y2="${botY}" stroke="#2563eb" stroke-width="0.7"/>
    <line x1="70" y1="${(topY - 12).toFixed(1)}" x2="70" y2="${botY}" stroke="#475569" stroke-width="0.8"/>
    <line x1="74" y1="${(topY - 12).toFixed(1)}" x2="74" y2="${botY}" stroke="#059669" stroke-width="0.7"/>
    ${modLines}

    <!-- Top IP65 Box + Epoxy Plug -->
    <rect x="52" y="24" width="36" height="12" rx="1.5" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.4"/>
    <text x="70" y="31" font-family="monospace" font-size="2.4" text-anchor="middle" font-weight="bold" fill="#0f172a">IP65 85×58</text>
    <rect x="60.5" y="36" width="19" height="6" fill="#f59e0b" fill-opacity="0.65" stroke="#b45309" stroke-width="0.3"/>

    <!-- Magnetic Ring Float -->
    <rect x="53" y="${(yToSvg(rodLen * 0.48) - 5).toFixed(1)}" width="34" height="10" rx="2" fill="#fb923c" fill-opacity="0.65" stroke="#c2410c" stroke-width="0.4"/>

    <!-- Bottom Silicone Thermal Float Pad + Silica Gel Desiccant -->
    <rect x="61" y="${botY}" width="18" height="4" fill="#fb7185" stroke="#be123c" stroke-width="0.3"/>
    <rect x="63.5" y="${botY + 4.5}" width="13" height="6.5" fill="#f8fafc" stroke="#0284c7" stroke-width="0.3"/>
    <text x="70" y="${botY + 8.6}" font-family="monospace" font-size="1.9" text-anchor="middle" fill="#0369a1">SILICA</text>

    <!-- Engineering Callout Table (Right Side) -->
    <rect x="104" y="25" width="182" height="118" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.35"/>
    <text x="109" y="32" font-family="Arial,sans-serif" font-size="3.4" font-weight="bold" fill="#0f172a">BUILD CONFIGURATION &amp; MECHANICAL SUMMARY</text>
    <text x="109" y="39" font-family="monospace" font-size="2.6" fill="#334155">Active Span      : ${mods} × 250 mm = ${rodLen} mm (${mods * 10} physical nodes · 12.5 mm effective)</text>
    <text x="109" y="45" font-family="monospace" font-size="2.6" fill="#334155">Triangular Truss : 3 × M2 Brass Rods on 9.50 mm PCD (8.23 mm center-to-center)</text>
    <text x="109" y="51" font-family="monospace" font-size="2.6" fill="#334155">Outer Envelope   : Ø14.50 mm (with Ø5.0 M2 washers) in Ø${st.pipeId.toFixed(1)} mm ID Class 18 PVC</text>
    <text x="109" y="57" font-family="monospace" font-size="2.6" fill="#334155">Electrical Gaps  : 4.73 mm (washer→rod) / 3.23 mm (washer→washer) — Zero Heat-Shrink</text>
    <text x="109" y="63" font-family="monospace" font-size="2.6" fill="#334155">Spacer Discs     : Ø${st.discOd.toFixed(1)} × 2.0 mm PETG/Nylon · 3 × Ø${st.discBore.toFixed(1)} mm bores every 125 mm</text>
    <text x="109" y="69" font-family="monospace" font-size="2.6" fill="#334155">Top-Cap Anchor   : ${st.topStub ? '40 mm M2 Stub + ' : ''}15 mm Marine-Epoxy Plug + Ring Lugs + Double M2 Lock Nuts</text>
    <text x="109" y="75" font-family="monospace" font-size="2.6" fill="#334155">Bottom Float Pad : Unbolted Silicone/Foam Pad absorbs ~1.2 mm/m PVC thermal expansion</text>
    <text x="109" y="81" font-family="monospace" font-size="2.6" fill="#334155">Desiccant Guard  : 1–2 Silica Gel packets inside bottom cap protect 120–240 kΩ steps</text>
    <text x="109" y="87" font-family="monospace" font-size="2.6" fill="#0369a1">Controller       : ${ctrl.name} · R_pu = 10 kΩ (1%) + 100 nF on A0 &amp; A1</text>

    <line x1="109" y1="94" x2="281" y2="94" stroke="#cbd5e1" stroke-width="0.3"/>
    <text x="109" y="101" font-family="Arial,sans-serif" font-size="3.1" font-weight="bold" fill="#0f172a">ASSEMBLY WORKFLOW (CLAMP FIRST, SOLDER CENTER)</text>
    <text x="109" y="108" font-family="Arial,sans-serif" font-size="2.5" fill="#334155">1. Degrease M2 brass rods &amp; washers with IPA; zip M2 nuts to pitch using rubber drill mandrel.</text>
    <text x="109" y="114" font-family="Arial,sans-serif" font-size="2.5" fill="#334155">2. Rod 1 (GND): Clamp flat 180° U-hook reed leads: Nut → Ø5 Washer → U-Hook → Ø5 Washer → Nut.</text>
    <text x="109" y="120" font-family="Arial,sans-serif" font-size="2.5" fill="#334155">3. Rod 2 (ODD) &amp; Rod 3 (EVEN): Clamp 5 odd + 5 even E24 resistors per 250 mm module.</text>
    <text x="109" y="126" font-family="Arial,sans-serif" font-size="2.5" fill="#334155">4. Slide rods through Ø${st.discOd.toFixed(1)} spacer discs; 1-sec open-air center solder tack + trim tails.</text>
    <text x="109" y="132" font-family="Arial,sans-serif" font-size="2.5" fill="#334155">5. Threadlock outer nut faces with nail polish / Loctite 222; bench-test float on Module 1 first!</text>

    <!-- Bottom Dimension Callouts -->
    <text x="106" y="170" font-family="monospace" font-size="2.5" fill="#be123c" font-weight="bold">BOTTOM CAP: Unbolted Silicone Thermal Pad + Silica Gel Desiccant</text>
    <text x="106" y="177" font-family="monospace" font-size="2.5" fill="#0f172a">Total Rod Stock: ${mods * 3} × 250 mm M2 Brass · ${(mods - 1) * 3} × Standoffs (plus 3 if 40 mm Top Stub)</text>
  `;
  return svgFrame(
    `SHEET 1 OF 4 — 3×M2 INTERLACED TRIANGULAR TRUSS GA (${rodLen} mm)`,
    `Modular 250 mm Architecture · Rigid Top-Cap Anchor · Floating Silicone Bottom Pad · Silica Gel Guard`,
    body
  );
}

/** Sheet 2: Macro Cross-Section (9.5 mm PCD, Centered Core) & Vertical Coaxial Elevation */
export function buildM2Sheet2Svg(st) {
  const sc = 4.6;
  const cx = 78;
  const cy = 108;
  const rPcd = M2.pcdR;
  const pipeInnerR = st.pipeId / 2;

  const rods = [
    { deg: 90, name: 'Rod 1 (GND)', col: '#334155' },
    { deg: 210, name: 'Rod 2 (ODD · A0)', col: '#2563eb' },
    { deg: 330, name: 'Rod 3 (EVEN · A1)', col: '#059669' }
  ].map((r) => {
    const rad = (r.deg * Math.PI) / 180;
    return { ...r, x: cx + rPcd * sc * Math.cos(rad), y: cy - rPcd * sc * Math.sin(rad) };
  });

  const triPts = rods.map((r) => `${r.x.toFixed(1)},${r.y.toFixed(1)}`).join(' ');
  const rodSvg = rods
    .map(
      (r) => `
      <circle cx="${r.x.toFixed(1)}" cy="${r.y.toFixed(1)}" r="${(2.5 * sc).toFixed(1)}" fill="#fde68a" fill-opacity="0.6" stroke="#b45309" stroke-width="0.4"/>
      <circle cx="${r.x.toFixed(1)}" cy="${r.y.toFixed(1)}" r="${(2.0 * sc).toFixed(1)}" fill="none" stroke="#92400e" stroke-width="0.28" stroke-dasharray="1.3,0.9"/>
      <circle cx="${r.x.toFixed(1)}" cy="${r.y.toFixed(1)}" r="${(1.0 * sc).toFixed(1)}" fill="#d4a741" stroke="${r.col}" stroke-width="0.55"/>`
    )
    .join('');

  const body = `
    <!-- LEFT: Cross-Section inside 15 mm PVC (Centered Coaxial Reed & Resistor at cx, cy) -->
    <text x="78" y="30" font-family="Arial,sans-serif" font-size="3.4" font-weight="bold" text-anchor="middle" fill="#0f172a">CROSS-SECTION (CENTERED REED &amp; RES @ 0,0)</text>
    <circle cx="${cx}" cy="${cy}" r="${(M2.innerPipeR * sc).toFixed(1)}" fill="#e2e8f0" stroke="#64748b" stroke-width="0.45"/>
    <circle cx="${cx}" cy="${cy}" r="${(pipeInnerR * sc).toFixed(1)}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.55"/>
    <circle cx="${cx}" cy="${cy}" r="${((st.discOd / 2) * sc).toFixed(1)}" fill="none" stroke="#0284c7" stroke-width="0.35" stroke-dasharray="2,1"/>
    <circle cx="${cx}" cy="${cy}" r="${(rPcd * sc).toFixed(1)}" fill="none" stroke="#94a3b8" stroke-width="0.28" stroke-dasharray="1.4,1"/>
    <polygon points="${triPts}" fill="none" stroke="#cbd5e1" stroke-width="0.25"/>
    <!-- Clear Ø4.50 mm central bore circle between Ø5.0 mm washers -->
    <circle cx="${cx}" cy="${cy}" r="${(2.25 * sc).toFixed(1)}" fill="#e0f2fe" fill-opacity="0.35" stroke="#0284c7" stroke-width="0.28" stroke-dasharray="1.1,0.8"/>
    ${rodSvg}
    <!-- Radial leads from center (cx, cy) to Rod 1 (lower Y), Rod 2 & Rod 3 (higher Y) -->
    <line x1="${cx}" y1="${cy}" x2="${rods[0].x.toFixed(1)}" y2="${rods[0].y.toFixed(1)}" stroke="#334155" stroke-width="0.8"/>
    <line x1="${cx}" y1="${cy}" x2="${rods[1].x.toFixed(1)}" y2="${rods[1].y.toFixed(1)}" stroke="#2563eb" stroke-width="0.7" stroke-dasharray="1.5,0.8"/>
    <line x1="${cx}" y1="${cy}" x2="${rods[2].x.toFixed(1)}" y2="${rods[2].y.toFixed(1)}" stroke="#059669" stroke-width="0.7" stroke-dasharray="1.5,0.8"/>
    <!-- Centered Ø2.3 Resistor & Ø2.0 Reed coaxial circles -->
    <circle cx="${cx}" cy="${cy}" r="${(1.15 * sc).toFixed(1)}" fill="#38bdf8" fill-opacity="0.72" stroke="#0369a1" stroke-width="0.4"/>
    <circle cx="${cx}" cy="${cy}" r="${(1.0 * sc).toFixed(1)}" fill="#e0f2fe" stroke="#0f172a" stroke-width="0.32"/>

    <text x="${rods[0].x.toFixed(1)}" y="${(rods[0].y - 14).toFixed(1)}" font-family="monospace" font-size="2.6" text-anchor="middle" font-weight="bold" fill="#0f172a">Rod 1 (GND · Lower Nuts)</text>
    <text x="${(rods[1].x - 8).toFixed(1)}" y="${(rods[1].y + 17).toFixed(1)}" font-family="monospace" font-size="2.5" text-anchor="middle" font-weight="bold" fill="#2563eb">Rod 2 (ODD · Higher Y)</text>
    <text x="${(rods[2].x + 8).toFixed(1)}" y="${(rods[2].y + 17).toFixed(1)}" font-family="monospace" font-size="2.5" text-anchor="middle" font-weight="bold" fill="#059669">Rod 3 (EVEN · Higher Y)</text>
    <text x="78" y="172" font-family="monospace" font-size="2.5" text-anchor="middle" fill="#0284c7" font-weight="bold">Central Core: Ø4.50 mm Clear · +1.10 mm Radial Gap to All 3 Washers</text>
    <text x="78" y="178" font-family="monospace" font-size="2.4" text-anchor="middle" fill="#334155">Washer Env Ø14.50 mm · Pipe Clr ${(st.pipeId - 14.5).toFixed(2)} mm · W↔W Air Gap 3.23 mm</text>

    <!-- RIGHT: Vertical Coaxial Stack & y = 250 mm Standoff Elevation -->
    <line x1="152" y1="22" x2="152" y2="196" stroke="#cbd5e1" stroke-width="0.35"/>
    <text x="222" y="30" font-family="Arial,sans-serif" font-size="3.4" font-weight="bold" text-anchor="middle" fill="#0f172a">CENTERED VERTICAL STACK &amp; STAGGERED Y NUTS</text>

    <!-- Vertical M2 rods (Left: Rod 1 GND, Right: Rod 2/3 ODD/EVEN) -->
    <rect x="188" y="40" width="4" height="142" fill="#e5c158" stroke="#854d0e" stroke-width="0.3"/>
    <rect x="246" y="40" width="4" height="142" fill="#e5c158" stroke="#854d0e" stroke-width="0.3"/>
    <text x="190" y="37" font-family="monospace" font-size="2.2" text-anchor="middle" fill="#334155" font-weight="bold">Rod 1 GND</text>
    <text x="248" y="37" font-family="monospace" font-size="2.2" text-anchor="middle" fill="#2563eb" font-weight="bold">Rod 2/3 CH</text>

    <!-- 250 mm Standoffs + Abutting Spacer Discs at Top -->
    <rect x="186" y="48" width="8" height="18" fill="#d97706" stroke="#78350f" stroke-width="0.4"/>
    <rect x="244" y="48" width="8" height="18" fill="#d97706" stroke="#78350f" stroke-width="0.4"/>
    <rect x="174" y="43.5" width="90" height="4.5" fill="#0ea5e9" fill-opacity="0.75" stroke="#0369a1" stroke-width="0.35"/>
    <rect x="174" y="66" width="90" height="4.5" fill="#0ea5e9" fill-opacity="0.75" stroke="#0369a1" stroke-width="0.35"/>
    <text x="266" y="58" font-family="monospace" font-size="2.3" fill="#dc2626" font-weight="bold">y = 250 mm</text>

    <!-- Centerline (0, 0) dashed axis -->
    <line x1="219" y1="74" x2="219" y2="176" stroke="#94a3b8" stroke-width="0.28" stroke-dasharray="1.6,1.1"/>

    <!-- HIGHER Y Clamp Nuts on Rod 2/3 (Resistor Connection, y_svg = 92) -->
    <rect x="243" y="86.5" width="10" height="3.2" fill="#eab308" stroke="#78350f" stroke-width="0.3"/>
    <rect x="241.5" y="89.9" width="13" height="1.2" fill="#fde047" stroke="#854d0e" stroke-width="0.25"/>
    <rect x="242.5" y="91.3" width="11" height="1.6" fill="#cbd5e1" stroke="#334155" stroke-width="0.25"/>
    <rect x="241.5" y="93.1" width="13" height="1.2" fill="#fde047" stroke="#854d0e" stroke-width="0.25"/>
    <rect x="243" y="94.5" width="10" height="3.2" fill="#eab308" stroke="#78350f" stroke-width="0.3"/>
    <text x="258" y="93" font-family="monospace" font-size="2.2" fill="#2563eb" font-weight="bold">Res Nuts (+9.0)</text>

    <!-- Centered Vertical E24 Resistor on centerline x = 219 -->
    <path d="M 219,88 L 219,84 Q 219,82 222,84 L 242,92" fill="none" stroke="#475569" stroke-width="0.9"/>
    <rect x="215.2" y="88" width="7.6" height="19" rx="1.5" fill="#2563eb" stroke="#1e3a8a" stroke-width="0.4"/>
    <line x1="215.2" y1="93" x2="222.8" y2="93" stroke="#38bdf8" stroke-width="1.2"/>
    <line x1="215.2" y1="99" x2="222.8" y2="99" stroke="#0f172a" stroke-width="1.1"/>
    <line x1="215.2" y1="103" x2="222.8" y2="103" stroke="#b45309" stroke-width="1.1"/>

    <!-- Centered Open-Air Solder Tack on centerline x = 219 -->
    <line x1="219" y1="107" x2="219" y2="117" stroke="#475569" stroke-width="0.9"/>
    <circle cx="219" cy="112" r="2.6" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.4"/>
    <text x="225" y="113" font-family="monospace" font-size="2.1" fill="#0f172a" font-weight="bold">Solder Tack</text>

    <!-- Centered Vertical Glass Reed Switch on centerline x = 219 -->
    <rect x="215.8" y="117" width="6.4" height="38" rx="2.5" fill="#e0f2fe" fill-opacity="0.85" stroke="#0284c7" stroke-width="0.45"/>
    <line x1="219" y1="122" x2="219" y2="150" stroke="#334155" stroke-width="0.9"/>
    <path d="M 219,155 L 219,161 L 196,161" fill="none" stroke="#475569" stroke-width="0.9"/>

    <!-- LOWER Y Clamp Nuts on Rod 1 GND (Reed Switch Connection, y_svg = 161) -->
    <rect x="185" y="155.5" width="10" height="3.2" fill="#eab308" stroke="#78350f" stroke-width="0.3"/>
    <rect x="183.5" y="158.9" width="13" height="1.2" fill="#fde047" stroke="#854d0e" stroke-width="0.25"/>
    <rect x="184.5" y="160.3" width="11" height="1.6" fill="#cbd5e1" stroke="#334155" stroke-width="0.25"/>
    <rect x="183.5" y="162.1" width="13" height="1.2" fill="#fde047" stroke="#854d0e" stroke-width="0.25"/>
    <rect x="185" y="163.5" width="10" height="3.2" fill="#eab308" stroke="#78350f" stroke-width="0.3"/>
    <text x="155" y="162" font-family="monospace" font-size="2.2" fill="#334155" font-weight="bold">Reed Nuts (-8.2)</text>

    <text x="219" y="180" font-family="monospace" font-size="2.4" text-anchor="middle" font-weight="bold" fill="#0f172a">Reed &amp; Resistor Strictly Vertical @ (0,0) · Res Nuts +17.2 mm Higher Y</text>
    <text x="219" y="187" font-family="monospace" font-size="2.3" text-anchor="middle" fill="#0284c7">100% Concentric Magnetic Coupling · Zero Washer Contact (+1.10 mm Air Gap)</text>
  `;
  return svgFrame(
    `SHEET 2 OF 4 — CENTERED VERTICAL STACK, CROSS-SECTION & y=250 STANDOFF`,
    `Coaxial Reed + E24 Resistor on (0,0) · Higher-Y Resistor Nuts vs Lower-Y GND Reed Nuts`,
    body
  );
}

/** Sheet 3: 1:1 Printable Spacer Disc Template (Ø15.5 mm) + Top-Cap Drill Guide + 20 mm Scale Check */
export function buildM2Sheet3Svg(st) {
  const rOut = st.discOd / 2;
  const rHole = st.discBore / 2;
  const rPcd = M2.pcdR;
  const angles = M2.rodAnglesDeg;

  const holes11 = (cx, cy) =>
    angles
      .map((a) => {
        const rad = (a * Math.PI) / 180;
        return `<circle cx="${(cx + rPcd * Math.cos(rad)).toFixed(3)}" cy="${(cy - rPcd * Math.sin(rad)).toFixed(3)}" r="${rHole.toFixed(3)}" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>`;
      })
      .join('');

  const holes41 = (cx, cy, sc) =>
    angles
      .map((a) => {
        const rad = (a * Math.PI) / 180;
        const hx = cx + rPcd * sc * Math.cos(rad);
        const hy = cy - rPcd * sc * Math.sin(rad);
        return `
          <circle cx="${hx.toFixed(2)}" cy="${hy.toFixed(2)}" r="${(rHole * sc).toFixed(2)}" fill="#ffffff" stroke="#0f172a" stroke-width="0.4"/>
          <circle cx="${hx.toFixed(2)}" cy="${hy.toFixed(2)}" r="${(2.5 * sc).toFixed(2)}" fill="none" stroke="#d97706" stroke-width="0.3" stroke-dasharray="1.4,0.9"/>`;
      })
      .join('');

  const body = `
    <!-- 1:1 Spacer Disc Template -->
    <text x="48" y="34" font-family="Arial,sans-serif" font-size="3.4" font-weight="bold" text-anchor="middle" fill="#0f172a">1:1 PRINTABLE SPACER DISC</text>
    <circle cx="48" cy="58" r="${(st.pipeId / 2).toFixed(3)}" fill="none" stroke="#dc2626" stroke-width="0.28" stroke-dasharray="1.5,1"/>
    <circle cx="48" cy="58" r="${rOut.toFixed(3)}" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.35"/>
    <circle cx="48" cy="58" r="${rPcd.toFixed(3)}" fill="none" stroke="#0284c7" stroke-width="0.2" stroke-dasharray="1,0.8"/>
    ${holes11(48, 58)}
    <text x="48" y="74" font-family="monospace" font-size="2.3" text-anchor="middle" fill="#0f172a">Ø${st.discOd.toFixed(1)} × 2.0 mm · 3×Ø${st.discBore.toFixed(1)}</text>

    <!-- 1:1 Top-Cap Epoxy Potting Collar & Drill Guide -->
    <text x="48" y="96" font-family="Arial,sans-serif" font-size="3.4" font-weight="bold" text-anchor="middle" fill="#0f172a">1:1 TOP-CAP DRILL GUIDE</text>
    <circle cx="48" cy="122" r="12.0" fill="#ccfbf1" stroke="#0f766e" stroke-width="0.35"/>
    <circle cx="48" cy="122" r="8.15" fill="none" stroke="#0f766e" stroke-width="0.25" stroke-dasharray="1.2,0.8"/>
    <rect x="45.8" y="127.4" width="4.4" height="6.8" fill="#ffffff" stroke="#0f766e" stroke-width="0.25"/>
    ${holes11(48, 122)}
    <text x="48" y="141" font-family="monospace" font-size="2.3" text-anchor="middle" fill="#0f766e">Ø24 Flange · Ø16.3 Spigot · -Y Epoxy Pour</text>

    <!-- 20.0 mm Calibration Scale Check Bar -->
    <g transform="translate(28, 166)">
      <line x1="0" y1="0" x2="40" y2="0" stroke="#0f172a" stroke-width="0.5"/>
      <line x1="0" y1="-3" x2="0" y2="3" stroke="#0f172a" stroke-width="0.5"/>
      <line x1="20" y1="-3" x2="20" y2="3" stroke="#0284c7" stroke-width="0.5"/>
      <line x1="40" y1="-3" x2="40" y2="3" stroke="#0f172a" stroke-width="0.5"/>
      <text x="10" y="6.5" font-family="monospace" font-size="2.5" text-anchor="middle" font-weight="bold" fill="#0284c7">20.0 mm</text>
      <text x="30" y="6.5" font-family="monospace" font-size="2.5" text-anchor="middle" font-weight="bold" fill="#0f172a">40.0 mm CHECK</text>
    </g>
    <text x="48" y="182" font-family="Arial,sans-serif" font-size="2.3" text-anchor="middle" fill="#dc2626">Print at 100% scale — measure bar with calipers!</text>

    <!-- 4:1 Dimensioned Detail -->
    <line x1="98" y1="22" x2="98" y2="196" stroke="#cbd5e1" stroke-width="0.35"/>
    <text x="194" y="34" font-family="Arial,sans-serif" font-size="3.6" font-weight="bold" text-anchor="middle" fill="#0f172a">4:1 SPACER DISC DIMENSIONED DETAIL (PETG / NYLON)</text>
    <circle cx="194" cy="110" r="${(st.pipeId / 2 * 4).toFixed(2)}" fill="none" stroke="#dc2626" stroke-width="0.35" stroke-dasharray="2.2,1.2"/>
    <circle cx="194" cy="110" r="${(rOut * 4).toFixed(2)}" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.5"/>
    <circle cx="194" cy="110" r="${(rPcd * 4).toFixed(2)}" fill="none" stroke="#0284c7" stroke-width="0.3" stroke-dasharray="1.8,1"/>
    ${holes41(194, 110, 4)}
    <text x="194" y="160" font-family="monospace" font-size="2.7" text-anchor="middle" font-weight="bold" fill="#0284c7">
      OD Ø${st.discOd.toFixed(1)} mm · 9.50 mm PCD · 3× Ø${st.discBore.toFixed(1)} Bores · 0.30 mm Rim Chamfer
    </text>
    <text x="194" y="168" font-family="monospace" font-size="2.5" text-anchor="middle" fill="#334155">
      Outer Rim Wall: ${(rOut - rPcd - rHole).toFixed(2)} mm · Inter-Hole Web: ${(M2.pcd * Math.sin(Math.PI / 3) - st.discBore).toFixed(2)} mm · Print Flat, 0 Supports, 100% Infill
    </text>
    <text x="194" y="176" font-family="monospace" font-size="2.4" text-anchor="middle" fill="#b45309">
      Gold Dashed Circles = Ø5.0 mm M2 Brass Washers (3.23 mm clear air gap between adjacent washers)
    </text>
  `;
  return svgFrame(
    `SHEET 3 OF 4 — 1:1 SPACER DISC & TOP-CAP DRILL GUIDE`,
    `Verify 20.0 / 40.0 mm scale bar before drilling · Companion STLs: m2_truss_spacer_disc_${st.discOd.toFixed(1)}mm.stl & m2_truss_top_epoxy_collar.stl`,
    body
  );
}

/** Sheet 4: Dual-Channel Interlaced Schematic + Full 20-Row E24 Lookup Table (Vector X-Columns!) */
export function buildM2Sheet4Svg(st) {
  const ctrl = M2_CONTROLLERS[st.controller] || M2_CONTROLLERS.nano5v;
  const table = getActiveE24Table(st.modules, st.controller);
  const displayRows = table.slice(0, 20);

  let tableSvg = '';
  const tx = [156, 168, 186, 204, 224, 246, 266];
  tableSvg += `
    <rect x="152" y="25" width="136" height="9" fill="#0f172a"/>
    <text x="${tx[0]}" y="31" font-family="monospace" font-size="2.5" font-weight="bold" fill="#ffffff">k</text>
    <text x="${tx[1]}" y="31" font-family="monospace" font-size="2.5" font-weight="bold" fill="#38bdf8">ODD</text>
    <text x="${tx[2]}" y="31" font-family="monospace" font-size="2.5" font-weight="bold" fill="#34d399">EVEN</text>
    <text x="${tx[3]}" y="31" font-family="monospace" font-size="2.5" font-weight="bold" fill="#facc15">E24 R_k</text>
    <text x="${tx[4]}" y="31" font-family="monospace" font-size="2.5" font-weight="bold" fill="#ffffff">V_pin</text>
    <text x="${tx[5]}" y="31" font-family="monospace" font-size="2.5" font-weight="bold" fill="#ffffff">ADC</text>
    <text x="${tx[6]}" y="31" font-family="monospace" font-size="2.5" font-weight="bold" fill="#cbd5e1">Z_src</text>
  `;

  displayRows.forEach((r, idx) => {
    const ry = 39 + idx * 7.6;
    const bg = idx % 2 === 0 ? '#f8fafc' : '#ffffff';
    tableSvg += `
      <rect x="152" y="${(ry - 5).toFixed(1)}" width="136" height="7.6" fill="${bg}" stroke="#e2e8f0" stroke-width="0.2"/>
      <text x="${tx[0]}" y="${ry.toFixed(1)}" font-family="monospace" font-size="2.4" font-weight="bold" fill="#0f172a">${r.k}</text>
      <text x="${tx[1]}" y="${ry.toFixed(1)}" font-family="monospace" font-size="2.4" fill="#0369a1">${r.oddY.toFixed(1)}</text>
      <text x="${tx[2]}" y="${ry.toFixed(1)}" font-family="monospace" font-size="2.4" fill="#047857">${r.evenY.toFixed(1)}</text>
      <text x="${tx[3]}" y="${ry.toFixed(1)}" font-family="monospace" font-size="2.4" font-weight="bold" fill="#0f172a">${r.label}</text>
      <text x="${tx[4]}" y="${ry.toFixed(1)}" font-family="monospace" font-size="2.4" fill="#334155">${r.expectedV.toFixed(2)}V</text>
      <text x="${tx[5]}" y="${ry.toFixed(1)}" font-family="monospace" font-size="2.4" font-weight="bold" fill="#0f172a">${r.expectedAdc}</text>
      <text x="${tx[6]}" y="${ry.toFixed(1)}" font-family="monospace" font-size="2.3" fill="#64748b">${(r.zSrc / 1000).toFixed(2)}k</text>
    `;
  });

  const body = `
    <!-- LEFT: Vector Dual-Channel Interlaced Schematic -->
    <text x="78" y="30" font-family="Arial,sans-serif" font-size="3.3" font-weight="bold" text-anchor="middle" fill="#0f172a">DUAL-CHANNEL INTERLACED SCHEMATIC</text>

    <!-- +Vdd Rail -->
    <line x1="18" y1="40" x2="136" y2="40" stroke="#dc2626" stroke-width="0.7"/>
    <text x="20" y="38" font-family="monospace" font-size="2.6" font-weight="bold" fill="#dc2626">+${ctrl.vdd.toFixed(1)}V RAIL (${ctrl.shortName})</text>

    <!-- Two 10k 1% Pull-Ups -->
    <line x1="44" y1="40" x2="44" y2="48" stroke="#dc2626" stroke-width="0.5"/>
    <rect x="40" y="48" width="8" height="16" fill="#dbeafe" stroke="#2563eb" stroke-width="0.45"/>
    <text x="37" y="57" font-family="monospace" font-size="2.3" text-anchor="end" fill="#1e40af" font-weight="bold">10kΩ 1%</text>

    <line x1="108" y1="40" x2="108" y2="48" stroke="#dc2626" stroke-width="0.5"/>
    <rect x="104" y="48" width="8" height="16" fill="#d1fae5" stroke="#059669" stroke-width="0.45"/>
    <text x="115" y="57" font-family="monospace" font-size="2.3" fill="#047857" font-weight="bold">10kΩ 1%</text>

    <!-- A0 (ODD) and A1 (EVEN) Sense Nodes + 100 nF Filter Caps -->
    <line x1="44" y1="64" x2="44" y2="122" stroke="#2563eb" stroke-width="0.8"/>
    <circle cx="44" cy="74" r="1.4" fill="#2563eb"/>
    <line x1="44" y1="74" x2="18" y2="74" stroke="#2563eb" stroke-width="0.5"/>
    <text x="16" y="72.5" font-family="monospace" font-size="2.5" font-weight="bold" fill="#2563eb">→ A0</text>
    <!-- 100 nF Cap A0 -->
    <line x1="44" y1="84" x2="62" y2="84" stroke="#d97706" stroke-width="0.45"/>
    <line x1="62" y1="81" x2="62" y2="87" stroke="#b45309" stroke-width="0.7"/>
    <line x1="64.5" y1="81" x2="64.5" y2="87" stroke="#b45309" stroke-width="0.7"/>
    <line x1="64.5" y1="84" x2="76" y2="84" stroke="#334155" stroke-width="0.45"/>
    <text x="58" y="80" font-family="monospace" font-size="2.1" fill="#b45309" font-weight="bold">100nF</text>

    <line x1="108" y1="64" x2="108" y2="122" stroke="#059669" stroke-width="0.8"/>
    <circle cx="108" cy="74" r="1.4" fill="#059669"/>
    <line x1="108" y1="74" x2="136" y2="74" stroke="#059669" stroke-width="0.5"/>
    <text x="137" y="72.5" font-family="monospace" font-size="2.5" font-weight="bold" fill="#059669">A1 ←</text>
    <!-- 100 nF Cap A1 -->
    <line x1="108" y1="84" x2="92" y2="84" stroke="#d97706" stroke-width="0.45"/>
    <line x1="92" y1="81" x2="92" y2="87" stroke="#b45309" stroke-width="0.7"/>
    <line x1="89.5" y1="81" x2="89.5" y2="87" stroke="#b45309" stroke-width="0.7"/>
    <line x1="89.5" y1="84" x2="76" y2="84" stroke="#334155" stroke-width="0.45"/>
    <text x="90" y="80" font-family="monospace" font-size="2.1" fill="#b45309" font-weight="bold">100nF</text>

    <!-- Central Rod 1 (GND) Bus -->
    <line x1="76" y1="74" x2="76" y2="146" stroke="#334155" stroke-width="1.1"/>
    <text x="76" y="70" font-family="monospace" font-size="2.4" text-anchor="middle" font-weight="bold" fill="#0f172a">ROD 1 (GND)</text>
    <text x="34" y="102" font-family="monospace" font-size="2.3" text-anchor="end" font-weight="bold" fill="#2563eb">ROD 2 (ODD)</text>
    <text x="118" y="102" font-family="monospace" font-size="2.3" font-weight="bold" fill="#059669">ROD 3 (EVEN)</text>

    <!-- Representative Interlaced Reed + E24 Rungs -->
    <rect x="48" y="100" width="10" height="4.5" fill="#93c5fd" stroke="#1d4ed8" stroke-width="0.3"/>
    <line x1="44" y1="102.2" x2="48" y2="102.2" stroke="#2563eb" stroke-width="0.4"/>
    <line x1="58" y1="102.2" x2="65" y2="102.2" stroke="#334155" stroke-width="0.4"/>
    <line x1="65" y1="102.2" x2="72" y2="99.5" stroke="#0f172a" stroke-width="0.5"/>
    <line x1="72" y1="102.2" x2="76" y2="102.2" stroke="#334155" stroke-width="0.4"/>
    <text x="48" y="98.5" font-family="monospace" font-size="2.0" fill="#1d4ed8">R_k + Reed (ODD)</text>

    <rect x="94" y="114" width="10" height="4.5" fill="#6ee7b7" stroke="#047857" stroke-width="0.3"/>
    <line x1="104" y1="116.2" x2="108" y2="116.2" stroke="#059669" stroke-width="0.4"/>
    <line x1="87" y1="116.2" x2="94" y2="116.2" stroke="#334155" stroke-width="0.4"/>
    <line x1="76" y1="116.2" x2="80" y2="116.2" stroke="#334155" stroke-width="0.4"/>
    <line x1="80" y1="116.2" x2="87" y2="113.5" stroke="#0f172a" stroke-width="0.5"/>
    <text x="84" y="112.5" font-family="monospace" font-size="2.0" fill="#047857">Reed + R_k (EVEN)</text>

    <!-- Decoding Truth Table Box -->
    <rect x="12" y="150" width="132" height="44" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.35"/>
    <text x="16" y="156.5" font-family="Arial,sans-serif" font-size="2.9" font-weight="bold" fill="#0f172a">INTERLACED 12.5 mm DECODING LOGIC</text>
    <text x="16" y="163" font-family="monospace" font-size="2.3" fill="#0369a1">A0 = k,    A1 = OPEN (&gt;${ctrl.openThreshold}) → ODD Height (2k - 1)</text>
    <text x="16" y="169" font-family="monospace" font-size="2.3" fill="#b45309">A0 = k,    A1 = k              → Exact 12.5 mm Midpoint</text>
    <text x="16" y="175" font-family="monospace" font-size="2.3" fill="#047857">A0 = OPEN, A1 = k              → EVEN Height (2k)</text>
    <text x="16" y="181" font-family="monospace" font-size="2.3" fill="#b45309">A0 = k+1,  A1 = k              → Exact 12.5 mm Midpoint</text>
    <text x="16" y="187" font-family="monospace" font-size="2.3" fill="#dc2626" font-weight="bold">|Step(A0) - Step(A1)| &gt; 1      → STUCK-REED FAULT FLAG</text>

    <!-- RIGHT: Full E24 Lookup Table -->
    ${tableSvg}
    <text x="220" y="196" font-family="monospace" font-size="2.3" text-anchor="middle" fill="#475569">
      R_pu = 10 kΩ (1%) · ${table.length > 20 ? `Showing first 20 of ${table.length} steps (export E24 CSV for full table)` : 'Duplicate identically on Rod 2 (ODD) and Rod 3 (EVEN)'}
    </text>
  `;
  return svgFrame(
    `SHEET 4 OF 4 — INTERLACED ODD/EVEN WIRING & 20-VALUE E24 LUT`,
    `${ctrl.name} · ${ctrl.busNote} · 100 nF Filter Caps stabilize 9.60 kΩ Step-20 Impedance`,
    body
  );
}

export function getM2DrawingSvg(sheetNum, st) {
  if (sheetNum === 2) return buildM2Sheet2Svg(st);
  if (sheetNum === 3) return buildM2Sheet3Svg(st);
  if (sheetNum === 4) return buildM2Sheet4Svg(st);
  return buildM2Sheet1Svg(st);
}

/** AutoCAD R12 DXF generator for the 3 x M2 Spacer Disc (1:1 mm for laser/CNC/CAD). */
export function buildM2SpacerDxf(st) {
  const rOut = (st.discOd || 15.5) / 2;
  const rHole = (st.discBore || 2.2) / 2;
  const rPcd = M2.pcdR;
  const lines = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];

  const addCircle = (layer, cx, cy, r) => {
    lines.push('0', 'CIRCLE', '8', layer, '10', cx.toFixed(4), '20', cy.toFixed(4), '30', '0.0', '40', r.toFixed(4));
  };

  addCircle('OUTER_RIM', 0, 0, rOut);
  addCircle('PCD_REF', 0, 0, rPcd);
  addCircle('PIPE_ID_REF', 0, 0, (st.pipeId || 17.0) / 2);
  for (const deg of M2.rodAnglesDeg) {
    const rad = (deg * Math.PI) / 180;
    addCircle('M2_BORES', rPcd * Math.cos(rad), rPcd * Math.sin(rad), rHole);
  }

  lines.push('0', 'ENDSEC', '0', 'EOF');
  return lines.join('\n');
}

/** Exports the active E24 resistor lookup table as a clean CSV for firmware headers or shopping lists. */
export function buildM2E24Csv(st) {
  const table = getActiveE24Table(st.modules, st.controller);
  const header = 'Step_k,ODD_Height_mm,EVEN_Height_mm,E24_Ohms,E24_Label,Expected_V,Expected_ADC,Source_Z_Ohms';
  const rows = table.map(
    (r) => `${r.k},${r.oddY.toFixed(1)},${r.evenY.toFixed(1)},${r.ohms},"${r.label}",${r.expectedV.toFixed(3)},${r.expectedAdc},${Math.round(r.zSrc)}`
  );
  return [header, ...rows].join('\n');
}
