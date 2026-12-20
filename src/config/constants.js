/**
 * Locked metric engineering constants (1 unit = 1 mm) for the
 * Modular M4 Brass Rod & Axial Resistor 3-Tank Water Level Sensor (v2.1).
 */

export const M = {
  // M4 Brass Spine & Fasteners (CuZn39Pb3 / C36000)
  segLen: 500.0,
  rodOd: 4.0,
  rodR: 2.0,
  hsOd: 4.8,
  hsR: 2.4,
  couplerLen: 12.0,        // 10-15 mm DIN 6334 M4 hex coupling nut
  couplerMaxLen: 15.0,     // Worst-case DIN 6334 length used in conservative DRC
  hexAf: 7.0,              // Flat-to-flat width (mm)
  hexAc: 7.0 / Math.cos(Math.PI / 6), // 8.0829 mm across corners
  jamNutH: 2.2,            // DIN 439 thin M4 brass jam nut height
  solderTagThk: 0.5,       // Stamped M4 brass ring solder tag thickness
  hsBarrierThk: 0.4,       // Thin insulating heat-shrink over coupler/jam nuts

  // Active Components inside 15 mm PVC
  reedOd: 2.0,
  reedR: 1.0,
  reedLen: 14.0,
  reedX: -1.30,
  resOd: 2.3,
  resR: 1.15,
  resLen: 6.5,
  resX: 1.25,
  gndWireOd: 1.5,          // 24 AWG PVC insulated
  gndWirePtfeOd: 1.15,     // 24 AWG PTFE insulated
  ladderGap: 0.4,

  // Centering Washer (15.8 mm OD x 2.0 mm, PETG / Nylon)
  washerOd: 15.8,
  washerThk: 2.0,
  washerBore: 4.2,
  washerFrontW: 5.4,
  washerFrontYMin: 3.4,
  washerRearW: 2.2,
  washerRearYMin: 4.0,

  // AS/NZS 1477 Metric Pressure PVC (Class 18 DN15)
  pipeOd: 21.3,
  pipeId: 16.5,            // Conservative minimum ID
  pipeOuterR: 10.65,
  pipeInnerR: 8.25,
  endCapOd: 27.2,
  endCapH: 18.0,

  // Optional 65 mm Pressure PVC Shroud (omitted by default in v2)
  shroudOd: 75.0,
  shroudId: 68.0,

  // Toroidal PP/PE Magnetic Ring Float
  floatId: 26.0,
  floatOd: 50.0,
  floatH: 36.0,
  magnetBandH: 12.0,
  reedPullInMm: 9.5,       // Axial half-band to close reed switch
  reedDropOutMm: 12.0,     // Axial half-band to release reed switch (hysteresis)

  // Floor Stabilizer Foot (Ø90 x 28 mm)
  footFlangeOd: 90.0,
  footFlangeH: 5.0,
  footHubOd: 38.0,
  footHubH: 28.0,
  footCapSocketId: 27.6,
  floorY: -29.0,

  // Top-Cap Vapour Seal & IP65 Enclosure (85 x 58 x 35 mm)
  epoxyPlugH: 15.0,
  capWallH: 4.0,
  epdmGasketH: 2.0,
  ip65W: 85.0,
  ip65D: 58.0,
  ip65H: 35.0,
  ip65Wall: 3.0,
  topStackReqMm: 32.5,     // 15 epoxy + 4 cap + 2 gasket + 3 box floor + 8.5 washer/lug/2 nuts
  wirePortOffsetZ: 5.5,    // Dedicated Ø3.3 mm +3.3V/GND wire bore

  // Electrical — ESP32 + ADS1115 16-bit I2C @ 3.3 V (Software Ratiometric)
  rStepOhms: 1000.0,       // 1 kOhm 1% metal film
  rPulldownOhms: 1000000.0,// 1 MOhm dead-zone pull-down
  filterCapNf: 100.0,
  vddNom: 3.30,
  adsPgaV: 4.096,
  adsLsbV: 4.096 / 32768.0,// 0.000125 V/count (0.125 mV/LSB)
  matchTolFrac: 0.30,      // Matches esphome/water_tank_common.yaml

  // Workshop Jigs Bench Offset (to the right of main probe)
  jigsBenchX: 255.0,
  jigsBenchZ: 0.0
};

export const TANKS = {
  '1.2m': {
    id: '1.2m',
    label: 'Tank 1 (~1.2 m)',
    shortLabel: '1.2m',
    segments: 3,
    rodLen: 1260.0,        // 3 x 500 mm, top trimmed to 1,260 mm
    pitch: 62.5,
    nodesPerSeg: 8,
    nodes: 20,
    firstNodeY: 31.25,
    resistors: 21,         // N + 1 (1 below N1, 1 above N20)
    couplers: 2,
    jamNuts: 47,           // 40 node + 4 coupler + 3 top-cap/lug
    washers: 5,
    pipeLenMm: 1255,
    wireLenM: 1.35,
    capacityL: 1000,
    esphomeFile: 'esphome/tank_1_2m.yaml'
  },
  '2.0m': {
    id: '2.0m',
    label: 'Tank 2 (~2.0 m)',
    shortLabel: '2.0m',
    segments: 4,
    rodLen: 2000.0,
    pitch: 100.0,
    nodesPerSeg: 5,
    nodes: 20,
    firstNodeY: 50.0,
    resistors: 21,
    couplers: 3,
    jamNuts: 49,           // 40 node + 6 coupler + 3 top-cap/lug
    washers: 8,
    pipeLenMm: 1995,
    wireLenM: 2.10,
    capacityL: 5000,
    esphomeFile: 'esphome/tank_2m.yaml'
  },
  '3.0m': {
    id: '3.0m',
    label: 'Tank 3 (~3.0 m)',
    shortLabel: '3.0m',
    segments: 6,
    rodLen: 3000.0,
    pitch: 125.0,
    nodesPerSeg: 4,
    nodes: 24,
    firstNodeY: 62.5,
    resistors: 25,
    couplers: 5,
    jamNuts: 61,           // 48 node + 10 coupler + 3 top-cap/lug
    washers: 11,
    pipeLenMm: 2995,
    wireLenM: 3.10,
    capacityL: 22500,
    esphomeFile: 'esphome/tank_3m.yaml'
  }
};

export const TANK_KEYS = ['1.2m', '2.0m', '3.0m'];

export const TOTALS_3_TANK = {
  rods500mm: 13,
  couplers: 10,
  reeds: 64,
  resistors1k: 67,
  solderTags: 64,
  jamNuts: 157,
  washers: 24,
  pipeTotalM: 6.5,
  wireTotalM: 7.0
};

export const BEACON_DUR = 2.6;
