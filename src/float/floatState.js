/**
 * Reactive state & Three.js runtime context for the Sealed PVC Float & Buoyancy CAD Viewer.
 */

export const floatState = {
  archId: 'compact_dn40',  // 'compact_dn40' | 'pontoon_dn50' | 'foam_collar' | 'pdf_as_drawn'
  lengthMm: 125,           // 80..180 mm pontoon / jacket length
  magnetId: 'n35_6x2',     // 'n35_6x2' | 'n52_10x3'
  polarity: 'axial',       // 'axial' (All N-Up) | 'radial' (PDF All N-In)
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
  xrayLid: false,          // Translucent X-Ray Part B Lid to inspect entombed harpoon snap engagement

  activeCam: 'hero',       // 'hero' | 'carrier' | 'waterline' | 'magnet' | 'section'
  activeTab: null,         // null | 'buoyancy' | 'options' | 'audit' | 'stlbom'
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
