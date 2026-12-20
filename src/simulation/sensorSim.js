import { M, TANKS } from '../config/constants.js';

/**
 * Exact software-ratiometric expected ratio for reed node k (1..N)
 * with N+1 resistors (1 kOhm below Node 1 and above Node N) and 1 MOhm pull-down.
 * Matches esphome/water_tank_common.yaml bit-for-bit.
 */
export function expectedNodeRatio(k, numNodes, rStep = M.rStepOhms, rPd = M.rPulldownOhms) {
  const nRes = numNodes + 1;
  const rBot = k * rStep;
  const rTop = (nRes - k) * rStep;
  const rEff = (rBot * rPd) / (rBot + rPd);
  return rEff / (rTop + rEff);
}

/**
 * Deterministic resistor tolerance profile for Monte-Carlo / worst-case testing.
 * Returns array of N+1 actual resistor values (Ohms).
 */
export function buildResistorChain(numNodes, tolPct = 1.0, skewWorstCase = false) {
  const nRes = numNodes + 1;
  const frac = tolPct / 100;
  const arr = [];
  for (let i = 0; i < nRes; i++) {
    if (skewWorstCase) {
      // Worst-case midpoint split: bottom half +tol, top half -tol
      arr.push(M.rStepOhms * (i < Math.floor(nRes / 2) ? 1 + frac : 1 - frac));
    } else {
      // Deterministic pseudo-random within ±tolPct
      const s = Math.sin((i + 1) * 12.9898) * 43758.5453;
      const u = (s - Math.floor(s)) * 2 - 1; // [-1, +1]
      arr.push(M.rStepOhms * (1 + u * frac));
    }
  }
  return arr;
}

/**
 * Solve 1D magnetic reed switch actuation, ratiometric voltage divider,
 * 16-bit ADS1115 quantization, and exact ESPHome node matching.
 */
export function solveSensorStep({
  tankKey = '2.0m',
  levelMm = 850.0,
  prevClosed = [],
  lastValidStep = 0,
  vdd = M.vddNom,
  resTolPct = 1.0,
  faultMode = 'none'
} = {}) {
  const tk = TANKS[tankKey] || TANKS['2.0m'];
  const minY = tk.firstNodeY;
  const maxY = tk.firstNodeY + (tk.nodes - 1) * tk.pitch;
  const floatY = Math.max(minY, Math.min(maxY, levelMm));

  // 1. Magnetic reed pull-in / drop-out hysteresis
  const prevSet = new Set(prevClosed);
  const closedNodes = [];
  for (let k = 1; k <= tk.nodes; k++) {
    const ny = tk.firstNodeY + (k - 1) * tk.pitch;
    const dist = Math.abs(floatY - ny);
    const thresh = prevSet.has(k) ? M.reedDropOutMm : M.reedPullInMm;
    if (dist <= thresh) closedNodes.push(k);
  }

  // 2. Apply optional fault injection
  const effVdd = faultMode === 'vdd_sag' ? 3.05 : vdd;
  const effLast = faultMode === 'power_cycle_dz' ? 0 : lastValidStep;
  const chain = buildResistorChain(tk.nodes, resTolPct, faultMode === 'res_skew');

  let vSig = 0.0;
  if (closedNodes.length > 0) {
    if (faultMode === 'open_gnd') {
      // Broken bottom GND return wire -> divider floats up to VDD through upper resistors & 1M pull-down
      const kHi = closedNodes[closedNodes.length - 1];
      let rTop = 0;
      for (let i = kHi; i < chain.length; i++) rTop += chain[i];
      vSig = effVdd * (M.rPulldownOhms / (rTop + M.rPulldownOhms));
    } else {
      // Single or adjacent dual-reed closure (shorted segments between kLo..kHi)
      const kLo = closedNodes[0];
      const kHi = closedNodes[closedNodes.length - 1];
      let rBot = 0;
      for (let i = 0; i < kLo; i++) rBot += chain[i];
      let rTop = 0;
      for (let i = kHi; i < chain.length; i++) rTop += chain[i];
      const rEff = (rBot * M.rPulldownOhms) / (rBot + M.rPulldownOhms);
      vSig = effVdd * (rEff / (rTop + rEff));
    }
  }

  // 3. 16-bit ADS1115 quantization (PGA ±4.096 V => 0.125 mV/LSB)
  const adcCounts = Math.max(0, Math.min(32767, Math.round(vSig / M.adsLsbV)));
  const vddCounts = Math.max(1, Math.min(32767, Math.round(effVdd / M.adsLsbV)));
  const vSigQuant = adcCounts * M.adsLsbV;
  const vddQuant = vddCounts * M.adsLsbV;
  const ratio = vSigQuant / vddQuant;

  // 4. Exact ESPHome matching logic (mirrors esphome/water_tank_common.yaml)
  const nRes = tk.resistors;
  const deadThresh = 0.5 / nRes;
  let inDeadZone = false;
  let matchStep = effLast;
  let matchErr = 0.0;
  let faultFlag = null;

  if (ratio < deadThresh) {
    inDeadZone = true;
  } else {
    let bestK = -1;
    let bestErr = 999;
    for (let k = 1; k <= tk.nodes; k++) {
      const exp = expectedNodeRatio(k, tk.nodes);
      const err = Math.abs(ratio - exp);
      if (err < bestErr) {
        bestErr = err;
        bestK = k;
      }
    }
    const maxErr = M.matchTolFrac / nRes;
    matchErr = bestErr;
    if (bestK >= 1 && bestErr <= maxErr) {
      matchStep = bestK;
    } else {
      faultFlag = 'OUT_OF_WINDOW';
    }
  }

  const pct = matchStep > 0 ? (100.0 * (matchStep - 1)) / (tk.nodes - 1) : null;
  const depthMm = matchStep > 0 ? tk.firstNodeY + (matchStep - 1) * tk.pitch : null;

  return {
    floatY,
    closedNodes,
    inDeadZone,
    vSig: vSigQuant,
    vddMeas: vddQuant,
    ratio,
    adcCounts,
    matchStep,
    lastValidStep: matchStep,
    matchErr,
    faultFlag,
    pct,
    depthMm
  };
}

