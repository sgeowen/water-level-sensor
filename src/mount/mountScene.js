/**
 * Three.js 3D CAD Scene — Tank-Top Adjustable DN25 Stand, Reamed DN25xDN15 Reducer,
 * DN40/DN50 Arduino Nano + LiFePO4 Backup Cavity, Barrel Union & PG7 Gland (v4.1).
 *
 * Coordinate System (Y-up, mm):
 *   y = 0 mm    -> Tank Roof Top Datum (flange & gasket sit flush on y = 0!)
 *   y > 0 mm    -> Lower DN25 Stand -> Reamed DN25xDN15 Reducer -> Expanding Reducer
 *                  -> DN40/DN50 Upper Cavity (Nano + 18650 LiFePO4 sled) -> Barrel Union + PG7 Gland
 *   y < 0 mm    -> Tank Roof thickness -> Outer Perforated Shroud (65/80 mm) -> Sealed DN15 Probe
 *                  (with 3xM2 brass rods & 2x20 mm nylon spacers) + Float preview -> Bottom End Cap
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mountState, mountCtx, mountCamLerp } from './mountState.js';
import { MOUNT_PVC, BACKUP_CELLS, evaluateMountDrc } from './mountPhysics.js';
import { buildDn25FlangeMeshData, buildGlandBossMeshData, buildMcuSledMeshData } from './mountStl.js';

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

function makeArcTubeGeo(rIn, rOut, len, startDeg, spanDeg, segs = 48) {
  if (spanDeg >= 359.5) {
    const s = new THREE.Shape();
    s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, rIn, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: segs });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }
  const a0 = THREE.MathUtils.degToRad(startDeg);
  const sp = THREE.MathUtils.degToRad(Math.max(20, Math.min(359, spanDeg)));
  const s = new THREE.Shape();
  s.moveTo(rIn * Math.cos(a0), rIn * Math.sin(a0));
  s.absarc(0, 0, rIn, a0, a0 + sp, false);
  s.lineTo(rOut * Math.cos(a0 + sp), rOut * Math.sin(a0 + sp));
  s.absarc(0, 0, rOut, a0 + sp, a0, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: segs });
  g.rotateX(-Math.PI / 2);
  g.computeVertexNormals();
  return g;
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

function addWithEdges(parent, geo, mat, showEdges, edgeColor = 0x0f172a, edgeOp = 0.35) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (showEdges) {
    const e = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 32),
      new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: edgeOp })
    );
    e.userData.isEdge = true;
    m.add(e);
  }
  parent.add(m);
  return m;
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
  renderer.toneMappingExposure = 1.12;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b13);

  const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 2400);
  camera.position.set(295, 240, 345);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 40;
  controls.maxDistance = 880;
  controls.target.set(0, 125, 0);
  controls.addEventListener('change', () => { mountCtx.needsRender = true; });
  controls.addEventListener('start', () => { mountCamLerp.active = false; });

  // Studio PBR 3-Point Lighting
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.92));
  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(180, 290, 210);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { near: 20, far: 900, left: -240, right: 240, top: 380, bottom: -280 });
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x7dd3fc, 0.65);
  fill.position.set(-190, 120, -140);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xfde68a, 0.42);
  rim.position.set(40, -160, 120);
  scene.add(rim);

  const grid = new THREE.GridHelper(420, 28, 0x1e3a5f, 0x111c30);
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

  const pvcMat = (color = 0xdbe3ec, opacity = 0.88) => new THREE.MeshStandardMaterial({
    color, roughness: 0.34, metalness: 0.05,
    transparent: isCut || opacity < 0.99, opacity: isCut ? Math.min(opacity, 0.82) : opacity,
    side: THREE.DoubleSide
  });
  const fittingMat = (color = 0xcbd5e1) => new THREE.MeshStandardMaterial({
    color, roughness: 0.30, metalness: 0.08, side: THREE.DoubleSide
  });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, side: THREE.DoubleSide });
  const ssMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.24 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe5c158, metalness: 0.85, roughness: 0.26 });

  // -------------------------------------------------------------------------
  // 1. Tank Roof Slab Cutaway (Polyethylene Green/Slate Dome Section)
  // -------------------------------------------------------------------------
  const roofGeo = makeArcTubeGeo(MOUNT_PVC.dn25.od / 2 + 0.3, 128, 8, startDeg, spanDeg, 48);
  const roofMesh = addWithEdges(
    mountCtx.roofGroup,
    roofGeo,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.05, side: THREE.DoubleSide }),
    e, 0x475569, 0.45
  );
  roofMesh.position.y = yRoof - 8;

  // Corrugation ribs on tank roof for scale realism
  for (const r of [64, 92, 118]) {
    const ribGeo = makeArcTubeGeo(r - 3, r + 3, 2.5, startDeg, spanDeg, 40);
    const rib = new THREE.Mesh(ribGeo, new THREE.MeshStandardMaterial({ color: 0x3f4f63, roughness: 0.68, side: THREE.DoubleSide }));
    rib.position.y = yRoof;
    mountCtx.roofGroup.add(rib);
  }
  mountCtx.roofGroup.visible = st.showRoof;

  // -------------------------------------------------------------------------
  // 2. Tank-Roof Flange (3 Toggleable Styles: PVC Flat / Bulkhead / PETG STL)
  // -------------------------------------------------------------------------
  if (st.flangeType === 'pvc_flat') {
    const gasket = new THREE.Mesh(makeArcTubeGeo(17.0, 46.0, 3.0, startDeg, spanDeg, 40), rubberMat);
    gasket.position.y = yRoof;
    mountCtx.flangeGroup.add(gasket);

    const flPlate = addWithEdges(mountCtx.flangeGroup, makeArcTubeGeo(16.9, 46.5, 8.0, startDeg, spanDeg, 40), fittingMat(0xc5d0dc), e);
    flPlate.position.y = yRoof + 3;
    const flHub = addWithEdges(mountCtx.flangeGroup, makeArcTubeGeo(16.8, 25.0, 26.0, startDeg, spanDeg, 36), fittingMat(0xbac6d4), e);
    flHub.position.y = yRoof + 11;

    // 4x 316 SS M5 Bolts on Ø72 mm PCD
    const boltGeo = new THREE.CylinderGeometry(4.5, 4.5, 5.0, 6);
    const shaftGeo = new THREE.CylinderGeometry(2.5, 2.5, 22.0, 12);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const bx = 36 * Math.cos(a), bz = -36 * Math.sin(a);
      if (isCut && Math.sin(a) > 0.2 && startDeg === 90) continue;
      const bHead = new THREE.Mesh(boltGeo, ssMat);
      bHead.position.set(bx, yRoof + 13.5, bz);
      const bShaft = new THREE.Mesh(shaftGeo, ssMat);
      bShaft.position.set(bx, yRoof + 1, bz);
      mountCtx.flangeGroup.add(bHead, bShaft);
    }
  } else if (st.flangeType === 'pvc_bulkhead') {
    const gasket = new THREE.Mesh(makeArcTubeGeo(17.0, 34.0, 4.0, startDeg, spanDeg, 36), rubberMat);
    gasket.position.y = yRoof;
    mountCtx.flangeGroup.add(gasket);
    const topCollar = addWithEdges(mountCtx.flangeGroup, makeArcTubeGeo(16.8, 30.0, 18.0, startDeg, spanDeg, 6), fittingMat(0x94a3b8), e);
    topCollar.position.y = yRoof + 4;
    const backNut = addWithEdges(mountCtx.flangeGroup, makeArcTubeGeo(16.8, 33.0, 14.0, startDeg, spanDeg, 6), fittingMat(0x64748b), e);
    backNut.position.y = yRoof - 22;
  } else {
    // 100% WYSIWYG Watertight PETG Flange STL Mesh!
    const flMesh = new THREE.Mesh(
      meshDataToGeo(buildDn25FlangeMeshData()),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.36, metalness: 0.08, side: THREE.DoubleSide })
    );
    flMesh.position.y = yRoof + 2.5;
    flMesh.castShadow = true;
    mountCtx.flangeGroup.add(flMesh);
    const gasket = new THREE.Mesh(makeArcTubeGeo(17.0, 46.0, 2.5, startDeg, spanDeg, 40), rubberMat);
    gasket.position.y = yRoof;
    mountCtx.flangeGroup.add(gasket);
  }

  // -------------------------------------------------------------------------
  // 3. Continuous DN25 Pipe (Extends Above & Below) + Reamed DN25×DN15 Reducing Bush!
  // -------------------------------------------------------------------------
  const yStandTop = yReducerBase + 58; // Large DN25 pipe runs continuously past the bush!
  const standGeo = makeArcTubeGeo(MOUNT_PVC.dn25.id / 2, MOUNT_PVC.dn25.od / 2, yStandTop + 16, startDeg, spanDeg, 40);
  const standMesh = addWithEdges(mountCtx.standGroup, standGeo, pvcMat(0xe2e8f0, 0.80), e);
  standMesh.position.y = yRoof - 16;

  // Flush DN25×DN15 Reducing Bush seated INSIDE DN25 ID (28.5 mm spigot OD, 21.3 mm reamed bore!)
  const bushBody = addWithEdges(
    mountCtx.standGroup,
    makeArcTubeGeo(MOUNT_PVC.dn15.od / 2 + 0.15, MOUNT_PVC.dn25.id / 2 - 0.05, MOUNT_PVC.dn25.bushLen, startDeg, spanDeg, 40),
    fittingMat(0x94a3b8), e
  );
  bushBody.position.y = yReducerBase;

  // Subtle top lip/flange of the reducing bush (sits flush against DN25 pipe edge / socket)
  const bushLip = addWithEdges(
    mountCtx.standGroup,
    makeArcTubeGeo(MOUNT_PVC.dn15.od / 2 + 0.15, MOUNT_PVC.dn25.bushFlangeOd / 2, 4.0, startDeg, spanDeg, 40),
    fittingMat(0xcbd5e1), e
  );
  bushLip.position.y = yReducerBase + MOUNT_PVC.dn25.bushLen;

  // Highlighted AMBER machined/chamfered internal stop ring (shows where stop is reamed out!)
  const chamferRing = new THREE.Mesh(
    makeArcTubeGeo(MOUNT_PVC.dn15.od / 2 + 0.05, MOUNT_PVC.dn15.od / 2 + 2.6, 5.0, startDeg, spanDeg, 36),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.28, side: THREE.DoubleSide })
  );
  chamferRing.position.y = yReducerBase + 10.5;
  mountCtx.standGroup.add(chamferRing);

  // Expanding DN25 -> DN40/DN50 Socket Transition (sits above the extended DN25 pipe section)
  const expGeo = makeArcTubeGeo(MOUNT_PVC.dn25.id / 2, cav.socketOd / 2, 34, startDeg, spanDeg, 44);
  const expMesh = addWithEdges(mountCtx.cavityGroup, expGeo, fittingMat(0xbecad8), e);
  expMesh.position.y = yReducerTop;

  // -------------------------------------------------------------------------
  // 4. Upper DN40 / DN50 Dry Electronics Cavity Pipe
  // -------------------------------------------------------------------------
  const cavGeo = makeArcTubeGeo(cav.id / 2, cav.od / 2, st.cavityHeightMm, startDeg, spanDeg, 48);
  const cavMesh = addWithEdges(mountCtx.cavityGroup, cavGeo, pvcMat(0xdbeafe, 0.48), e);
  cavMesh.position.y = yExpandTop;

  // -------------------------------------------------------------------------
  // 5. Barrel Union / Threaded Cleanout Coupling + PG7/M12 Gland + 4-Core Cable
  // -------------------------------------------------------------------------
  const uBot = addWithEdges(
    mountCtx.unionGroup,
    makeArcTubeGeo(cav.id / 2, cav.socketOd / 2, 26, startDeg, spanDeg, 44),
    fittingMat(0x94a3b8), e
  );
  uBot.position.y = yCavityTop - 4;

  // Threaded Union Nut Collar (lifts cleanly with unionOpen slider!)
  const nutGrp = new THREE.Group();
  const uNut = addWithEdges(
    nutGrp,
    makeArcTubeGeo(cav.od / 2 + 1.5, cav.unionNutOd / 2, 26, startDeg, spanDeg, 12),
    fittingMat(0x475569), e
  );
  uNut.position.y = yCavityTop + 14;
  // EPDM Union O-ring
  const oRing = new THREE.Mesh(
    new THREE.TorusGeometry(cav.od / 2 + 1.2, 2.2, 12, 40),
    rubberMat
  );
  oRing.rotation.x = Math.PI / 2;
  oRing.position.y = yCavityTop + 22;
  nutGrp.add(oRing);

  // Top Cap + PG7/M12 Cable Gland Boss STL + Black Nylon Gland + 4-Core Cable
  const topCapGrp = new THREE.Group();
  const capLid = addWithEdges(
    topCapGrp,
    makeArcTubeGeo(6.25, cav.socketOd / 2, 18, startDeg, spanDeg, 44),
    fittingMat(0x64748b), e
  );
  capLid.position.y = yCavityTop + 34;

  const glandBoss = new THREE.Mesh(
    meshDataToGeo(buildGlandBossMeshData()),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.1, side: THREE.DoubleSide })
  );
  glandBoss.position.y = yCavityTop + 52;
  topCapGrp.add(glandBoss);

  const glandHex = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 14, 6), rubberMat);
  glandHex.position.y = yCavityTop + 69;
  const glandDome = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 7.8, 10, 16), rubberMat);
  glandDome.position.y = yCavityTop + 81;
  topCapGrp.add(glandHex, glandDome);

  // Exiting 4-core cable (+5V, GND, UART TX 3.3V, RX) to separate ESP32
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, yCavityTop + 86, 0),
    new THREE.Vector3(0, yCavityTop + 114, 0),
    new THREE.Vector3(18, yCavityTop + 132, 0),
    new THREE.Vector3(58, yCavityTop + 134, 0)
  ]);
  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(cableCurve, 24, 3.2, 10, false),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
  );
  topCapGrp.add(cable);

  mountCtx.unionGroup.add(nutGrp, topCapGrp);
  mountCtx.parts.unionNut = nutGrp;
  mountCtx.parts.unionCap = topCapGrp;

  // -------------------------------------------------------------------------
  // 6. Sliding DN15 Probe Tube + Top/Bottom Caps + 3xM2 Brass Core
  // -------------------------------------------------------------------------
  // Position shifts cleanly with reducerSlideMm (default 35 mm!)
  const probeSlideY = st.reducerSlideMm - 35;
  const dn15TopY = st.capPlacement === 'above_reducer'
    ? yExpandTop + 12 + probeSlideY * 0.4
    : yReducerBase - 8 + probeSlideY * 0.4;
  const dn15BotY = -188 + probeSlideY * 0.4;
  const dn15Len = dn15TopY - dn15BotY;

  const dn15Mesh = addWithEdges(
    mountCtx.probeGroup,
    makeArcTubeGeo(MOUNT_PVC.dn15.id / 2, MOUNT_PVC.dn15.od / 2, dn15Len, startDeg, spanDeg, 36),
    pvcMat(0xf1f5f9, 0.72), e
  );
  dn15Mesh.position.y = dn15BotY;

  // Top & Bottom DN15 End Caps
  const capMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.34, side: THREE.DoubleSide });
  const topCap = addWithEdges(
    mountCtx.probeGroup,
    makeArcTubeGeo(2.6, st.dn15CapOdMm / 2, MOUNT_PVC.dn15.capH, startDeg, spanDeg, 32),
    capMat, e
  );
  topCap.position.y = dn15TopY - 4;
  const botCap = addWithEdges(
    mountCtx.probeGroup,
    new THREE.CylinderGeometry(st.dn15CapOdMm / 2, st.dn15CapOdMm / 2, 22, 32),
    capMat, e
  );
  botCap.position.y = dn15BotY + 11;

  // Amber Epoxy Wire-Exit Plug on top DN15 cap
  const epoxy = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.2, 6, 18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, transparent: true, opacity: 0.88 })
  );
  epoxy.position.y = dn15TopY + 18;
  mountCtx.probeGroup.add(epoxy);

  // Inner 3xM2 Brass Rods + 2x20 mm Translucent Nylon Spacers
  const pcdR = 4.75;
  for (const deg of [90, 210, 330]) {
    const a = THREE.MathUtils.degToRad(deg);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, dn15Len - 16, 10), brassMat);
    rod.position.set(pcdR * Math.cos(a), dn15BotY + dn15Len / 2 + 4, -pcdR * Math.sin(a));
    mountCtx.probeGroup.add(rod);
  }
  const spacerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, transparent: true, opacity: 0.85 });
  for (let y = dn15BotY + 42; y < dn15TopY - 26; y += 45) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 40, 10), spacerMat);
    sp.position.set(0, y, -pcdR);
    mountCtx.probeGroup.add(sp);
  }

  // -------------------------------------------------------------------------
  // 7. Internal Vertical Electronics Sled (Arduino Nano + LiFePO4 + Divider)
  // -------------------------------------------------------------------------
  const sledY = yExpandTop + 44;
  // Translucent PETG dual-sided sled plate
  const sledMesh = new THREE.Mesh(
    meshDataToGeo(buildMcuSledMeshData({ width: st.cavitySize === 'DN40' ? 35 : 44, length: 98, thick: 2.8 })),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.08, transparent: true, opacity: 0.82 })
  );
  // Rotate so sled stands vertically facing camera (+Z)
  sledMesh.rotation.x = Math.PI / 2;
  sledMesh.position.set(0, sledY + 38, 0);
  mountCtx.elecGroup.add(sledMesh);

  // Arduino Nano PCB (Front face, +Z side)
  const nanoPcb = addWithEdges(
    mountCtx.elecGroup,
    new THREE.BoxGeometry(18.0, 45.0, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.42 }),
    true, 0x0f766e, 0.6
  );
  nanoPcb.position.set(0, sledY + 52, 4.5);
  const nanoChip = new THREE.Mesh(new THREE.BoxGeometry(7.0, 7.0, 1.5), rubberMat);
  nanoChip.position.set(0, sledY + 50, 6.0);
  const nanoUsb = new THREE.Mesh(new THREE.BoxGeometry(8.0, 9.0, 4.2), ssMat);
  nanoUsb.position.set(0, sledY + 71, 6.2);
  mountCtx.elecGroup.add(nanoChip, nanoUsb);

  // Compact Perfboard: 2x 10k pull-ups + 2x 100nF caps + UART 1k/2k divider
  const perf = addWithEdges(
    mountCtx.elecGroup,
    new THREE.BoxGeometry(22.0, 26.0, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 }),
    true
  );
  perf.position.set(0, sledY + 12, 4.2);

  // Rear Backup Battery / Supercapacitor (Rear face, -Z side)
  const batCol = st.backupType === 'supercap' ? 0x2563eb : 0xf97316;
  const batMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(cell.diaMm / 2, cell.diaMm / 2, cell.lenMm, 22),
    new THREE.MeshStandardMaterial({ color: batCol, roughness: 0.32, metalness: 0.15 })
  );
  batMesh.position.set(0, sledY + 42, -cell.diaMm / 2 - 2.2);
  mountCtx.elecGroup.add(batMesh);

  // 3-wire harness rising from DN15 epoxy plug to sled
  const wireCols = [0x1e293b, 0x38bdf8, 0x34d399];
  [-2.5, 0, 2.5].forEach((ox, idx) => {
    const wc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox, dn15TopY + 19, 0),
      new THREE.Vector3(ox * 1.4, sledY + 0, 3.0),
      new THREE.Vector3(ox * 2.0, sledY + 12, 4.0)
    ]);
    mountCtx.elecGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(wc, 14, 0.7, 6, false),
      new THREE.MeshStandardMaterial({ color: wireCols[idx], roughness: 0.5 })
    ));
  });
  mountCtx.elecGroup.visible = st.showElectronics;

  // -------------------------------------------------------------------------
  // 8. Hanging / Freestanding Outer Perforated Shroud (DN65 or DN80)
  // -------------------------------------------------------------------------
  if (st.shroudSize !== 'none') {
    const sh = st.shroudSize === '65' ? MOUNT_PVC.dn65 : MOUNT_PVC.dn80;
    const shTopY = st.shroudMount === 'suspended' ? yRoof - 8 : yRoof - 34;
    const shLen = 178;
    const shGeo = makeArcTubeGeo(sh.id / 2, sh.od / 2, shLen, startDeg, spanDeg, 48);
    const shMesh = addWithEdges(
      mountCtx.shroudGroup, shGeo,
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
      e
    );
    shMesh.position.y = shTopY - shLen;

    // Suspension brackets when hung from tank roof
    if (st.shroudMount === 'suspended') {
      for (const deg of [45, 225]) {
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
  const flGeo = makeArcTubeGeo(12.2, floatOd / 2, 118, startDeg, spanDeg, 36);
  const flMesh = new THREE.Mesh(
    flGeo,
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  flMesh.position.y = -152 + probeSlideY * 0.2;
  mountCtx.floatPreviewGroup.add(flMesh);
  mountCtx.floatPreviewGroup.visible = st.showFloat;

  updateMountKinematics();
}

export function updateMountKinematics() {
  const e = mountState.explode;
  const u = mountState.unionOpen;
  if (mountCtx.cavityGroup) mountCtx.cavityGroup.position.y = e * 44;
  if (mountCtx.elecGroup) mountCtx.elecGroup.position.y = e * 68;
  if (mountCtx.unionGroup) mountCtx.unionGroup.position.y = e * 96;
  if (mountCtx.parts.unionNut) {
    mountCtx.parts.unionNut.position.y = u * 18;
    mountCtx.parts.unionNut.rotation.y = u * Math.PI * 2.5;
  }
  if (mountCtx.parts.unionCap) {
    mountCtx.parts.unionCap.position.y = u * 44;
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
    flyMountCamera([295, 240, 345], [0, 125, 0]);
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
