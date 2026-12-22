#!/usr/bin/env node
/**
 * Zero-dependency Node.js bundler for Water Level Sensor 3D CAD Pro.
 * Bundles BOTH architecture options as self-contained single HTML files:
 *   1. m2-truss-cad.html      (3 x M2 250 mm Interlaced Truss — Mobile-First v3)
 *   2. water-sensor-cad.html  (M4 Single-Rod 3-Tank 500 mm — v2.1)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const IMPORT_RE = /^import\s+([\s\S]*?)\s+from\s+['"]([^'"]+)['"];?\s*$/gm;

function bundleApp({ templatePath, cssPath, cssTag, entryPath, scriptTag, outputPath }) {
  const visited = new Set();
  const visiting = new Set();
  const orderedModules = [];
  const externalImports = new Map();

  function walkModule(filePath) {
    const abs = path.resolve(filePath);
    if (visited.has(abs)) return;
    if (visiting.has(abs)) {
      throw new Error(`Circular dependency detected involving: ${path.relative(ROOT, abs)}`);
    }
    visiting.add(abs);

    const raw = fs.readFileSync(abs, 'utf8');
    const localDeps = [];

    const stripped = raw.replace(IMPORT_RE, (_full, clause, spec) => {
      if (spec.startsWith('.')) {
        const depPath = path.resolve(path.dirname(abs), spec);
        localDeps.push(depPath);
        return '';
      }
      const normalized = `import ${clause.trim()} from '${spec}';`;
      if (!externalImports.has(spec)) externalImports.set(spec, new Set());
      externalImports.get(spec).add(normalized);
      return '';
    });

    for (const dep of localDeps) {
      walkModule(dep);
    }

    visiting.delete(abs);
    visited.add(abs);

    const cleaned = stripped
      .replace(/^export\s+(?=(?:async\s+)?(?:function|const|let|var|class)\b)/gm, '')
      .replace(/^export\s+\{[\s\S]*?\};?\s*$/gm, '')
      .trim();

    orderedModules.push({
      rel: path.relative(ROOT, abs).replace(/\\/g, '/'),
      code: cleaned
    });
  }

  walkModule(entryPath);

  const extLines = [];
  for (const set of externalImports.values()) {
    for (const line of set) extLines.push(line);
  }

  const bundleBody = [
    ...extLines,
    '',
    ...orderedModules.map((m) => `// --- Module: ${m.rel} ---\n${m.code}`)
  ]
    .join('\n\n')
    .replace(/<\/script>/gi, '<\\/script>');

  const css = fs.readFileSync(cssPath, 'utf8').trim();
  const template = fs.readFileSync(templatePath, 'utf8');

  if (!template.includes(cssTag)) {
    throw new Error(`Expected stylesheet tag not found in ${path.relative(ROOT, templatePath)}: ${cssTag}`);
  }
  if (!template.includes(scriptTag)) {
    throw new Error(`Expected script tag not found in ${path.relative(ROOT, templatePath)}: ${scriptTag}`);
  }

  const html = template
    .replace(cssTag, `<style>\n${css}\n  </style>`)
    .replace(scriptTag, `<script type="module">\n${bundleBody}\n  </script>`);

  fs.writeFileSync(outputPath, html, 'utf8');
  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${path.basename(outputPath)} (${kb} KB) from ${orderedModules.length} modules + ${path.basename(cssPath)}`);
}

// 1. M4 Single-Rod 3-Tank Architecture (v2.1 — preserved!)
bundleApp({
  templatePath: path.join(ROOT, 'src', 'template.html'),
  cssPath: path.join(ROOT, 'styles', 'cad.css'),
  cssTag: '<link rel="stylesheet" href="./styles/cad.css" />',
  entryPath: path.join(ROOT, 'src', 'main.js'),
  scriptTag: '<script type="module" src="./src/main.js"></script>',
  outputPath: path.join(ROOT, 'water-sensor-cad.html')
});

// 2. 3 x M2 Interlaced Triangular Truss Architecture (v3 — Mobile-First!)
bundleApp({
  templatePath: path.join(ROOT, 'src', 'm2', 'm2Template.html'),
  cssPath: path.join(ROOT, 'styles', 'm2-mobile.css'),
  cssTag: '<link rel="stylesheet" href="./styles/m2-mobile.css" />',
  entryPath: path.join(ROOT, 'src', 'm2', 'm2Main.js'),
  scriptTag: '<script type="module" src="./src/m2/m2Main.js"></script>',
  outputPath: path.join(ROOT, 'm2-truss-cad.html')
});

import {
  buildFloatCarrierBaseMeshData,
  buildFloatCarrierLidMeshData,
  buildVerticalCoreMeshData,
  buildVerticalSleeveMeshData,
  encodeFloatBinaryStl
} from '../src/float/floatStl.js';

// 3. Sealed PVC Magnetic Float & Buoyancy Mechanism Studio (Dedicated Mobile-First Viewer!)
bundleApp({
  templatePath: path.join(ROOT, 'src', 'float', 'floatTemplate.html'),
  cssPath: path.join(ROOT, 'styles', 'm2-mobile.css'),
  cssTag: '<link rel="stylesheet" href="./styles/m2-mobile.css" />',
  entryPath: path.join(ROOT, 'src', 'float', 'floatMain.js'),
  scriptTag: '<script type="module" src="./src/float/floatMain.js"></script>',
  outputPath: path.join(ROOT, 'float-cad.html')
});

// 4. Export Ready-to-Slice STLs for BOTH Print Design 1 (Horizontal) & Print Design 2 (Vertical 2-Ring Push-Pull)
const exportsDir = path.join(ROOT, 'exports');
fs.mkdirSync(exportsDir, { recursive: true });
const carrierBaseMesh = buildFloatCarrierBaseMeshData({ od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0, magCount: 6, ringCount: 2 });
const carrierLidMesh = buildFloatCarrierLidMeshData({ od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0, magCount: 6, ringCount: 2, printOriented: true });
const vertCoreMesh = buildVerticalCoreMeshData({ od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0 });
const vertSleeveMesh = buildVerticalSleeveMeshData({ od: 42.2, bore: 27.0, magDia: 6.0, magThick: 2.0, printOriented: true });

const baseBuf = Buffer.from(encodeFloatBinaryStl(carrierBaseMesh, 'Print Design 1A Base Seat Plate - 2-Ring Horizontal Snap-Lock DN40'));
const lidBuf = Buffer.from(encodeFloatBinaryStl(carrierLidMesh, 'Print Design 1B Snap Lid (Roof-Down) - 2-Ring Horizontal DN40'));
const vCoreBuf = Buffer.from(encodeFloatBinaryStl(vertCoreMesh, 'Print Design 2A Vertical 2-Ring Push-Pull Core DN40'));
const vSleeveBuf = Buffer.from(encodeFloatBinaryStl(vertSleeveMesh, 'Print Design 2B Outer Snap-Over Locking Sleeve (Top-Down) DN40'));

fs.writeFileSync(path.join(exportsDir, 'float_carrier_partA_base_dn40.stl'), baseBuf);
fs.writeFileSync(path.join(exportsDir, 'float_carrier_partB_lid_dn40.stl'), lidBuf);
fs.writeFileSync(path.join(exportsDir, 'float_carrier_vert2ring_core_dn40.stl'), vCoreBuf);
fs.writeFileSync(path.join(exportsDir, 'float_carrier_vert2ring_sleeve_dn40.stl'), vSleeveBuf);
console.log(
  `Exported 4 Carrier STLs: partA_base (${(baseBuf.length / 1024).toFixed(1)} KB), partB_lid (${(lidBuf.length / 1024).toFixed(1)} KB), ` +
  `vert2ring_core (${(vCoreBuf.length / 1024).toFixed(1)} KB), vert2ring_sleeve (${(vSleeveBuf.length / 1024).toFixed(1)} KB)`
);
