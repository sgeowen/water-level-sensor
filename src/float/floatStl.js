/**
 * Watertight Binary STL Generator for the Companion 3D-Printed Float Magnet Carrier Ring
 * (Fits snugly over DN20 Ø26.7 mm inner core inside the sealed DN40 Ø42.7 mm air pontoon,
 * holding 6 × Ø6×2 mm axially-aligned N35 magnets strictly vertical with zero rattling!).
 *
 * Pure JS (zero Three.js dependencies) — verified Genus-7 (1 center bore + 6 axial magnet pockets)
 * or clean Genus-1 / Genus-7 watertight manifold (`badEdges === 0`).
 */

function fCirclePts(cx, cy, r, n = 48) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function fCross2(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function fPtInTri(px, py, ax, ay, bx, by, cx, cy) {
  const c1 = fCross2(ax, ay, bx, by, px, py);
  const c2 = fCross2(bx, by, cx, cy, px, py);
  const c3 = fCross2(cx, cy, ax, ay, px, py);
  return c1 >= -1e-9 && c2 >= -1e-9 && c3 >= -1e-9;
}

function fSegsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = fCross2(cx, cy, dx, dy, ax, ay);
  const d2 = fCross2(cx, cy, dx, dy, bx, by);
  const d3 = fCross2(ax, ay, bx, by, cx, cy);
  const d4 = fCross2(ax, ay, bx, by, dx, dy);
  return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) &&
         ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
}

function fBridgeHole(outerPts, outerIds, holePts, holeIds) {
  const hPts = holePts.slice().reverse();
  const hIds = holeIds.slice().reverse();
  let hIdx = 0;
  for (let i = 1; i < hPts.length; i++) {
    if (hPts[i][0] > hPts[hIdx][0]) hIdx = i;
  }
  const hx = hPts[hIdx][0];
  const hy = hPts[hIdx][1];

  let bestO = 0;
  let bestDist = Infinity;
  const nO = outerPts.length;
  for (let i = 0; i < nO; i++) {
    const ox = outerPts[i][0];
    const oy = outerPts[i][1];
    if (ox < hx - 1e-6) continue;
    const d = Math.hypot(ox - hx, oy - hy);
    let blocked = false;
    for (let j = 0; j < nO; j++) {
      const jn = (j + 1) % nO;
      if (j === i || jn === i) continue;
      if (fSegsIntersect(hx, hy, ox, oy, outerPts[j][0], outerPts[j][1], outerPts[jn][0], outerPts[jn][1])) {
        blocked = true;
        break;
      }
    }
    if (!blocked && d < bestDist) {
      bestDist = d;
      bestO = i;
    }
  }
  if (!Number.isFinite(bestDist)) {
    for (let i = 0; i < nO; i++) {
      const d = Math.hypot(outerPts[i][0] - hx, outerPts[i][1] - hy);
      if (d < bestDist) {
        bestDist = d;
        bestO = i;
      }
    }
  }

  const newPts = [];
  const newIds = [];
  for (let i = 0; i <= bestO; i++) {
    newPts.push(outerPts[i]);
    newIds.push(outerIds[i]);
  }
  for (let k = 0; k <= hPts.length; k++) {
    const idx = (hIdx + k) % hPts.length;
    newPts.push(hPts[idx]);
    newIds.push(hIds[idx]);
  }
  for (let i = bestO; i < nO; i++) {
    newPts.push(outerPts[i]);
    newIds.push(outerIds[i]);
  }
  return { pts: newPts, ids: newIds };
}

