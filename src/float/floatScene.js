/**
 * Three.js 3D CAD & Magnetic Field Scene — Unified Tall 9-Deck Sealed PVC Float Studio.
 *
 * Highlights:
 *  - 100% WYSIWYG Hardened 12-Part Tall 9-Deck Snap-Stack Carrier built directly from the
 *    verified watertight manifold meshes in tallCarrierStl.js (zero visual/STL discrepancy!).
 *  - True 3xM2 Brass Rod Triangular Truss (9.5 mm PCD) + 2x20 mm Nylon Spacers + Middle Washers
 *    + Centered Vertical MKA-14103 Glass Reeds inside DN15 PVC (replaces green PCB strip!).
 *  - 3D RK4 Log-Colored Magnetic Streamlines + Directional Flux Arrows + 3D B_y(y) Profile Ribbon.
 *  - Live Three.js Local Section Cutaway Planes (Snap Cut 30°, Turret Cut 0°, Horizontal Slice)
 *    + Layer Solo Inspector + Auto-Bob Float Travel + Smooth Camera Presets.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { floatState, floatCtx, floatCamLerp } from './floatState.js';
import {
  AS1477,
  FLOAT_ARCHS,
  evaluateFloatAudit,
  getFloatMagnetArray,
  computeEffectiveReedFieldMt,
  computeRingMagneticFieldMt,
  traceStreamlines3D
} from './floatPhysics.js';
import {
  TALL_TAPER,
  TALL_SPECS,
  TALL_CONST,
  buildTallPartMeshData,
  verifyTallMeshManifold
} from './tallCarrierStl.js';

const LAYER_COLS = [
  0x38bdf8, 0xf97316, 0x22c55e, 0xa855f7, 0xeab308,
  0xec4899, 0x14b8a6, 0xef4444, 0x6366f1
];
const PART_COLS = {
  base_1mm: 0x38bdf8,
  deck_1mm: 0x6366f1,
  deck_2mm: 0x22c55e,
  deck_4mm: 0xf59e0b,
  deck_5mm: 0xec4899,
  top_lid: 0xf1f5f9,
  stop_clip: 0xfbbf24
};

const _meshGeoCache = new Map();

/** Convert pure-JS watertight { verts, faces } (Z-up) into crisp Y-up Three.js BufferGeometry. */
function getTallPartGeometry(size, partKey) {
  const k = `${size}:${partKey}`;
  if (_meshGeoCache.has(k)) return _meshGeoCache.get(k);
  const data = buildTallPartMeshData(size, partKey);
  const stats = verifyTallMeshManifold(data);

  // Build flat-faceted non-indexed BufferGeometry in Y-up: (x, y, z)_print -> (x, z, -y)_scene
  const pos = new Float32Array(data.faces.length * 9);
  let p = 0;
  for (let i = 0; i < data.faces.length; i++) {
    const [a, b, c] = data.faces[i];
    const va = data.verts[a];
    const vb = data.verts[b];
    const vc = data.verts[c];
    pos[p++] = va[0]; pos[p++] = va[2]; pos[p++] = -va[1];
    pos[p++] = vb[0]; pos[p++] = vb[2]; pos[p++] = -vb[1];
    pos[p++] = vc[0]; pos[p++] = vc[2]; pos[p++] = -vc[1];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const entry = { geo, cm3: stats.volumeCm3, massG: stats.massPetgG };
  _meshGeoCache.set(k, entry);
  return entry;
}

function makeDeckLabelTexture(txt) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(7, 11, 19, 0.65)';
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, 64, 67);
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = 4;
  return t;
}

/** Log-scale flux magnitude color ramp (0.4 mT blue -> 2.2 mT emerald -> 10+ mT red). */
function fluxColor(bMt, targetCol) {
  const t = Math.max(0, Math.min(1, (Math.log10(Math.max(0.25, bMt)) - Math.log10(0.35)) / (Math.log10(12) - Math.log10(0.35))));
  if (t < 0.33) {
    const u = t / 0.33;
    targetCol.setRGB(0.10 + 0.12 * u, 0.35 + 0.48 * u, 0.92 + 0.06 * u);
  } else if (t < 0.65) {
    const u = (t - 0.33) / 0.32;
    targetCol.setRGB(0.22 - 0.08 * u, 0.83 + 0.05 * u, 0.98 - 0.42 * u);
  } else if (t < 0.85) {
    const u = (t - 0.65) / 0.20;
    targetCol.setRGB(0.14 + 0.84 * u, 0.88 - 0.14 * u, 0.56 - 0.44 * u);
  } else {
    const u = (t - 0.85) / 0.15;
    targetCol.setRGB(0.98, 0.74 - 0.46 * u, 0.12 + 0.12 * u);
  }
  return targetCol;
}

function disposeGroup(grp) {
  while (grp.children.length > 0) {
    const ch = grp.children[0];
    grp.remove(ch);
    ch.traverse((o) => {
      if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose();
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if (m.map) m.map.dispose();
          m.dispose();
        });
      }
    });
  }
}

function makeArcTubeGeo(rIn, rOut, len, startDeg, spanDeg, segs = 48) {
  const a0 = THREE.MathUtils.degToRad(startDeg);
  const sp = THREE.MathUtils.degToRad(Math.max(20, Math.min(359.5, spanDeg)));
  const s = new THREE.Shape();
  s.moveTo(rIn * Math.cos(a0), rIn * Math.sin(a0));
  s.absarc(0, 0, rIn, a0, a0 + sp, false);
  s.lineTo(rOut * Math.cos(a0 + sp), rOut * Math.sin(a0 + sp));
  s.absarc(0, 0, rOut, a0 + sp, a0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: segs });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -len / 2, 0);
  g.computeVertexNormals();
  return g;
}

