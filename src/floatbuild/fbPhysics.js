/**
 * Pure-JS Float Casing Construction Physics, Hydrostatic Buoyancy,
 * Mixed-Standard Tolerance Analysis (AS/NZS 1477 Pressure + AS/NZS 1260 DWV),
 * Options Comparison Matrix & AU Bunnings/Holman BOM (v4.3).
 */

export const FB_MAT = {
  rhoPvcPress: 1.40, // g/cm3 — AS/NZS 1477 Pressure uPVC (white)
  rhoPvcDwv: 1.38,   // g/cm3 — AS/NZS 1260 DWV uPVC (grey)
  rhoFoam: 0.04,     // g/cm3 — Closed-cell EVA/PE foam
  rhoWater: 1.00     // g/cm3 — Fresh rainwater
};

export const FB_OPTIONS = {
  dwv50_hybrid: {
    id: 'dwv50_hybrid',
    order: 1,
    name: '50 mm DWV + 40×20 Pressure Hybrid',
    shortName: '50 DWV + 40×20 ★',
    badge: 'RECOMMENDED · NO 40mm PIPE NEEDED',
    verdict: 'ok',
    verdictLabel: 'WINNER · CONCENTRIC',
    standards: 'AS/NZS 1477 (White) + AS/NZS 1260 (Grey DWV)',
    concentric: true,
    eccentricOffsetMm: 0,
    sealedMagnets: true,
    defaultLen: 165,
    minLen: 110,
    maxLen: 210,
    // Exact pipe & fitting dimensions (mm)
    guideOd: 21.3,          // DN15 stationary probe
    innerOd: 26.7,          // DN20 Class 18 pressure inner pipe
    innerId: 22.1,
    reducerSocketOd: 55.5,  // 40x20 white pressure coupling 40mm outer wall (~55–56 mm)
    couplingId: 55.9,       // 50mm grey DWV coupling female socket (~55.8–56.0 mm)
    couplingOd: 62.0,       // 50mm grey DWV coupling outer OD
    outerOd: 55.8,          // 50mm grey DWV pipe OD
    outerId: 51.4,          // 50mm grey DWV pipe ID (~2.2 mm wall — lighter & roomier!)
    maxCollarOd: 62.0,      // Max outer diameter for shroud clearance check
    carrierMassG: 37.1,     // Hardened 12-part DN40 Tall 9-Deck PETG carrier (fits 51.4 ID with huge room!)
    magMassG: 18.4,         // 27x Ø6 N35 magnets (or up to 32.8 g Ø8 if desired)
    fittingMassG: 145.0,    // 2x 40x20 pressure couplings (~48g ea) + 2x 50mm DWV couplings (~24.5g ea)
    endCapsHeightMm: 52.0,  // Combined end overhang beyond outer pipe cut
    estCostAud: '$16–$22 AUD',
    shroudFit: 'Fits DN80 (10.0 mm/side) & DN65 (3.0 mm/side)',
    pros: [
      'Uses your exact mixed-standard nesting finding: 40×20 pressure OD (~55.5 mm) nests straight into 50 mm DWV coupling (~55.8–56.0 mm ID).',
      'Zero 40 mm pressure pipe purchase required — 5-part stack is 100% concentric around DN20 inner pipe.',
      'Thinner 2.2 mm DWV wall is lighter and gives MORE internal air volume than DN40 pressure pipe, while keeping max OD to 62 mm!'
    ],
    cons: [
      'Mixed standards (AS/NZS 1477 + AS/NZS 1260): dry-fit first and use primer + heavy-bodied gap-filling solvent cement if any slip play exists.'
    ],
    assemblyNote:
      'Stack: [40×20 White] → [50 DWV Coupling] → [50 DWV Pipe] → [50 DWV Coupling] → [40×20 White], all slid over one continuous DN20 inner pressure pipe.'
  },
  dn50_pressure: {
    id: 'dn50_pressure',
    order: 2,
    name: 'All-Pressure DN50 + 50×25 Reducers',
    shortName: 'DN50 Pressure',
    badge: 'SAME-STANDARD · HIGHEST LIFT',
    verdict: 'ok',
    verdictLabel: 'PASS · 80mm SHROUD',
    standards: 'AS/NZS 1477 Pressure PVC Only',
    concentric: true,
    eccentricOffsetMm: 0,
    sealedMagnets: true,
    defaultLen: 176,
    minLen: 110,
    maxLen: 220,
    guideOd: 21.3,
    innerOd: 33.5,          // DN25 inner pipe
    innerId: 28.5,
    reducerSocketOd: 68.0,  // 50x25 reducer bell OD
    couplingId: 60.3,
    couplingOd: 68.0,
    outerOd: 60.3,
    outerId: 54.0,
    maxCollarOd: 68.0,
    carrierMassG: 61.8,     // DN50 Tall 9-Deck PETG carrier
    magMassG: 32.8,         // 27x Ø8 N35
    fittingMassG: 162.0,    // 2x 50x25 pressure reducers
    endCapsHeightMm: 38.0,
    estCostAud: '$26–$35 AUD',
    shroudFit: 'Fits DN80 (7.0 mm/side); clashes DN65 (68 ID)',
    pros: [
      '100% matched AS/NZS 1477 solvent-weld interference tolerances (standard Type N cement).',
      'Houses the full Ø8 N35 DN50 Tall 9-Deck carrier (48/52% Golden Ratio at 45 mm pitch).'
    ],
    cons: [
      'Requires buying both DN50 and DN25 pressure pipe offcuts; 68 mm reducer collars require DN80 shroud.'
    ],
    assemblyNote:
      'Solvent-weld two 50×25 mm pressure reducers onto a 176 mm DN50 outer jacket and continuous DN25 inner core.'
  },
  dn40_pressure: {
    id: 'dn40_pressure',
    order: 3,
    name: 'Compact All-Pressure DN40 + 40×20',
    shortName: 'DN40 Pressure',
    badge: 'COMPACT · FITS 65mm SHROUD',
    verdict: 'ok',
    verdictLabel: 'PASS · 65/80mm',
    standards: 'AS/NZS 1477 Pressure PVC Only',
    concentric: true,
    eccentricOffsetMm: 0,
    sealedMagnets: true,
    defaultLen: 164,
    minLen: 100,
    maxLen: 210,
    guideOd: 21.3,
    innerOd: 26.7,
    innerId: 22.1,
    reducerSocketOd: 56.0,
    couplingId: 48.3,
    couplingOd: 56.0,
    outerOd: 48.3,
    outerId: 42.7,
    maxCollarOd: 56.0,
    carrierMassG: 37.1,
    magMassG: 18.4,
    fittingMassG: 112.0,
    endCapsHeightMm: 34.0,
    estCostAud: '$22–$30 AUD',
    shroudFit: 'Fits DN65 (6.0 mm/side) & DN80 (13.0 mm/side)',
    pros: [
      '100% matched AS/NZS 1477 pressure tolerances; narrowest 56 mm collar fits DN65 shroud easily.'
    ],
    cons: [
      'Must buy a length of 40 mm pressure pipe just for a 164 mm offcut; smaller air volume (+34 g net lift).'
    ],
    assemblyNote:
      'Solvent-weld two 40×20 mm pressure reducers onto a 164 mm DN40 outer pipe and DN20 inner core.'
  },
  foam_collar: {
    id: 'foam_collar',
    order: 4,
    name: 'Closed-Cell EVA Foam Collar on DN20',
    shortName: 'EVA Foam Collar',
    badge: 'ZERO AIR-LEAK RISK',
    verdict: 'warn',
    verdictLabel: 'ALT · FOAM WEAR',
    standards: 'DN20 Pressure PVC + Closed-Cell PE/EVA',
    concentric: true,
    eccentricOffsetMm: 0,
    sealedMagnets: false,
    defaultLen: 145,
    minLen: 100,
    maxLen: 200,
    guideOd: 21.3,
    innerOd: 26.7,
    innerId: 22.1,
    reducerSocketOd: 54.0,
    couplingId: 54.0,
    couplingOd: 54.0,
    outerOd: 54.0,
    outerId: 26.7,
    maxCollarOd: 54.0,
    carrierMassG: 37.1,
    magMassG: 18.4,
    fittingMassG: 12.0,
    endCapsHeightMm: 16.0,
    estCostAud: '$12–$18 AUD',
    shroudFit: 'Fits DN65 (7.0 mm/side) & DN80 (14.0 mm/side)',
    pros: [
      'Cannot flood if a glue joint ever develops a pinhole; huge buoyancy per mm.'
    ],
    cons: [
      'Magnets need separate epoxy potting; foam surface collects tank biofilm/algae over years.'
    ],
    assemblyNote:
      'Slide closed-cell PE/EVA cylinder over DN20 pipe and retain with nylon end collars; epoxy-seal magnets.'
  },
  dwv100_taper: {
    id: 'dwv100_taper',
    order: 5,
    name: '100×50 DWV Level Invert Taper (DWVF0392)',
    shortName: '100×50 Taper ⚠',
    badge: 'REJECTED · ECCENTRIC & TOO WIDE',
    verdict: 'err',
    verdictLabel: 'REJECT · TILTS / CLASH',
    standards: 'AS/NZS 1477 + AS/NZS 1260 (Eccentric)',
    concentric: false,
    eccentricOffsetMm: 27.0, // Level invert offsets 100mm axis by ~27 mm from 50mm axis!
    sealedMagnets: true,
    defaultLen: 160,
    minLen: 120,
    maxLen: 200,
    guideOd: 21.3,
    innerOd: 26.7,
    innerId: 22.1,
    reducerSocketOd: 55.5,
    couplingId: 55.9,
    couplingOd: 118.0,
    outerOd: 110.2,
    outerId: 103.6,
    maxCollarOd: 118.0,
    carrierMassG: 37.1,
    magMassG: 18.4,
    fittingMassG: 260.0,
    endCapsHeightMm: 44.0,
    estCostAud: '$20–$28 AUD',
    shroudFit: 'CLASHES DN65 & DN80! (118 mm > 82 mm ID)',
    pros: [
      'Proved the 40×20 pressure → 50 mm DWV socket nesting trick!'
    ],
    cons: [
      'Level invert taper is ECCENTRIC (~27 mm offset) — creates tilting torque that cocks & binds against DN15 pipe.',
      '110–118 mm OD cannot fit inside DN65 (68 ID) or DN80 (82 ID) outer tank shrouds.'
    ],
    assemblyNote:
      'Keep the nesting discovery, swap the eccentric 100×50 taper for concentric 50 mm DWV couplings + 50 mm DWV pipe (Option 1).'
  },
  pdf_baseline: {
    id: 'pdf_baseline',
    order: 6,
    name: 'Original PDF Single DN25 Pipe Float',
    shortName: 'PDF DN25 ⚠',
    badge: 'REJECTED · SINKS (-39 g)',
    verdict: 'err',
    verdictLabel: 'FAIL · SINKS!',
    standards: 'AS/NZS 1477 DN25 Single Wall',
    concentric: true,
    eccentricOffsetMm: 0,
    sealedMagnets: false,
    defaultLen: 120,
    minLen: 80,
    maxLen: 180,
    guideOd: 21.3,
    innerOd: 28.5,
    innerId: 28.5,
    reducerSocketOd: 33.5,
    couplingId: 33.5,
    couplingOd: 33.5,
    outerOd: 33.5,
    outerId: 28.5,
    maxCollarOd: 33.5,
    carrierMassG: 14.0,
    magMassG: 12.0,
    fittingMassG: 8.0,
    endCapsHeightMm: 0,
    estCostAud: '$8 AUD',
    shroudFit: 'Fits DN65/DN80 (but sinks to tank floor!)',
    pros: [
      'Smallest OD.'
    ],
    cons: [
      'No sealed annular air chamber! PVC (1.40 g/cm³) + NdFeB (7.5 g/cm³) are denser than water — net buoyancy is negative (sinks!).'
    ],
    assemblyNote:
      'Cannot float without a sealed annular air chamber or buoyancy foam.'
  }
};

