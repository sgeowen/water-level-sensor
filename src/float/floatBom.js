/**
 * Dynamic Bunnings / AS/NZS 1477 Bill of Materials for the Sealed PVC Magnetic Float Assembly.
 * Adapts automatically to the selected buoyancy architecture (DN40 Pontoon, DN50 Pontoon, Foam Collar, PDF Baseline).
 */
import { FLOAT_ARCHS, FLOAT_MAGNETS, getFloatMagnetArray } from './floatPhysics.js';

export function buildFloatBomItems(st) {
  const arch = FLOAT_ARCHS[st.archId] || FLOAT_ARCHS.compact_dn40;
  const mag = FLOAT_MAGNETS[st.magnetId] || FLOAT_MAGNETS.n35_6x2;
  const arr = getFloatMagnetArray(st);
  const L = st.lengthMm || arch.defaultLen;

  const pitchMm = Number(st.reedPitchMm) || 16.0;
  const pullIn = Number(st.reedPullInMt) || 1.5;
  const atLabel = pullIn <= 1.7 ? '10–15 AT (1.5 mT)' : pullIn <= 2.4 ? '15–20 AT (2.2 mT)' : '20–25 AT (2.8 mT)';
  const reedModel = pitchMm >= 15.5 ? 'MKA-14103 (14 mm glass, coaxial)' : 'MKA-10110 (10 mm mini glass)';

  const common = [
    {
      id: 'magnets',
      name: `${arr.totalMagnets}× Neodymium Disc Magnets (Ø${mag.diaMm}×${mag.thickMm} mm)`,
      spec: `${mag.label} · ${arr.summary}`,
      qty: `${arr.totalMagnets} pcs`
    },
    {
      id: 'reeds_column',
      name: `Glass Reed Switches — ${reedModel} (${atLabel})`,
      spec: `Spaced at ${pitchMm.toFixed(1)} mm pitch inside DN15 (${(pitchMm / 2).toFixed(1)} mm interlaced res · ~${Math.round(1000 / pitchMm)} reeds/m)`,
      qty: `${Math.round(1000 / pitchMm)}/m`
    },
    {
      id: 'pvc_glue',
      name: 'AS/NZS 4020 Potable PVC Priming Fluid + Blue/Clear Solvent Cement',
      spec: 'Drinking-water certified solvent weld for hermetically sealed air chambers',
      qty: '1 set'
    },
    {
      id: 'silicone',
      name: 'Neutral-Cure Silicone / Marine Epoxy',
      spec: 'Cushions brittle NdFeB discs (and pots pockets on Foam Collar build)',
      qty: '1 tube'
    }
  ];

  if (arch.id === 'compact_dn40') {
    return [
      { id: 'dn40_pipe', name: 'DN40 AS/NZS 1477 Pressure PVC Pipe (Ø48.3 OD / 42.7 ID)', spec: `Outer hermetically sealed air pontoon jacket (cut to ${L} mm)`, qty: `${L} mm` },
      { id: 'dn20_pipe', name: 'DN20 AS/NZS 1477 Pressure PVC Pipe (Ø26.7 OD / 22.1 ID)', spec: `Continuous sealed inner sliding core over DN15 (cut to ${L + 28} mm, lightly ream ID to 23.4 mm)`, qty: `${L + 28} mm` },
      { id: 'red_40x20', name: 'Holman 40×20 mm PN18 Pressure PVC Reducers', spec: 'Solvent-weld onto BOTH DN40 & DN20 ends — 100% hermetic dry air chamber (fits 65 mm shroud!)', qty: '2 pcs' },
      { id: 'carrier_stl', name: '2-Part Snap-Lock PETG 6-Magnet Carrier (Part A Base + Part B Lid STLs)', spec: 'Ø42.2 OD × Ø27.0 bore × 9.6 mm — blind seats, 3 crown lugs, 90° Poka-Yoke key & 3 entombed split harpoons (0 glue, 0 supports)', qty: '1 set (2 pcs)' },
      ...common
    ];
  }
  if (arch.id === 'pontoon_dn50') {
    return [
      { id: 'dn50_pipe', name: 'DN50 AS/NZS 1477 Pressure PVC Pipe (Ø60.3 OD / 54.0 ID)', spec: `Outer hermetically sealed annular air pontoon (cut to ${L} mm · fits 80 mm shroud)`, qty: `${L} mm` },
      { id: 'dn25_pipe', name: 'DN25 AS/NZS 1477 Pressure PVC Pipe (Ø33.5 OD / 28.5 ID)', spec: `Continuous sealed inner core (cut to ${L + 30} mm)`, qty: `${L + 30} mm` },
      { id: 'red_50x25', name: 'Holman 50×25 mm PN18 Pressure PVC Reducers', spec: 'Solvent-weld onto both ends of DN50 & DN25 to seal air + axial magnets bone-dry', qty: '2 pcs' },
      { id: 'carrier_dn50', name: '2-Part Snap-Lock PETG 6-Magnet Carrier — DN50 Size (Part A + Part B STLs)', spec: 'Ø53.3 OD × Ø33.8 bore × 9.6 mm — zero-glue permanent split-harpoon clamshell (0 supports)', qty: '1 set (2 pcs)' },
      { id: 'glide_ring', name: 'DN25→DN15 Low-Friction Glide Bushings (PETG / PTFE)', spec: 'Centers DN25 inner bore directly on DN15 (Ø23.5 mm ID -> +1.1 mm silt-proof glide gap)', qty: '2 pcs' },
      ...common
    ];
  }
  if (arch.id === 'foam_collar') {
    return [
      { id: 'foam_sleeve', name: 'Closed-Cell Cross-Linked PE / EVA Buoyancy Collar (Ø60 OD / Ø33.5 ID)', spec: `Length ${Math.max(40, L - 10)} mm — unsinkable (+185 g net lift) even if punctured`, qty: '1 sleeve' },
      { id: 'dn25_pipe', name: 'DN25 AS/NZS 1477 Pressure PVC Pipe (Ø33.5 OD / 28.5 ID)', spec: `PDF magnet jacket with 6× 45° beveled cutouts (cut to ${L} mm)`, qty: `${L} mm` },
      { id: 'red_25x20', name: 'Holman 25×20 mm PN18 Pressure PVC Reducers (Skirts A & B)', spec: '20 mm pipe-stops bored flush & polished; traps foam collar cleanly between skirts', qty: '2 pcs' },
      { id: 'dn20_guide', name: 'DN20 AS/NZS 1477 Guide Stem (Ø26.7 OD) over DN15', spec: 'PDF middle guide stem (note: epoxy-pot magnet pockets so water cannot touch NdFeB!)', qty: 'Full depth' },
      ...common
    ];
  }
  return [
    { id: 'dn25_pipe', name: 'DN25 PVC Jacket (PDF As-Drawn — SINKS -38.1 g!)', spec: `Length ${L} mm — needs a buoyancy mechanism (switch to DN40 Pontoon, DN50 Pontoon, or EVA Foam!)`, qty: `${L} mm` },
    { id: 'red_25x20', name: 'Holman 25×20 mm PN18 Reducers (Skirts A & B)', spec: 'WARNING: Reamed 20 mm bores flood the annular void & expose magnets to water', qty: '2 pcs' },
    { id: 'dn20_guide', name: 'DN20 Middle Guide Pipe (Ø26.7 OD)', spec: 'Redundant wall pushes magnets 13.35 mm from centered M2 reed & traps silt in 0.4 mm gap', qty: 'Full depth' },
    ...common
  ];
}
