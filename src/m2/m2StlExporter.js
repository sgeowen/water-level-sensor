/**
 * Watertight Genus-3 Binary STL Generator for 3 x M2 Triangular Truss.
 * Pure JS (zero Three.js dependencies) — shared by Three.js 3D viewport, browser STL download, and Node.js tests.
 *
 * Parts:
 *  1. 3 x M2 Triangular Truss Spacer Disc (default Ø15.5 x 2.0 mm, 9.5 mm PCD, 3 x Ø2.2 mm bores, Genus 3, Euler = -4)
 *  2. 3 x M2 Top-Cap Drill Guide & Marine-Epoxy Potting Collar (Ø24 x 14 mm, 9.5 mm PCD, -Y pour notch, Genus 3, Euler = -4)
 */

function m2CirclePts(cx, cy, r, n = 64) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function m2ArcPts(cx, cy, r, a0, a1, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function m2Cross2(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function m2PtInTri(px, py, ax, ay, bx, by, cx, cy) {
  const c1 = m2Cross2(ax, ay, bx, by, px, py);
  const c2 = m2Cross2(bx, by, cx, cy, px, py);
  const c3 = m2Cross2(cx, cy, ax, ay, px, py);
  return c1 >= -1e-9 && c2 >= -1e-9 && c3 >= -1e-9;
}

function m2BridgeHole(outerPts, outerIds, holePts, holeIds) {
  // Reverse hole to CW so bridge keeps interior to the left of CCW outer boundary
  const hPts = holePts.slice().reverse();
  const hIds = holeIds.slice().reverse();
  let hIdx = 0;
  for (let i = 1; i < hPts.length; i++) {
    if (hPts[i][0] > hPts[hIdx][0]) hIdx = i;
  }
  const hx = hPts[hIdx][0];
  const hy = hPts[hIdx][1];

  // Find best visible outer vertex (minimum distance to rightmost hole vertex with valid ray/visibility)
  let bestO = 0;
  let bestDist = Infinity;
  const nO = outerPts.length;
  for (let i = 0; i < nO; i++) {
    const ox = outerPts[i][0];
    const oy = outerPts[i][1];
    if (ox < hx - 1e-6) continue;
    const d = Math.hypot(ox - hx, oy - hy);
    // Ensure segment (h -> o) does not intersect any outer edge
    let blocked = false;
    for (let j = 0; j < nO; j++) {
      const jn = (j + 1) % nO;
      if (j === i || jn === i) continue;
      if (m2SegsIntersectStrict(hx, hy, ox, oy, outerPts[j][0], outerPts[j][1], outerPts[jn][0], outerPts[jn][1])) {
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
    // Fallback to nearest visible vertex across all directions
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

function m2SegsIntersectStrict(ax, ay, bx, by, cx, cy, dx, dy) {
  const d1 = m2Cross2(cx, cy, dx, dy, ax, ay);
  const d2 = m2Cross2(cx, cy, dx, dy, bx, by);
  const d3 = m2Cross2(ax, ay, bx, by, cx, cy);
  const d4 = m2Cross2(ax, ay, bx, by, dx, dy);
  return ((d1 > 1e-9 && d2 < -1e-9) || (d1 < -1e-9 && d2 > 1e-9)) &&
         ((d3 > 1e-9 && d4 < -1e-9) || (d3 < -1e-9 && d4 > 1e-9));
}

function m2EarClipWithHoles(outerPts, outerIds, holes) {
  // Sort holes by rightmost X descending so each bridge only sees outer ring + already-merged right holes
  const sorted = holes.slice().sort((a, b) => {
    const maxA = Math.max(...a.pts.map((p) => p[0]));
    const maxB = Math.max(...b.pts.map((p) => p[0]));
    return maxB - maxA;
  });

  let polyPts = outerPts.slice();
  let polyIds = outerIds.slice();
  for (const h of sorted) {
    const merged = m2BridgeHole(polyPts, polyIds, h.pts, h.ids);
    polyPts = merged.pts;
    polyIds = merged.ids;
  }

  const idx = polyPts.map((_, i) => i);
  const tris = [];
  let guard = 0;
  const maxGuard = idx.length * idx.length + 200;

  while (idx.length > 3 && guard++ < maxGuard) {
    let clipped = false;
    const n = idx.length;
    for (let i = 0; i < n; i++) {
      const iPrev = idx[(i - 1 + n) % n];
      const iCurr = idx[i];
      const iNext = idx[(i + 1) % n];
      const a = polyPts[iPrev];
      const b = polyPts[iCurr];
      const c = polyPts[iNext];
      const area2 = m2Cross2(a[0], a[1], b[0], b[1], c[0], c[1]);
      if (area2 <= 1e-10) continue;

      let contains = false;
      for (let j = 0; j < n; j++) {
        const ij = idx[j];
        if (ij === iPrev || ij === iCurr || ij === iNext) continue;
        const p = polyPts[ij];
        // Ignore bridge duplicate vertices identical to a, b, or c
        if (
          (Math.abs(p[0] - a[0]) < 1e-8 && Math.abs(p[1] - a[1]) < 1e-8) ||
          (Math.abs(p[0] - b[0]) < 1e-8 && Math.abs(p[1] - b[1]) < 1e-8) ||
          (Math.abs(p[0] - c[0]) < 1e-8 && Math.abs(p[1] - c[1]) < 1e-8)
        ) {
          continue;
        }
        if (m2PtInTri(p[0], p[1], a[0], a[1], b[0], b[1], c[0], c[1])) {
          contains = true;
          break;
        }
      }
      if (!contains) {
        const idA = polyIds[iPrev];
        const idB = polyIds[iCurr];
        const idC = polyIds[iNext];
        if (idA !== idB && idB !== idC && idC !== idA) {
          tris.push([idA, idB, idC]);
        }
        idx.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) {
      // Relax degeneracy check if a zero-area bridge spike remains
      let removed = false;
      for (let i = 0; i < idx.length; i++) {
        const a = polyPts[idx[(i - 1 + idx.length) % idx.length]];
        const b = polyPts[idx[i]];
        const c = polyPts[idx[(i + 1) % idx.length]];
        if (Math.abs(m2Cross2(a[0], a[1], b[0], b[1], c[0], c[1])) < 1e-7) {
          idx.splice(i, 1);
          removed = true;
          break;
        }
      }
      if (!removed) break;
    }
  }
  if (idx.length === 3) {
    const idA = polyIds[idx[0]];
    const idB = polyIds[idx[1]];
    const idC = polyIds[idx[2]];
    if (idA !== idB && idB !== idC && idC !== idA) {
      tris.push([idA, idB, idC]);
    }
  }
  return tris;
}

function m2BuildStrip(faces, ra, rb, flip = false) {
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
 * Part 1: 3 x M2 Triangular Truss Spacer Disc (default Ø15.5 x 2.0 mm, 9.5 mm PCD, 3 x Ø2.2 bores).
 * Returns { verts, faces, name, meta } in standard Z-up millimeter slicer coordinates.
 */
export function buildM2SpacerDiscMeshData({
  od = 15.5,
  thick = 2.0,
  pcd = 9.5,
  bore = 2.2,
  rimCham = 0.30,
  boreCham = 0.20,
  outerSegs = 72,
  boreSegs = 32
} = {}) {
  const rOut = od / 2;
  const rPcd = pcd / 2;
  const rHole = bore / 2;
  const rodAngles = [90.0, 210.0, 330.0];

  const outerFull = m2CirclePts(0, 0, rOut, outerSegs);
  const outerCham = m2CirclePts(0, 0, rOut - rimCham, outerSegs);

  const verts = [];
  const addRing = (pts2d, z) => {
    const s = verts.length;
    for (const [x, y] of pts2d) verts.push([x, y, z]);
    return pts2d.map((_, i) => s + i);
  };

  const o0 = addRing(outerCham, 0);
  const o1 = addRing(outerFull, rimCham);
  const o2 = addRing(outerFull, thick - rimCham);
  const o3 = addRing(outerCham, thick);

  const faces = [];
  m2BuildStrip(faces, o0, o1, false);
  m2BuildStrip(faces, o1, o2, false);
  m2BuildStrip(faces, o2, o3, false);

  const topHoles = [];
  const botHoles = [];
  for (const deg of rodAngles) {
    const rad = (deg * Math.PI) / 180;
    const hx = rPcd * Math.cos(rad);
    const hy = rPcd * Math.sin(rad);
    const hFull = m2CirclePts(hx, hy, rHole, boreSegs);
    const hCham = m2CirclePts(hx, hy, rHole + boreCham, boreSegs);
    const i0 = addRing(hCham, 0);
    const i1 = addRing(hFull, boreCham);
    const i2 = addRing(hFull, thick - boreCham);
    const i3 = addRing(hCham, thick);
    m2BuildStrip(faces, i0, i1, true);
    m2BuildStrip(faces, i1, i2, true);
    m2BuildStrip(faces, i2, i3, true);
    botHoles.push({ pts: hCham, ids: i0 });
    topHoles.push({ pts: hCham, ids: i3 });
  }

  const topTris = m2EarClipWithHoles(outerCham, o3, topHoles);
  const botTris = m2EarClipWithHoles(outerCham, o0, botHoles);
  for (const t of topTris) faces.push(t);
  for (const [a, b, c] of botTris) faces.push([a, c, b]);

  return {
    name: `m2_truss_spacer_disc_${od.toFixed(1)}mm`,
    verts,
    faces,
    meta: { od, thick, pcd, bore, rimCham, boreCham }
  };
}

/**
 * Part 2: 3 x M2 Top-Cap Drill Guide & Marine-Epoxy Potting Collar (Ø24 x 14 mm, -Y pour notch).
 */
export function buildM2TopEpoxyCollarMeshData({
  pcd = 9.5,
  bore = 2.2,
  flangeOd = 24.0,
  spigotOd = 16.3,
  flangeH = 4.0,
  totalH = 14.0,
  cham = 0.35
} = {}) {
  const rPcd = pcd / 2;
  const rHole = bore / 2;
  const flangeR = flangeOd / 2;
  const spigotR = spigotOd / 2;

  function notchedBottom(r, notchY, halfX, nArc = 48) {
    const yRim = -Math.sqrt(r * r - halfX * halfX);
    let tLeft = Math.atan2(yRim, -halfX);
    if (tLeft < 0) tLeft += 2 * Math.PI;
    const tRight = Math.atan2(yRim, halfX);
    const pts = m2ArcPts(0, 0, r, tRight, tLeft, nArc);
    pts.push([-halfX, notchY]);
    pts.push([halfX, notchY]);
    return pts;
  }

  const flangePts = notchedBottom(flangeR, -5.4, 2.2, 48);
  const spigotPts = notchedBottom(spigotR, -4.4, 2.5, 48);
  const spigotTop = notchedBottom(spigotR - cham, -4.4, 2.5, 48);

  const verts = [];
  const addRing = (pts2d, z) => {
    const s = verts.length;
    for (const [x, y] of pts2d) verts.push([x, y, z]);
    return pts2d.map((_, i) => s + i);
  };

  const fl0 = addRing(flangePts, 0);
  const fl4 = addRing(flangePts, flangeH);
  const s4 = addRing(spigotPts, flangeH);
  const s13 = addRing(spigotPts, totalH - cham);
  const s14 = addRing(spigotTop, totalH);

  const faces = [];
  m2BuildStrip(faces, fl0, fl4, false);
  m2BuildStrip(faces, s4, s13, false);
  m2BuildStrip(faces, s13, s14, false);

  const botHoles = [];
  const topHoles = [];
  for (const deg of [90.0, 210.0, 330.0]) {
    const rad = (deg * Math.PI) / 180;
    const hPts = m2CirclePts(rPcd * Math.cos(rad), rPcd * Math.sin(rad), rHole, 32);
    const h0 = addRing(hPts, 0);
    const h14 = addRing(hPts, totalH);
    m2BuildStrip(faces, h0, h14, true);
    botHoles.push({ pts: hPts, ids: h0 });
    topHoles.push({ pts: hPts, ids: h14 });
  }

  const botTris = m2EarClipWithHoles(flangePts, fl0, botHoles);
  for (const [a, b, c] of botTris) faces.push([a, c, b]);
  for (const t of m2EarClipWithHoles(flangePts, fl4, [{ pts: spigotPts, ids: s4 }])) faces.push(t);
  for (const t of m2EarClipWithHoles(spigotTop, s14, topHoles)) faces.push(t);

  return {
    name: 'm2_truss_top_epoxy_collar',
    verts,
    faces,
    meta: { pcd, bore, flangeOd, spigotOd, flangeH, totalH }
  };
}

/** Topological & volume verification (manifold closedness, Euler characteristic, signed volume). */
export function verifyM2MeshManifold(mesh) {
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
      const lo = u < v ? u : v;
      const hi = u < v ? v : u;
      undir.add(`${lo},${hi}`);
    }
  }

  let badEdges = 0;
  for (const [k, cnt] of edgeDir.entries()) {
    const [u, v] = k.split(',');
    const rev = edgeDir.get(`${v},${u}`) || 0;
    if (cnt !== 1 || rev !== 1) badEdges++;
  }

  const V = verts.length;
  const E = undir.size;
  const F = faces.length;
  const euler = V - E + F;
  const volumeMm3 = vol6 / 6;

  return { V, E, F, euler, badEdges, volumeMm3, watertight: badEdges === 0 && volumeMm3 > 0 };
}

/** Encodes { verts, faces } to a standard binary STL ArrayBuffer. */
export function encodeM2BinaryStl(mesh, headerText = '3xM2 Interlaced Truss Water Level Sensor CAD Pro') {
  const { verts, faces } = mesh;
  const buf = new ArrayBuffer(84 + faces.length * 50);
  const view = new DataView(buf);
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < headerText.length ? headerText.charCodeAt(i) & 0x7f : 0x20);
  }
  view.setUint32(80, faces.length, true);
  let off = 84;
  for (const [i0, i1, i2] of faces) {
    const p0 = verts[i0], p1 = verts[i1], p2 = verts[i2];
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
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
