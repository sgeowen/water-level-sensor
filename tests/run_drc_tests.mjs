#!/usr/bin/env node
/**
 * Automated DRC, Circuit Simulation, Drawings/DXF, STL Manifold & Bundle Tests
 * Verifies BOTH preserved architectures with zero third-party dependencies:
 *   - Option A (v2.1): M4 Single-Rod 3-Tank (1.2m / 2.0m / 3.0m) -> water-sensor-cad.html
 *   - Option B (v3):   3 x M2 (250 mm) Interlaced Triangular Truss -> m2-truss-cad.html
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Option A: M4 v2.1 modules
import { M, TANKS, TANK_KEYS } from '../src/config/constants.js';
import { evaluateDrc } from '../src/analysis/clashCheck.js';
import { solveSensorStep } from '../src/simulation/sensorSim.js';
import { buildDrawingSvg, generateDxfForSheet, generateCutListCsv } from '../src/drawings/drawingsStudio.js';
import { getBomItems, generateBomCsv } from '../src/bom/bomTracker.js';
import { PRINTABLE_PARTS, verifyMeshManifold, encodeBinaryStl } from '../src/scene/stlExporter.js';

// Option B: 3 x M2 Interlaced Truss v3 modules
import { E24_SPEC_20, getActiveE24Table, getE24FiveBands } from '../src/m2/m2Constants.js';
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

// Option C: Sealed PVC Float & Buoyancy Mechanism Studio
import {
  evaluateFloatHydrostatics,
  analyzeFloatMagneticProfile,
  simulateReedColumnSweep,
  findOptimalReedPitch,
  evaluateFloatAudit
} from '../src/float/floatPhysics.js';
import {
  buildFloatCarrierBaseMeshData,
  buildFloatCarrierLidMeshData,
  getFloatCarrierSpecs,
  buildVerticalCoreMeshData,
  buildVerticalSleeveMeshData,
  getVerticalCarrierSpecs,
  verifyFloatMeshManifold,
  encodeFloatBinaryStl
} from '../src/float/floatStl.js';
import { buildFloatBomItems } from '../src/float/floatBom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log('Running Water Level Sensor 3D CAD Pro (M4 v2.1 + 3xM2 v3) DRC & Unit Suite...\n');

// ===========================================================================
// PART A — M4 Single-Rod 3-Tank Architecture (v2.1 — Preserved Option)
// ===========================================================================
test('M4 DRC: 0 clashes and 0 warnings across all 3 tank presets (flat-aligned)', () => {
  for (const key of TANK_KEYS) {
    const r = evaluateDrc({ tankKey: key, hexRotDeg: 0, resTolPct: 1.0 });
    assert.equal(r.clashes, 0, `${key} had clashes: ${JSON.stringify(r.checks)}`);
    assert.equal(r.warnings, 0, `${key} had warnings: ${JSON.stringify(r.checks)}`);
    assert.ok(r.minPipeClr >= 1.60, `${key} minPipeClr=${r.minPipeClr}`);
    assert.ok(r.axialMargin >= 14.0, `${key} axialMargin=${r.axialMargin}`);
    assert.ok(r.tailMargin >= 8.5, `${key} tailMargin=${r.tailMargin}`);
  }
});

test('M4 DRC: 30° corner-aligned hex nut flags warning (+1.11 mm) cleanly', () => {
  const r = evaluateDrc({ tankKey: '2.0m', hexRotDeg: 30 });
  assert.equal(r.clashes, 0);
  assert.ok(r.minPipeClr > 1.05 && r.minPipeClr < 1.18, `got ${r.minPipeClr}`);
  assert.equal(r.checks[0].status, 'warn');
});

test('M4 Simulator: 100% node accuracy across all 64 nodes (1.2m/2.0m/3.0m) with ±1% tol & VDD 3.05–3.55V', () => {
  for (const key of TANK_KEYS) {
    const tk = TANKS[key];
    for (const vdd of [3.05, 3.30, 3.55]) {
      for (let k = 1; k <= tk.nodes; k++) {
        const y = tk.firstNodeY + (k - 1) * tk.pitch;
        const out = solveSensorStep({ tankKey: key, levelMm: y, vdd, resTolPct: 1.0 });
        assert.equal(out.inDeadZone, false, `${key} node ${k} fell into dead-zone`);
        assert.equal(out.matchStep, k, `${key} vdd=${vdd} node ${k} matched ${out.matchStep}`);
        assert.equal(out.faultFlag, null);
      }
    }
  }
});

test('M4 Simulator: dead-zone hold, power-cycle reset & open GND fault detection', () => {
  const tk = TANKS['2.0m'];
  const midGapY = tk.firstNodeY + tk.pitch * 3.5;
  const held = solveSensorStep({ tankKey: '2.0m', levelMm: midGapY, lastValidStep: 4 });
  assert.equal(held.inDeadZone, true);
  assert.equal(held.lastValidStep, 4);
  const pwr = solveSensorStep({ tankKey: '2.0m', levelMm: midGapY, lastValidStep: 4, faultMode: 'power_cycle_dz' });
  assert.equal(pwr.lastValidStep, 0);
  assert.equal(pwr.pct, null);
  const openGnd = solveSensorStep({ tankKey: '2.0m', levelMm: tk.firstNodeY + 4 * tk.pitch, faultMode: 'open_gnd' });
  assert.equal(openGnd.faultFlag, 'OUT_OF_WINDOW');
});

test('M4 Drawings, BOM & 5 Watertight STLs: valid SVG/DXF/CSV, 18 BOM items, badEdges === 0', () => {
  for (const key of TANK_KEYS) {
    for (const sh of [1, 2, 3, 4]) {
      assert.ok(buildDrawingSvg(sh, { tankKey: key }).includes('</svg>'));
      assert.ok(generateDxfForSheet(sh, { tankKey: key }).trim().endsWith('EOF'));
    }
    assert.equal(generateCutListCsv(key).trim().split('\n').length, TANKS[key].nodes + 2);
  }
  const allItems = getBomItems('2.0m', 'all');
  assert.equal(allItems.length, 18);
  assert.equal(generateBomCsv('2.0m', 'all').trim().split('\n').length, 19);

  const expectedEuler = { washer: 0, jig: 2, tray: 0, foot: 0, collar: -2 };
  for (const part of PRINTABLE_PARTS) {
    const data = part.build({ od: M.washerOd, bore: M.washerBore });
    const stats = verifyMeshManifold(data.verts, data.faces);
    assert.equal(stats.badEdges, 0, `${part.id} badEdges=${stats.badEdges}`);
    assert.equal(stats.euler, expectedEuler[part.id]);
    assert.equal(encodeBinaryStl(data.verts, data.faces, part.name).byteLength, 84 + data.faces.length * 50);
  }
});

// ===========================================================================
// PART B — 3 x M2 (250 mm) Interlaced Triangular Truss Architecture (v3)
// ===========================================================================
test('M2 E24 LUT & 5-Band IEC Colors: exact 20 values, min step gap >= 38 counts, max Z_src <= 9.60 kOhm', () => {
  const table = getActiveE24Table(4, 'nano5v');
  assert.equal(table.length, 20);
  assert.equal(E24_SPEC_20[0].ohms, 470);
  assert.equal(E24_SPEC_20[19].ohms, 240000);
  assert.equal(getE24FiveBands(470).codeText, 'Yel-Vio-Blk-Blk-Brn');
  assert.equal(getE24FiveBands(1000).codeText, 'Brn-Blk-Blk-Brn-Brn');
  assert.equal(getE24FiveBands(9100).codeText, 'Wht-Brn-Blk-Brn-Brn');
  assert.equal(getE24FiveBands(240000).codeText, 'Red-Yel-Blk-Org-Brn');
  let minGap = Infinity;
  for (let i = 1; i < table.length; i++) {
    minGap = Math.min(minGap, table[i].expectedAdc - table[i - 1].expectedAdc);
  }
  assert.equal(minGap, 38, `Expected min E24 ADC gap 38, got ${minGap}`);
  assert.ok(table[19].zSrc <= 9601, `Step 20 Z_src=${table[19].zSrc} > 9.6 kOhm`);
});

test('M2 DRC: 0 errors & 0 warnings on spec default; detects missing top stub & 8-mod 10-bit margin', () => {
  const def = computeM2Drc({
    modules: 4, controller: 'nano5v', shroud: '65', pipeId: 17.0,
    couplerLen: 10, topStub: true, discOd: 15.5, discBore: 2.2
  });
  assert.equal(def.errCount, 0, JSON.stringify(def.rules));
  assert.equal(def.warnCount, 0, JSON.stringify(def.rules));
  assert.ok(Math.abs(def.summary.c2c - 8.227) < 0.01);
  assert.ok(Math.abs(def.summary.gapWasherToWasher - 3.227) < 0.01);
  assert.ok(Math.abs(def.summary.gapWasherToRod - 4.727) < 0.01);

  // Turning off 40 mm top stub triggers warning
  const noStub = computeM2Drc({
    modules: 4, controller: 'nano5v', shroud: '65', pipeId: 17.0,
    couplerLen: 10, topStub: false, discOd: 15.5, discBore: 2.2
  });
  assert.ok(noStub.warnCount >= 1);

  // 8 modules (40 steps/ch) on 10-bit Nano flags margin warning/error, resolved by ESP32+ADS1115 16-bit!
  const mod8Nano = computeM2Drc({ modules: 8, controller: 'nano5v', shroud: '65', pipeId: 17.0, couplerLen: 10, topStub: true, discOd: 15.5, discBore: 2.2 });
  const mod8Esp = computeM2Drc({ modules: 8, controller: 'esp32ads', shroud: '65', pipeId: 17.0, couplerLen: 10, topStub: true, discOd: 15.5, discBore: 2.2 });
  const nanoRule = mod8Nano.rules.find((r) => r.id === 'adc_e24_margin');
  const espRule = mod8Esp.rules.find((r) => r.id === 'adc_e24_margin');
  assert.notEqual(nanoRule.status, 'ok');
  assert.equal(espRule.status, 'ok');
});

test('M2 Interlaced Simulator: 100% accuracy across all 79 discrete 12.5 mm heights + stuck-reed fault', () => {
  // 40 physical nodes (12.5, 37.5, ..., 987.5) + 39 exact midpoints (25.0, 50.0, ..., 975.0) = 79 levels
  for (let i = 0; i < 79; i++) {
    const h = 12.5 + i * 12.5;
    const out = evaluateM2Interlaced({ floatY: h, modules: 4, controller: 'nano5v' });
    assert.equal(out.decodedHeight, h, `Height ${h} mm decoded as ${out.decodedHeight} (${out.state})`);
    if (i % 4 === 0) assert.equal(out.state, 'ODD');
    else if (i % 4 === 2) assert.equal(out.state, 'EVEN');
    else assert.equal(out.state, 'MIDPOINT');
  }

  // Stuck-reed fault detection when |Step(A0) - Step(A1)| > 1
  const fault = evaluateM2Interlaced({ floatY: 487.5, modules: 4, controller: 'nano5v', faultMode: 'stuck_reed' });
  assert.equal(fault.state, 'FAULT');
  assert.equal(fault.severity, 'err');

  // ESP32 + ADS1115 16-bit midpoint decoding check
  const espMid = evaluateM2Interlaced({ floatY: 500.0, modules: 4, controller: 'esp32ads' });
  assert.equal(espMid.state, 'MIDPOINT');
  assert.equal(espMid.decodedHeight, 500.0);
});

test('M2 Drawings Studio & Dynamic BOM: 4 SVG sheets, R12 DXF, E24 CSV & option-reactive BOM', () => {
  const st = { modules: 4, controller: 'nano5v', shroud: '65', pipeId: 17.0, couplerLen: 10, topStub: true, discOd: 15.5, discBore: 2.2 };
  for (const sh of [1, 2, 3, 4]) {
    const svg = getM2DrawingSvg(sh, st);
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `M2 sheet ${sh} invalid`);
  }
  const dxf = buildM2SpacerDxf(st);
  assert.ok(dxf.includes('M2_BORES') && dxf.trim().endsWith('EOF'));
  const e24Csv = buildM2E24Csv(st);
  assert.equal(e24Csv.trim().split('\n').length, 21);

  const bom = buildM2BomItems(st);
  assert.equal(bom.length, 16);
  assert.equal(buildM2BomCsv(st).trim().split('\n').length, 17);
});

test('M2 In-Browser Watertight Genus-3 STLs: Spacer Disc & Top Epoxy Collar (Euler = -4, badEdges === 0)', () => {
  const spacer = buildM2SpacerDiscMeshData({ od: 15.5, bore: 2.2, pcd: 9.5, thick: 2.0 });
  const sStats = verifyM2MeshManifold(spacer);
  assert.equal(sStats.badEdges, 0, `spacer badEdges=${sStats.badEdges}`);
  assert.equal(sStats.euler, -4, `spacer Euler=${sStats.euler} != -4`);
  assert.ok(sStats.volumeMm3 > 320 && sStats.volumeMm3 < 380, `spacer vol=${sStats.volumeMm3}`);
  assert.equal(encodeM2BinaryStl(spacer).byteLength, 84 + spacer.faces.length * 50);

  const collar = buildM2TopEpoxyCollarMeshData({ pcd: 9.5, bore: 2.2 });
  const cStats = verifyM2MeshManifold(collar);
  assert.equal(cStats.badEdges, 0, `collar badEdges=${cStats.badEdges}`);
  assert.equal(cStats.euler, -4, `collar Euler=${cStats.euler} != -4`);
  assert.ok(cStats.volumeMm3 > 3000 && cStats.volumeMm3 < 3900, `collar vol=${cStats.volumeMm3}`);
  assert.equal(encodeM2BinaryStl(collar).byteLength, 84 + collar.faces.length * 50);
});

// ===========================================================================
// PART C — Sealed PVC Magnetic Float & Buoyancy Mechanism Studio
// ===========================================================================
test('Float Hydrostatics & Audit: PDF baseline sinks (-38 g) & fails; DN40, DN50 & EVA Foam float with 6/6 PASS', () => {
  const pdf = evaluateFloatAudit({ archId: 'pdf_as_drawn', lengthMm: 120, magnetId: 'n52_10x3', polarity: 'radial', shroud: '65' });
  assert.equal(pdf.hydro.floats, false);
  assert.ok(pdf.hydro.netBuoyancyG < -30, `PDF should sink (~-38g), got ${pdf.hydro.netBuoyancyG}`);
  assert.ok(pdf.errCount >= 3, `PDF should flag >=3 critical failures, got ${pdf.errCount}`);

  const dn40 = evaluateFloatAudit({ archId: 'compact_dn40', lengthMm: 125, magnetId: 'n35_6x2', polarity: 'axial', shroud: '65' });
  assert.equal(dn40.hydro.floats, true);
  assert.ok(dn40.hydro.netBuoyancyG > 50, `DN40 lift=${dn40.hydro.netBuoyancyG}`);
  assert.equal(dn40.errCount, 0, JSON.stringify(dn40.rules));
  assert.equal(dn40.warnCount, 0, JSON.stringify(dn40.rules));

  const dn50 = evaluateFloatHydrostatics({ archId: 'pontoon_dn50', lengthMm: 115, magnetId: 'n35_6x2' });
  assert.equal(dn50.floats, true);
  assert.ok(dn50.netBuoyancyG > 50);

  const foam = evaluateFloatHydrostatics({ archId: 'foam_collar', lengthMm: 120, magnetId: 'n35_6x2' });
  assert.equal(foam.floats, true);
  assert.ok(foam.netBuoyancyG > 140);
  assert.ok(buildFloatBomItems({ archId: 'compact_dn40', lengthMm: 125, magnetId: 'n35_6x2', polarity: 'axial' }).length >= 6);
});

test('Float Magnetic Dipole Physics: 1/2 Rings, 3/6 Mags, Horiz 0°, Vert 90° Push-Pull, 45° Tilt & Halbach Hybrid', () => {
  const rad = analyzeFloatMagneticProfile({ archId: 'pdf_as_drawn', magnetId: 'n52_10x3', polarity: 'radial' });
  assert.ok(rad.centerMt < 0.01, `Radial center B_y must be 0, got ${rad.centerMt}`);
  assert.equal(rad.hasCenterNull, true);

  const axN52 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n52_10x3', polarity: 'axial', ringCount: 1, magsPerRing: 6, magOrient: 'horiz' });
  assert.equal(axN52.hasSideLobeCollision, true, 'N52 10x3 side lobes should flag multi-trip warning');

  const h2x3 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3, magOrient: 'horiz' });
  assert.equal(h2x3.totalMagnets, 6);
  assert.equal(h2x3.hasCenterNull, false);
  assert.equal(h2x3.hasSideLobeCollision, false);
  assert.ok(h2x3.snr > 4.5, `Horizontal 2x3 should have ultra-clean SNR >= 4.5x, got ${h2x3.snr}`);

  // Vertical 1-ring alone = 0 mT center NULL; Vertical 2-ring stacked Push-Pull = +15% HIGHER mT/mag than Horizontal!
  const v1x3 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 1, magsPerRing: 3, magOrient: 'vert' });
  assert.equal(v1x3.hasCenterNull, true, '1-ring vertical must produce 0 mT center null');
  const v2x3 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3, magOrient: 'vert' });
  assert.equal(v2x3.totalMagnets, 6);
  assert.equal(v2x3.hasCenterNull, false);
  assert.ok(v2x3.mtPerMagnet > h2x3.mtPerMagnet * 1.12, `Vert 2-ring Push-Pull (${v2x3.mtPerMagnet}) must beat Horiz (${h2x3.mtPerMagnet}) per magnet!`);

  // 45° Conical: 1-ring skewed; 2-ring mirrored centers peak cleanly at y = 0 & beats Horiz!
  const a1x3 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 1, magsPerRing: 3, magOrient: 'angle45' });
  assert.equal(a1x3.isAsymmetric, true, '1-ring 45 deg should flag skewed peak');
  const a2x3 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3, magOrient: 'angle45' });
  assert.equal(a2x3.isAsymmetric, false);
  assert.ok(a2x3.centerMt > h2x3.centerMt, `45 deg 2-ring (${a2x3.centerMt}) should beat Horiz 2-ring (${h2x3.centerMt})`);

  // Symmetric 3-Layer Halbach Hybrid (Vert + Horiz)
  const hb = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3, magOrient: 'halbach' });
  assert.equal(hb.totalMagnets, 9);
  assert.ok(hb.centerMt > 9.5 && hb.snr > 3.2, `Halbach Hybrid should concentrate >9.5 mT with >3.2x SNR, got ${hb.centerMt} / ${hb.snr}`);
});

test('Float 2 Print Designs (Horizontal Clamshell + Vertical 2-Ring Push-Pull): All Watertight Genus-1 STLs & Safe PETG Strain', () => {
  // Print Design 1: Horizontal 1-Ring & 2-Ring Stacked
  for (const opts of [
    { od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0, magCount: 6, ringCount: 1 },
    { od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0, magCount: 6, ringCount: 2 },
    { od: 53.3, bore: 33.8, magDia: 6.0, magThick: 2.0, magCount: 6, ringCount: 2 }
  ]) {
    const sp = getFloatCarrierSpecs(opts);
    assert.ok(sp.peakStrainPct > 0.5 && sp.peakStrainPct <= 2.5, `Design 1 PETG strain=${sp.peakStrainPct}%`);
    assert.ok(sp.barbSpanW > sp.throatArcW + 0.6 && sp.barbSpanW < sp.cavernArcW - 0.6);
    assert.ok(sp.dowelKeyW > sp.socketStdW + 0.5 && sp.dowelKeyW < sp.socketKeyW - 0.2);

    for (const m of [
      buildFloatCarrierBaseMeshData(opts),
      buildFloatCarrierLidMeshData({ ...opts, printOriented: false }),
      buildFloatCarrierLidMeshData({ ...opts, printOriented: true })
    ]) {
      const s = verifyFloatMeshManifold(m);
      assert.equal(s.badEdges, 0, `${m.name} badEdges=${s.badEdges}`);
      assert.equal(s.euler, 0, `${m.name} Euler=${s.euler}`);
      assert.equal(s.watertight, true);
      assert.equal(encodeFloatBinaryStl(m).byteLength, 84 + m.faces.length * 50);
    }
  }

  // Print Design 2: Vertical 2-Ring Push-Pull Core + Outer Snap-Over Locking Sleeve (DN40 & DN50)
  for (const opts of [
    { od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0 },
    { od: 53.3, bore: 33.8, magDia: 6.0, magThick: 2.0 }
  ]) {
    const vsp = getVerticalCarrierSpecs(opts);
    assert.ok(vsp.peakStrainPct > 0.8 && vsp.peakStrainPct <= 2.5, `Design 2 PETG strain=${vsp.peakStrainPct}%`);
    assert.ok(vsp.barbSpanW > vsp.throatArcW + 0.6 && vsp.barbSpanW < vsp.cavernArcW - 0.6);
    for (const m of [
      buildVerticalCoreMeshData(opts),
      buildVerticalSleeveMeshData({ ...opts, printOriented: false }),
      buildVerticalSleeveMeshData({ ...opts, printOriented: true })
    ]) {
      const s = verifyFloatMeshManifold(m);
      assert.equal(s.badEdges, 0, `${m.name} badEdges=${s.badEdges}`);
      assert.equal(s.euler, 0, `${m.name} Euler=${s.euler}`);
      assert.equal(s.watertight, true);
      assert.equal(encodeFloatBinaryStl(m).byteLength, 84 + m.faces.length * 50);
    }
  }

  // Verify all 4 exported ready-to-slice carrier STLs exist in exports/
  for (const fn of [
    'float_carrier_partA_base_dn40.stl',
    'float_carrier_partB_lid_dn40.stl',
    'float_carrier_vert2ring_core_dn40.stl',
    'float_carrier_vert2ring_sleeve_dn40.stl'
  ]) {
    const p = path.join(ROOT, 'exports', fn);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 200000, `${fn} missing or too small`);
  }

  // Verify Helmholtz Wide-Band (ringSepMm = 12 mm) horizontal 2-ring STL also remains strictly watertight Genus-1!
  const helmOpts = { od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0, magCount: 6, ringCount: 2, ringSepMm: 12.0 };
  for (const m of [buildFloatCarrierBaseMeshData(helmOpts), buildFloatCarrierLidMeshData({ ...helmOpts, printOriented: true })]) {
    const s = verifyFloatMeshManifold(m);
    assert.equal(s.badEdges, 0, `Helmholtz ${m.name} badEdges=${s.badEdges}`);
    assert.equal(s.euler, 0, `Helmholtz ${m.name} Euler=${s.euler}`);
    assert.equal(s.watertight, true);
  }
});

test('Float Rising-Sweep Reed Simulator: 25 mm DN40 dead-zone fail, Vert 3× false re-trip fail, & 3 ±15% AT Robust Winners PASS', () => {
  // 1. 25 mm pitch in DN40 MUST flag a dead-zone failure (pct0 > 0)
  const fail25 = simulateReedColumnSweep({
    archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3,
    magOrient: 'horiz', horizRingSepMm: 12.0, reedPitchMm: 25.0, reedPullInMt: 1.5
  });
  assert.equal(fail25.triggersPerReed, 1);
  assert.ok(fail25.pct0 > 0, `25 mm in DN40 should have dead zones, got pct0=${fail25.pct0}`);
  assert.equal(fail25.verdict, 'FAIL_DEAD_ZONE');

  // 2. Vertical 2-Ring Push-Pull on 10-15 AT (1.5 mT) MUST flag 3x false side-lobe re-trigger!
  const failVert = simulateReedColumnSweep({
    archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3,
    magOrient: 'vert', reedPitchMm: 16.0, reedPullInMt: 1.5
  });
  assert.equal(failVert.triggersPerReed, 3, `Vert 2R×3 @ 1.5 mT should false-trip 3x, got ${failVert.triggersPerReed}`);
  assert.equal(failVert.verdict, 'FAIL_MULTI_TRIGGER');

  // 3. Winner #1: DN40 + 2R×3 Horiz N35 (Helmholtz Δy=12 mm) + 10-15 AT (1.5 mT) @ 16.0 mm coaxial pitch!
  const w1 = simulateReedColumnSweep({
    archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3,
    magOrient: 'horiz', horizRingSepMm: 12.0, reedPitchMm: 16.0, reedPullInMt: 1.5
  });
  assert.equal(w1.triggersPerReed, 1);
  assert.equal(w1.pct0, 0);
  assert.equal(w1.pct3, 0);
  assert.ok(w1.pct1 >= 40 && w1.pct2 >= 35, `Winner #1 should be near 50/50 Golden Ratio, got ${w1.pct1}/${w1.pct2}`);
  assert.equal(w1.toleranceCheck.robustPass, true, `Winner #1 must pass ±15% AT corners: ${JSON.stringify(w1.toleranceCheck)}`);
  assert.equal(w1.verdict, 'PASS_ROBUST');
  assert.equal(w1.effectiveResMm, 8.0);
  assert.equal(w1.fitsCoaxial14mm, true);

  // 4. Winner #2: DN40 + 2R×3 Horiz N52 (Δy=10 mm) + Std 15-20 AT (2.2 mT) @ 16.0 mm coaxial pitch!
  const w2 = simulateReedColumnSweep({
    archId: 'compact_dn40', magnetId: 'n52_6x2', ringCount: 2, magsPerRing: 3,
    magOrient: 'horiz', horizRingSepMm: 10.0, reedPitchMm: 16.0, reedPullInMt: 2.2
  });
  assert.equal(w2.triggersPerReed, 1);
  assert.equal(w2.pct0, 0);
  assert.equal(w2.pct3, 0);
  assert.equal(w2.toleranceCheck.robustPass, true, `Winner #2 must pass ±15% AT corners: ${JSON.stringify(w2.toleranceCheck)}`);
  assert.equal(w2.verdict, 'PASS_ROBUST');

  // 5. Winner #3: DN50 + 2R×6 Horiz N35 (Δy=11 mm) + Std 15-20 AT (2.2 mT) @ 20.0 mm wide pitch!
  const w3 = simulateReedColumnSweep({
    archId: 'pontoon_dn50', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 6,
    magOrient: 'horiz', horizRingSepMm: 11.0, reedPitchMm: 20.0, reedPullInMt: 2.2
  });
  assert.equal(w3.triggersPerReed, 1);
  assert.equal(w3.pct0, 0);
  assert.equal(w3.pct3, 0);
  assert.equal(w3.toleranceCheck.robustPass, true, `Winner #3 must pass ±15% AT corners: ${JSON.stringify(w3.toleranceCheck)}`);
  assert.equal(w3.verdict, 'PASS_ROBUST');
  assert.equal(w3.effectiveResMm, 10.0);

  // 6. Auto-Find Best Pitch finds Golden-Ratio pitch (~15.5-16 mm) for Winner #1
  const opt = findOptimalReedPitch({
    archId: 'compact_dn40', magnetId: 'n35_6x2', ringCount: 2, magsPerRing: 3,
    magOrient: 'horiz', horizRingSepMm: 12.0, reedPitchMm: 25.0, reedPullInMt: 1.5
  });
  assert.equal(opt.found, true);
  assert.ok(opt.optimalPitchMm >= 14.5 && opt.optimalPitchMm <= 16.5, `opt=${opt.optimalPitchMm}`);

  // 7. Tall 9-Deck Tapered Pucks for 50.0 mm Reed Pitch (DN50 & DN40) MUST pass 1x trip, 0% dead, 0% 3+, ±15% AT robust, AND float!
  const tallDn50 = evaluateFloatAudit({
    archId: 'pontoon_dn50', lengthMm: 180, magnetId: 'n35_6x2',
    magOrient: 'tapered', reedPitchMm: 50.0, reedPullInMt: 2.2, shroud: '80'
  });
  assert.equal(tallDn50.hydro.floats, true);
  assert.ok(tallDn50.hydro.netBuoyancyG > 90, `Tall DN50 lift=${tallDn50.hydro.netBuoyancyG}`);
  assert.equal(tallDn50.reedSweep.triggersPerReed, 1);
  assert.equal(tallDn50.reedSweep.pct0, 0);
  assert.equal(tallDn50.reedSweep.pct3, 0);
  assert.ok(tallDn50.reedSweep.pct2 >= 30, `Tall DN50 2-sw=${tallDn50.reedSweep.pct2}`);
  assert.equal(tallDn50.reedSweep.effectiveResMm, 25.0);
  assert.equal(tallDn50.reedSweep.toleranceCheck.robustPass, true);
  assert.equal(tallDn50.errCount, 0, JSON.stringify(tallDn50.rules));

  const tallDn40 = evaluateFloatAudit({
    archId: 'compact_dn40', lengthMm: 175, magnetId: 'n35_6x2',
    magOrient: 'tapered', reedPitchMm: 50.0, reedPullInMt: 2.2, shroud: '65'
  });
  assert.equal(tallDn40.hydro.floats, true);
  assert.ok(tallDn40.hydro.netBuoyancyG > 50, `Tall DN40 lift=${tallDn40.hydro.netBuoyancyG}`);
  assert.equal(tallDn40.reedSweep.triggersPerReed, 1);
  assert.equal(tallDn40.reedSweep.pct0, 0);
  assert.equal(tallDn40.reedSweep.pct3, 0);
  assert.ok(tallDn40.reedSweep.pct2 >= 20, `Tall DN40 2-sw=${tallDn40.reedSweep.pct2}`);
  assert.equal(tallDn40.reedSweep.effectiveResMm, 25.0);
  assert.equal(tallDn40.reedSweep.toleranceCheck.robustPass, true);
  assert.equal(tallDn40.errCount, 0, JSON.stringify(tallDn40.rules));
});

test('Bundle Integrity: ALL 3 apps (water-sensor-cad.html, m2-truss-cad.html, float-cad.html) pass ES module syntax checks', () => {
  for (const fn of ['water-sensor-cad.html', 'm2-truss-cad.html', 'float-cad.html']) {
    const bundlePath = path.join(ROOT, fn);
    assert.ok(fs.existsSync(bundlePath), `${fn} missing`);
    const html = fs.readFileSync(bundlePath, 'utf8');
    const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    assert.ok(m, `${fn}: inline module script not found`);
    const js = m[1];
    assert.equal(/^import\s+.*from\s+['"]\.\//m.test(js), false, `${fn}: unresolved relative import`);
    execFileSync(process.execPath, ['--input-type=module', '--check'], { input: js, stdio: ['pipe', 'pipe', 'pipe'] });
  }
});

console.log(`\nAll ${passed}/${passed} Node.js DRC, Simulator, Float Physics, STL & Bundle checks PASSED!`);
