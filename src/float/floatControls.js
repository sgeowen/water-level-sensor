/**
 * Mobile-First UI Controller, Live Axial-vs-Radial B_y(y) Magnetic Field Plotter,
 * Rising-Float Reed Column Sweep Simulator, Live Critical Audit Panel, STL Exporter & Dynamic BOM
 * for Sealed PVC Float CAD Pro.
 */
import {
  FLOAT_ARCHS,
  FLOAT_MAGNETS,
  FLOAT_MAT,
  evaluateFloatAudit,
  computeEffectiveReedFieldMt,
  findOptimalReedPitch
} from './floatPhysics.js';
import {
  buildFloatCarrierBaseMeshData,
  buildFloatCarrierLidMeshData,
  buildVerticalCoreMeshData,
  buildVerticalSleeveMeshData,
  encodeFloatBinaryStl
} from './floatStl.js';
import { buildFloatBomItems } from './floatBom.js';
import { floatState, floatCtx } from './floatState.js';
import { rebuildFloatScene, applyFloatExplode, updateFloatWaterline, setFloatCameraPreset } from './floatScene.js';

const FLOAT_SHEET_TITLES = {
  reedsim: 'Reed Spacing & Sweep Simulator',
  buoyancy: 'Buoyancy & Magnetic Field Lab',
  options: 'Hardware, Magnet & View Options',
  audit: 'Critical Engineering Audit (7 Rules)',
  stlbom: 'Magnet Carrier STL & AS/NZS 1477 BOM'
};

export const REED_WINNER_PRESETS = {
  dn40_10at_16: {
    archId: 'compact_dn40',
    lengthMm: 125,
    magnetId: 'n35_6x2',
    polarity: 'axial',
    ringCount: 2,
    magsPerRing: 3,
    magOrient: 'horiz',
    horizRingSepMm: 12.0,
    reedPitchMm: 16.0,
    reedPullInMt: 1.5,
    shroud: '65'
  },
  dn40_15at_16_n52: {
    archId: 'compact_dn40',
    lengthMm: 125,
    magnetId: 'n52_6x2',
    polarity: 'axial',
    ringCount: 2,
    magsPerRing: 3,
    magOrient: 'horiz',
    horizRingSepMm: 10.0,
    reedPitchMm: 16.0,
    reedPullInMt: 2.2,
    shroud: '65'
  },
  dn50_15at_20: {
    archId: 'pontoon_dn50',
    lengthMm: 115,
    magnetId: 'n35_6x2',
    polarity: 'axial',
    ringCount: 2,
    magsPerRing: 6,
    magOrient: 'horiz',
    horizRingSepMm: 11.0,
    reedPitchMm: 20.0,
    reedPullInMt: 2.2,
    shroud: '80'
  },
  dn50_10at_25: {
    archId: 'pontoon_dn50',
    lengthMm: 115,
    magnetId: 'n35_6x2',
    polarity: 'axial',
    ringCount: 2,
    magsPerRing: 6,
    magOrient: 'horiz',
    horizRingSepMm: 14.0,
    reedPitchMm: 25.0,
    reedPullInMt: 1.5,
    shroud: '80'
  },
  dn50_50mm_tall: {
    archId: 'pontoon_dn50',
    lengthMm: 180,
    magnetId: 'n35_6x2',
    polarity: 'axial',
    ringCount: 2,
    magsPerRing: 3,
    magOrient: 'tapered',
    horizRingSepMm: 12.0,
    reedPitchMm: 50.0,
    reedPullInMt: 2.2,
    shroud: '80'
  },
  dn40_50mm_tall: {
    archId: 'compact_dn40',
    lengthMm: 175,
    magnetId: 'n35_6x2',
    polarity: 'axial',
    ringCount: 2,
    magsPerRing: 3,
    magOrient: 'tapered',
    horizRingSepMm: 12.0,
    reedPitchMm: 50.0,
    reedPullInMt: 2.2,
    shroud: '65'
  }
};

function floatDownloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function openFloatTab(tabName) {
  const sheet = document.getElementById('m-sheet');
  const titleEl = document.getElementById('sheet-title');
  if (!sheet) return;

  if (tabName === null || floatState.activeTab === tabName) {
    floatState.activeTab = null;
    sheet.classList.add('is-closed');
    document.body.classList.remove('sheet-open');
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('is-active'));
    floatCtx.needsRender = true;
    return;
  }

  floatState.activeTab = tabName;
  sheet.classList.remove('is-closed');
  document.body.classList.add('sheet-open');
  if (titleEl) titleEl.textContent = FLOAT_SHEET_TITLES[tabName] || 'Inspector';

  document.querySelectorAll('.tab-pane').forEach((p) => {
    p.classList.toggle('hidden', p.id !== `tab-${tabName}`);
  });
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tab === tabName);
  });

  if (tabName === 'buoyancy') drawFloatMagneticPlot();
  if (tabName === 'reedsim') drawReedSweepPlot();
  floatCtx.needsRender = true;
}

