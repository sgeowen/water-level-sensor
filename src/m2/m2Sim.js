/**
 * Interlaced ODD / EVEN Dual-Channel Magnetic Reed & 20-Value E24 ADC Simulator.
 * Pure JS (zero DOM/Three.js dependencies) — directly testable in Node.js!
 *
 * Decoding Rules (from specification):
 *   - A0 = Step k, A1 = Open (>openThreshold)          -> Odd height (2k - 1), y = oddY
 *   - A0 = Step k, A1 = Step k                         -> Exact 12.5 mm Midpoint between Odd k & Even k
 *   - A0 = Open (>openThreshold), A1 = Step k          -> Even height (2k), y = evenY
 *   - A0 = Step k+1, A1 = Step k                       -> Exact 12.5 mm Midpoint between Even k & Odd k+1
 *   - |Step(A0) - Step(A1)| > 1 (or non-adjacent pair) -> Stuck-Reed Fault Flag!
 */
import { M2, M2_CONTROLLERS, getActiveE24Table } from './m2Constants.js';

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
 * Computes closed ODD/EVEN reeds with hysteresis, electrical divider voltages, ADC counts,
 * source impedance, RC time constant, and exact 12.5 mm interlaced decoded level.
 */
export function evaluateM2Interlaced({
  floatY = 487.5,
  modules = 4,
  controller = 'nano5v',
  faultMode = 'none',
  prevClosedOdd = new Set(),
  prevClosedEven = new Set(),
  lastValidHeight = 487.5,
  lastValidLabel = 'E10'
} = {}) {
  const ctrl = M2_CONTROLLERS[controller] || M2_CONTROLLERS.nano5v;
  const table = getActiveE24Table(modules, controller);
  const rodLen = modules * M2.modLen;

  // Magnetic ring float zone: pull-in 15.0 mm, drop-out 16.5 mm around float center.
  // Because adjacent ODD & EVEN reeds are 25.0 mm apart, at the exact midpoint (12.5 mm from each)
  // BOTH ODD and EVEN close simultaneously -> crisp 12.5 mm effective resolution!
  // Same-channel reeds are 50.0 mm apart -> zero same-channel parallel-resistor collisions!
  const pullIn = 15.0;
  const dropOut = 16.5;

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

  // Inject optional faults for diagnostics testing
  if (faultMode === 'stuck_reed') {
    // Latch Step 2 ODD (or Step 18 if float is low) to trigger |Step(A0) - Step(A1)| > 1
    const stuckK = floatY < 300 ? Math.min(table.length, 15) : 2;
    closedOdd.add(stuckK);
  }
  if (faultMode === 'open_a0') {
    closedOdd.clear();
  }

  const vSupply = faultMode === 'vdd_sag' ? ctrl.vdd * 0.90 : ctrl.vdd;
  const leakOhms = faultMode === 'condensation' ? 800000 : Infinity; // Simulated internal moisture path

  function solveChannel(closedSet) {
    let gTotal = Number.isFinite(leakOhms) ? 1 / leakOhms : 0;
    for (const k of closedSet) {
      gTotal += 1 / table[k - 1].ohms;
    }
    const rEff = gTotal > 0 ? 1 / gTotal : Infinity;
    const ratio = Number.isFinite(rEff) ? rEff / (M2.rPullup + rEff) : 1.0;
    const vPin = vSupply * ratio;
    // Ratiometric ADC (Nano AVcc tracks Vdd; ADS1115 uses fixed internal Vref so Vdd sag shifts ADS1115 counts)
    const adcRatio = ctrl.id === 'nano5v' ? ratio : (vPin / ctrl.vdd);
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

  // Interlaced ODD / EVEN Decoding State Machine
  let state = 'HOLD';
  let severity = 'ok';
  let decodedHeight = lastValidHeight;
  let decodedLabel = lastValidLabel;
  let stateDetail = 'Dead-Zone Hold (last valid)';

  const kOdd = odd.step;
  const kEven = even.step;

  if (kOdd !== null && kEven === null) {
    // Pure ODD channel hit: height = oddY = (2k - 1) * 25 - 12.5
    const row = table[kOdd - 1];
    state = 'ODD';
    decodedHeight = row.oddY;
    decodedLabel = `O${kOdd}`;
    stateDetail = `ODD Step ${kOdd} (${row.label})`;
  } else if (kOdd === null && kEven !== null) {
    // Pure EVEN channel hit: height = evenY = 2k * 25 - 12.5
    const row = table[kEven - 1];
    state = 'EVEN';
    decodedHeight = row.evenY;
    decodedLabel = `E${kEven}`;
    stateDetail = `EVEN Step ${kEven} (${row.label})`;
  } else if (kOdd !== null && kEven !== null) {
    // Both channels active simultaneously!
    if (kOdd === kEven) {
      // Exact 12.5 mm midpoint between Odd k and Even k
      const row = table[kOdd - 1];
      state = 'MIDPOINT';
      decodedHeight = (row.oddY + row.evenY) / 2;
      decodedLabel = `M${kOdd}a`;
      stateDetail = `12.5 mm Midpoint (O${kOdd} + E${kEven})`;
    } else if (kOdd === kEven + 1) {
      // Exact 12.5 mm midpoint between Even k and Odd k+1
      const rowE = table[kEven - 1];
      const rowO = table[kOdd - 1];
      state = 'MIDPOINT';
      decodedHeight = (rowE.evenY + rowO.oddY) / 2;
      decodedLabel = `M${kEven}b`;
      stateDetail = `12.5 mm Midpoint (E${kEven} + O${kOdd})`;
    } else {
      // Non-adjacent channels closed -> Stuck-Reed Fault!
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

  // Flag high-Z condensation skew or Vdd sag warning on non-ratiometric ADS1115
  if (severity === 'ok' && faultMode === 'condensation' && ((kOdd && kOdd >= 17) || (kEven && kEven >= 17))) {
    severity = 'warn';
    stateDetail += ' · Moisture Skew!';
  } else if (severity === 'ok' && faultMode === 'vdd_sag' && ctrl.id === 'esp32ads') {
    severity = 'warn';
    stateDetail += ' · Ref Drift (needs ratiometric)';
  }

  const pct = Math.max(0, Math.min(100, (decodedHeight / rodLen) * 100));
  const maxZSrc = Math.max(odd.isOpen ? 0 : odd.zSrc, even.isOpen ? 0 : even.zSrc);
  const rcMs = Math.max(odd.isOpen ? 0 : odd.rcMs, even.isOpen ? 0 : even.rcMs);

  return {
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
