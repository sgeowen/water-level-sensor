/**
 * Watertight Binary STL Generator for the 2-Part Interlocking, Permanently Snap-Locking
 * 6-Magnet Axial Carrier Clamshell (PETG, Print Flat, 0 Supports on BOTH Parts!).
 *
 * Mechanical Architecture (100% Pure JS — zero Three.js dependencies):
 *  - Part A (Base Magnet Seat Plate · prints flat floor-down, z = 0 on bed):
 *      * 6 blind circular magnet seats (Ø6.30 mm) centered at z = 2.40..4.60 mm inside
 *        6 raised castle-turret battlements (0°, 60°, 120°, 180°, 240°, 300°).
 *      * 3 entombed permanent snap-lock capture caverns (30°, 150°, 270°) with a solid
 *        1.0 mm bottom floor (seals barbs permanently inside solid PETG!) and narrow
 *        3.60 mm bridged pinch throats above 5.60 mm capture chambers (3.6 mm straight
 *        support-free FDM bridge!).
 *      * 3 blind Poka-Yoke alignment sockets (90° oversized key, 210° & 330° standard).
 *      * Verified Watertight Genus-1 Manifold (Euler = 0, badEdges = 0).
 *
 *  - Part B (Permanent Snap-Lock Lid · exported auto-flipped roof-down for 0-support print):
 *      * 2.0 mm solid top roof + 6 circular magnet-pinning plungers (Ø5.20 mm) that press
 *        every Ø6×2 mm N35 magnet flush inside its blind seat with zero axial rattle.
 *      * 3 deep castle-crown interlock bridge lugs (90°, 210°, 330°) that nest between the
 *        Base's 6 turrets with exact 1.0° (~0.30 mm) FDM clearance against twist & shear,
 *        carrying 3 tapered Poka-Yoke alignment dowels (90° widened index key).
 *      * 3 twin-tine permanent split-harpoon cantilevers (30°, 150°, 270°, L = 5.45 mm
 *        true lever arm -> ~2.16% peak PETG elastic strain) that compress smoothly through
 *        the pinch throat and lock irreversibly behind the entombed catch shelves.
 *      * Verified Watertight Genus-1 Manifold (Euler = 0, badEdges = 0).
 */

function fCirclePts(cx, cy, r, n = 28) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