function makeMagnetDiscMesh(dMag, tMag, clippingPlanes) {
  const g = new THREE.Group();
  const r = dMag / 2;
  const bh = Math.min(0.36, tMag * 0.28);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, tMag, 24),
    new THREE.MeshStandardMaterial({ color: 0xd8dee9, metalness: 0.88, roughness: 0.22, clippingPlanes })
  );
  body.castShadow = true;
  g.add(body);

  const mkBand = (col, y) => {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(r + 0.04, r + 0.04, bh, 24),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.2, clippingPlanes })
    );
    b.position.y = y;
    b.userData.isPole = true;
    g.add(b);
  };
  mkBand(0xef4444, tMag / 2 - bh / 2);  // North = Red (+Y)
  mkBand(0x3b82f6, -tMag / 2 + bh / 2); // South = Blue (-Y)
  return g;
}

function getDeckColor(idx, ptype) {
  if (floatState.paletteMode === 'layers') {
    if (ptype === 'top_lid') return PART_COLS.top_lid;
    if (ptype === 'stop_clip') return PART_COLS.stop_clip;
    return LAYER_COLS[idx % LAYER_COLS.length];
  }
  return PART_COLS[ptype] || 0x38bdf8;
}

// ===========================================================================
// Initialize WebGL Renderer, Lights, Clipping Plane & Hierarchy
// ===========================================================================
export function initFloatScene(container) {
  const w = Math.max(container.clientWidth, 320);
  const h = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b13);

  const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 2400);
  camera.position.set(132, 72, 152);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 18;
  controls.maxDistance = 540;
  controls.target.set(0, 0, 0);
  controls.addEventListener('change', () => { floatCtx.needsRender = true; });
  controls.addEventListener('start', () => { floatCamLerp.active = false; });

  // Studio 3-Point PBR Lighting
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.90));
  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(125, 190, 145);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { near: 20, far: 520, left: -145, right: 145, top: 145, bottom: -145 });
  key.shadow.bias = -0.0005;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x7dd3fc, 0.65);
  fill.position.set(-140, 45, -100);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xfde68a, 0.45);
  rim.position.set(0, -135, 85);
  scene.add(rim);

  const grid = new THREE.GridHelper(280, 28, 0x1e3a5f, 0x111c30);
  grid.position.y = -135;
  scene.add(grid);

  const rootGroup = new THREE.Group();
  const floatGroup = new THREE.Group();
  const carrierGroup = new THREE.Group();
  const pvcGroup = new THREE.Group();
  const fieldGroup = new THREE.Group();
  const ribbonGroup = new THREE.Group();
  const waterGroup = new THREE.Group();
  const coreGroup = new THREE.Group();
  const shroudGroup = new THREE.Group();

  floatGroup.add(carrierGroup, pvcGroup, fieldGroup, ribbonGroup);
  rootGroup.add(floatGroup, coreGroup, waterGroup, shroudGroup);
  scene.add(rootGroup);

  floatCtx.scene = scene;
  floatCtx.camera = camera;
  floatCtx.renderer = renderer;
  floatCtx.controls = controls;
  floatCtx.rootGroup = rootGroup;
  floatCtx.floatGroup = floatGroup;
  floatCtx.carrierGroup = carrierGroup;
  floatCtx.pvcGroup = pvcGroup;
  floatCtx.fieldGroup = fieldGroup;
  floatCtx.ribbonGroup = ribbonGroup;
  floatCtx.waterGroup = waterGroup;
  floatCtx.coreGroup = coreGroup;
  floatCtx.shroudGroup = shroudGroup;
  floatCtx.clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  floatCtx.clipPlanes = [];

  window.addEventListener('resize', () => {
    const nw = Math.max(container.clientWidth, 320);
    const nh = Math.max(container.clientHeight, 320);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
    floatCtx.needsRender = true;
  });

  rebuildFloatScene();
}

