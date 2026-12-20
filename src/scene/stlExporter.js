/**
 * Pure ES Module Watertight Binary STL Mesh Builders (Zero Three.js dependency).
 * Generates identical geometry to generate_cad_assets.py for all 5 printable parts,
 * used both for live in-browser STL downloads and exact Three.js BufferGeometry meshes.
 */

function arcPts(cx, cy, r, a0, a1, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function circlePts(cx, cy, r, n = 64) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

function polyAreaSigned(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return 0.5 * s;
}

function cross2(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function ptInTri(p, a, b, c) {
  return cross2(a, b, p) >= -1e-9 && cross2(b, c, p) >= -1e-9 && cross2(c, a, p) >= -1e-9;
}

function findBridgeVertex(outerPts, holePt) {
  const [mx, my] = holePt;
  const n = outerPts.length;
  let bestX = Infinity;
  let bestEdge = null;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = outerPts[i];
    const [bx, by] = outerPts[(i + 1) % n];
    if ((ay > my) === (by > my)) continue;
    const t = (my - ay) / (by - ay);
    const ix = ax + t * (bx - ax);
    if (ix >= mx - 1e-9 && ix < bestX) {
      bestX = ix;
      bestEdge = [i, (i + 1) % n];
    }
  }
  if (!bestEdge) {
    let bestIdx = 0, bestScore = -Infinity;
    for (let i = 0; i < n; i++) {
      const sc = outerPts[i][0] - Math.abs(outerPts[i][1] - my) * 0.01;
      if (sc > bestScore) { bestScore = sc; bestIdx = i; }
    }
    return bestIdx;
  }
  const [i0, i1] = bestEdge;
  const pIdx = outerPts[i0][0] >= outerPts[i1][0] ? i0 : i1;
  const p = outerPts[pIdx];
  let triA = holePt, triB = [bestX, my], triC = p;
  if (cross2(triA, triB, triC) < 0) [triB, triC] = [triC, triB];
  let bestCand = pIdx, bestAng = Infinity, bestDist = Math.hypot(p[0] - mx, p[1] - my);
  for (let k = 0; k < n; k++) {
    if (k === i0 || k === i1) continue;
    const q = outerPts[k];
    if (q[0] < mx - 1e-9) continue;
    if (ptInTri(q, triA, triB, triC)) {
      const ang = Math.abs(Math.atan2(q[1] - my, q[0] - mx));
      const dist = Math.hypot(q[0] - mx, q[1] - my);
      if (ang < bestAng - 1e-9 || (Math.abs(ang - bestAng) < 1e-9 && dist < bestDist)) {
        bestAng = ang; bestDist = dist; bestCand = k;
      }
    }
  }
  return bestCand;
}

function earClipWithHoles(outerPts, outerIds, holes) {
  let oPts = [...outerPts], oIds = [...outerIds];
  if (polyAreaSigned(oPts) < 0) { oPts.reverse(); oIds.reverse(); }

  const normHoles = holes.map(([hp, hi]) => {
    const p = [...hp], id = [...hi];
    if (polyAreaSigned(p) > 0) { p.reverse(); id.reverse(); }
    let rm = 0;
    for (let k = 1; k < p.length; k++) if (p[k][0] > p[rm][0]) rm = k;
    return { maxX: p[rm][0], rm, p, id };
  }).sort((a, b) => b.maxX - a.maxX);

  let ringPts = [...oPts], ringIds = [...oIds];
  for (const h of normHoles) {
    const hp = h.p.slice(h.rm).concat(h.p.slice(0, h.rm));
    const hi = h.id.slice(h.rm).concat(h.id.slice(0, h.rm));
    const vIdx = findBridgeVertex(ringPts, hp[0]);
    ringPts = ringPts.slice(0, vIdx + 1).concat(hp, [hp[0], ringPts[vIdx]], ringPts.slice(vIdx + 1));
    ringIds = ringIds.slice(0, vIdx + 1).concat(hi, [hi[0], ringIds[vIdx]], ringIds.slice(vIdx + 1));
  }

  const idxs = ringPts.map((_, k) => k);
  const tris = [];
  let guard = 0;
  const maxGuard = idxs.length * idxs.length + 800;
  while (idxs.length > 3 && guard++ < maxGuard) {
    let clipped = false;
    const m = idxs.length;
    for (let k = 0; k < m; k++) {
      const iP = idxs[(k + m - 1) % m], iC = idxs[k], iN = idxs[(k + 1) % m];
      const a = ringPts[iP], b = ringPts[iC], c = ringPts[iN];
      const ia = ringIds[iP], ib = ringIds[iC], ic = ringIds[iN];
      if (ia === ib || ib === ic || ia === ic) {
        if (Math.abs(cross2(a, b, c)) < 1e-8) { idxs.splice(k, 1); clipped = true; break; }
        continue;
      }
      if (cross2(a, b, c) <= 1e-9) continue;
      let inside = false;
      for (const j of idxs) {
        if (j === iP || j === iC || j === iN) continue;
        if (ringIds[j] === ia || ringIds[j] === ib || ringIds[j] === ic) continue;
        if (ptInTri(ringPts[j], a, b, c)) { inside = true; break; }
      }
      if (!inside) { tris.push([ia, ib, ic]); idxs.splice(k, 1); clipped = true; break; }
    }
    if (!clipped) break;
  }
  if (idxs.length === 3) {
    const ia = ringIds[idxs[0]], ib = ringIds[idxs[1]], ic = ringIds[idxs[2]];
    if (ia !== ib && ib !== ic && ia !== ic && cross2(ringPts[idxs[0]], ringPts[idxs[1]], ringPts[idxs[2]]) > 1e-9) {
      tris.push([ia, ib, ic]);
    }
  }
  return tris;
}

function buildRectilinearSolid(xs, ys, zs, occFn) {
  const nx = xs.length - 1, ny = ys.length - 1, nz = zs.length - 1;
  const occ = Array.from({ length: nx }, (_, i) =>
    Array.from({ length: ny }, (_, j) =>
      Array.from({ length: nz }, (_, k) =>
        Boolean(occFn(0.5 * (xs[i] + xs[i + 1]), 0.5 * (ys[j] + ys[j + 1]), 0.5 * (zs[k] + zs[k + 1])))
      )
    )
  );
  const vMap = new Map();
  const verts = [];
  const vid = (ix, iy, iz) => {
    const key = `${ix},${iy},${iz}`;
    let idx = vMap.get(key);
    if (idx === undefined) {
      idx = verts.length;
      vMap.set(key, idx);
      verts.push([xs[ix], ys[iy], zs[iz]]);
    }
    return idx;
  };
  const isOcc = (i, j, k) => i >= 0 && i < nx && j >= 0 && j < ny && k >= 0 && k < nz && occ[i][j][k];
  const faces = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      for (let k = 0; k < nz; k++) {
        if (!occ[i][j][k]) continue;
        if (!isOcc(i, j, k + 1)) { const a = vid(i, j, k + 1), b = vid(i + 1, j, k + 1), c = vid(i + 1, j + 1, k + 1), d = vid(i, j + 1, k + 1); faces.push([a, b, c], [a, c, d]); }
        if (!isOcc(i, j, k - 1)) { const a = vid(i, j, k), b = vid(i, j + 1, k), c = vid(i + 1, j + 1, k), d = vid(i + 1, j, k); faces.push([a, b, c], [a, c, d]); }
        if (!isOcc(i + 1, j, k)) { const a = vid(i + 1, j, k), b = vid(i + 1, j + 1, k), c = vid(i + 1, j + 1, k + 1), d = vid(i + 1, j, k + 1); faces.push([a, b, c], [a, c, d]); }
        if (!isOcc(i - 1, j, k)) { const a = vid(i, j + 1, k), b = vid(i, j, k), c = vid(i, j, k + 1), d = vid(i, j + 1, k + 1); faces.push([a, b, c], [a, c, d]); }
        if (!isOcc(i, j + 1, k)) { const a = vid(i + 1, j + 1, k), b = vid(i, j + 1, k), c = vid(i, j + 1, k + 1), d = vid(i + 1, j + 1, k + 1); faces.push([a, b, c], [a, c, d]); }
        if (!isOcc(i, j - 1, k)) { const a = vid(i, j, k), b = vid(i + 1, j, k), c = vid(i + 1, j, k + 1), d = vid(i, j, k + 1); faces.push([a, b, c], [a, c, d]); }
      }
    }
  }
  return { verts, faces };
}