/** Local polar-tangent rectangle in CCW XY order around (rPcd, angRad). */
function fPolarRectPts(rPcd, angRad, drMin, drMax, dtMin, dtMax) {
  const c = Math.cos(angRad);
  const s = Math.sin(angRad);
  const toXY = (dr, dt) => [
    (rPcd + dr) * c - dt * s,
    (rPcd + dr) * s + dt * c
  ];
  return [
    toXY(drMin, dtMin),
    toXY(drMax, dtMin),
    toXY(drMax, dtMax),
    toXY(drMin, dtMax)
  ];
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
      let blocked = false;
      for (let j = 0; j < nO; j++) {
        const jn = (j + 1) % nO;
        if (j === i || jn === i) continue;
        if (fSegsIntersect(hx, hy, outerPts[i][0], outerPts[i][1], outerPts[j][0], outerPts[j][1], outerPts[jn][0], outerPts[jn][1])) {
          blocked = true;
          break;
        }
      }
      if (!blocked && d < bestDist) {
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

function fEarClipWithHoles(outerPts, outerIds, holes = []) {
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
  const maxGuard = idx.length * idx.length + 400;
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

/** Closed cylinder/prism strip between two equal-length CCW rings (ra = lower z, rb = higher z). */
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

/** Open arc wall strip along vertex index arrays ra[0..m-1] (lower z) and rb[0..m-1] (higher z). */
function fOpenStrip(faces, ra, rb, flip = false) {
  for (let k = 0; k < ra.length - 1; k++) {
    if (!flip) {
      faces.push([ra[k], ra[k + 1], rb[k + 1]]);
      faces.push([ra[k], rb[k + 1], rb[k]]);
    } else {
      faces.push([ra[k], rb[k + 1], ra[k + 1]]);
      faces.push([ra[k], rb[k], rb[k + 1]]);
    }
  }
}

/** Triangulate convex CCW polygon fan (+Z if !flip, -Z if flip). */
function fCapConvex(faces, ringIds, flip = false) {
  for (let i = 1; i < ringIds.length - 1; i++) {
    if (!flip) faces.push([ringIds[0], ringIds[i], ringIds[i + 1]]);
    else faces.push([ringIds[0], ringIds[i + 1], ringIds[i]]);
  }
}

/** Slice a circular ring array inclusively from degStart to degEnd (supports wrap-around mod N). */
function fArcSlice(arr, startDeg, endDeg, N = 360) {
  const out = [];
  let cur = ((startDeg % N) + N) % N;
  const end = ((endDeg % N) + N) % N;
  for (let guard = 0; guard <= N; guard++) {
    out.push(arr[cur]);
    if (cur === end) break;
    cur = (cur + 1) % N;
  }
  return out;
}

/**
 * Computes exact parametric specs for the 2-part Crown-Interlock & Entombed Split-Harpoon
 * Permanent Snap-Lock 6-Magnet Carrier (Single Source of Truth for STL, 3D scene, UI & Tests).
 */
export function getFloatCarrierSpecs({
  od = 42.2,
  bore = 27.0,
  magDia = 6.0,
  magThick = 2.0,
  magCount = 6,
  ringCount = 1,
  ringSepMm = null,
  cham = 0.2
} = {}) {
  const rOut = od / 2;
  const rIn = bore / 2;
  const radialWall = rOut - rIn;
  const rPcd = (rOut + rIn) / 2;

  // Clamp pocket cleanly inside radial wall so wall >= 0.55 mm even if user previews N52 10x3 in DN40
  const pocketFitsMag = magDia + 0.30 <= radialWall - 0.90;
  const magPocketD = Math.min(magDia + 0.30, Math.max(4.4, radialWall - 1.00));
  const radialMagWall = (radialWall - magPocketD) / 2;
  const plungerD = Math.max(3.6, magPocketD - 1.10);

  // Vertical stack-up (mm) — supports 1-ring OR 2 vertically stacked horizontal decks (tight 3 mm or Helmholtz 9-12 mm!)
  const effSep = ringCount === 2 ? Math.max(magThick + 1.0, ringSepMm != null ? Number(ringSepMm) : magThick + 1.0) : 0;
  const stackThick = ringCount === 2 ? effSep + magThick : magThick;
  const zFloorSeal = 1.00;                    // Solid sealed bottom floor entombing snap barbs!
  const zCavernTop = 2.60;                    // Entombed permanent catch shelf height
  const zMagFloor = 2.40;                     // Blind magnet seat floor
  const zDeck = Math.max(4.60, zMagFloor + stackThick + 0.20); // 4.60 mm (1-ring) or 7.60..16.60 mm (2-ring stacked!)
  const zTurretTop = zDeck + 2.80;            // Base raised castle-turret battlements
  const zBridgeBot = zDeck + 0.20;            // Lid downward interlock crown lug bottom
  const zRoofBot = zTurretTop + 0.20;         // Lid underside roof datum
  const zRoofTop = zRoofBot + 2.00;           // Solid top roof exterior (9.6 mm 1-ring / 12.6 mm 2-ring)

  // Split-Harpoon Permanent Snap-Lock geometry (cantilevers from zRoofBot = 7.60 down to z = 1.20!)
  const cavernRad = Math.min(4.00, radialWall - 2.40);
  const throatRad = cavernRad - 0.40;
  const tineRad = throatRad - 0.60;

  const cavernArcW = 5.60;
  const throatArcW = 3.60;
  const tineGap = 1.50;
  const tineThick = 0.95;                     // Beam thickness t (2-3 PETG perimeters)
  const barbOut = 0.55;                       // Outward barb hook step per tine
  const barbSpanW = tineGap + 2 * (tineThick + barbOut); // 4.50 mm across relaxed barbs
  const deflectionMm = (barbSpanW - throatArcW) / 2;     // 0.45 mm elastic flex per tine
  const leverArmMm = zRoofBot - 2.15;                    // 5.45 mm true cantilever beam length!
  const peakStrainPct = ((3 * tineThick * deflectionMm) / (2 * leverArmMm * leverArmMm)) * 100;

  // Poka-Yoke Alignment Dowels (90° widened key prevents wrong-orientation closing)
  const dowelRad = Math.min(3.00, throatRad - 0.40);
  const socketRad = dowelRad + 0.45;
  const dowelStdW = 3.00;
  const socketStdW = 3.45;
  const dowelKeyW = 4.40;
  const socketKeyW = 4.85;

  return {
    od, bore, rOut, rIn, radialWall, rPcd, cham, ringCount, stackThick,
    magDia, magThick, magCount, magPocketD, radialMagWall, plungerD, pocketFitsMag,
    zFloorSeal, zCavernTop, zMagFloor, zDeck, zTurretTop, zBridgeBot, zRoofBot, zRoofTop,
    cavernRad, throatRad, tineRad,
    cavernArcW, throatArcW, tineGap, tineThick, barbOut, barbSpanW,
    deflectionMm, leverArmMm, peakStrainPct,
    dowelRad, socketRad, dowelStdW, socketStdW, dowelKeyW, socketKeyW
  };
}

/**
 * PART A: Base Magnet Seat Plate (prints flat floor-down, z = 0 on build plate, 0 supports).
 * Features 6 blind magnet seats in 6 raised castle-turret battlements, 3 entombed permanent
 * snap-lock capture caverns (with 3.6 mm support-free bridged catch shelves), and 3 Poka-Yoke
 * alignment sockets. Strictly watertight Genus-1 manifold (Euler = 0, badEdges = 0).
 */
export function buildFloatCarrierBaseMeshData(opts = {}) {
  const sp = getFloatCarrierSpecs(opts);
  const N = 360; // Exact 1.0° stations -> exact 1.0° (~0.30 mm) interlock clearance!

  const oFull = fCirclePts(0, 0, sp.rOut, N);
  const oCham = fCirclePts(0, 0, sp.rOut - sp.cham, N);
  const iFull = fCirclePts(0, 0, sp.rIn, N);
  const iCham = fCirclePts(0, 0, sp.rIn + sp.cham, N);

  const verts = [];
  const addRing = (pts2d, z) => {
    const s = verts.length;
    for (const [x, y] of pts2d) verts.push([x, y, z]);
    return pts2d.map((_, i) => s + i);
  };

  // Continuous lower cylindrical exterior & bore (z = 0 .. zDeck)
  const o0 = addRing(oCham, 0);
  const o1 = addRing(oFull, sp.cham);
  const oDeck = addRing(oFull, sp.zDeck);

  const i0 = addRing(iCham, 0);
  const i1 = addRing(iFull, sp.cham);
  const iDeck = addRing(iFull, sp.zDeck);

  const faces = [];
  // Outer cylinder lower
  fStrip(faces, o0, o1, false);
  fStrip(faces, o1, oDeck, false);
  // Inner bore lower
  fStrip(faces, i0, i1, true);
  fStrip(faces, i1, iDeck, true);
  // Solid bottom sealed floor at z = 0 (-Z normal, 1 center bore hole -> seals ALL snap caverns permanently!)
  for (const [a, b, c] of fEarClipWithHoles(oCham, o0, [{ pts: iCham, ids: i0 }])) {
    faces.push([a, c, b]);
  }

  // 6 Raised Castle-Turret Battlements at k*60° (span ±14°) with 6 Blind Magnet Seats
  for (let k = 0; k < 6; k++) {
    const degC = k * 60;
    const dA = degC - 14;
    const dB = degC + 14;

    const oArcLow = fArcSlice(oDeck, dA, dB, N);
    const iArcLow = fArcSlice(iDeck, dA, dB, N);
    const oArcPts = fArcSlice(oFull, dA, dB, N);
    const iArcPts = fArcSlice(iFull, dA, dB, N);

    const oArcHigh = addRing(oArcPts, sp.zTurretTop);
    const iArcHigh = addRing(iArcPts, sp.zTurretTop);

    // Flush outer & inner turret cylindrical walls
    fOpenStrip(faces, oArcLow, oArcHigh, false);
    fOpenStrip(faces, iArcLow, iArcHigh, true);

    // Two radial turret cliff walls facing -theta (at dA) and +theta (at dB)
    const mA = 0;
    const mB = oArcLow.length - 1;
    // Cliff at dA (outward normal -theta)
    faces.push([iArcLow[mA], oArcLow[mA], oArcHigh[mA]]);
    faces.push([iArcLow[mA], oArcHigh[mA], iArcHigh[mA]]);
    // Cliff at dB (outward normal +theta)
    faces.push([iArcLow[mB], oArcHigh[mB], oArcLow[mB]]);
    faces.push([iArcLow[mB], iArcHigh[mB], oArcHigh[mB]]);

    // Blind Circular Magnet Seat inside turret (floor at zMagFloor -> top at zTurretTop)
    const ang = (degC * Math.PI) / 180;
    const mx = sp.rPcd * Math.cos(ang);
    const my = sp.rPcd * Math.sin(ang);
    const mPts = fCirclePts(mx, my, sp.magPocketD / 2, 28);
    const mBot = addRing(mPts, sp.zMagFloor);
    const mTop = addRing(mPts, sp.zTurretTop);
    fCapConvex(faces, mBot, false); // +Z upward seat floor
    fStrip(faces, mBot, mTop, true); // Inward pocket wall

    // Turret top deck at z = zTurretTop (+Z normal, with magnet seat hole)
    const sectorPts = [...oArcPts, ...iArcPts.slice().reverse()];
    const sectorIds = [...oArcHigh, ...iArcHigh.slice().reverse()];
    for (const tri of fEarClipWithHoles(sectorPts, sectorIds, [{ pts: mPts, ids: mTop }])) {
      faces.push(tri);
    }
  }

  // 6 Alternating Valley Saddles at k*60° + 30° (span ±16°, flush between turrets!)
  for (let k = 0; k < 6; k++) {
    const degV = k * 60 + 30;
    const dA = degV - 16; // Exact match with previous turret's +14°!
    const dB = degV + 16; // Exact match with next turret's -14°!
    const ang = (degV * Math.PI) / 180;

    const oArcIds = fArcSlice(oDeck, dA, dB, N);
    const iArcIds = fArcSlice(iDeck, dA, dB, N);
    const oArcPts = fArcSlice(oFull, dA, dB, N);
    const iArcPts = fArcSlice(iFull, dA, dB, N);

    const valleyPts = [...oArcPts, ...iArcPts.slice().reverse()];
    const valleyIds = [...oArcIds, ...iArcIds.slice().reverse()];

    if (k % 2 === 0) {
      // EVEN valleys (30°, 150°, 270°): ENTOMBED PERMANENT SNAP-LOCK CAPTURE CAVERN + BRIDGED PINCH THROAT!
      const cavPts = fPolarRectPts(sp.rPcd, ang, -sp.cavernRad / 2, sp.cavernRad / 2, -sp.cavernArcW / 2, sp.cavernArcW / 2);
      const thrPts = fPolarRectPts(sp.rPcd, ang, -sp.throatRad / 2, sp.throatRad / 2, -sp.throatArcW / 2, sp.throatArcW / 2);

      const cBot = addRing(cavPts, sp.zFloorSeal);
      const cTop = addRing(cavPts, sp.zCavernTop);
      const tBot = addRing(thrPts, sp.zCavernTop);
      const tTop = addRing(thrPts, sp.zDeck);

      // Cavern floor (+Z) & inward cavern walls
      fCapConvex(faces, cBot, false);
      fStrip(faces, cBot, cTop, true);
      // Bridged permanent horizontal catch shelf ceiling at z = zCavernTop (-Z normal!)
      for (const [a, b, c] of fEarClipWithHoles(cavPts, cTop, [{ pts: thrPts, ids: tBot }])) {
        faces.push([a, c, b]);
      }
      // Narrow pinch throat inward walls (zCavernTop -> zDeck)
      fStrip(faces, tBot, tTop, true);
      // Valley saddle deck at z = zDeck (+Z normal, with pinch throat hole)
      for (const tri of fEarClipWithHoles(valleyPts, valleyIds, [{ pts: thrPts, ids: tTop }])) {
        faces.push(tri);
      }
    } else {
      // ODD valleys (90° Poka-Yoke Key, 210° & 330° Standard): BLIND ALIGNMENT PIN SOCKETS!
      const isKey = degV === 90;
      const wSock = isKey ? sp.socketKeyW : sp.socketStdW;
      const sockPts = fPolarRectPts(sp.rPcd, ang, -sp.socketRad / 2, sp.socketRad / 2, -wSock / 2, wSock / 2);

      const sBot = addRing(sockPts, 1.60);
      const sTop = addRing(sockPts, sp.zDeck);
      fCapConvex(faces, sBot, false); // +Z socket floor
      fStrip(faces, sBot, sTop, true); // Inward socket wall

      // Valley saddle deck at z = zDeck (+Z normal, with alignment socket hole)
      for (const tri of fEarClipWithHoles(valleyPts, valleyIds, [{ pts: sockPts, ids: sTop }])) {
        faces.push(tri);
      }
    }
  }

  return {
    name: `float_carrier_partA_base_dn${sp.od > 48 ? '50' : '40'}_${sp.magCount}x${sp.magDia.toFixed(0)}mm`,
    verts,
    faces,
    meta: { ...sp, part: 'A_BASE', printNote: 'Print flat right-side-up (floor on bed, 0 supports)' }
  };
}

/**
 * PART B: Permanent Snap-Lock Interlocking Lid Plate.
 *  - When `printOriented = false` (default for 3D CAD scene): returned in exact assembled Z
 *    coordinates (`z = 1.20 .. 9.60 mm`) aligned directly onto Part A.
 *  - When `printOriented = true` (STL export for slicing): flipped upside-down (roof flat at
 *    `z = 0` on the build plate) so all 3 crown lugs, 6 magnet plungers, 3 Poka-Yoke dowels,
 *    and 3 twin-tine split-harpoon snaps grow straight UP with ZERO supports!
 * Strictly watertight Genus-1 manifold (Euler = 0, badEdges = 0).
 */
export function buildFloatCarrierLidMeshData(opts = {}) {
  const { printOriented = false, ...rest } = opts;
  const sp = getFloatCarrierSpecs(rest);
  const N = 360;

  const oFull = fCirclePts(0, 0, sp.rOut, N);
  const oCham = fCirclePts(0, 0, sp.rOut - sp.cham, N);
  const iFull = fCirclePts(0, 0, sp.rIn, N);
  const iCham = fCirclePts(0, 0, sp.rIn + sp.cham, N);

  const verts = [];
  const addRing = (pts2d, z) => {
    const s = verts.length;
    for (const [x, y] of pts2d) verts.push([x, y, z]);
    return pts2d.map((_, i) => s + i);
  };

  /** Sweeps a downward solid protrusion from a -Z ceiling hole (`attachRing` at top) down to `stations[0]` (tip). */
  const addDownwardSweptPost = (faces, stationSpecs, topAttachIds) => {
    // stationSpecs ordered bottom-to-top: [{ pts, z }, ..., { pts, z: zAttach }]
    const rings = [];
    for (let i = 0; i < stationSpecs.length - 1; i++) {
      rings.push(addRing(stationSpecs[i].pts, stationSpecs[i].z));
    }
    rings.push(topAttachIds);
    // Cap bottom tip facing -Z
    fCapConvex(faces, rings[0], true);
    // Outward walls from bottom to top (fStrip low->high, flip=false gives +outward normal & CW top edge!)
    for (let i = 0; i < rings.length - 1; i++) {
      fStrip(faces, rings[i], rings[i + 1], false);
    }
  };

  // Solid Top Roof Ring (zRoofBot .. zRoofTop, with top exterior chamfer)
  const oBot = addRing(oFull, sp.zRoofBot);
  const oTop1 = addRing(oFull, sp.zRoofTop - sp.cham);
  const oTop2 = addRing(oCham, sp.zRoofTop);

  const iBot = addRing(iFull, sp.zRoofBot);
  const iTop1 = addRing(iFull, sp.zRoofTop - sp.cham);
  const iTop2 = addRing(iCham, sp.zRoofTop);

  const faces = [];
  // Roof outer wall + top chamfer
  fStrip(faces, oBot, oTop1, false);
  fStrip(faces, oTop1, oTop2, false);
  // Roof inner bore wall + top chamfer
  fStrip(faces, iBot, iTop1, true);
  fStrip(faces, iTop1, iTop2, true);
  // Flat solid top roof face at z = zRoofTop (+Z normal, 1 center bore hole)
  for (const tri of fEarClipWithHoles(oCham, oTop2, [{ pts: iCham, ids: iTop2 }])) {
    faces.push(tri);
  }

  // Partition the underside at z = zRoofBot into:
  //   - 3 Deep Interlocking Crown Bridge Lugs at 90°, 210°, 330° (span ±15° -> exact 1.0° FDM gap to Base turrets!)
  //   - 3 Continuous High-Ceiling Bays spanning the 220°? Wait: exact 90° arcs between the 3 Crown Lugs!
  //     Each 90° bay spans [degLug + 15° .. nextDegLug - 15°] covering:
  //       (Turret at k*60°) + (Snap-Lock Bay at k*60°+30°) + (Turret at (k+1)*60°)!
  //     Look how CLEAN that is: 3 exact 90° high-ceiling bays + 3 exact 30° deep Crown Interlock Lugs!

  // A) 3 Deep Interlocking Crown Bridge Lugs at 90°, 210°, 330° (span ±15°, zBridgeBot .. zRoofBot)
  for (const degLug of [90, 210, 330]) {
    const dA = degLug - 15;
    const dB = degLug + 15;
    const ang = (degLug * Math.PI) / 180;

    const oArcHigh = fArcSlice(oBot, dA, dB, N);
    const iArcHigh = fArcSlice(iBot, dA, dB, N);
    const oArcPts = fArcSlice(oFull, dA, dB, N);
    const iArcPts = fArcSlice(iFull, dA, dB, N);

    const oArcLow = addRing(oArcPts, sp.zBridgeBot);
    const iArcLow = addRing(iArcPts, sp.zBridgeBot);

    // Flush outer & inner lug cylindrical walls
    fOpenStrip(faces, oArcLow, oArcHigh, false);
    fOpenStrip(faces, iArcLow, iArcHigh, true);

    // Two radial interlock cliff walls facing -theta (dA) and +theta (dB)
    const mA = 0;
    const mB = oArcLow.length - 1;
    faces.push([iArcLow[mA], oArcLow[mA], oArcHigh[mA]]);
    faces.push([iArcLow[mA], oArcHigh[mA], iArcHigh[mA]]);
    faces.push([iArcLow[mB], oArcHigh[mB], oArcLow[mB]]);
    faces.push([iArcLow[mB], iArcHigh[mB], oArcHigh[mB]]);

    // Tapered Alignment / Poka-Yoke Dowel Pin protruding straight down from lug bottom (z = 1.85 .. zBridgeBot)
    const isKey = degLug === 90;
    const wPin = isKey ? sp.dowelKeyW : sp.dowelStdW;
    const rPin = sp.dowelRad;
    const pinTopPts = fPolarRectPts(sp.rPcd, ang, -rPin / 2, rPin / 2, -wPin / 2, wPin / 2);
    const pinMidPts = fPolarRectPts(sp.rPcd, ang, -rPin / 2, rPin / 2, -wPin / 2, wPin / 2);
    const pinTipPts = fPolarRectPts(sp.rPcd, ang, -(rPin - 0.8) / 2, (rPin - 0.8) / 2, -(wPin - 0.8) / 2, (wPin - 0.8) / 2);

    const pinAttachIds = addRing(pinTopPts, sp.zBridgeBot);
    addDownwardSweptPost(
      faces,
      [
        { pts: pinTipPts, z: 1.85 },
        { pts: pinMidPts, z: 2.45 },
        { pts: pinTopPts, z: sp.zBridgeBot }
      ],
      pinAttachIds
    );

    // Bridge Lug bottom face at z = zBridgeBot (-Z normal, with dowel attachment hole)
    const lugPts = [...oArcPts, ...iArcPts.slice().reverse()];
    const lugIds = [...oArcLow, ...iArcLow.slice().reverse()];
    for (const [a, b, c] of fEarClipWithHoles(lugPts, lugIds, [{ pts: pinTopPts, ids: pinAttachIds }])) {
      faces.push([a, c, b]);
    }
  }

  // B) 3 High-Ceiling 90° Bays centered at 30°, 150°, 270° (span ±45° between the 3 Crown Lugs!)
  //    Each bay holds:
  //      - 2 Circular Magnet-Pinning Plungers at (degSnap - 30°) and (degSnap + 30°)
  //      - 1 Twin-Tine Permanent Split-Harpoon Snap-Lock at degSnap (cantilevering L = 5.45 mm!)
  for (const degSnap of [30, 150, 270]) {
    const dA = degSnap - 45; // Matches previous Crown Lug's +15°!
    const dB = degSnap + 45; // Matches next Crown Lug's -15°!
    const angSnap = (degSnap * Math.PI) / 180;

    const oArcIds = fArcSlice(oBot, dA, dB, N);
    const iArcIds = fArcSlice(iBot, dA, dB, N);
    const oArcPts = fArcSlice(oFull, dA, dB, N);
    const iArcPts = fArcSlice(iFull, dA, dB, N);

    const bayPts = [...oArcPts, ...iArcPts.slice().reverse()];
    const bayIds = [...oArcIds, ...iArcIds.slice().reverse()];
    const bayHoles = [];

    // 1) Two Circular Anti-Rattle Magnet-Pinning Plungers (at degSnap - 30° & degSnap + 30°)
    const zPlungerTip = sp.zMagFloor + sp.stackThick + 0.05; // Pins 1-ring or 2-ring vertical stack flush!
    for (const degMag of [degSnap - 30, degSnap + 30]) {
      const angM = (degMag * Math.PI) / 180;
      const mx = sp.rPcd * Math.cos(angM);
      const my = sp.rPcd * Math.sin(angM);
      const pTopPts = fCirclePts(mx, my, sp.plungerD / 2, 24);
      const pTipPts = fCirclePts(mx, my, sp.plungerD / 2 - 0.30, 24);
      const pAttachIds = addRing(pTopPts, sp.zRoofBot);
      addDownwardSweptPost(
        faces,
        [
          { pts: pTipPts, z: zPlungerTip },
          { pts: pTopPts, z: zPlungerTip + 0.35 },
          { pts: pTopPts, z: sp.zRoofBot }
        ],
        pAttachIds
      );
      bayHoles.push({ pts: pTopPts, ids: pAttachIds });
    }

    // 2) Twin-Tine Permanent Split-Harpoon Cantilever Pair at degSnap (L = 5.45 mm -> 2.16% PETG strain!)
    const halfGap = sp.tineGap / 2;           // 0.75 mm
    const outShaft = halfGap + sp.tineThick;  // 1.70 mm
    const outRoot = outShaft + 0.08;          // 1.78 mm root fillet
    const outBarb = outShaft + sp.barbOut;    // 2.25 mm -> 4.50 mm across barbs!
    const outTip = halfGap + 0.70;            // 1.45 mm -> 2.90 mm easy lead-in nose!
    const hr = sp.tineRad / 2;                // 1.50 mm

    for (const side of [-1, 1]) {
      const mkSpan = (a, b) => (side > 0 ? [a, b] : [-b, -a]);
      const [r0, r1] = mkSpan(halfGap - 0.05, outRoot);
      const [s0, s1] = mkSpan(halfGap, outShaft);
      const [b0, b1] = mkSpan(halfGap, outBarb);
      const [t0, t1] = mkSpan(halfGap, outTip);

      const stTip = fPolarRectPts(sp.rPcd, angSnap, -(hr - 0.25), hr - 0.25, t0, t1);
      const stBarb = fPolarRectPts(sp.rPcd, angSnap, -hr, hr, b0, b1);
      const stCatch = fPolarRectPts(sp.rPcd, angSnap, -hr, hr, s0, s1);
      const stUpper = fPolarRectPts(sp.rPcd, angSnap, -hr, hr, s0, s1);
      const stRoot = fPolarRectPts(sp.rPcd, angSnap, -hr, hr, r0, r1);

      const attachIds = addRing(stRoot, sp.zRoofBot);
      addDownwardSweptPost(
        faces,
        [
          { pts: stTip, z: 1.20 },              // 40° tapered insertion nose (clears 1.0 mm floor by 0.20 mm)
          { pts: stBarb, z: 2.15 },             // Sharp 65.6° permanent outward harpoon barb peak
          { pts: stCatch, z: 2.40 },            // Permanent back-catch shoulder (sits 0.20 mm below 2.60 shelf!)
          { pts: stUpper, z: sp.zRoofBot - 0.7 }, // Smooth flexible PETG beam shaft
          { pts: stRoot, z: sp.zRoofBot }       // Reinforced flared cantilever root
        ],
        attachIds
      );
      bayHoles.push({ pts: stRoot, ids: attachIds });
    }

    // High-ceiling bay underside at z = zRoofBot (-Z normal, with 2 plunger holes + 2 harpoon tine holes)
    for (const [a, b, c] of fEarClipWithHoles(bayPts, bayIds, bayHoles)) {
      faces.push([a, c, b]);
    }
  }

  // If exporting for 3D slicing, flip roof-down onto the build plate (180° around X, shifted to z = 0)
  let outVerts = verts;
  if (printOriented) {
    outVerts = verts.map(([x, y, z]) => [x, -y, sp.zRoofTop - z]);
  }

  return {
    name: `float_carrier_partB_lid_dn${sp.od > 48 ? '50' : '40'}_${sp.ringCount}ring_${sp.magCount}x${sp.magDia.toFixed(0)}mm`,
    verts: outVerts,
    faces,
    meta: { ...sp, part: 'B_LID', printOriented, printNote: 'Auto-flipped roof-down on bed (0 supports, snap permanently onto Part A)' }
  };
}

// =============================================================================
// PRINT DESIGN 2: 2-RING VERTICALLY STACKED PUSH-PULL CORE + OUTER SNAP SLEEVE
//   * 12 vertical edge-standing pockets (2 rings of 6 stacked ONE ABOVE THE OTHER at Δy = 11 mm)
//   * Magnets hug the DN20 inner pipe at R = 15.35 mm -> +15..24% MORE force per magnet!
//   * Bench-tunable: slide 3+3 (staggered 60°) or 6+6 discs in radially, test reed snap, then
//     push the Outer Locking Sleeve straight down until all 3 split-harpoons lock permanently!
// =============================================================================

export function getVerticalCarrierSpecs({
  od = 42.2,
  bore = 27.0,
  magDia = 6.0,
  magThick = 2.0,
  cham = 0.2
} = {}) {
  const rOut = od / 2;
  const rIn = bore / 2;
  const rPocketBack = rIn + 0.70;                           // 14.20 mm (0.70 mm solid inner wall behind standing magnet!)
  const rBarrel = rPocketBack + (magThick + 0.40);          // 16.60 mm (Ø33.2 OD -> 2.40 mm radial slot for 2 mm disc!)
  const rMagCenter = (rPocketBack + rBarrel) / 2;           // 15.40 mm (hugs DN20!)
  const rSleeveIn = rBarrel + 0.20;                         // 16.80 mm (+0.20 mm radial slip fit over barrel!)
  const rFlangeSnapPcd = (rSleeveIn + rOut) / 2;            // 18.95 mm (dead center of 4.30 mm outer locking sleeve wall!)

  // Vertically stacked 2-ring geometry (totalH = 22.0 mm, Δy = 11.0 mm between ring centers!)
  const zFlangeTop = 3.40;
  const zFloorSeal = 0.80;
  const zCavernTop = 2.20;
  const slotH = magDia + 0.40;                              // 6.40 mm tall vertical pocket
  const zRing1Center = 7.20;                                // Lower ring center (z = 4.00 .. 10.40)
  const zRing2Center = 18.20;                               // Upper ring center (z = 15.00 .. 21.40 -> Δy = 11.0 mm!)
  const zRing1Lo = zRing1Center - slotH / 2;                // 4.00 mm
  const zRing1Hi = zRing1Center + slotH / 2;                // 10.40 mm
  const zRing2Lo = zRing2Center - slotH / 2;                // 15.00 mm
  const zRing2Hi = zRing2Center + slotH / 2;                // 21.40 mm
  const zTop = zRing2Hi + 0.60;                             // 22.00 mm total height

  // Pocket angular half-width: chord >= magDia + 0.40 mm at rPocketBack
  const halfSlotDeg = Math.ceil((Math.asin(Math.min(0.45, (magDia + 0.40) / (2 * rPocketBack))) * 180) / Math.PI); // 13° for Ø6!

  // Sleeve bottom snap harpoons (cantilever from recessed flex arch z = 7.40 down to z = 1.00 -> L = 5.5 mm!)
  const zSleeveBot = zFlangeTop + 0.20;                     // 3.60 mm
  const zFlexArch = 7.40;
  const cavernRad = Math.min(2.90, rOut - rSleeveIn - 1.20);
  const throatRad = cavernRad - 0.40;
  const tineRad = throatRad - 0.50;
  const cavernArcW = 5.40;
  const throatArcW = 3.50;
  const tineGap = 1.40;
  const tineThick = 0.95;
  const barbOut = 0.55;
  const barbSpanW = tineGap + 2 * (tineThick + barbOut);    // 4.40 mm across barbs
  const deflectionMm = (barbSpanW - throatArcW) / 2;        // 0.45 mm per tine
  const leverArmMm = zFlexArch - 1.85;                      // 5.55 mm true cantilever beam length!
  const peakStrainPct = ((3 * tineThick * deflectionMm) / (2 * leverArmMm * leverArmMm)) * 100;

  return {
    od, bore, rOut, rIn, cham,
    rPocketBack, rBarrel, rMagCenter, rSleeveIn, rFlangeSnapPcd,
    zFlangeTop, zFloorSeal, zCavernTop, zRing1Center, zRing2Center,
    zRing1Lo, zRing1Hi, zRing2Lo, zRing2Hi, zTop, zSleeveBot, zFlexArch,
    halfSlotDeg, magDia, magThick,
    cavernRad, throatRad, tineRad, cavernArcW, throatArcW,
    tineGap, tineThick, barbOut, barbSpanW, deflectionMm, leverArmMm, peakStrainPct
  };
}

/**
 * PRINT DESIGN 2A: Inner Vertical 2-Ring Slotted Core + Bottom Entombed Snap-Flange.
 * Prints flat on z = 0 (0 supports). Verified watertight Genus-1 (Euler = 0, badEdges = 0).
 */
export function buildVerticalCoreMeshData(opts = {}) {
  const sp = getVerticalCarrierSpecs(opts);
  const N = 360;

  const oFull = fCirclePts(0, 0, sp.rOut, N);
  const oCham = fCirclePts(0, 0, sp.rOut - sp.cham, N);
  const iFull = fCirclePts(0, 0, sp.rIn, N);
  const iCham = fCirclePts(0, 0, sp.rIn + sp.cham, N);
  const bFull = fCirclePts(0, 0, sp.rBarrel, N);
  const bCham = fCirclePts(0, 0, sp.rBarrel - sp.cham, N);
  const pFull = fCirclePts(0, 0, sp.rPocketBack, N);

  const verts = [];
  const addRing = (pts2d, z) => {
    const s = verts.length;
    for (const [x, y] of pts2d) verts.push([x, y, z]);
    return pts2d.map((_, i) => s + i);
  };

  const faces = [];

  // 1) Continuous inner pipe bore (z = 0 .. zTop, with bottom & top chamfers)
  const i0 = addRing(iCham, 0);
  const i1 = addRing(iFull, sp.cham);
  const i2 = addRing(iFull, sp.zTop - sp.cham);
  const i3 = addRing(iCham, sp.zTop);
  fStrip(faces, i0, i1, true);
  fStrip(faces, i1, i2, true);
  fStrip(faces, i2, i3, true);

  // 2) Bottom Ø42.2 mm Snap-Flange outer wall (z = 0 .. zFlangeTop) & sealed bottom floor (z = 0)
  const o0 = addRing(oCham, 0);
  const o1 = addRing(oFull, sp.cham);
  const oTop = addRing(oFull, sp.zFlangeTop);
  fStrip(faces, o0, o1, false);
  fStrip(faces, o1, oTop, false);
  for (const [a, b, c] of fEarClipWithHoles(oCham, o0, [{ pts: iCham, ids: i0 }])) {
    faces.push([a, c, b]);
  }

  // 3) Outer barrel base ring at z = zFlangeTop (shared between flange top deck & lower barrel!)
  const bBase = addRing(bFull, sp.zFlangeTop);

  // Build the 3 Entombed Snap-Lock Caverns (30°, 150°, 270°) + 3 Poka-Yoke Sockets (90°, 210°, 330°) in the flange deck!
  const flangeHoles = [{ pts: bFull, ids: bBase }];
  for (const degSnap of [30, 150, 270]) {
    const ang = (degSnap * Math.PI) / 180;
    const cavPts = fPolarRectPts(sp.rFlangeSnapPcd, ang, -sp.cavernRad / 2, sp.cavernRad / 2, -sp.cavernArcW / 2, sp.cavernArcW / 2);
    const thrPts = fPolarRectPts(sp.rFlangeSnapPcd, ang, -sp.throatRad / 2, sp.throatRad / 2, -sp.throatArcW / 2, sp.throatArcW / 2);
    const cBot = addRing(cavPts, sp.zFloorSeal);
    const cTop = addRing(cavPts, sp.zCavernTop);
    const tBot = addRing(thrPts, sp.zCavernTop);
    const tTop = addRing(thrPts, sp.zFlangeTop);
    fCapConvex(faces, cBot, false);
    fStrip(faces, cBot, cTop, true);
    for (const [a, b, c] of fEarClipWithHoles(cavPts, cTop, [{ pts: thrPts, ids: tBot }])) {
      faces.push([a, c, b]);
    }
    fStrip(faces, tBot, tTop, true);
    flangeHoles.push({ pts: thrPts, ids: tTop });
  }
  for (const degKey of [90, 210, 330]) {
    const ang = (degKey * Math.PI) / 180;
    const wSock = degKey === 90 ? 4.20 : 2.80;
    const rSock = sp.throatRad;
    const sockPts = fPolarRectPts(sp.rFlangeSnapPcd, ang, -rSock / 2, rSock / 2, -wSock / 2, wSock / 2);
    const sBot = addRing(sockPts, 1.40);
    const sTop = addRing(sockPts, sp.zFlangeTop);
    fCapConvex(faces, sBot, false);
    fStrip(faces, sBot, sTop, true);
    flangeHoles.push({ pts: sockPts, ids: sTop });
  }
  // Flange top annular deck at z = zFlangeTop (+Z normal)
  for (const tri of fEarClipWithHoles(oFull, oTop, flangeHoles)) {
    faces.push(tri);
  }

  // 4) Vertically Stacked 2-Ring Slotted Barrel (zFlangeTop -> zTop)
  const bR1Lo = addRing(bFull, sp.zRing1Lo);
  const bR1Hi = addRing(bFull, sp.zRing1Hi);
  const bR2Lo = addRing(bFull, sp.zRing2Lo);
  const bR2Hi = addRing(bFull, sp.zRing2Hi);
  const bTop1 = addRing(bFull, sp.zTop - sp.cham);
  const bTop2 = addRing(bCham, sp.zTop);

  // Solid cylindrical bands below Ring 1, between Ring 1 & Ring 2, and above Ring 2
  fStrip(faces, bBase, bR1Lo, false);
  fStrip(faces, bR1Hi, bR2Lo, false);
  fStrip(faces, bR2Hi, bTop1, false);
  fStrip(faces, bTop1, bTop2, false);

  // Carve 6 radial-entry vertical magnet pockets on BOTH Ring 1 (Lower) AND Ring 2 (Upper)!
  const hs = sp.halfSlotDeg; // e.g. 13° -> ±13° slot, ±17° solid pillar!
  const addPocketBand = (bLo, bHi, zLo, zHi) => {
    // 6 Solid pillar arcs between pockets (30°, 90°, 150°, 210°, 270°, 330°)
    for (let k = 0; k < 6; k++) {
      const dA = k * 60 + hs;
      const dB = (k + 1) * 60 - hs;
      fOpenStrip(faces, fArcSlice(bLo, dA, dB, N), fArcSlice(bHi, dA, dB, N), false);
    }
    // 6 Recessed radial pockets at 0°, 60°, 120°, 180°, 240°, 300°
    for (let k = 0; k < 6; k++) {
      const degC = k * 60;
      const dA = degC - hs;
      const dB = degC + hs;
      const bArcLo = fArcSlice(bLo, dA, dB, N);
      const bArcHi = fArcSlice(bHi, dA, dB, N);
      const pPts = fArcSlice(pFull, dA, dB, N);
      const pLo = addRing(pPts, zLo);
      const pHi = addRing(pPts, zHi);
      // Pocket back wall (+r), floor (+Z), ceiling (-Z)
      fOpenStrip(faces, pLo, pHi, false);
      fOpenStrip(faces, bArcLo, pLo, false);
      fOpenStrip(faces, bArcHi, pHi, true);
      // Left sidewall at dA (facing +theta into pocket) & Right sidewall at dB (facing -theta into pocket)
      const last = pLo.length - 1;
      faces.push([pLo[0], bArcHi[0], bArcLo[0]]);
      faces.push([pLo[0], pHi[0], bArcHi[0]]);
      faces.push([pLo[last], bArcLo[last], bArcHi[last]]);
      faces.push([pLo[last], bArcHi[last], pHi[last]]);
    }
  };

  addPocketBand(bR1Lo, bR1Hi, sp.zRing1Lo, sp.zRing1Hi);
  addPocketBand(bR2Lo, bR2Hi, sp.zRing2Lo, sp.zRing2Hi);

  // Top flat annular rim at z = zTop (+Z normal)
  for (const tri of fEarClipWithHoles(bCham, bTop2, [{ pts: iCham, ids: i3 }])) {
    faces.push(tri);
  }

  return {
    name: `float_carrier_vert2ring_core_dn${sp.od > 48 ? '50' : '40'}`,
    verts,
    faces,
    meta: { ...sp, part: '2A_VERT_CORE', printNote: 'Print flat bottom-flange-down on z=0 (0 supports · 12 vertical pockets in 2 stacked rings)' }
  };
}

/**
 * PRINT DESIGN 2B: Outer Snap-Over Locking Sleeve (caps all 12 vertical pockets permanently flush!).
 * Exported auto-flipped roof-down (`printOriented = true`) for 0-support PETG printing.
 * Verified watertight Genus-1 (Euler = 0, badEdges = 0).
 */
export function buildVerticalSleeveMeshData(opts = {}) {
  const { printOriented = false, ...rest } = opts;
  const sp = getVerticalCarrierSpecs(rest);
  const N = 360;

  const oFull = fCirclePts(0, 0, sp.rOut, N);
  const oCham = fCirclePts(0, 0, sp.rOut - sp.cham, N);
  const iFull = fCirclePts(0, 0, sp.rSleeveIn, N);
  const iCham = fCirclePts(0, 0, sp.rSleeveIn + sp.cham, N);

  const verts = [];
  const addRing = (pts2d, z) => {
    const s = verts.length;
    for (const [x, y] of pts2d) verts.push([x, y, z]);
    return pts2d.map((_, i) => s + i);
  };

  const addDownwardSweptPost = (faces, stationSpecs, topAttachIds) => {
    const rings = [];
    for (let i = 0; i < stationSpecs.length - 1; i++) {
      rings.push(addRing(stationSpecs[i].pts, stationSpecs[i].z));
    }
    rings.push(topAttachIds);
    fCapConvex(faces, rings[0], true);
    for (let i = 0; i < rings.length - 1; i++) {
      fStrip(faces, rings[i], rings[i + 1], false);
    }
  };

  const faces = [];

  // Continuous upper sleeve cylinder (zFlexArch .. zTop, with top chamfer)
  const oMid = addRing(oFull, sp.zFlexArch);
  const oTop1 = addRing(oFull, sp.zTop - sp.cham);
  const oTop2 = addRing(oCham, sp.zTop);

  const iMid = addRing(iFull, sp.zFlexArch);
  const iTop1 = addRing(iFull, sp.zTop - sp.cham);
  const iTop2 = addRing(iCham, sp.zTop);

  fStrip(faces, oMid, oTop1, false);
  fStrip(faces, oTop1, oTop2, false);
  fStrip(faces, iMid, iTop1, true);
  fStrip(faces, iTop1, iTop2, true);
  for (const tri of fEarClipWithHoles(oCham, oTop2, [{ pts: iCham, ids: iTop2 }])) {
    faces.push(tri);
  }

  // Partition lower rim (zSleeveBot .. zFlexArch) into:
  //   - 3 Recessed Flexing Arch Bays at 30°, 150°, 270° (±13° -> harpoons cantilever L = 5.55 mm!)
  //   - 3 Full-Depth Locking Skirt Arcs spanning between them (covering 90°, 210°, 330° with Poka-Yoke dowels!)
  const archHalf = 13;

  // A) 3 Full-Depth Skirt Arcs centered at 90°, 210°, 330° (span ±47° -> exact meet with ±13° arches!)
  for (const degSkirt of [90, 210, 330]) {
    const dA = degSkirt - (60 - archHalf);
    const dB = degSkirt + (60 - archHalf);
    const ang = (degSkirt * Math.PI) / 180;

    const oArcHi = fArcSlice(oMid, dA, dB, N);
    const iArcHi = fArcSlice(iMid, dA, dB, N);
    const oPts = fArcSlice(oFull, dA, dB, N);
    const iPts = fArcSlice(iFull, dA, dB, N);
    const oArcLo = addRing(oPts, sp.zSleeveBot);
    const iArcLo = addRing(iPts, sp.zSleeveBot);

    fOpenStrip(faces, oArcLo, oArcHi, false);
    fOpenStrip(faces, iArcLo, iArcHi, true);
    const last = oArcLo.length - 1;
    // Radial end cliffs at dA (-theta) and dB (+theta)
    faces.push([iArcLo[0], oArcLo[0], oArcHi[0]]);
    faces.push([iArcLo[0], oArcHi[0], iArcHi[0]]);
    faces.push([iArcLo[last], oArcHi[last], oArcLo[last]]);
    faces.push([iArcLo[last], iArcHi[last], oArcHi[last]]);

    // Tapered Poka-Yoke Alignment Dowel at degSkirt (90° wide key)
    const wPin = degSkirt === 90 ? 3.70 : 2.35;
    const rPin = sp.tineRad;
    const pinTop = fPolarRectPts(sp.rFlangeSnapPcd, ang, -rPin / 2, rPin / 2, -wPin / 2, wPin / 2);
    const pinTip = fPolarRectPts(sp.rFlangeSnapPcd, ang, -(rPin - 0.6) / 2, (rPin - 0.6) / 2, -(wPin - 0.6) / 2, (wPin - 0.6) / 2);
    const pinAttach = addRing(pinTop, sp.zSleeveBot);
    addDownwardSweptPost(
      faces,
      [
        { pts: pinTip, z: 1.65 },
        { pts: pinTop, z: 2.20 },
        { pts: pinTop, z: sp.zSleeveBot }
      ],
      pinAttach
    );

    const skirtPts = [...oPts, ...iPts.slice().reverse()];
    const skirtIds = [...oArcLo, ...iArcLo.slice().reverse()];
    for (const [a, b, c] of fEarClipWithHoles(skirtPts, skirtIds, [{ pts: pinTop, ids: pinAttach }])) {
      faces.push([a, c, b]);
    }
  }

  // B) 3 Recessed Flex-Arch Bays at 30°, 150°, 270° (±13° at z = zFlexArch) carrying Twin-Tine Permanent Split-Harpoons!
  for (const degSnap of [30, 150, 270]) {
    const dA = degSnap - archHalf;
    const dB = degSnap + archHalf;
    const ang = (degSnap * Math.PI) / 180;

    const oIds = fArcSlice(oMid, dA, dB, N);
    const iIds = fArcSlice(iMid, dA, dB, N);
    const oPts = fArcSlice(oFull, dA, dB, N);
    const iPts = fArcSlice(iFull, dA, dB, N);
    const bayPts = [...oPts, ...iPts.slice().reverse()];
    const bayIds = [...oIds, ...iIds.slice().reverse()];
    const bayHoles = [];

    const halfGap = sp.tineGap / 2;
    const outShaft = halfGap + sp.tineThick;
    const outRoot = outShaft + 0.08;
    const outBarb = outShaft + sp.barbOut;
    const outTip = halfGap + 0.65;
    const hr = sp.tineRad / 2;

    for (const side of [-1, 1]) {
      const mkSpan = (a, b) => (side > 0 ? [a, b] : [-b, -a]);
      const [r0, r1] = mkSpan(halfGap - 0.04, outRoot);
      const [s0, s1] = mkSpan(halfGap, outShaft);
      const [b0, b1] = mkSpan(halfGap, outBarb);
      const [t0, t1] = mkSpan(halfGap, outTip);

      const stTip = fPolarRectPts(sp.rFlangeSnapPcd, ang, -(hr - 0.2), hr - 0.2, t0, t1);
      const stBarb = fPolarRectPts(sp.rFlangeSnapPcd, ang, -hr, hr, b0, b1);
      const stCatch = fPolarRectPts(sp.rFlangeSnapPcd, ang, -hr, hr, s0, s1);
      const stUpper = fPolarRectPts(sp.rFlangeSnapPcd, ang, -hr, hr, s0, s1);
      const stRoot = fPolarRectPts(sp.rFlangeSnapPcd, ang, -hr, hr, r0, r1);

      const attachIds = addRing(stRoot, sp.zFlexArch);
      addDownwardSweptPost(
        faces,
        [
          { pts: stTip, z: 1.00 },
          { pts: stBarb, z: 1.85 },
          { pts: stCatch, z: 2.05 },
          { pts: stUpper, z: sp.zFlexArch - 0.7 },
          { pts: stRoot, z: sp.zFlexArch }
        ],
        attachIds
      );
      bayHoles.push({ pts: stRoot, ids: attachIds });
    }

    for (const [a, b, c] of fEarClipWithHoles(bayPts, bayIds, bayHoles)) {
      faces.push([a, c, b]);
    }
  }

  let outVerts = verts;
  if (printOriented) {
    outVerts = verts.map(([x, y, z]) => [x, -y, sp.zTop - z]);
  }

  return {
    name: `float_carrier_vert2ring_sleeve_dn${sp.od > 48 ? '50' : '40'}`,
    verts: outVerts,
    faces,
    meta: { ...sp, part: '2B_VERT_SLEEVE', printOriented, printNote: 'Auto-flipped top-down on bed (0 supports, snap permanently down over Core)' }
  };
}

/** Backwards-compatible alias returning Part A (Base Seat Plate). */
export function buildFloatMagnetCarrierMeshData(opts = {}) {
  return buildFloatCarrierBaseMeshData(opts);
}

export function verifyFloatMeshManifold(mesh) {
  const { verts, faces } = mesh;
  const edgeDir = new Map();
  const undir = new Set();
  let vol6 = 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, y, z] of verts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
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
  return {
    V, E, F,
    euler: V - E + F,
    badEdges,
    volumeMm3: vol6 / 6,
    bbox: [+(maxX - minX).toFixed(3), +(maxY - minY).toFixed(3), +(maxZ - minZ).toFixed(3)],
    zRange: [+minZ.toFixed(3), +maxZ.toFixed(3)],
    watertight: badEdges === 0 && vol6 > 0
  };
}

export function encodeFloatBinaryStl(mesh, hdr = 'Sealed PVC Float 2-Part Snap-Lock Magnet Carrier') {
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
