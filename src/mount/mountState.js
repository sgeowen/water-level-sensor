/**
 * Reactive state & Three.js runtime context for the Standalone Mobile-First
 * Tank-Top Adjustable Stand, DN40/DN50 Nano MCU Cavity & Union Studio (v4.1).
 */

export const mountState = {
  // Primary mechanical & enclosure architecture
  tankKey: '2.0m',                // '1.2m' | '2.0m' | '3.0m'
  cavitySize: 'DN50',             // 'DN50' (54.0 mm ID, recommended) | 'DN40' (42.7 mm ID, tight check)
  unionSize: 'DN25',              // 'DN25' (cap tucked in DN25) | 'DN40' (clears DN15 cap completely)
  flangeType: 'pvc_flat',         // 'pvc_flat' (glueable 4-bolt PVC) | 'pvc_bulkhead' | 'petg_printed'
  shroudSize: '80',               // '80' (DN80, 82 ID) | '65' (DN65, 68 ID) | 'none'
  shroudMount: 'suspended',       // 'suspended' | 'freestanding'
  capPlacement: 'above_reducer',  // 'above_reducer' | 'inside_dn25'
  backupType: 'lifepo4_18650',    // 'lifepo4_18650' (heat-safe AU roof!) | 'lifepo4_14500' | 'supercap'

  // Live mechanical dimensions (mm)
  dn15CapOdMm: 27.0,              // Caliper-measured DN15 end cap OD (26.5..28.0 mm typical)
  reducerSlideMm: 35,             // Live DN15 slide adjustment through reamed DN25xDN15 bush (0..120 mm)
  standHeightMm: 105,             // Lower DN25 stand pipe height above tank roof
  cavityHeightMm: 150,            // Upper DN40/DN50 MCU + 18650 battery sled height

  // Interactive cutaway, explode & camera
  unionOpen: 0.0,                 // 0..1 unscrew mid barrel union, unplug JST-XH & lift Piece 3 off!
  explode: 0.0,                   // 0..1 full axial explode
  autoExplode: false,
  autoExplodeDir: 1,
  clipMode: 'half',               // 'half' (default 180° cutaway!) | 'quarter' | 'off'
  showRoof: true,
  showShroud: true,
  showFloat: true,
  showElectronics: true,
  showEdges: true,
  activeCam: 'iso',               // 'iso' | 'cavity' | 'reducer' | 'union' | 'flange' | 'side'
  activeTab: null,                // null | 'mount' | 'drc' | 'stlbom'
  chromeHidden: false
};

export const mountCamLerp = {
  active: false,
  t: 0,
  startPos: null,
  endPos: null,
  startTarget: null,
  endTarget: null
};

export const mountCtx = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  rootGroup: null,
  standGroup: null,
  flangeGroup: null,
  cavityGroup: null,
  unionGroup: null,
  probeGroup: null,
  elecGroup: null,
  shroudGroup: null,
  roofGroup: null,
  floatPreviewGroup: null,
  parts: {},
  clipPlanes: [],
  latestDrc: null,
  needsRender: true
};