/** Draw live ratiometric staircase & current ADS1115 wiper marker onto the HUD mini-canvas. */
export function renderSimWaveform(canvas, tankKey, simState) {
  if (!canvas) return;
  const tk = TANKS[tankKey] || TANKS['2.0m'];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(200, Math.round(canvas.clientWidth || 280));
  const h = Math.max(80, Math.round(canvas.clientHeight || 96));
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);

  const padL = 28, padR = 8, padT = 10, padB = 16;
  const pw = w - padL - padR, ph = h - padT - padB;

  // Grid lines
  c.strokeStyle = 'rgba(148,163,184,0.16)';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(padL, padT); c.lineTo(padL, padT + ph); c.lineTo(padL + pw, padT + ph);
  c.stroke();

  // Bars for expected ratio of all N nodes
  const bw = Math.max(2, pw / tk.nodes - 1.5);
  for (let k = 1; k <= tk.nodes; k++) {
    const r = expectedNodeRatio(k, tk.nodes);
    const x = padL + ((k - 1) / tk.nodes) * pw + 1;
    const bh = r * ph;
    const isClosed = simState.closedNodes.includes(k);
    const isLatched = simState.lastValidStep === k;
    c.fillStyle = isClosed ? '#38bdf8' : (isLatched ? '#34d399' : 'rgba(148,163,184,0.28)');
    c.fillRect(x, padT + ph - bh, bw, bh);
  }

  // Live horizontal ratio line
  const ry = padT + ph - Math.min(1, Math.max(0, simState.ratio)) * ph;
  c.strokeStyle = simState.inDeadZone ? '#f59e0b' : (simState.faultFlag ? '#fb7185' : '#38bdf8');
  c.lineWidth = 1.4;
  c.setLineDash([4, 3]);
  c.beginPath(); c.moveTo(padL, ry); c.lineTo(padL + pw, ry); c.stroke();
  c.setLineDash([]);

  // Axis labels
  c.fillStyle = '#94a3b8';
  c.font = '10px "JetBrains Mono", monospace';
  c.textAlign = 'right';
  c.fillText('1.0', padL - 4, padT + 4);
  c.fillText('0.0', padL - 4, padT + ph + 3);
  c.textAlign = 'left';
  c.fillStyle = simState.inDeadZone ? '#f59e0b' : '#34d399';
  c.fillText(
    simState.faultFlag
      ? `FAULT: ${simState.faultFlag}`
      : (simState.inDeadZone ? `HOLD Step ${simState.lastValidStep || '?'}` : `LOCK Step ${simState.matchStep}/${tk.nodes}`),
    padL + 6,
    padT + 10
  );
}
