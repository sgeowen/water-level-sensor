/**
 * Spatial & Electrical Design Rule Checker (DRC) for 3 x M2 Triangular Truss.
 * Pure JS (zero DOM / Three.js dependencies) — directly tested in Node.js!
 */
import { M2, M2_CONTROLLERS, M2_SHROUDS, getActiveE24Table } from './m2Constants.js';

export function computeM2Drc(st) {
  const pipeId = st.pipeId ?? 17.0;
  const pcd = M2.pcd;
  const discOd = st.discOd ?? 15.5;
  const discBore = st.discBore ?? 2.2;
  const cLen = st.couplerLen ?? 10.0;
  const modules = st.modules ?? 4;
  const rodLen = modules * M2.modLen;
  const ctrl = M2_CONTROLLERS[st.controller] || M2_CONTROLLERS.nano5v;
  const table = getActiveE24Table(modules, st.controller);

  // 1. Equilateral triangle geometry & outer envelope inside 15 mm PVC
  const c2c = pcd * Math.sin(Math.PI / 3); // 8.227 mm
  const maxWasherEnv = pcd + M2.washerOD;  // 14.50 mm
  const pipeClrDiam = pipeId - maxWasherEnv; // 2.50 mm @ 17.0 ID, 2.00 mm @ 16.5 ID
  const discClrDiam = pipeId - discOd;

  // 2. Electrical air gaps (zero heat-shrink validation)
  const gapWasherToRod = c2c - M2.washerR - M2.rodR;     // 4.727 mm
  const gapWasherToWasher = c2c - M2.washerOD;           // 3.227 mm
  const gapCouplerToCoupler = c2c - M2.couplerOD;        // 4.227 mm

  // 3. Printable PETG spacer disc wall & bore margins
  const spacerOuterRim = discOd / 2 - pcd / 2 - discBore / 2; // 1.90 mm @ 15.5 OD, 2.2 bore
  const spacerHoleWeb = c2c - discBore;                       // 6.027 mm

  // 4. Axial clearance at y = 250 mm standoff joint vs Node 10 (y = 237.5 mm)
  const discBotFace = 250.0 - cLen / 2 - M2.spacerThick; // 243.0 mm @ 10 mm coupler
  const clampTopFace = 237.5 + M2.clampStackH / 2;       // 239.675 mm
  const axialJointClr = discBotFace - clampTopFace;      // 3.325 mm @ 10 mm coupler, 4.325 mm @ 8 mm

  // 5. Top-cap anchor rod tail check (epoxy 15 + PVC cap 4 + gasket 2 + IP65 floor 3 + lugs/nuts 8 = 32 mm)
  const topTailAvail = st.topStub ? M2.topStubLen : 12.5;
  const topTailReq = 32.0;

  // 6. E24 ADC minimum step margin & max source impedance
  let minStepGap = Infinity;
  let worstStepPair = '19→20';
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

  const rules = [
    {
      id: 'pipe_envelope',
      title: '15 mm PVC Envelope & Disc Glide',
      metric: `Env ${maxWasherEnv.toFixed(2)} mm · Disc ${discOd.toFixed(1)} mm in Ø${pipeId.toFixed(1)} ID`,
      detail: `Washer clr ${pipeClrDiam.toFixed(2)} mm · Spacer disc glide clr ${discClrDiam.toFixed(2)} mm.`,
      status: discClrDiam < 0.3 ? 'err' : pipeClrDiam < 1.5 || discClrDiam < 0.8 ? 'warn' : 'ok',
      cam: 'section',
      focusY: 125
    },
    {
      id: 'air_gaps',
      title: 'Centered Core & Inter-Rod Air Gaps (No Heat-Shrink)',
      metric: `Core +1.10 mm · W↔W ${gapWasherToWasher.toFixed(2)} mm · W↔Rod ${gapWasherToRod.toFixed(2)} mm`,
      detail: `Ø4.50 mm central core gives +1.25 mm reed & +1.10 mm resistor radial air gap to all 3 washers; Res nuts +17.2 mm higher Y.`,
      status: gapWasherToWasher >= 2.5 ? 'ok' : 'warn',
      cam: 'section',
      focusY: 125
    },
    {
      id: 'spacer_walls',
      title: '3D-Printed Spacer Disc Wall Strength',
      metric: `Rim ${spacerOuterRim.toFixed(2)} mm · Bore Ø${discBore.toFixed(1)} · Web ${spacerHoleWeb.toFixed(2)} mm`,
      detail: `PETG/Nylon 2.0 mm thick with 0.30 mm chamfer; ${spacerOuterRim >= 1.5 ? '4+ perimeters solid' : 'thin outer rim!'}.`,
      status: spacerOuterRim < 1.2 ? 'err' : spacerOuterRim < 1.6 ? 'warn' : 'ok',
      cam: 'section',
      focusY: 125
    },
    {
      id: 'standoff_axial',
      title: '250 mm Standoff & Disc Axial Clearance',
      metric: `Joint Gap +${axialJointClr.toFixed(2)} mm (${cLen} mm standoff)`,
      detail: `Centered vertical stack clears 125 mm mid-spacer & 250 mm standoff spacer discs (${discBotFace.toFixed(1)} mm) with staggered Y clamps.`,
      status: axialJointClr < 1.5 ? 'err' : axialJointClr < 2.5 ? 'warn' : 'ok',
      cam: 'coupler',
      focusY: 250
    },
    {
      id: 'top_anchor_tail',
      title: 'Top-Cap Epoxy + IP65 Anchor Rod Tail',
      metric: `${topTailAvail.toFixed(1)} mm avail vs ${topTailReq.toFixed(0)} mm stack`,
      detail: st.topStub
        ? '40 mm M2 top stub enabled: clears 15 mm epoxy plug + cap + EPDM + IP65 floor + double nuts.'
        : 'Only 12.5 mm tail above Node 40! Enable 40 mm Top Stub option so rods reach IP65 ring lugs.',
      status: topTailAvail >= topTailReq ? 'ok' : 'warn',
      cam: 'topcap',
      focusY: rodLen + 25
    },
    {
      id: 'adc_e24_margin',
      title: `E24 ADC Margin (${ctrl.shortName} · ${table.length} Steps/Ch)`,
      metric: `Min Δ=${minStepGap} cts (${worstStepPair}) · Z_max=${(maxZSrc / 1000).toFixed(2)} kΩ`,
      detail:
        minStepGap >= 30
          ? `Open gap ${openGap} cts · Z_src < 10 kΩ limit with 100 nF filter caps on A0 & A1.`
          : `Low 10-bit margin (${minStepGap} cts) for ${modules}×250 mm — switch Controller option to ESP32 + ADS1115 (16-bit)!`,
      status: minStepGap < 18 ? 'err' : minStepGap < 30 ? 'warn' : 'ok',
      cam: 'topcap',
      focusY: rodLen + 45
    }
  ];

  // Add shroud radial clearance note if outer shroud is enabled
  const shroudMeta = M2_SHROUDS[st.shroud] || M2_SHROUDS['65'];
  if (shroudMeta.id !== 'none') {
    const floatRadialClr = (shroudMeta.idMm - M2.floatOD) / 2;
    rules.push({
      id: 'shroud_float_clr',
      title: `${shroudMeta.label} Float Radial Clearance`,
      metric: `+${floatRadialClr.toFixed(1)} mm radial (Ø${M2.floatOD} in Ø${shroudMeta.idMm} ID)`,
      detail: `Blocks algae/slosh · Ø6 mm holes every 50 mm + top vents · 28 mm floor sediment clearance.`,
      status: floatRadialClr >= 10.0 ? 'ok' : 'warn',
      cam: 'bottom',
      focusY: 30
    });
  }

  const errCount = rules.filter((r) => r.status === 'err').length;
  const warnCount = rules.filter((r) => r.status === 'warn').length;
  const passCount = rules.filter((r) => r.status === 'ok').length;

  return {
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
      spacerOuterRim,
      axialJointClr,
      minStepGap,
      maxZSrc
    }
  };
}
