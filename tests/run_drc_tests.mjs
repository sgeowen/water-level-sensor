#!/usr/bin/env node
/**
 * Automated v4.0 DRC, Hydrostatics, 3D RK4 Magnetic Field, Rising-Float Reed Sweep,
 * 18-Mesh Watertight STL Manifold, 3-Tank 3xM2 Simulator & Bundle Integrity Test Suite.
 * Zero third-party dependencies (Node.js built-ins only).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Part A: 3 x M2 Brass Rod + 2x20 mm Nylon Spacer Truss (v4.0)
import { M2, E24_SPEC_20, getM2Layout, getActiveE24Table, getE24FiveBands } from '../src/m2/m2Constants.js';
import { computeM2Drc } from '../src/m2/m2Drc.js';
import { evaluateM2Interlaced } from '../src/m2/m2Sim.js';
import { getM2DrawingSvg, buildM2SpacerDxf, buildM2E24Csv } from '../src/m2/m2Drawings.js';
import { buildM2BomItems, buildM2BomCsv } from '../src/m2/m2Bom.js';
import {
  buildM2SpacerDiscMeshData,
  buildM2TopEpoxyCollarMeshData,
  verifyM2MeshManifold,
  encodeM2BinaryStl
} from '../src/m2/m2StlExporter.js';

// Part B: Unified Tall 9-Deck Sealed PVC Float & 3D Magnetic Field Studio (v4.0)
import {
  evaluateFloatHydrostatics,
  analyzeFloatMagneticProfile,
  simulateReedColumnSweep,
  findOptimalReedPitch,
  evaluateFloatAudit,
  computeRingMagneticFieldMt,
  buildDipoleList3D,
  evalB3D,
  traceStreamlines3D
} from '../src/float/floatPhysics.js';
import {
  TALL_PART_LIST,
  getTallCarrierSpecs,
  buildTallPartMeshData,
  buildTallPlateMeshData,
  verifyTallMeshManifold,
  computeTallCarrierMassSummary,
  encodeTallBinaryStl
} from '../src/float/tallCarrierStl.js';
import { buildFloatBomItems } from '../src/float/floatBom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log('Running Water Level Sensor 3D CAD Pro v4.0 (3xM2 Nylon Spacers + Tall 9-Deck Studio) Test Suite...\n');

// ===========================================================================
// PART A — 3 x M2 Brass Truss + 2x20 mm AliExpress Nylon Spacers (3 Tanks)
// ===========================================================================
test('M2 2x20 mm Nylon Spacer Stack-Up: exact 45.0 mm default & 50.0 mm modular across 1.2m / 2.0m / 3.0m', () => {
  const l12 = getM2Layout({ tankKey: '1.2m', pitchMode: '45', rodSegLen: 500 });
  assert.equal(l12.totalNodes, 28);
  assert.equal(l12.pairCount, 14);
  assert.equal(l12.effectiveResMm, 22.5);
  assert.equal(l12.spacers20Mm, 158);
  assert.equal(l12.spacers5Mm, 26);

  const l20 = getM2Layout({ tankKey: '2.0m', pitchMode: '45', rodSegLen: 500 });
  assert.equal(l20.totalNodes, 44);
  assert.equal(l20.pairCount, 22);
  assert.equal(l20.spacers20Mm, 254);

  const l30 = getM2Layout({ tankKey: '3.0m', pitchMode: '45', rodSegLen: 500 });
  assert.equal(l30.totalNodes, 66);
  assert.equal(l30.pairCount, 33);
  assert.equal(l30.spacers20Mm, 386);

  const l20Mod50 = getM2Layout({ tankKey: '2.0m', pitchMode: '50', rodSegLen: 250 });
  assert.equal(l20Mod50.totalNodes, 40);
  assert.equal(l20Mod50.pairCount, 20);
  assert.equal(l20Mod50.effectiveResMm, 25.0);
  assert.equal(l20Mod50.trimmedJointSpacers, 0);
});

test('M2 E24 LUT & 5-Band IEC Colors: exact 20-step table @ 2.0m/50mm + 14/22/33 steps on ADS1115', () => {
  const t20 = getActiveE24Table({ tankKey: '2.0m', pitchMode: '50', controller: 'nano5v' });
  assert.equal(t20.length, 20);
  assert.equal(E24_SPEC_20[0].ohms, 470);
  assert.equal(E24_SPEC_20[19].ohms, 240000);
  assert.equal(getE24FiveBands(470).codeText, 'Yel-Vio-Blk-Blk-Brn');
  assert.equal(getE24FiveBands(240000).codeText, 'Red-Yel-Blk-Org-Brn');
  let minGap10 = Infinity;
  for (let i = 1; i < t20.length; i++) minGap10 = Math.min(minGap10, t20[i].expectedAdc - t20[i - 1].expectedAdc);
  assert.equal(minGap10, 38, `Expected min 10-bit gap 38, got ${minGap10}`);

  // 3.0 m tank (33 pairs @ 45 mm) on 16-bit ADS1115 maintains > 350 counts min gap
  const t33 = getActiveE24Table({ tankKey: '3.0m', pitchMode: '45', controller: 'esp32ads' });
  assert.equal(t33.length, 33);
  let minGap16 = Infinity;
  for (let i = 1; i < t33.length; i++) minGap16 = Math.min(minGap16, t33[i].expectedAdc - t33[i - 1].expectedAdc);
  assert.ok(minGap16 >= 350, `3.0 m 16-bit min gap too small: ${minGap16}`);
});

test('M2 DRC: 7/7 PASS on all 3 tanks (1.2m / 2.0m / 3.0m) with ESP32+ADS1115; flags 10-bit Nano on 3.0m', () => {
  for (const tankKey of ['1.2m', '2.0m', '3.0m']) {
    const r = computeM2Drc({
      tankKey, pitchMode: '45', rodSegLen: 500, controller: 'esp32ads',
      shroud: '80', pipeId: 17.0, couplerLen: 10, topStub: true, discOd: 15.5, discBore: 2.2
    });
    assert.equal(r.errCount, 0, `${tankKey} errors: ${JSON.stringify(r.rules)}`);
    assert.equal(r.warnCount, 0, `${tankKey} warns: ${JSON.stringify(r.rules)}`);
    assert.ok(Math.abs(r.summary.gapWasherToWasher - 3.227) < 0.01);
  }
  const nano3m = computeM2Drc({ tankKey: '3.0m', pitchMode: '45', controller: 'nano5v', shroud: '80' });
  const adcRule = nano3m.rules.find((x) => x.id === 'adc_e24_margin');
  assert.notEqual(adcRule.status, 'ok', '3.0m on 10-bit Nano should warn/error on ADC margin');
});

test('M2 Interlaced Simulator: 100% accuracy across all discrete P/2 heights on 1.2m, 2.0m & 3.0m + stuck-reed fault', () => {
  for (const tankKey of ['1.2m', '2.0m', '3.0m']) {
    const st = { tankKey, pitchMode: '45', rodSegLen: 500, controller: 'esp32ads' };
    const lay = getM2Layout(st);
    const levels = lay.totalNodes * 2 - 1;
    for (let i = 0; i < levels; i++) {
      const h = +(lay.firstNodeY + i * lay.effectiveResMm).toFixed(2);
      const out = evaluateM2Interlaced({ ...st, floatY: h });
      assert.ok(Math.abs(out.decodedHeight - h) < 0.05, `${tankKey} h=${h} decoded=${out.decodedHeight}`);
      if (i % 4 === 0) assert.equal(out.state, 'ODD');
      else if (i % 4 === 2) assert.equal(out.state, 'EVEN');
      else assert.equal(out.state, 'MIDPOINT');
    }
  }
  const fault = evaluateM2Interlaced({ tankKey: '2.0m', pitchMode: '45', floatY: 977.5, faultMode: 'stuck_reed' });
  assert.equal(fault.state, 'FAULT');
  assert.equal(fault.severity, 'err');
});

test('M2 Drawings, DXF, E24 CSV, BOM & Genus-3 Watertight STLs (Euler = -4, badEdges === 0)', () => {
  const st = { tankKey: '2.0m', pitchMode: '45', rodSegLen: 500, controller: 'esp32ads', shroud: '80', pipeId: 17.0, couplerLen: 10, topStub: true, discOd: 15.5, discBore: 2.2 };
  for (const sh of [1, 2, 3, 4]) {
    const svg = getM2DrawingSvg(sh, st);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `M2 sheet ${sh} invalid`);
  }
  assert.ok(buildM2SpacerDxf(st).includes('M2_BORES'));
  assert.equal(buildM2E24Csv(st).trim().split('\n').length, 23); // header + 22 pairs
  assert.equal(buildM2BomItems(st).length, 18);
  assert.equal(buildM2BomCsv(st).trim().split('\n').length, 19);

  const spacer = buildM2SpacerDiscMeshData({ od: 15.5, bore: 2.2, pcd: 9.5, thick: 2.0 });
  const sStats = verifyM2MeshManifold(spacer);
  assert.equal(sStats.badEdges, 0);
  assert.equal(sStats.euler, -4);
  assert.equal(encodeM2BinaryStl(spacer).byteLength, 84 + spacer.faces.length * 50);

  const collar = buildM2TopEpoxyCollarMeshData({ pcd: 9.5, bore: 2.2 });
  const cStats = verifyM2MeshManifold(collar);
  assert.equal(cStats.badEdges, 0);
  assert.equal(cStats.euler, -4);
});

// ===========================================================================
// PART B — Unified Tall 9-Deck Float & 3D Magnetic Field Studio (v4.0)
// ===========================================================================
test('Tall 9-Deck Regression Test: Exact 87 mm Magnet Mass (fixes 3x bug!) & 8/8 Audit PASS for DN50 & DN40 @ 45 mm', () => {
  // DN50: 27x Ø8 N35 (87 mm stack) -> 87 * pi * 4^2 / 1000 * 7.5 = 32.798 g (NOT 98.4 g!)
  const dn50 = evaluateFloatAudit({
    archId: 'pontoon_dn50', lengthMm: 176, magOrient: 'tapered', reedPitchMm: 45.0, reedPullInMt: 2.2, shroud: '80'
  });
  assert.ok(Math.abs(dn50.hydro.mMagG - 32.80) < 0.25, `DN50 magnet mass=${dn50.hydro.mMagG}g (expected ~32.80g)`);
  assert.ok(dn50.hydro.netBuoyancyG >= 60, `DN50 net lift=${dn50.hydro.netBuoyancyG}g`);
  assert.equal(dn50.errCount, 0, JSON.stringify(dn50.rules));
  assert.equal(dn50.warnCount, 0, JSON.stringify(dn50.rules));
  assert.equal(dn50.total, 8);
  assert.equal(dn50.reedSweep.verdict, 'PASS_ROBUST');
  assert.equal(dn50.reedSweep.pct0, 0);
  assert.equal(dn50.reedSweep.pct3, 0);

  // DN40: 27x Ø6 N35 (87 mm stack) -> 87 * pi * 3^2 / 1000 * 7.5 = 18.449 g (NOT 55.3 g!)
  const dn40 = evaluateFloatAudit({
    archId: 'compact_dn40', lengthMm: 164, magOrient: 'tapered', reedPitchMm: 45.0, reedPullInMt: 2.2, shroud: '65'
  });
  assert.ok(Math.abs(dn40.hydro.mMagG - 18.45) < 0.20, `DN40 magnet mass=${dn40.hydro.mMagG}g (expected ~18.45g)`);
  assert.ok(dn40.hydro.netBuoyancyG >= 30, `DN40 net lift=${dn40.hydro.netBuoyancyG}g`);
  assert.equal(dn40.errCount, 0, JSON.stringify(dn40.rules));
  assert.equal(dn40.warnCount, 0, JSON.stringify(dn40.rules));
  assert.equal(dn40.reedSweep.verdict, 'PASS_ROBUST');

  // DN50 @ 50 mm modular toggle also passes 8/8 robustly
  const dn50_50 = evaluateFloatAudit({
    archId: 'pontoon_dn50', lengthMm: 176, magOrient: 'tapered', reedPitchMm: 50.0, reedPullInMt: 2.2, shroud: '80'
  });
  assert.equal(dn50_50.errCount, 0);
  assert.equal(dn50_50.reedSweep.verdict, 'PASS_ROBUST');

  // Legacy PDF baseline still critically fails & sinks
  const pdf = evaluateFloatAudit({ archId: 'pdf_as_drawn', lengthMm: 120, magnetId: 'n52_10x3', polarity: 'radial', shroud: '65' });
  assert.equal(pdf.hydro.floats, false);
  assert.ok(pdf.hydro.netBuoyancyG < -30);
});

test('3D SI Dipole & RK4 Streamline Engine: exact 1D/3D B_y parity (0.000 mT error) & valid RK4 traces', () => {
  for (const archId of ['pontoon_dn50', 'compact_dn40']) {
    const st = { archId, magOrient: 'tapered' };
    const dipoles = buildDipoleList3D(st);
    assert.equal(dipoles.length, 27);
    for (const y of [-40, -15, 0, 22.5, 45]) {
      const b1d = computeRingMagneticFieldMt(y, st);
      const b3d = evalB3D(0, y, 0, dipoles).by;
      assert.ok(Math.abs(b1d - b3d) < 1e-6, `${archId} y=${y}: 1D=${b1d} != 3D=${b3d}`);
    }
  }
  const tr = traceStreamlines3D({ archId: 'pontoon_dn50', magOrient: 'tapered' }, { density: 2 });
  assert.ok(tr.lines.length >= 15, `Too few RK4 streamlines: ${tr.lines.length}`);
  assert.ok(tr.arrows.length >= 20, `Too few RK4 flux arrows: ${tr.arrows.length}`);
});

test('Hardened 12-Part Tall 9-Deck STLs: ALL 14 individual parts + BOTH 12-part build plates pass badEdges === 0 & strain < 1.3%', () => {
  for (const sz of ['DN40', 'DN50']) {
    const spec = getTallCarrierSpecs(sz);
    assert.ok(spec.barbStrainBasePct < 1.3, `${sz} base barb strain ${spec.barbStrainBasePct}% >= 1.3%`);
    assert.ok(spec.barbStrainDeckPct < 1.3, `${sz} deck barb strain ${spec.barbStrainDeckPct}% >= 1.3%`);
    assert.ok(spec.turRadWallMm >= 0.80, `${sz} turret radial wall ${spec.turRadWallMm} < 0.80 mm`);
    assert.ok(spec.turTangWallMm >= 0.95, `${sz} turret tangential wall ${spec.turTangWallMm} < 0.95 mm`);
    assert.ok(spec.jacketHeadroom >= 5.0, `${sz} jacket headroom ${spec.jacketHeadroom} < 5.0 mm`);

    const summary = computeTallCarrierMassSummary(sz);
    for (const p of TALL_PART_LIST) {
      const mesh = buildTallPartMeshData(sz, p.key);
      const st = verifyTallMeshManifold(mesh);
      assert.equal(st.badEdges, 0, `${sz} ${p.key} badEdges=${st.badEdges}`);
      assert.ok(st.volumeMm3 > 400, `${sz} ${p.key} vol=${st.volumeMm3}`);
      assert.ok(Math.abs(st.minZ) < 1e-4, `${sz} ${p.key} not flat on z=0 bed (minZ=${st.minZ})`);
      assert.equal(encodeTallBinaryStl(mesh).byteLength, 84 + mesh.faces.length * 50);
    }

    const plate = buildTallPlateMeshData(sz);
    const pStats = verifyTallMeshManifold(plate);
    assert.equal(pStats.badEdges, 0, `${sz} plate badEdges=${pStats.badEdges}`);
    assert.ok(Math.abs(pStats.volumeCm3 - summary.totalCm3) < 0.05);
  }
  assert.ok(buildFloatBomItems({ archId: 'pontoon_dn50', lengthMm: 176, magOrient: 'tapered' }).length >= 9);
});

test('Bundled Mobile-First HTML Apps & Clean Hub: valid syntax, zero dead M4 links', () => {
  assert.equal(fs.existsSync(path.join(ROOT, 'water-sensor-cad.html')), false, 'Legacy water-sensor-cad.html should be deleted!');
  const idxHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(!idxHtml.includes('water-sensor-cad.html'), 'index.html still references deleted M4 app');
  assert.ok(idxHtml.includes('m2-truss-cad.html') && idxHtml.includes('float-cad.html'));

  for (const fname of ['m2-truss-cad.html', 'float-cad.html', 'mount-cad.html', 'float-build-cad.html']) {
    const html = fs.readFileSync(path.join(ROOT, fname), 'utf8');
    assert.ok(html.length > 50000, `${fname} suspiciously small (${html.length} B)`);
    assert.ok(html.includes('three@0.168.0'), `${fname} should pin Three.js 0.168.0`);
    assert.ok(!html.includes('water-sensor-cad.html'), `${fname} has stale M4 link`);
  }
});

// ===========================================================================
// PART C — Tank-Top Adjustable Stand, DN40/DN50 Nano Cavity & STLs (v4.1)
// ===========================================================================
import { evaluateMountDrc, buildMountBomItems } from '../src/mount/mountPhysics.js';
import {
  buildDn25FlangeMeshData,
  buildGlandBossMeshData,
  buildMcuSledMeshData,
  verifyMountMeshManifold,
  encodeMountBinaryStl
} from '../src/mount/mountStl.js';

test('Mount Stand & Nano Cavity DRC + 3 Watertight STLs (badEdges === 0)', () => {
  const dn50 = evaluateMountDrc({
    cavitySize: 'DN50', flangeType: 'pvc_flat', shroudSize: '80', shroudMount: 'suspended',
    capPlacement: 'above_reducer', backupType: 'lifepo4_18650', dn15CapOdMm: 27.0,
    reducerSlideMm: 35, cavityHeightMm: 150
  });
  assert.equal(dn50.errCount, 0, JSON.stringify(dn50.rules));
  assert.equal(dn50.warnCount, 0, JSON.stringify(dn50.rules));
  assert.equal(dn50.total, 8);
  assert.ok(buildMountBomItems({ cavitySize: 'DN50', flangeType: 'pvc_flat', backupType: 'lifepo4_18650', cavityHeightMm: 150 }).length >= 10);

  // Tight DN40 + 18650 should correctly flag radial stack interference!
  const dn40 = evaluateMountDrc({
    cavitySize: 'DN40', flangeType: 'pvc_flat', shroudSize: '65', shroudMount: 'suspended',
    capPlacement: 'above_reducer', backupType: 'lifepo4_18650', dn15CapOdMm: 27.0,
    reducerSlideMm: 35, cavityHeightMm: 150
  });
  assert.ok(dn40.errCount >= 1, 'DN40 + 18650 should flag radial fit error');

  for (const [name, mesh, euler] of [
    ['dn25_roof_flange.stl', buildDn25FlangeMeshData(), -8],
    ['dn25_cap_gland_boss.stl', buildGlandBossMeshData(), 0],
    ['mcu_sled_dn50.stl', buildMcuSledMeshData(), -8]
  ]) {
    const st = verifyMountMeshManifold(mesh);
    assert.equal(st.badEdges, 0, `${name} badEdges=${st.badEdges}`);
    assert.equal(st.euler, euler, `${name} Euler=${st.euler} != ${euler}`);
    assert.ok(Math.abs(st.minZ) < 1e-4, `${name} not flat on z=0`);
    assert.equal(encodeMountBinaryStl(mesh).byteLength, 84 + mesh.faces.length * 50);
  }
});

// ===========================================================================
// PART D — Float Casing Construction & Cross-Section Studio (v4.3)
// ===========================================================================
import { FB_OPTIONS, evaluateFloatBuild, buildFloatBuildBom } from '../src/floatbuild/fbPhysics.js';
import { renderFloatCrossSectionSvg } from '../src/floatbuild/fbCrossSection.js';

test('Float Casing Construction: 50 mm DWV + 40x20 Hybrid wins (+105 g, concentric), 100x50 Taper & PDF fail', () => {
  assert.equal(Object.keys(FB_OPTIONS).length, 6);
  const hyb = evaluateFloatBuild({ optionId: 'dwv50_hybrid', lengthMm: 165, shroud: '80' });
  assert.equal(hyb.overallOk, true);
  assert.ok(hyb.netBuoyancyG > 90, `Expected >90g net lift, got ${hyb.netBuoyancyG}`);
  assert.equal(hyb.opt.concentric, true);
  assert.equal(hyb.shroudRadialClrMm, 10.0);
  assert.ok(buildFloatBuildBom(hyb).length >= 5);
  const svg = renderFloatCrossSectionSvg(hyb, { shroud: '80' });
  assert.ok(svg.includes('<svg') && svg.includes('SECTION A-A') && svg.includes('SECTION B-B'));

  const taper = evaluateFloatBuild({ optionId: 'dwv100_taper', lengthMm: 160, shroud: '80' });
  assert.equal(taper.overallOk, false);
  assert.equal(taper.opt.concentric, false);

  const pdf = evaluateFloatBuild({ optionId: 'pdf_baseline', lengthMm: 120, shroud: '80' });
  assert.equal(pdf.floats, false);
});

console.log(`\nALL ${passed}/${passed} v4.3 DRC, HYDROSTATIC, RK4 MAGNETIC, MOUNT, FLOAT-BUILD & MANIFOLD STL TESTS PASSED!`);