function addStrip(faces, ra, rb, flip = false) {
  const m = ra.length;
  for (let k = 0; k < m; k++) {
    const kn = (k + 1) % m;
    if (!flip) faces.push([ra[k], ra[kn], rb[kn]], [ra[k], rb[kn], rb[k]]);
    else faces.push([ra[k], rb[kn], ra[kn]], [ra[k], rb[k], rb[kn]]);
  }
}

export function buildWasherMeshData({ od = 15.8, t = 2.0, bore = 4.2, fw = 5.4, rw = 2.2 } = {}) {
  const fY = 3.4, rY = 4.0, fcr = 0.4, rcr = 0.35, cham = 0.3, bC = 0.25;
  const contour = (R) => {
    const fhw = fw / 2, rhw = rw / 2, pts = [];
    const pushU = (arr) => { for (const q of arr) if (!pts.length || Math.hypot(q[0] - pts[pts.length - 1][0], q[1] - pts[pts.length - 1][1]) > 1e-5) pts.push(q); };
    const frY = Math.sqrt(Math.max(0.1, R * R - fhw * fhw)), tFr = Math.atan2(frY, fhw), tFl = Math.PI - tFr;
    const rrY = -Math.sqrt(Math.max(0.1, R * R - rhw * rhw));
    let tRl = Math.atan2(rrY, -rhw); if (tRl < 0) tRl += Math.PI * 2;
    const tRr = Math.PI * 2 - (tRl - Math.PI);
    pushU(arcPts(0, 0, R, tRr - Math.PI * 2, tFr, 32));
    const fyC = fY + fcr;
    for (let i = 1; i <= 4; i++) pushU([[fhw, frY + (fyC - frY) * i / 4]]);
    pushU(arcPts(fhw - fcr, fyC, fcr, 0, -Math.PI / 2, 6));
    for (let i = 1; i <= 4; i++) pushU([[(fhw - fcr) + ((-fhw + fcr) - (fhw - fcr)) * i / 4, fY]]);
    pushU(arcPts(-fhw + fcr, fyC, fcr, -Math.PI / 2, -Math.PI, 6));
    for (let i = 1; i <= 4; i++) pushU([[-fhw, fyC + (frY - fyC) * i / 4]]);
    pushU(arcPts(0, 0, R, tFl, tRl, 32));
    const ryC = -rY - rcr;
    for (let i = 1; i <= 4; i++) pushU([[-rhw, rrY + (ryC - rrY) * i / 4]]);
    pushU(arcPts(-rhw + rcr, ryC, rcr, Math.PI, Math.PI / 2, 6));
    for (let i = 1; i <= 4; i++) pushU([[(-rhw + rcr) + ((rhw - rcr) - (-rhw + rcr)) * i / 4, -rY]]);
    pushU(arcPts(rhw - rcr, ryC, rcr, Math.PI / 2, 0, 6));
    for (let i = 1; i < 4; i++) pushU([[rhw, ryC + (rrY - ryC) * i / 4]]);
    if (pts.length > 1 && Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]) < 1e-5) pts.pop();
    return pts;
  };
  const oF = contour(od / 2), oC = contour(od / 2 - cham);
  const bR = bore / 2, iF = circlePts(0, 0, bR, 64), iC = circlePts(0, 0, bR + bC, 64);
  const verts = [], addR = (pts, z) => { const s = verts.length; pts.forEach(q => verts.push([q[0], q[1], z])); return pts.map((_, k) => s + k); };
  const o0 = addR(oC, 0), o1 = addR(oF, cham), o2 = addR(oF, t - cham), o3 = addR(oC, t);
  const i0 = addR(iC, 0), i1 = addR(iF, bC), i2 = addR(iF, t - bC), i3 = addR(iC, t);
  const faces = [];
  addStrip(faces, o0, o1, false); addStrip(faces, o1, o2, false); addStrip(faces, o2, o3, false);
  addStrip(faces, i0, i1, true); addStrip(faces, i1, i2, true); addStrip(faces, i2, i3, true);
  earClipWithHoles(oC, o3, [[iC, i3]]).forEach(tr => faces.push(tr));
  earClipWithHoles(oC, o0, [[iC, i0]]).forEach(tr => faces.push([tr[0], tr[2], tr[1]]));
  return { verts, faces };
}