// ===========================================================================
// Build 1: Hardened 12-Part Tall 9-Deck Carrier OR Comparison Ring Array
// ===========================================================================
function buildCarrierAssembly() {
  disposeGroup(floatCtx.carrierGroup);
  floatCtx.decks = [];
  floatCtx.lidObj = null;
  floatCtx.clips = [];

  const arch = FLOAT_ARCHS[floatState.archId] || FLOAT_ARCHS.pontoon_dn50;
  const isTall = floatState.magOrient === 'tapered' && (arch.id === 'pontoon_dn50' || arch.id === 'compact_dn40');
  const clippingPlanes = floatCtx.clipPlanes;

  if (!isTall) {
    // Comparison mode: render clean ring magnets + simple translucent PETG seat ring
    const arr = getFloatMagnetArray(floatState);
    const rIn = arch.innerTubeOd / 2 + 0.15;
    const rOut = arch.outerId / 2 - 0.15;
    if (rOut - rIn > 2) {
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8, roughness: 0.4, metalness: 0.1, transparent: true, opacity: 0.42, clippingPlanes
      });
      const ringGeo = makeArcTubeGeo(rIn, rOut, 16, 0, 359.5, 48);
      floatCtx.carrierGroup.add(new THREE.Mesh(ringGeo, ringMat));
    }
    for (const ring of arr.rings) {
      const stepDeg = 360 / ring.count;
      const dM = ring.diaMm ?? arr.mag.diaMm;
      const tM = ring.thickMm ?? arr.mag.thickMm;
      for (let j = 0; j < ring.count; j++) {
        const a = THREE.MathUtils.degToRad(ring.phaseDeg + j * stepDeg);
        const mm = makeMagnetDiscMesh(dM, tM, clippingPlanes);
        mm.position.set(ring.radiusMm * Math.cos(a), ring.y0Mm, -ring.radiusMm * Math.sin(a));
        if (ring.alphaDeg !== 0) {
          mm.rotation.order = 'YXZ';
          mm.rotation.y = a;
          mm.rotation.z = THREE.MathUtils.degToRad(ring.alphaDeg);
        }
        floatCtx.carrierGroup.add(mm);
      }
    }
    return;
  }

  // HARDENED 12-PART TALL 9-DECK POKA-YOKE SNAP-STACK (100% WYSIWYG STL MESHES!)
  const sz = arch.id === 'pontoon_dn50' ? 'DN50' : 'DN40';
  const sp = TALL_SPECS[sz];
  const C = TALL_CONST;
  const rMag = (sp.rIn + sp.rOut) / 2;
  const totalH = C.baseH + 8 * sp.stepY + C.lidH;
  const y0 = -totalH / 2;
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x0b1120, transparent: true, opacity: 0.44, clippingPlanes });

  for (let i = 0; i < 9; i++) {
    const tMag = TALL_TAPER[i];
    const hD = i === 0 ? C.baseH : sp.stepY;
    const baseY = y0 + (i === 0 ? 0 : C.baseH + (i - 1) * sp.stepY);
    const ptype = i === 0 ? 'base_1mm' : `deck_${tMag}mm`;
    const lbl = i === 0 ? 'B1' : String(tMag);
    const rotY = THREE.MathUtils.degToRad(i * 60);

    const grp = new THREE.Group();
    grp.position.y = baseY;
    grp.rotation.y = rotY;

    const partEntry = getTallPartGeometry(sz, ptype);
    const mat = new THREE.MeshStandardMaterial({
      color: getDeckColor(i, ptype),
      roughness: 0.36,
      metalness: 0.08,
      side: THREE.DoubleSide,
      clippingPlanes,
      clipShadows: true
    });
    const mesh = new THREE.Mesh(partEntry.geo, mat);
    mesh.userData.sharedGeo = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);

    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(partEntry.geo, 30), edgeMat);
    edges.visible = floatState.showEdges;
    mesh.add(edges);

    // Index badge on solid 60° magnet-cap pad
    const szLbl = sz === 'DN40' ? 4.4 : 5.6;
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(szLbl, szLbl),
      new THREE.MeshBasicMaterial({ map: makeDeckLabelTexture(lbl), transparent: true, depthWrite: false, clippingPlanes })
    );
    const la = THREE.MathUtils.degToRad(60);
    badge.position.set(rMag * Math.cos(la), C.ringH + 0.06, -rMag * Math.sin(la));
    badge.rotation.x = -Math.PI / 2;
    grp.add(badge);

    // 3x N35 Disc Magnets seated inside blind pockets (0°, 120°, 240°)
    const mGrp = new THREE.Group();
    const magY = hD - tMag / 2 - C.zClear / 2;
    for (const deg of [0, 120, 240]) {
      const a = THREE.MathUtils.degToRad(deg);
      const mm = makeMagnetDiscMesh(sp.dMag, tMag, clippingPlanes);
      mm.position.set(rMag * Math.cos(a), magY, -rMag * Math.sin(a));
      mGrp.add(mm);
    }
    grp.add(mGrp);
    floatCtx.carrierGroup.add(grp);

    floatCtx.decks.push({
      key: `deck${i}`, idx: i, lbl, ptype, grp, mat, edges: [edges], mGrp,
      baseY, hD, tMag, cm3: partEntry.cm3, massG: partEntry.massG
    });
  }

  // Top Lock Lid (rotY = 9 * 60° = 540° -> catches lock cleanly onto Deck 8's barbs!)
  const lidY = y0 + C.baseH + 8 * sp.stepY;
  const lidGrp = new THREE.Group();
  lidGrp.position.y = lidY;
  lidGrp.rotation.y = THREE.MathUtils.degToRad(540);
  const lidEntry = getTallPartGeometry(sz, 'top_lid');
  const lidMat = new THREE.MeshStandardMaterial({
    color: getDeckColor(9, 'top_lid'),
    roughness: 0.34,
    metalness: 0.08,
    side: THREE.DoubleSide,
    clippingPlanes,
    clipShadows: true
  });
  const lidMesh = new THREE.Mesh(lidEntry.geo, lidMat);
  lidMesh.userData.sharedGeo = true;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidGrp.add(lidMesh);

  const lidEdge = new THREE.LineSegments(new THREE.EdgesGeometry(lidEntry.geo, 30), edgeMat);
  lidEdge.visible = floatState.showEdges;
  lidMesh.add(lidEdge);

  const lsz = sz === 'DN40' ? 4.4 : 5.6;
  const lBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(lsz, lsz),
    new THREE.MeshBasicMaterial({ map: makeDeckLabelTexture('L'), transparent: true, depthWrite: false, clippingPlanes })
  );
  const la = THREE.MathUtils.degToRad(60);
  lBadge.position.set(rMag * Math.cos(la), C.ringH + 0.06, -rMag * Math.sin(la));
  lBadge.rotation.x = -Math.PI / 2;
  lidGrp.add(lBadge);
  floatCtx.carrierGroup.add(lidGrp);
  floatCtx.lidObj = {
    key: 'lid', grp: lidGrp, mat: lidMat, edges: [lidEdge],
    baseY: lidY, ptype: 'top_lid', cm3: lidEntry.cm3, massG: lidEntry.massG
  };

  // 2x C-Shaped PVC Stop Clips
  const clipEntry = getTallPartGeometry(sz, 'stop_clip');
  const clipMat = new THREE.MeshStandardMaterial({
    color: getDeckColor(10, 'stop_clip'),
    roughness: 0.35,
    metalness: 0.10,
    side: THREE.DoubleSide,
    clippingPlanes,
    clipShadows: true
  });
  for (const cp of [
    { key: 'clip_bot', y: y0 - C.stopClipH - 0.5 },
    { key: 'clip_top', y: lidY + C.lidH + 0.5 }
  ]) {
    const cg = new THREE.Group();
    cg.position.y = cp.y;
    const cm = new THREE.Mesh(clipEntry.geo, clipMat);
    cm.userData.sharedGeo = true;
    cm.castShadow = true;
    cg.add(cm);
    const ce = new THREE.LineSegments(new THREE.EdgesGeometry(clipEntry.geo, 30), edgeMat);
    ce.visible = floatState.showEdges;
    cm.add(ce);
    floatCtx.carrierGroup.add(cg);
    floatCtx.clips.push({
      key: cp.key, grp: cg, mat: clipMat, edges: [ce],
      baseY: cp.y, ptype: 'stop_clip', cm3: clipEntry.cm3, massG: clipEntry.massG
    });
  }
}

