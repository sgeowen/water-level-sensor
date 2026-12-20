import * as THREE from 'three';
import { TANKS, M } from '../config/constants.js';

export const state = {
  tankKey: '2.0m',
  explodePct: 0,           // 0..100
  cutawayDeg: 190,         // 0..360 PVC open cutaway arc (0 = solid pipe)
  hexRotDeg: 0,            // 0 = flat-aligned (recommended), 30 = corner worst-case
  lidOpacity: 0.28,        // IP65 enclosure translucent cover opacity
  showPvc: true,
  showWater: true,
  showFlux: true,
  showJigs: true,
  showShroud: false,
  showDims: true,
  showUi: true,
  showSimCard: true,
  postFxOn: false,
  clipYPct: 100,           // 100 = OFF
  clipXPct: 100,           // 100 = OFF
  vdd: M.vddNom,           // 3.00..3.60 V
  resTolPct: 1.0,          // ±% worst-case deterministic tolerance skew
  washerOd: M.washerOd,
  washerBore: M.washerBore,
  activeSheet: 1,
  activeCam: 'overview',
  bomScope: 'all'          // 'all' (3-tank consolidated) | 'single' (active tank)
};

export const sim = {
  levelMm: 850.0,
  autoPlay: false,
  autoDir: 1,
  speedMmPerSec: 115.0,
  faultMode: 'none',       // 'none' | 'power_cycle_dz' | 'open_gnd' | 'vdd_sag' | 'res_skew'
  closedNodes: [],         // Currently closed reed indices (1-based)
  lastValidStep: 9,        // Persistent ESPHome latch
  inDeadZone: false,
  vSig: 1.408,
  vddMeas: 3.30,
  ratio: 0.4267,
  adcCounts: 11264,
  matchStep: 9,
  matchErr: 0.0,
  pct: 42.1,
  depthMm: 850.0,
  history: []              // Recent ratio samples for oscilloscope strip
};

export const camLerp = {
  active: false,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
  t: 0
};

export const ctx = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  composer: null,
  gtaoPass: null,
  bloomPass: null,
  postFxSupported: true,
  keyLight: null,
  groundPlane: null,
  clipPlanes: [],
  mats: null,
  groups: {},
  reedVisuals: [],         // { nodeIdx, y, bladeTop, bladeBot, glowRing }
  floatGroup: null,
  waterMesh: null,
  meniscusMesh: null,
  fluxRing: null,
  drcResult: null,
  beaconTimer: 0,
  keysHeld: new Set(),
  needsRender: true
};

export function getTank() {
  return TANKS[state.tankKey] || TANKS['2.0m'];
}