export function drawFloatMagneticPlot() {
  const canvas = document.getElementById('mag-canvas');
  if (!canvas || !floatCtx.latestAudit) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(240, Math.round(rect.width || 300));
  const h = Math.max(92, Math.round(rect.height || 104));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const { magProf } = floatCtx.latestAudit;
  const span = magProf.plotSpan || 32;
  const pullInMt = Number(floatState.reedPullInMt) || FLOAT_MAT.reedPullInMt;
  const dropOutMt = pullInMt * 0.75;
  const maxY = Math.max(6, magProf.maxAbs * 1.18, pullInMt * 1.6);

  // Center vertical datum line y = 0 mm
  ctx.strokeStyle = 'rgba(148,163,184,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();

  // Drop-out threshold (faint dotted amber) & Pull-in threshold (dashed yellow)
  const dropY = h - 10 - (dropOutMt / maxY) * (h - 22);
  ctx.save();
  ctx.setLineDash([2, 3]);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.36)';
  ctx.beginPath();
  ctx.moveTo(0, dropY);
  ctx.lineTo(w, dropY);
  ctx.stroke();

  const thY = h - 10 - (pullInMt / maxY) * (h - 22);
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(0, thY);
  ctx.lineTo(w, thY);
  ctx.stroke();
  ctx.restore();

  // Raw centerline |B_y(y)| faint reference trace
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  magProf.samples.forEach((pt, idx) => {
    const x = ((pt.y + span) / (2 * span)) * w;
    const py = h - 10 - (pt.absBy / maxY) * (h - 22);
    if (idx === 0) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  });
  ctx.stroke();

  // 10 mm finite-blade effective |B_eff(y)| primary trace
  const col = magProf.hasCenterNull ? '#fb7185' : magProf.hasSideLobeCollision ? '#f59e0b' : '#38bdf8';
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  magProf.samples.forEach((pt, idx) => {
    const eff = Math.abs(computeEffectiveReedFieldMt(pt.y, floatState, 10.0));
    const x = ((pt.y + span) / (2 * span)) * w;
    const py = h - 10 - (eff / maxY) * (h - 22);
    if (idx === 0) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  });
  ctx.stroke();

  // Highlight center (y = 0) dot
  const cEff = Math.abs(computeEffectiveReedFieldMt(0, floatState, 10.0));
  const cPy = h - 10 - (cEff / maxY) * (h - 22);
  ctx.fillStyle = magProf.hasCenterNull ? '#fb7185' : '#34d399';
  ctx.beginPath();
  ctx.arc(w / 2, cPy, 4.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = col;
  ctx.fillText(`B_eff(0) = ${cEff.toFixed(1)} mT`, 8, 13);
  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'right';
  ctx.fillText(`${pullInMt.toFixed(1)} mT Pull-In`, w - 8, 13);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`+${span}mm`, w - 6, h - 3);
  ctx.textAlign = 'left';
  ctx.fillText(`-${span}mm`, 6, h - 3);
}