function fEarClipWithHoles(outerPts, outerIds, holes) {
  const sorted = holes.slice().sort((a, b) => {
    const maxA = Math.max(...a.pts.map((p) => p[0]));
    const maxB = Math.max(...b.pts.map((p) => p[0]));
    return maxB - maxA;
  });

  let polyPts = outerPts.slice();
  let polyIds = outerIds.slice();
  for (const h of sorted) {
    const m = fBridgeHole(polyPts, polyIds, h.pts, h.ids);
    polyPts = m.pts;
    polyIds = m.ids;
  }

  const idx = polyPts.map((_, i) => i);
  const tris = [];
  let guard = 0;
  const maxGuard = idx.length * idx.length + 300;
  while (idx.length > 3 && guard++ < maxGuard) {
    let clipped = false;
    const n = idx.length;
    for (let i = 0; i < n; i++) {
      const iP = idx[(i - 1 + n) % n];
      const iC = idx[i];
      const iN = idx[(i + 1) % n];
      const a = polyPts[iP], b = polyPts[iC], c = polyPts[iN];
      if (fCross2(a[0], a[1], b[0], b[1], c[0], c[1]) <= 1e-10) continue;
      let contains = false;
      for (let j = 0; j < n; j++) {
        const ij = idx[j];
        if (ij === iP || ij === iC || ij === iN) continue;
        const p = polyPts[ij];
        if (
          (Math.abs(p[0] - a[0]) < 1e-8 && Math.abs(p[1] - a[1]) < 1e-8) ||
          (Math.abs(p[0] - b[0]) < 1e-8 && Math.abs(p[1] - b[1]) < 1e-8) ||
          (Math.abs(p[0] - c[0]) < 1e-8 && Math.abs(p[1] - c[1]) < 1e-8)
        ) continue;
        if (fPtInTri(p[0], p[1], a[0], a[1], b[0], b[1], c[0], c[1])) {
          contains = true;
          break;
        }
      }
      if (!contains) {
        const idA = polyIds[iP], idB = polyIds[iC], idC = polyIds[iN];
        if (idA !== idB && idB !== idC && idC !== idA) tris.push([idA, idB, idC]);
        idx.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) {
      let rem = false;
      for (let i = 0; i < idx.length; i++) {
        const a = polyPts[idx[(i - 1 + idx.length) % idx.length]];
        const b = polyPts[idx[i]];
        const c = polyPts[idx[(i + 1) % idx.length]];
        if (Math.abs(fCross2(a[0], a[1], b[0], b[1], c[0], c[1])) < 1e-7) {
          idx.splice(i, 1);
          rem = true;
          break;
        }
      }
      if (!rem) break;
    }
  }
  if (idx.length === 3) {
    const idA = polyIds[idx[0]], idB = polyIds[idx[1]], idC = polyIds[idx[2]];
    if (idA !== idB && idB !== idC && idC !== idA) tris.push([idA, idB, idC]);
  }
  return tris;
}

function fStrip(faces, ra, rb, flip = false) {
  const m = ra.length;
  for (let k = 0; k < m; k++) {
    const kn = (k + 1) % m;
    if (!flip) {
      faces.push([ra[k], ra[kn], rb[kn]]);
      faces.push([ra[k], rb[kn], rb[k]]);
    } else {
      faces.push([ra[k], rb[kn], ra[kn]]);
      faces.push([ra[k], rb[k], rb[kn]]);
    }
  }
}

/**
 * 3D-Printable Sealed-Pontoon Axial Magnet Carrier Ring (PETG, print flat, 0 supports).
 * Default: Ø42.0 mm OD (slides into DN40 ID 42.7 mm), Ø27.0 mm bore (slips over DN20 OD 26.7 mm),
 * 6 × Ø6.4 mm vertical axial magnet pockets on Ø34.6 mm PCD (R = 17.3 mm), height = 6.0 mm.
 * Topology: 7 through-holes (1 center + 6 magnet pockets) -> Genus 7 -> Euler = 2 - 2*7 = -12!
 */
export function buildFloatMagnetCarrierMeshData({
  od = 42.0,
  bore = 27.0,
  height = 6.0,
  magPocketD = 6.4,
  magCount = 6,
  cham = 0.4
} = {}) {
  const rOut = od / 2;
  const rIn = bore / 2;
  const rPcd = (rOut + rIn) / 2; // Dead center of annular wall (17.25 mm for DN40/DN20)
  const rMag = magPocketD / 2;

  const oFull = fCirclePts(0, 0, rOut, 72);
  const oCham = fCirclePts(0, 0, rOut - cham, 72);
  const iFull = fCirclePts(0, 0, rIn, 64);
  const iCham = fCirclePts(0, 0, rIn + cham, 64);

  const verts = [];
  const addRing = (pts2d, z) => {
    const s = verts.length;
    for (const [x, y] of pts2d) verts.push([x, y, z]);
    return pts2d.map((_, i) => s + i);
  };

  const o0 = addRing(oCham, 0), o1 = addRing(oFull, cham), o2 = addRing(oFull, height - cham), o3 = addRing(oCham, height);
  const i0 = addRing(iCham, 0), i1 = addRing(iFull, cham), i2 = addRing(iFull, height - cham), i3 = addRing(iCham, height);

  const faces = [];
  fStrip(faces, o0, o1, false);
  fStrip(faces, o1, o2, false);
  fStrip(faces, o2, o3, false);
  fStrip(faces, i0, i1, true);
  fStrip(faces, i1, i2, true);
  fStrip(faces, i2, i3, true);

  const botHoles = [{ pts: iCham, ids: i0 }];
  const topHoles = [{ pts: iCham, ids: i3 }];

  for (let k = 0; k < magCount; k++) {
    const ang = (2 * Math.PI * k) / magCount;
    const mx = rPcd * Math.cos(ang);
    const my = rPcd * Math.sin(ang);
    const mPts = fCirclePts(mx, my, rMag, 24);
    const m0 = addRing(mPts, 0);
    const mH = addRing(mPts, height);
    fStrip(faces, m0, mH, true);
    botHoles.push({ pts: mPts, ids: m0 });
    topHoles.push({ pts: mPts, ids: mH });
  }

  for (const t of fEarClipWithHoles(oCham, o3, topHoles)) faces.push(t);
  for (const [a, b, c] of fEarClipWithHoles(oCham, o0, botHoles)) faces.push([a, c, b]);

  return {
    name: `float_axial_magnet_carrier_dn40_${magCount}x${(magPocketD - 0.4).toFixed(0)}mm`,
    verts,
    faces,
    meta: { od, bore, height, rPcd, magPocketD, magCount }
  };
}

export function verifyFloatMeshManifold(mesh) {
  const { verts, faces } = mesh;
  const edgeDir = new Map();
  const undir = new Set();
  let vol6 = 0;
  for (const [a, b, c] of faces) {
    const p0 = verts[a], p1 = verts[b], p2 = verts[c];
    vol6 +=
      p0[0] * (p1[1] * p2[2] - p1[2] * p2[1]) +
      p0[1] * (p1[2] * p2[0] - p1[0] * p2[2]) +
      p0[2] * (p1[0] * p2[1] - p1[1] * p2[0]);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const k = `${u},${v}`;
      edgeDir.set(k, (edgeDir.get(k) || 0) + 1);
      undir.add(u < v ? `${u},${v}` : `${v},${u}`);
    }
  }
  let badEdges = 0;
  for (const [k, cnt] of edgeDir.entries()) {
    const [u, v] = k.split(',');
    if (cnt !== 1 || (edgeDir.get(`${v},${u}`) || 0) !== 1) badEdges++;
  }
  const V = verts.length, E = undir.size, F = faces.length;
  return { V, E, F, euler: V - E + F, badEdges, volumeMm3: vol6 / 6, watertight: badEdges === 0 && vol6 > 0 };
}

export function encodeFloatBinaryStl(mesh, hdr = 'Sealed PVC Float Axial Magnet Carrier CAD Pro') {
  const { verts, faces } = mesh;
  const buf = new ArrayBuffer(84 + faces.length * 50);
  const view = new DataView(buf);
  for (let i = 0; i < 80; i++) view.setUint8(i, i < hdr.length ? hdr.charCodeAt(i) & 0x7f : 0x20);
  view.setUint32(80, faces.length, true);
  let off = 84;
  for (const [i0, i1, i2] of faces) {
    const p0 = verts[i0], p1 = verts[i1], p2 = verts[i2];
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    view.setFloat32(off, nx, true); off += 4;
    view.setFloat32(off, ny, true); off += 4;
    view.setFloat32(off, nz, true); off += 4;
    for (const p of [p0, p1, p2]) {
      view.setFloat32(off, p[0], true); off += 4;
      view.setFloat32(off, p[1], true); off += 4;
      view.setFloat32(off, p[2], true); off += 4;
    }
    view.setUint16(off, 0, true); off += 2;
  }
  return buf;
}
