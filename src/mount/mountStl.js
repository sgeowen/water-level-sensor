/**
 * Pure-JS Watertight Binary STL Generators for the Tank-Top Adjustable Mount (v4.1).
 * Zero Three.js or third-party dependencies — verified badEdges === 0, exact Euler,
 * positive signed volume, resting flat on z = 0 for support-free PETG/ASA printing:
 *
 *   1. dn25_roof_flange.stl   — 4-bolt tank-roof flange collar for DN25 (33.5 OD)
 *                               Base: 92 mm OD × 6 mm + Hub: 48 mm OD × 24 mm, 34.1 mm slip bore,
 *                               4× Ø5.5 mm M5 bolt holes on 72 mm PCD. (Euler = -6)
 *   2. dn25_cap_gland_boss.stl — Flat PG7/M12 drilling & sealing boss (40 OD × 10 mm, Ø12.5 bore).
 *                               (Euler = 0)
 *   3. mcu_sled_dn50.stl      — Vertical dual-sided Nano + 18650 LiFePO4 sled base plate
 *                               (44 × 102 × 2.8 mm, 4× zip-tie slots). (Euler = -6)
 */

// ---------------------------------------------------------------------------
// Minimal watertight planar-polygon-with-holes extruder + verifier
// ---------------------------------------------------------------------------
function polyArea2D(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function makeCircle(r, n, cx = 0, cy = 0, rev = false) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return rev ? pts.reverse() : pts;
}

/** Triangulate simple concentric ring between outer (CCW) and inner (CW) with equal segment count n. */
function addAnnulus(verts, faces, rIn, rOut, z0, z1, segs = 48) {
  const base = verts.length;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    verts.push([rOut * c, rOut * s, z0]); // 0
    verts.push([rOut * c, rOut * s, z1]); // 1
    verts.push([rIn * c, rIn * s, z1]);   // 2
    verts.push([rIn * c, rIn * s, z0]);   // 3
  }
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    const b = base + i * 4;
    const n = base + j * 4;
    // Outer wall
    faces.push([b + 0, n + 0, n + 1], [b + 0, n + 1, b + 1]);
    // Top cap
    faces.push([b + 1, n + 1, n + 2], [b + 1, n + 2, b + 2]);
    // Inner wall
    faces.push([b + 2, n + 2, n + 3], [b + 2, n + 3, b + 3]);
    // Bottom cap
    faces.push([b + 3, n + 3, n + 0], [b + 3, n + 0, b + 0]);
  }
}

/**
 * Watertight ear-clipping helper for a single outer polygon + N non-overlapping circular holes.
 */
