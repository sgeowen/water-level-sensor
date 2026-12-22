/**
 * Hydrostatic Buoyancy, 3D Magnetic Dipole Field & Critical Assessment Physics Engine
 * for the Sealed PVC Float Switch Magnet Assembly (AS/NZS 1477 Australian Pressure PVC).
 *
 * Pure JS (zero Three.js / DOM dependencies) — directly unit-tested in Node.js!
 */

export const FLOAT_MAT = {
  rhoPvc: 1.40,   // g/cm3 — AS/NZS 1477 PVC-U sinks in fresh water!
  rhoNd: 7.50,    // g/cm3 — Sintered NdFeB neodymium magnet
  rhoFoam: 0.04,  // g/cm3 — Closed-cell cross-linked PE / EVA buoyancy foam
  rhoPetg: 1.27,  // g/cm3 — 3D-printed PETG magnet carrier & glide rings
  rhoWater: 1.00, // g/cm3 — Fresh rainwater
  reedPullInMt: 2.2 // mT (~18 AT MKA-14103 vertical glass reed pull-in threshold)
};

/** AS/NZS 1477 Australian Pressure Pipe dimensions (mm). */
export const AS1477 = {
  dn15: { od: 21.3, id: 17.0, wall: 2.15 },
  dn20: { od: 26.7, id: 22.1, wall: 2.30 },
  dn25: { od: 33.5, id: 28.5, wall: 2.50 },
  dn40: { od: 48.3, id: 42.7, wall: 2.80 },
  dn50: { od: 60.3, id: 54.0, wall: 3.15 }
};

export const FLOAT_MAGNETS = {
  n35_6x2: {
    id: 'n35_6x2',
    label: '6× Ø6×2 mm N35 (Recommended · Crisp 12.5 mm)',
    count: 6,
    diaMm: 6.0,
    thickMm: 2.0,
    brTesla: 1.18
  },
  n52_10x3: {
    id: 'n52_10x3',
    label: '6× Ø10×3 mm N52 (PDF Spec — Overpowered Side-Lobes!)',
    count: 6,
    diaMm: 10.0,
    thickMm: 3.0,
    brTesla: 1.42
  }
};

