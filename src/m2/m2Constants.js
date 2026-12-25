/**
 * 3 × M2 Interlaced Brass Rod Water Level Sensor (v4.0) — Core Constants, 3-Tank Presets,
 * 2×20 mm AliExpress Nylon Spacer Stack-Up Math & Dynamic E24 Lookup Table.
 * Pure JS (zero Three.js / DOM dependencies) so Node.js unit tests & ESPHome parity checks import directly.
 */

export const M2 = {
  // Triangular truss spine
  rodD: 2.0,
  rodR: 1.0,
  rodPitch: 0.4,
  modLen: 250.0,
  pcd: 9.5,
  pcdR: 4.75,
  // 90 deg = Rod 1 (GND), 210 deg = Rod 2 (ODD A0), 330 deg = Rod 3 (EVEN A1)
  rodAnglesDeg: [90.0, 210.0, 330.0],
  rodMeta: [
    { id: 'GND', label: 'Rod 1 · GND', angleDeg: 90.0, color: '#94a3b8', hex: 0x94a3b8 },
    { id: 'ODD', label: 'Rod 2 · ODD (A0)', angleDeg: 210.0, color: '#38bdf8', hex: 0x38bdf8 },
    { id: 'EVEN', label: 'Rod 3 · EVEN (A1)', angleDeg: 330.0, color: '#34d399', hex: 0x34d399 }
  ],

  // Fasteners, nylon spacers & couplers
  washerOD: 5.0,
  washerR: 2.5,
  washerT: 0.4,
  midWasherT: 0.5,      // M2 brass/stainless washer separating the two 20 mm nylon spacers
  nutAF: 4.0,
  nutAC: 4.62,
  nutH: 1.6,
  clampStackH: 4.5,     // Nut(1.6) + Washer(0.38) + U-hook(0.54) + Washer(0.38) + Nut(1.6)
  nylonSpacerOD: 4.5,   // Standard AliExpress M2 unthreaded nylon spacer (ID 2.2 mm, OD 4.5 mm)
  nylonSpacerID: 2.2,
  nylonSpacerLen: 20.0, // Standard 20.0 mm length (2 × 20 mm + 0.5 mm washer + 4.5 mm clamp = 45.0 mm!)
  couplerOD: 4.0,
  couplerR: 2.0,

  // Default pitch (45.0 mm = 2 × 20 mm nylon spacers + middle washer + brass clamp)
  nodePitch: 45.0,
  firstNodeY: 22.5,
  effectiveRes: 22.5,

  // 3D-printable PETG centering spacer disc
  spacerThick: 2.0,
  spacerRimCham: 0.30,
  spacerBoreCham: 0.20,
  spacerIntervalNodes: 5, // Place one Ø15.5 mm centering disc every ~225 mm

  // Reed switch (MKA-14103 / GPS-14A) & 1/4W E24 axial resistor
  reedD: 2.0,
  reedLen: 14.0,
  resD: 2.3,
  resLen: 6.5,

  // Concentric AS/NZS 1477 Pressure PVC housing & Tall 9-Deck Sealed Float
  innerPipeOD: 21.3,
  innerPipeR: 10.65,
  floatID: 24.5,
  floatOD: 60.3,        // DN50 Tall 9-Deck Sealed Air Pontoon (68 mm reducer collars in 80 mm shroud)
  floatCollarOD: 68.0,
  floatH: 176.0,
  bottomCapDepth: 28.0,
  bottomPadH: 8.0,
  floorClearance: 28.0,

  // Top IP65 enclosure & epoxy vapour seal
  topStubLen: 40.0,
  epoxyPlugH: 15.0,
  pvcCapH: 4.0,
  gasketH: 2.0,
  ip65W: 85.0,
  ip65D: 58.0,
  ip65H: 36.0,
  ip65FloorT: 3.0,

  // Electrical pull-up & filter
  rPullup: 10000, // 10 kOhm 1%
  cFilterNf: 100, // 100 nF ceramic on A0 and A1
  openThreshold10Bit: 1005
};

