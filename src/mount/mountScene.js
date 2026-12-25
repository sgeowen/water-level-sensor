/**
 * High-Fidelity Three.js 3D CAD Scene — Tank-Top Adjustable DN25 Stand, Flush Reamed
 * DN25xDN15 Reducing Bush, DN40/DN50 Arduino Nano + LiFePO4 Cavity, 3-Part Barrel Union
 * & PG7 Gland (v4.2 PVC Fidelity Upgrade).
 *
 * Coordinate System (Y-up, mm):
 *   y = 0 mm    -> Tank Roof Top Datum (flange & EPDM gasket sit flush on y = 0!)
 *   y > 0 mm    -> Continuous DN25 Pipe (above & below bush) -> Flush Reamed DN25xDN15 Bush
 *                  -> Tapered DN25->DN40/DN50 Expanding Socket -> DN40/DN50 Upper Cavity
 *                  (Nano + 18650 LiFePO4 sled) -> 3-Part Barrel Union + PG7 Gland + Cable
 *   y < 0 mm    -> Ribbed Tank Roof -> Perforated Outer Shroud (65/80 mm) -> Sealed DN15 Probe
 *                  (3xM2 brass rods + 2x20 mm nylon spacers + domed end caps) + Float Preview
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mountState, mountCtx, mountCamLerp } from './mountState.js';
import { MOUNT_PVC, BACKUP_CELLS } from './mountPhysics.js';
import { buildDn25FlangeMeshData, buildGlandBossMeshData, buildMcuSledMeshData } from './mountStl.js';
import {
  createPvcStencilTexture,
  createMouldedPvcBumpTexture,
  createUnionThreadBumpTexture,
  createRubberBumpTexture,
  makeLatheArcGeo,
  makeBeveledArcTubeGeo,
  makePipeStencilOverlayGeo
} from './mountPvcFidelity.js';

let _texCache = null;
function getPvcTexCache() {
  if (_texCache) return _texCache;
  _texCache = {
    stencilDn15: createPvcStencilTexture('DN15', '21.3', 'PN18', 2),
    stencilDn25: createPvcStencilTexture('DN25', '33.5', 'PN18', 1),
    stencilDn40: createPvcStencilTexture('DN40', '48.3', 'PN18', 1),
    stencilDn50: createPvcStencilTexture('DN50', '60.3', 'PN18', 1),
    stencilDn65: createPvcStencilTexture('DN65', '75.0', 'SHROUD', 1),
    stencilDn80: createPvcStencilTexture('DN80', '88.9', 'SHROUD', 1),
    fittingBump: createMouldedPvcBumpTexture(),
    threadBump: createUnionThreadBumpTexture(12),
    rubberBump: createRubberBumpTexture()
  };
  return _texCache;
}

function meshDataToGeo(data) {
  const pos = new Float32Array(data.faces.length * 9);
  let p = 0;
  for (let i = 0; i < data.faces.length; i++) {
    const [a, b, c] = data.faces[i];
    const va = data.verts[a], vb = data.verts[b], vc = data.verts[c];
    // Z-up print -> Y-up scene
    pos[p++] = va[0]; pos[p++] = va[2]; pos[p++] = -va[1];
    pos[p++] = vb[0]; pos[p++] = vb[2]; pos[p++] = -vb[1];
    pos[p++] = vc[0]; pos[p++] = vc[2]; pos[p++] = -vc[1];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function cutParams() {
  if (mountState.clipMode === 'half') return { startDeg: 90, spanDeg: 185 };
  if (mountState.clipMode === 'quarter') return { startDeg: 55, spanDeg: 255 };
  return { startDeg: 0, spanDeg: 360 };
}

function disposeGroup(grp) {
  while (grp.children.length > 0) {
    const ch = grp.children[0];
    grp.remove(ch);
    ch.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => m.dispose());
      }
    });
  }
}

function addWithEdges(parent, geo, mat, showEdges, edgeColor = 0x1e293b, edgeOp = 0.28) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (showEdges) {
    const e = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 36),
      new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: edgeOp })
    );
    e.userData.isEdge = true;
    m.add(e);
  }
  parent.add(m);
  return m;
}

/** Add a tiny glossy Australian blue/purple priming-fluid + solvent-cement fillet bead at a PVC joint. */
function addCementFillet(parent, r, y, startDeg, spanDeg, tubeR = 0.85) {
  const arc = THREE.MathUtils.degToRad(Math.max(15, Math.min(360, spanDeg)));
  const g = new THREE.TorusGeometry(r, tubeR, 10, 48, arc);
  g.rotateX(Math.PI / 2);
  g.rotateY(-THREE.MathUtils.degToRad(startDeg));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({
      color: 0x3b82f6, roughness: 0.14, metalness: 0.04, transparent: true, opacity: 0.58
    })
  );
  m.position.y = y;
  parent.add(m);
}