// ===========================================================================
// Build 2: Cutaway Sealed AS/NZS 1477 PVC Pontoon / Foam Collar + Shroud
// ===========================================================================
function buildPvcPontoonAndWater() {
  disposeGroup(floatCtx.pvcGroup);
  disposeGroup(floatCtx.waterGroup);
  disposeGroup(floatCtx.shroudGroup);
  floatCtx.pvcParts = {};

  const arch = FLOAT_ARCHS[floatState.archId] || FLOAT_ARCHS.pontoon_dn50;
  const len = floatState.lengthMm;
  const clippingPlanes = floatCtx.clipPlanes;
  const cutSpan = 360 - floatState.cutawayDeg;
  const a0 = 90 + floatState.cutawayDeg / 2;

  const mkPvcMat = (op, hex = 0xe2e8f0) => new THREE.MeshStandardMaterial({
    color: hex, roughness: 0.34, metalness: 0.05, transparent: true, opacity: op,
    side: THREE.DoubleSide, depthWrite: false, clippingPlanes
  });
  const peMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.36, clippingPlanes });

  if (arch.id === 'foam_collar') {
    const coreGeo = makeArcTubeGeo(arch.innerTubeId / 2, arch.innerTubeOd / 2, len + 26, a0, cutSpan);
    const cm = new THREE.Mesh(coreGeo, mkPvcMat(0.32));
    cm.add(new THREE.LineSegments(new THREE.EdgesGeometry(coreGeo, 35), peMat));
    floatCtx.pvcGroup.add(cm);

    const fGeo = makeArcTubeGeo(arch.innerTubeOd / 2 + 0.1, arch.outerOd / 2, Math.max(40, len - 10), a0, cutSpan);
    const fm = new THREE.Mesh(fGeo, mkPvcMat(0.45, 0x38bdf8));
    fm.add(new THREE.LineSegments(new THREE.EdgesGeometry(fGeo, 35), peMat));
    floatCtx.pvcGroup.add(fm);
  } else if (arch.id === 'pdf_as_drawn') {
    const coreGeo = makeArcTubeGeo(arch.innerTubeId / 2, arch.innerTubeOd / 2, len, a0, cutSpan);
    const cm = new THREE.Mesh(coreGeo, mkPvcMat(0.35, 0xfca5a5));
    cm.add(new THREE.LineSegments(new THREE.EdgesGeometry(coreGeo, 35), peMat));
    floatCtx.pvcGroup.add(cm);
  } else {
    const sock = arch.id === 'pontoon_dn50' ? 28 : 24;
    const outerGeo = makeArcTubeGeo(arch.outerId / 2, arch.outerOd / 2, len, a0, cutSpan);
    const og = new THREE.Group();
    const om = new THREE.Mesh(outerGeo, mkPvcMat(0.22));
    om.add(new THREE.LineSegments(new THREE.EdgesGeometry(outerGeo, 35), peMat));
    og.add(om);
    floatCtx.pvcGroup.add(og);
    floatCtx.pvcParts.outer = og;

    const innerGeo = makeArcTubeGeo(arch.innerTubeId / 2, arch.innerTubeOd / 2, len + sock * 1.15, a0 - 6, Math.min(358, cutSpan + 12));
    const ig = new THREE.Group();
    const im = new THREE.Mesh(innerGeo, mkPvcMat(0.28));
    im.add(new THREE.LineSegments(new THREE.EdgesGeometry(innerGeo, 35), peMat));
    ig.add(im);
    floatCtx.pvcGroup.add(ig);
    floatCtx.pvcParts.inner = ig;

    for (const dir of [-1, 1]) {
      const cg = new THREE.Group();
      const yB = dir * (len / 2);
      const capGeo = makeArcTubeGeo(arch.innerTubeOd / 2, arch.collarOd / 2, 14, a0, cutSpan);
      const cm = new THREE.Mesh(capGeo, mkPvcMat(0.32));
      cm.position.y = dir * 3;
      cm.add(new THREE.LineSegments(new THREE.EdgesGeometry(capGeo, 35), peMat));
      cg.add(cm);
      cg.position.y = yB;
      cg.userData.baseY = yB;
      floatCtx.pvcGroup.add(cg);
      floatCtx.pvcParts[dir > 0 ? 'topCap' : 'botCap'] = cg;
    }
  }

  // Translucent Tank Waterline Plane
  const wDisk = new THREE.Mesh(
    new THREE.RingGeometry(11.0, 95, 48),
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.16,
      side: THREE.DoubleSide, depthWrite: false
    })
  );
  wDisk.rotation.x = -Math.PI / 2;
  floatCtx.waterGroup.add(wDisk);

  // Optional Outer Perforated Shroud (65 mm or 80 mm)
  if (floatState.shroud !== 'none') {
    const shId = floatState.shroud === '65' ? 68.0 : 82.0;
    const shOd = shId + 6.0;
    const shGeo = makeArcTubeGeo(shId / 2, shOd / 2, 290, 125, 195);
    const shMesh = new THREE.Mesh(
      shGeo,
      new THREE.MeshStandardMaterial({
        color: 0x64748b, roughness: 0.55, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false
      })
    );
    floatCtx.shroudGroup.add(shMesh);
  }
}

