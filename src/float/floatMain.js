/**
 * Main Entry Point for the Dedicated Sealed PVC Magnetic Float & Buoyancy Mechanism 3D CAD Pro Viewer.
 * Demand-driven WebGL rendering + on-demand 2K shadow maps for crisp mobile performance.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { floatState, floatCtx } from './floatState.js';
import {
  initFloatMaterials,
  rebuildFloatScene,
  applyFloatExplode,
  updateFloatWaterline,
  setFloatCameraPreset,
  tickFloatCameraLerp
} from './floatScene.js';
import { bindFloatControls, openFloatTab, syncFloatUi, applyWinnerPreset } from './floatControls.js';
import { simulateReedColumnSweep } from './floatPhysics.js';

function initFloatApp() {
  const container = document.getElementById('viewport');
  if (!container) return;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b13);

  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 5000);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.78));
  const key = new THREE.DirectionalLight(0xfffbeb, 1.85);
  key.position.set(180, 340, 260);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 0.95);
  rim.position.set(-200, 180, -220);
  scene.add(rim);

  const grid = new THREE.GridHelper(220, 14, 0x1e3a5f, 0x111c30);
  grid.position.y = -142;
  scene.add(grid);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 16;
  controls.maxDistance = 1200;
  controls.addEventListener('change', () => {
    floatCtx.needsRender = true;
  });

  floatCtx.scene = scene;
  floatCtx.camera = camera;
  floatCtx.renderer = renderer;
  floatCtx.controls = controls;
  initFloatMaterials();

  const params = new URLSearchParams(window.location.search);
  const startCarrier = params.get('mode') === 'carrier';
  if (params.has('rings')) floatState.ringCount = parseInt(params.get('rings'), 10) === 1 ? 1 : 2;
  if (params.has('mpr')) floatState.magsPerRing = parseInt(params.get('mpr'), 10) === 6 ? 6 : 3;
  if (params.has('orient')) {
    const o = params.get('orient');
    if (['horiz', 'vert', 'angle45', 'halbach', 'tapered'].includes(o)) floatState.magOrient = o;
  }
  if (params.has('pitch')) {
    const p = parseFloat(params.get('pitch'));
    if (Number.isFinite(p)) floatState.reedPitchMm = Math.max(10, Math.min(60, p));
  }
  if (params.has('at')) {
    const at = parseFloat(params.get('at'));
    if (Number.isFinite(at)) floatState.reedPullInMt = Math.max(0.8, Math.min(4.0, at));
  }
  if (params.has('sep')) {
    const sep = parseFloat(params.get('sep'));
    if (Number.isFinite(sep)) floatState.horizRingSepMm = Math.max(3, Math.min(14, sep));
  }
  if (params.has('mag')) {
    const m = params.get('mag');
    if (['n35_6x2', 'n52_6x2', 'n52_10x3'].includes(m)) floatState.magnetId = m;
  }
  if (startCarrier) {
    floatState.carrierSolo = true;
    floatState.explode = params.has('explode') ? Math.max(0, Math.min(1, parseFloat(params.get('explode')) || 0)) : 0.65;
  }

  rebuildFloatScene();
  setFloatCameraPreset(startCarrier ? 'carrier' : 'hero', true);
  bindFloatControls();

  if (startCarrier) {
    const sl = document.getElementById('inp-explode');
    const lb = document.getElementById('val-explode');
    const pct = Math.round(floatState.explode * 100);
    if (sl) sl.value = String(pct);
    if (lb) lb.textContent = `${pct}%`;
  }

  window.addEventListener('resize', () => {
    const nw = container.clientWidth || window.innerWidth;
    const nh = container.clientHeight || window.innerHeight;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
    floatCtx.needsRender = true;
  });

  window.__FLOAT_CAD__ = {
    state: floatState,
    setCamera: (name, instant = true) => setFloatCameraPreset(name, instant),
    openTab: (name) => openFloatTab(name),
    applyWinnerPreset: (id) => applyWinnerPreset(id),
    getSweepReport: () => simulateReedColumnSweep(floatState),
    setXrayLid: (on) => {
      floatState.xrayLid = Boolean(on);
      rebuildFloatScene();
      syncFloatUi();
    },
    setCarrierConfig: ({ ringCount, magsPerRing, magOrient, horizRingSepMm } = {}) => {
      if (ringCount === 1 || ringCount === 2) floatState.ringCount = ringCount;
      if (magsPerRing === 3 || magsPerRing === 6) floatState.magsPerRing = magsPerRing;
      if (['horiz', 'vert', 'angle45', 'halbach', 'tapered'].includes(magOrient)) {
        floatState.magOrient = magOrient;
        if (magOrient === 'tapered' && floatState.lengthMm < 175) floatState.lengthMm = 180;
      }
      if (Number.isFinite(horizRingSepMm)) floatState.horizRingSepMm = Math.max(3, Math.min(14, horizRingSepMm));
      floatState.polarity = 'axial';
      rebuildFloatScene();
      if (floatState.carrierSolo) setFloatCameraPreset('carrier', true);
      syncFloatUi();
    },
    setReedSim: ({ reedPitchMm, reedPullInMt, horizRingSepMm, magnetId, archId, ringCount, magsPerRing, magOrient, lengthMm } = {}) => {
      if (archId) floatState.archId = archId;
      if (magnetId) floatState.magnetId = magnetId;
      if (ringCount === 1 || ringCount === 2) floatState.ringCount = ringCount;
      if (magsPerRing === 3 || magsPerRing === 6) floatState.magsPerRing = magsPerRing;
      if (['horiz', 'vert', 'angle45', 'halbach', 'tapered'].includes(magOrient)) {
        floatState.magOrient = magOrient;
        if (magOrient === 'tapered' && !Number.isFinite(lengthMm) && floatState.lengthMm < 175) floatState.lengthMm = 180;
      }
      if (Number.isFinite(lengthMm)) floatState.lengthMm = Math.max(80, Math.min(200, lengthMm));
      if (Number.isFinite(reedPitchMm)) floatState.reedPitchMm = Math.max(10, Math.min(60, reedPitchMm));
      if (Number.isFinite(reedPullInMt)) floatState.reedPullInMt = Math.max(0.8, Math.min(4.0, reedPullInMt));
      if (Number.isFinite(horizRingSepMm)) floatState.horizRingSepMm = Math.max(3, Math.min(14, horizRingSepMm));
      rebuildFloatScene();
      syncFloatUi();
      return simulateReedColumnSweep(floatState);
    },
    setExplode: (v) => {
      floatState.explode = Math.max(0, Math.min(1, v));
      applyFloatExplode(floatState.explode);
      const sl = document.getElementById('inp-explode');
      const lb = document.getElementById('val-explode');
      if (sl) sl.value = String(Math.round(floatState.explode * 100));
      if (lb) lb.textContent = `${Math.round(floatState.explode * 100)}%`;
      floatCtx.needsRender = true;
    },
    setWaterY: (y) => {
      floatState.waterY = y;
      updateFloatWaterline();
      syncFloatUi();
    }
  };

  let lastTs = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (floatState.autoExplode) {
      floatState.explode += floatState.explodeDir * dt * 0.45;
      if (floatState.explode >= 1) {
        floatState.explode = 1;
        floatState.explodeDir = -1;
      } else if (floatState.explode <= 0) {
        floatState.explode = 0;
        floatState.explodeDir = 1;
      }
      applyFloatExplode(floatState.explode);
      const sl = document.getElementById('inp-explode');
      const lb = document.getElementById('val-explode');
      if (sl) sl.value = String(Math.round(floatState.explode * 100));
      if (lb) lb.textContent = `${Math.round(floatState.explode * 100)}%`;
      floatCtx.needsRender = true;
    }

    tickFloatCameraLerp(dt);
    const moved = controls.update();
    if (moved) floatCtx.needsRender = true;

    if (floatCtx.needsRender) {
      renderer.render(scene, camera);
      floatCtx.needsRender = false;
    }
  }
  requestAnimationFrame(animate);
}

initFloatApp();
