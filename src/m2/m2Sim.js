/**
 * Interlaced ODD / EVEN Dual-Channel Magnetic Reed & Dynamic E24 ADC Simulator (v4.0).
 * Supports all 3 tanks (1.2 m / 2.0 m / 3.0 m + 1.0 m bench) and 45 mm / 50 mm / 25 mm pitches!
 * Pure JS (zero DOM/Three.js dependencies) — directly testable in Node.js!
 */
import { M2, M2_CONTROLLERS, getM2Layout, getActiveE24Table } from './m2Constants.js';

export const M2_FAULT_MODES = [
  { id: 'none', label: 'Fault: None' },
  { id: 'stuck_reed', label: 'Fault: Stuck Reed' },
  { id: 'condensation', label: 'Fault: Moisture 800kΩ' },
  { id: 'open_a0', label: 'Fault: Open A0' },
  { id: 'vdd_sag', label: 'Fault: Vdd -10%' }
];

function matchAdcToStep(adcVal, table, openThreshold) {
  if (adcVal > openThreshold) return { step: null, errCounts: 0 };
  let bestK = null;
  let bestErr = Infinity;
  for (const row of table) {
    const err = Math.abs(adcVal - row.expectedAdc);
    if (err < bestErr) {
      bestErr = err;
      bestK = row.k;
    }
  }
  return { step: bestK, errCounts: bestErr };
}

/**
 * Evaluates closed ODD/EVEN reeds with Tall 9-Deck Golden-Ratio overlap window (1.50 * pitch),
 * electrical divider voltages, ADC counts, source impedance, RC time constant, and exact P/2 level.
 */
