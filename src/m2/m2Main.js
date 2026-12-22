/**
 * Main Entry Point for 3 x M2 (250 mm) Interlaced Brass Rod Water Level Sensor — Mobile-First CAD Pro.
 * Uses demand-driven WebGL rendering + on-demand 2K shadow maps for crisp 60 fps mobile battery life
 * and instantaneous software-WebGL frame capture.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { m2State, m2Sim, m2Ctx, m2RodLen } from './m2State.js';
import { createM2Materials } from './m2Materials.js';
import { rebuildM2Scene, updateM2FloatVisual } from './m2Scene.js';
import { setM2CameraPreset, tickM2CameraLerp } from './m2Camera.js';
import { bindM2Controls, runM2SimStep, syncM2ClipPlane, openM2Tab, enterM2HeroMode, rebuildM2HeroView } from './m2Controls.js';

function initM2App() {
  const container = document.getElementById('viewport');
  if (!container) return;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b13);

  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  const camera = new THREE.PerspectiveCamera(40, w / h, 0.5, 8000);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // On-demand shadow updates only!
  container.appendChild(renderer.domElement);

  // Studio HDRI reflections via RoomEnvironment
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  // Three-point CAD studio lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.72);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
  keyLight.position.set(220, 720, 320);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 20;
  keyLight.shadow.camera.far = 2600;
  keyLight.shadow.camera.left = -220;
  keyLight.shadow.camera.right = 220;
  keyLight.shadow.camera.top = 1400;
  keyLight.shadow.camera.bottom = -160;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
  rimLight.position.set(-240, 420, -260);
  scene.add(rimLight);

  // Subtle dark workshop floor reference grid at y = -52 mm (below 28 mm sediment floor clearance)
  const grid = new THREE.GridHelper(320, 16, 0x1e3a5f, 0x111c30);
  grid.position.y = -52;
  scene.add(grid);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 16;
  controls.maxDistance = 3200;
  controls.addEventListener('change', () => {
    m2Ctx.needsRender = true;
  });

  // Global horizontal section clipping plane (Y <= constant)
  m2Ctx.clipPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 50000)];
  m2Ctx.scene = scene;
  m2Ctx.camera = camera;
  m2Ctx.renderer = renderer;
  m2Ctx.controls = controls;
  m2Ctx.gridHelper = grid;
  m2Ctx.mats = createM2Materials();

  rebuildM2Scene();
  syncM2ClipPlane();
  setM2CameraPreset('overview', true);

  async function togglePostFx(enabled) {
    if (!enabled) {
      m2Ctx.needsRender = true;
      return;
    }
    if (!m2Ctx.postFxReady) {
      try {
        const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
          import('three/addons/postprocessing/EffectComposer.js'),
          import('three/addons/postprocessing/RenderPass.js'),
          import('three/addons/postprocessing/UnrealBloomPass.js'),
          import('three/addons/postprocessing/OutputPass.js')
        ]);
        const comp = new EffectComposer(renderer);
        comp.addPass(new RenderPass(scene, camera));
        const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.28, 0.45, 0.85);
        comp.addPass(bloom);
        comp.addPass(new OutputPass());
        m2Ctx.composer = comp;
        m2Ctx.postFxReady = true;
      } catch {
        m2State.postFx = false;
      }
    }
    m2Ctx.needsRender = true;
  }

  bindM2Controls(togglePostFx);

  // Support deep-link ?mode=hero directly into the Extreme-Fidelity Single-Reed Macro!
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'hero') {
      enterM2HeroMode(true, true);
    }
  } catch {
    /* ignore query parsing errors on file:// */
  }

  window.addEventListener('resize', () => {
    const nw = container.clientWidth || window.innerWidth;
    const nh = container.clientHeight || window.innerHeight;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
    if (m2Ctx.composer) m2Ctx.composer.setSize(nw, nh);
    m2Ctx.needsRender = true;
  });

  // Diagnostic handle for automated QA & browser verification
  window.__M2_CAD__ = {
    state: m2State,
    sim: m2Sim,
    setCamera: (name, instant = true) => setM2CameraPreset(name, instant),
    openTab: (name) => openM2Tab(name),
    enterHero: (enabled = true, instant = true) => enterM2HeroMode(enabled, instant),
    setHeroExplode: (v) => {
      m2State.heroExplode = Math.max(0, Math.min(1, v));
      if (m2Ctx.heroCtrl) m2Ctx.heroCtrl.updateExplode(m2State.heroExplode);
      const sl = document.getElementById('inp-hero-explode');
      const lb = document.getElementById('val-hero-explode');
      if (sl) sl.value = String(Math.round(m2State.heroExplode * 100));
      if (lb) lb.textContent = `${Math.round(m2State.heroExplode * 100)}%`;
      m2Ctx.needsRender = true;
    },
    setHeroMagnet: (closed) => {
      m2State.heroMagnetClosed = Boolean(closed);
      if (m2Ctx.heroCtrl) m2Ctx.heroCtrl.updateMagnet(m2State.heroMagnetClosed);
      m2Ctx.needsRender = true;
    },
    setHeroGlassCutaway: (cut) => {
      m2State.heroGlassCutaway = Boolean(cut);
      rebuildM2HeroView();
    },
    setFloatY: (y) => {
      m2State.floatY = y;
      updateM2FloatVisual(y);
      runM2SimStep();
    }
  };

  let lastTs = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;

    if (m2State.heroMode && m2State.heroAutoExplode && m2Ctx.heroCtrl) {
      m2State.heroExplode += m2State.heroExplodeDir * dt * 0.42;
      if (m2State.heroExplode >= 1.0) {
        m2State.heroExplode = 1.0;
        m2State.heroExplodeDir = -1;
      } else if (m2State.heroExplode <= 0.0) {
        m2State.heroExplode = 0.0;
        m2State.heroExplodeDir = 1;
      }
      m2Ctx.heroCtrl.updateExplode(m2State.heroExplode);
      const sl = document.getElementById('inp-hero-explode');
      const lb = document.getElementById('val-hero-explode');
      if (sl) sl.value = String(Math.round(m2State.heroExplode * 100));
      if (lb) lb.textContent = `${Math.round(m2State.heroExplode * 100)}%`;
      m2Ctx.needsRender = true;
    }

    if (!m2State.heroMode && m2State.simAuto) {
      const maxY = m2RodLen() - 12.5;
      m2State.floatY += m2State.simDir * dt * 85;
      if (m2State.floatY >= maxY) {
        m2State.floatY = maxY;
        m2State.simDir = -1;
      } else if (m2State.floatY <= 12.5) {
        m2State.floatY = 12.5;
        m2State.simDir = 1;
      }
      updateM2FloatVisual(m2State.floatY);
      runM2SimStep();
      m2Ctx.needsRender = true;
    }

    tickM2CameraLerp(dt);
    const moved = controls.update();
    if (moved) m2Ctx.needsRender = true;

    if (m2Ctx.needsRender) {
      if (m2State.postFx && m2Ctx.composer) {
        m2Ctx.composer.render();
      } else {
        renderer.render(scene, camera);
      }
      m2Ctx.needsRender = false;
    }
  }
  requestAnimationFrame(animate);
}

initM2App();