/** Add a sculpted PVC pipe shaft with bevelled walls AND blue-ink AS/NZS 1477 outer stencil wrap. */
function addStenciledPipe(parent, { rIn, rOut, y0, len, startDeg, spanDeg, tex, opacity = 0.94, isCut, showEdges, mat }) {
  const body = addWithEdges(
    parent,
    makeBeveledArcTubeGeo(rIn, rOut, len, startDeg, spanDeg, 64, 0.40),
    mat, showEdges, 0x0f172a, 0.22
  );
  body.position.y = y0;

  if (tex) {
    const overlayGeo = makePipeStencilOverlayGeo(rOut, len, startDeg, spanDeg, 64);
    const overlayMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.02,
      transparent: isCut || opacity < 0.99,
      opacity: isCut ? Math.min(opacity, 0.88) : opacity,
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });
    const ov = new THREE.Mesh(overlayGeo, overlayMat);
    ov.position.y = y0;
    parent.add(ov);
  }
  return body;
}

export function initMountScene(container) {
  const w = Math.max(container.clientWidth, 320);
  const h = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b13);

  // Soft studio reflections (gives satin PVC bevels, brass & SS realistic specular sheen!)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 2800);
  camera.position.set(445, 295, 510);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 40;
  controls.maxDistance = 1100;
  controls.target.set(0, 145, 0);
  controls.addEventListener('change', () => { mountCtx.needsRender = true; });
  controls.addEventListener('start', () => { mountCamLerp.active = false; });

  // Crisp Studio PBR 3-Point Lighting
  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x1e293b, 0.72));
  const key = new THREE.DirectionalLight(0xffffff, 1.45);
  key.position.set(185, 305, 220);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { near: 20, far: 920, left: -240, right: 240, top: 420, bottom: -280 });
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x93c5fd, 0.62);
  fill.position.set(-200, 130, -140);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xfef08a, 0.48);
  rim.position.set(45, -160, 130);
  scene.add(rim);

  const grid = new THREE.GridHelper(440, 28, 0x1e3a5f, 0x111c30);
  grid.position.y = -210;
  scene.add(grid);

  const rootGroup = new THREE.Group();
  const standGroup = new THREE.Group();
  const flangeGroup = new THREE.Group();
  const cavityGroup = new THREE.Group();
  const unionGroup = new THREE.Group();
  const probeGroup = new THREE.Group();
  const elecGroup = new THREE.Group();
  const shroudGroup = new THREE.Group();
  const roofGroup = new THREE.Group();
  const floatPreviewGroup = new THREE.Group();

  rootGroup.add(
    roofGroup, shroudGroup, probeGroup, floatPreviewGroup,
    flangeGroup, standGroup, cavityGroup, elecGroup, unionGroup
  );
  scene.add(rootGroup);

  Object.assign(mountCtx, {
    scene, camera, renderer, controls, rootGroup,
    standGroup, flangeGroup, cavityGroup, unionGroup,
    probeGroup, elecGroup, shroudGroup, roofGroup, floatPreviewGroup
  });

  window.addEventListener('resize', () => {
    const nw = Math.max(container.clientWidth, 320);
    const nh = Math.max(container.clientHeight, 320);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
    mountCtx.needsRender = true;
  });

  rebuildMountScene();
}

