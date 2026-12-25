/**
 * Hydrostatic Buoyancy, 3D Magnetic Dipole Field & Critical Assessment Physics Engine
 * for the Sealed PVC Float Switch Magnet Assembly (AS/NZS 1477 Australian Pressure PVC).
 *
 * Pure JS (zero Three.js / DOM dependencies) — directly unit-tested in Node.js!
 */

import {
  TALL_TAPER,
  TALL_SPECS,
  TALL_CONST,
  getTallCarrierSpecs,
  computeTallCarrierMassSummary
} from './tallCarrierStl.js';

// Cache exact Gauss-divergence PETG volumes for DN40 & DN50 (zero double-counting!)
const _tallMassCache = new Map();
export function getExactTallCarrierMass(size = 'DN50') {
  if (!_tallMassCache.has(size)) _tallMassCache.set(size, computeTallCarrierMassSummary(size));
  return _tallMassCache.get(size);
}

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
    label: 'Ø6×2 mm N35 (Compact / DN40 Tall 9-Deck)',
    count: 6,
    diaMm: 6.0,
    thickMm: 2.0,
    brTesla: 1.18
  },
  n52_6x2: {
    id: 'n52_6x2',
    label: 'Ø6×2 mm N52 (High-Force · 15–20 AT)',
    count: 6,
    diaMm: 6.0,
    thickMm: 2.0,
    brTesla: 1.42
  },
  n52_10x3: {
    id: 'n52_10x3',
    label: 'Ø10×3 mm N52 (PDF Spec — Side-Lobe Multi-Trip!)',
    count: 6,
    diaMm: 10.0,
    thickMm: 3.0,
    brTesla: 1.42
  }
};

export const REED_AT_PRESETS = [
  { id: 'at10_15', label: '10–15 AT (1.5 mT)', short: '10–15 AT', pullInMt: 1.5, dropOutRatio: 0.75, bladeMm: 10.0 },
  { id: 'at15_20', label: '15–20 AT (2.2 mT)', short: '15–20 AT', pullInMt: 2.2, dropOutRatio: 0.75, bladeMm: 10.0 },
  { id: 'at20_25', label: '20–25 AT (2.8 mT)', short: '20–25 AT', pullInMt: 2.8, dropOutRatio: 0.75, bladeMm: 10.0 }
];

