#!/usr/bin/env node
/**
 * Automated DRC, Circuit Simulation, Drawings/DXF, STL Manifold & Bundle Tests
 * Runs directly on ES modules under src/ with zero third-party dependencies.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { M, TANKS, TANK_KEYS } from '../src/config/constants.js';
import { evaluateDrc } from '../src/analysis/clashCheck.js';
import { solveSensorStep, expectedNodeRatio } from '../src/simulation/sensorSim.js';
import { buildDrawingSvg, generateDxfForSheet, generateCutListCsv } from '../src/drawings/drawingsStudio.js';
import { getBomItems, generateBomCsv } from '../src/bom/bomTracker.js';
import { PRINTABLE_PARTS, verifyMeshManifold, encodeBinaryStl } from '../src/scene/stlExporter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log('Running Water Level Sensor 3D CAD Pro DRC & Unit Suite...\n');

// 1. Spatial & Electrical DRC across all 3 tanks (flat-aligned defaults)
test('DRC: 0 clashes and 0 warnings across all 3 tank presets (flat-aligned)', () => {
  for (const key of TANK_KEYS) {
    const r = evaluateDrc({ tankKey: key, hexRotDeg: 0, resTolPct: 1.0 });
    assert.equal(r.clashes, 0, `${key} had clashes: ${JSON.stringify(r.checks)}`);
    assert.equal(r.warnings, 0, `${key} had warnings: ${JSON.stringify(r.checks)}`);
    assert.ok(r.minPipeClr >= 1.60, `${key} minPipeClr=${r.minPipeClr}`);
    assert.ok(r.axialMargin >= 14.0, `${key} axialMargin=${r.axialMargin}`);
    assert.ok(r.tailMargin >= 8.5, `${key} tailMargin=${r.tailMargin}`);
  }
});

// 2. Corner-aligned hex nut triggers tight warning (< 1.2 mm) without colliding (> 0 mm)
test('DRC: 30° corner-aligned hex nut flags warning (+1.11 mm) cleanly', () => {
  const r = evaluateDrc({ tankKey: '2.0m', hexRotDeg: 30 });
  assert.equal(r.clashes, 0);
  assert.ok(r.minPipeClr > 1.05 && r.minPipeClr < 1.18, `got ${r.minPipeClr}`);
  assert.equal(r.checks[0].status, 'warn');
});

// 3. Exact 16-bit ADS1115 ESPHome node matching across all 64 nodes under ±1% tolerance & VDD drift
test('Simulator: 100% node accuracy across all 64 nodes (1.2m/2.0m/3.0m) with ±1% tol & VDD 3.05–3.55V', () => {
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

// 4. Dead-zone hold & power-cycle behavior
test('Simulator: dead-zone holds lastValidStep and power-cycle resets cleanly until next reed', () => {
  const tk = TANKS['2.0m'];
  const midGapY = tk.firstNodeY + tk.pitch * 3.5; // halfway between node 4 and node 5
  const held = solveSensorStep({ tankKey: '2.0m', levelMm: midGapY, lastValidStep: 4 });
  assert.equal(held.inDeadZone, true);
  assert.equal(held.lastValidStep, 4);
  const pwr = solveSensorStep({ tankKey: '2.0m', levelMm: midGapY, lastValidStep: 4, faultMode: 'power_cycle_dz' });
  assert.equal(pwr.inDeadZone, true);
  assert.equal(pwr.lastValidStep, 0);
  assert.equal(pwr.pct, null);
});

// 5. Open GND fault detection
test('Simulator: open GND wire triggers OUT_OF_WINDOW fault instead of silent misread', () => {
  const tk = TANKS['2.0m'];
  const out = solveSensorStep({ tankKey: '2.0m', levelMm: tk.firstNodeY + 4 * tk.pitch, faultMode: 'open_gnd' });
  assert.equal(out.faultFlag, 'OUT_OF_WINDOW');
});

// 6. All 4 SVG Drawing Sheets, AutoCAD R12 DXF & CSV exports
test('Drawings Studio: 4 SVG sheets, R12 DXF sections, and Cut-List CSV valid for all tanks', () => {
  for (const key of TANK_KEYS) {
    for (const sh of [1, 2, 3, 4]) {
      const svg = buildDrawingSvg(sh, { tankKey: key });
      assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `sheet ${sh} missing svg tags`);
      const dxf = generateDxfForSheet(sh, { tankKey: key });
      assert.ok(dxf.includes('AC1009') && dxf.includes('ENTITIES') && dxf.trim().endsWith('EOF'), `DXF sheet ${sh} invalid`);
    }
    const csv = generateCutListCsv(key);
    const lines = csv.trim().split('\n');
    assert.equal(lines.length, TANKS[key].nodes + 2, `CSV row count mismatch for ${key}`);
  }
});

// 7. Persistent BOM tracker counts & CSV
test('BOM Tracker: 18 items present, consolidated totals match SPEC.md, CSV valid', () => {
  const allItems = getBomItems('2.0m', 'all');
  assert.equal(allItems.length, 18);
  const byId = Object.fromEntries(allItems.map((i) => [i.id, i]));
  assert.equal(byId['brass-rods'].qty, 13);
  assert.equal(byId['hex-couplers'].qty, 10);
  assert.equal(byId['jam-nuts'].qty, 157);
  assert.equal(byId['reeds'].qty, 64);
  assert.equal(byId['resistors-1k'].qty, 67);
  const csv = generateBomCsv('2.0m', 'all');
  assert.equal(csv.trim().split('\n').length, 19);
});

// 8. In-browser pure-JS watertight STL generators match Python Euler characteristics
test('In-Browser STL Exporters: all 5 printable meshes strictly manifold (badEdges === 0) & binary STL valid', () => {
  const expectedEuler = { washer: 0, jig: 2, tray: 0, foot: 0, collar: -2 };
  for (const part of PRINTABLE_PARTS) {
    const data = part.build({ od: M.washerOd, bore: M.washerBore });
    const stats = verifyMeshManifold(data.verts, data.faces);
    assert.equal(stats.badEdges, 0, `${part.id} has ${stats.badEdges} bad edges`);
    assert.equal(stats.euler, expectedEuler[part.id], `${part.id} Euler=${stats.euler} != ${expectedEuler[part.id]}`);
    assert.ok(stats.volumeMm3 > 100, `${part.id} volume too small: ${stats.volumeMm3}`);
    const stl = encodeBinaryStl(data.verts, data.faces, part.name);
    assert.equal(stl.byteLength, 84 + data.faces.length * 50);
  }
});

// 9. Bundled water-sensor-cad.html exists, has zero local relative imports, and passes Node JS syntax check
test('Bundle Integrity: water-sensor-cad.html has valid ES module syntax and zero relative imports', () => {
  const bundlePath = path.join(ROOT, 'water-sensor-cad.html');
  assert.ok(fs.existsSync(bundlePath), 'water-sensor-cad.html missing');
  const html = fs.readFileSync(bundlePath, 'utf8');
  const m = html.match(/<script type="module">([\s\S]*?)<\/script>/);
  assert.ok(m, 'inline module script not found');
  const js = m[1];
  assert.equal(/^import\s+.*from\s+['"]\.\//m.test(js), false, 'unresolved relative import in bundle');
  // Validate ES module syntax via `node --input-type=module --check`
  execFileSync(process.execPath, ['--input-type=module', '--check'], { input: js, stdio: ['pipe', 'pipe', 'pipe'] });
});

console.log(`\nAll ${passed}/${passed} Node.js DRC & unit checks PASSED!`);
