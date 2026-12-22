/**
 * 3 x M2 (250 mm) Interlaced Brass Rod Water Level Sensor — Core Constants & E24 LUT.
 * Pure JS (zero Three.js / DOM dependencies) so Node.js unit tests can import directly.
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
  // Under rotateX(-PI/2) from XY STL -> XZ 3D: (x, z) = (R*cos(a), -R*sin(a))
  rodAnglesDeg: [90.0, 210.0, 330.0],
  rodMeta: [
    { id: 'GND', label: 'Rod 1 · GND', angleDeg: 90.0, color: '#94a3b8', hex: 0x94a3b8 },
    { id: 'ODD', label: 'Rod 2 · ODD (A0)', angleDeg: 210.0, color: '#38bdf8', hex: 0x38bdf8 },
    { id: 'EVEN', label: 'Rod 3 · EVEN (A1)', angleDeg: 330.0, color: '#34d399', hex: 0x34d399 }
  ],

  // Fasteners & couplers
  washerOD: 5.0,
  washerR: 2.5,
  washerT: 0.3,
  nutAF: 4.0,
  nutAC: 4.62,
  nutH: 1.6,
  clampStackH: 4.35, // Nut(1.6) + Washer(0.3) + U-hook(0.55) + Washer(0.3) + Nut(1.6)
  couplerOD: 4.0,
  couplerR: 2.0,

  // Nodes & pitch
  nodePitch: 25.0,
  firstNodeY: 12.5,
  effectiveRes: 12.5,
  nodesPerMod: 10,
  pairsPerMod: 5,

  // Spacer disc (3D-printable PETG / Nylon)
  spacerThick: 2.0,
  spacerRimCham: 0.30,
  spacerBoreCham: 0.20,
  spacerMidInterval: 125.0,

  // Reed switch (MKA-14103 / GPS-14A) & 1/4W E24 axial resistor
  reedD: 2.0,
  reedLen: 14.0,
  resD: 2.3,
  resLen: 6.5,

  // Concentric AS/NZS 1477 Pressure PVC housing
  innerPipeOD: 21.3,
  innerPipeR: 10.65,
  floatID: 26.0,
  floatOD: 48.0,
  floatH: 26.0,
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

/** Rod center coordinates in 3D XZ plane (matches STL XY rotated -90 deg about X). */
export function getM2RodXZ(index, pcd = M2.pcd) {
  const rad = (M2.rodAnglesDeg[index] * Math.PI) / 180;
  const r = pcd / 2;
  return { x: r * Math.cos(rad), z: -r * Math.sin(rad) };
}