export const FLOAT_ARCHS = {
  compact_dn40: {
    id: 'compact_dn40',
    name: 'Compact Sealed DN40 Air Pontoon (Direct on DN15)',
    shortName: 'DN40 Sealed Pontoon',
    badge: 'RECOMMENDED · FITS 65mm SHROUD',
    defaultLen: 125,
    minLen: 80,
    maxLen: 180,
    guidePipe: 'DN15 (21.3 OD)',
    innerTubeOd: 26.7,
    innerTubeId: 22.1,
    glideBoreId: 23.4, // Lightly reamed / PETG chamfered glide rings -> +1.05 mm radial silt clearance
    outerOd: 48.3,
    outerId: 42.7,
    collarOd: 56.0,   // 40x20 Holman reducer skirt OD -> fits cleanly inside 65mm (68mm ID) & 80mm shrouds!
    magRadiusMm: 17.30, // Exact 2-part PETG snap-lock carrier PCD ((42.2 + 27.0) / 4)
    sealedMagnets: true,
    potableSafe: true,
    shroudFit: '65 mm & 80 mm',
    summary:
      'Drops redundant DN20 stationary pipe. Solvent-welds a DN20 inner sliding core inside two 40×20 reducers + DN40 outer air jacket, with a 2-part permanently snap-locking PETG 6-magnet clamshell inside.'
  },
  pontoon_dn50: {
    id: 'pontoon_dn50',
    name: 'Sealed DN50 PVC Air Pontoon (Around PDF DN25 Core)',
    shortName: 'DN50 PVC Pontoon',
    badge: 'POTABLE PVC-U · 80mm SHROUD',
    defaultLen: 115,
    minLen: 80,
    maxLen: 180,
    guidePipe: 'DN15 (21.3 OD)',
    innerTubeOd: 33.5,
    innerTubeId: 28.5,
    glideBoreId: 24.5, // 3D-printed / 25x20 reamed glide bushings on DN15
    outerOd: 60.3,
    outerId: 54.0,
    collarOd: 68.0,   // 50x25 Holman reducers -> fits 80 mm shroud (82 mm ID)
    magRadiusMm: 21.78, // Exact DN50 2-part PETG snap-lock carrier PCD ((53.3 + 33.8) / 4)
    sealedMagnets: true,
    potableSafe: true,
    shroudFit: '80 mm Shroud',
    summary:
      'Preserves the DN25 barrel and adds a hermetically solvent-welded DN50 outer annular air chamber (2× 50×25 reducers) sealing both buoyancy air and the 2-part snap-lock axial magnet carrier completely dry.'
  },
  foam_collar: {
    id: 'foam_collar',
    name: 'Closed-Cell EVA/PE Foam Collar + Potted PDF Core',
    shortName: 'EVA Foam Collar',
    badge: 'UNSINKABLE · ZERO LEAK RISK',
    defaultLen: 120,
    minLen: 80,
    maxLen: 170,
    guidePipe: 'DN20 (26.7 OD)',
    innerTubeOd: 33.5,
    innerTubeId: 28.5,
    glideBoreId: 28.5, // +0.9 mm radial over DN20 (or reamed 25x20 skirts)
    outerOd: 60.0,
    outerId: 33.5,
    collarOd: 60.0,   // Fits 65 mm (4 mm radial) or 80 mm (11 mm radial)
    magRadiusMm: 14.85,
    sealedMagnets: true, // Epoxy-potted in beveled pockets
    potableSafe: true,   // Food-grade closed-cell cross-linked PE
    shroudFit: '65 mm (tight) / 80 mm',
    summary:
      'Keeps the PDF DN25 + 2× 25×20 dual-reducer core with marine-epoxy potted magnets, wrapped in a Ø60 mm closed-cell PE/EVA foam buoyancy sleeve. Unsinkable even if punctured.'
  },
  pdf_as_drawn: {
    id: 'pdf_as_drawn',
    name: 'PDF Report As-Drawn (DN25 + 2× 25×20 on DN20)',
    shortName: 'PDF As-Drawn (Sinks)',
    badge: 'AUDIT BASELINE · SINKS!',
    defaultLen: 120,
    minLen: 80,
    maxLen: 180,
    guidePipe: 'DN20 (26.7 OD)',
    innerTubeOd: 33.5,
    innerTubeId: 28.5,
    glideBoreId: 27.1, // Reamed 20 mm bore -> 0.2 mm tight radial gap over DN20 (floods!)
    outerOd: 33.5,
    outerId: 28.5,
    collarOd: 41.5,
    magRadiusMm: 14.85,
    sealedMagnets: false, // Floods straight through sliding 20 mm bore!
    potableSafe: false,   // Exposed corroding NdFeB magnets in tank water!
    shroudFit: '65 mm & 80 mm',
    summary:
      'Exact PDF design: DN25 + 2× reamed 25×20 reducers sliding over DN20. Unsealed sliding bore floods the 0.9 mm void, PVC-U sinks (-38 g), and longer DN25 pipe makes it sink faster (-0.19 g/cm).'
  }
};

function cylVolCm3(odMm, idMm, lenMm) {
  return Math.PI * (Math.pow(odMm / 20, 2) - Math.pow(idMm / 20, 2)) * (lenMm / 10);
}

