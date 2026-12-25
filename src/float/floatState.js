/**
 * Reactive state & Three.js runtime context for the Unified Mobile-First
 * Tall 9-Deck Sealed PVC Float & 3D Magnetic Field Studio.
 */

export const floatState = {
  // Primary architecture & buoyancy mechanism (Default: DN50 Tall 9-Deck Golden Ratio on 45 mm nylon-spacer pitch!)
  archId: 'pontoon_dn50',       // 'pontoon_dn50' | 'compact_dn40' | 'foam_collar' | 'pdf_as_drawn'
  lengthMm: 176,                // Sealed outer PVC jacket length (176 mm DN50, 164 mm DN40)
  magnetId: 'n35_6x2',          // Used in legacy compact comparison modes
  polarity: 'axial',            // 'axial' | 'radial'
  shroud: '80',                 // '80' (DN50) | '65' (DN40) | 'none'

  // Magnet array & reed column sweep parameters
  magOrient: 'tapered',         // 'tapered' (Tall 9-Deck Snap-Stack) | 'horiz' | 'vert' | 'angle45' | 'halbach'
  ringCount: 2,                 // 1 | 2 (for compact comparison modes)
  magsPerRing: 3,               // 3 | 6
  horizRingSepMm: 12.0,         // Vertical Δy (mm) for 2-ring horizontal comparison
  reedPitchMm: 45.0,            // Default 45.0 mm = 2x20 mm nylon spacers + washer + M2 clamp (toggleable to 50.0 mm!)
  reedPullInMt: 2.2,            // 1.5 (10-15 AT) | 2.2 (15-20 AT default) | 2.8 (20-25 AT)
  dropOutRatio: 0.75,

  // Tall 9-Deck CAD & Inspection Studio state
  paletteMode: 'layers',        // 'layers' (9 distinct decks) | 'partType'
  soloPart: 'all',              // 'all' | 'deck0'..'deck8' | 'lid' | 'clip'
  liftMagnets: true,            // Lift magnets slightly out of pockets when exploding
  autoBob: false,               // Smooth sinusoidal float travel animating live 3xM2 reed trips
  showPvc: true,
  showCore: true,               // Real 3xM2 brass rod truss + 2x20 mm nylon spacers + centered vertical reeds
  showWater: true,
  showMagnets: true,
  showPoles: true,
  showEdges: true,
  showFieldLines: true,         // 3D RK4 log-colored streamlines
  showFieldArrows: true,        // 3D directional flux cones
  showRibbon: true,             // 3D B_y(y) profile ribbon with pull-in threshold
  fieldDensity: 2,              // 1=Light, 2=Med, 3=High
  showShroud: false,

  // Live Three.js Local Section Cutaway Plane
  clipMode: 'off',              // 'off' | 'vert30' | 'vert0' | 'horiz'
  clipOff: 0.0,                 // mm plane offset (-45..+45)
  clipFlip: 1,                  // +1 | -1

  // Kinematic & UI state
  waterY: 0.0,                  // mm float travel (-75..+75)
  explode: 0.0,                 // 0..1 axial explode
  autoExplode: false,
  autoExplodeDir: 1,
  cutawayDeg: 145,              // PVC jacket cutaway window angle
  activeCam: 'iso',             // 'iso' | 'snap' | 'cone' | 'top' | 'side' | 'reed'
  activeTab: null,              // null | 'reedsim' | 'carrier' | 'field' | 'audit' | 'stlbom'
  chromeHidden: false
};

export const floatCamLerp = {
  active: false,
  t: 0,
  startPos: null,
  endPos: null,
  startTarget: null,
  endTarget: null
};

export const floatCtx = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  rootGroup: null,
  floatGroup: null,
  carrierGroup: null,
  pvcGroup: null,
  fieldGroup: null,
  ribbonGroup: null,
  waterGroup: null,
  coreGroup: null,
  shroudGroup: null,
  clipPlane: null,
  clipPlanes: [],
  decks: [],       // [{ key, idx, lbl, ptype, grp, mat, edges, mGrp, baseY, hD, tMag, cm3, massG }]
  lidObj: null,    // { key:'lid', grp, mat, edges, baseY, cm3, massG }
  clips: [],       // [{ key, grp, mat, edges, baseY, cm3, massG }]
  pvcParts: {},
  reedNodes: [],   // [{ yW, idx, blade, halo, glass, oddOrEven }]
  latestAudit: null,
  bobPhase: 0,
  needsRender: true
};