/** Draws the live color-coded Rising-Float Reed Sweep Diagram across 3 full reed pitches! */
export function drawReedSweepPlot() {
  const canvas = document.getElementById('reed-sweep-canvas');
  if (!canvas || !floatCtx.latestAudit || !floatCtx.latestAudit.reedSweep) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(250, Math.round(rect.width || 310));
  const h = Math.max(106, Math.round(rect.height || 114));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const sw = floatCtx.latestAudit.reedSweep;
  const timeline = sw.timeline || [];
  const totalSpan = sw.reedPitchMm * 3;
  const padL = 22;
  const padR = 8;
  const plotW = w - padL - padR;
  const topY = 20;
  const botY = h - 28;
  const plotH = botY - topY;

  const colorForCount = (c) => {
    if (c === 0) return { fill: 'rgba(251, 113, 133, 0.36)', stroke: '#fb7185' }; // Dead-zone RED
    if (c === 1) return { fill: 'rgba(56, 189, 248, 0.32)', stroke: '#38bdf8' };  // 1-switch CYAN
    if (c === 2) return { fill: 'rgba(52, 211, 153, 0.36)', stroke: '#34d399' };  // 2-switch EMERALD
    return { fill: 'rgba(245, 158, 11, 0.42)', stroke: '#f59e0b' };               // 3+ collision AMBER
  };

  // Horizontal grid lines for active switch count 0, 1, 2, 3
  ctx.font = '9px monospace';
  ctx.textAlign = 'right';
  for (let lv = 0; lv <= 3; lv++) {
    const gy = botY - (lv / 3) * plotH;
    ctx.strokeStyle = lv === 0 ? 'rgba(148,163,184,0.32)' : 'rgba(148,163,184,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(w - padR, gy);
    ctx.stroke();
    ctx.fillStyle = lv === 0 ? '#fb7185' : lv === 1 ? '#38bdf8' : lv === 2 ? '#34d399' : '#f59e0b';
    ctx.fillText(lv === 3 ? '3+' : `${lv}`, padL - 4, gy + 3);
  }

  // Color-coded state ribbons + stepped count trace
  if (timeline.length > 1) {
    const segW = plotW / (timeline.length - 1);
    for (let i = 0; i < timeline.length - 1; i++) {
      const c = timeline[i].count;
      const clamped = Math.min(3, c);
      const x0 = padL + i * segW;
      const col = colorForCount(c);
      // Full-height subtle state band so dead zones (0) pop out unmistakably in crimson!
      ctx.fillStyle = col.fill;
      const barH = c === 0 ? plotH : (clamped / 3) * plotH;
      ctx.fillRect(x0, c === 0 ? topY : botY - barH, segW + 0.6, barH);
    }

    // Crisp stepped top edge line
    ctx.lineWidth = 2.0;
    for (let i = 0; i < timeline.length - 1; i++) {
      const c = timeline[i].count;
      const cNext = timeline[i + 1].count;
      const x0 = padL + i * segW;
      const x1 = padL + (i + 1) * segW;
      const y0 = botY - (Math.min(3, c) / 3) * plotH;
      const y1 = botY - (Math.min(3, cNext) / 3) * plotH;
      ctx.strokeStyle = colorForCount(c).stroke;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y0);
      if (y1 !== y0) ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  // Vertical dashed reed switch station markers at 0, P, 2P, 3P
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
  ctx.lineWidth = 1;
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  for (let k = 0; k <= 3; k++) {
    const rx = padL + (k / 3) * plotW;
    ctx.beginPath();
    ctx.moveTo(rx, topY);
    ctx.lineTo(rx, botY);
    ctx.stroke();
    ctx.fillStyle = k % 2 === 0 ? '#38bdf8' : '#34d399';
    const lbl = k % 2 === 0 ? `R${k} ODD` : `R${k} EVN`;
    const clampedX = Math.max(padL + 18, Math.min(w - padR - 18, rx));
    ctx.fillText(lbl, clampedX, botY + 10);
  }
  ctx.restore();

  // Live 3D float magnet position playhead synced with Water Level slider
  if (typeof floatCtx.magWorldY === 'number' && totalSpan > 0) {
    const phase = ((floatCtx.magWorldY % totalSpan) + totalSpan) % totalSpan;
    const px = padL + (phase / totalSpan) * plotW;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px, topY - 2);
    ctx.lineTo(px, botY);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(px, topY + 2);
    ctx.lineTo(px - 4, topY - 4);
    ctx.lineTo(px + 4, topY - 4);
    ctx.closePath();
    ctx.fill();
  }

  // Bottom proportional stacked coverage bar (%0 / %1 / %2 / %3+)
  const barY = h - 10;
  const barH = 7;
  const segs = [
    { pct: sw.pct0, color: '#fb7185' },
    { pct: sw.pct1, color: '#38bdf8' },
    { pct: sw.pct2, color: '#34d399' },
    { pct: sw.pct3, color: '#f59e0b' }
  ];
  let curX = padL;
  for (const s of segs) {
    if (s.pct <= 0) continue;
    const swPx = (s.pct / 100) * plotW;
    ctx.fillStyle = s.color;
    ctx.fillRect(curX, barY, swPx, barH);
    curX += swPx;
  }

  // Header metadata line
  ctx.font = 'bold 9.5px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`0→${totalSpan.toFixed(0)}mm (3P)`, padL, 11);
  ctx.textAlign = 'right';
  ctx.fillStyle = sw.verdict === 'PASS_ROBUST' ? '#34d399' : sw.verdict === 'PASS_TIGHT' ? '#facc15' : '#fb7185';
  const gTxt = sw.goldenPitchMm ? `Best P=${sw.goldenPitchMm}mm` : 'Fix 1× Trip!';
  ctx.fillText(`Win ${sw.activeWindowMm.toFixed(1)}mm · ${gTxt}`, w - padR, 11);
}

export function applyWinnerPreset(presetId) {
  const p = REED_WINNER_PRESETS[presetId];
  if (!p) return;
  Object.assign(floatState, p);

  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
  setVal('inp-len-mm', floatState.lengthMm);
  setVal('inp-reed-pitch', floatState.reedPitchMm);
  setVal('inp-horiz-sep', floatState.horizRingSepMm);
  setVal('sel-magnet', floatState.magnetId);
  setVal('sel-magnet-sim', floatState.magnetId);
  setVal('sel-shroud', floatState.shroud);

  rebuildFloatScene();
  syncFloatUi();
}