/**
 * Evaluate exact hydrostatics, internal annulus, shroud clearance, and mixed-standard fit
 * for any float casing construction option.
 */
export function evaluateFloatBuild(st) {
  const opt = FB_OPTIONS[st.optionId] || FB_OPTIONS.dwv50_hybrid;
  const len = Math.max(opt.minLen, Math.min(opt.maxLen, Number(st.lengthMm) || opt.defaultLen));
  const pi = Math.PI;

  const rOut = opt.outerOd / 2;
  const rOutId = opt.outerId / 2;
  const rInOd = opt.innerOd / 2;
  const rInId = opt.innerId / 2;
  const innerLen = len + opt.endCapsHeightMm;

  let vOuterWallCm3 = 0;
  let vInnerWallCm3 = 0;
  let vSealedAirCm3 = 0;
  let vFoamCm3 = 0;
  let mOuterG = 0;
  let mInnerG = 0;
  let displacedWaterG = 0;

  if (opt.id === 'foam_collar') {
    vInnerWallCm3 = (pi * (rInOd * rInOd - rInId * rInId) * innerLen) / 1000;
    vFoamCm3 = (pi * (rOut * rOut - rInOd * rInOd) * len) / 1000;
    mInnerG = vInnerWallCm3 * FB_MAT.rhoPvcPress;
    mOuterG = vFoamCm3 * FB_MAT.rhoFoam;
    displacedWaterG = (vInnerWallCm3 + vFoamCm3) * FB_MAT.rhoWater;
  } else if (opt.id === 'pdf_baseline') {
    vOuterWallCm3 = (pi * (rOut * rOut - rOutId * rOutId) * len) / 1000;
    mOuterG = vOuterWallCm3 * FB_MAT.rhoPvcPress;
    displacedWaterG = (vOuterWallCm3 + opt.carrierMassG / 1.27 + opt.magMassG / 7.5) * FB_MAT.rhoWater;
  } else {
    const rhoOut = opt.id.startsWith('dwv') ? FB_MAT.rhoPvcDwv : FB_MAT.rhoPvcPress;
    vOuterWallCm3 = (pi * (rOut * rOut - rOutId * rOutId) * len) / 1000;
    vInnerWallCm3 = (pi * (rInOd * rInOd - rInId * rInId) * innerLen) / 1000;
    const vAnnulusTotalCm3 = (pi * (rOutId * rOutId - rInOd * rInOd) * len) / 1000;
    const vCarrierDispCm3 = opt.carrierMassG / 1.27 + opt.magMassG / 7.5;
    vSealedAirCm3 = Math.max(0, vAnnulusTotalCm3 - vCarrierDispCm3);

    mOuterG = vOuterWallCm3 * rhoOut;
    mInnerG = vInnerWallCm3 * FB_MAT.rhoPvcPress;

    // Displaced water = outer pipe solid+air volume minus inner DN20 bore + submerged fitting collars
    const vJacketDispCm3 = (pi * (rOut * rOut - rInId * rInId) * len) / 1000;
    const vFittingsDispCm3 = opt.fittingMassG / FB_MAT.rhoPvcPress;
    displacedWaterG = (vJacketDispCm3 + vFittingsDispCm3) * FB_MAT.rhoWater;
  }

  const totalMassG = mOuterG + mInnerG + opt.fittingMassG + opt.carrierMassG + opt.magMassG;
  const netBuoyancyG = displacedWaterG - totalMassG;
  const floats = netBuoyancyG > 8.0;
  const draftPct = displacedWaterG > 0 ? Math.min(100, Math.max(15, (totalMassG / displacedWaterG) * 100)) : 100;

  // Radial clearances (mm)
  const guideRadialClrMm = (opt.innerId - opt.guideOd) / 2;
  const annulusRadialMm = Math.max(0, (opt.outerId - opt.innerOd) / 2);
  const shroudId = st.shroud === '65' ? 68.0 : st.shroud === '80' ? 82.0 : null;
  const shroudRadialClrMm = shroudId !== null ? (shroudId - opt.maxCollarOd) / 2 : null;
  const shroudFits = shroudRadialClrMm === null || shroudRadialClrMm >= 2.5;

  // Mixed-standard nest gap (only relevant for DWV hybrid / taper)
  const nestGapMm = opt.id.startsWith('dwv') ? +(opt.couplingId - opt.reducerSocketOd).toFixed(2) : 0;

  const overallOk = floats && opt.concentric && shroudFits;

  return {
    opt,
    lengthMm: len,
    totalHeightMm: innerLen,
    mOuterG,
    mInnerG,
    mFittingsG: opt.fittingMassG,
    mCarrierG: opt.carrierMassG,
    mMagG: opt.magMassG,
    totalMassG,
    displacedWaterG,
    vSealedAirCm3,
    vFoamCm3,
    netBuoyancyG,
    floats,
    draftPct,
    guideRadialClrMm,
    annulusRadialMm,
    shroudId,
    shroudRadialClrMm,
    shroudFits,
    nestGapMm,
    overallOk
  };
}

