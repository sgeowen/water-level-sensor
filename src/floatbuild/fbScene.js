/**
 * High-Fidelity Three.js 3D Cutaway Scene for Float Casing Construction (float-build-cad.html, v4.3).
 * Reuses mountPvcFidelity.js (RoomEnvironment studio reflections, AS/NZS 1477 white pressure PVC
 * vs AS/NZS 1260 grey DWV PVC, bevelled edges, lathe-profiled sockets & blue gap-fill cement beads).
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { fbState, fbCtx, fbCamLerp } from './fbState.js';
import { FB_OPTIONS, evaluateFloatBuild } from './fbPhysics.js';
import {
  createPvcStencilTexture,
  createMouldedPvcBumpTexture,
  makeLatheArcGeo,
  makeBeveledArcTubeGeo,
  makePipeStencilOverlayGeo
} from '../mount/mountPvcFidelity.js';

let _tex = null;
function getTex() {
  if (_tex) return _tex;
  _tex = {
    dn15: createPvcStencilTexture('DN15', '21.3', 'PN18', 2),
    dn20: createPvcStencilTexture('DN20', '26.7', 'PN18', 1),
    dn25: createPvcStencilTexture('DN25', '33.5', 'PN18', 1),
    dn40: createPvcStencilTexture('DN40', '48.3', 'PN18', 1),
    dn50: createPvcStencilTexture('DN50', '60.3', 'PN18', 1),
    dwv50: createPvcStencilTexture('DWV 50', '55.8', 'AS/NZS 1260', 1),
    dwv100: createPvcStencilTexture('DWV 100', '110.2', 'AS/NZS 1260', 1),
    bump: createMouldedPvcBumpTexture()
  };
  return _tex;
}

function cutParams() {
  if (fbState.cutMode === 'half') return { startDeg: 90, spanDeg: 185 };
  if (fbState.cutMode === 'quarter') return { startDeg: 55, spanDeg: 255 };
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

function addWithEdges(parent, geo, mat, showEdges, edgeColor = 0x0f172a, edgeOp = 0.28) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (showEdges) {
    const e = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 36),
      new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: edgeOp })
    );
    m.add(e);
  }
  parent.add(m);
  return m;
}

function addCementBead(parent, r, y, startDeg, spanDeg, tubeR = 0.95) {
  if (!fbState.showGlue) return;
  const arc = THREE.MathUtils.degToRad(Math.max(15, Math.min(360, spanDeg)));
  const g = new THREE.TorusGeometry(r, tubeR, 10, 48, arc);
  g.rotateX(Math.PI / 2);
  g.rotateY(-THREE.MathUtils.degToRad(startDeg));
  const m = new THREE.Mesh(
    g,
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.14, metalness: 0.04, transparent: true, opacity: 0.68 })
  );
  m.position.y = y;
  parent.add(m);
}

export function initFloatBuildScene(container) {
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

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 2200);
  camera.position.set(235, 118, 275);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 40;
  controls.maxDistance = 720;
  controls.target.set(0, 0, 0);
  controls.addEventListener('change', () => { fbCtx.needsRender = true; });
  controls.addEventListener('start', () => { fbCamLerp.active = false; });

  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x1e293b, 0.72));
  const key = new THREE.DirectionalLight(0xffffff, 1.48);
  key.position.set(145, 215, 165);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { near: 20, far: 640, left: -160, right: 160, top: 200, bottom: -200 });
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x93c5fd, 0.62);
  fill.position.set(-150, 75, -110);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xfef08a, 0.44);
  rim.position.set(20, -140, 100);
  scene.add(rim);

  const grid = new THREE.GridHelper(320, 24, 0x1e3a5f, 0x111c30);
  grid.position.y = -150;
  scene.add(grid);

  const rootGroup = new THREE.Group();
  const floatGroup = new THREE.Group();
  const outerPipeGrp = new THREE.Group();
  const topCouplingGrp = new THREE.Group();
  const botCouplingGrp = new THREE.Group();
  const topReducerGrp = new THREE.Group();
  const botReducerGrp = new THREE.Group();
  const innerPipeGrp = new THREE.Group();
  const carrierGrp = new THREE.Group();
  const guideGrp = new THREE.Group();
  const shroudGrp = new THREE.Group();
  const waterGrp = new THREE.Group();

  floatGroup.add(
    innerPipeGrp, carrierGrp, outerPipeGrp,
    topCouplingGrp, botCouplingGrp, topReducerGrp, botReducerGrp
  );
  rootGroup.add(floatGroup, guideGrp, shroudGrp, waterGrp);
  scene.add(rootGroup);

  Object.assign(fbCtx, {
    scene, camera, renderer, controls, rootGroup, floatGroup,
    outerPipeGrp, topCouplingGrp, botCouplingGrp, topReducerGrp, botReducerGrp,
    innerPipeGrp, carrierGrp, guideGrp, shroudGrp, waterGrp
  });

  window.addEventListener('resize', () => {
    const nw = Math.max(container.clientWidth, 320);
    const nh = Math.max(container.clientHeight, 320);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
    fbCtx.needsRender = true;
  });

  rebuildFloatBuildScene();
}

export function rebuildFloatBuildScene() {
  [
    fbCtx.outerPipeGrp, fbCtx.topCouplingGrp, fbCtx.botCouplingGrp,
    fbCtx.topReducerGrp, fbCtx.botReducerGrp, fbCtx.innerPipeGrp,
    fbCtx.carrierGrp, fbCtx.guideGrp, fbCtx.shroudGrp, fbCtx.waterGrp
  ].forEach(disposeGroup);

  const ev = evaluateFloatBuild(fbState);
  fbCtx.latestEval = ev;
  const { opt, lengthMm } = ev;
  const { startDeg, spanDeg } = cutParams();
  const isCut = spanDeg < 359;
  const tex = getTex();
  const e = fbState.showEdges;

  // Distinct authentic Australian PVC materials:
  // White AS/NZS 1477 Pressure PVC vs Grey AS/NZS 1260 DWV PVC!
  const whitePressMat = (opacity = 0.94) => new THREE.MeshStandardMaterial({
    color: 0xeaf0f6, roughness: 0.24, metalness: 0.03,
    bumpMap: tex.bump, bumpScale: 0.08,
    transparent: opacity < 0.99, opacity, side: THREE.DoubleSide
  });
  const greyDwvMat = (opacity = 0.92) => new THREE.MeshStandardMaterial({
    color: 0x8e99a8, roughness: 0.30, metalness: 0.04,
    bumpMap: tex.bump, bumpScale: 0.14,
    transparent: opacity < 0.99, opacity, side: THREE.DoubleSide
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe5c158, metalness: 0.88, roughness: 0.24 });
  const halfLen = lengthMm / 2;

  // -------------------------------------------------------------------------
  // 1. Stationary DN15 Probe Guide Pipe + 3xM2 Brass Rods & Nylon Spacers
  // -------------------------------------------------------------------------
  const guideH = 310;
  const dn15Body = addWithEdges(
    fbCtx.guideGrp,
    makeBeveledArcTubeGeo(8.5, 10.65, guideH, startDeg, spanDeg, 48, 0.35),
    new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.32, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
    e, 0x334155, 0.22
  );
  dn15Body.position.y = -guideH / 2;
  const pcdR = 4.75;
  for (const deg of [90, 210, 330]) {
    const a = THREE.MathUtils.degToRad(deg);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, guideH - 12, 10), brassMat);
    rod.position.set(pcdR * Math.cos(a), 0, -pcdR * Math.sin(a));
    fbCtx.guideGrp.add(rod);
  }
  const spMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, transparent: true, opacity: 0.82 });
  for (let y = -112; y <= 112; y += 45) {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 40, 10), spMat);
    sp.position.set(0, y, -pcdR);
    fbCtx.guideGrp.add(sp);
  }
  fbCtx.guideGrp.visible = fbState.showGuide;

  // -------------------------------------------------------------------------
  // 2. Inner Continuous DN20 / DN25 Pressure Guide Pipe
  // -------------------------------------------------------------------------
  if (opt.id !== 'pdf_baseline') {
    const innerH = ev.totalHeightMm;
    const inMesh = addWithEdges(
      fbCtx.innerPipeGrp,
      makeBeveledArcTubeGeo(opt.innerId / 2, opt.innerOd / 2, innerH, startDeg, spanDeg, 56, 0.35),
      whitePressMat(0.92), e
    );
    inMesh.position.y = -innerH / 2;
    const ov = new THREE.Mesh(
      makePipeStencilOverlayGeo(opt.innerOd / 2, innerH, startDeg, spanDeg, 56),
      new THREE.MeshStandardMaterial({ map: opt.innerOd > 30 ? tex.dn25 : tex.dn20, roughness: 0.28, transparent: true, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    ov.position.y = -innerH / 2;
    fbCtx.innerPipeGrp.add(ov);
  }

  // -------------------------------------------------------------------------
  // 3. Internal Tall 9-Deck PETG Magnet Carrier Preview (Seated on Inner Pipe!)
  // -------------------------------------------------------------------------
  if (opt.id !== 'pdf_baseline') {
    const rCarIn = opt.innerOd / 2 + 0.25;
    const rCarOut = Math.min(opt.outerId / 2 - 1.2, rCarIn + 8.0);
    const deckCols = [0x38bdf8, 0xf97316, 0x22c55e, 0xa855f7, 0xeab308, 0xec4899, 0x14b8a6, 0xef4444, 0x6366f1];
    const stepY = Math.min(14.5, (lengthMm - 28) / 9);
    const yStart = -4.5 * stepY;
    for (let i = 0; i < 9; i++) {
      const dm = addWithEdges(
        fbCtx.carrierGrp,
        makeBeveledArcTubeGeo(rCarIn, rCarOut, stepY - 1.2, startDeg, spanDeg, 36, 0.25),
        new THREE.MeshStandardMaterial({ color: deckCols[i], roughness: 0.38, metalness: 0.08, side: THREE.DoubleSide }),
        e, 0x0f172a, 0.25
      );
      dm.position.y = yStart + i * stepY;
    }
  }
  fbCtx.carrierGrp.visible = fbState.showCarrier;

  // -------------------------------------------------------------------------
  // 4. Outer Float Casing & End Fittings (Specific to Each Considered Option!)
  // -------------------------------------------------------------------------
  if (opt.id === 'dwv50_hybrid') {
    // OPTION 1 (WINNER): 5-Part Concentric Stack over DN20!
    // Center: 50 mm Grey DWV Pipe (55.8 OD / 51.4 ID)
    const pipeMesh = addWithEdges(
      fbCtx.outerPipeGrp,
      makeBeveledArcTubeGeo(opt.outerId / 2, opt.outerOd / 2, lengthMm, startDeg, spanDeg, 64, 0.4),
      greyDwvMat(0.84), e
    );
    pipeMesh.position.y = -halfLen;
    const dwvOv = new THREE.Mesh(
      makePipeStencilOverlayGeo(opt.outerOd / 2, lengthMm, startDeg, spanDeg, 64),
      new THREE.MeshStandardMaterial({ map: tex.dwv50, color: 0xadb7c4, roughness: 0.32, transparent: true, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    dwvOv.position.y = -halfLen;
    fbCtx.outerPipeGrp.add(dwvOv);

    // Top & Bottom Grey 50 mm DWV Straight Couplings (62.0 OD / 55.9 ID female socket)
    const mkDwvCoupling = (grp, dir) => {
      const yPipeEnd = dir * halfLen;
      const y0 = dir > 0 ? yPipeEnd - 18 : yPipeEnd - 22;
      const y1 = y0 + 40;
      const rIn = opt.couplingId / 2;
      const rOut = opt.couplingOd / 2;
      const prof = [
        [rIn, y0], [rOut - 0.8, y0], [rOut, y0 + 1.2], [rOut, y1 - 1.2],
        [rOut - 0.8, y1], [rIn, y1], [rIn, y0 + 21],
        [opt.outerId / 2 + 0.6, y0 + 20.5], [opt.outerId / 2 + 0.6, y0 + 19.5],
        [rIn, y0 + 19], [rIn, y0]
      ];
      addWithEdges(grp, makeLatheArcGeo(prof, startDeg, spanDeg, 64), greyDwvMat(0.95), e);
      // Blue gap-filling cement bead at pipe->coupling AND coupling->40x20 nest!
      addCementBead(grp, opt.outerOd / 2 + 0.3, dir > 0 ? y0 : y1, startDeg, spanDeg, 0.85);
      addCementBead(grp, opt.reducerSocketOd / 2 + 0.2, dir > 0 ? y1 : y0, startDeg, spanDeg, 1.05);
    };
    mkDwvCoupling(fbCtx.topCouplingGrp, +1);
    mkDwvCoupling(fbCtx.botCouplingGrp, -1);

    // Top & Bottom White Holman 40x20 mm Pressure Reducing Couplings nested INSIDE the 50 mm DWV Couplings!
    const mk40x20Pressure = (grp, dir) => {
      const yBase = dir > 0 ? halfLen + 4 : -halfLen - 4;
      const r20In = opt.innerOd / 2;
      const r20Out = r20In + 4.2;
      const r40Out = opt.reducerSocketOd / 2; // ~27.75 mm (nests cleanly inside 27.95 mm DWV50 socket!)
      const r40In = 48.3 / 2;
      const p = dir > 0
        ? [
            [r40In, yBase], [r40Out, yBase], [r40Out, yBase + 19],
            [r20Out, yBase + 27], [r20Out, yBase + 42], [r20Out - 0.8, yBase + 43],
            [r20In, yBase + 43], [r20In, yBase + 22], [r40In, yBase + 15], [r40In, yBase]
          ]
        : [
            [r40In, yBase], [r40In, yBase - 15], [r20In, yBase - 22],
            [r20In, yBase - 43], [r20Out - 0.8, yBase - 43], [r20Out, yBase - 42],
            [r20Out, yBase - 27], [r40Out, yBase - 19], [r40Out, yBase], [r40In, yBase]
          ];
      addWithEdges(grp, makeLatheArcGeo(p, startDeg, spanDeg, 64), whitePressMat(0.97), e);
      addCementBead(grp, r20In + 0.25, dir > 0 ? yBase + 43 : yBase - 43, startDeg, spanDeg, 0.75);
    };
    mk40x20Pressure(fbCtx.topReducerGrp, +1);
    mk40x20Pressure(fbCtx.botReducerGrp, -1);

  } else if (opt.id === 'dn50_pressure' || opt.id === 'dn40_pressure') {
    // All-Pressure DN50 or DN40
    const pipeMesh = addWithEdges(
      fbCtx.outerPipeGrp,
      makeBeveledArcTubeGeo(opt.outerId / 2, opt.outerOd / 2, lengthMm, startDeg, spanDeg, 64, 0.4),
      whitePressMat(0.84), e
    );
    pipeMesh.position.y = -halfLen;
    const ov = new THREE.Mesh(
      makePipeStencilOverlayGeo(opt.outerOd / 2, lengthMm, startDeg, spanDeg, 64),
      new THREE.MeshStandardMaterial({ map: opt.id === 'dn50_pressure' ? tex.dn50 : tex.dn40, roughness: 0.28, transparent: true, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    ov.position.y = -halfLen;
    fbCtx.outerPipeGrp.add(ov);

    for (const [grp, dir] of [[fbCtx.topReducerGrp, +1], [fbCtx.botReducerGrp, -1]]) {
      const yB = dir * (halfLen - 12);
      const rIn = opt.innerOd / 2;
      const rInS = rIn + 4.2;
      const rOut = opt.outerOd / 2;
      const rOutS = opt.maxCollarOd / 2;
      const prof = dir > 0
        ? [[rOut, yB], [rOutS, yB], [rOutS, yB + 16], [rInS, yB + 27], [rInS, yB + 38], [rIn, yB + 38], [rIn, yB + 20], [opt.outerId / 2, yB + 12], [rOut, yB]]
        : [[rOut, yB], [opt.outerId / 2, yB - 12], [rIn, yB - 20], [rIn, yB - 38], [rInS, yB - 38], [rInS, yB - 27], [rOutS, yB - 16], [rOutS, yB], [rOut, yB]];
      addWithEdges(grp, makeLatheArcGeo(prof, startDeg, spanDeg, 64), whitePressMat(0.96), e);
      addCementBead(grp, rOut + 0.25, yB, startDeg, spanDeg, 0.9);
    }

  } else if (opt.id === 'foam_collar') {
    const fm = addWithEdges(
      fbCtx.outerPipeGrp,
      makeBeveledArcTubeGeo(opt.innerOd / 2 + 0.2, opt.outerOd / 2, lengthMm, startDeg, spanDeg, 56, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.78, metalness: 0.02, transparent: true, opacity: 0.76, side: THREE.DoubleSide }),
      e
    );
    fm.position.y = -halfLen;

  } else if (opt.id === 'dwv100_taper') {
    // Eccentric 100x50 Level Invert Taper — shifted by +27 mm on X so tilt/clash is unmistakably visible!
    const offX = opt.eccentricOffsetMm;
    const pipeMesh = addWithEdges(
      fbCtx.outerPipeGrp,
      makeBeveledArcTubeGeo(opt.outerId / 2, opt.outerOd / 2, lengthMm * 0.7, startDeg, spanDeg, 64, 0.4),
      greyDwvMat(0.75), e
    );
    pipeMesh.position.set(offX, -lengthMm * 0.35, 0);
    // Offset eccentric cones at top & bottom
    for (const [grp, dir] of [[fbCtx.topCouplingGrp, +1], [fbCtx.botCouplingGrp, -1]]) {
      const cone = addWithEdges(
        grp,
        new THREE.CylinderGeometry(dir > 0 ? 28 : 55, dir > 0 ? 55 : 28, 36, 48, 1, false),
        greyDwvMat(0.86), e
      );
      cone.position.set(offX * 0.5, dir * (lengthMm * 0.35 + 18), 0);
    }

  } else {
    // PDF Baseline DN25 Single Pipe (sinks!)
    const pm = addWithEdges(
      fbCtx.outerPipeGrp,
      makeBeveledArcTubeGeo(opt.outerId / 2, opt.outerOd / 2, lengthMm, startDeg, spanDeg, 48, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xfca5a5, roughness: 0.35, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
      e
    );
    pm.position.y = -halfLen;
  }

  // -------------------------------------------------------------------------
  // 5. Optional Outer Shroud (DN65 / DN80) + Waterline Plane
  // -------------------------------------------------------------------------
  if (ev.shroudId) {
    const shCol = ev.shroudFits ? 0x64748b : 0xf43f5e;
    const sh = addWithEdges(
      fbCtx.shroudGrp,
      makeBeveledArcTubeGeo(ev.shroudId / 2, ev.shroudId / 2 + 3.5, 290, 120, 200, 48, 0.3),
      new THREE.MeshStandardMaterial({ color: shCol, roughness: 0.48, transparent: true, opacity: ev.shroudFits ? 0.24 : 0.38, side: THREE.DoubleSide }),
      e
    );
    sh.position.y = -145;
  }
  fbCtx.shroudGrp.visible = fbState.showShroud;

  const wDisk = new THREE.Mesh(
    new THREE.RingGeometry(opt.outerOd / 2 + 1.5, 118, 56),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.12, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  wDisk.rotation.x = -Math.PI / 2;
  wDisk.position.y = ev.floats ? -halfLen + (ev.draftPct / 100) * lengthMm : halfLen + 28;
  fbCtx.waterGrp.add(wDisk);
  fbCtx.waterGrp.visible = fbState.showWater;

  updateFloatBuildKinematics();
  return ev;
}

export function updateFloatBuildKinematics() {
  const e = fbState.explode;
  if (fbCtx.topCouplingGrp) fbCtx.topCouplingGrp.position.y = e * 34;
  if (fbCtx.botCouplingGrp) fbCtx.botCouplingGrp.position.y = -e * 34;
  if (fbCtx.topReducerGrp) fbCtx.topReducerGrp.position.y = e * 76;
  if (fbCtx.botReducerGrp) fbCtx.botReducerGrp.position.y = -e * 76;
  if (fbCtx.carrierGrp) fbCtx.carrierGrp.position.x = e * 46;
  fbCtx.needsRender = true;
}

export function flyFloatBuildCamera(pos, target) {
  if (!fbCtx.camera || !fbCtx.controls) return;
  fbCamLerp.active = true;
  fbCamLerp.t = 0;
  fbCamLerp.startPos = fbCtx.camera.position.clone();
  fbCamLerp.endPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
  fbCamLerp.startTarget = fbCtx.controls.target.clone();
  fbCamLerp.endTarget = new THREE.Vector3(target[0], target[1], target[2]);
  fbCtx.needsRender = true;
}

export function setFloatBuildCameraPreset(preset) {
  fbState.activeCam = preset;
  const h = (fbState.lengthMm || 165) / 2;
  if (preset === 'joint') {
    flyFloatBuildCamera([86, h + 32, 98], [0, h + 8, 0]);
  } else if (preset === 'section') {
    flyFloatBuildCamera([0, 8, 255], [0, 0, 0]);
  } else if (preset === 'top') {
    flyFloatBuildCamera([0, 265, 0.2], [0, 0, 0]);
  } else if (preset === 'side') {
    flyFloatBuildCamera([240, 12, 0], [0, 0, 0]);
  } else {
    flyFloatBuildCamera([235, 118, 275], [0, 0, 0]);
  }
}

export function stepFloatBuildAnimation(dt) {
  if (fbState.autoExplode) {
    fbState.explode += dt * 0.34 * fbState.autoExplodeDir;
    if (fbState.explode >= 1) { fbState.explode = 1; fbState.autoExplodeDir = -1; }
    else if (fbState.explode <= 0) { fbState.explode = 0; fbState.autoExplodeDir = 1; }
    updateFloatBuildKinematics();
  }
  if (fbCamLerp.active) {
    fbCamLerp.t = Math.min(1, fbCamLerp.t + dt * 2.6);
    const k = 1 - Math.pow(1 - fbCamLerp.t, 3);
    fbCtx.camera.position.lerpVectors(fbCamLerp.startPos, fbCamLerp.endPos, k);
    fbCtx.controls.target.lerpVectors(fbCamLerp.startTarget, fbCamLerp.endTarget, k);
    if (fbCamLerp.t >= 1) fbCamLerp.active = false;
    fbCtx.needsRender = true;
  }
  fbCtx.controls.update();
  if (fbCtx.needsRender) {
    fbCtx.renderer.render(fbCtx.scene, fbCtx.camera);
    fbCtx.needsRender = false;
  }
}
