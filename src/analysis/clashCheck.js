import { M, TANKS } from '../config/constants.js';

/**
 * Pure spatial & electrical DRC analyzer (Node.js + Browser compatible).
 * Evaluates all 5 critical mechanical and ADS1115 electrical tolerances.
 */
export function evaluateDrc({
  tankKey = '2.0m',
  hexRotDeg = 0,
  washerOd = M.washerOd,
  washerBore = M.washerBore,
  resTolPct = 1.0,
  couplerLen = M.couplerMaxLen
} = {}) {
  const tk = TANKS[tankKey] || TANKS['2.0m'];
  const hexR = M.hexAc / 2;

  const projExt = (dirDeg) => {
    let mx = 0;
    for (let k = 0; k < 6; k++) {
      const a = ((hexRotDeg + k * 60) * Math.PI) / 180;
      const dp = hexR * (Math.cos(a) * Math.cos((dirDeg * Math.PI) / 180) + Math.sin(a) * Math.sin((dirDeg * Math.PI) / 180));
      if (dp > mx) mx = dp;
    }
    return mx;
  };

  // 1. Radial Pipe Clearance inside Ø16.50 mm conservative Class 18 ID
  const nutFrontZ = projExt(90);
  const nutRearZ = projExt(-90);
  const frontW = M.reedOd + M.ladderGap + M.resOd; // 4.70 mm side-by-side reed + resistor
  const yFront = nutFrontZ + M.hsBarrierThk + M.resOd;
  const yRear = nutRearZ + M.hsBarrierThk + M.gndWireOd;
  const rFrontCorner = Math.hypot(yFront, frontW / 2);
  const rRearCorner = Math.hypot(yRear, M.gndWireOd / 2);
  const minPipeClr = M.pipeInnerR - Math.max(rFrontCorner, rRearCorner);
  const stackEnvMm = yFront + yRear;

  // 2. Axial Clearance between Coupler + Twin Jam Nuts and Adjacent 14 mm Glass Reeds
  const couplerStack = couplerLen + 2 * M.jamNutH; // 19.4 mm worst-case @ 15 mm coupler
  const glassGap = tk.pitch - M.reedLen;
  const axialMargin = (glassGap - couplerStack) / 2;

  // 3. Centering Washer Radial Glide Clearance & Radial Web Thickness
  const washerPipeClr = M.pipeInnerR - washerOd / 2;
  const washerFrontWeb = M.washerFrontYMin - washerBore / 2;
  const washerRearWeb = M.washerRearYMin - washerBore / 2;
  const minWasherWeb = Math.min(washerFrontWeb, washerRearWeb);

  // 4. Top-Cap Rod Tail Margin above Highest Reed Node
  const lastNodeY = tk.firstNodeY + (tk.nodes - 1) * tk.pitch;
  const tailMm = tk.rodLen - lastNodeY;
  const tailMargin = tailMm - M.topStackReqMm;

  // 5. Worst-Case Resistor Tolerance + 1 MOhm Pull-Down Loading vs ESPHome Match Window
  const nRes = tk.resistors;
  const stepRatio = 1.0 / nRes;
  const tolFrac = resTolPct / 100;
  let worstErrFracOfStep = 0;
  for (let k = 1; k <= tk.nodes; k++) {
    // Expected ratio with 1 MOhm pull-down compensated (exact ESPHome formula)
    const rBotNom = k * M.rStepOhms;
    const rTopNom = (nRes - k) * M.rStepOhms;
    const rEffNom = (rBotNom * M.rPulldownOhms) / (rBotNom + M.rPulldownOhms);
    const expRatio = rEffNom / (rTopNom + rEffNom);
    // Worst-case opposite tolerance skew (+tol on bottom, -tol on top)
    const rBotMax = rBotNom * (1 + tolFrac);
    const rTopMin = rTopNom * (1 - tolFrac);
    const rEffSkew = (rBotMax * M.rPulldownOhms) / (rBotMax + M.rPulldownOhms);
    const skewRatio = rEffSkew / (rTopMin + rEffSkew);
    const errSteps = Math.abs(skewRatio - expRatio) / stepRatio;
    if (errSteps > worstErrFracOfStep) worstErrFracOfStep = errSteps;
  }

  const checks = [
    {
      id: 'pipe-radial',
      name: 'Radial Stack vs Ø16.5 ID',
      status: minPipeClr < 0 ? 'err' : (minPipeClr < 1.2 ? 'warn' : 'ok'),
      value: `${minPipeClr >= 0 ? '+' : ''}${minPipeClr.toFixed(2)} mm`,
      detail: `Stack ${stackEnvMm.toFixed(2)} mm · corner R ${rFrontCorner.toFixed(2)}/8.25 mm`,
      focus: [0, 500, 4]
    },
    {
      id: 'coupler-axial',
      name: 'y=500 Coupler to Reed Glass',
      status: axialMargin < 0 ? 'err' : (axialMargin < 3.0 ? 'warn' : 'ok'),
      value: `${axialMargin >= 0 ? '+' : ''}${axialMargin.toFixed(1)} mm/side`,
      detail: `${glassGap.toFixed(1)} mm glass gap vs ${couplerStack.toFixed(1)} mm nut+jams`,
      focus: [0, 500, 0]
    },
    {
      id: 'washer-fit',
      name: 'Centering Washer Fit & Web',
      status: washerPipeClr <= 0 ? 'err' : (washerPipeClr < 0.15 || minWasherWeb < 0.85 ? 'warn' : 'ok'),
      value: `+${washerPipeClr.toFixed(2)} mm clr`,
      detail: `OD Ø${washerOd.toFixed(1)} · min web ${minWasherWeb.toFixed(2)} mm`,
      focus: [0, 513, 0]
    },
    {
      id: 'top-tail',
      name: 'Top-Cap Rod Tail Stack',
      status: tailMargin < 0 ? 'err' : (tailMargin < 5.0 ? 'warn' : 'ok'),
      value: `${tailMargin >= 0 ? '+' : ''}${tailMargin.toFixed(1)} mm`,
      detail: `Tail ${tailMm.toFixed(1)} mm vs 32.5 mm seal/nut budget`,
      focus: [0, tk.rodLen - 10, 0]
    },
    {
      id: 'adc-window',
      name: 'ADS1115 Tolerance Window',
      status: worstErrFracOfStep >= M.matchTolFrac ? 'err' : (worstErrFracOfStep > M.matchTolFrac * 0.72 ? 'warn' : 'ok'),
      value: `${(worstErrFracOfStep * 100).toFixed(1)}% step`,
      detail: `Worst ±${resTolPct.toFixed(1)}% drift vs ${(M.matchTolFrac * 100).toFixed(0)}% ESPHome gate`,
      focus: [-22, tk.rodLen + 6, -10]
    }
  ];

  const clashes = checks.filter((c) => c.status === 'err').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;

  return {
    tankKey,
    clashes,
    warnings,
    passCount: checks.filter((c) => c.status === 'ok').length,
    totalCount: checks.length,
    minPipeClr,
    stackEnvMm,
    axialMargin,
    tailMargin,
    worstErrFracOfStep,
    checks
  };
}