export function rebuildMountScene() {
  [
    mountCtx.standGroup, mountCtx.flangeGroup, mountCtx.cavityGroup,
    mountCtx.unionGroup, mountCtx.probeGroup, mountCtx.elecGroup,
    mountCtx.shroudGroup, mountCtx.roofGroup, mountCtx.floatPreviewGroup
  ].forEach(disposeGroup);

  const st = mountState;
  const tex = getPvcTexCache();
  const { startDeg, spanDeg } = cutParams();
  const isCut = spanDeg < 359;
  const cav = st.cavitySize === 'DN40' ? MOUNT_PVC.dn40 : MOUNT_PVC.dn50;
  const cell = BACKUP_CELLS[st.backupType] || BACKUP_CELLS.lifepo4_18650;
  const e = st.showEdges;

  const yRoof = 0;
  const yReducerBase = st.standHeightMm;
  const yReducerTop = yReducerBase + 38;
  const yExpandTop = yReducerTop + 34;
  const yCavityTop = yExpandTop + st.cavityHeightMm;

  // High-fidelity satin uPVC & hardware PBR materials
  const pvcPipeMat = (color = 0xdbe2ea, opacity = 0.92) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.28,
    metalness: 0.03,
    bumpMap: tex.fittingBump,
    bumpScale: 0.06,
    transparent: isCut || opacity < 0.99,
    opacity: isCut ? Math.min(opacity, 0.85) : opacity,
    side: THREE.DoubleSide
  });
  const fittingMat = (color = 0xc9d2dc, roughness = 0.26) => new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.04,
    bumpMap: tex.fittingBump,
    bumpScale: 0.14,
    side: THREE.DoubleSide
  });
  const threadMat = (color = 0xb4bfcc) => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.30,
    metalness: 0.05,
    bumpMap: tex.threadBump,
    bumpScale: 0.72,
    side: THREE.DoubleSide
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1b2230,
    roughness: 0.86,
    metalness: 0.02,
    bumpMap: tex.rubberBump,
    bumpScale: 0.22,
    side: THREE.DoubleSide
  });
  const ssMat = new THREE.MeshStandardMaterial({ color: 0xb8c4d1, metalness: 0.90, roughness: 0.20 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe5c158, metalness: 0.88, roughness: 0.24 });

  // -------------------------------------------------------------------------
  // 1. Ribbed Tank Roof Slab Cutaway (Australian Poly Water Tank Green-Slate)
  // -------------------------------------------------------------------------
  const roofMesh = addWithEdges(
    mountCtx.roofGroup,
    makeBeveledArcTubeGeo(MOUNT_PVC.dn25.od / 2 + 0.3, 130, 8.5, startDeg, spanDeg, 64, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x2f3f52, roughness: 0.62, metalness: 0.04, bumpMap: tex.rubberBump, bumpScale: 0.12, side: THREE.DoubleSide }),
    e, 0x475569, 0.35
  );
  roofMesh.position.y = yRoof - 8.5;
  for (const r of [66, 94, 120]) {
    const rib = new THREE.Mesh(
      makeBeveledArcTubeGeo(r - 3.2, r + 3.2, 3.0, startDeg, spanDeg, 56, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x3a4d63, roughness: 0.60, side: THREE.DoubleSide })
    );
    rib.position.y = yRoof;
    mountCtx.roofGroup.add(rib);
  }
  mountCtx.roofGroup.visible = st.showRoof;

  // -------------------------------------------------------------------------
  // 2. High-Fidelity Tank-Roof Flange (3 Toggleable Styles)
  // -------------------------------------------------------------------------
  if (st.flangeType === 'pvc_flat') {
    // Matte ribbed EPDM rubber gasket
    const gasket = new THREE.Mesh(makeBeveledArcTubeGeo(16.9, 46.5, 3.2, startDeg, spanDeg, 64, 0.35), rubberMat);
    gasket.position.y = yRoof;
    mountCtx.flangeGroup.add(gasket);

    // Moulded DN25 PVC Table Flange with concave hub-to-plate gusset fillet & chamfered socket lip!
    const flProfile = [
      [16.8, 3.2], [46.5, 3.2], [46.5, 9.6], [45.2, 11.0],
      [27.8, 11.0], [25.6, 13.8], [24.8, 18.0],
      [24.8, 35.8], [23.8, 37.2], [18.4, 37.2],
      [16.8, 35.6], [16.8, 3.2]
    ];
    addWithEdges(mountCtx.flangeGroup, makeLatheArcGeo(flProfile, startDeg, spanDeg, 64), fittingMat(0xc4cdd8), e);
    addCementFillet(mountCtx.flangeGroup, 17.0, yRoof + 37.2, startDeg, spanDeg, 0.9);

    // 4× 316 SS M5 Hex Bolts + Flat Washers + Underside Lock Nuts on Ø72 mm PCD
    const boltHeadGeo = new THREE.CylinderGeometry(4.6, 4.6, 4.2, 6);
    const washerGeo = new THREE.CylinderGeometry(6.0, 6.0, 1.0, 20);
    const shaftGeo = new THREE.CylinderGeometry(2.4, 2.4, 24.0, 14);
    const nutGeo = new THREE.CylinderGeometry(4.5, 4.5, 4.0, 6);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const bx = 36 * Math.cos(a), bz = -36 * Math.sin(a);
      if (isCut && Math.sin(a) > 0.2 && startDeg === 90) continue;
      const wTop = new THREE.Mesh(washerGeo, ssMat); wTop.position.set(bx, yRoof + 11.5, bz);
      const bHead = new THREE.Mesh(boltHeadGeo, ssMat); bHead.position.set(bx, yRoof + 14.1, bz);
      const bShaft = new THREE.Mesh(shaftGeo, ssMat); bShaft.position.set(bx, yRoof - 0.5, bz);
      const bNut = new THREE.Mesh(nutGeo, ssMat); bNut.position.set(bx, yRoof - 11.0, bz);
      mountCtx.flangeGroup.add(wTop, bHead, bShaft, bNut);
    }
  } else if (st.flangeType === 'pvc_bulkhead') {
    const gasket = new THREE.Mesh(makeBeveledArcTubeGeo(17.0, 35.0, 4.2, startDeg, spanDeg, 56, 0.4), rubberMat);
    gasket.position.y = yRoof;
    mountCtx.flangeGroup.add(gasket);
    const topCollar = addWithEdges(mountCtx.flangeGroup, makeBeveledArcTubeGeo(16.8, 30.5, 20.0, startDeg, spanDeg, 6, 0.8), fittingMat(0x94a3b8), e);
    topCollar.position.y = yRoof + 4.2;
    const threadSleeve = new THREE.Mesh(makeLatheArcGeo([[16.8, -14], [19.6, -14], [19.6, 10], [16.8, 10]], startDeg, spanDeg, 48), threadMat(0x94a3b8));
    mountCtx.flangeGroup.add(threadSleeve);
    const backNut = addWithEdges(mountCtx.flangeGroup, makeBeveledArcTubeGeo(19.2, 33.5, 13.0, startDeg, spanDeg, 6, 0.7), fittingMat(0x64748b), e);
    backNut.position.y = yRoof - 22;
  } else {
    // 100% WYSIWYG Watertight PETG Flange STL Mesh!
    const flMesh = new THREE.Mesh(
      meshDataToGeo(buildDn25FlangeMeshData()),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.34, metalness: 0.06, bumpMap: tex.fittingBump, bumpScale: 0.16, side: THREE.DoubleSide })
    );
    flMesh.position.y = yRoof + 2.8;
    flMesh.castShadow = true;
    mountCtx.flangeGroup.add(flMesh);
    const gasket = new THREE.Mesh(makeBeveledArcTubeGeo(17.0, 46.0, 2.8, startDeg, spanDeg, 64, 0.35), rubberMat);
    gasket.position.y = yRoof;
    mountCtx.flangeGroup.add(gasket);
  }

  // -------------------------------------------------------------------------
  // 3. Piece 2: Continuous DN25 Pipe + Flush Reamed Bush + LOWER HALF of Barrel Union
  // -------------------------------------------------------------------------
  const uSpec = st.unionSize === 'DN40' ? MOUNT_PVC.dn40 : MOUNT_PVC.dn25;
  const yStandTop = yReducerBase + 58;
  const yUnionBase = yStandTop - 4;
  const yUnionSplit = yUnionBase + 22;

  addStenciledPipe(mountCtx.standGroup, {
    rIn: MOUNT_PVC.dn25.id / 2,
    rOut: MOUNT_PVC.dn25.od / 2,
    y0: yRoof - 16,
    len: yStandTop + 16,
    startDeg,
    spanDeg,
    tex: tex.stencilDn25,
    opacity: 0.88,
    isCut,
    showEdges: e,
    mat: pvcPipeMat(0xdbe2ea, 0.88)
  });

  // Sculpted Flush DN25×DN15 Reducing Bush (lead-in chamfer + spigot + stepped shoulder lip!)
  const rInB = MOUNT_PVC.dn15.od / 2 + 0.15;
  const rOutB = MOUNT_PVC.dn25.id / 2 - 0.06;
  const rLip = MOUNT_PVC.dn25.bushFlangeOd / 2;
  const bushProfile = [
    [rInB + 0.6, yReducerBase], [rOutB - 0.9, yReducerBase], [rOutB, yReducerBase + 1.2],
    [rOutB, yReducerBase + 25.0], [rLip - 0.6, yReducerBase + 25.4],
    [rLip, yReducerBase + 26.2], [rLip, yReducerBase + 29.5],
    [rLip - 0.8, yReducerBase + 30.6], [rInB + 0.7, yReducerBase + 30.6],
    [rInB, yReducerBase + 29.4], [rInB, yReducerBase + 1.0], [rInB + 0.6, yReducerBase]
  ];
  addWithEdges(mountCtx.standGroup, makeLatheArcGeo(bushProfile, startDeg, spanDeg, 64), fittingMat(0x9fb0c2, 0.25), e);

  // Subtle moulded wrench ribs around top flange of bush
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const deg = THREE.MathUtils.radToDeg(a);
    if (isCut && ((deg > startDeg + spanDeg) || (deg < startDeg))) continue;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.6, 2.2), fittingMat(0xb3c0ce));
    rib.position.set(rLip * Math.cos(a), yReducerBase + 28.0, -rLip * Math.sin(a));
    rib.rotation.y = a;
    mountCtx.standGroup.add(rib);
  }

  // Highlighted AMBER 45° chamfered internal stop ring (shows where bush stop is reamed out!)
  const chamferProfile = [
    [rInB, yReducerBase + 9.0], [rInB + 2.4, yReducerBase + 10.6],
    [rInB + 2.4, yReducerBase + 14.0], [rInB, yReducerBase + 15.6],
    [rInB, yReducerBase + 9.0]
  ];
  mountCtx.standGroup.add(new THREE.Mesh(
    makeLatheArcGeo(chamferProfile, startDeg, spanDeg, 48),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.42, roughness: 0.22, side: THREE.DoubleSide })
  ));
  addCementFillet(mountCtx.standGroup, rInB + 0.15, yReducerBase + 30.6, startDeg, spanDeg, 0.65);

  // MID-ASSEMBLY BARREL UNION (Lower half glued to Piece 2, directly above DN15 cap!)
  const rUIn = uSpec.id / 2;
  const rUOd = uSpec.od / 2;
  const rUSock = uSpec.socketOd / 2;
  const rUFlange = rUSock + 3.0;
  const uBotProfile = [
    [MOUNT_PVC.dn25.od / 2, yUnionBase], [rUSock, yUnionBase], [rUSock, yUnionBase + 16],
    [rUFlange, yUnionBase + 17.5], [rUFlange, yUnionSplit],
    [rUSock + 0.8, yUnionSplit + 1.2], [rUIn, yUnionSplit + 1.2],
    [rUIn, yUnionBase + 8], [MOUNT_PVC.dn25.id / 2, yUnionBase], [MOUNT_PVC.dn25.od / 2, yUnionBase]
  ];
  addWithEdges(mountCtx.standGroup, makeLatheArcGeo(uBotProfile, startDeg, spanDeg, 64), fittingMat(0x9aa6b5), e);
  addCementFillet(mountCtx.standGroup, MOUNT_PVC.dn25.od / 2 + 0.2, yUnionBase, startDeg, spanDeg, 0.9);

  // Visible Buttress Thread Band on lower union spigot (stationary on Piece 2)
  mountCtx.standGroup.add(new THREE.Mesh(
    makeLatheArcGeo([
      [rUIn + 0.8, yUnionBase + 14], [rUSock + 0.4, yUnionBase + 14],
      [rUSock + 0.4, yUnionSplit + 6], [rUIn + 0.8, yUnionSplit + 6]
    ], startDeg, spanDeg, 64),
    threadMat(0x7e8d9f)
  ));

  // Matte EPDM O-Ring sealing the mid-assembly union split plane
  const oRing = new THREE.Mesh(new THREE.TorusGeometry(rUOd + 1.2, 2.2, 14, 56), rubberMat);
  oRing.rotation.x = Math.PI / 2;
  oRing.position.y = yUnionSplit + 1.4;
  mountCtx.standGroup.add(oRing);

  // 3-Pin Inline JST-XH Disconnect (Male Plug fixed to Piece 1 / Female Socket attached to Piece 3!)
  const jstMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const jstMale = new THREE.Mesh(new THREE.BoxGeometry(9.8, 7.0, 5.8), jstMat);
  jstMale.position.set(0, yUnionSplit - 2.0, 0);
  mountCtx.probeGroup.add(jstMale);
  for (const px of [-2.5, 0, 2.5]) {
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5.5, 8), ssMat);
    pin.position.set(px, yUnionSplit + 2.8, 0);
    mountCtx.probeGroup.add(pin);
  }
  const jstFemale = new THREE.Mesh(new THREE.BoxGeometry(10.2, 7.8, 6.2), jstMat);
  jstFemale.position.set(0, yUnionSplit + 6.0, 0);
  mountCtx.cavityGroup.add(jstFemale);

  // -------------------------------------------------------------------------
  // 4. Piece 3: 12-Lobed Union Nut + Tapered Expanding Socket + DN40/DN50 Cavity
  // -------------------------------------------------------------------------
  const nutGrp = new THREE.Group();
  const rNut = uSpec.unionNutOd / 2;
  const uNutProfile = [
    [rUFlange + 0.6, yUnionBase + 13], [rNut - 2.0, yUnionBase + 13],
    [rNut, yUnionBase + 15.5], [rNut, yUnionSplit + 14],
    [rNut - 2.0, yUnionSplit + 16.5], [rUSock + 1.2, yUnionSplit + 16.5],
    [rUSock + 1.2, yUnionSplit + 9], [rUFlange + 0.6, yUnionSplit + 9],
    [rUFlange + 0.6, yUnionBase + 13]
  ];
  addWithEdges(nutGrp, makeLatheArcGeo(uNutProfile, startDeg, spanDeg, 12), fittingMat(0x475569, 0.34), e);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const deg = THREE.MathUtils.radToDeg(a);
    if (isCut && ((deg > startDeg + spanDeg) || (deg < startDeg))) continue;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 18, 3.2), fittingMat(0x334155, 0.4));
    grip.position.set((rNut + 0.4) * Math.cos(a), yUnionBase + 25.5, -(rNut + 0.4) * Math.sin(a));
    grip.rotation.y = a;
    nutGrp.add(grip);
  }
  mountCtx.unionGroup.add(nutGrp);
  mountCtx.parts.unionNut = nutGrp;

  // Tapered Union -> DN40/DN50 Expanding Socket Reducer (base of removable Piece 3!)
  const yPodBase = yUnionSplit + 6;
  const rCs = cav.socketOd / 2;
  const expProfile = [
    [rUOd, yPodBase], [rUSock - 0.6, yPodBase],
    [rUSock, yPodBase + 1.2], [rUSock, yPodBase + 11.0],
    [rCs, yPodBase + 24.0], [rCs, yPodBase + 32.0],
    [rCs - 0.9, yPodBase + 33.4], [cav.id / 2, yPodBase + 33.4],
    [cav.id / 2, yPodBase + 24.0], [rUIn, yPodBase + 11.0],
    [rUIn, yPodBase], [rUOd, yPodBase]
  ];
  addWithEdges(mountCtx.cavityGroup, makeLatheArcGeo(expProfile, startDeg, spanDeg, 64), fittingMat(0xc3cdd8), e);
  addCementFillet(mountCtx.cavityGroup, cav.od / 2 + 0.2, yPodBase + 33.4, startDeg, spanDeg, 1.0);

  // Upper DN40 / DN50 Dry Electronics Cavity Pipe (with Blue AS/NZS 1477 Stencil)
  const yCavBot = yPodBase + 33.4;
  addStenciledPipe(mountCtx.cavityGroup, {
    rIn: cav.id / 2,
    rOut: cav.od / 2,
    y0: yCavBot,
    len: st.cavityHeightMm,
    startDeg,
    spanDeg,
    tex: st.cavitySize === 'DN40' ? tex.stencilDn40 : tex.stencilDn50,
    opacity: 0.44,
    isCut: true,
    showEdges: e,
    mat: pvcPipeMat(0xdbeafe, 0.44)
  });

  // -------------------------------------------------------------------------
  // 5. GLUED Domed Pressure PVC Top End Cap + PG7/M12 Gland + 4-Core Cable (on Piece 3)
  // -------------------------------------------------------------------------
  const yTopCap = yCavBot + st.cavityHeightMm;
  const topCapGrp = new THREE.Group();
  const capProfile = [
    [cav.od / 2, yTopCap - 6], [rCs, yTopCap - 6], [rCs, yTopCap + 10],
    [rCs - 2.2, yTopCap + 16.5], [19.8, yTopCap + 19.5], [6.25, yTopCap + 19.5],
    [6.25, yTopCap + 11], [cav.id / 2, yTopCap + 11], [cav.id / 2, yTopCap - 6],
    [cav.od / 2, yTopCap - 6]
  ];
  addWithEdges(topCapGrp, makeLatheArcGeo(capProfile, startDeg, spanDeg, 64), fittingMat(0x9fb0c2, 0.28), e);
  addCementFillet(topCapGrp, cav.od / 2 + 0.2, yTopCap - 6, startDeg, spanDeg, 0.95);

  const glandBoss = new THREE.Mesh(
    meshDataToGeo(buildGlandBossMeshData()),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.32, metalness: 0.08, bumpMap: tex.fittingBump, bumpScale: 0.14, side: THREE.DoubleSide })
  );
  glandBoss.position.y = yTopCap + 19.5;
  topCapGrp.add(glandBoss);

  const glandHex = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.6, 13, 6), rubberMat);
  glandHex.position.y = yTopCap + 36;
  const glandRing = new THREE.Mesh(new THREE.TorusGeometry(7.2, 1.3, 10, 24), rubberMat);
  glandRing.rotation.x = Math.PI / 2;
  glandRing.position.y = yTopCap + 43;
  const glandDome = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 7.6, 11, 20), rubberMat);
  glandDome.position.y = yTopCap + 48.5;
  topCapGrp.add(glandHex, glandRing, glandDome);

  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, yTopCap + 54, 0),
    new THREE.Vector3(0, yTopCap + 78, 0),
    new THREE.Vector3(18, yTopCap + 96, 0),
    new THREE.Vector3(62, yTopCap + 98, 0)
  ]);
  topCapGrp.add(new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 28, 3.2, 12, false),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.46, bumpMap: tex.rubberBump, bumpScale: 0.08 })
  ));
  mountCtx.cavityGroup.add(topCapGrp);
  mountCtx.parts.unionCap = topCapGrp;

  // -------------------------------------------------------------------------
  // 6. Sliding DN15 Probe Pipe + Domed End Caps + 3xM2 Brass Core
  // -------------------------------------------------------------------------
  const probeSlideY = st.reducerSlideMm - 35;
  const dn15TopY = st.capPlacement === 'above_reducer'
    ? yExpandTop + 12 + probeSlideY * 0.4
    : yReducerBase - 8 + probeSlideY * 0.4;
  const dn15BotY = -188 + probeSlideY * 0.4;
  const dn15Len = dn15TopY - dn15BotY;

  addStenciledPipe(mountCtx.probeGroup, {
    rIn: MOUNT_PVC.dn15.id / 2,
    rOut: MOUNT_PVC.dn15.od / 2,
    y0: dn15BotY,
    len: dn15Len,
    startDeg,
    spanDeg,
    tex: tex.stencilDn15,
    opacity: 0.78,
    isCut,
    showEdges: e,
    mat: pvcPipeMat(0xeef2f6, 0.78)
  });

  // Domed Top & Bottom AS/NZS 1477 DN15 End Caps
  const rCap = st.dn15CapOdMm / 2;
  const topCapProfile = [
    [MOUNT_PVC.dn15.od / 2, dn15TopY - 4], [rCap, dn15TopY - 4],
    [rCap, dn15TopY + 11], [rCap - 1.2, dn15TopY + 15],
    [rCap - 4.0, dn15TopY + 17.5], [2.6, dn15TopY + 18],
    [2.6, dn15TopY + 12], [MOUNT_PVC.dn15.id / 2, dn15TopY + 12],
    [MOUNT_PVC.dn15.id / 2, dn15TopY - 4], [MOUNT_PVC.dn15.od / 2, dn15TopY - 4]
  ];
  addWithEdges(mountCtx.probeGroup, makeLatheArcGeo(topCapProfile, startDeg, spanDeg, 48), fittingMat(0x9fb0c2, 0.28), e);
  addCementFillet(mountCtx.probeGroup, MOUNT_PVC.dn15.od / 2 + 0.15, dn15TopY - 4, startDeg, spanDeg, 0.65);

  const botCapProfile = [
    [0.01, dn15BotY - 3], [rCap - 4.0, dn15BotY - 2.6], [rCap - 1.2, dn15BotY - 0.5],
    [rCap, dn15BotY + 3.5], [rCap, dn15BotY + 22], [MOUNT_PVC.dn15.od / 2, dn15BotY + 22],
    [MOUNT_PVC.dn15.id / 2, dn15BotY + 22], [MOUNT_PVC.dn15.id / 2, dn15BotY + 2],
    [0.01, dn15BotY + 2], [0.01, dn15BotY - 3]
  ];
  addWithEdges(mountCtx.probeGroup, makeLatheArcGeo(botCapProfile, startDeg, spanDeg, 48), fittingMat(0x9fb0c2, 0.28), e);
  addCementFillet(mountCtx.probeGroup, MOUNT_PVC.dn15.od / 2 + 0.15, dn15BotY + 22, startDeg, spanDeg, 0.65);

  // Amber Epoxy Wire-Exit Plug on top DN15 cap
  const epoxy = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.2, 6, 20),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.20, transparent: true, opacity: 0.90 })
  );
  epoxy.position.y = dn15TopY + 19;
  mountCtx.probeGroup.add(epoxy);

  // Inner 3xM2 Brass Rods + 2x20 mm Translucent Nylon Spacers
  const pcdR = 4.75;
  for (const deg of [90, 210, 330]) {
    const a = THREE.MathUtils.degToRad(deg);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, dn15Len - 16, 12), brassMat);
    rod.position.set(pcdR * Math.cos(a), dn15BotY + dn15Len / 2 + 4, -pcdR * Math.sin(a));
    mountCtx.probeGroup.add(rod);
  }
  const spacerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, transparent: true, opacity: 0.86 });
  for (let y = dn15BotY + 42; y < dn15TopY - 26; y += 45) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 40, 12), spacerMat);
    sp.position.set(0, y, -pcdR);
    mountCtx.probeGroup.add(sp);
  }

  // -------------------------------------------------------------------------
  // 7. Internal Vertical Electronics Sled (Arduino Nano + LiFePO4 + Divider)
  // -------------------------------------------------------------------------
  const sledY = yExpandTop + 44;
  const sledMesh = new THREE.Mesh(
    meshDataToGeo(buildMcuSledMeshData({ width: st.cavitySize === 'DN40' ? 35 : 44, length: 98, thick: 2.8 })),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.34, metalness: 0.08, transparent: true, opacity: 0.84 })
  );
  sledMesh.rotation.x = Math.PI / 2;
  sledMesh.position.set(0, sledY + 38, 0);
  mountCtx.elecGroup.add(sledMesh);

  const nanoPcb = addWithEdges(
    mountCtx.elecGroup, new THREE.BoxGeometry(18.0, 45.0, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.42 }), true, 0x0f766e, 0.55
  );
  nanoPcb.position.set(0, sledY + 52, 4.5);
  const nanoChip = new THREE.Mesh(new THREE.BoxGeometry(7.0, 7.0, 1.5), rubberMat);
  nanoChip.position.set(0, sledY + 50, 6.0);
  const nanoUsb = new THREE.Mesh(new THREE.BoxGeometry(8.0, 9.0, 4.2), ssMat);
  nanoUsb.position.set(0, sledY + 71, 6.2);
  mountCtx.elecGroup.add(nanoChip, nanoUsb);

  const perf = addWithEdges(
    mountCtx.elecGroup, new THREE.BoxGeometry(22.0, 26.0, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.52 }), true
  );
  perf.position.set(0, sledY + 12, 4.2);

  const batMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(cell.diaMm / 2, cell.diaMm / 2, cell.lenMm, 24),
    new THREE.MeshStandardMaterial({ color: st.backupType === 'supercap' ? 0x2563eb : 0xf97316, roughness: 0.30, metalness: 0.14 })
  );
  batMesh.position.set(0, sledY + 42, -cell.diaMm / 2 - 2.2);
  mountCtx.elecGroup.add(batMesh);

  const wireCols = [0x1e293b, 0x38bdf8, 0x34d399];
  [-2.5, 0, 2.5].forEach((ox, idx) => {
    const wc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox, dn15TopY + 19, 0),
      new THREE.Vector3(ox * 1.4, sledY, 3.0),
      new THREE.Vector3(ox * 2.0, sledY + 12, 4.0)
    ]);
    mountCtx.elecGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(wc, 14, 0.7, 6, false),
      new THREE.MeshStandardMaterial({ color: wireCols[idx], roughness: 0.5 })
    ));
  });
  mountCtx.elecGroup.visible = st.showElectronics;

  // -------------------------------------------------------------------------
  // 8. Perforated Outer Shroud (DN65 or DN80) with Equalization Hole Rings!
  // -------------------------------------------------------------------------
  if (st.shroudSize !== 'none') {
    const sh = st.shroudSize === '65' ? MOUNT_PVC.dn65 : MOUNT_PVC.dn80;
    const shTopY = st.shroudMount === 'suspended' ? yRoof - 8.5 : yRoof - 34;
    const shLen = 178;
    addStenciledPipe(mountCtx.shroudGroup, {
      rIn: sh.id / 2,
      rOut: sh.od / 2,
      y0: shTopY - shLen,
      len: shLen,
      startDeg,
      spanDeg,
      tex: st.shroudSize === '65' ? tex.stencilDn65 : tex.stencilDn80,
      opacity: 0.36,
      isCut: true,
      showEdges: e,
      mat: pvcPipeMat(0x94a3b8, 0.34)
    });

    // Recessed circular equalization drill-hole rings along outer shroud
    const holeGeo = new THREE.CylinderGeometry(3.0, 3.0, 4.4, 14);
    holeGeo.rotateZ(Math.PI / 2);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.72 });
    for (let ry = shTopY - 28; ry >= shTopY - shLen + 24; ry -= 36) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const deg = THREE.MathUtils.radToDeg(a);
        if (isCut && ((deg > startDeg + spanDeg) || (deg < startDeg))) continue;
        const hm = new THREE.Mesh(holeGeo, holeMat);
        hm.position.set(((sh.od + sh.id) / 4) * Math.cos(a), ry, -((sh.od + sh.id) / 4) * Math.sin(a));
        hm.rotation.y = a;
        mountCtx.shroudGroup.add(hm);
      }
    }

    if (st.shroudMount === 'suspended') {
      for (const deg of [135, 225]) {
        if (isCut && ((deg > startDeg + spanDeg) || (deg < startDeg))) continue;
        const a = THREE.MathUtils.degToRad(deg);
        const br = new THREE.Mesh(new THREE.BoxGeometry(3.5, 20, 14), ssMat);
        br.position.set((sh.od / 2 - 2) * Math.cos(a), yRoof - 16, -(sh.od / 2 - 2) * Math.sin(a));
        br.rotation.y = a;
        mountCtx.shroudGroup.add(br);
      }
    }
  }
  mountCtx.shroudGroup.visible = st.showShroud;

  // -------------------------------------------------------------------------
  // 9. Translucent Tall 9-Deck Float Preview Inside Shroud
  // -------------------------------------------------------------------------
  const floatOd = st.shroudSize === '65' ? 48.3 : 60.3;
  const flMesh = new THREE.Mesh(
    makeBeveledArcTubeGeo(12.2, floatOd / 2, 118, startDeg, spanDeg, 48, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.36, transparent: true, opacity: 0.30, side: THREE.DoubleSide })
  );
  flMesh.position.y = -152 + probeSlideY * 0.2;
  mountCtx.floatPreviewGroup.add(flMesh);
  mountCtx.floatPreviewGroup.visible = st.showFloat;

  updateMountKinematics();
}