export function buildSolderingJigMeshData() {
  const datums = [7.5, 70.0, 107.5, 132.5];
  const xSet = new Set([0.0, 140.0]);
  datums.forEach(d => { xSet.add(d - 3.3); xSet.add(d - 0.6); xSet.add(d + 0.6); xSet.add(d + 3.3); });
  const xs = [...xSet].sort((a, b) => a - b);
  const ys = [-14.0, -5.6, -4.0, -3.575, -2.2, 2.2, 3.575, 4.0, 6.4, 10.5, 14.0];
  const zs = [0.0, 2.4, 4.5, 5.4, 5.6, 10.5, 12.0];
  return buildRectilinearSolid(xs, ys, zs, (cx, cy, cz) => {
    if (Math.abs(cy) < 2.2 && cz > 4.5) return false;
    if (Math.abs(cy) < 3.575 && cz > 2.4 && datums.some(d => Math.abs(cx - d) < 3.3)) return false;
    if (cy > 4.0 && cy < 6.4 && cz > 5.4) return false;
    if (cy > -5.6 && cy < -4.0 && cz > 5.6) return false;
    if (cy > 10.5 && cz > 10.5 && datums.some(d => Math.abs(cx - d) < 0.6)) return false;
    return true;
  });
}

export function buildIp65TrayMeshData() {
  const xs = [-38.5, -36.0, -34.0, -31.5, -14.0, -11.0, 5.0, 7.0, 8.0, 9.0, 31.5, 36.5, 38.5];
  const ys = [-25.0, -22.5, -20.5, -18.0, -17.0, -14.5, -9.0, -4.5, -2.5, 2.5, 4.5, 9.0, 14.5, 17.0, 18.0, 20.5, 22.5, 25.0];
  const zs = [0.0, 2.5, 5.5, 8.0, 8.5];
  return buildRectilinearSolid(xs, ys, zs, (cx, cy, cz) => {
    if (Math.abs(cx) > 31.5 && Math.abs(cy) > 18.0) return false;
    if (cx > -11.0 && cx < 5.0 && cy > -9.0 && cy < 9.0) return false;
    if (cz < 2.5) return true;
    if (cx > 8.0 && cx < 36.5 && ((cy > 14.5 && cy < 17.0) || (cy > -17.0 && cy < -14.5)) && cz < 8.5) return true;
    if (cx > 7.0 && cx < 9.0 && cy > -17.0 && cy < 17.0 && cz < 5.5) return true;
    if (cx > -36.0 && cx < -14.0 && ((cy > 20.5 && cy < 22.5) || (cy > 2.5 && cy < 4.5)) && cz < 8.5) return true;
    if (cx > -36.0 && cx < -34.0 && cy > 2.5 && cy < 22.5 && cz < 8.5) return true;
    if (cx > -36.0 && cx < -14.0 && ((cy > -22.5 && cy < -20.5) || (cy > -4.5 && cy < -2.5)) && cz < 8.0) return true;
    if (cx > -36.0 && cx < -34.0 && cy > -22.5 && cy < -2.5 && cz < 8.0) return true;
    return false;
  });
}