export const FLOAT_ARCHS = {
  compact_dn40: {
    id: 'compact_dn40',
    name: 'Compact Sealed DN40 Air Pontoon (Direct on DN15)',
    shortName: 'DN40 Sealed Pontoon',
    badge: 'FITS 65mm SHROUD · Ø6 N35',
    defaultLen: 164,
    minLen: 100,
    maxLen: 210,
    guidePipe: 'DN15 (21.3 OD)',
    innerTubeOd: 26.7,
    innerTubeId: 22.1,
    glideBoreId: 23.4,
    outerOd: 48.3,
    outerId: 42.7,
    collarOd: 56.0,
    magRadiusMm: 17.35, // Exact Tall 9-Deck DN40 PCD ((13.43 + 21.27) / 2)
    sealedMagnets: true,
    potableSafe: true,
    shroudFit: '65 mm & 80 mm',
    summary:
      'Solvent-welded DN20 inner core + 2× 40×20 reducers + 164 mm DN40 air jacket housing the 12-part 60° Poka-Yoke Tall 9-Deck Ø6 N35 carrier completely dry.'
  },
  pontoon_dn50: {
    id: 'pontoon_dn50',
    name: 'Sealed DN50 PVC Air Pontoon (80 mm Shroud · Golden Ratio 45 mm)',
    shortName: 'DN50 PVC Pontoon',
    badge: 'RECOMMENDED · 80mm SHROUD',
    defaultLen: 176,
    minLen: 110,
    maxLen: 220,
    guidePipe: 'DN15 (21.3 OD)',
    innerTubeOd: 33.5,
    innerTubeId: 28.5,
    glideBoreId: 24.5,
    outerOd: 60.3,
    outerId: 54.0,
    collarOd: 68.0,
    magRadiusMm: 21.85, // Exact Tall 9-Deck DN50 PCD ((16.82 + 26.88) / 2)
    sealedMagnets: true,
    potableSafe: true,
    shroudFit: '80 mm Shroud',
    summary:
      'Hermetically solvent-welded DN50 annular air chamber (176 mm jacket, 2× 50×25 reducers) housing the 12-part Tall 9-Deck Ø8 N35 carrier — hits 50/50 Golden Ratio on 45 mm nylon-spacer pitch!'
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
  const isTapered = arr.mode === 'tapered';

  let vMagCm3 = 0;
  for (const ring of arr.rings) {
    const dMm = ring.diaMm ?? mag.diaMm;
    const tMm = ring.thickMm ?? mag.thickMm;
    vMagCm3 += ring.count * Math.PI * Math.pow(dMm / 20, 2) * (tMm / 10);
  }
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
    vCarrierCm3 = isTapered ? getExactTallCarrierMass('DN40').totalCm3 : 6.46;
    vSealedAirCm3 = Math.max(0, cylVolCm3(42.7, 26.7, lengthMm) - vMagCm3 - vCarrierCm3);
    totalHeightMm = lengthMm + 34;
  } else {
    // Sealed DN50 PVC Air Pontoon around DN25 core
    const vInner = cylVolCm3(33.5, 28.5, lengthMm + 28);
    const vOuter = cylVolCm3(60.3, 54.0, lengthMm);
    const vCaps = 2 * cylVolCm3(66.5, 33.5, 11);
    vPvcCm3 = vInner + vOuter + vCaps;
    vCarrierCm3 = isTapered ? getExactTallCarrierMass('DN50').totalCm3 : 10.83;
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
    mCarrierG,
    vCarrierCm3,
    vMagCm3,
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
    magOrient = 'horiz',
    horizRingSepMm = 3.0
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
  } else if (magOrient === 'tapered') {
    // Tall Gaussian-Tapered 9-Deck Axial Puck engineered specifically for 50.0 mm Reed Pitch!
    // Smooth center-weighted taper [1, 2, 4, 5, 5, 5, 4, 2, 1] mm eliminates uniform-column 3x side-lobe false re-trips!
    const isDn50 = arch.id === 'pontoon_dn50';
    const stepY = isDn50 ? 18.0 : 15.0; // H = 144 mm (DN50) or 120 mm (DN40)
    const diaMm = isDn50 ? 8.0 : 6.0;   // Ø8 N35 in DN50 (33 g) or Ø6 N35 in DN40 (18 g)
    const brT = 1.18;
    const thicks = [1, 2, 4, 5, 5, 5, 4, 2, 1];
    const baseRef = mag.diaMm * mag.diaMm * mag.thickMm * mag.brTesla;
    rings = thicks.map((tMm, idx) => {
      const y0Mm = +((idx - 4) * stepY).toFixed(2);
      return {
        id: `tap_${idx}`,
        y0Mm,
        radiusMm: rFlat,
        alphaDeg: 0,
        count: 3,
        phaseDeg: (idx % 2) * 60,
        diaMm,
        thickMm: tMm,
        brTesla: brT,
        mDipScale: (diaMm * diaMm * tMm * brT) / baseRef,
        label: `Deck ${idx + 1} (3× Ø${diaMm}×${tMm} mm N↑)`
      };
    });
    summary = `Tall 9-Deck Tapered Puck (27× Ø${diaMm} N35, H=${(stepY * 8).toFixed(0)} mm, t=[1,2,4,5,5,5,4,2,1] · 50 mm Pitch!)`;
  } else {
    // Horizontal Flat (0° Axial N-Up) — 1 Ring or 2 Vertically Stacked Rings (3 mm tight deck .. 12 mm Helmholtz flat-top!)
    if (ringCount === 1) {
      rings = [
        { id: 'f1', y0Mm: 0, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: 0, label: 'Single Horizontal Ring (N↑)' }
      ];
      summary = `1-Ring Horizontal Flat × ${magsPerRing} (All N-Up @ R=${rFlat} mm)`;
    } else {
      const sep = Math.max(mag.thickMm + 0.5, Math.min(16.0, Number(horizRingSepMm) || 3.0));
      const halfSep = +(sep / 2).toFixed(2);
      rings = [
        { id: 'f_bot', y0Mm: -halfSep, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: 0, label: 'Lower Horizontal Deck (N↑)' },
        { id: 'f_top', y0Mm: +halfSep, radiusMm: rFlat, alphaDeg: 0, count: magsPerRing, phaseDeg: stagger, label: 'Upper Horizontal Deck (N↑)' }
      ];
      summary = `2-Ring Horizontal Stacked (${magsPerRing}+${magsPerRing}=${magsPerRing * 2}, Δy=${sep.toFixed(1)} mm${sep >= 8 ? ' · Helmholtz Wide-Band' : ' · Tight Deck'})`;
    }
  }

  const totalMagnets = rings.reduce((acc, r) => acc + r.count, 0);
  return { arch, mag, mode: magOrient, rings, totalMagnets, summary };
}

function evalArrayFieldFast(yMm, rings, mDip) {
  let totalT = 0;
  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    const R = ring.radiusMm / 1000;
    const dy = (yMm - ring.y0Mm) / 1000;
    const d = Math.hypot(R, dy);
    const d3 = d * d * d;
    const d5 = d3 * d * d;
    const a = (ring.alphaDeg * Math.PI) / 180;
    const sa = Math.sin(a);
    const ca = Math.cos(a);
    const mDotR = R * sa + dy * ca;
    const scale = ring.mDipScale ?? 1.0;
    const byOneT = 1e-7 * (mDip * scale) * ((3 * mDotR * dy) / d5 - ca / d3);
    totalT += ring.count * byOneT;
  }
  return totalT * 1000; // mT
}