/** 3-Tank Deployment Presets + 1.0 m Bench Prototype. */
export const M2_TANKS = {
  '1.0m': { key: '1.0m', label: '1.0 m Bench', rodLenMm: 1000, defaultCtrl: 'nano5v', desc: 'Compact bench prototype (1,000 mm)' },
  '1.2m': { key: '1.2m', label: '1.2 m Tank',  rodLenMm: 1260, defaultCtrl: 'esp32ads', desc: 'Tank 1 (~1.26 m active span)' },
  '2.0m': { key: '2.0m', label: '2.0 m Tank',  rodLenMm: 2000, defaultCtrl: 'esp32ads', desc: 'Tank 2 (2,000 mm active span)' },
  '3.0m': { key: '3.0m', label: '3.0 m Tank',  rodLenMm: 3000, defaultCtrl: 'esp32ads', desc: 'Tank 3 (3,000 mm active span)' }
};

/** Selectable AliExpress Nylon Spacer Pitch Configurations. */
export const M2_PITCH_MODES = {
  '45': {
    id: '45',
    pitchMm: 45.0,
    effectiveResMm: 22.5,
    label: '45.0 mm (2×20mm Spacers + Washer ★)',
    shortLabel: '45 mm (2×20)',
    gndSpacers20: 2,
    gndSpacers5: 0,
    gndMidWashers: 1,
    chSpacers20: 4,   // Rod 2/3 spans 90 mm between resistor clamps: 4×20 + 1×5 + washer + clamp
    chSpacers5: 1,
    chMidWashers: 1,
    stackFormula: '2×20.0 mm nylon + 0.5 mm M2 washer + 4.5 mm brass clamp = 45.0 mm',
    couplerNote: 'Natural 2×20 mm stack (Golden Ratio for Tall 9-Deck DN50/DN40!); trim 1 spacer (~10 mm) at each rod coupler.'
  },
  '50': {
    id: '50',
    pitchMm: 50.0,
    effectiveResMm: 25.0,
    label: '50.0 mm (2×20mm + 5mm Modular)',
    shortLabel: '50 mm (+5)',
    gndSpacers20: 2,
    gndSpacers5: 1,
    gndMidWashers: 1,
    chSpacers20: 4,   // Rod 2/3 spans 100 mm: 4×20 + 3×5 + washer + clamp
    chSpacers5: 3,
    chMidWashers: 1,
    stackFormula: '2×20.0 mm + 1×5.0 mm nylon + 0.5 mm washer + 4.5 mm clamp = 50.0 mm',
    couplerNote: 'Exact 5 symmetric nodes per 250 mm M2 rod — couplers sit dead-center between Node 5 and Node 6.'
  },
  '25': {
    id: '25',
    pitchMm: 25.0,
    effectiveResMm: 12.5,
    label: '25.0 mm (1×20mm High-Density)',
    shortLabel: '25 mm (1×20)',
    gndSpacers20: 1,
    gndSpacers5: 0,
    gndMidWashers: 1,
    chSpacers20: 2,   // Rod 2/3 spans 50 mm: 2×20 + 1×5 + washer + clamp
    chSpacers5: 1,
    chMidWashers: 1,
    stackFormula: '1×20.0 mm nylon + 0.5 mm washer + 4.5 mm clamp = 25.0 mm',
    couplerNote: 'High-density 10 nodes per 250 mm rod (requires compact 2-ring float rather than Tall 9-Deck).'
  }
};

/** Rod center coordinates in 3D XZ plane (matches STL XY rotated -90 deg about X). */
export function getM2RodXZ(index, pcd = M2.pcd) {
  const rad = (M2.rodAnglesDeg[index] * Math.PI) / 180;
  const r = pcd / 2;
  return { x: r * Math.cos(rad), z: -r * Math.sin(rad) };
}