/** Exact 20-value E24 Lookup Table from specification (R_pu = 10 kOhm, 5V 10-bit ADC). */
export const E24_SPEC_20 = [
  { k: 1,  oddY: 12.5,  evenY: 37.5,  ohms: 470,    label: '470 Ω',  specV: 0.22, specAdc: 46 },
  { k: 2,  oddY: 62.5,  evenY: 87.5,  ohms: 1000,   label: '1.0 kΩ', specV: 0.45, specAdc: 93 },
  { k: 3,  oddY: 112.5, evenY: 137.5, ohms: 1600,   label: '1.6 kΩ', specV: 0.69, specAdc: 141 },
  { k: 4,  oddY: 162.5, evenY: 187.5, ohms: 2200,   label: '2.2 kΩ', specV: 0.90, specAdc: 184 },
  { k: 5,  oddY: 212.5, evenY: 237.5, ohms: 3000,   label: '3.0 kΩ', specV: 1.15, specAdc: 236 },
  { k: 6,  oddY: 262.5, evenY: 287.5, ohms: 3900,   label: '3.9 kΩ', specV: 1.40, specAdc: 287 },
  { k: 7,  oddY: 312.5, evenY: 337.5, ohms: 5100,   label: '5.1 kΩ', specV: 1.69, specAdc: 345 },
  { k: 8,  oddY: 362.5, evenY: 387.5, ohms: 6200,   label: '6.2 kΩ', specV: 1.91, specAdc: 392 },
  { k: 9,  oddY: 412.5, evenY: 437.5, ohms: 7500,   label: '7.5 kΩ', specV: 2.14, specAdc: 438 },
  { k: 10, oddY: 462.5, evenY: 487.5, ohms: 9100,   label: '9.1 kΩ', specV: 2.38, specAdc: 487 },
  { k: 11, oddY: 512.5, evenY: 537.5, ohms: 11000,  label: '11 kΩ',  specV: 2.62, specAdc: 536 },
  { k: 12, oddY: 562.5, evenY: 587.5, ohms: 13000,  label: '13 kΩ',  specV: 2.83, specAdc: 578 },
  { k: 13, oddY: 612.5, evenY: 637.5, ohms: 16000,  label: '16 kΩ',  specV: 3.08, specAdc: 630 },
  { k: 14, oddY: 662.5, evenY: 687.5, ohms: 20000,  label: '20 kΩ',  specV: 3.33, specAdc: 682 },
  { k: 15, oddY: 712.5, evenY: 737.5, ohms: 27000,  label: '27 kΩ',  specV: 3.65, specAdc: 747 },
  { k: 16, oddY: 762.5, evenY: 787.5, ohms: 36000,  label: '36 kΩ',  specV: 3.91, specAdc: 801 },
  { k: 17, oddY: 812.5, evenY: 837.5, ohms: 51000,  label: '51 kΩ',  specV: 4.18, specAdc: 855 },
  { k: 18, oddY: 862.5, evenY: 887.5, ohms: 75000,  label: '75 kΩ',  specV: 4.41, specAdc: 903 },
  { k: 19, oddY: 912.5, evenY: 937.5, ohms: 120000, label: '120 kΩ', specV: 4.62, specAdc: 944 },
  { k: 20, oddY: 962.5, evenY: 987.5, ohms: 240000, label: '240 kΩ', specV: 4.80, specAdc: 982 }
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
      if (v >= 220 && v <= 360000) vals.push(v);
    }
  }
  return vals;
})();