// ===========================================================================
// Build 3: True 3xM2 Brass Rod Triangular Truss + 2x20 mm Nylon Spacers + Reeds
// ===========================================================================
function buildCore3xM2() {
  disposeGroup(floatCtx.coreGroup);
  floatCtx.reedNodes = [];

  const colH = 340;
  const pitch = Math.max(10, Math.min(65, Number(floatState.reedPitchMm) || 45.0));

  // Cutaway Stationary DN15 Pressure PVC Pipe (21.3 OD / 17.0 ID)
  const dn15Geo = makeArcTubeGeo(AS1477.dn15.id / 2, AS1477.dn15.od / 2, colH, 120, 210, 32);
  const dn15Mesh = new THREE.Mesh(
    dn15Geo,
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8, roughness: 0.42, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false
    })
  );
  floatCtx.coreGroup.add(dn15Mesh);

  // 3 x M2 Brass Threaded Rods on 9.5 mm Pitch Circle (90° GND, 210° ODD, 330° EVEN)
  const pcdR = 4.75;
  const rodCols = [0xd4a93a, 0xe2b84a, 0xc99c2e];
  const rodAngles = [90, 210, 330];
  const rodGeo = new THREE.CylinderGeometry(1.0, 1.0, colH, 12);
  const rodXZ = [];

  for (let i = 0; i < 3; i++) {
    const a = THREE.MathUtils.degToRad(rodAngles[i]);
    const rx = pcdR * Math.cos(a);
    const rz = -pcdR * Math.sin(a);
    rodXZ.push({ x: rx, z: rz });
    const rm = new THREE.Mesh(
      rodGeo,
      new THREE.MeshStandardMaterial({ color: rodCols[i], metalness: 0.85, roughness: 0.28 })
    );
    rm.position.set(rx, 0, rz);
    floatCtx.coreGroup.add(rm);
  }

  // Build Centered Vertical Glass Reed Switches + 2x20 mm Translucent Nylon Spacers + Middle M2 Washer!
  const kMax = Math.ceil((colH / 2 - 14) / pitch);
  const glassGeo = new THREE.CylinderGeometry(1.0, 1.0, 14.0, 14);
  const bladeGeo = new THREE.BoxGeometry(0.32, 10.0, 0.55);
  const haloGeo = new THREE.CylinderGeometry(2.8, 2.8, 17.5, 16);
  const nutGeo = new THREE.CylinderGeometry(2.3, 2.3, 1.6, 6);
  const washerGeo = new THREE.CylinderGeometry(2.5, 2.5, 0.45, 16);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe5c158, metalness: 0.86, roughness: 0.26 });
  const nylonMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc, roughness: 0.42, metalness: 0.02, transparent: true, opacity: 0.82
  });

  // Compute exact spacer length between consecutive nodes on Rod 1 (GND)
  // At 45 mm default: two 20.0 mm AliExpress nylon spacers separated by one M2 washer!
  const clearGap = Math.max(4.0, pitch - 4.6);
  const useTwoSpacers = clearGap >= 24.0;
  const spLen = useTwoSpacers ? Math.min(20.0, (clearGap - 0.6) / 2) : clearGap;
  const nylonGeo = new THREE.CylinderGeometry(2.25, 2.25, spLen, 14);

  for (let k = -kMax; k <= kMax; k++) {
    const yW = k * pitch;
    const isOdd = ((k % 2) + 2) % 2 === 0;
    const rg = new THREE.Group();
    rg.position.set(0, yW, 0);

    // Centered vertical glass capsule & ferromagnetic rhodium blade
    const glass = new THREE.Mesh(
      glassGeo,
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.14, transparent: true, opacity: 0.48 })
    );
    const blade = new THREE.Mesh(
      bladeGeo,
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22, emissive: 0x000000, emissiveIntensity: 0 })
    );
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({ color: isOdd ? 0x38bdf8 : 0x34d399, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    // Reference ring tick on outer DN15 wall
    const tick = new THREE.Mesh(
      new THREE.TorusGeometry(AS1477.dn15.od / 2 + 0.18, 0.20, 6, 28),
      new THREE.MeshBasicMaterial({ color: isOdd ? 0x38bdf8 : 0x34d399, transparent: true, opacity: 0.34 })
    );
    tick.rotation.x = Math.PI / 2;

    // Brass M2 Nut-Washer-Nut electrical clamp on Rod 1 (GND)
    const clampGnd = new THREE.Mesh(nutGeo, brassMat);
    clampGnd.position.set(rodXZ[0].x, -6.5, rodXZ[0].z);
    // Higher-Y resistor clamp on Rod 2 (ODD) or Rod 3 (EVEN)
    const chIdx = isOdd ? 1 : 2;
    const clampCh = new THREE.Mesh(nutGeo, brassMat);
    clampCh.position.set(rodXZ[chIdx].x, +7.5, rodXZ[chIdx].z);

    rg.add(glass, blade, halo, tick, clampGnd, clampCh);

    // 2 x 20 mm Nylon Spacers + Middle M2 Washer stacked cleanly between Node k and Node k+1 on Rod 1 (GND)
    if (k < kMax) {
      const yMid = pitch / 2;
      if (useTwoSpacers) {
        const sBot = new THREE.Mesh(nylonGeo, nylonMat);
        sBot.position.set(rodXZ[0].x, yMid - spLen / 2 - 0.35 - 6.5, rodXZ[0].z);
        const midWasher = new THREE.Mesh(washerGeo, brassMat);
        midWasher.position.set(rodXZ[0].x, yMid - 6.5, rodXZ[0].z);
        const sTop = new THREE.Mesh(nylonGeo, nylonMat);
        sTop.position.set(rodXZ[0].x, yMid + spLen / 2 + 0.35 - 6.5, rodXZ[0].z);
        rg.add(sBot, midWasher, sTop);
      } else {
        const sOne = new THREE.Mesh(nylonGeo, nylonMat);
        sOne.position.set(rodXZ[0].x, yMid - 6.5, rodXZ[0].z);
        rg.add(sOne);
      }
      // Also sleeve Rods 2 & 3 with nylon spacers for consistent spacing
      for (const rIdx of [1, 2]) {
        const sSide = new THREE.Mesh(nylonGeo, nylonMat);
        sSide.position.set(rodXZ[rIdx].x, yMid, rodXZ[rIdx].z);
        rg.add(sSide);
      }
    }

    floatCtx.coreGroup.add(rg);
    floatCtx.reedNodes.push({ yW, k, isOdd, glass, blade, halo });
  }
}