export function updateMountKinematics() {
  const e = mountState.explode;
  const u = mountState.unionOpen;
  // Unscrewing the mid barrel union (u: 0..1) rotates the nut and lifts ALL of Piece 3 straight off!
  const piece3Lift = e * 56 + u * 62;
  if (mountCtx.cavityGroup) mountCtx.cavityGroup.position.y = piece3Lift;
  if (mountCtx.elecGroup) mountCtx.elecGroup.position.y = piece3Lift + e * 24;
  if (mountCtx.unionGroup) mountCtx.unionGroup.position.y = e * 28;
  if (mountCtx.parts.unionNut) {
    mountCtx.parts.unionNut.position.y = u * 18;
    mountCtx.parts.unionNut.rotation.y = u * Math.PI * 2.5;
  }
  if (mountCtx.probeGroup) mountCtx.probeGroup.position.y = -e * 38;
  if (mountCtx.shroudGroup) mountCtx.shroudGroup.position.y = -e * 52;
  if (mountCtx.floatPreviewGroup) mountCtx.floatPreviewGroup.position.y = -e * 48;
  mountCtx.needsRender = true;
}

export function flyMountCamera(pos, target) {
  if (!mountCtx.camera || !mountCtx.controls) return;
  mountCamLerp.active = true;
  mountCamLerp.t = 0;
  mountCamLerp.startPos = mountCtx.camera.position.clone();
  mountCamLerp.endPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
  mountCamLerp.startTarget = mountCtx.controls.target.clone();
  mountCamLerp.endTarget = new THREE.Vector3(target[0], target[1], target[2]);
  mountCtx.needsRender = true;
}