export function syncFloatUi() {
  const audit = evaluateFloatAudit(floatState);
  floatCtx.latestAudit = audit;
  const { hydro, magProf, reedSweep: sw, rules, errCount, warnCount, passCount, total } = audit;

  // Top-bar Audit Pill
  const pill = document.getElementById('btn-audit-pill');
  const pillTxt = document.getElementById('audit-pill-txt');
  if (pill && pillTxt) {
    pill.classList.remove('is-ok', 'is-warn', 'is-err');
    if (errCount > 0) {
      pill.classList.add('is-err');
      pillTxt.textContent = `${errCount} FAIL`;
    } else if (warnCount > 0) {
      pill.classList.add('is-warn');
      pillTxt.textContent = `${warnCount} WARN`;
    } else {
      pill.classList.add('is-ok');
      pillTxt.textContent = `${passCount}/${total} PASS`;
    }
  }

  // Always-Visible 3-Chip Telemetry Strip
  const tBuoy = document.getElementById('tele-buoy');
  const tDraft = document.getElementById('tele-draft');
  if (tBuoy && tDraft) {
    tBuoy.textContent = hydro.floats
      ? `+${hydro.netBuoyancyG.toFixed(1)} g · FLOATS`
      : `${hydro.netBuoyancyG.toFixed(1)} g · SINKS!`;
    tBuoy.className = `tele-val ${!hydro.floats ? 'err' : hydro.netBuoyancyG < 30 ? 'warn' : 'even'}`;
    tDraft.textContent = hydro.floats
      ? `${hydro.submergedPct.toFixed(0)}% draft · Mass ${hydro.totalMassG.toFixed(0)} g`
      : `Sinks to stop · Mass ${hydro.totalMassG.toFixed(0)} g`;
  }

  const tMag = document.getElementById('tele-mag');
  const tMagSub = document.getElementById('tele-mag-sub');
  if (tMag && tMagSub) {
    if (sw.triggersPerReed !== 1) {
      tMag.textContent = `${sw.triggersPerReed}× TRIP · FAIL`;
      tMag.className = 'tele-val err';
      tMagSub.textContent = sw.triggersPerReed === 0 ? 'Too weak / Null!' : `Side-lobe ${sw.sideLobeEffMt} mT!`;
    } else if (sw.pct0 > 0) {
      tMag.textContent = `${sw.reedPitchMm}mm · ${sw.pct0.toFixed(0)}% DEAD`;
      tMag.className = 'tele-val err';
      tMagSub.textContent = `Win ${sw.activeWindowMm.toFixed(1)} < P ${sw.reedPitchMm}`;
    } else if (sw.pct3 > 0) {
      tMag.textContent = `${sw.reedPitchMm}mm · 3+ COLLIDE`;
      tMag.className = 'tele-val err';
      tMagSub.textContent = `Win ${sw.activeWindowMm.toFixed(1)}mm too wide`;
    } else {
      tMag.textContent = `${sw.reedPitchMm}mm · 1× TRIP`;
      tMag.className = `tele-val ${sw.verdict === 'PASS_ROBUST' ? 'even' : 'warn'}`;
      tMagSub.textContent = `0% dead · ${sw.pct1.toFixed(0)}/${sw.pct2.toFixed(0)}% 1↔2`;
    }
  }

  const tSeal = document.getElementById('tele-seal');
  const tSealSub = document.getElementById('tele-seal-sub');
  if (tSeal && tSealSub) {
    tSeal.textContent = hydro.arch.sealedMagnets ? 'DRY SEALED' : 'FLOODS!';
    tSeal.className = `tele-val ${hydro.arch.sealedMagnets ? 'even' : 'err'}`;
    tSealSub.textContent = `Ø${hydro.arch.collarOd} · ${hydro.arch.shroudFit}`;
  }

  // Quick Dock status line & pill states
  const orientLabels = { horiz: 'Horiz 0°', vert: 'Vert 90°', angle45: '45° Tilt', halbach: 'Halbach', tapered: 'Tall 9-Deck' };
  const qTxt = document.getElementById('quick-status-txt');
  if (qTxt) {
    const swShort = sw.verdict === 'PASS_ROBUST' ? `P=${sw.reedPitchMm}mm PASS` : sw.verdictLabel;
    const prefix = floatState.magOrient === 'tapered' ? '9D×3 Tapered' : `${floatState.ringCount}R×${floatState.magsPerRing} ${orientLabels[floatState.magOrient] || 'Horiz'}`;
    qTxt.textContent = `${prefix} · ${swShort}`;
  }
  document.querySelectorAll('[data-qarch]').forEach((b) => {
    b.classList.toggle('is-on', b.dataset.qarch === floatState.archId);
  });
  document.querySelectorAll('#grp-arch button').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.arch === floatState.archId);
  });
  const btnQRings = document.getElementById('btn-q-rings');
  if (btnQRings) {
    btnQRings.textContent = floatState.ringCount === 1 ? '1R' : '2R';
    btnQRings.classList.toggle('is-on', floatState.ringCount === 2);
  }
  const btnQMpr = document.getElementById('btn-q-mpr');
  if (btnQMpr) {
    btnQMpr.textContent = `${floatState.magsPerRing}/R`;
    btnQMpr.classList.toggle('is-on', floatState.magsPerRing === 6);
  }
  document.querySelectorAll('[data-qorient]').forEach((b) => {
    b.classList.toggle('is-on', b.dataset.qorient === floatState.magOrient);
  });
  document.querySelectorAll('#grp-rings button').forEach((b) => {
    b.classList.toggle('is-active', parseInt(b.dataset.rings, 10) === floatState.ringCount);
  });
  document.querySelectorAll('#grp-mpr button').forEach((b) => {
    b.classList.toggle('is-active', parseInt(b.dataset.mpr, 10) === floatState.magsPerRing);
  });
  document.querySelectorAll('#grp-orient button').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.orient === floatState.magOrient);
  });
  const btnQXray = document.getElementById('btn-q-xray');
  if (btnQXray) btnQXray.classList.toggle('is-on', Boolean(floatState.xrayLid));
  const chkXray = document.getElementById('chk-xray-lid');
  if (chkXray) chkXray.checked = Boolean(floatState.xrayLid);

  // Sync select dropdowns across Options & Reed Sim tabs
  const selMag1 = document.getElementById('sel-magnet');
  const selMag2 = document.getElementById('sel-magnet-sim');
  if (selMag1) selMag1.value = floatState.magnetId;
  if (selMag2) selMag2.value = floatState.magnetId;
  const selShr = document.getElementById('sel-shroud');
  if (selShr) selShr.value = floatState.shroud;

  // Helper
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

  // Buoyancy Tab Readouts
  const archTag = document.getElementById('arch-badge-tag');
  if (archTag) {
    archTag.textContent = hydro.floats ? 'FLOATS' : 'SINKS!';
    archTag.className = `tag ${hydro.floats ? 'ok' : 'err'}`;
  }
  const archSum = document.getElementById('arch-summary');
  if (archSum) archSum.textContent = hydro.arch.summary;
  setTxt('val-water-y', `${floatState.waterY >= 0 ? '+' : ''}${floatState.waterY} mm`);
  setTxt('val-len-mm', `${floatState.lengthMm} mm`);
  setTxt('val-mass-g', `${hydro.totalMassG.toFixed(1)} g`);
  setTxt('val-disp-g', `${hydro.displacedWaterG.toFixed(1)} g`);
  setTxt('val-vol-cm3', `${(hydro.vSealedAirCm3 + hydro.vFoamCm3).toFixed(1)} cm³`);
  setTxt('val-mt-per-mag', `${magProf.mtPerMagnet.toFixed(2)} mT`);
  setTxt('val-mag-total', `${magProf.totalMagnets} pcs`);
  setTxt('val-sidelobe', `${magProf.sideLobeMax.toFixed(2)} mT`);
  setTxt('val-snr', `${magProf.snr.toFixed(1)}×`);
  setTxt('mag-diag-note', magProf.arraySummary);
  const netEl = document.getElementById('val-net-g');
  if (netEl) {
    netEl.textContent = `${hydro.netBuoyancyG >= 0 ? '+' : ''}${hydro.netBuoyancyG.toFixed(1)} g`;
    netEl.style.color = hydro.floats ? 'var(--emerald)' : 'var(--rose)';
  }

  const mTag = document.getElementById('mag-plot-tag');
  if (mTag) {
    mTag.textContent = magProf.hasCenterNull
      ? '0 mT NULL'
      : magProf.isAsymmetric
        ? `SKEWED @${magProf.peakY}mm`
        : magProf.hasSideLobeCollision
          ? 'SIDE-LOBE WARN'
          : 'SINGLE PEAK';
    mTag.className = `tag ${magProf.hasCenterNull ? 'err' : magProf.hasSideLobeCollision || magProf.isAsymmetric ? 'warn' : 'ok'}`;
  }

  // Reed Sim Tab Readouts
  const swTag = document.getElementById('sweep-verdict-tag');
  if (swTag) {
    swTag.textContent = sw.verdictLabel;
    swTag.className = `tag ${sw.verdict === 'PASS_ROBUST' ? 'ok' : sw.verdict === 'PASS_TIGHT' ? 'warn' : 'err'}`;
  }
  const trigEl = document.getElementById('val-sw-trig');
  if (trigEl) {
    trigEl.textContent = sw.triggersPerReed === 1 ? '1× CLEAN' : `${sw.triggersPerReed}× FAIL!`;
    trigEl.style.color = sw.triggersPerReed === 1 ? 'var(--emerald)' : 'var(--rose)';
  }
  const resEl = document.getElementById('val-sw-res');
  if (resEl) {
    resEl.textContent = sw.effectiveResMm
      ? `${sw.effectiveResMm} mm${sw.pct2 > 0 ? ' (P/2)' : ''}`
      : 'INVALID';
    resEl.style.color = sw.effectiveResMm ? 'var(--cyan)' : 'var(--rose)';
  }
  setTxt('val-sw-win', `${sw.activeWindowMm.toFixed(1)} mm (${sw.sideLobeMargin.toFixed(2)}×)`);
  const tolEl = document.getElementById('val-sw-tol');
  if (tolEl) {
    const tc = sw.toleranceCheck;
    const cPass = (tc.loPass ? 1 : 0) + (tc.nomPass ? 1 : 0) + (tc.hiPass ? 1 : 0);
    tolEl.textContent = tc.robustPass ? '3/3 PASS' : `${cPass}/3 CORNERS`;
    tolEl.style.color = tc.robustPass ? 'var(--emerald)' : cPass >= 1 ? 'var(--amber)' : 'var(--rose)';
  }
  setTxt('val-pct0', `${sw.pct0.toFixed(0)}%`);
  setTxt('val-pct1', `${sw.pct1.toFixed(0)}%`);
  setTxt('val-pct2', `${sw.pct2.toFixed(0)}%`);
  setTxt('val-pct3', `${sw.pct3.toFixed(0)}%`);
  setTxt('val-reed-pitch', `${sw.reedPitchMm.toFixed(1)} mm`);
  setTxt('val-reed-at', `${sw.reedPullInMt.toFixed(1)} mT`);
  setTxt(
    'val-horiz-sep',
    `${floatState.horizRingSepMm.toFixed(1)} mm${floatState.horizRingSepMm >= 9 ? ' (Helmholtz)' : ' (Tight)'}`
  );

  const inpPitch = document.getElementById('inp-reed-pitch');
  if (inpPitch) inpPitch.value = String(floatState.reedPitchMm);
  document.querySelectorAll('#grp-pitch-presets button').forEach((b) => {
    b.classList.toggle('is-active', Math.abs(parseFloat(b.dataset.pitch) - floatState.reedPitchMm) < 0.15);
  });
  document.querySelectorAll('#grp-reed-at button').forEach((b) => {
    b.classList.toggle('is-active', Math.abs(parseFloat(b.dataset.at) - floatState.reedPullInMt) < 0.15);
  });

  const wrapSep = document.getElementById('wrap-horiz-sep');
  if (wrapSep) {
    const showSep = floatState.magOrient === 'horiz' && floatState.ringCount === 2 &&
      (floatState.archId === 'compact_dn40' || floatState.archId === 'pontoon_dn50');
    wrapSep.style.display = showSep ? '' : 'none';
  }
  const inpSep = document.getElementById('inp-horiz-sep');
  if (inpSep) inpSep.value = String(floatState.horizRingSepMm);

  const reedsPerM = Math.round(1000 / sw.reedPitchMm);
  setTxt(
    'sw-fit-note',
    sw.fitsCoaxial14mm
      ? `${sw.reedPitchMm.toFixed(1)} mm fits 14 mm MKA-14103 coaxially (+${(sw.reedPitchMm - 14).toFixed(1)} mm) · ~${reedsPerM} reeds/m.`
      : `${sw.reedPitchMm.toFixed(1)} mm < 15.5 mm: use 10 mm MKA-10110 reeds or ±1 mm ODD/EVEN stagger (~${reedsPerM}/m).`
  );
  setTxt('sw-verdict-detail', sw.verdictDetail);

  const liveCnt = typeof floatCtx.activeReedCount === 'number' ? floatCtx.activeReedCount : 0;
  const liveEl = document.getElementById('val-live-reeds');
  if (liveEl) {
    const stateLbl = liveCnt === 0 ? '0 ON (DEAD!)' : liveCnt === 1 ? '1 Reed ON' : liveCnt === 2 ? '2 Reeds ON (P/2)' : `${liveCnt} ON (3+!)`;
    liveEl.textContent = `${floatState.waterY >= 0 ? '+' : ''}${floatState.waterY} mm · ${stateLbl}`;
    liveEl.style.color = liveCnt === 0 ? 'var(--rose)' : liveCnt === 2 ? 'var(--emerald)' : liveCnt === 1 ? 'var(--cyan)' : 'var(--amber)';
  }
  const inpW1 = document.getElementById('inp-water-y');
  const inpW2 = document.getElementById('inp-water-y-sim');
  if (inpW1) inpW1.value = String(floatState.waterY);
  if (inpW2) inpW2.value = String(floatState.waterY);

  // Audit Tab Rows
  setTxt('audit-count-lbl', `${passCount}/${total} PASS`);
  const auditHost = document.getElementById('audit-rows');
  if (auditHost) {
    auditHost.innerHTML = rules
      .map(
        (r) => `
      <div class="drc-row">
        <span class="tag ${r.status}">${r.status === 'ok' ? 'PASS' : r.status === 'warn' ? 'WARN' : 'FAIL'}</span>
        <div style="min-width:0;flex:1;">
          <div style="font-size:12px;font-weight:600;color:var(--text);">${r.title}</div>
          <div class="mono" style="font-size:11px;color:var(--cyan);margin-top:2px;">${r.metric}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${r.detail}</div>
        </div>
      </div>`
      )
      .join('');
  }

  // BOM Tab Rows
  setTxt('bom-arch-lbl', hydro.arch.shortName);
  const bomHost = document.getElementById('float-bom-list');
  if (bomHost) {
    const items = buildFloatBomItems(floatState);
    bomHost.innerHTML = items
      .map(
        (it) => `
      <div class="bom-item" style="cursor:default;">
        <div style="min-width:0;flex:1;">
          <div class="bom-name">${it.name}</div>
          <div class="bom-spec">${it.spec}</div>
        </div>
        <span class="bom-qty">${it.qty}</span>
      </div>`
      )
      .join('');
  }

  if (floatState.activeTab === 'buoyancy') drawFloatMagneticPlot();
  if (floatState.activeTab === 'reedsim') drawReedSweepPlot();
}

