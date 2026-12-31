/**
 * Crisp Parametric 2D Engineering Cross-Section SVG Generator (Axial Section A-A + Radial Section B-B)
 * for float-build-cad.html — clearly shows white AS/NZS 1477 pressure PVC vs grey AS/NZS 1260 DWV PVC,
 * nested joint zones, solvent-cement fillets, sealed air cavity, DN20/DN15 glide gap, and shroud clearance!
 */

export function renderFloatCrossSectionSvg(ev, st) {
  const { opt, lengthMm } = ev;
  const W = 540;
  const H = 370;

  // Left half: Axial Section A-A (cx = 175); Right half: Radial Section B-B (cx = 415)
  const axCx = 175;
  const axCy = 185;
  const sc = Math.min(1.22, 235 / Math.max(ev.totalHeightMm, 140));

  const rGuide = (opt.guideOd / 2) * sc;
  const rInId = (opt.innerId / 2) * sc;
  const rInOd = (opt.innerOd / 2) * sc;
  const rOutId = (opt.outerId / 2) * sc;
  const rOutOd = (opt.outerOd / 2) * sc;
  const rCoupOd = (opt.couplingOd / 2) * sc;
  const rRedOd = (opt.reducerSocketOd / 2) * sc;
  const eccPx = (opt.eccentricOffsetMm || 0) * sc;

  const hPipe = lengthMm * sc;
  const hInner = ev.totalHeightMm * sc;
  const yTop = axCy - hPipe / 2;
  const yBot = axCy + hPipe / 2;
  const yInTop = axCy - hInner / 2;
  const yInBot = axCy + hInner / 2;

  const isHybrid = opt.id === 'dwv50_hybrid';
  const isTaper = opt.id === 'dwv100_taper';
  const isFoam = opt.id === 'foam_collar';
  const isPdf = opt.id === 'pdf_baseline';

  const dwvFill = '#94a3b8';
  const pressFill = '#e2e8f0';
  const cementFill = '#3b82f6';

  let axialParts = '';

  // Optional Shroud walls in axial view
  if (ev.shroudId) {
    const rSh = (ev.shroudId / 2) * sc;
    const shCol = ev.shroudFits ? '#64748b' : '#f43f5e';
    const shTxtCol = ev.shroudFits ? '#94a3b8' : '#fb7185';
    axialParts += `
      <rect x="${(axCx - rSh - 4).toFixed(1)}" y="24" width="4" height="320" fill="${shCol}" opacity="0.55" />
      <rect x="${(axCx + rSh).toFixed(1)}" y="24" width="4" height="320" fill="${shCol}" opacity="0.55" />
      <text x="${(axCx + rSh + 6).toFixed(1)}" y="38" fill="${shTxtCol}" font-size="9" font-family="monospace">DN${st.shroud} (${ev.shroudId} ID)</text>
    `;
  }

  // Waterline draft line
  const yWater = yBot - (ev.draftPct / 100) * hPipe;
  axialParts += `
    <line x1="20" y1="${yWater.toFixed(1)}" x2="310" y2="${yWater.toFixed(1)}" stroke="#0ea5e9" stroke-width="1.2" stroke-dasharray="5 3" />
    <text x="24" y="${(yWater - 4).toFixed(1)}" fill="#38bdf8" font-size="8.5" font-family="monospace">WL ${ev.draftPct.toFixed(0)}%</text>
  `;

  // Stationary DN15 probe pipe + 3xM2 brass center
  axialParts += `
    <rect x="${(axCx - rGuide).toFixed(1)}" y="22" width="${(rGuide * 2).toFixed(1)}" height="324" fill="#cbd5e1" opacity="0.24" stroke="#64748b" stroke-width="0.8" />
    <line x1="${(axCx - 3).toFixed(1)}" y1="22" x2="${(axCx - 3).toFixed(1)}" y2="346" stroke="#eab308" stroke-width="1.3" />
    <line x1="${(axCx + 3).toFixed(1)}" y1="22" x2="${(axCx + 3).toFixed(1)}" y2="346" stroke="#eab308" stroke-width="1.3" />
  `;

  // Inner DN20 / DN25 pressure PVC pipe walls (left & right)
  if (!isPdf) {
    const wIn = Math.max(2.2, rInOd - rInId);
    axialParts += `
      <rect x="${(axCx - rInOd).toFixed(1)}" y="${yInTop.toFixed(1)}" width="${wIn.toFixed(1)}" height="${hInner.toFixed(1)}" fill="${pressFill}" stroke="#334155" stroke-width="0.8" />
      <rect x="${(axCx + rInId).toFixed(1)}" y="${yInTop.toFixed(1)}" width="${wIn.toFixed(1)}" height="${hInner.toFixed(1)}" fill="${pressFill}" stroke="#334155" stroke-width="0.8" />
    `;
  }

  // Outer buoyancy chamber & end fittings
  if (isFoam) {
    const wFoam = rOutOd - rInOd;
    axialParts += `
      <rect x="${(axCx - rOutOd).toFixed(1)}" y="${yTop.toFixed(1)}" width="${wFoam.toFixed(1)}" height="${hPipe.toFixed(1)}" fill="#38bdf8" opacity="0.38" stroke="#0284c7" stroke-width="1" />
      <rect x="${(axCx + rInOd).toFixed(1)}" y="${yTop.toFixed(1)}" width="${wFoam.toFixed(1)}" height="${hPipe.toFixed(1)}" fill="#38bdf8" opacity="0.38" stroke="#0284c7" stroke-width="1" />
    `;
  } else if (isPdf) {
    const wPdf = Math.max(2.5, rOutOd - rOutId);
    axialParts += `
      <rect x="${(axCx - rOutOd).toFixed(1)}" y="${yTop.toFixed(1)}" width="${wPdf.toFixed(1)}" height="${hPipe.toFixed(1)}" fill="#fda4af" stroke="#be123c" stroke-width="0.9" />
      <rect x="${(axCx + rOutId).toFixed(1)}" y="${yTop.toFixed(1)}" width="${wPdf.toFixed(1)}" height="${hPipe.toFixed(1)}" fill="#fda4af" stroke="#be123c" stroke-width="0.9" />
    `;
  } else {
    const oCx = axCx + eccPx;
    const wOut = Math.max(2.2, rOutOd - rOutId);
    const outFill = opt.id.startsWith('dwv') ? dwvFill : pressFill;

    // Sealed dry air chamber tint
    axialParts += `
      <rect x="${(oCx - rOutId).toFixed(1)}" y="${yTop.toFixed(1)}" width="${(oCx - rOutId < axCx - rInOd ? (axCx - rInOd) - (oCx - rOutId) : 0).toFixed(1)}" height="${hPipe.toFixed(1)}" fill="#38bdf8" opacity="0.09" />
      <rect x="${(axCx + rInOd).toFixed(1)}" y="${yTop.toFixed(1)}" width="${Math.max(0, (oCx + rOutId) - (axCx + rInOd)).toFixed(1)}" height="${hPipe.toFixed(1)}" fill="#38bdf8" opacity="0.09" />
    `;

    // Magnet carrier blocks inside dry annulus
    const carH = Math.min(hPipe * 0.72, 130);
    const carY = axCy - carH / 2;
    const carW = Math.max(4, Math.min(11, rOutId - rInOd - 2));
    axialParts += `
      <rect x="${(axCx - rInOd - carW - 1).toFixed(1)}" y="${carY.toFixed(1)}" width="${carW.toFixed(1)}" height="${carH.toFixed(1)}" fill="#f97316" opacity="0.55" stroke="#ea580c" stroke-width="0.8" />
      <rect x="${(axCx + rInOd + 1).toFixed(1)}" y="${carY.toFixed(1)}" width="${carW.toFixed(1)}" height="${carH.toFixed(1)}" fill="#f97316" opacity="0.55" stroke="#ea580c" stroke-width="0.8" />
    `;

    // Outer pipe walls (grey DWV or white Pressure)
    axialParts += `
      <rect x="${(oCx - rOutOd).toFixed(1)}" y="${yTop.toFixed(1)}" width="${wOut.toFixed(1)}" height="${hPipe.toFixed(1)}" fill="${outFill}" stroke="#1e293b" stroke-width="0.9" />
      <rect x="${(oCx + rOutId).toFixed(1)}" y="${yTop.toFixed(1)}" width="${wOut.toFixed(1)}" height="${hPipe.toFixed(1)}" fill="${outFill}" stroke="#1e293b" stroke-width="0.9" />
    `;

    // Top & bottom fittings!
    const drawEndStack = (isTop) => {
      const dir = isTop ? -1 : 1;
      const yEdge = isTop ? yTop : yBot;
      if (isHybrid) {
        // 1. Grey 50mm DWV coupling (overlaps outer 50mm DWV pipe AND receives white 40x20 coupling!)
        const coupH = 26 * sc;
        const yC = isTop ? yEdge - coupH * 0.55 : yEdge - coupH * 0.45;
        const wC = Math.max(2.6, rCoupOd - rOutOd + 1.5);
        axialParts += `
          <rect x="${(axCx - rCoupOd).toFixed(1)}" y="${yC.toFixed(1)}" width="${wC.toFixed(1)}" height="${coupH.toFixed(1)}" fill="${dwvFill}" stroke="#0f172a" stroke-width="0.9" />
          <rect x="${(axCx + rCoupOd - wC).toFixed(1)}" y="${yC.toFixed(1)}" width="${wC.toFixed(1)}" height="${coupH.toFixed(1)}" fill="${dwvFill}" stroke="#0f172a" stroke-width="0.9" />
        `;
        // 2. White 40x20 pressure reducing coupling nested INSIDE the 50mm DWV coupling & over DN20 pipe!
        const redH = 24 * sc;
        const yR = isTop ? yC - redH * 0.45 : yC + coupH - redH * 0.55;
        const wR = Math.max(3, rRedOd - rInOd);
        axialParts += `
          <rect x="${(axCx - rRedOd).toFixed(1)}" y="${yR.toFixed(1)}" width="${wR.toFixed(1)}" height="${redH.toFixed(1)}" fill="${pressFill}" stroke="#0f172a" stroke-width="0.9" />
          <rect x="${(axCx + rInOd).toFixed(1)}" y="${yR.toFixed(1)}" width="${wR.toFixed(1)}" height="${redH.toFixed(1)}" fill="${pressFill}" stroke="#0f172a" stroke-width="0.9" />
        `;
        // 3. Blue gap-filling solvent-cement nest highlights
        const yGlue = isTop ? yC + 2 : yC + coupH - 2;
        axialParts += `
          <circle cx="${(axCx - rRedOd).toFixed(1)}" cy="${yGlue.toFixed(1)}" r="2.6" fill="${cementFill}" />
          <circle cx="${(axCx + rRedOd).toFixed(1)}" cy="${yGlue.toFixed(1)}" r="2.6" fill="${cementFill}" />
        `;
      } else {
        // Standard pressure reducer bell (or eccentric taper)
        const redH = 22 * sc;
        const yR = isTop ? yEdge - redH * 0.7 : yEdge - redH * 0.3;
        const rOuterBell = isTaper ? rOutOd + 3 : rCoupOd;
        axialParts += `
          <polygon points="${(oCx - rOuterBell).toFixed(1)},${(isTop ? yEdge + 4 : yEdge - 4).toFixed(1)} ${(axCx - rInOd).toFixed(1)},${(yR + (isTop ? 0 : redH)).toFixed(1)} ${(axCx - rInOd).toFixed(1)},${(yR + (isTop ? 8 : redH - 8)).toFixed(1)} ${(oCx - rOutId).toFixed(1)},${(isTop ? yEdge + 4 : yEdge - 4).toFixed(1)}" fill="${pressFill}" stroke="#0f172a" stroke-width="0.9" />
          <polygon points="${(oCx + rOuterBell).toFixed(1)},${(isTop ? yEdge + 4 : yEdge - 4).toFixed(1)} ${(axCx + rInOd).toFixed(1)},${(yR + (isTop ? 0 : redH)).toFixed(1)} ${(axCx + rInOd).toFixed(1)},${(yR + (isTop ? 8 : redH - 8)).toFixed(1)} ${(oCx + rOutId).toFixed(1)},${(isTop ? yEdge + 4 : yEdge - 4).toFixed(1)}" fill="${pressFill}" stroke="#0f172a" stroke-width="0.9" />
        `;
      }
    };
    drawEndStack(true);
    drawEndStack(false);
  }

  // Right half: Radial Section B-B (Concentric Rings & Clearance Check!)
  const radCx = 425;
  const radCy = 165;
  const rSc = 1.45;
  let radialParts = '';
  if (ev.shroudId) {
    const rSh = (ev.shroudId / 2) * rSc;
    const shCol = ev.shroudFits ? '#475569' : '#f43f5e';
    radialParts += `<circle cx="${radCx}" cy="${radCy}" r="${rSh.toFixed(1)}" fill="none" stroke="${shCol}" stroke-width="3.5" stroke-dasharray="6 3" />`;
  }
  const rEcc = (opt.eccentricOffsetMm || 0) * rSc * 0.55;
  radialParts += `
    <circle cx="${(radCx + rEcc).toFixed(1)}" cy="${radCy}" r="${((opt.maxCollarOd / 2) * rSc).toFixed(1)}" fill="none" stroke="${isHybrid ? '#94a3b8' : '#cbd5e1'}" stroke-width="2" stroke-dasharray="3 2" />
    <circle cx="${(radCx + rEcc).toFixed(1)}" cy="${radCy}" r="${((opt.outerOd / 2) * rSc).toFixed(1)}" fill="${opt.id.startsWith('dwv') ? '#94a3b8' : '#e2e8f0'}" fill-opacity="0.22" stroke="${opt.id.startsWith('dwv') ? '#94a3b8' : '#e2e8f0'}" stroke-width="3.2" />
    <circle cx="${radCx}" cy="${radCy}" r="${((opt.innerOd / 2) * rSc).toFixed(1)}" fill="#070b13" stroke="#e2e8f0" stroke-width="2.6" />
    <circle cx="${radCx}" cy="${radCy}" r="${((opt.guideOd / 2) * rSc).toFixed(1)}" fill="#1e293b" stroke="#64748b" stroke-width="1.4" />
    <circle cx="${radCx}" cy="${radCy - 6}" r="1.8" fill="#eab308" />
    <circle cx="${radCx - 5.2}" cy="${radCy + 3}" r="1.8" fill="#eab308" />
    <circle cx="${radCx + 5.2}" cy="${radCy + 3}" r="1.8" fill="#eab308" />
  `;

  // Callout annotations
  const verdictCol = ev.overallOk ? '#34d399' : '#fb7185';
  return `
<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="background:#070d19;border-radius:10px;display:block;width:100%;height:auto;">
  <text x="14" y="18" fill="#e2e8f0" font-size="11" font-weight="700" font-family="monospace">SECTION A-A · AXIAL STACK (${opt.shortName})</text>
  <text x="335" y="18" fill="#e2e8f0" font-size="11" font-weight="700" font-family="monospace">SECTION B-B · RADIAL FIT</text>
  <line x1="322" y1="24" x2="322" y2="352" stroke="#1e293b" stroke-width="1" />

  ${axialParts}
  ${radialParts}

  <!-- Legend & Live Dimensions -->
  <g font-family="monospace" font-size="9.5" fill="#cbd5e1">
    <rect x="335" y="256" width="10" height="8" fill="#e2e8f0" />
    <text x="350" y="263">White AS/NZS 1477 Pressure</text>
    <rect x="335" y="270" width="10" height="8" fill="#94a3b8" />
    <text x="350" y="277">Grey AS/NZS 1260 DWV</text>
    <rect x="335" y="284" width="10" height="8" fill="#f97316" opacity="0.7" />
    <text x="350" y="291">Sealed Tall 9-Deck Carrier</text>
    <circle cx="340" cy="302" r="3.5" fill="#3b82f6" />
    <text x="350" y="305">Gap-Fill Solvent Cement</text>

    <text x="335" y="324" fill="#38bdf8">Outer Ø${opt.outerOd} / ID Ø${opt.outerId} mm</text>
    <text x="335" y="338" fill="#cbd5e1">Inner Ø${opt.innerOd} / Max Ø${opt.maxCollarOd} mm</text>
    <text x="335" y="352" fill="${verdictCol}" font-weight="700">Lift ${ev.netBuoyancyG >= 0 ? '+' : ''}${ev.netBuoyancyG.toFixed(1)} g · ${ev.overallOk ? 'PASS' : 'CHECK'}</text>
  </g>
</svg>`.trim();
}