function getArrayDipoleMoment(mag) {
  const mu0 = 4 * Math.PI * 1e-7;
  const volM3 = Math.PI * Math.pow(mag.diaMm / 2000, 2) * (mag.thickMm / 1000);
  return (mag.brTesla * volM3) / mu0;
}

/**
 * Exact 3D tilted-dipole axial magnetic field B_y (mT) along the centered 3xM2 reed switch axis (r = 0, y_mm).
 * Superposes all vertically stacked rings at arbitrary tilt angles (0° Horiz, 45° Conical, 90° Vert Push-Pull, Halbach, Tapered).
 */
export function computeRingMagneticFieldMt(yMm, st = {}) {
  const arr = getFloatMagnetArray(st);
  return evalArrayFieldFast(yMm, arr.rings, getArrayDipoleMoment(arr.mag));
}

// 5-point Gauss-Legendre nodes & weights on [-1, 1] (exact up to degree 9 polynomials!)
const GL5_X = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664];
const GL5_W = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891];

function evalEffectiveReedFast(dyMm, rings, mDip, halfBladeMm) {
  let acc = 0;
  for (let i = 0; i < 5; i++) {
    acc += GL5_W[i] * evalArrayFieldFast(dyMm + halfBladeMm * GL5_X[i], rings, mDip);
  }
  return acc * 0.5;
}

/**
 * Signed effective axial field B_eff(dy) averaged across a finite-length glass reed switch's
 * ferromagnetic blade overlap (default 10.0 mm for MKA-14103 14 mm glass capsule).
 */
export function computeEffectiveReedFieldMt(dyMm, st = {}, bladeMm = 10.0) {
  const arr = getFloatMagnetArray(st);
  return evalEffectiveReedFast(dyMm, arr.rings, getArrayDipoleMoment(arr.mag), bladeMm / 2);
}

