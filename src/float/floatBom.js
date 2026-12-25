/**
 * Dynamic Hardware BOM Generator for the Sealed PVC Float & Tall 9-Deck Tapered Snap-Stack Carrier.
 * Pure JS (zero DOM dependencies) — unit tested in Node.js!
 */

import { FLOAT_ARCHS, evaluateFloatHydrostatics } from './floatPhysics.js';
import { TALL_PART_LIST, getTallCarrierSpecs, computeTallCarrierMassSummary } from './tallCarrierStl.js';

export function buildFloatBomItems(st = {}) {
  const hydro = evaluateFloatHydrostatics(st);
  const arch = FLOAT_ARCHS[st.archId] || FLOAT_ARCHS.pontoon_dn50;
  const isTapered = (st.magOrient || 'tapered') === 'tapered' && (arch.id === 'pontoon_dn50' || arch.id === 'compact_dn40');

  if (arch.id === 'pdf_as_drawn') {
    return [
      { id: 'pdf_dn25', name: 'DN25 Pressure PVC Pipe (Class 18)', qty: `1 × ${st.lengthMm} mm`, spec: 'Ø33.5 OD / Ø28.5 ID · AS/NZS 1477', note: 'WARNING: PVC sinks (-38 g net) — audit baseline only!' },
      { id: 'pdf_red', name: 'Holman 25×20 mm Pressure Reducers', qty: '2 pcs', spec: 'Reamed to Ø27.1 mm ID', note: 'Unsealed sliding bore floods annular magnet gap' },
      { id: 'pdf_mag', name: 'Neodymium Disc Magnets', qty: '6 pcs', spec: 'Ø10×3 mm N52 (PDF spec)', note: 'Causes 3× false re-trips & leaches corrosion in water' }
    ];
  }

  if (arch.id === 'foam_collar') {
    return [
      { id: 'fm_dn25', name: 'DN25 Pressure PVC Core Pipe', qty: `1 × ${st.lengthMm} mm`, spec: 'Ø33.5 OD / Ø28.5 ID', note: 'Inner body between 25×20 reducer skirts' },
      { id: 'fm_red', name: 'Holman 25×20 mm Pressure Reducers', qty: '2 pcs', spec: 'Reamed for DN20 guide', note: 'End collars retaining foam collar' },
      { id: 'fm_foam', name: 'Closed-Cell Cross-Linked PE/EVA Foam', qty: `1 × ${Math.max(40, st.lengthMm - 10)} mm`, spec: 'Ø60 OD / Ø33.5 ID (0.04 g/cm³)', note: 'Potable-safe; unsinkable even if punctured' },
      { id: 'fm_epoxy', name: 'Food-Safe Marine Casting Epoxy', qty: '20 mL', spec: 'AS/NZS 4020 potable grade', note: 'Pots magnets flush inside bevel pockets' }
    ];
  }

  const isDn50 = arch.id === 'pontoon_dn50';
  const sz = isDn50 ? 'DN50' : 'DN40';
  const cSpec = getTallCarrierSpecs(sz);
  const cMass = computeTallCarrierMassSummary(sz);

  const items = isDn50
    ? [
        { id: 'p50_outer', name: 'DN50 Pressure PVC Outer Jacket', qty: `1 × ${st.lengthMm} mm`, spec: 'Ø60.3 OD / Ø54.0 ID · AS/NZS 1477', note: 'Hermetically solvent-welded outer buoyancy wall (fits 80 mm shroud)' },
        { id: 'p50_inner', name: 'DN25 Pressure PVC Inner Slide Core', qty: `1 × ${st.lengthMm + 28} mm`, spec: 'Ø33.5 OD / Ø28.5 ID', note: 'Slides cleanly along DN15 sensor pipe (+1.6 mm radial clearance w/ PETG bushings)' },
        { id: 'p50_red', name: 'Holman 50×25 mm Pressure Reducers', qty: '2 pcs', spec: 'Ø68 mm skirt OD · PN18 PVC-U', note: 'Solvent-weld both ends after snapping Tall 9-Deck carrier onto DN25 core' },
        { id: 'p50_glue', name: 'AS/NZS 3879 Priming Fluid + Type N Cement', qty: '1 kit', spec: 'Potable-approved PVC-U solvent', note: 'Test-float sealed pontoon in bucket before tank install' }
      ]
    : [
        { id: 'p40_outer', name: 'DN40 Pressure PVC Outer Jacket', qty: `1 × ${st.lengthMm} mm`, spec: 'Ø48.3 OD / Ø42.7 ID · AS/NZS 1477', note: 'Hermetic outer buoyancy wall (fits compact 65 mm AND 80 mm shrouds)' },
        { id: 'p40_inner', name: 'DN20 Pressure PVC Inner Slide Core', qty: `1 × ${st.lengthMm + 24} mm`, spec: 'Ø26.7 OD / Ø22.1 ID', note: 'Lightly chamfer bore to ~Ø23.4 mm for +1.05 mm anti-silt glide on DN15' },
        { id: 'p40_red', name: 'Holman 40×20 mm Pressure Reducers', qty: '2 pcs', spec: 'Ø56 mm skirt OD · PN18 PVC-U', note: 'Solvent-weld both ends to seal dry air chamber + magnets' },
        { id: 'p40_glue', name: 'AS/NZS 3879 Priming Fluid + Type N Cement', qty: '1 kit', spec: 'Potable-approved PVC-U solvent', note: 'Ensures permanent waterproof seal for N35 magnets' }
      ];

  if (isTapered) {
    const dM = cSpec.dMag;
    items.push(
      { id: 'mag_1', name: `NdFeB N35 Disc Magnets — Ø${dM}×1 mm`, qty: '6 pcs (2 decks × 3)', spec: 'Axial N↑ · Decks B1 & D8', note: 'Gaussian taper ends — suppresses reverse side-lobe false re-trips!' },
      { id: 'mag_2', name: `NdFeB N35 Disc Magnets — Ø${dM}×2 mm`, qty: '6 pcs (2 decks × 3)', spec: 'Axial N↑ · Decks D1 & D7', note: 'All 27 magnets oriented North-Up (check polarity before snapping next deck)' },
      { id: 'mag_4', name: `NdFeB N35 Disc Magnets — Ø${dM}×4 mm`, qty: '6 pcs (2 decks × 3)', spec: 'Axial N↑ · Decks D2 & D6', note: 'Transition shoulder for flat-top 45–50 mm sensing window' },
      { id: 'mag_5', name: `NdFeB N35 Disc Magnets — Ø${dM}×5 mm`, qty: '9 pcs (3 decks × 3)', spec: 'Axial N↑ · Core Decks D3–D5', note: `Exact 87 mm total magnet stack = ${hydro.mMagG.toFixed(1)} g (27 pcs total)` },
      {
        id: 'petg_12',
        name: `3D-Printed Hardened Tall 9-Deck Plate (${sz})`,
        qty: `12 parts (${TALL_PART_LIST.length} STLs)`,
        spec: `PETG · ${cMass.totalCm3.toFixed(1)} cm³ (${cMass.totalPetgG.toFixed(1)} g solid) · 0 supports`,
        note: `0.20 mm layers, 3 walls, 25–30% gyroid · Z-strain ${cSpec.barbStrainDeckPct.toFixed(2)}% (<1.3%) · badEdges = 0`
      }
    );
  } else {
    items.push(
      { id: 'mag_cmp', name: 'NdFeB Disc Magnets (Compact Comparison)', qty: `${(st.ringCount || 2) * (st.magsPerRing || 3)} pcs`, spec: `Ø6×2 mm N35 (${st.magOrient})`, note: 'Comparison mode — switch back to Tall 9-Deck for 45–50 mm nylon-spacer pitch' }
    );
  }

  return items;
}