/** Computes exact Archimedes hydrostatic mass, displaced volume, net buoyancy, and equilibrium waterline draft. */
export function evaluateFloatHydrostatics(st = {}) {
  const {
    archId = 'compact_dn40',
    lengthMm = 125,
    magnetId = 'n35_6x2'
  } = st;
  const arch = FLOAT_ARCHS[archId] || FLOAT_ARCHS.compact_dn40;
  const mag = FLOAT_MAGNETS[magnetId] || FLOAT_MAGNETS.n35_6x2;
  const arr = getFloatMagnetArray(st);
  const magTotalCount = arr.totalMagnets;

  const vMagCm3 = magTotalCount * Math.PI * Math.pow(mag.diaMm / 20, 2) * (mag.thickMm / 10);
  const mMagG = vMagCm3 * FLOAT_MAT.rhoNd;

  let vPvcCm3 = 0;
  let vFoamCm3 = 0;
  let vSealedAirCm3 = 0;
  let vCarrierCm3 = 0;
  let totalHeightMm = lengthMm + 36;

  if (arch.id === 'pdf_as_drawn') {
    // 2x Holman 25x20 PN18 reducers (~43.1 cm3 PVC total) + DN25 jacket sleeve (flooded bore!)
    const vRedTwo = 2 * (cylVolCm3(41.5, 33.5, 28) + cylVolCm3(34.0, 26.7, 24));
    vPvcCm3 = vRedTwo + cylVolCm3(33.5, 28.5, lengthMm);
    vSealedAirCm3 = 0; // Unsealed sliding 20 mm bore floods with water!
    totalHeightMm = lengthMm + 48;
  } else if (arch.id === 'foam_collar') {
    const vRedTwo = 2 * (cylVolCm3(41.5, 33.5, 28) + cylVolCm3(34.0, 26.7, 24));
    vPvcCm3 = vRedTwo + cylVolCm3(33.5, 28.5, lengthMm);
    // Closed-cell foam collar fits snugly around DN25 barrel between the two reducer skirts
    const foamLen = Math.max(40, lengthMm - 10);
    vFoamCm3 = cylVolCm3(arch.outerOd, 33.5, foamLen);
    totalHeightMm = lengthMm + 48;
  } else if (arch.id === 'compact_dn40') {
    // Inner DN20 tube + outer DN40 jacket + 2x 40x20 reducer shoulders + 3D-printed magnet carrier
    const vInner = cylVolCm3(26.7, 22.1, lengthMm + 24);
    const vOuter = cylVolCm3(48.3, 42.7, lengthMm);
    const vCaps = 2 * cylVolCm3(54.0, 26.7, 10);
    vPvcCm3 = vInner + vOuter + vCaps;
    vCarrierCm3 = 6.46; // 2-part snap-lock PETG clamshell (Part A 3.64 + Part B 2.82 cm³ = 8.2 g)
    vSealedAirCm3 = Math.max(0, cylVolCm3(42.7, 26.7, lengthMm) - vMagCm3 - vCarrierCm3);
    totalHeightMm = lengthMm + 34;
  } else {
    // Sealed DN50 PVC Air Pontoon around DN25 core
    const vInner = cylVolCm3(33.5, 28.5, lengthMm + 28);
    const vOuter = cylVolCm3(60.3, 54.0, lengthMm);
    const vCaps = 2 * cylVolCm3(66.5, 33.5, 11);
    vPvcCm3 = vInner + vOuter + vCaps;
    vCarrierCm3 = 10.83; // DN50 2-part snap-lock PETG clamshell (Part A 6.64 + Part B 4.19 cm³ = 13.7 g)
    vSealedAirCm3 = Math.max(0, cylVolCm3(54.0, 33.5, lengthMm) - vMagCm3 - vCarrierCm3);
    totalHeightMm = lengthMm + 38;
  }

  const mPvcG = vPvcCm3 * FLOAT_MAT.rhoPvc;
  const mFoamG = vFoamCm3 * FLOAT_MAT.rhoFoam;
  const mCarrierG = vCarrierCm3 * FLOAT_MAT.rhoPetg;
  const totalMassG = mPvcG + mFoamG + mCarrierG + mMagG;

  const totalDispCm3 = vPvcCm3 + vFoamCm3 + vCarrierCm3 + vMagCm3 + vSealedAirCm3;
  const displacedWaterG = totalDispCm3 * FLOAT_MAT.rhoWater;
  const netBuoyancyG = displacedWaterG - totalMassG;
  const floats = netBuoyancyG > 0;

  // Equilibrium submerged fraction (0..1; >1 means sinks to bottom)
  const draftRatio = displacedWaterG > 0 ? totalMassG / displacedWaterG : 2.0;
  const submergedPct = floats ? Math.min(99, Math.max(10, draftRatio * 100)) : 100;

  // Radial clearance between float sliding bore and guide pipe OD
  const guideOd = arch.guidePipe.includes('DN15') ? AS1477.dn15.od : AS1477.dn20.od;
  const glideRadialClrMm = (arch.glideBoreId - guideOd) / 2;
  const ldRatio = totalHeightMm / arch.glideBoreId;

  return {
    arch,
    mag,
    lengthMm,
    totalHeightMm,
    mPvcG,
    mFoamG,
    mMagG,
    totalMassG,
    vSealedAirCm3,
    vFoamCm3,
    displacedWaterG,
    netBuoyancyG,
    floats,
    draftRatio,
    submergedPct,
    glideRadialClrMm,
    ldRatio
  };
}

