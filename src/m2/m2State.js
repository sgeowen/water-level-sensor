/**
 * Reactive application state & Three.js runtime context for 3 × M2 Truss CAD Pro (v4.0).
 */
import { getM2Layout } from './m2Constants.js';

export const m2State = {
  tankKey: '2.0m',         // '1.0m' | '1.2m' | '2.0m' (default) | '3.0m'
  pitchMode: '45',         // '45' (2×20mm spacers + washer ★) | '50' (+5mm modular) | '25' (1×20mm dense)
  rodSegLen: 500,          // 250 | 500 mm M2 brass threaded rod segments
  controller: 'esp32ads',  // 'esp32ads' (16-bit 3-tank default) | 'nano5v' (5V 10-bit)
  shroud: '80',            // '80' (DN50 Tall Float ★) | '65' (DN40 Tall Float) | 'none'
  pipeId: 17.0,            // 17.0 nom | 16.5 min Class 18
  couplerLen: 10.0,        // 8 | 10 mm M2 round F-F brass standoff
  topStub: true,           // 40 mm M2 extension stub above y = rodLen for epoxy+IP65
  discOd: 15.5,            // 15.0..16.2 mm spacer disc OD
  discBore: 2.2,           // 2.0..2.6 mm M2 bore clearance

  floatY: 977.5,           // mm height above y = 0
  explode: 0.0,            // 0..1
  cutawayDeg: 185,         // 0..360 deg open window on +Z
  clipYPct: 100,           // 0..100%

  showPvc: true,
  showWater: true,
  showFlux: true,
  showDims: true,
  showNylonSpacers: true,  // Render 2×20 mm AliExpress nylon spacers + middle washers on all 3 rods!
  postFx: false,

  activeCam: 'overview',
  activeTab: null,         // null (closed on mobile) | 'sim' | 'options' | 'drc' | 'drawings' | 'stlbom'
  activeSheet: 1,
  chromeHidden: false,

  simAuto: false,
  simDir: 1,
  faultMode: 'none',       // 'none' | 'stuck_reed' | 'condensation' | 'open_a0' | 'vdd_sag'

  // Extreme-Fidelity Single-Reed Hero Showcase & Multi-Axis Explosion State
  heroMode: false,
  heroExplode: 0.0,        // 0..1 micro-explosion of nuts, washers, nylon spacers, U-hooks, reed, solder & resistor
  heroAutoExplode: false,
  heroExplodeDir: 1,
  heroMagnetClosed: false,
  heroGlassCutaway: false,
  heroShowPvcMag: true,
  heroShowLabels: false,
  heroStepK: 10,
  heroChannel: 'ODD'
};

export const m2Sim = {
  prevClosedOdd: new Set(),
  prevClosedEven: new Set(),
  lastValidHeight: 977.5,
  lastValidLabel: 'E11',
  history: [],
  latest: null
};

export const m2CamLerp = {
  active: false,
  t: 0,
  startPos: null,
  endPos: null,
  startTarget: null,
  endTarget: null
};

export const m2Ctx = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  composer: null,
  postFxReady: false,
  mats: null,
  clipPlanes: [],
  rootGroup: null,
  dimGroup: null,
  floatGroup: null,
  waterGroup: null,
  gridHelper: null,
  heroCtrl: null,
  beacon: null,
  beaconPhase: 0,
  reedNodes: [],           // { channel:'ODD'|'EVEN', k, y, bladeMesh, haloMesh }
  needsRender: true
};

export function m2RodLen(st = m2State) {
  return getM2Layout(st).rodLen;
}
