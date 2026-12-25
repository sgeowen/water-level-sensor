/**
 * Spatial, Mechanical & Electrical Design Rule Checker (DRC) for 3 × M2 Nylon-Spacer Truss (v4.0).
 * Pure JS (zero DOM / Three.js dependencies) — directly tested in Node.js!
 */
import { M2, M2_CONTROLLERS, M2_SHROUDS, getM2Layout, getActiveE24Table } from './m2Constants.js';

export function computeM2Drc(st = {}) {
  const layout = getM2Layout(st);
  const pipeId = st.pipeId ?? 17.0;
  const pcd = M2.pcd;
  const discOd = st.discOd ?? 15.5;
  const discBore = st.discBore ?? 2.2;
  const cLen = st.couplerLen ?? 10.0;
  const rodLen = layout.rodLen;
  const ctrl = M2_CONTROLLERS[st.controller] || M2_CONTROLLERS.esp32ads;
  const table = getActiveE24Table(st);

  // 1. Equilateral triangle geometry & outer envelope inside 15 mm PVC
  const c2c = pcd * Math.sin(Math.PI / 3); // 8.227 mm
  const maxWasherEnv = pcd + M2.washerOD;  // 14.50 mm (nylon spacer OD 4.5 mm < washer OD 5.0 mm!)
  const pipeClrDiam = pipeId - maxWasherEnv; // 2.50 mm @ 17.0 ID, 2.00 mm @ 16.5 ID
  const discClrDiam = pipeId - discOd;

  // 2. Electrical air gaps (zero heat-shrink validation + nylon spacer clearance)
  const gapWasherToRod = c2c - M2.washerR - M2.rodR;     // 4.727 mm
  const gapWasherToWasher = c2c - M2.washerOD;           // 3.227 mm
  const gapSpacerToSpacer = c2c - M2.nylonSpacerOD;      // 3.727 mm

  // 3. Printable PETG spacer disc wall & bore margins
  const spacerOuterRim = discOd / 2 - pcd / 2 - discBore / 2; // 1.90 mm @ 15.5 OD, 2.2 bore
  const spacerHoleWeb = c2c - discBore;                       // 6.027 mm

  // 4. Nylon spacer stack-up & rod-coupler seam audit
  const stackErrMm = Math.abs(
    layout.pitchMode.gndSpacers20 * M2.nylonSpacerLen +
    layout.pitchMode.gndSpacers5 * 5.0 +
    layout.pitchMode.gndMidWashers * M2.midWasherT +
    M2.clampStackH -
    layout.pitchMm
  );
  const needsCouplerTrim = layout.trimmedJointSpacers > 0;

  // 5. Top-cap anchor rod tail check
  const topTailAvail = st.topStub !== false ? M2.topStubLen : layout.firstNodeY;
  const topTailReq = 32.0;

  // 6. E24 ADC minimum step margin & max source impedance
  let minStepGap = Infinity;
  let worstStepPair = '1→2';
  for (let i = 1; i < table.length; i++) {
    const gap = table[i].expectedAdc - table[i - 1].expectedAdc;
    if (gap < minStepGap) {
      minStepGap = gap;
      worstStepPair = `${table[i - 1].k}→${table[i].k}`;
    }
  }
  const topRow = table[table.length - 1];
  const openGap = ctrl.openThreshold - topRow.expectedAdc;
  const maxZSrc = topRow.zSrc;

  // 7. Thermal expansion margin (PVC ~70 ppm/°C vs Brass ~19 ppm/°C over 30 °C swing)
  const thermalDeltaMm = +((rodLen / 1000) * 1.53).toFixed(2);

  const rules = [
    {
      id: 'pipe_envelope',
      title: '15 mm PVC Envelope & Disc Glide',
      metric: `Env ${maxWasherEnv.toFixed(2)} mm (Spacer Ø${M2.nylonSpacerOD}) in Ø${pipeId.toFixed(1)} ID`,
      detail: `Washer clr ${pipeClrDiam.toFixed(2)} mm · Spacer disc glide clr ${discClrDiam.toFixed(2)} mm · Nylon spacers stay strictly inside Ø5.0 mm washer envelope.`,
      status: discClrDiam < 0.3 ? 'err' : pipeClrDiam < 1.5 || discClrDiam < 0.8 ? 'warn' : 'ok',
      cam: 'section',
      focusY: Math.min(250, rodLen / 2)
    },
    {
      id: 'air_gaps',
      title: 'Centered Core & Inter-Rod Air Gaps (No Heat-Shrink)',
      metric: `W↔W ${gapWasherToWasher.toFixed(2)} mm · Nylon↔Nylon ${gapSpacerToSpacer.toFixed(2)} mm`,
      detail: `Ø4.50 mm central core gives +1.25 mm reed & +1.10 mm resistor clearance; all electrical U-hooks clamped all-metal between brass nuts/washers.`,
      status: gapWasherToWasher >= 2.5 ? 'ok' : 'warn',
      cam: 'section',
      focusY: Math.min(250, rodLen / 2)
    },
    {
      id: 'nylon_spacer_stack',
      title: `AliExpress Nylon Spacer Stack (${layout.pitchMm.toFixed(1)} mm Pitch)`,
      metric: `${layout.pitchMode.gndSpacers20}×20mm${layout.pitchMode.gndSpacers5 ? ` + ${layout.pitchMode.gndSpacers5}×5mm` : ''} + Washer · Δ=${stackErrMm.toFixed(1)} mm`,
      detail: needsCouplerTrim
        ? `${layout.pitchMode.stackFormula}. ${layout.jointYs.length} rod joint(s) @ ${layout.rodSegLen} mm (${layout.trimmedJointSpacers} spacers trimmed by ${cLen} mm to bridge standoffs). Keep dry with silica gel.`
        : `${layout.pitchMode.stackFormula}. ${layout.pitchMode.couplerNote}`,
      status: stackErrMm <= 0.5 ? 'ok' : 'warn',
      cam: 'node',
      focusY: layout.firstNodeY + layout.pitchMm * 2
    },
    {
      id: 'spacer_walls',
      title: '3D-Printed Ø15.5 mm Centering Disc Wall Strength',
      metric: `Rim ${spacerOuterRim.toFixed(2)} mm · Bore Ø${discBore.toFixed(1)} · Web ${spacerHoleWeb.toFixed(2)} mm`,
      detail: `PETG/Nylon 2.0 mm thick with 0.30 mm chamfer; placed every ${M2.spacerIntervalNodes} nodes (~${(M2.spacerIntervalNodes * layout.pitchMm).toFixed(0)} mm).`,
      status: spacerOuterRim < 1.2 ? 'err' : spacerOuterRim < 1.6 ? 'warn' : 'ok',
      cam: 'section',
      focusY: Math.min(250, rodLen / 2)
    },
    {
      id: 'top_anchor_tail',
      title: 'Top-Cap Epoxy Anchor & Thermal Float Pad',
      metric: `Tail ${topTailAvail.toFixed(1)} mm · ΔL(30°C)=${thermalDeltaMm} mm (${layout.tank.label})`,
      detail: st.topStub !== false
        ? `40 mm top stub clears 15 mm epoxy plug + cap + IP65 floor; floating 8 mm bottom silicone pad absorbs ${thermalDeltaMm} mm PVC expansion.`
        : `Enable 40 mm Top Stub option so all 3×M2 rods reach the IP65 ring lugs cleanly.`,
      status: topTailAvail >= topTailReq ? 'ok' : 'warn',
      cam: 'topcap',
      focusY: rodLen + 25
    },
    {
      id: 'adc_e24_margin',
      title: `E24 ADC Margin (${ctrl.shortName} · ${table.length} Steps/Ch)`,
      metric: `Min Δ=${minStepGap} cts (${worstStepPair}) · Z_max=${(maxZSrc / 1000).toFixed(2)} kΩ`,
      detail:
        minStepGap >= 28
          ? `Open gap ${openGap} cts · ${layout.totalNodes} reeds (${layout.effectiveResMm} mm interlaced res) with 100 nF filter caps on A0 & A1.`
          : `Low 10-bit margin (${minStepGap} cts) for ${table.length} steps/ch — switch Controller to ESP32 + ADS1115 (16-bit)!`,
      status: minStepGap < 18 ? 'err' : minStepGap < 28 ? 'warn' : 'ok',
      cam: 'topcap',
      focusY: rodLen + 45
    }
  ];

  // Outer Shroud radial clearance check for Tall 9-Deck Sealed Float
  const shroudMeta = M2_SHROUDS[st.shroud] || M2_SHROUDS['80'];
  if (shroudMeta.id !== 'none') {
    const collarOd = shroudMeta.id === '65' ? 56.0 : M2.floatCollarOD; // DN40 56 mm collar in 65 mm shroud; DN50 68 mm collar in 80 mm shroud
    const floatRadialClr = (shroudMeta.idMm - collarOd) / 2;
    rules.push({
      id: 'shroud_float_clr',
      title: `${shroudMeta.label} Float Clearance`,
      metric: `+${floatRadialClr.toFixed(1)} mm radial (Ø${collarOd} collar in Ø${shroudMeta.idMm} ID)`,
      detail: `Blocks algae/slosh · Ø6 mm perforations every 50 mm + top headspace vents · 28 mm sediment floor clearance.`,
      status: floatRadialClr >= 5.0 ? 'ok' : 'warn',
      cam: 'bottom',
      focusY: 40
    });
  }

  const errCount = rules.filter((r) => r.status === 'err').length;
  const warnCount = rules.filter((r) => r.status === 'warn').length;
  const passCount = rules.filter((r) => r.status === 'ok').length;

  return {
    layout,
    rules,
    errCount,
    warnCount,
    passCount,
    total: rules.length,
    summary: {
      c2c,
      maxWasherEnv,
      pipeClrDiam,
      gapWasherToRod,
      gapWasherToWasher,
      gapSpacerToSpacer,
      spacerOuterRim,
      thermalDeltaMm,
      minStepGap,
      maxZSrc
    }
  };
}