/**
 * Computes the exact vertically stacked ring layout for the active float & carrier options.
 * In 2-ring mode, Ring 2 is ALWAYS stacked vertically ABOVE Ring 1 (never laterally!).
 *
 * Orientation convention (alphaDeg = angle of dipole N-pole from +Y toward inward -R):
 *   0°   = Horizontal flat disc (N-Up)
 *   +45° = 45° Conical tilt (N-Up & Inward toward reed)
 *   -45° = 45° Conical mirrored (N-Up & Outward; S-Down & Inward)
 *   +90° = Vertical edge standing disc (N-Inward)
 *   -90° = Vertical edge standing disc (S-Inward / N-Outward)
 */
export function getFloatMagnetArray(st = {}) {
  const {
    archId = 'compact_dn40',
    magnetId = 'n35_6x2',
    polarity = 'axial',
    ringCount = 1,
    magsPerRing = 6,
    magOrient = 'horiz'
  } = st;

  const arch = FLOAT_ARCHS[archId] || FLOAT_ARCHS.compact_dn40;
  const mag = FLOAT_MAGNETS[magnetId] || FLOAT_MAGNETS.n35_6x2;
  const isPdfCore = arch.id === 'pdf_as_drawn' || arch.id === 'foam_collar';

  // Legacy PDF / foam core baseline (or explicit radial PDF test toggle on horiz)
  if (isPdfCore || (polarity === 'radial' && magOrient === 'horiz')) {
    return {
      arch,
      mag,
      mode: polarity === 'radial' ? 'pdf_radial' : 'pdf_axial',
      rings: [
        {
          id: 'ring1',
          y0Mm: 0,
          radiusMm: arch.magRadiusMm,
          alphaDeg: polarity === 'radial' ? 90 : 0,
          count: mag.count,
          phaseDeg: 0,
          label: polarity === 'radial' ? 'PDF 1-Ring Radial (N-In)' : '1-Ring Axial (N-Up)'
        }
      ],
      totalMagnets: mag.count,
      summary: polarity === 'radial' ? 'PDF Radial 1-Ring (0 mT Center Null!)' : 'Single-Ring Axial N-Up'
    };
  }

  const rIn = arch.innerTubeOd / 2 + 0.15; // 13.50 DN40, 16.90 DN50
  const rFlat = arch.magRadiusMm;          // 17.30 DN40, 21.78 DN50
  const rVert = +(rIn + 0.70 + (mag.thickMm + 0.30) / 2).toFixed(2); // 15.35 DN40 (hugs DN20!)
  const radSpan45 = mag.diaMm * Math.SQRT1_2 + mag.thickMm * Math.SQRT1_2 + 0.30;
  const rAngle45 = +Math.min(rFlat, rIn + 0.70 + radSpan45 / 2).toFixed(2); // ~17.18 DN40
  const stagger = magsPerRing === 3 ? 60 : 0;

  let rings = [];
  let summary = '';

  if (magOrient === 'vert') {
    if (ringCount === 1) {
      rings = [
        { id: 'v1', y0Mm: 0, radiusMm: rVert, alphaDeg: 90, count: magsPerRing, phaseDeg: 0, label: '1-Ring Vert (N→IN · NULL!)' }
      ];
      summary = `1-Ring Vertical × ${magsPerRing} (0 mT Center Null — enable 2 Rings!)`;
    } else {
      // Vertically stacked Push-Pull: Upper Ring N-In (+90°) at +5.5 mm, Lower Ring S-In (-90°) at -5.5 mm!
      rings = [
        { id: 'v_bot', y0Mm: -5.5, radiusMm: rVert, alphaDeg: -90, count: magsPerRing, phaseDeg: 0, label: 'Lower Ring Vert (S→IN)' },
        { id: 'v_top', y0Mm: +5.5, radiusMm: rVert, alphaDeg: +90, count: magsPerRing, phaseDeg: stagger, label: 'Upper Ring Vert (N→IN)' }
      ];
      summary = `2-Ring Vertical Push-Pull (${magsPerRing}+${magsPerRing}=${magsPerRing * 2}, Δy=11 mm @ R=${rVert} mm)`;
    }
  } else if (magOrient === 'angle45') {
    if (ringCount === 1) {
      rings = [
        { id: 'a1', y0Mm: 0, radiusMm: rAngle45, alphaDeg: 45, count: magsPerRing, phaseDeg: 0, label: '1-Ring 45° Tilt (Asymmetric)' }
      ];
      summary = `1-Ring 45° Tilt × ${magsPerRing} (Skewed Peak — enable 2 Rings!)`;
    } else {
      // Conical Halbach 45°: Upper Ring +45° (N-Up & In), Lower Ring -45° (N-Up & Out) stacked vertically at y = ±4.5 mm!
      rings = [
        { id: 'a_bot', y0Mm: -4.5, radiusMm: rAngle45, alphaDeg: -45, count: magsPerRing, phaseDeg: 0, label: 'Lower 45° Conical (N-Out & Up)' },
        { id: 'a_top', y0Mm: +4.5, radiusMm: rAngle45, alphaDeg: +45, count: magsPerRing, phaseDeg: stagger, label: 'Upper 45° Conical (N-In & Up)' }
      ];
      summary = `2-Ring 45° Conical Halbach (${magsPerRing}+${magsPerRing}=${magsPerRing * 2}, Δy=9 mm)`;
    }
  } else if (magOrient === 'halbach') {
    if (ringCount === 1) {
      // 2-Layer Asymmetric Combo: Center Horizontal + Upper Vertical (demonstrates why symmetry matters!)
      rings = [
        { id: 'h_mid', y0Mm: 0, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: 0, label: 'Center Horiz (N↑)' },
        { id: 'h_top', y0Mm: +6.0, radiusMm: rVert, alphaDeg: +90, count: magsPerRing, phaseDeg: stagger, label: 'Upper Vert (N→IN)' }
      ];
      summary = `Asymmetric Combo (${magsPerRing} Horiz + ${magsPerRing} Top Vert — skewed side-lobe!)`;
    } else {
      // Symmetric 3-Layer Halbach Stack: Center Horizontal N↑ + Upper Vert N→IN + Lower Vert S→IN!
      rings = [
        { id: 'h_bot', y0Mm: -6.5, radiusMm: rVert, alphaDeg: -90, count: magsPerRing, phaseDeg: stagger, label: 'Lower Vert (S→IN)' },
        { id: 'h_mid', y0Mm: 0, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: 0, label: 'Center Horiz (N↑)' },
        { id: 'h_top', y0Mm: +6.5, radiusMm: rVert, alphaDeg: +90, count: magsPerRing, phaseDeg: stagger, label: 'Upper Vert (N→IN)' }
      ];
      summary = `Symmetric Halbach Hybrid (${magsPerRing}×3=${magsPerRing * 3} mags · Vert+Horiz Focus!)`;
    }
  } else {
    // Horizontal Flat (0° Axial N-Up) — 1 Ring or 2 Vertically Stacked Tight-Deck Rings (y = ±1.5 mm)
    if (ringCount === 1) {
      rings = [
        { id: 'f1', y0Mm: 0, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: 0, label: 'Single Horizontal Ring (N↑)' }
      ];
      summary = `1-Ring Horizontal Flat × ${magsPerRing} (All N-Up @ R=${rFlat} mm)`;
    } else {
      rings = [
        { id: 'f_bot', y0Mm: -1.5, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: 0, label: 'Lower Horizontal Deck (N↑)' },
        { id: 'f_top', y0Mm: +1.5, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: stagger, label: 'Upper Horizontal Deck (N↑)' }
      ];
      summary = `2-Ring Horizontal Stacked (${magsPerRing}+${magsPerRing}=${magsPerRing * 2}, Δy=3.0 mm · Cleanest 4.8× SNR)`;
    }
  }

  const totalMagnets = rings.reduce((acc, r) => acc + r.count, 0);
  return { arch, mag, mode: magOrient, rings, totalMagnets, summary };
}

