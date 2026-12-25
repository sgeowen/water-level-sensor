/**
 * High-Fidelity Procedural AS/NZS 1477 Pressure PVC Materials, PBR Textures &
 * Bevelled / Revolved Lathe Fitting Geometry Builders for mount-cad.html.
 * Zero external image assets — 100% procedural CanvasTexture + Three.js geometry.
 */

import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

/**
 * AS/NZS 1477 Pressure PVC-U extruded pipe texture with satin sheen bands
 * and crisp blue industrial ink specification stenciling.
 */
export function createPvcStencilTexture(dnLabel, odMm, pn = 'PN18', repeatY = 1) {
  const { c, ctx } = makeCanvas(512, 512);

  // Authentic Australian pressure PVC-U warm-cool light grey base
  ctx.fillStyle = '#d3dae2';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle longitudinal extrusion sheen streaks
  for (let x = 0; x < 512; x += 6) {
    const v = Math.sin(x * 0.21) * 0.5 + Math.cos(x * 0.53) * 0.5;
    ctx.fillStyle = v > 0
      ? `rgba(255,255,255,${(v * 0.055).toFixed(3)})`
      : `rgba(15,23,42,${(-v * 0.032).toFixed(3)})`;
    ctx.fillRect(x, 0, 4, 512);
  }

  // Micro satin surface variation
  for (let i = 0; i < 650; i++) {
    const x = (i * 41) % 512;
    const y = (i * 97) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(30,41,59,0.025)';
    ctx.fillRect(x, y, 2, 18);
  }

  // Crisp blue ink pipe specification stripe printed along the pipe shaft
  ctx.save();
  ctx.translate(148, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(29, 78, 216, 0.78)';
  ctx.font = 'bold 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`AS/NZS 1477  ${dnLabel}  ${pn}  uPVC  OD ${odMm}mm  W`, 0, 6);
  ctx.restore();

  // Secondary subtle watermark line on opposite quadrant
  ctx.save();
  ctx.translate(404, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(30, 58, 138, 0.42)';
  ctx.font = 'bold 14px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`DRINKING WATER  ${dnLabel}  ${pn}  CLASS 18`, 0, 5);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Fine satin injection-moulding micro-grain bump map for PVC fittings. */
export function createMouldedPvcBumpTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 53) % 256;
    const y = (i * 101) % 256;
    const v = 112 + ((i * 29) % 34);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/** Crisp moulded PVC buttress thread bump map for barrel unions & bulkheads. */
export function createUnionThreadBumpTexture(rows = 14) {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#404040';
  ctx.fillRect(0, 0, 256, 256);
  const pitch = 256 / rows;
  for (let i = -2; i <= rows + 2; i++) {
    const y = i * pitch;
    const g = ctx.createLinearGradient(0, y, 0, y + pitch);
    g.addColorStop(0.0, '#101010');
    g.addColorStop(0.28, '#c8c8c8');
    g.addColorStop(0.45, '#ffffff');
    g.addColorStop(0.75, '#686868');
    g.addColorStop(1.0, '#101010');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + pitch * 0.25);
    ctx.lineTo(256, y + pitch * 1.25);
    ctx.lineTo(0, y + pitch);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Subtle matte EPDM rubber grain bump map for gaskets, O-rings & PG7 glands. */
export function createRubberBumpTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const x = (i * 31) % 128;
    const y = (i * 67) % 128;
    const v = 90 + ((i * 17) % 68);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Create a closed revolved solid (with cutaway flat cross-section end caps!)
 * from a 2D cross-section polygon of [r, y] points ordered CCW in the (r, y) plane.
 * Angles match makeArcTubeGeo (startDeg, spanDeg in XY -> rotated to XZ around +Y).
 */
export function makeLatheArcGeo(profilePts, startDeg, spanDeg, segs = 64) {
  const isFull = spanDeg >= 359.5;
  const a0 = THREE.MathUtils.degToRad(startDeg);
  const sp = isFull ? Math.PI * 2 : THREE.MathUtils.degToRad(Math.max(15, Math.min(359, spanDeg)));
  const nPhi = isFull ? segs : Math.max(8, Math.round((segs * sp) / (Math.PI * 2)));
  const nP = profilePts.length;

  const pos = [];
  const uvs = [];
  const indices = [];

  // Revolved surface vertices
  for (let ip = 0; ip <= nPhi; ip++) {
    const u = ip / nPhi;
    const phi = a0 + u * sp;
    const cp = Math.cos(phi);
    const sphi = Math.sin(phi);
    for (let j = 0; j < nP; j++) {
      const [r, y] = profilePts[j];
      pos.push(r * cp, y, -r * sphi);
      uvs.push(u, j / nP);
    }
  }

  for (let ip = 0; ip < nPhi; ip++) {
    for (let j = 0; j < nP; j++) {
      const jn = (j + 1) % nP;
      const i00 = ip * nP + j;
      const i10 = (ip + 1) * nP + j;
      const i11 = (ip + 1) * nP + jn;
      const i01 = ip * nP + jn;
      indices.push(i00, i10, i11, i00, i11, i01);
    }
  }

  // Flat section end caps when cutaway is active (so walls look solid, never paper-thin!)
  if (!isFull && nP >= 3) {
    const shape = new THREE.Shape(profilePts.map(([r, y]) => new THREE.Vector2(r, y)));
    const capGeo = new THREE.ShapeGeometry(shape);
    const capPos = capGeo.attributes.position;
    const capIdx = capGeo.index;

    const addEndCap = (phi, flipWinding) => {
      const base = pos.length / 3;
      const cp = Math.cos(phi);
      const sphi = Math.sin(phi);
      for (let k = 0; k < capPos.count; k++) {
        const r = capPos.getX(k);
        const y = capPos.getY(k);
        pos.push(r * cp, y, -r * sphi);
        uvs.push(0.5, 0.5);
      }
      if (capIdx) {
        for (let k = 0; k < capIdx.count; k += 3) {
          const a = base + capIdx.getX(k);
          const b = base + capIdx.getX(k + 1);
          const c = base + capIdx.getX(k + 2);
          if (flipWinding) indices.push(a, c, b);
          else indices.push(a, b, c);
        }
      }
    };
    addEndCap(a0, true);
    addEndCap(a0 + sp, false);
    capGeo.dispose();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Bevelled extruded annular tube (gives crisp studio specular highlights on cut edges!).
 */
export function makeBeveledArcTubeGeo(rIn, rOut, len, startDeg, spanDeg, segs = 64, bevel = 0.45) {
  const b = Math.min(bevel, (rOut - rIn) * 0.25, len * 0.15);
  const effLen = Math.max(0.5, len - 2 * b);
  if (spanDeg >= 359.5) {
    const s = new THREE.Shape();
    s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: effLen,
      curveSegments: segs,
      bevelEnabled: b > 0.05,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, b, 0);
    g.computeVertexNormals();
    return g;
  }
  const a0 = THREE.MathUtils.degToRad(startDeg);
  const sp = THREE.MathUtils.degToRad(Math.max(15, Math.min(359, spanDeg)));
  const s = new THREE.Shape();
  s.moveTo(rIn * Math.cos(a0), rIn * Math.sin(a0));
  s.absarc(0, 0, rIn, a0, a0 + sp, false);
  s.lineTo(rOut * Math.cos(a0 + sp), rOut * Math.sin(a0 + sp));
  s.absarc(0, 0, rOut, a0 + sp, a0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: effLen,
    curveSegments: segs,
    bevelEnabled: b > 0.05,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  g.computeVertexNormals();
  return g;
}

/**
 * Outer cylindrical sleeve strictly for UV-mapped AS/NZS 1477 blue ink pipe stenciling!
 * Wraps seamlessly onto CylinderGeometry(rOut + 0.06) matching the exact cutaway angle.
 */
export function makePipeStencilOverlayGeo(rOut, len, startDeg, spanDeg, segs = 64) {
  const thetaLen = THREE.MathUtils.degToRad(Math.max(15, Math.min(360, spanDeg)));
  // CylinderGeometry theta=0 is +Z, advancing CCW toward +X; XY angle phi=0 is +X, CCW toward -Z
  const thetaStart = Math.PI / 2 + THREE.MathUtils.degToRad(startDeg);
  const g = new THREE.CylinderGeometry(rOut + 0.06, rOut + 0.06, len, segs, 1, true, thetaStart, thetaLen);
  g.translate(0, len / 2, 0);
  return g;
}