/** Sweeps B_y(y) across [-plotSpan .. +plotSpan mm] to evaluate center peak, mT/magnet efficiency, SNR & side-lobe risk. */
export function analyzeFloatMagneticProfile(st = {}) {
  const arr = getFloatMagnetArray(st);
  const mDip = getArrayDipoleMoment(arr.mag);
  const pullInMt = Number(st.reedPullInMt) || FLOAT_MAT.reedPullInMt;
  const isTapered = arr.mode === 'tapered';
  const plotSpan = isTapered ? 120 : 32;
  const plotStep = isTapered ? 2.5 : 1.0;

  const samples = [];
  let maxAbs = 0;
  let peakY = 0;
  for (let y = -plotSpan; y <= plotSpan + 1e-6; y += plotStep) {
    const by = evalArrayFieldFast(y, arr.rings, mDip);
    const absBy = Math.abs(by);
    samples.push({ y: +y.toFixed(1), by, absBy });
    if (absBy > maxAbs) {
      maxAbs = absBy;
      peakY = y;
    }
  }

  const centerSigned = evalArrayFieldFast(0, arr.rings, mDip);
  const centerMt = Math.abs(centerSigned);
  const centerSign = Math.sign(centerSigned);

  // Measure true outer opposite-sign side-lobe peak (up to ±165 mm for tall tapered stacks)
  const scanMax = isTapered ? 165 : 40;
  let sideLobeMax = 0;
  if (centerMt < pullInMt * 0.5) {
    sideLobeMax = maxAbs;
  } else {
    for (const dir of [-1, 1]) {
      let crossedZero = false;
      for (let d = 1; d <= scanMax; d += 0.5) {
        const y = dir * d;
        const by = evalArrayFieldFast(y, arr.rings, mDip);
        if (by * centerSign <= 0) crossedZero = true;
        if (crossedZero && Math.abs(by) > sideLobeMax) {
          sideLobeMax = Math.abs(by);
        }
      }
    }
  }

  const mtPerMagnet = arr.totalMagnets > 0 ? centerMt / arr.totalMagnets : 0;
  const snr = centerMt / Math.max(0.05, sideLobeMax);
  const oppPeakAbs = Math.abs(evalArrayFieldFast(-peakY, arr.rings, mDip));
  const isAsymmetric = Math.abs(peakY) >= 2.0 && centerMt >= pullInMt && Math.abs(maxAbs - oppPeakAbs) > 0.35;
  const hasCenterNull = centerMt < pullInMt;
  const hasSideLobeCollision = sideLobeMax > pullInMt * 1.35;

  return {
    samples,
    plotSpan,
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

/** Internal ultra-fast LUT-based rising-float hysteresis sweep for a given pullInMt threshold. */
function runSweepFromLut(effAbsLut, lutMin, lutStep, reedPitchMm, pullInMt, dropOutRatio, includeTimeline = false) {
  const nLut = effAbsLut.length;
  const dropOutMt = pullInMt * dropOutRatio;

  // As float rises (yf increases), dy = y_reed - yf DECREASES from +lutMax down to lutMin!
  const risingClosed = new Uint8Array(nLut);
  let closed = false;
  let triggersPerReed = 0;
  let closedSamples = 0;
  for (let i = nLut - 1; i >= 0; i--) {
    const b = effAbsLut[i];
    if (!closed && b >= pullInMt) {
      closed = true;
      triggersPerReed++;
    } else if (closed && b < dropOutMt) {
      closed = false;
    }
    risingClosed[i] = closed ? 1 : 0;
    if (closed) closedSamples++;
  }

  const activeWindowMm = +(closedSamples * lutStep).toFixed(2);

  // Evaluate steady-state periodic column over 1 exact pitch [0, P) at 0.25 mm resolution
  const nCycle = Math.max(16, Math.round(reedPitchMm / lutStep));
  const maxK = Math.ceil(Math.abs(lutMin) / reedPitchMm) + 2;
  let c0 = 0, c1 = 0, c2 = 0, c3 = 0;

  const evalCountAt = (yf) => {
    let cnt = 0;
    const kCenter = Math.round(yf / reedPitchMm);
    for (let k = kCenter - maxK; k <= kCenter + maxK; k++) {
      const dy = k * reedPitchMm - yf;
      const idx = Math.round((dy - lutMin) / lutStep);
      if (idx >= 0 && idx < nLut && risingClosed[idx]) cnt++;
    }
    return cnt;
  };

  for (let s = 0; s < nCycle; s++) {
    const yf = (s / nCycle) * reedPitchMm;
    const cnt = evalCountAt(yf);
    if (cnt === 0) c0++;
    else if (cnt === 1) c1++;
    else if (cnt === 2) c2++;
    else c3++;
  }

  const pct0 = +((c0 / nCycle) * 100).toFixed(1);
  const pct1 = +((c1 / nCycle) * 100).toFixed(1);
  const pct2 = +((c2 / nCycle) * 100).toFixed(1);
  const pct3 = +((c3 / nCycle) * 100).toFixed(1);
  const passStrict = triggersPerReed === 1 && pct0 === 0 && pct3 === 0 && pct1 > 0;

  let timeline = null;
  if (includeTimeline) {
    timeline = [];
    const totalSpan = reedPitchMm * 3;
    const steps = 180;
    for (let i = 0; i <= steps; i++) {
      const yf = (i / steps) * totalSpan;
      timeline.push({ yf: +yf.toFixed(2), count: evalCountAt(yf) });
    }
  }

  return { triggersPerReed, activeWindowMm, dropOutMt, pct0, pct1, pct2, pct3, passStrict, timeline };
}

/**
 * Full Rising-Float Reed Column Simulator (Finite 10 mm Reed Blade + 75% Drop-Out Hysteresis + ±15% AT Batch Tolerance).
 * Evaluates all 4 user switching requirements across 8..65 mm reed spacing (including 50 mm tall tapered pucks!).
 */
export function simulateReedColumnSweep(st = {}) {
  const reedPitchMm = Math.max(8.0, Math.min(65.0, Number(st.reedPitchMm) || 16.0));
  const reedPullInMt = Math.max(0.5, Math.min(6.0, Number(st.reedPullInMt) || 1.5));
  const dropOutRatio = Number(st.dropOutRatio) || 0.75;
  const bladeMm = Number(st.bladeMm) || 10.0;

  const arr = getFloatMagnetArray(st);
  const mDip = getArrayDipoleMoment(arr.mag);
  const halfBlade = bladeMm / 2;

  // Build 1D precomputed finite-blade effective field LUT (±180 mm for tall tapered stacks, ±60 mm for compact pucks)
  const lutHalf = arr.mode === 'tapered' || reedPitchMm > 30 ? 180 : 60;
  const lutMin = -lutHalf;
  const lutMax = lutHalf;
  const lutStep = 0.25;
  const nLut = Math.round((lutMax - lutMin) / lutStep) + 1;
  const effSignedLut = new Float32Array(nLut);
  const effAbsLut = new Float32Array(nLut);
  let peakEffMt = 0;

  for (let i = 0; i < nLut; i++) {
    const dy = lutMin + i * lutStep;
    const v = evalEffectiveReedFast(dy, arr.rings, mDip, halfBlade);
    effSignedLut[i] = v;
    const av = Math.abs(v);
    effAbsLut[i] = av;
    if (av > peakEffMt) peakEffMt = av;
  }

  const midIdx = Math.round((0 - lutMin) / lutStep);
  const centerSigned = effSignedLut[midIdx];
  const centerEffMt = Math.abs(centerSigned);
  const centerSign = Math.sign(centerSigned);

  // Measure true finite-blade reverse-polarity side-lobe peak
  let sideLobeEffMt = 0;
  if (centerEffMt < reedPullInMt * 0.5) {
    sideLobeEffMt = peakEffMt;
  } else {
    for (const dir of [-1, 1]) {
      let crossed = false;
      for (let step = 1; step <= midIdx; step++) {
        const idx = midIdx + dir * step;
        if (idx < 0 || idx >= nLut) break;
        const v = effSignedLut[idx];
        if (v * centerSign <= 0) crossed = true;
        if (crossed && Math.abs(v) > sideLobeEffMt) sideLobeEffMt = Math.abs(v);
      }
    }
  }

  const sideLobeMargin = +(reedPullInMt / Math.max(0.01, sideLobeEffMt)).toFixed(2);

  // Nominal rising sweep + ±15% reed AT batch scatter corners!
  const nom = runSweepFromLut(effAbsLut, lutMin, lutStep, reedPitchMm, reedPullInMt, dropOutRatio, true);
  const lo = runSweepFromLut(effAbsLut, lutMin, lutStep, reedPitchMm, reedPullInMt * 0.85, dropOutRatio, false);
  const hi = runSweepFromLut(effAbsLut, lutMin, lutStep, reedPitchMm, reedPullInMt * 1.15, dropOutRatio, false);

  const robustPass = nom.passStrict && lo.passStrict && hi.passStrict;
  const effectiveResMm =
    nom.passStrict && nom.pct2 > 0 ? +(reedPitchMm / 2).toFixed(2) : nom.passStrict ? +reedPitchMm.toFixed(2) : null;
  const fitsCoaxial14mm = reedPitchMm >= 15.5;

  // Golden Ratio target: W_act = 1.50 * P -> 50% 1-switch / 50% 2-switch (maximum ±25% tolerance margin!)
  const goldenPitchMm = nom.triggersPerReed === 1 && nom.activeWindowMm > 0
    ? +(Math.round((nom.activeWindowMm / 1.5) * 2) / 2).toFixed(1)
    : null;
  const safePitchRange = nom.triggersPerReed === 1 && nom.activeWindowMm > 0
    ? {
        minMm: +(Math.ceil((nom.activeWindowMm / 1.95) * 2) / 2).toFixed(1),
        maxMm: +(Math.floor((nom.activeWindowMm * 0.96) * 2) / 2).toFixed(1)
      }
    : null;

  let verdict = 'PASS_ROBUST';
  let verdictLabel = 'PASS · ±15% AT ROBUST';
  let verdictDetail = `Clean 1× trigger, 0% dead-zones, ${nom.pct1.toFixed(0)}% 1-sw / ${nom.pct2.toFixed(0)}% 2-sw interlaced (${effectiveResMm} mm res) across ±15% reed AT scatter.`;

  if (nom.triggersPerReed === 0) {
    verdict = 'FAIL_NO_TRIGGER';
    verdictLabel = 'FAIL · NO TRIGGER';
    verdictDetail = `Effective blade field (${peakEffMt.toFixed(2)} mT) never reaches ${reedPullInMt.toFixed(1)} mT pull-in!`;
  } else if (nom.triggersPerReed > 1) {
    verdict = 'FAIL_MULTI_TRIGGER';
    verdictLabel = `FAIL · ${nom.triggersPerReed}× FALSE RE-TRIP`;
    verdictDetail = `Each reed triggers ${nom.triggersPerReed}× per float pass! Side-lobe (${sideLobeEffMt.toFixed(2)} mT) exceeds ${reedPullInMt.toFixed(1)} mT pull-in.`;
  } else if (nom.pct0 > 0) {
    verdict = 'FAIL_DEAD_ZONE';
    verdictLabel = `FAIL · ${nom.pct0.toFixed(0)}% DEAD ZONE`;
    verdictDetail = `Active window (${nom.activeWindowMm.toFixed(1)} mm) is narrower than ${reedPitchMm.toFixed(1)} mm reed pitch — reduce pitch ≤ ${safePitchRange ? safePitchRange.maxMm : 15} mm or switch to Tall Tapered 50 mm Puck.`;
  } else if (nom.pct3 > 0) {
    verdict = 'FAIL_TRIPLE_COLLISION';
    verdictLabel = `FAIL · ${nom.pct3.toFixed(0)}% 3-SW COLLISION`;
    verdictDetail = `Active window (${nom.activeWindowMm.toFixed(1)} mm) spans 3+ reeds at ${reedPitchMm.toFixed(1)} mm pitch (causes same-channel parallel resistor collision). Increase pitch ≥ ${safePitchRange ? safePitchRange.minMm : 14} mm.`;
  } else if (!robustPass) {
    verdict = 'PASS_TIGHT';
    verdictLabel = 'WARN · TIGHT AT MARGIN';
    const failReason = lo.triggersPerReed > 1
      ? `sensitive -15% reed false-trips ${lo.triggersPerReed}× on side-lobe`
      : hi.pct0 > 0
        ? `stiff +15% reed opens ${hi.pct0.toFixed(0)}% dead-zone`
        : `sensitive -15% reed hits ${lo.pct3.toFixed(0)}% 3-sw overlap`;
    verdictDetail = `Nominal passes (${nom.pct1.toFixed(0)}% 1-sw / ${nom.pct2.toFixed(0)}% 2-sw), but ${failReason}.`;
  } else if (nom.pct2 === 0) {
    verdict = 'PASS_TIGHT';
    verdictLabel = 'OK · 1-SW ONLY (NO 2× RES)';
    verdictDetail = `0% dead-zones & 1× trip, but 0% 2-switch overlap — shorten pitch toward ${goldenPitchMm} mm for P/2 interlaced accuracy.`;
  }

  return {
    reedPitchMm,
    reedPullInMt,
    dropOutMt: nom.dropOutMt,
    bladeMm,
    triggersPerReed: nom.triggersPerReed,
    activeWindowMm: nom.activeWindowMm,
    centerEffMt: +centerEffMt.toFixed(2),
    peakEffMt: +peakEffMt.toFixed(2),
    sideLobeEffMt: +sideLobeEffMt.toFixed(2),
    sideLobeMargin,
    pct0: nom.pct0,
    pct1: nom.pct1,
    pct2: nom.pct2,
    pct3: nom.pct3,
    effectiveResMm,
    fitsCoaxial14mm,
    goldenPitchMm,
    safePitchRange,
    toleranceCheck: {
      loPass: lo.passStrict,
      nomPass: nom.passStrict,
      hiPass: hi.passStrict,
      robustPass,
      loTrig: lo.triggersPerReed,
      hiTrig: hi.triggersPerReed,
      loPct0: lo.pct0,
      hiPct0: hi.pct0,
      loPct3: lo.pct3,
      hiPct3: hi.pct3
    },
    verdict,
    verdictLabel,
    verdictDetail,
    timeline: nom.timeline
  };
}

/** Finds the exact Golden-Ratio reed pitch (nearest 0.5 mm) closest to 50% 1-sw / 50% 2-sw for the active magnet setup. */
export function findOptimalReedPitch(st = {}) {
  const probe = simulateReedColumnSweep(st);
  if (probe.triggersPerReed !== 1 || probe.activeWindowMm <= 4) {
    return { optimalPitchMm: st.reedPitchMm || 16.0, found: false, sweep: probe };
  }
  const target = Math.max(10.0, Math.min(60.0, Math.round((probe.activeWindowMm / 1.5) * 2) / 2));
  const best = simulateReedColumnSweep({ ...st, reedPitchMm: target });
  return { optimalPitchMm: target, found: best.pct0 === 0 && best.pct3 === 0, sweep: best };
}

/** Live 7-Rule Critical Engineering Assessment & DRC for the Selected Float + Reed Column Configuration. */
export function evaluateFloatAudit(st) {
  const hydro = evaluateFloatHydrostatics(st);
  const magProf = analyzeFloatMagneticProfile(st);
  const reedSweep = simulateReedColumnSweep(st);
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
            ? `Side-lobes (${magProf.sideLobeMax.toFixed(1)} mT) can false-trip reeds! Use Horizontal Axial 0° or step down magnet strength.`
            : `${magProf.arraySummary} — clean central lobe with safe side-lobes (${magProf.sideLobeMax.toFixed(1)} mT).`,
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
    },
    {
      id: 'reed_sweep',
      title: '7. Rising-Float Reed Sweep (1× Trip · 0% Dead · Interlaced 1↔2)',
      metric: `Pitch ${reedSweep.reedPitchMm.toFixed(1)} mm @ ${reedSweep.reedPullInMt.toFixed(1)} mT · ${reedSweep.triggersPerReed}× trip · 0:${reedSweep.pct0.toFixed(0)}% 1:${reedSweep.pct1.toFixed(0)}% 2:${reedSweep.pct2.toFixed(0)}% 3+:${reedSweep.pct3.toFixed(0)}%`,
      detail: reedSweep.verdictDetail,
      status:
        reedSweep.verdict === 'PASS_ROBUST'
          ? 'ok'
          : reedSweep.verdict === 'PASS_TIGHT'
            ? 'warn'
            : 'err'
    }
  ];

  // Rule 8: Hardened PETG Snap-Stack Printability & Manifold Audit (when using Tall 9-Deck Tapered Carrier)
  if ((st.magOrient || 'tapered') === 'tapered' && (hydro.arch.id === 'compact_dn40' || hydro.arch.id === 'pontoon_dn50')) {
    const sz = hydro.arch.id === 'pontoon_dn50' ? 'DN50' : 'DN40';
    const cSpec = getTallCarrierSpecs(sz);
    const maxStrain = Math.max(cSpec.barbStrainBasePct, cSpec.barbStrainDeckPct);
    const fitsJacket = hydro.lengthMm >= cSpec.withClipsH;
    rules.push({
      id: 'petg_print',
      title: '8. Hardened 12-Part PETG Snap-Stack (Z-Strain & Wall)',
      metric: `Strain ${maxStrain.toFixed(2)}% (<1.3%) · Wall ${cSpec.turRadWallMm.toFixed(2)}/${cSpec.turTangWallMm.toFixed(2)} mm · Stack ${cSpec.stackH.toFixed(0)} mm`,
      detail: fitsJacket
        ? `60° Poka-Yoke helix with real catch through-slots, solid 60°/180°/300° magnet caps, 0 supports, and verified badEdges = 0 watertight STLs (+${(hydro.lengthMm - cSpec.withClipsH).toFixed(1)} mm jacket headroom).`
        : `Jacket length (${hydro.lengthMm} mm) is shorter than 9-deck stack + clips (${cSpec.withClipsH.toFixed(1)} mm)! Lengthen jacket >= ${Math.ceil(cSpec.withClipsH)} mm.`,
      status: !fitsJacket || maxStrain >= 1.5 ? 'err' : cSpec.turRadWallMm < 0.80 ? 'warn' : 'ok'
    });
  }

  const errCount = rules.filter((r) => r.status === 'err').length;
  const warnCount = rules.filter((r) => r.status === 'warn').length;
  const passCount = rules.filter((r) => r.status === 'ok').length;

  return { hydro, magProf, reedSweep, rules, errCount, warnCount, passCount, total: rules.length };
}