// ===========================================================================
// Build 4: 3D RK4 Magnetic Streamlines, Flux Cones & 3D B_y(y) Profile Ribbon
// ===========================================================================
function buildField3D() {
  disposeGroup(floatCtx.fieldGroup);
  disposeGroup(floatCtx.ribbonGroup);

  const tr = traceStreamlines3D(floatState, { density: floatState.fieldDensity });
  const linesGrp = new THREE.Group();
  linesGrp.name = 'lines';
  const arrowsGrp = new THREE.Group();
  arrowsGrp.name = 'arrows';

  const tmpCol = new THREE.Color();
  for (const ln of tr.lines) {
    const pos = new Float32Array(ln.pts.length * 3);
    const col = new Float32Array(ln.pts.length * 3);
    for (let i = 0; i < ln.pts.length; i++) {
      pos[i * 3] = ln.pts[i][0];
      pos[i * 3 + 1] = ln.pts[i][1];
      pos[i * 3 + 2] = ln.pts[i][2];
      fluxColor(ln.mags[i], tmpCol);
      col[i * 3] = tmpCol.r;
      col[i * 3 + 1] = tmpCol.g;
      col[i * 3 + 2] = tmpCol.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: ln.isCore ? 0.92 : 0.62
    });
    linesGrp.add(new THREE.Line(geo, mat));
  }

  const coneGeo = new THREE.ConeGeometry(1.15, 3.4, 8);
  const upVec = new THREE.Vector3(0, 1, 0);
  const dirVec = new THREE.Vector3();
  for (const ar of tr.arrows) {
    fluxColor(ar.mag, tmpCol);
    const cm = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({ color: tmpCol.clone(), transparent: true, opacity: 0.88 })
    );
    cm.position.set(ar.pos[0], ar.pos[1], ar.pos[2]);
    dirVec.set(ar.dir[0], ar.dir[1], ar.dir[2]).normalize();
    cm.quaternion.setFromUnitVectors(upVec, dirVec);
    arrowsGrp.add(cm);
  }
  floatCtx.fieldGroup.add(linesGrp, arrowsGrp);

  // 3D B_y(y) Axial Field Profile Ribbon standing cleanly to the right of the float!
  const arch = FLOAT_ARCHS[floatState.archId] || FLOAT_ARCHS.pontoon_dn50;
  const xBase = arch.outerOd / 2 + 16;
  const ySpan = floatState.magOrient === 'tapered' ? 128 : 48;
  const nPts = 96;
  const scaleX = 6.5; // mm per mT
  const pullIn = floatState.reedPullInMt || 2.2;

  const spinePos = new Float32Array((nPts + 1) * 3);
  const spineCol = new Float32Array((nPts + 1) * 3);
  const ribPos = new Float32Array(nPts * 6 * 3);
  const ribCol = new Float32Array(nPts * 6 * 3);

  const samples = [];
  for (let i = 0; i <= nPts; i++) {
    const y = -ySpan + (2 * ySpan * i) / nPts;
    const by = computeRingMagneticFieldMt(y, floatState);
    const absB = Math.abs(by);
    samples.push({ y, absB });
    const xVal = xBase + Math.min(absB, 7.5) * scaleX;
    spinePos[i * 3] = xVal;
    spinePos[i * 3 + 1] = y;
    spinePos[i * 3 + 2] = 0;
    fluxColor(absB, tmpCol);
    spineCol[i * 3] = tmpCol.r;
    spineCol[i * 3 + 1] = tmpCol.g;
    spineCol[i * 3 + 2] = tmpCol.b;
  }

  let rp = 0;
  let rc = 0;
  for (let i = 0; i < nPts; i++) {
    const s0 = samples[i];
    const s1 = samples[i + 1];
    const x0 = xBase + Math.min(s0.absB, 7.5) * scaleX;
    const x1 = xBase + Math.min(s1.absB, 7.5) * scaleX;
    const above = (s0.absB + s1.absB) * 0.5 >= pullIn;
    const cR = above ? 0.20 : 0.22;
    const cG = above ? 0.85 : 0.52;
    const cB = above ? 0.58 : 0.92;

    const verts = [
      [xBase, s0.y, 0], [x0, s0.y, 0], [x1, s1.y, 0],
      [xBase, s0.y, 0], [x1, s1.y, 0], [xBase, s1.y, 0]
    ];
    for (const v of verts) {
      ribPos[rp++] = v[0]; ribPos[rp++] = v[1]; ribPos[rp++] = v[2];
      ribCol[rc++] = cR; ribCol[rc++] = cG; ribCol[rc++] = cB;
    }
  }

  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', new THREE.BufferAttribute(ribPos, 3));
  ribGeo.setAttribute('color', new THREE.BufferAttribute(ribCol, 3));
  floatCtx.ribbonGroup.add(new THREE.Mesh(
    ribGeo,
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
  ));

  const spineGeo = new THREE.BufferGeometry();
  spineGeo.setAttribute('position', new THREE.BufferAttribute(spinePos, 3));
  spineGeo.setAttribute('color', new THREE.BufferAttribute(spineCol, 3));
  floatCtx.ribbonGroup.add(new THREE.Line(spineGeo, new THREE.LineBasicMaterial({ vertexColors: true })));

  // Baseline (0 mT) & Dashed Pull-In Threshold Line (reedPullInMt)
  const baseGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(xBase, -ySpan, 0), new THREE.Vector3(xBase, ySpan, 0)
  ]);
  floatCtx.ribbonGroup.add(new THREE.Line(baseGeo, new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.65 })));

  const xThresh = xBase + Math.min(pullIn, 7.5) * scaleX;
  const thGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(xThresh, -ySpan, 0), new THREE.Vector3(xThresh, ySpan, 0)
  ]);
  const thLine = new THREE.Line(
    thGeo,
    new THREE.LineDashedMaterial({ color: 0xfacc15, dashSize: 4, gapSize: 3, transparent: true, opacity: 0.85 })
  );
  thLine.computeLineDistances();
  floatCtx.ribbonGroup.add(thLine);
}