/** Exact 20-value E24 Lookup Table (used whenever pairCount === 20; min 10-bit gap = 38 counts). */
export const E24_SPEC_20 = [
  { k: 1,  ohms: 470,    label: '470 Ω',  specV: 0.22, specAdc: 46 },
  { k: 2,  ohms: 1000,   label: '1.0 kΩ', specV: 0.45, specAdc: 93 },
  { k: 3,  ohms: 1600,   label: '1.6 kΩ', specV: 0.69, specAdc: 141 },
  { k: 4,  ohms: 2200,   label: '2.2 kΩ', specV: 0.90, specAdc: 184 },
  { k: 5,  ohms: 3000,   label: '3.0 kΩ', specV: 1.15, specAdc: 236 },
  { k: 6,  ohms: 3900,   label: '3.9 kΩ', specV: 1.40, specAdc: 287 },
  { k: 7,  ohms: 5100,   label: '5.1 kΩ', specV: 1.69, specAdc: 345 },
  { k: 8,  ohms: 6200,   label: '6.2 kΩ', specV: 1.91, specAdc: 392 },
  { k: 9,  ohms: 7500,   label: '7.5 kΩ', specV: 2.14, specAdc: 438 },
  { k: 10, ohms: 9100,   label: '9.1 kΩ', specV: 2.38, specAdc: 487 },
  { k: 11, ohms: 11000,  label: '11 kΩ',  specV: 2.62, specAdc: 536 },
  { k: 12, ohms: 13000,  label: '13 kΩ',  specV: 2.83, specAdc: 578 },
  { k: 13, ohms: 16000,  label: '16 kΩ',  specV: 3.08, specAdc: 630 },
  { k: 14, ohms: 20000,  label: '20 kΩ',  specV: 3.33, specAdc: 682 },
  { k: 15, ohms: 27000,  label: '27 kΩ',  specV: 3.65, specAdc: 747 },
  { k: 16, ohms: 36000,  label: '36 kΩ',  specV: 3.91, specAdc: 801 },
  { k: 17, ohms: 51000,  label: '51 kΩ',  specV: 4.18, specAdc: 855 },
  { k: 18, ohms: 75000,  label: '75 kΩ',  specV: 4.41, specAdc: 903 },
  { k: 19, ohms: 120000, label: '120 kΩ', specV: 4.62, specAdc: 944 },
  { k: 20, ohms: 240000, label: '240 kΩ', specV: 4.80, specAdc: 982 }
];

const E24_BASE = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0,
  3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1
];

const E24_POOL = (() => {
  const vals = [];
  for (const mult of [100, 1000, 10000, 100000]) {
    for (const b of E24_BASE) {
      const v = Math.round(b * mult);
      if (v >= 270 && v <= 330000) vals.push(v);
    }
  }
  return vals;
})();

function pickDistinctE24Table(pairCount) {
  const picked = [];
  let minIdx = 0;
  for (let i = 0; i < pairCount; i++) {
    const f = 0.036 + (i / Math.max(1, pairCount - 1)) * 0.924;
    const target = (M2.rPullup * f) / (1 - f);
    const maxIdx = E24_POOL.length - (pairCount - i);
    let bestIdx = minIdx;
    let bestErr = Infinity;
    for (let j = minIdx; j <= maxIdx; j++) {
      const err = Math.abs(E24_POOL[j] - target) / Math.max(target, 1);
      if (err < bestErr) {
        bestErr = err;
        bestIdx = j;
      }
    }
    picked.push(E24_POOL[bestIdx]);
    minIdx = bestIdx + 1;
  }
  return picked;
}

export function formatOhms(ohms) {
  if (ohms >= 1000000) return `${(ohms / 1000000).toFixed(1)} MΩ`;
  if (ohms >= 10000) return `${Math.round(ohms / 1000)} kΩ`;
  if (ohms >= 1000) return `${(ohms / 1000).toFixed(1)} kΩ`;
  return `${Math.round(ohms)} Ω`;
}