export function buildFloorFootMeshData() {
  const flangeR = 45.0, flangeH = 5.0, hubR = 19.0, hubH = 28.0, capR = 13.8, drainR = 4.0, cham = 0.5;
  const hw = 4.0, rimAng = Math.asin(hw / flangeR), xRim = Math.sqrt(flangeR * flangeR - hw * hw);
  const fPts = [];
  const addU = (p) => { if (!fPts.length || Math.hypot(p[0] - fPts[fPts.length - 1][0], p[1] - fPts[fPts.length - 1][1]) > 1e-5) fPts.push(p); };
  for (let q = 0; q < 4; q++) {
    const base = (q * Math.PI) / 2;
    arcPts(0, 0, flangeR, base + rimAng, base + Math.PI / 2 - rimAng, 16).forEach(addU);
    const sa = base + Math.PI / 2, cs = Math.cos(sa), sn = Math.sin(sa);
    const rot = (u, v) => [u * cs - v * sn, u * sn + v * cs];
    addU(rot(xRim, -hw)); addU(rot(21.0, -hw)); addU(rot(21.0, hw)); addU(rot(xRim, hw));
  }
  if (fPts.length > 1 && Math.hypot(fPts[fPts.length - 1][0] - fPts[0][0], fPts[fPts.length - 1][1] - fPts[0][1]) < 1e-5) fPts.pop();

  const hPts = circlePts(0, 0, hubR, 64), htPts = circlePts(0, 0, hubR - cham, 64);
  const cPts = circlePts(0, 0, capR, 64), ctPts = circlePts(0, 0, capR + cham, 64);
  const dPts = circlePts(0, 0, drainR, 40);
  const verts = [], addR = (pts, z) => { const s = verts.length; pts.forEach(q => verts.push([q[0], q[1], z])); return pts.map((_, k) => s + k); };
  const f0 = addR(fPts, 0), f5 = addR(fPts, flangeH);
  const d0 = addR(dPts, 0), d5 = addR(dPts, flangeH);
  const h5 = addR(hPts, flangeH), h27 = addR(hPts, hubH - cham), h28 = addR(htPts, hubH);
  const c5 = addR(cPts, flangeH), c27 = addR(cPts, hubH - cham), c28 = addR(ctPts, hubH);
  const faces = [];
  addStrip(faces, f0, f5, false); addStrip(faces, d0, d5, true);
  addStrip(faces, h5, h27, false); addStrip(faces, h27, h28, false);
  addStrip(faces, c5, c27, true); addStrip(faces, c27, c28, true);
  earClipWithHoles(fPts, f0, [[dPts, d0]]).forEach(tr => faces.push([tr[0], tr[2], tr[1]]));
  earClipWithHoles(fPts, f5, [[hPts, h5]]).forEach(tr => faces.push(tr));
  earClipWithHoles(cPts, c5, [[dPts, d5]]).forEach(tr => faces.push(tr));
  earClipWithHoles(htPts, h28, [[ctPts, c28]]).forEach(tr => faces.push(tr));
  return { verts, faces };
}

