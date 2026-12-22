/**
 * Reactive application state & Three.js runtime context for 3 x M2 Truss CAD Pro.
 */

export const m2State = {
  modules: 4,              // 2 (0.5m), 4 (1.0m spec), 5 (1.25m), 8 (2.0m)
  controller: 'nano5v',    // 'nano5v' | 'esp32ads'
  shroud: '65',            // '65' | '80' | 'none'
  pipeId: 17.0,            // 17.0 nom | 16.5 min Class 18
  couplerLen: 10.0,        // 8 | 10 mm M2 round F-F brass standoff
  topStub: true,           // 40 mm M2 extension stub above y = rodLen for epoxy+IP65
  discOd: 15.5,            // 15.0..16.2 mm spacer disc OD
  discBore: 2.2,           // 2.0..2.6 mm M2 bore clearance

  floatY: 487.5,           // mm height above y = 0
  explode: 0.0,            // 0..1
  cutawayDeg: 185,         // 0..360 deg open window on +Z
  clipYPct: 100,           // 0..100%

  showPvc: true,
  showWater: true,
  showFlux: true,
  showDims: true,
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
  heroExplode: 0.0,        // 0..1 micro-explosion of nuts, washers, U-hooks, reed, solder & resistor
  heroAutoExplode: false,
  heroExplodeDir: 1,
  heroMagnetClosed: false, // Snaps twin internal rhodium blades shut inside glass envelope
  heroGlassCutaway: false, // Opens 150 deg inspection window on borosilicate glass envelope
  heroShowPvcMag: true,    // Cutaway 15 mm PVC arc + toroidal magnet + 3D dipole flux loops
  heroShowLabels: false,   // Floating macro part callout badges (clean by default; 1-tap toggle!)
  heroStepK: 10,           // E24 step 1..20 (live 5-band IEC color coding on dog-bone resistor!)
  heroChannel: 'ODD'       // 'ODD' (Rod 2) | 'EVEN' (Rod 3)
};

export const m2Sim = {
  prevClosedOdd: new Set(),
  prevClosedEven: new Set(),
  lastValidHeight: 487.5,
  lastValidLabel: 'E10',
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
  return st.modules * 250.0;
}