/**
 * Exact 3D tilted-dipole axial magnetic field B_y (mT) along the centered 3xM2 reed switch axis (r = 0, y_mm).
 * Superposes all vertically stacked rings at arbitrary tilt angles (0° Horiz, 45° Conical, 90° Vert Push-Pull, Halbach).
 */
export function computeRingMagneticFieldMt(yMm, st = {}) {
  const arr = getFloatMagnetArray(st);
  const { mag, rings } = arr;
  const mu0 = 4 * Math.PI * 1e-7;
  const volM3 = Math.PI * Math.pow(mag.diaMm / 2000, 2) * (mag.thickMm / 1000);
  const mDip = (mag.brTesla * volM3) / mu0;

  let totalT = 0;
  for (const ring of rings) {
    const R = ring.radiusMm / 1000;
    const dy = (yMm - ring.y0Mm) / 1000;
    const d = Math.hypot(R, dy);
    const d3 = d * d * d;
    const d5 = d3 * d * d;
    const a = (ring.alphaDeg * Math.PI) / 180;
    const sa = Math.sin(a);
    const ca = Math.cos(a);
    const mDotR = R * sa + dy * ca;
    const byOneT = 1e-7 * mDip * ((3 * mDotR * dy) / d5 - ca / d3);
    totalT += ring.count * byOneT;
  }
  return totalT * 1000; // mT
}