export function evaluateM2Interlaced(opts = {}) {
  const {
    floatY = 977.5,
    tankKey = '2.0m',
    pitchMode = '45',
    rodSegLen = 500,
    controller = 'esp32ads',
    faultMode = 'none',
    prevClosedOdd = new Set(),
    prevClosedEven = new Set(),
    lastValidHeight = 977.5,
    lastValidLabel = 'E11'
  } = opts;

  const layout = getM2Layout({ tankKey, pitchMode, rodSegLen });
  const ctrl = M2_CONTROLLERS[controller] || M2_CONTROLLERS.esp32ads;
  const table = getActiveE24Table({ tankKey, pitchMode, rodSegLen, controller });
  const rodLen = layout.rodLen;

  // Golden-Ratio magnetic activation window matching the Tall 9-Deck Tapered Float:
  // Half-window = 0.72 * pitch (total active window = 1.44 * pitch -> 56% 1-sw / 44% 2-sw, 0% dead, 0% 3-sw!).
  const pullIn = layout.pitchMm * 0.72;
  const dropOut = layout.pitchMm * 0.76;

  const closedOdd = new Set();
  const closedEven = new Set();

  for (const row of table) {
    const dOdd = Math.abs(floatY - row.oddY);
    if (dOdd <= pullIn || (prevClosedOdd.has(row.k) && dOdd <= dropOut)) {
      closedOdd.add(row.k);
    }
    const dEven = Math.abs(floatY - row.evenY);
    if (dEven <= pullIn || (prevClosedEven.has(row.k) && dEven <= dropOut)) {
      closedEven.add(row.k);
    }
  }

  // Optional fault injection
  if (faultMode === 'stuck_reed') {
    const stuckK = floatY < rodLen * 0.35 ? Math.min(table.length, Math.max(4, table.length - 3)) : 2;
    closedOdd.add(stuckK);
  }
  if (faultMode === 'open_a0') {
    closedOdd.clear();
  }

  const vSupply = faultMode === 'vdd_sag' ? ctrl.vdd * 0.90 : ctrl.vdd;
  const leakOhms = faultMode === 'condensation' ? 800000 : Infinity;

  function solveChannel(closedSet) {
    let gTotal = Number.isFinite(leakOhms) ? 1 / leakOhms : 0;
    for (const k of closedSet) {
      gTotal += 1 / table[k - 1].ohms;
    }
    const rEff = gTotal > 0 ? 1 / gTotal : Infinity;
    const ratio = Number.isFinite(rEff) ? rEff / (M2.rPullup + rEff) : 1.0;
    const vPin = vSupply * ratio;
    // Both Arduino Nano (AVcc ref) and ADS1115 (software-ratiometric A2_GND VDD ref!) reject Vdd drift;
    // in 'vdd_sag' fault test we still flag the sag warning for diagnostics.
    const adcRatio = ratio;
    const adc = Math.max(0, Math.min(ctrl.adcMax, Math.round(ctrl.adcMax * adcRatio)));
    const zSrc = Number.isFinite(rEff) ? (rEff * M2.rPullup) / (rEff + M2.rPullup) : M2.rPullup;
    const rcMs = (zSrc * (M2.cFilterNf * 1e-9)) * 1000;
    const matched = matchAdcToStep(adc, table, ctrl.openThreshold);
    return {
      closedSteps: Array.from(closedSet).sort((a, b) => a - b),
      rEff,
      vPin,
      adc,
      zSrc,
      rcMs,
      step: matched.step,
      errCounts: matched.errCounts,
      isOpen: matched.step === null
    };
  }

  const odd = solveChannel(closedOdd);
  const even = solveChannel(closedEven);

  let state = 'HOLD';
  let severity = 'ok';
  let decodedHeight = lastValidHeight;
  let decodedLabel = lastValidLabel;
  let stateDetail = 'Holding Last Valid';

  const kOdd = odd.step;
  const kEven = even.step;

  if (kOdd !== null && kEven === null) {
    const row = table[kOdd - 1];
    state = 'ODD';
    decodedHeight = row.oddY;
    decodedLabel = `O${kOdd}`;
    stateDetail = `ODD Step ${kOdd} (${row.label})`;
  } else if (kOdd === null && kEven !== null) {
    const row = table[kEven - 1];
    state = 'EVEN';
    decodedHeight = row.evenY;
    decodedLabel = `E${kEven}`;
    stateDetail = `EVEN Step ${kEven} (${row.label})`;
  } else if (kOdd !== null && kEven !== null) {
    if (kOdd === kEven) {
      const row = table[kOdd - 1];
      state = 'MIDPOINT';
      decodedHeight = +((row.oddY + row.evenY) / 2).toFixed(2);
      decodedLabel = `M${kOdd}a`;
      stateDetail = `${layout.effectiveResMm} mm Midpoint (O${kOdd} + E${kEven})`;
    } else if (kOdd === kEven + 1) {
      const rowE = table[kEven - 1];
      const rowO = table[kOdd - 1];
      state = 'MIDPOINT';
      decodedHeight = +((rowE.evenY + rowO.oddY) / 2).toFixed(2);
      decodedLabel = `M${kEven}b`;
      stateDetail = `${layout.effectiveResMm} mm Midpoint (E${kEven} + O${kOdd})`;
    } else {
      state = 'FAULT';
      severity = 'err';
      decodedHeight = lastValidHeight;
      decodedLabel = 'FAULT';
      stateDetail = `STUCK-REED FAULT (|O${kOdd} - E${kEven}| > 1)`;
    }
  } else {
    state = 'HOLD';
    severity = 'warn';
    stateDetail = 'Between Reeds · Holding Last Valid';
  }

  if (severity === 'ok' && faultMode === 'condensation' && ((kOdd && kOdd >= table.length - 3) || (kEven && kEven >= table.length - 3))) {
    severity = 'warn';
    stateDetail += ' · Moisture Skew (check silica)!';
  } else if (severity === 'ok' && faultMode === 'vdd_sag') {
    severity = 'ok';
    stateDetail += ' · Ratiometric (VDD -10% rejected!)';
  }

  const pct = Math.max(0, Math.min(100, (decodedHeight / rodLen) * 100));
  const maxZSrc = Math.max(odd.isOpen ? 0 : odd.zSrc, even.isOpen ? 0 : even.zSrc);
  const rcMs = Math.max(odd.isOpen ? 0 : odd.rcMs, even.isOpen ? 0 : even.rcMs);

  return {
    layout,
    floatY,
    rodLen,
    ctrl,
    table,
    closedOdd,
    closedEven,
    odd,
    even,
    state,
    severity,
    decodedHeight,
    decodedLabel,
    stateDetail,
    pct,
    maxZSrc,
    rcMs,
    faultMode
  };
}