// ===========================================================================
// Exact SI 3D Magnetic Vector Field & RK4 Streamline Tracer (Pure JS)
// ===========================================================================
// SI constant for B in mT when positions are in mm and magnet dims are in mm:
//   B(T) = (mu0 / 4pi) * m / r^3,  m = Br * (pi * (d/2)^2 * t) / mu0
//   => (mu0 / 4pi) * m * 1000 [mT·mm^3] = (Br / 4) * 1000 * (d/2)^2 * t = 250 * Br * (d/2)^2 * t
//   For N35 (Br = 1.18 T): 250 * 1.18 = 295.0 (replaces the uploaded file's 280.0 fudge factor!).

export function buildDipoleList3D(st = {}) {
  const arr = getFloatMagnetArray(st);
  const dipoles = [];
  for (let rIdx = 0; rIdx < arr.rings.length; rIdx++) {
    const ring = arr.rings[rIdx];
    const dMm = ring.diaMm ?? arr.mag.diaMm;
    const tMm = ring.thickMm ?? arr.mag.thickMm;
    const brT = ring.brTesla ?? arr.mag.brTesla;
    // Exact SI dipole strength in mT * mm^3
    const mStrength = 250.0 * brT * Math.pow(dMm / 2, 2) * tMm;
    const alphaRad = (ring.alphaDeg * Math.PI) / 180;
    const ca = Math.cos(alphaRad);
    const sa = Math.sin(alphaRad);
    const stepDeg = 360 / ring.count;

    for (let j = 0; j < ring.count; j++) {
      const angDeg = ring.phaseDeg + j * stepDeg;
      const a = (angDeg * Math.PI) / 180;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      // Matches Three.js Y-up coordinate system: x = R cos(a), z = -R sin(a)
      const x = ring.radiusMm * cosA;
      const y = ring.y0Mm;
      const z = -ring.radiusMm * sinA;
      // Radial inward unit vector is (-cosA, 0, +sinA); axial up is (0, 1, 0)
      const mx = mStrength * (-sa * cosA);
      const my = mStrength * ca;
      const mz = mStrength * (sa * sinA);
      dipoles.push({ x, y, z, mx, my, mz, m: mStrength, dMm, tMm });
    }
  }
  return dipoles;
}