/** Sweeps B_y(y) across [-32 .. +32 mm] to evaluate center peak, mT/magnet efficiency, SNR & side-lobe risk. */
export function analyzeFloatMagneticProfile(st = {}) {
  const arr = getFloatMagnetArray(st);
  const samples = [];
  let maxAbs = 0;
  let peakY = 0;
  let sideLobeMax = 0;
  for (let y = -32; y <= 32; y += 1.0) {
    const by = computeRingMagneticFieldMt(y, st);
    const absBy = Math.abs(by);
    samples.push({ y, by, absBy });
    if (absBy > maxAbs) {
      maxAbs = absBy;
      peakY = y;
    }
    if (Math.abs(y) >= 16 && absBy > sideLobeMax) sideLobeMax = absBy;
  }
  const centerMt = Math.abs(computeRingMagneticFieldMt(0, st));
  const mtPerMagnet = arr.totalMagnets > 0 ? centerMt / arr.totalMagnets : 0;
  const snr = centerMt / Math.max(0.05, sideLobeMax);
  const isAsymmetric = Math.abs(peakY) >= 2.0 && centerMt >= FLOAT_MAT.reedPullInMt;
  const hasCenterNull = centerMt < FLOAT_MAT.reedPullInMt;
  const hasSideLobeCollision = sideLobeMax > FLOAT_MAT.reedPullInMt * 1.35;

  return {
    samples,
    rings: arr.rings,
    totalMagnets: arr.totalMagnets,
    arraySummary: arr.summary,
    centerMt,
    mtPerMagnet,
    maxAbs,
    peakY,
    sideLobeMax,
    snr,
    isAsymmetric,
    hasCenterNull,
    hasSideLobeCollision
  };
}