export function setMountCameraPreset(preset) {
  mountState.activeCam = preset;
  const yRed = mountState.standHeightMm + 19;
  const yCav = mountState.standHeightMm + 72 + mountState.cavityHeightMm * 0.5;
  const yUni = mountState.standHeightMm + 72 + mountState.cavityHeightMm + 28;
  if (preset === 'reducer' || preset === 'bush') {
    flyMountCamera([98, yRed + 18, 108], [0, yRed, 0]);
  } else if (preset === 'cavity') {
    flyMountCamera([115, yCav + 16, 130], [0, yCav, 0]);
  } else if (preset === 'union') {
    flyMountCamera([175, yUni + 80, 195], [12, yUni + 48, 0]);
  } else if (preset === 'flange') {
    flyMountCamera([115, 42, 125], [0, 4, 0]);
  } else if (preset === 'side') {
    flyMountCamera([0, 125, 460], [0, 125, 0]);
  } else {
    flyMountCamera([445, 295, 510], [0, 145, 0]);
  }
}

export function stepMountAnimation(dt) {
  if (mountState.autoExplode) {
    mountState.explode += dt * 0.34 * mountState.autoExplodeDir;
    if (mountState.explode >= 1) { mountState.explode = 1; mountState.autoExplodeDir = -1; }
    else if (mountState.explode <= 0) { mountState.explode = 0; mountState.autoExplodeDir = 1; }
    updateMountKinematics();
  }
  if (mountCamLerp.active) {
    mountCamLerp.t = Math.min(1, mountCamLerp.t + dt * 2.6);
    const k = 1 - Math.pow(1 - mountCamLerp.t, 3);
    mountCtx.camera.position.lerpVectors(mountCamLerp.startPos, mountCamLerp.endPos, k);
    mountCtx.controls.target.lerpVectors(mountCamLerp.startTarget, mountCamLerp.endTarget, k);
    if (mountCamLerp.t >= 1) mountCamLerp.active = false;
    mountCtx.needsRender = true;
  }
  mountCtx.controls.update();
  if (mountCtx.needsRender) {
    mountCtx.renderer.render(mountCtx.scene, mountCtx.camera);
    mountCtx.needsRender = false;
  }
}