function pickDistinctE24Table(pairCount) {
  const picked = [];
  let minIdx = 0;
  for (let i = 0; i < pairCount; i++) {
    const f = 0.032 + (i / (pairCount - 1)) * 0.932;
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
  while (sig >= 1000) {
    sig /= 10;
    multExp += 1;
  }
  while (sig < 100) {
    sig *= 10;
    multExp -= 1;
  }
  const digits = Math.round(sig);
  const d1 = Math.floor(digits / 100) % 10;
  const d2 = Math.floor(digits / 10) % 10;
  const d3 = digits % 10;
  const multBand =
    multExp === -1
      ? IEC_MULT_GOLD
      : multExp === -2
        ? IEC_MULT_SILVER
        : IEC_5BAND_COLORS[Math.max(0, Math.min(9, multExp))];
  const tolBand = IEC_5BAND_COLORS[1]; // Brown = ±1% metal film
  const bands = [IEC_5BAND_COLORS[d1], IEC_5BAND_COLORS[d2], IEC_5BAND_COLORS[d3], multBand, tolBand];
  return { bands, codeText: bands.map((b) => b.name).join('-') };
}

export const M2_CONTROLLERS = {
  nano5v: {
    id: 'nano5v',
    name: 'Arduino Nano (5.0 V · 10-bit)',
    shortName: '5V 10-bit',
    vdd: 5.0,
    adcMax: 1023,
    openThreshold: 1005,
    maxSourceZ: 10000,
    busNote: 'I2C Slave (A4/A5) · A0=ODD, A1=EVEN'
  },
  esp32ads: {
    id: 'esp32ads',
    name: 'ESP32 + ADS1115 (3.3 V · 16-bit)',
    shortName: '3.3V 16-bit',
    vdd: 3.3,
    adcMax: 26400, // 3.3V at ADS1115 PGA ±4.096V (0.125 mV/LSB)
    openThreshold: 25950,
    maxSourceZ: 250000,
    busNote: 'Wi-Fi ESPHome · I2C 0x48 · A0=ODD, A1=EVEN'
  }
};

export const M2_SHROUDS = {
  '65': { id: '65', label: '65 mm PVC Shroud', od: 75.3, idMm: 68.0, perfPitch: 50 },
  '80': { id: '80', label: '80 mm PVC Shroud', od: 88.9, idMm: 82.0, perfPitch: 50 },
  none: { id: 'none', label: 'No Outer Shroud', od: 0, idMm: 0, perfPitch: 0 }
};

/**
 * Returns the active E24 resistor lookup table for `modules` (2, 4, 5, 8) and controller.
 * For 2 or 4 modules (10 or 20 steps/channel), uses the exact specification E24_SPEC_20 values.
 * For 5 or 8 modules (25 or 40 steps/channel), spans linear voltage fractions snapped to E24.
 */
export function getActiveE24Table(modules = 4, controllerId = 'nano5v') {
  const ctrl = M2_CONTROLLERS[controllerId] || M2_CONTROLLERS.nano5v;
  const pairCount = modules * M2.pairsPerMod;
  const extendedOhms = modules > 4 ? pickDistinctE24Table(pairCount) : null;
  const rows = [];

  for (let i = 0; i < pairCount; i++) {
    const k = i + 1;
    const oddY = 12.5 + i * 50.0;
    const evenY = 37.5 + i * 50.0;
    let ohms;
    let label;
    if (modules <= 4) {
      ohms = E24_SPEC_20[i].ohms;
      label = E24_SPEC_20[i].label;
    } else {
      ohms = extendedOhms[i];
      label = formatOhms(ohms);
    }
    const ratio = ohms / (M2.rPullup + ohms);
    const expectedV = ctrl.vdd * ratio;
    const expectedAdc = Math.round(ctrl.adcMax * ratio);
    const zSrc = (ohms * M2.rPullup) / (ohms + M2.rPullup);
    rows.push({ k, oddY, evenY, ohms, label, ratio, expectedV, expectedAdc, zSrc });
  }
  return rows;
}

/** 5 Final Pre-Build Checklist items from user specification (with 3D focus targets). */
export const M2_PREBUILD_CHECKS = [
  {
    id: 'silica',
    title: '1. Drop Silica Gel Packet in Bottom Cap',
    summary: 'At 120–240 kΩ, condensation creates leakage paths that skew top ADC readings. Drop 1–2 desiccant sachets inside before gluing bottom cap.',
    cam: 'bottom',
    focusY: 22
  },
  {
    id: 'thermal_float',
    title: '2. Anchor Top Only — Let Bottom Float',
    summary: 'PVC expands ~3× more than brass (~1.2 mm/m per 30 °C swing). Bolt rods rigidly at top IP65 cap; rest bottom freely on silicone/foam pad.',
    cam: 'bottom',
    focusY: 2
  },
  {
    id: 'filter_caps',
    title: '3. Fit 100 nF Ceramic Filter Caps on A0 & A1',
    summary: 'At Step 20 (240 kΩ), Z_src = 9.60 kΩ (near ATmega328P 10 kΩ limit). 100 nF to GND stabilizes S&H charge and rejects 1 m rod EMI.',
    cam: 'topcap',
    focusY: null // computed dynamically from rodLen
  },
  {
    id: 'clean_brass',
    title: '4. Degrease Brass + Threadlock Outer Nuts',
    summary: 'Wipe M2 rods & washers with IPA before clamping. After snugging with 4 mm nut driver, dab nail polish or Loctite 222 on outer nut face.',
    cam: 'node',
    focusY: 237.5
  },
  {
    id: 'polarity_test',
    title: '5. Bench-Test Magnet Polarity on Module 1 First',
    summary: 'Slide ring float over completed 250 mm Module 1 inside scrap 15 mm PVC to verify crisp ODD + EVEN overlap switching before building Modules 2–4.',
    cam: 'coupler',
    focusY: 250
  }
];
