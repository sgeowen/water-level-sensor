/**
 * Reactive state & Three.js runtime context for the Dedicated Float Casing
 * Construction & Cross-Section Studio (float-build-cad.html, v4.3).
 */

export const fbState = {
  // Active float casing construction option
  // 'dwv50_hybrid'  -> NEW WINNER: 2x 40x20 Pressure nested into 2x 50mm DWV Couplings + 50mm DWV Pipe over DN20!
  // 'dn50_pressure' -> All-Pressure DN50 + 2x 50x25 Reducers over DN25
  // 'dn40_pressure' -> Compact All-Pressure DN40 + 2x 40x20 Reducers over DN20
  // 'foam_collar'   -> Closed-Cell EVA Foam Sleeve on DN20
  // 'dwv100_taper'  -> Considered & Rejected: 100x50 Level Invert Taper (eccentric tilt + shroud clash)
  // 'pdf_baseline'  -> Considered & Rejected: Original PDF Single DN25 Pipe (sinks -39 g!)
  optionId: 'dwv50_hybrid',
  lengthMm: 165,          // Outer pipe cut length (mm)
  shroud: '80',           // '80' (DN80, 82 ID) | '65' (DN65, 68 ID) | 'none'

  // View, cutaway & explode controls
  cutMode: 'half',        // 'half' (180 deg) | 'quarter' (90 deg) | 'full' (360 deg solid)
  explode: 0.0,           // 0..1 axial explode of the 5-part casing stack
  autoExplode: false,
  autoExplodeDir: 1,
  showCarrier: true,      // Internal Tall 9-Deck PETG magnet carrier + 27x N35 magnets
  showGuide: true,        // Stationary DN15 probe pipe + 3xM2 brass rods
  showShroud: false,      // Outer perforated DN65/DN80 shroud
  showGlue: true,         // Highlighted blue gap-filling solvent-cement joint beads
  showWater: true,        // Live equilibrium waterline plane
  showEdges: true,
  activeCam: 'iso',       // 'iso' | 'joint' | 'section' | 'top' | 'side'
  activeTab: null,        // null | 'section' | 'options' | 'bom'
  chromeHidden: false
};

export const fbCamLerp = {
  active: false,
  t: 0,
  startPos: null,
  endPos: null,
  startTarget: null,
  endTarget: null
};

export const fbCtx = {
  scene: null,
  camera: null,
  renderer: null,
  controls: null,
  rootGroup: null,
  floatGroup: null,
  outerPipeGrp: null,
  topCouplingGrp: null,
  botCouplingGrp: null,
  topReducerGrp: null,
  botReducerGrp: null,
  innerPipeGrp: null,
  carrierGrp: null,
  guideGrp: null,
  shroudGrp: null,
  waterGrp: null,
  latestEval: null,
  needsRender: true
};