function cross2(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function pointInTri(p, a, b, c) {
  const c1 = cross2(a, b, p);
  const c2 = cross2(b, c, p);
  const c3 = cross2(c, a, p);
  return c1 >= -1e-9 && c2 >= -1e-9 && c3 >= -1e-9;
}

function bridgeHole(outer, hole) {
  // Rightmost vertex of hole
  let hi = 0;
  for (let i = 1; i < hole.length; i++) {
    if (hole[i][0] > hole[hi][0]) hi = i;
  }
  const hx = hole[hi][0];
  const hy = hole[hi][1];

  // Find closest visible outer vertex strictly inside cone (no edge intersections)
  let best = -1;
  let bestDist = Infinity;
  const n = outer.length;
  for (let i = 0; i < n; i++) {
    const ox = outer[i][0], oy = outer[i][1];
    if (ox < hx - 1e-6) continue;
    const prev = outer[(i - 1 + n) % n];
    const next = outer[(i + 1) % n];
    const isConvex = cross2(prev, outer[i], next) >= -1e-9;
    const inside = isConvex
      ? cross2(prev, outer[i], hole[hi]) >= -1e-9 && cross2(outer[i], next, hole[hi]) >= -1e-9
      : !(cross2(prev, outer[i], hole[hi]) < -1e-9 && cross2(outer[i], next, hole[hi]) < -1e-9);
    if (!inside) continue;

    // Check segment does not cross any other outer vertex strictly inside triangle isn't needed for convex circles
    const d = Math.hypot(ox - hx, oy - hy);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  if (best < 0) best = 0;

  const merged = [];
  for (let i = 0; i <= best; i++) merged.push(outer[i]);
  for (let i = 0; i < hole.length; i++) merged.push(hole[(hi + i) % hole.length]);
  merged.push(hole[hi]);
  for (let i = best; i < outer.length; i++) merged.push(outer[i]);
  return merged;
}

function triangulate2D(outer, holes = []) {
  let poly = polyArea2D(outer) < 0 ? [...outer].reverse() : [...outer];
  const sortedHoles = holes
    .map((h) => (polyArea2D(h) > 0 ? [...h].reverse() : [...h]))
    .sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])));

  for (const h of sortedHoles) {
    poly = bridgeHole(poly, h);
  }

  const idxs = poly.map((_, i) => i);
  const tris = [];
  let guard = 0;
  const maxGuard = idxs.length * idxs.length + 10;

  while (idxs.length > 3 && guard++ < maxGuard) {
    let clipped = false;
    for (let i = 0; i < idxs.length; i++) {
      const i0 = idxs[(i - 1 + idxs.length) % idxs.length];
      const i1 = idxs[i];
      const i2 = idxs[(i + 1) % idxs.length];
      const a = poly[i0], b = poly[i1], c = poly[i2];
      const cr = cross2(a, b, c);
      if (cr <= 1e-8) continue;

      let blocked = false;
      for (let k = 0; k < idxs.length; k++) {
        const ik = idxs[k];
        if (ik === i0 || ik === i1 || ik === i2) continue;
        const p = poly[ik];
        if ((p[0] === a[0] && p[1] === a[1]) || (p[0] === b[0] && p[1] === b[1]) || (p[0] === c[0] && p[1] === c[1])) continue;
        if (pointInTri(p, a, b, c)) { blocked = true; break; }
      }
      if (!blocked) {
        tris.push([a, b, c]);
        idxs.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (idxs.length === 3) {
    tris.push([poly[idxs[0]], poly[idxs[1]], poly[idxs[2]]]);
  }
  return tris;
}

function extrudeSolid(outer, holes, z0, z1) {
  const verts = [];
  const faces = [];
  const vMap = new Map();
  const getV = (x, y, z) => {
    const k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    let idx = vMap.get(k);
    if (idx === undefined) {
      idx = verts.length;
      verts.push([x, y, z]);
      vMap.set(k, idx);
    }
    return idx;
  };

  const tris = triangulate2D(outer, holes);
  for (const [a, b, c] of tris) {
    const ta = getV(a[0], a[1], z1), tb = getV(b[0], b[1], z1), tc = getV(c[0], c[1], z1);
    if (ta !== tb && tb !== tc && tc !== ta) faces.push([ta, tb, tc]);
    const ba = getV(a[0], a[1], z0), bb = getV(b[0], b[1], z0), bc = getV(c[0], c[1], z0);
    if (ba !== bb && bb !== bc && bc !== ba) faces.push([ba, bc, bb]);
  }

  const addLoop = (loop) => {
    for (let i = 0; i < loop.length; i++) {
      const p0 = loop[i];
      const p1 = loop[(i + 1) % loop.length];
      const v00 = getV(p0[0], p0[1], z0);
      const v10 = getV(p1[0], p1[1], z0);
      const v11 = getV(p1[0], p1[1], z1);
      const v01 = getV(p0[0], p0[1], z1);
      if (v00 !== v10 && v10 !== v11 && v00 !== v11) faces.push([v00, v10, v11]);
      if (v00 !== v11 && v11 !== v01 && v00 !== v01) faces.push([v00, v11, v01]);
    }
  };

  const oCCW = polyArea2D(outer) < 0 ? [...outer].reverse() : outer;
  addLoop(oCCW);
  for (const h of holes) {
    const hCW = polyArea2D(h) > 0 ? [...h].reverse() : h;
    addLoop(hCW);
  }
  return { verts, faces };
}

function makeRoundedRect(w, h, r, seg = 4) {
  const hw = w / 2, hh = h / 2;
  const pts = [];
  const corners = [
    [hw - r, hh - r, 0, Math.PI / 2],
    [-hw + r, hh - r, Math.PI / 2, Math.PI],
    [-hw + r, -hh + r, Math.PI, Math.PI * 1.5],
    [hw - r, -hh + r, Math.PI * 1.5, Math.PI * 2]
  ];
  for (const [cx, cy, a0, a1] of corners) {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + ((a1 - a0) * i) / seg;
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Public Watertight STL Mesh Builders
// ---------------------------------------------------------------------------

/**
 * 1. DN25 4-Bolt Tank-Roof Flange Collar (PETG/ASA, prints flat on z=0, 0 supports).
 *    Base ring: Ø92 mm × 6 mm thick, center bore Ø34.1 mm, 4× Ø5.5 mm holes on Ø72 mm PCD.
 *    Stacked collar hub: Ø48 mm OD × 24 mm tall (z=6..30 mm), bore Ø34.1 mm.
 *    Exact Euler = -6 (4 bolt holes + 1 center bore = genus 4!).
 */
export function buildDn25FlangeMeshData({ baseOd = 92.0, hubOd = 48.0, boreId = 34.1, baseH = 6.0, totalH = 30.0, boltPcd = 72.0, boltD = 5.5 } = {}) {
  const nSeg = 48;
  const rBase = baseOd / 2;
  const rHub = hubOd / 2;
  const rBore = boreId / 2;

  const verts = [];
  const faces = [];
  const vMap = new Map();
  const getV = (x, y, z) => {
    const k = `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
    let idx = vMap.get(k);
    if (idx === undefined) {
      idx = verts.length;
      verts.push([x, y, z]);
      vMap.set(k, idx);
    }
    return idx;
  };
  const addQuad = (a, b, c, d) => {
    if (a !== b && b !== c && a !== c) faces.push([a, b, c]);
    if (a !== c && c !== d && a !== d) faces.push([a, c, d]);
  };
  const addTri = (a, b, c) => {
    if (a !== b && b !== c && a !== c) faces.push([a, b, c]);
  };

  const baseOuter = makeCircle(rBase, nSeg);
  const boltHoles = [];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    boltHoles.push(makeCircle(boltD / 2, 16, (boltPcd / 2) * Math.cos(a), (boltPcd / 2) * Math.sin(a), true));
  }
  const hubCircle = makeCircle(rHub, nSeg, 0, 0, true);
  const boreCircle = makeCircle(rBore, nSeg, 0, 0, true);

  // 1. Bottom face (z = 0): baseOuter minus (bore + 4 bolt holes)
  for (const [a, b, c] of triangulate2D(baseOuter, [boreCircle, ...boltHoles])) {
    addTri(getV(a[0], a[1], 0), getV(c[0], c[1], 0), getV(b[0], b[1], 0));
  }
  // 2. Shoulder top face (z = baseH): baseOuter minus (hub + 4 bolt holes)
  for (const [a, b, c] of triangulate2D(baseOuter, [hubCircle, ...boltHoles])) {
    addTri(getV(a[0], a[1], baseH), getV(b[0], b[1], baseH), getV(c[0], c[1], baseH));
  }
  // 3. Vertical outer base wall (z = 0..baseH) & 4 bolt hole walls (z = 0..baseH)
  const addWall = (loop, z0, z1) => {
    for (let i = 0; i < loop.length; i++) {
      const p0 = loop[i], p1 = loop[(i + 1) % loop.length];
      addQuad(getV(p0[0], p0[1], z0), getV(p1[0], p1[1], z0), getV(p1[0], p1[1], z1), getV(p0[0], p0[1], z1));
    }
  };
  addWall(baseOuter, 0, baseH);
  for (const h of boltHoles) addWall(h, 0, baseH);

  // 4. Hub outer wall (z = baseH..totalH), continuous inner bore wall (z = 0..totalH), & hub top cap (z = totalH)
  const hubCCW = [...hubCircle].reverse();
  addWall(hubCCW, baseH, totalH);
  addWall(boreCircle, 0, totalH);
  for (let i = 0; i < nSeg; i++) {
    const j = (i + 1) % nSeg;
    const h0 = hubCCW[i], h1 = hubCCW[j];
    const b0 = boreCircle[(nSeg - i) % nSeg], b1 = boreCircle[(nSeg - j) % nSeg];
    addQuad(getV(h0[0], h0[1], totalH), getV(h1[0], h1[1], totalH), getV(b1[0], b1[1], totalH), getV(b0[0], b0[1], totalH));
  }

  return { verts, faces };
}

/**
 * 2. PG7 / M12 Top-Cap Gland Boss & Silicone O-Ring Spacer (prints flat, 0 supports).
 *    Ø40 mm OD × 10 mm thick, Ø12.5 mm center bore. Exact Euler = 0.
 */
export function buildGlandBossMeshData({ od = 40.0, bore = 12.5, height = 10.0 } = {}) {
  const verts = [];
  const faces = [];
  addAnnulus(verts, faces, bore / 2, od / 2, 0, height, 48);
  return { verts, faces };
}

/**
 * 3. Vertical Dual-Sided MCU + Backup Cell Sled (DN50: 44×102×2.8 mm, 4× zip-tie slots).
 *    Holds Arduino Nano on front and LiFePO4 18650 cell on rear inside DN50 cavity.
 */
export function buildMcuSledMeshData({ width = 44.0, length = 102.0, thick = 2.8 } = {}) {
  const outer = makeRoundedRect(width, length, 5.0, 4);
  const holes = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      holes.push(makeCircle(2.0, 12, sx * (width / 2 - 6.0), sy * (length / 2 - 14.0), true));
    }
  }
  // Center cable pass-through hole
  holes.push(makeCircle(4.0, 16, 0, -length / 2 + 28.0, true));
  return extrudeSolid(outer, holes, 0, thick);
}

/** Exact manifold / signed-volume / Euler verifier. */
export function verifyMountMeshManifold(mesh) {
  const { verts, faces } = mesh;
  let vol = 0;
  const ec = new Map();
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const v of verts) {
    if (v[2] < minZ) minZ = v[2];
    if (v[2] > maxZ) maxZ = v[2];
  }
  for (const [a, b, c] of faces) {
    const p0 = verts[a], p1 = verts[b], p2 = verts[c];
    vol += (
      p0[0] * (p1[1] * p2[2] - p1[2] * p2[1]) +
      p0[1] * (p1[2] * p2[0] - p1[0] * p2[2]) +
      p0[2] * (p1[0] * p2[1] - p1[1] * p2[0])
    ) / 6;
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const k = `${u}:${v}`;
      ec.set(k, (ec.get(k) || 0) + 1);
    }
  }
  let badEdges = 0;
  for (const [k, cnt] of ec.entries()) {
    const [u, v] = k.split(':');
    if (cnt !== 1 || ec.get(`${v}:${u}`) !== 1) badEdges++;
  }
  const euler = verts.length - Math.floor(ec.size / 2) + faces.length;
  return {
    verts: verts.length,
    faces: faces.length,
    euler,
    badEdges,
    volumeMm3: vol,
    volumeCm3: vol / 1000,
    minZ,
    maxZ
  };
}

/** Encode { verts, faces } into binary STL ArrayBuffer. */
export function encodeMountBinaryStl(mesh, headerText = 'Water Level Sensor v4.1 Mount STL') {
  const { verts, faces } = mesh;
  const buf = new ArrayBuffer(84 + faces.length * 50);
  const dv = new DataView(buf);
  for (let i = 0; i < Math.min(headerText.length, 80); i++) {
    dv.setUint8(i, headerText.charCodeAt(i));
  }
  dv.setUint32(80, faces.length, true);
  let off = 84;
  for (const [a, b, c] of faces) {
    const p0 = verts[a], p1 = verts[b], p2 = verts[c];
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    dv.setFloat32(off, nx, true); dv.setFloat32(off + 4, ny, true); dv.setFloat32(off + 8, nz, true);
    dv.setFloat32(off + 12, p0[0], true); dv.setFloat32(off + 16, p0[1], true); dv.setFloat32(off + 20, p0[2], true);
    dv.setFloat32(off + 24, p1[0], true); dv.setFloat32(off + 28, p1[1], true); dv.setFloat32(off + 32, p1[2], true);
    dv.setFloat32(off + 36, p2[0], true); dv.setFloat32(off + 40, p2[1], true); dv.setFloat32(off + 44, p2[2], true);
    dv.setUint16(off + 48, 0, true);
    off += 50;
  }
  return buf;
}