/** Live 6-Rule Critical Engineering Assessment & DRC for the Selected Float Configuration. */
export function evaluateFloatAudit(st) {
  const hydro = evaluateFloatHydrostatics(st);
  const magProf = analyzeFloatMagneticProfile(st);
  const shroudId = st.shroud === '65' ? 68.0 : st.shroud === '80' ? 82.0 : 999;
  const shroudRadialClr = (shroudId - hydro.arch.collarOd) / 2;

  const rules = [
    {
      id: 'buoyancy',
      title: '1. Hydrostatic Net Buoyancy (Archimedes)',
      metric: hydro.floats
        ? `+${hydro.netBuoyancyG.toFixed(1)} g lift · ${hydro.submergedPct.toFixed(0)}% draft`
        : `${hydro.netBuoyancyG.toFixed(1)} g · SINKS!`,
      detail: hydro.floats
        ? `Mass ${hydro.totalMassG.toFixed(1)} g < Displaced ${hydro.displacedWaterG.toFixed(1)} g (overcomes friction & biofilm drag).`
        : `PVC-U (1.40 g/cm³) + NdFeB sinks immediately! Even lengthening DN25 worsens sinking (-0.19 g/cm).`,
      status: !hydro.floats ? 'err' : hydro.netBuoyancyG < 30 ? 'warn' : 'ok'
    },
    {
      id: 'magnet_seal',
      title: '2. Magnet Waterproofing & Corrosion Isolation',
      metric: hydro.arch.sealedMagnets ? 'HERMETIC DRY CHAMBER' : 'FLOODS VIA 20 mm BORE!',
      detail: hydro.arch.sealedMagnets
        ? 'Magnets sit inside a sealed dry annular chamber (or marine-epoxy potted); zero water contact or leaching.'
        : 'Reaming the 25×20 reducer bores to slide on DN20 opens the 0.9 mm annular gap directly to tank water!',
      status: hydro.arch.sealedMagnets ? 'ok' : 'err'
    },
    {
      id: 'polarity',
      title: '3. Vertical Reed Magnetic Field, Efficiency & Side-Lobes',
      metric: `B_y(0)=${magProf.centerMt.toFixed(1)} mT (${magProf.mtPerMagnet.toFixed(2)}/mag · ${magProf.totalMagnets} pcs) · SNR ${magProf.snr.toFixed(1)}×`,
      detail: magProf.hasCenterNull
        ? 'Single vertical/radial ring creates a 0.0 mT dead-center NULL at y = 0! Switch to 2 Vertically Stacked Push-Pull Rings or Horizontal Axial.'
        : magProf.isAsymmetric
          ? `Asymmetric 1-ring tilt shifts peak to y = ${magProf.peakY} mm! Add Ring 2 (mirrored) to center the peak and suppress side-lobes.`
          : magProf.hasSideLobeCollision
            ? `Side-lobes (${magProf.sideLobeMax.toFixed(1)} mT ≥16 mm) can trip adjacent 25 mm reeds! Reduce to 3/ring or step down to Ø6×2 N35.`
            : `${magProf.arraySummary} — clean single peak right at y = 0 with safe side-lobes (${magProf.sideLobeMax.toFixed(1)} mT).`,
      status: magProf.hasCenterNull ? 'err' : magProf.hasSideLobeCollision || magProf.isAsymmetric ? 'warn' : 'ok'
    },
    {
      id: 'glide_silt',
      title: '4. Sliding Bore Anti-Silt & Biofilm Clearance',
      metric: `+${hydro.glideRadialClrMm.toFixed(2)} mm radial on ${hydro.arch.guidePipe}`,
      detail:
        hydro.glideRadialClrMm < 0.7
          ? 'Too tight (<0.7 mm radial)! Rainwater algae/biofilm or scale will jam the float. Ream or use PETG glide ribs (≥1.0 mm).'
          : 'Generous self-cleaning radial clearance prevents biofilm binding while keeping the magnet concentric.',
      status: hydro.glideRadialClrMm < 0.5 ? 'err' : hydro.glideRadialClrMm < 0.9 ? 'warn' : 'ok'
    },
    {
      id: 'anti_cocking',
      title: '5. Anti-Cocking / Drawer-Bind Ratio (L / ID ≥ 1.5)',
      metric: `L/ID = ${hydro.ldRatio.toFixed(2)} (${hydro.totalHeightMm} mm / Ø${hydro.arch.glideBoreId})`,
      detail: 'Long bearing span prevents tilting/cocking friction against the guide pipe during tank fill turbulence.',
      status: hydro.ldRatio >= 1.8 ? 'ok' : 'warn'
    },
    {
      id: 'shroud_potable',
      title: '6. Shroud Clearance & AS/NZS 4020 Potable Safety',
      metric:
        st.shroud === 'none'
          ? `No Shroud · Collar Ø${hydro.arch.collarOd} mm`
          : `+${shroudRadialClr.toFixed(1)} mm radial in ${st.shroud} mm Shroud`,
      detail: !hydro.arch.potableSafe
        ? 'Unsealed NdFeB magnets leach nickel/rare-earth oxides into drinking water! Must seal inside PVC-U.'
        : shroudRadialClr < 3.0
          ? `Collar Ø${hydro.arch.collarOd} mm is too wide for ${st.shroud} mm shroud (Ø${shroudId} ID)! Switch to 80 mm shroud or Compact DN40.`
          : `Clears outer shroud cleanly; uses AS/NZS 4020 potable-safe pressure PVC-U / closed-cell PE.`,
      status: !hydro.arch.potableSafe || shroudRadialClr < 1.5 ? 'err' : shroudRadialClr < 4.5 ? 'warn' : 'ok'
    }
  ];

  const errCount = rules.filter((r) => r.status === 'err').length;
  const warnCount = rules.filter((r) => r.status === 'warn').length;
  const passCount = rules.filter((r) => r.status === 'ok').length;

  return { hydro, magProf, rules, errCount, warnCount, passCount, total: rules.length };
}