// ===========================================================================
// Live Syncs: Colors, Section Cutaway, Visibility, Explode & Reed Activation
// ===========================================================================
export function syncFloatColors() {
  floatCtx.decks.forEach((d) => {
    d.mat.color.setHex(getDeckColor(d.idx, d.ptype));
  });
  if (floatCtx.lidObj) floatCtx.lidObj.mat.color.setHex(getDeckColor(9, 'top_lid'));
  floatCtx.clips.forEach((c) => { c.mat.color.setHex(getDeckColor(10, 'stop_clip')); });
  floatCtx.needsRender = true;
}

export function syncFloatClip() {
  floatCtx.clipPlanes.length = 0;
  if (floatState.clipMode !== 'off') {
    const f = floatState.clipFlip;
    if (floatState.clipMode === 'vert30') {
      const a = THREE.MathUtils.degToRad(30);
      floatCtx.clipPlane.normal.set(-Math.sin(a) * f, 0, -Math.cos(a) * f).normalize();
    } else if (floatState.clipMode === 'vert0') {
      floatCtx.clipPlane.normal.set(0, 0, -f);
    } else {
      floatCtx.clipPlane.normal.set(0, -f, 0);
    }
    // Keep horizontal plane aligned with float travel when slicing horizontally!
    const offset = floatState.clipMode === 'horiz'
      ? floatState.clipOff + f * floatState.waterY
      : floatState.clipOff;
    floatCtx.clipPlane.constant = offset;
    floatCtx.clipPlanes.push(floatCtx.clipPlane);
  }
  floatCtx.needsRender = true;
}

export function syncFloatVisibility() {
  const solo = floatState.soloPart;
  const all = solo === 'all';

  floatCtx.decks.forEach((d) => {
    const vis = all || solo === d.key;
    d.grp.visible = vis;
    d.mGrp.visible = vis && floatState.showMagnets;
    d.edges.forEach((e) => { e.visible = floatState.showEdges; });
    d.mGrp.traverse((o) => { if (o.userData.isPole) o.visible = floatState.showPoles; });
  });
  if (floatCtx.lidObj) {
    floatCtx.lidObj.grp.visible = all || solo === 'lid';
    floatCtx.lidObj.edges.forEach((e) => { e.visible = floatState.showEdges; });
  }
  floatCtx.clips.forEach((c) => {
    c.grp.visible = all || (solo === 'clip' && c.key === 'clip_bot');
    c.edges.forEach((e) => { e.visible = floatState.showEdges; });
  });

  floatCtx.pvcGroup.visible = floatState.showPvc && all;
  floatCtx.coreGroup.visible = floatState.showCore && all;
  floatCtx.waterGroup.visible = floatState.showWater && all;
  floatCtx.shroudGroup.visible = floatState.showShroud && all;

  const lines = floatCtx.fieldGroup.getObjectByName('lines');
  const arrows = floatCtx.fieldGroup.getObjectByName('arrows');
  if (lines) lines.visible = floatState.showFieldLines && all;
  if (arrows) arrows.visible = floatState.showFieldLines && floatState.showFieldArrows && all;
  floatCtx.ribbonGroup.visible = floatState.showRibbon && all;
  floatCtx.needsRender = true;
}

export function updateFloatKinematics() {
  const e = floatState.explode;
  const audit = floatCtx.latestAudit || evaluateFloatAudit(floatState);
  const hydro = audit.hydro;

  // Equilibrium float elevation: sinks to -70 mm if PDF baseline fails buoyancy!
  const draftOffset = hydro.floats ? (0.5 - hydro.submergedPct / 100) * hydro.totalHeightMm * 0.45 : -68;
  const floatY = hydro.floats ? floatState.waterY + draftOffset : -68;
  floatCtx.floatGroup.position.y = floatY;
  floatCtx.waterGroup.position.y = floatState.waterY;

  // Axial explode of 9 decks, lid, stop clips, magnets & PVC caps
  const gapY = e * 14.0;
  floatCtx.decks.forEach((d) => {
    d.grp.position.y = d.baseY + (d.idx - 4) * gapY;
    d.mGrp.position.y = (floatState.liftMagnets ? e * (d.tMag + 4.5) : 0);
  });
  if (floatCtx.lidObj) floatCtx.lidObj.grp.position.y = floatCtx.lidObj.baseY + 5 * gapY;
  floatCtx.clips.forEach((c) => {
    c.grp.position.y = c.baseY + (c.key === 'clip_bot' ? -5.5 * gapY : 6.0 * gapY);
  });
  if (floatCtx.pvcParts.topCap) floatCtx.pvcParts.topCap.position.y = floatCtx.pvcParts.topCap.userData.baseY + e * 38;
  if (floatCtx.pvcParts.botCap) floatCtx.pvcParts.botCap.position.y = floatCtx.pvcParts.botCap.userData.baseY - e * 38;

  if (floatState.clipMode === 'horiz') syncFloatClip();

  // Live finite-blade 3xM2 reed switch activation inside DN15!
  const pullIn = floatState.reedPullInMt || 2.2;
  let activeCount = 0;
  const activeLabels = [];
  for (const rn of floatCtx.reedNodes) {
    const dy = rn.yW - floatY;
    const bEff = Math.abs(computeEffectiveReedFieldMt(dy, floatState, 10.0));
    const on = bEff >= pullIn;
    if (on) {
      activeCount++;
      activeLabels.push(`${rn.isOdd ? 'O' : 'E'}${rn.k}`);
    }
    rn.blade.material.emissive.setHex(on ? (rn.isOdd ? 0x38bdf8 : 0x34d399) : 0x000000);
    rn.blade.material.emissiveIntensity = on ? 1.4 : 0;
    rn.halo.material.opacity = on ? 0.34 : 0;
    rn.glass.material.opacity = on ? 0.72 : 0.42;
  }

  floatCtx.needsRender = true;
  return { floatY, activeCount, activeLabels };
}