export const IEC_5BAND_COLORS = [
  { name: 'Blk', hex: '#0f172a' },
  { name: 'Brn', hex: '#78350f' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Org', hex: '#ea580c' },
  { name: 'Yel', hex: '#facc15' },
  { name: 'Grn', hex: '#16a34a' },
  { name: 'Blu', hex: '#2563eb' },
  { name: 'Vio', hex: '#7c3aed' },
  { name: 'Gry', hex: '#64748b' },
  { name: 'Wht', hex: '#f8fafc' }
];
const IEC_MULT_GOLD = { name: 'Gld', hex: '#d4af37' };
const IEC_MULT_SILVER = { name: 'Slv', hex: '#cbd5e1' };

/** Exact IEC 60062 5-band 1% metal-film resistor color code for any Ohm value. */
export function getE24FiveBands(ohms) {
  let sig = ohms;
  let multExp = 0;
  while (sig >= 1000) { sig /= 10; multExp += 1; }
  while (sig < 100) { sig *= 10; multExp -= 1; }
  const digits = Math.round(sig);
  const d1 = Math.floor(digits / 100) % 10;
  const d2 = Math.floor(digits / 10) % 10;
  const d3 = digits % 10;
  const multBand =
    multExp === -1 ? IEC_MULT_GOLD
      : multExp === -2 ? IEC_MULT_SILVER
        : IEC_5BAND_COLORS[Math.max(0, Math.min(9, multExp))];
  const tolBand = IEC_5BAND_COLORS[1]; // Brown = ±1% metal film
  const bands = [IEC_5BAND_COLORS[d1], IEC_5BAND_COLORS[d2], IEC_5BAND_COLORS[d3], multBand, tolBand];
  return { bands, codeText: bands.map((b) => b.name).join('-') };
}

export const M2_CONTROLLERS = {
  esp32ads: {
    id: 'esp32ads',
    name: 'ESP32 + ADS1115 (3.3V / 5V · 16-bit I2C)',
    shortName: '16-bit ADS1115',
    vdd: 3.3,
    adcMax: 26400, // 3.3 V @ ADS1115 PGA ±4.096 V (0.125 mV/LSB); ratiometric via A2_GND!
    openThreshold: 25950,
    maxSourceZ: 250000,
    busNote: 'Wi-Fi ESPHome · I2C 0x48 · A0=ODD, A1=EVEN, A2=VDD Ref'
  },
  nano5v: {
    id: 'nano5v',
    name: 'Arduino Nano (5.0 V · 10-bit A0/A1)',
    shortName: '5V 10-bit',
    vdd: 5.0,
    adcMax: 1023,
    openThreshold: 1005,
    maxSourceZ: 10000,
    busNote: 'I2C Slave (A4/A5) · A0=ODD, A1=EVEN (≤20 pairs/ch)'
  }
};

export const M2_SHROUDS = {
  '80': { id: '80', label: '80 mm PVC Shroud (DN50 Float ★)', od: 88.9, idMm: 82.0, perfPitch: 50 },
  '65': { id: '65', label: '65 mm PVC Shroud (DN40 Float)', od: 75.3, idMm: 68.0, perfPitch: 50 },
  none: { id: 'none', label: 'No Outer Shroud', od: 0, idMm: 0, perfPitch: 0 }
};

/**
 * Computes exact physical layout for any tank preset (`1.0m | 1.2m | 2.0m | 3.0m`),
 * pitch mode (`45 | 50 | 25`), and M2 rod length (`250 | 500 mm`).
 */
export function getM2Layout(st = {}) {
  const tankKey = M2_TANKS[st.tankKey] ? st.tankKey : '2.0m';
  const tank = M2_TANKS[tankKey];
  const pitchMode = M2_PITCH_MODES[String(st.pitchMode || '45')] || M2_PITCH_MODES['45'];
  const rodSegLen = Number(st.rodSegLen) === 500 ? 500.0 : 250.0;

  const rodLen = tank.rodLenMm;
  const pitchMm = pitchMode.pitchMm;
  const pairCount = Math.floor(rodLen / (2 * pitchMm));
  const totalNodes = pairCount * 2;
  const activeSpan = (totalNodes - 1) * pitchMm;
  const firstNodeY = +((rodLen - activeSpan) / 2).toFixed(2);
  const segCount = Math.ceil(rodLen / rodSegLen);
  const jointYs = [];
  for (let s = 1; s < segCount; s++) {
    const jy = s * rodSegLen;
    if (jy < rodLen - 15) jointYs.push(jy);
  }
  const effectiveResMm = +(pitchMm / 2).toFixed(2);

  // Exact AliExpress nylon spacer counts across all 3 rods!
  const gndIntervals = Math.max(0, totalNodes - 1);
  const chIntervals = Math.max(0, pairCount - 1) * 2; // Rod 2 (ODD) + Rod 3 (EVEN)
  const spacers20Mm = gndIntervals * pitchMode.gndSpacers20 + chIntervals * pitchMode.chSpacers20;
  const spacers5Mm = gndIntervals * pitchMode.gndSpacers5 + chIntervals * pitchMode.chSpacers5;
  const midWashers = gndIntervals * pitchMode.gndMidWashers + chIntervals * pitchMode.chMidWashers;
  const trimmedJointSpacers = pitchMm === 45.0 ? jointYs.length * 3 : 0;

  return {
    tankKey,
    tank,
    pitchMode,
    pitchMm,
    effectiveResMm,
    rodLen,
    rodSegLen,
    segCount,
    jointYs,
    pairCount,
    totalNodes,
    activeSpan,
    firstNodeY,
    lastNodeY: +(firstNodeY + activeSpan).toFixed(2),
    spacers20Mm,
    spacers5Mm,
    midWashers,
    trimmedJointSpacers
  };
}

/**
 * Returns the active E24 resistor lookup table for the given state (or legacy `(modules, controllerId)` args).
 */
export function getActiveE24Table(stOrModules = {}, controllerOverride = null) {
  let layout;
  let ctrlId;
  if (typeof stOrModules === 'number') {
    // Legacy signature compatibility: (modules, controllerId) at 25 mm
    const mods = stOrModules;
    ctrlId = controllerOverride || 'nano5v';
    layout = {
      pairCount: mods * 5,
      pitchMm: 25.0,
      firstNodeY: 12.5
    };
  } else {
    layout = getM2Layout(stOrModules);
    ctrlId = controllerOverride || stOrModules.controller || 'esp32ads';
  }

  const ctrl = M2_CONTROLLERS[ctrlId] || M2_CONTROLLERS.esp32ads;
  const pairCount = layout.pairCount;
  const useSpec20 = pairCount === 20;
  const picked = useSpec20 ? E24_SPEC_20.map((r) => r.ohms) : pickDistinctE24Table(pairCount);
  const rows = [];

  for (let i = 0; i < pairCount; i++) {
    const k = i + 1;
    const oddY = +(layout.firstNodeY + i * 2 * layout.pitchMm).toFixed(2);
    const evenY = +(layout.firstNodeY + (i * 2 + 1) * layout.pitchMm).toFixed(2);
    const ohms = picked[i];
    const label = useSpec20 ? E24_SPEC_20[i].label : formatOhms(ohms);
    const ratio = ohms / (M2.rPullup + ohms);
    const expectedV = ctrl.vdd * ratio;
    const expectedAdc = Math.round(ctrl.adcMax * ratio);
    const zSrc = (ohms * M2.rPullup) / (ohms + M2.rPullup);
    rows.push({ k, oddY, evenY, ohms, label, ratio, expectedV, expectedAdc, zSrc });
  }
  return rows;
}

/** 5 Final Pre-Build Checklist items updated for 2×20 mm Nylon Spacers & 3 Tanks. */
export const M2_PREBUILD_CHECKS = [
  {
    id: 'silica',
    title: '1. Drop Silica Gel Packs in Bottom Cap (Nylon Moisture Guard)',
    summary: 'Nylon 6/6 absorbs humidity and 120–240 kΩ top E24 steps are high-Z. Drop 2 silica desiccant packs into the dry DN15 pipe before gluing the bottom cap.',
    cam: 'bottom',
    focusY: 22
  },
  {
    id: 'nylon_unclamped',
    title: '2. Keep 2×20 mm Nylon Spacers Loose (Never Clamp in Electrical Path)',
    summary: 'Lock every reed & resistor U-hook strictly between all-brass Nut→Washer→U-hook→Washer→Nut sandwiches. Slide 2×20 mm nylon spacers + middle washer freely between brass clamps so creep never loosens contact.',
    cam: 'node',
    focusY: 225
  },
  {
    id: 'thermal_float',
    title: '3. Anchor Top Only — Let Bottom Float on Silicone Pad',
    summary: 'PVC expands ~3× more than brass (~3.6 mm on a 3.0 m tank over 30 °C!). Bolt rods rigidly at the top IP65 cap and let the bottom rest freely on an 8 mm silicone pad.',
    cam: 'bottom',
    focusY: 2
  },
  {
    id: 'filter_caps',
    title: '4. Fit 100 nF Ceramic Filter Caps + 10 kΩ 1% Pull-Ups on A0 & A1',
    summary: '100 nF ceramic caps on ODD (A0) and EVEN (A1) reject 2–3 m brass-rod EMI and stabilize ADS1115 / Nano sample-and-hold reads across 33 E24 steps.',
    cam: 'topcap',
    focusY: null
  },
  {
    id: 'polarity_test',
    title: '5. Bench-Test Tall 9-Deck Float Sweep on Bottom 500 mm First',
    summary: 'Slide your sealed DN50/DN40 Tall 9-Deck float over the first 10 reeds inside scrap DN15 PVC to confirm clean 1↔2 interlaced transitions (0% dead, 0% 3-switch) before sealing the tank.',
    cam: 'coupler',
    focusY: 250
  }
];