export function buildFloatBuildBom(ev) {
  const { opt, lengthMm } = ev;
  if (opt.id === 'dwv50_hybrid') {
    return [
      { name: 'Holman 40×20 mm Pressure Reducing Coupling (White)', qty: '2', spec: 'AS/NZS 1477 · 20 mm socket → ~55.5 mm 40 mm OD', note: 'Slides over DN20 inner pipe; 40 mm exterior nests directly into 50 mm DWV coupling!' },
      { name: '50 mm DWV Straight Coupling (Grey)', qty: '2', spec: 'AS/NZS 1260 · ~55.8–56.0 mm female socket (62 mm OD)', note: 'Concentric female sockets receive the white 40×20 couplings at top & bottom.' },
      { name: '50 mm DWV Pipe (Grey)', qty: `1× ${lengthMm} mm`, spec: 'AS/NZS 1260 · 55.8 mm OD / 51.4 mm ID (2.2 mm wall)', note: 'Lighter & larger ID than DN40 pressure pipe; forms sealed air buoyancy chamber.' },
      { name: 'DN20 Pressure PVC Inner Guide Pipe (White)', qty: `1× ${Math.round(ev.totalHeightMm)} mm`, spec: 'AS/NZS 1477 Class 18 · 26.7 mm OD / 22.1 mm ID', note: 'Continuous inner core gliding smoothly over DN15 probe (0.4 mm/side gap; ream burrs).' },
      { name: 'PVC Priming Fluid + Gap-Filling Solvent Cement', qty: '1 set', spec: 'Prime both faces + heavy-bodied cement (Green/Blue)', note: 'Essential for mixed AS/NZS 1477 ↔ AS/NZS 1260 joints. Quarter-turn & hold 20 s.' },
      { name: 'Tall 9-Deck PETG Magnet Carrier + 27× N35', qty: '1 stack', spec: 'DN40 Ø6 N35 (55.5 g) inside 51.4 mm ID dry chamber', note: '100% hermetically sealed from tank water; zero magnet rust.' }
    ];
  }
  if (opt.id === 'dn50_pressure') {
    return [
      { name: 'DN50 × DN25 Pressure Reducing Coupling', qty: '2', spec: 'AS/NZS 1477 · 68 mm collar OD', note: 'Same-standard solvent weld; requires DN80 outer shroud.' },
      { name: 'DN50 Class 18 Pressure PVC Pipe', qty: `1× ${lengthMm} mm`, spec: '60.3 mm OD / 54.0 mm ID', note: 'Heavy-duty air jacket housing DN50 Ø8 N35 Tall 9-Deck carrier.' },
      { name: 'DN25 Class 18 Pressure PVC Inner Pipe', qty: `1× ${Math.round(ev.totalHeightMm)} mm`, spec: '33.5 mm OD / 28.5 mm ID', note: 'Add PETG glide rings to center smoothly on DN15 (21.3 OD).' },
      { name: 'Type N Blue/Clear PVC Solvent Cement + Primer', qty: '1 set', spec: 'AS/NZS 3879 pressure cement', note: 'Standard interference pressure joints.' }
    ];
  }
  if (opt.id === 'dn40_pressure') {
    return [
      { name: 'DN40 × DN20 Pressure Reducing Coupling', qty: '2', spec: 'AS/NZS 1477 · 56 mm collar OD', note: 'Fits DN65 & DN80 shrouds cleanly.' },
      { name: 'DN40 Class 18 Pressure PVC Pipe', qty: `1× ${lengthMm} mm`, spec: '48.3 mm OD / 42.7 mm ID', note: 'Requires buying a full 40 mm pressure pipe length for a short offcut.' },
      { name: 'DN20 Class 18 Pressure PVC Inner Pipe', qty: `1× ${Math.round(ev.totalHeightMm)} mm`, spec: '26.7 mm OD / 22.1 mm ID', note: 'Glides directly over stationary DN15 probe.' }
    ];
  }
  return [
    { name: opt.name, qty: '1 set', spec: opt.standards, note: opt.assemblyNote },
    { name: 'DN20 Pressure PVC Inner Pipe', qty: `1× ${Math.round(ev.totalHeightMm)} mm`, spec: '26.7 mm OD / 22.1 mm ID', note: 'Guides float vertically over stationary DN15 probe.' }
  ];
}