function selectArchitecture(archId) {
  const arch = FLOAT_ARCHS[archId];
  if (!arch) return;
  floatState.archId = archId;
  floatState.lengthMm = arch.defaultLen;
  if (archId === 'pdf_as_drawn') {
    floatState.polarity = 'radial';
    floatState.magnetId = 'n52_10x3';
  } else if (floatState.polarity === 'radial') {
    floatState.polarity = 'axial';
    floatState.magnetId = 'n35_6x2';
  }
  const inpLen = document.getElementById('inp-len-mm');
  if (inpLen) inpLen.value = String(floatState.lengthMm);

  rebuildFloatScene();
  syncFloatUi();
}

export function bindFloatControls() {
  document.querySelectorAll('.nav-tab').forEach((b) => b.addEventListener('click', () => openFloatTab(b.dataset.tab)));
  document.querySelectorAll('[data-open-tab]').forEach((el) => el.addEventListener('click', () => openFloatTab(el.dataset.openTab)));
  document.getElementById('btn-audit-pill')?.addEventListener('click', () => openFloatTab('audit'));
  document.getElementById('btn-close-sheet')?.addEventListener('click', () => openFloatTab(null));

  document.getElementById('btn-hide-chrome')?.addEventListener('click', (e) => {
    floatState.chromeHidden = !floatState.chromeHidden;
    e.currentTarget.classList.toggle('is-active', !floatState.chromeHidden);
    document.getElementById('m-telemetry')?.classList.toggle('hidden', floatState.chromeHidden);
    document.getElementById('m-bottom-chrome')?.classList.toggle('hidden', floatState.chromeHidden);
    document.getElementById('hero-dock')?.classList.toggle('hidden', floatState.chromeHidden);
    if (floatState.chromeHidden) openFloatTab(null);
  });

  document.querySelectorAll('.cam-chip').forEach((b) => {
    b.addEventListener('click', () => {
      setFloatCameraPreset(b.dataset.cam, false);
      if (window.innerWidth < 960 && floatState.activeTab !== null) openFloatTab(null);
    });
  });

  // Architecture quick pills + tab buttons
  document.querySelectorAll('[data-qarch]').forEach((b) => b.addEventListener('click', () => selectArchitecture(b.dataset.qarch)));
  document.querySelectorAll('#grp-arch button').forEach((b) => b.addEventListener('click', () => selectArchitecture(b.dataset.arch)));

  // Explode slider + Auto breathe
  document.getElementById('inp-explode')?.addEventListener('input', (e) => {
    floatState.autoExplode = false;
    const btnA = document.getElementById('btn-auto-exp');
    if (btnA) { btnA.classList.remove('is-auto'); btnA.textContent = 'Auto'; }
    const v = parseInt(e.target.value, 10);
    floatState.explode = v / 100;
    const lb = document.getElementById('val-explode');
    if (lb) lb.textContent = `${v}%`;
    applyFloatExplode(floatState.explode);
  });
  document.getElementById('btn-auto-exp')?.addEventListener('click', (e) => {
    floatState.autoExplode = !floatState.autoExplode;
    e.currentTarget.classList.toggle('is-auto', floatState.autoExplode);
    e.currentTarget.textContent = floatState.autoExplode ? 'Pause' : 'Auto';
    floatCtx.needsRender = true;
  });

  // Magnet Ring Configurator Toggles (# of Rings, # of Magnets/Ring, Orientation!)
  const updateCarrierOption = ({ ringCount, magsPerRing, magOrient } = {}) => {
    if (ringCount === 1 || ringCount === 2) floatState.ringCount = ringCount;
    if (magsPerRing === 3 || magsPerRing === 6) floatState.magsPerRing = magsPerRing;
    if (magOrient) {
      floatState.magOrient = magOrient;
      if (magOrient === 'tapered') {
        if (floatState.lengthMm < 175) {
          floatState.lengthMm = floatState.archId === 'pontoon_dn50' ? 180 : 175;
          const inpLen = document.getElementById('inp-len-mm');
          if (inpLen) inpLen.value = String(floatState.lengthMm);
        }
        floatState.reedPitchMm = 50.0;
        floatState.reedPullInMt = 2.2;
      }
    }
    if (floatState.archId !== 'compact_dn40' && floatState.archId !== 'pontoon_dn50') {
      floatState.archId = 'compact_dn40';
    }
    floatState.polarity = 'axial';
    rebuildFloatScene();
    if (floatState.carrierSolo) setFloatCameraPreset('carrier', false);
    syncFloatUi();
  };

  document.getElementById('btn-q-rings')?.addEventListener('click', () => {
    updateCarrierOption({ ringCount: floatState.ringCount === 1 ? 2 : 1 });
  });
  document.getElementById('btn-q-mpr')?.addEventListener('click', () => {
    updateCarrierOption({ magsPerRing: floatState.magsPerRing === 3 ? 6 : 3 });
  });
  document.querySelectorAll('[data-qorient]').forEach((b) => {
    b.addEventListener('click', () => updateCarrierOption({ magOrient: b.dataset.qorient }));
  });
  document.querySelectorAll('#grp-rings button').forEach((b) => {
    b.addEventListener('click', () => updateCarrierOption({ ringCount: parseInt(b.dataset.rings, 10) }));
  });
  document.querySelectorAll('#grp-mpr button').forEach((b) => {
    b.addEventListener('click', () => updateCarrierOption({ magsPerRing: parseInt(b.dataset.mpr, 10) }));
  });
  document.querySelectorAll('#grp-orient button').forEach((b) => {
    b.addEventListener('click', () => updateCarrierOption({ magOrient: b.dataset.orient }));
  });

  // Reed Spacing Simulator Controls (Pitch Slider, Pitch Presets, Best Pitch, AT Selector, Helmholtz Δy, Winner Presets!)
  const setPitch = (mm) => {
    floatState.reedPitchMm = Math.max(10.0, Math.min(60.0, parseFloat(mm) || 16.0));
    rebuildFloatScene();
    syncFloatUi();
  };
  document.getElementById('inp-reed-pitch')?.addEventListener('input', (e) => setPitch(e.target.value));
  document.querySelectorAll('#grp-pitch-presets button').forEach((b) => {
    b.addEventListener('click', () => setPitch(b.dataset.pitch));
  });
  document.getElementById('btn-find-best-pitch')?.addEventListener('click', () => {
    const res = findOptimalReedPitch(floatState);
    setPitch(res.optimalPitchMm);
  });
  document.querySelectorAll('#grp-reed-at button').forEach((b) => {
    b.addEventListener('click', () => {
      floatState.reedPullInMt = parseFloat(b.dataset.at) || 1.5;
      updateFloatWaterline();
      syncFloatUi();
    });
  });
  document.getElementById('inp-horiz-sep')?.addEventListener('input', (e) => {
    floatState.horizRingSepMm = Math.max(3.0, Math.min(14.0, parseFloat(e.target.value) || 12.0));
    rebuildFloatScene();
    syncFloatUi();
  });
  document.querySelectorAll('[data-winner]').forEach((b) => {
    b.addEventListener('click', () => applyWinnerPreset(b.dataset.winner));
  });

  // Synced Waterline sliders (Buoyancy tab & Reed Sim tab) + Length slider
  const setWaterY = (val) => {
    floatState.waterY = parseFloat(val);
    updateFloatWaterline();
    syncFloatUi();
  };
  document.getElementById('inp-water-y')?.addEventListener('input', (e) => setWaterY(e.target.value));
  document.getElementById('inp-water-y-sim')?.addEventListener('input', (e) => setWaterY(e.target.value));
  document.getElementById('inp-len-mm')?.addEventListener('input', (e) => {
    floatState.lengthMm = parseInt(e.target.value, 10);
    rebuildFloatScene();
    syncFloatUi();
  });

  // Options Tab & Quick Magnet Select controls
  const setMagnetPack = (val) => {
    floatState.magnetId = val;
    rebuildFloatScene();
    syncFloatUi();
  };
  document.getElementById('sel-magnet')?.addEventListener('change', (e) => setMagnetPack(e.target.value));
  document.getElementById('sel-magnet-sim')?.addEventListener('change', (e) => setMagnetPack(e.target.value));
  document.getElementById('sel-shroud')?.addEventListener('change', (e) => {
    floatState.shroud = e.target.value;
    rebuildFloatScene();
    syncFloatUi();
  });
  document.getElementById('inp-cutaway')?.addEventListener('input', (e) => {
    floatState.cutawayDeg = parseInt(e.target.value, 10);
    const lb = document.getElementById('val-cutaway');
    if (lb) lb.textContent = `${floatState.cutawayDeg}°`;
    rebuildFloatScene();
  });
  document.getElementById('chk-core')?.addEventListener('change', (e) => { floatState.showCore = e.target.checked; rebuildFloatScene(); });
  document.getElementById('chk-water')?.addEventListener('change', (e) => { floatState.showWater = e.target.checked; updateFloatWaterline(); });
  document.getElementById('chk-flux')?.addEventListener('change', (e) => { floatState.showFlux = e.target.checked; rebuildFloatScene(); });
  document.getElementById('chk-shroud')?.addEventListener('change', (e) => { floatState.showShroud = e.target.checked; rebuildFloatScene(); });

  const toggleXray = (next) => {
    floatState.xrayLid = next;
    rebuildFloatScene();
    syncFloatUi();
  };
  document.getElementById('chk-xray-lid')?.addEventListener('change', (e) => toggleXray(e.target.checked));
  document.getElementById('btn-q-xray')?.addEventListener('click', () => toggleXray(!floatState.xrayLid));

  document.getElementById('btn-open-carrier-studio')?.addEventListener('click', () => {
    floatState.explode = 0.65;
    const sl = document.getElementById('inp-explode');
    const lb = document.getElementById('val-explode');
    if (sl) sl.value = '65';
    if (lb) lb.textContent = '65%';
    setFloatCameraPreset('carrier', false);
    if (window.innerWidth < 960 && floatState.activeTab !== null) openFloatTab(null);
    syncFloatUi();
  });

  // Download Watertight STLs for BOTH Print Design 1 (Horizontal, synced to horizRingSepMm!) & Print Design 2 (Vertical)
  const getCarrierOpts = () => {
    const isDn50 = floatState.archId === 'pontoon_dn50';
    const mag = FLOAT_MAGNETS[floatState.magnetId] || FLOAT_MAGNETS.n35_6x2;
    const rCnt = floatState.ringCount === 1 ? 1 : 2;
    return {
      od: isDn50 ? 53.3 : 42.2,
      bore: isDn50 ? 33.8 : 27.0,
      magDia: mag.diaMm,
      magThick: mag.thickMm,
      magCount: 6,
      ringCount: rCnt,
      ringSepMm: rCnt === 2 ? floatState.horizRingSepMm : null
    };
  };

  document.getElementById('btn-dl-carrier-base')?.addEventListener('click', () => {
    const mesh = buildFloatCarrierBaseMeshData(getCarrierOpts());
    const buf = encodeFloatBinaryStl(mesh, 'Print Design 1A Base Seat Plate - Snap-Lock Magnet Carrier');
    floatDownloadBlob(buf, `${mesh.name}.stl`, 'application/sla');
  });

  document.getElementById('btn-dl-carrier-lid')?.addEventListener('click', () => {
    const mesh = buildFloatCarrierLidMeshData({ ...getCarrierOpts(), printOriented: true });
    const buf = encodeFloatBinaryStl(mesh, 'Print Design 1B Snap Lid (Roof-Down) - Magnet Carrier');
    floatDownloadBlob(buf, `${mesh.name}.stl`, 'application/sla');
  });

  document.getElementById('btn-dl-vert-core')?.addEventListener('click', () => {
    const mesh = buildVerticalCoreMeshData(getCarrierOpts());
    const buf = encodeFloatBinaryStl(mesh, 'Print Design 2A Vertical 2-Ring Slotted Core - Magnet Carrier');
    floatDownloadBlob(buf, `${mesh.name}.stl`, 'application/sla');
  });

  document.getElementById('btn-dl-vert-sleeve')?.addEventListener('click', () => {
    const mesh = buildVerticalSleeveMeshData({ ...getCarrierOpts(), printOriented: true });
    const buf = encodeFloatBinaryStl(mesh, 'Print Design 2B Outer Snap-Over Sleeve (Top-Down) - Magnet Carrier');
    floatDownloadBlob(buf, `${mesh.name}.stl`, 'application/sla');
  });

  syncFloatUi();
  // Mobile-First: sheet starts closed on phones (<960px); docks open to Reed Sim on desktop (>=960px)
  const urlTab = new URLSearchParams(window.location.search).get('tab');
  if (urlTab && FLOAT_SHEET_TITLES[urlTab]) {
    openFloatTab(urlTab);
  } else if (window.innerWidth >= 960) {
    openFloatTab('reedsim');
  }
}
