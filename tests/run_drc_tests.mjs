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
  evaluateFloatAudit
} from '../src/float/floatPhysics.js';
import {
  buildFloatCarrierBaseMeshData,
  buildFloatCarrierLidMeshData,
  getFloatCarrierSpecs,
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

test('Float Magnetic Dipole Physics: PDF Radial has 0 mT center null; Axial N35 has crisp single peak & clean side-lobes', () => {
  const rad = analyzeFloatMagneticProfile({ archId: 'pdf_as_drawn', magnetId: 'n52_10x3', polarity: 'radial' });
  assert.ok(rad.centerMt < 0.01, `Radial center B_y must be 0, got ${rad.centerMt}`);
  assert.equal(rad.hasCenterNull, true);

  const axN52 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n52_10x3', polarity: 'axial' });
  assert.equal(axN52.hasSideLobeCollision, true, 'N52 10x3 side lobes should flag multi-trip warning');

  const axN35 = analyzeFloatMagneticProfile({ archId: 'compact_dn40', magnetId: 'n35_6x2', polarity: 'axial' });
  assert.equal(axN35.hasCenterNull, false);
  assert.equal(axN35.hasSideLobeCollision, false);
  assert.ok(axN35.centerMt > 5.0 && axN35.centerMt < 10.0, `Expected crisp ~6.15 mT peak at R=17.3 mm, got ${axN35.centerMt}`);
});

test('Float 2-Part Permanent Snap-Lock Carrier STLs (Part A Base + Part B Lid): Watertight Genus-1, 2.16% PETG Strain & Poka-Yoke', () => {
  for (const opts of [
    { od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0, magCount: 6 },
    { od: 53.3, bore: 33.8, magDia: 6.0, magThick: 2.0, magCount: 6 }
  ]) {
    const sp = getFloatCarrierSpecs(opts);
    // Elastic PETG cantilever strain safety + permanent one-way snap-lock geometry + Poka-Yoke key check!
    assert.ok(sp.peakStrainPct > 1.0 && sp.peakStrainPct <= 2.5, `PETG strain=${sp.peakStrainPct}% out of safe elastic range`);
    assert.ok(sp.barbSpanW > sp.throatArcW + 0.6 && sp.barbSpanW < sp.cavernArcW - 0.6, 'Barbs must lock behind throat inside cavern');
    assert.ok(sp.dowelKeyW > sp.socketStdW + 0.5 && sp.dowelKeyW < sp.socketKeyW - 0.2, '90 deg Poka-Yoke key must prevent wrong orientation');

    const partA = buildFloatCarrierBaseMeshData(opts);
    const sA = verifyFloatMeshManifold(partA);
    assert.equal(sA.badEdges, 0, `Part A badEdges=${sA.badEdges}`);
    assert.equal(sA.euler, 0, `Part A Euler=${sA.euler} != 0 (Genus-1)`);
    assert.equal(sA.watertight, true);
    assert.equal(sA.zRange[0], 0);
    assert.equal(encodeFloatBinaryStl(partA).byteLength, 84 + partA.faces.length * 50);

    const partBAsm = buildFloatCarrierLidMeshData({ ...opts, printOriented: false });
    const sBAsm = verifyFloatMeshManifold(partBAsm);
    assert.equal(sBAsm.badEdges, 0, `Part B assembled badEdges=${sBAsm.badEdges}`);
    assert.equal(sBAsm.euler, 0, `Part B assembled Euler=${sBAsm.euler} != 0`);
    assert.equal(sBAsm.watertight, true);

    const partBPrt = buildFloatCarrierLidMeshData({ ...opts, printOriented: true });
    const sBPrt = verifyFloatMeshManifold(partBPrt);
    assert.equal(sBPrt.badEdges, 0, `Part B print-oriented badEdges=${sBPrt.badEdges}`);
    assert.equal(sBPrt.euler, 0, `Part B print-oriented Euler=${sBPrt.euler} != 0`);
    assert.equal(sBPrt.watertight, true);
    assert.equal(sBPrt.zRange[0], 0, 'Print-oriented Lid must sit flat on z = 0 build plate');
    assert.equal(encodeFloatBinaryStl(partBPrt).byteLength, 84 + partBPrt.faces.length * 50);
  }
  // Verify exported binary STL files exist in exports/
  for (const fn of ['float_carrier_partA_base_dn40.stl', 'float_carrier_partB_lid_dn40.stl']) {
    const p = path.join(ROOT, 'exports', fn);
    assert.ok(fs.existsSync(p) && fs.statSync(p).size > 200000, `${fn} missing or too small`);
  }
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
