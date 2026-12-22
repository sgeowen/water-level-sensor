/**
 * Reactive state & Three.js runtime context for the Sealed PVC Float & Buoyancy CAD Viewer.
 */

export const floatState = {
  archId: 'compact_dn40',  // 'compact_dn40' | 'pontoon_dn50' | 'foam_collar' | 'pdf_as_drawn'
  lengthMm: 125,           // 80..180 mm pontoon / jacket length
  magnetId: 'n35_6x2',     // 'n35_6x2' | 'n52_6x2' | 'n52_10x3'
  polarity: 'axial',       // 'axial' (All N-Up) | 'radial' (PDF All N-In — legacy PDF audit toggle)
  ringCount: 2,            // 1 | 2 (vertically stacked one ring ABOVE the other!)
  magsPerRing: 3,          // 3 | 6 magnets per ring (insert as needed; 2x3 staggered 60 deg)
  magOrient: 'horiz',      // 'horiz' (0° Flat) | 'vert' (90° Push-Pull) | 'angle45' (45° Conical) | 'halbach' (Vert+Horiz)
  horizRingSepMm: 12.0,    // 3.0..14.0 mm center-to-center vertical spacing for 2-ring Horizontal (12 mm = Helmholtz wide-band)
  reedPitchMm: 16.0,       // 10.0..30.0 mm vertical interspacing between centered reed switches inside DN15
  reedPullInMt: 1.5,       // 1.5 mT (10-15 AT) | 2.2 mT (15-20 AT) | 2.8 mT (20-25 AT)
  shroud: '65',            // '65' | '80' | 'none'

  waterY: 15,              // Tank water level (-75 .. +75 mm)
  explode: 0.0,            // 0..1 multi-axis assembly explosion
  autoExplode: false,
  explodeDir: 1,
  cutawayDeg: 165,         // 0..360 deg cutaway opening on +Z front

  showCore: true,          // Centered 3xM2 brass truss & glass reeds inside DN15
  showWater: true,
  showFlux: true,
  showShroud: false,       // Optional outer 65/80 mm PVC shroud clearance envelope
  carrierSolo: false,      // Isolate the 2-part snap-lock PETG magnet carrier for extreme macro inspection
  xrayLid: false,          // Translucent X-Ray Part B Lid / Outer Sleeve to inspect snap engagement

  activeCam: 'hero',       // 'hero' | 'carrier' | 'waterline' | 'magnet' | 'section'
  activeTab: null,         // null | 'buoyancy' | 'reedsim' | 'options' | 'audit' | 'stlbom'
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
  mats: null,
  rootGroup: null,
  floatAssemblyGroup: null,
  waterGroup: null,
  reedNodes: [],           // { y, channel, bladeMesh, haloMesh }
  explodeRefs: null,       // Handles for smooth zero-rebuild 0..100% explosion
  latestAudit: null,
  needsRender: true
};
