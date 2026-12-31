#!/usr/bin/env node
/**
 * Zero-dependency Node.js bundler for Water Level Sensor 3D CAD Pro (v4.0).
 * Bundles BOTH active mobile-first 3D CAD apps as self-contained single HTML files:
 *   1. m2-truss-cad.html   (3 × M2 Brass Truss + 2×20 mm Nylon Spacers — 3 Tanks)
 *   2. float-cad.html      (Tall 9-Deck Sealed PVC Float & 3D Magnetic Field Studio)
 * And exports verified watertight 12-part PETG Build Plate STLs for DN50 & DN40.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildTallPlateMeshData,
  verifyTallMeshManifold,
  encodeTallBinaryStl
} from '../src/float/tallCarrierStl.js';
import {
  buildDn25FlangeMeshData,
  buildGlandBossMeshData,
  buildMcuSledMeshData,
  verifyMountMeshManifold,
  encodeMountBinaryStl
} from '../src/mount/mountStl.js';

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
    .replace(cssTag, () => `<style>\n${css}\n  </style>`)
    .replace(scriptTag, () => `<script type="module">\n${bundleBody}\n  </script>`);

  fs.writeFileSync(outputPath, html, 'utf8');
  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built ${path.basename(outputPath)} (${kb} KB) from ${orderedModules.length} modules + ${path.basename(cssPath)}`);
}

// 1. 3 x M2 Interlaced Triangular Truss + 2x20 mm Nylon Spacers (v4.0 — Mobile-First!)
bundleApp({
  templatePath: path.join(ROOT, 'src', 'm2', 'm2Template.html'),
  cssPath: path.join(ROOT, 'styles', 'm2-mobile.css'),
  cssTag: '<link rel="stylesheet" href="./styles/m2-mobile.css" />',
  entryPath: path.join(ROOT, 'src', 'm2', 'm2Main.js'),
  scriptTag: '<script type="module" src="./src/m2/m2Main.js"></script>',
  outputPath: path.join(ROOT, 'm2-truss-cad.html')
});

// 2. Unified Tall 9-Deck Sealed PVC Float & 3D Magnetic Field Studio (v4.0 — Mobile-First!)
bundleApp({
  templatePath: path.join(ROOT, 'src', 'float', 'floatTemplate.html'),
  cssPath: path.join(ROOT, 'styles', 'm2-mobile.css'),
  cssTag: '<link rel="stylesheet" href="./styles/m2-mobile.css" />',
  entryPath: path.join(ROOT, 'src', 'float', 'floatMain.js'),
  scriptTag: '<script type="module" src="./src/float/floatMain.js"></script>',
  outputPath: path.join(ROOT, 'float-cad.html')
});

// 3. Tank-Top Adjustable Stand, DN40/DN50 Nano MCU Cavity & Barrel Union Studio (v4.1!)
bundleApp({
  templatePath: path.join(ROOT, 'src', 'mount', 'mountTemplate.html'),
  cssPath: path.join(ROOT, 'styles', 'm2-mobile.css'),
  cssTag: '<link rel="stylesheet" href="./styles/m2-mobile.css" />',
  entryPath: path.join(ROOT, 'src', 'mount', 'mountMain.js'),
  scriptTag: '<script type="module" src="./src/mount/mountMain.js"></script>',
  outputPath: path.join(ROOT, 'mount-cad.html')
});

// 4. Dedicated Float Casing Construction & Cross-Section Studio (v4.3!)
bundleApp({
  templatePath: path.join(ROOT, 'src', 'floatbuild', 'fbTemplate.html'),
  cssPath: path.join(ROOT, 'styles', 'm2-mobile.css'),
  cssTag: '<link rel="stylesheet" href="./styles/m2-mobile.css" />',
  entryPath: path.join(ROOT, 'src', 'floatbuild', 'fbMain.js'),
  scriptTag: '<script type="module" src="./src/floatbuild/fbMain.js"></script>',
  outputPath: path.join(ROOT, 'float-build-cad.html')
});

// 4. Export Verified Watertight 12-Part Tall 9-Deck Build Plate STLs (DN50 & DN40, badEdges = 0)
const exportsDir = path.join(ROOT, 'exports');
fs.mkdirSync(exportsDir, { recursive: true });
for (const size of ['DN50', 'DN40']) {
  const plate = buildTallPlateMeshData(size);
  const stats = verifyTallMeshManifold(plate);
  if (stats.badEdges !== 0 || stats.volumeMm3 <= 0) {
    throw new Error(`Tall 9-Deck ${size} plate failed manifold check: badEdges=${stats.badEdges}`);
  }
  const buf = Buffer.from(encodeTallBinaryStl(plate, `Tall 9-Deck ${size} Full 12-Part Build Plate Hardened PETG Watertight`));
  const fname = `tall9deck_${size.toLowerCase()}_plate.stl`;
  fs.writeFileSync(path.join(exportsDir, fname), buf);
  console.log(`Exported ${fname} (${(buf.length / 1024).toFixed(1)} KB · F=${stats.faces} · Euler=${stats.euler} · bad=${stats.badEdges} · ${stats.volumeCm3.toFixed(1)} cm3)`);
}

// 5. Export Verified Watertight Tank-Top Mount & Nano Cavity STLs (badEdges = 0)
for (const [fname, mesh] of [
  ['dn25_roof_flange.stl', buildDn25FlangeMeshData()],
  ['dn25_cap_gland_boss.stl', buildGlandBossMeshData()],
  ['mcu_sled_dn50.stl', buildMcuSledMeshData()]
]) {
  const stats = verifyMountMeshManifold(mesh);
  if (stats.badEdges !== 0 || stats.volumeMm3 <= 0) {
    throw new Error(`${fname} failed manifold check: badEdges=${stats.badEdges}`);
  }
  const buf = Buffer.from(encodeMountBinaryStl(mesh, `Water Level Sensor v4.1 ${fname} PETG Watertight`));
  fs.writeFileSync(path.join(exportsDir, fname), buf);
  console.log(`Exported ${fname} (${(buf.length / 1024).toFixed(1)} KB · F=${stats.faces} · Euler=${stats.euler} · bad=${stats.badEdges} · ${stats.volumeCm3.toFixed(1)} cm3)`);
}