/** Exact 3D vector dipole superposition B(x, y, z) in mT (mm coordinates). */
export function evalB3D(x, y, z, dipoles) {
  let bx = 0, by = 0, bz = 0;
  for (let i = 0; i < dipoles.length; i++) {
    const dp = dipoles[i];
    const dx = x - dp.x;
    const dy = y - dp.y;
    const dz = z - dp.z;
    const r2 = dx * dx + dy * dy + dz * dz;
    if (r2 < 2.25) continue; // Inside magnet body guard
    const invR = 1 / Math.sqrt(r2);
    const invR3 = invR * invR * invR;
    const invR5 = invR3 * invR * invR;
    const mDotR = dp.mx * dx + dp.my * dy + dp.mz * dz;
    bx += 3 * mDotR * dx * invR5 - dp.mx * invR3;
    by += 3 * mDotR * dy * invR5 - dp.my * invR3;
    bz += 3 * mDotR * dz * invR5 - dp.mz * invR3;
  }
  return { bx, by, bz, mag: Math.hypot(bx, by, bz) };
}

function traceSingleStreamlineRK4(x0, y0, z0, dir, dipoles, maxSteps, stepMm, maxR, maxY) {
  const pts = [[x0, y0, z0]];
  const b0 = evalB3D(x0, y0, z0, dipoles);
  const mags = [b0.mag];
  let x = x0, y = y0, z = z0;

  const unitB = (px, py, pz) => {
    const b = evalB3D(px, py, pz, dipoles);
    if (b.mag < 0.08) return null;
    const s = dir / b.mag;
    return [b.bx * s, b.by * s, b.bz * s, b.mag];
  };

  for (let s = 0; s < maxSteps; s++) {
    const k1 = unitB(x, y, z);
    if (!k1) break;
    const k2 = unitB(x + 0.5 * stepMm * k1[0], y + 0.5 * stepMm * k1[1], z + 0.5 * stepMm * k1[2]);
    if (!k2) break;
    const k3 = unitB(x + 0.5 * stepMm * k2[0], y + 0.5 * stepMm * k2[1], z + 0.5 * stepMm * k2[2]);
    if (!k3) break;
    const k4 = unitB(x + stepMm * k3[0], y + stepMm * k3[1], z + stepMm * k3[2]);
    if (!k4) break;

    x += (stepMm / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    y += (stepMm / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    z += (stepMm / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);

    const rHoriz = Math.hypot(x, z);
    if (rHoriz > maxR || Math.abs(y) > maxY) break;
    let hitMag = false;
    for (let i = 0; i < dipoles.length; i++) {
      const dp = dipoles[i];
      const dx = x - dp.x, dy = y - dp.y, dz = z - dp.z;
      if (dx * dx + dy * dy + dz * dz < 6.25) { hitMag = true; break; }
    }
    if (hitMag) break;

    pts.push([x, y, z]);
    mags.push(k1[3]);
  }
  return { pts, mags };
}

/**
 * Pure-JS 3D RK4 Magnetic Field Streamline & Flux Arrow Generator for Three.js Visualization.
 * Traces bore-axis sensing streamlines + radial meridian loops around the magnet carrier.
 */
export function traceStreamlines3D(st = {}, opts = {}) {
  const dipoles = buildDipoleList3D(st);
  const density = Math.max(1, Math.min(3, Number(opts.density) || 2)); // 1=Light, 2=Med, 3=High
  const arr = getFloatMagnetArray(st);
  const isTapered = arr.mode === 'tapered';
  const maxR = isTapered ? 82 : 52;
  const maxY = isTapered ? 132 : 66;
  const stepMm = 2.6;
  const maxSteps = isTapered ? 90 : 56;

  const lines = [];
  const arrows = [];

  const pushFullLine = (sx, sy, sz, isCore = false) => {
    const fwd = traceSingleStreamlineRK4(sx, sy, sz, +1, dipoles, maxSteps, stepMm, maxR, maxY);
    const bwd = traceSingleStreamlineRK4(sx, sy, sz, -1, dipoles, maxSteps, stepMm, maxR, maxY);
    const pts = bwd.pts.slice(1).reverse().concat(fwd.pts);
    const mags = bwd.mags.slice(1).reverse().concat(fwd.mags);
    if (pts.length < 5) return;
    lines.push({ pts, mags, isCore });

    // Place directional arrows along clean midpoint segments
    const arrowIdxs = isCore
      ? [Math.floor(pts.length * 0.25), Math.floor(pts.length * 0.50), Math.floor(pts.length * 0.75)]
      : [Math.floor(pts.length * 0.50)];
    for (const idx of arrowIdxs) {
      if (idx > 1 && idx < pts.length - 2) {
        const p0 = pts[idx - 1], p1 = pts[idx + 1];
        const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
        const len = Math.hypot(dx, dy, dz);
        if (len > 0.1) {
          arrows.push({
            pos: pts[idx],
            dir: [dx / len, dy / len, dz / len],
            mag: mags[idx]
          });
        }
      }
    }
  };

  // 1. Central reed-axis sensing flux lines (r = 0 and r = 4.5 mm inside DN15 pipe!)
  pushFullLine(0, 0, 0, true);
  const nCore = density === 1 ? 3 : density === 2 ? 6 : 8;
  for (let i = 0; i < nCore; i++) {
    const a = (2 * Math.PI * i) / nCore;
    pushFullLine(4.5 * Math.cos(a), 0, -4.5 * Math.sin(a), true);
  }

  // 2. Outer meridian return loops (azimuthal slices around the carrier)
  const nAz = density === 1 ? 4 : density === 2 ? 6 : 10;
  const rSeeds = isTapered
    ? (density === 3 ? [32, 46, 62] : [35, 52])
    : (density === 3 ? [24, 34, 44] : [27, 38]);
  for (let i = 0; i < nAz; i++) {
    const a = (2 * Math.PI * i) / nAz + Math.PI / 6;
    for (const rs of rSeeds) {
      pushFullLine(rs * Math.cos(a), 0, -rs * Math.sin(a), false);
    }
  }

  return { dipoles, lines, arrows };
}