export function buildPottingCollarMeshData() {
  const notchedLeft = (r, nx, hy, n = 48) => {
    const xr = -Math.sqrt(r * r - hy * hy);
    const pts = arcPts(0, 0, r, Math.atan2(-hy, xr), Math.atan2(hy, xr), n);
    pts.push([nx, hy], [nx, -hy]);
    return pts;
  };
  const flPts = notchedLeft(12.0, -5.2, 4.0, 48);
  const spPts = notchedLeft(8.15, -4.2, 4.5, 48);
  const stPts = notchedLeft(7.80, -4.2, 4.5, 48);
  const rodH = circlePts(0, 0, 2.1, 40), wireH = circlePts(0, 5.5, 1.65, 36);
  const verts = [], addR = (pts, z) => { const s = verts.length; pts.forEach(q => verts.push([q[0], q[1], z])); return pts.map((_, k) => s + k); };
  const fl0 = addR(flPts, 0), fl4 = addR(flPts, 4.0);
  const s4 = addR(spPts, 4.0), s13 = addR(spPts, 13.65), s14 = addR(stPts, 14.0);
  const r0 = addR(rodH, 0), r14 = addR(rodH, 14.0), w0 = addR(wireH, 0), w14 = addR(wireH, 14.0);
  const faces = [];
  addStrip(faces, fl0, fl4, false); addStrip(faces, s4, s13, false); addStrip(faces, s13, s14, false);
  addStrip(faces, r0, r14, true); addStrip(faces, w0, w14, true);
  earClipWithHoles(flPts, fl0, [[rodH, r0], [wireH, w0]]).forEach(tr => faces.push([tr[0], tr[2], tr[1]]));
  earClipWithHoles(flPts, fl4, [[spPts, s4]]).forEach(tr => faces.push(tr));
  earClipWithHoles(stPts, s14, [[rodH, r14], [wireH, w14]]).forEach(tr => faces.push(tr));
  return { verts, faces };
}