export function rebuildFloatScene() {
  floatCtx.latestAudit = evaluateFloatAudit(floatState);
  buildCarrierAssembly();
  buildPvcPontoonAndWater();
  buildCore3xM2();
  buildField3D();
  syncFloatClip();
  syncFloatColors();
  syncFloatVisibility();
  return updateFloatKinematics();
}

export function rebuildFloatFieldOnly() {
  buildField3D();
  syncFloatVisibility();
}

export function rebuildFloatCoreOnly() {
  buildCore3xM2();
  syncFloatVisibility();
  return updateFloatKinematics();
}

// ===========================================================================
// Smooth Camera Presets & Solo Fly-To
// ===========================================================================
export function flyFloatCamera(pos, target) {
  if (!floatCtx.camera || !floatCtx.controls) return;
  floatCamLerp.active = true;
  floatCamLerp.t = 0;
  floatCamLerp.startPos = floatCtx.camera.position.clone();
  floatCamLerp.endPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
  floatCamLerp.startTarget = floatCtx.controls.target.clone();
  floatCamLerp.endTarget = new THREE.Vector3(target[0], target[1], target[2]);
  floatCtx.needsRender = true;
}

export function setFloatCameraPreset(preset) {
  floatState.activeCam = preset;
  const ym = floatCtx.floatGroup ? floatCtx.floatGroup.position.y : 0;
  const arch = FLOAT_ARCHS[floatState.archId] || FLOAT_ARCHS.pontoon_dn50;
  const rOut = arch.outerId / 2;

  if (preset === 'snap' && floatCtx.decks.length > 3) {
    const d3 = floatCtx.decks[3];
    const yS = d3.grp.position.y + d3.hD + 2.2 + ym;
    const a = THREE.MathUtils.degToRad(210);
    const tx = rOut * Math.cos(a);
    const tz = -rOut * Math.sin(a);
    flyFloatCamera([tx + 28 * Math.cos(a + 0.45), yS + 10, tz - 28 * Math.sin(a + 0.45)], [tx * 0.88, yS, tz * 0.88]);
  } else if (preset === 'cone' && floatCtx.decks.length > 4) {
    const yC = floatCtx.decks[4].grp.position.y + 4 + ym;
    flyFloatCamera([48, yC - 26, 40], [rOut * 0.55, yC + 3, 0]);
  } else if (preset === 'top') {
    flyFloatCamera([0, ym + 225, 0.2], [0, ym, 0]);
  } else if (preset === 'side') {
    flyFloatCamera([26, ym + 8, 245], [16, ym, 0]);
  } else if (preset === 'reed') {
    flyFloatCamera([46, ym + 10, 56], [0, ym, 0]);
  } else {
    flyFloatCamera([132, ym + 72, 152], [4, ym, 0]);
  }
}

export function flyToSoloPart(soloKey) {
  const ym = floatCtx.floatGroup ? floatCtx.floatGroup.position.y : 0;
  if (soloKey === 'all') {
    setFloatCameraPreset('iso');
    return;
  }
  let y = 0;
  if (soloKey.startsWith('deck')) {
    const d = floatCtx.decks[Number(soloKey.slice(4))];
    if (d) y = d.grp.position.y + d.hD / 2;
  } else if (soloKey === 'lid' && floatCtx.lidObj) {
    y = floatCtx.lidObj.grp.position.y + TALL_CONST.lidH / 2;
  } else if (soloKey === 'clip' && floatCtx.clips[0]) {
    y = floatCtx.clips[0].grp.position.y + TALL_CONST.stopClipH / 2;
  }
  flyFloatCamera([52, y + ym + 34, 58], [0, y + ym, 0]);
}

export function stepFloatAnimation(dt) {
  if (floatState.autoExplode) {
    floatState.explode += dt * 0.34 * floatState.autoExplodeDir;
    if (floatState.explode >= 1) { floatState.explode = 1; floatState.autoExplodeDir = -1; }
    else if (floatState.explode <= 0) { floatState.explode = 0; floatState.autoExplodeDir = 1; }
    updateFloatKinematics();
  }

  if (floatState.autoBob) {
    floatCtx.bobPhase += dt * 0.85;
    floatState.waterY = Math.sin(floatCtx.bobPhase) * 52;
    updateFloatKinematics();
  }

  if (floatCamLerp.active) {
    floatCamLerp.t = Math.min(1, floatCamLerp.t + dt * 2.5);
    const k = 1 - Math.pow(1 - floatCamLerp.t, 3);
    floatCtx.camera.position.lerpVectors(floatCamLerp.startPos, floatCamLerp.endPos, k);
    floatCtx.controls.target.lerpVectors(floatCamLerp.startTarget, floatCamLerp.endTarget, k);
    if (floatCamLerp.t >= 1) floatCamLerp.active = false;
    floatCtx.needsRender = true;
  }

  floatCtx.controls.update();
  if (floatCtx.needsRender) {
    floatCtx.renderer.render(floatCtx.scene, floatCtx.camera);
    floatCtx.needsRender = false;
  }
}
