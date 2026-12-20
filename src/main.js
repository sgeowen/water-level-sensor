import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { M, TANKS, BEACON_DUR } from './config/constants.js';
import { state, sim, camLerp, ctx, getTank } from './state/appState.js';
import { createMaterials } from './three/materials.js';
import { getDefaultCameraPose, applyCameraPreset } from './three/camera.js';
import { ensurePostProcessing } from './three/postfx.js';
import { rebuildAll, refreshSimulationAndHud } from './scene/rebuild.js';
import { bindUI, renderBomModal, selectTankPreset } from './ui/controls.js';
import { buildDrawingSvg, generateDxfForSheet, generateCutListCsv } from './drawings/drawingsStudio.js';

function init() {
  const container = document.getElementById('viewport');
  ctx.scene = new THREE.Scene();
  ctx.scene.background = new THREE.Color(0x080c14);

  const defCam = getDefaultCameraPose();
  ctx.camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1.5, 14000);
  ctx.camera.position.copy(defCam.pos);

  ctx.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  ctx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  ctx.renderer.setSize(window.innerWidth, window.innerHeight);
  ctx.renderer.shadowMap.enabled = true;
  ctx.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  ctx.renderer.shadowMap.autoUpdate = false;
  ctx.renderer.shadowMap.needsUpdate = true;
  ctx.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  ctx.renderer.toneMappingExposure = 1.08;
  ctx.renderer.outputColorSpace = THREE.SRGBColorSpace;
  ctx.renderer.localClippingEnabled = true;
  container.appendChild(ctx.renderer.domElement);

  // X and Y section clipping planes
  ctx.clipPlanes = [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), 9999),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), 9999)
  ];

  // Rich Studio IBL via Three.js RoomEnvironment
  const pmrem = new THREE.PMREMGenerator(ctx.renderer);
  ctx.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  ctx.controls = new OrbitControls(ctx.camera, ctx.renderer.domElement);
  ctx.controls.target.copy(defCam.target);
  ctx.controls.enableDamping = true;
  ctx.controls.dampingFactor = 0.075;
  ctx.controls.minDistance = 24;
  ctx.controls.maxDistance = 6800;
  ctx.controls.addEventListener('start', () => { camLerp.active = false; ctx.needsRender = true; });
  ctx.controls.addEventListener('change', () => { ctx.needsRender = true; });

  // Calibrated 3-point studio lighting + 2K soft shadow frustum
  ctx.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.72));
  ctx.keyLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
  ctx.keyLight.position.set(520, 1850, 720);
  ctx.keyLight.castShadow = true;
  ctx.keyLight.shadow.mapSize.width = 2048;
  ctx.keyLight.shadow.mapSize.height = 2048;
  ctx.keyLight.shadow.camera.near = 100;
  ctx.keyLight.shadow.camera.far = 4800;
  ctx.keyLight.shadow.camera.left = -850;
  ctx.keyLight.shadow.camera.right = 850;
  ctx.keyLight.shadow.camera.top = 2400;
  ctx.keyLight.shadow.camera.bottom = -400;
  ctx.keyLight.shadow.bias = -0.0004;
  ctx.keyLight.shadow.normalBias = 0.6;
  ctx.scene.add(ctx.keyLight);

  const fill = new THREE.DirectionalLight(0x93c5fd, 0.60);
  fill.position.set(-480, 900, 420);
  ctx.scene.add(fill);

  const rim = new THREE.DirectionalLight(0xfef08a, 0.50);
  rim.position.set(0, 1200, -640);
  ctx.scene.add(rim);

  // Calibrated metric floor grid + shadow-catcher plane at tank floor Y = -29 mm
  const grid = new THREE.GridHelper(1600, 64, 0x334155, 0x131c2e);
  grid.position.set(100, M.floorY, 0);
  ctx.scene.add(grid);

  ctx.groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.ShadowMaterial({ opacity: 0.34 })
  );
  ctx.groundPlane.rotation.x = -Math.PI / 2;
  ctx.groundPlane.position.set(100, M.floorY - 0.2, 0);
  ctx.groundPlane.receiveShadow = true;
  ctx.scene.add(ctx.groundPlane);

  ctx.mats = createMaterials();

  // Scene hierarchy groups
  ['spine', 'housing', 'topBox', 'jigsBench', 'dims', 'clash', 'beacon'].forEach((k) => {
    ctx.groups[k] = new THREE.Group();
    ctx.scene.add(ctx.groups[k]);
  });

  // Pulsing 3D cyan focus beacon
  const bRing = new THREE.Mesh(new THREE.TorusGeometry(18, 1.2, 12, 32), ctx.mats.beaconCyan);
  bRing.rotation.x = Math.PI / 2;
  ctx.groups.beacon.add(bRing);
  ctx.groups.beacon.visible = false;

  bindUI();
  rebuildAll();
  renderBomModal();

  // Resize handler
  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.camera.aspect = w / h;
    ctx.camera.updateProjectionMatrix();
    ctx.renderer.setSize(w, h);
    if (ctx.composer) ctx.composer.setSize(w, h);
    ctx.needsRender = true;
  });

  // Diagnostic API for automated verification & developer inspection
  window.__WATER_CAD__ = {
    state,
    sim,
    TANKS,
    M,
    selectTankPreset,
    applyCameraPreset,
    rebuildAll,
    getDrc: () => ctx.drcResult,
    buildDrawingSvg,
    generateDxfForSheet,
    generateCutListCsv
  };

  // Main animation loop (demand-rendered when static, full 60fps while moving)
  let prevTime = performance.now();
  let warmupFrames = 6;
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;

    // 1. Smooth camera preset interpolation
    if (camLerp.active) {
      camLerp.t = Math.min(1, camLerp.t + dt * 2.8);
      const ease = 1 - Math.pow(1 - camLerp.t, 3);
      ctx.camera.position.lerpVectors(camLerp.startPos, camLerp.endPos, ease);
      ctx.controls.target.lerpVectors(camLerp.startTarget, camLerp.endTarget, ease);
      ctx.needsRender = true;
      if (camLerp.t >= 1) camLerp.active = false;
    }

    // 2. Keyboard WASD pan & Q/E zoom
    if (ctx.keysHeld.size > 0) {
      const spd = (ctx.keysHeld.has('shift') ? 3.0 : 1.0) * Math.max(40, ctx.camera.position.distanceTo(ctx.controls.target) * 0.65) * dt;
      ctx.camera.getWorldDirection(forward);
      right.crossVectors(forward, ctx.camera.up).normalize();
      if (ctx.keysHeld.has('w')) { ctx.camera.position.y += spd; ctx.controls.target.y += spd; ctx.needsRender = true; }
      if (ctx.keysHeld.has('s')) { ctx.camera.position.y -= spd; ctx.controls.target.y -= spd; ctx.needsRender = true; }
      if (ctx.keysHeld.has('a')) { ctx.camera.position.addScaledVector(right, -spd); ctx.controls.target.addScaledVector(right, -spd); ctx.needsRender = true; }
      if (ctx.keysHeld.has('d')) { ctx.camera.position.addScaledVector(right, spd); ctx.controls.target.addScaledVector(right, spd); ctx.needsRender = true; }
      if (ctx.keysHeld.has('q')) { ctx.camera.position.addScaledVector(forward, -spd * 1.4); ctx.needsRender = true; }
      if (ctx.keysHeld.has('e')) { ctx.camera.position.addScaledVector(forward, spd * 1.4); ctx.needsRender = true; }
    }

    // 3. Auto-cycle 1D float & ADS1115 simulation
    if (sim.autoPlay) {
      const tk = getTank();
      sim.levelMm += sim.autoDir * sim.speedMmPerSec * dt;
      const hi = tk.rodLen - 35;
      const lo = 15;
      if (sim.levelMm >= hi) { sim.levelMm = hi; sim.autoDir = -1; }
      if (sim.levelMm <= lo) { sim.levelMm = lo; sim.autoDir = 1; }
      const slider = document.getElementById('inp-float-level');
      if (slider) slider.value = String(Math.round(sim.levelMm));
      refreshSimulationAndHud();
    }

    // 4. Pulsing 3D focus beacon
    if (ctx.beaconTimer > 0) {
      ctx.beaconTimer = Math.max(0, ctx.beaconTimer - dt);
      const prog = 1 - ctx.beaconTimer / BEACON_DUR;
      const pulse = 1 + 0.35 * Math.sin(prog * Math.PI * 8);
      ctx.groups.beacon.scale.set(pulse, pulse, pulse);
      ctx.needsRender = true;
      if (ctx.beaconTimer <= 0) ctx.groups.beacon.visible = false;
    }

    const dampingChanged = ctx.controls.update();
    if (dampingChanged) ctx.needsRender = true;
    if (warmupFrames > 0) { warmupFrames--; ctx.needsRender = true; }

    if (ctx.needsRender) {
      ctx.needsRender = false;
      if (state.postFxOn && ctx.postFxSupported && ensurePostProcessing() && ctx.composer) {
        ctx.composer.render();
      } else {
        ctx.renderer.render(ctx.scene, ctx.camera);
      }
    }
  }

  requestAnimationFrame(animate);
}

init();