export function verifyMeshManifold(verts, faces) {
  const ec = new Map();
  let vol = 0;
  for (const [a, b, c] of faces) {
    const p0 = verts[a], p1 = verts[b], p2 = verts[c];
    vol += (p0[0] * (p1[1] * p2[2] - p1[2] * p2[1]) + p0[1] * (p1[2] * p2[0] - p1[0] * p2[2]) + p0[2] * (p1[0] * p2[1] - p1[1] * p2[0])) / 6;
    for (const k of [`${a},${b}`, `${b},${c}`, `${c},${a}`]) ec.set(k, (ec.get(k) || 0) + 1);
  }
  let bad = 0;
  for (const [k, cnt] of ec.entries()) {
    const [u, v] = k.split(',');
    if (cnt !== 1 || ec.get(`${v},${u}`) !== 1) bad++;
  }
  const used = new Set();
  faces.forEach(f => { used.add(f[0]); used.add(f[1]); used.add(f[2]); });
  const euler = used.size - ec.size / 2 + faces.length;
  return { vertices: used.size, faces: faces.length, euler, badEdges: bad, volumeMm3: Math.abs(vol) };
}

export function encodeBinaryStl(verts, faces, header = 'Water Level Sensor CAD Pro') {
  const buf = new ArrayBuffer(84 + faces.length * 50);
  const dv = new DataView(buf);
  for (let i = 0; i < Math.min(80, header.length); i++) dv.setUint8(i, header.charCodeAt(i));
  dv.setUint32(80, faces.length, true);
  let off = 84;
  for (const [ia, ib, ic] of faces) {
    const p0 = verts[ia], p1 = verts[ib], p2 = verts[ic];
    const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
    const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const nl = Math.hypot(nx, ny, nz) || 1;
    const vals = [nx / nl, ny / nl, nz / nl, p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]];
    for (const v of vals) { dv.setFloat32(off, v, true); off += 4; }
    dv.setUint16(off, 0, true);
    off += 2;
  }
  return buf;
}

export const PRINTABLE_PARTS = [
  {
    id: 'washer',
    name: 'Notched Centering Washer',
    file: 'centering_washer_15.8mm.stl',
    dims: 'Ø15.8 × 2.0 mm (customizable)',
    qty3Tank: '24 pcs (5 + 8 + 11)',
    desc: 'Centers M4 brass rod inside Ø16.5 mm Class 18 PVC ID with 5.4 mm front ladder slot, 2.2 mm rear GND notch, and 0.3 mm glide chamfers.',
    build: (opts) => buildWasherMeshData(opts)
  },
  {
    id: 'jig',
    name: 'Pitch & Hex-Flat Soldering Jig',
    file: 'soldering_pitch_jig_140mm.stl',
    dims: '140.0 × 28.0 × 12.0 mm',
    qty3Tank: '1 workshop fixture',
    desc: 'Locks twin DIN 439 jam nuts flat-aligned at exact 0 / 62.5 / 100 / 125 mm datums while holding reed switches, 1 kΩ resistors, and GND wire.',
    build: () => buildSolderingJigMeshData()
  },
  {
    id: 'tray',
    name: 'IP65 ESP32 + ADS1115 Carrier Tray',
    file: 'ip65_esp32_ads1115_tray.stl',
    dims: '77.0 × 50.0 × 8.5 mm',
    qty3Tank: '3 pcs (1 per IP65 box)',
    desc: 'Drops inside the 85 × 58 mm IP65 box around corner screw pillars, holding ESP32 (antenna at far +X), ADS1115, JST-XH, and 1 MΩ/100 nF clear of the M4 rod.',
    build: () => buildIp65TrayMeshData()
  },
  {
    id: 'foot',
    name: '3.0 m Anti-Sway Floor Stabilizer Foot',
    file: 'pvc15_floor_stabilizer_foot.stl',
    dims: 'Ø90.0 × 28.0 mm',
    qty3Tank: '3 pcs (essential on 3.0 m)',
    desc: 'Fits over AS/NZS 1477 DN15 PVC bottom end cap (Ø27.6 mm socket) with 4× 8 mm radial sediment-flush slots for unshrouded vertical stability.',
    build: () => buildFloorFootMeshData()
  },
  {
    id: 'collar',
    name: 'Top-Cap Drill & Epoxy Potting Collar',
    file: 'top_cap_epoxy_potting_collar.stl',
    dims: 'Ø24.0 × 14.0 mm',
    qty3Tank: '3 pcs (1 per tank)',
    desc: 'Print-bed-ready concentric M4 rod (Ø4.2) + wire-port (Ø3.3 @ y=+5.5) drill guide and 15 mm marine-epoxy pouring alignment collar.',
    build: () => buildPottingCollarMeshData()
  }
];
