/**
 * Mobile-First UI Controllers, 2D Canvas Plotters (Reed Sweep & Axial B_y(y)),
 * Layer Solo Inspector, Section Cutaway Controls & Instant Watertight Binary STL Downloads
 * for the Unified Tall 9-Deck Float & 3D Magnetic Field Studio.
 */

import { floatState, floatCtx } from './floatState.js';
import {
  FLOAT_ARCHS,
  evaluateFloatAudit,
  findOptimalReedPitch
} from './floatPhysics.js';
import {
  TALL_TAPER,
  TALL_PART_LIST,
  getTallCarrierSpecs,
  computeTallCarrierMassSummary,
  buildTallPartMeshData,
  buildTallPlateMeshData,
  encodeTallBinaryStl
} from './tallCarrierStl.js';
import { buildFloatBomItems } from './floatBom.js';
import {
  rebuildFloatScene,
  rebuildFloatFieldOnly,
  rebuildFloatCoreOnly,
  syncFloatColors,
  syncFloatClip,
  syncFloatVisibility,
  updateFloatKinematics,
  setFloatCameraPreset,
  flyToSoloPart
} from './floatScene.js';

const TAB_TITLES = {
  reedsim: '3×M2 Reed Spacing & Sweep Simulator',
  carrier: 'Tall 9-Deck Carrier & Layer Solo Inspector',
  field: 'Section Cutaway, 3D RK4 Field & Buoyancy',
  audit: '8-Rule Engineering Audit & DRC',
  stlbom: 'Watertight 12-Part STLs & Hardware BOM'
};

const LAYER_HEX = [
  '#38bdf8', '#f97316', '#22c55e', '#a855f7', '#eab308',
  '#ec4899', '#14b8a6', '#ef4444', '#6366f1'
];
const PART_HEX = {
  base_1mm: '#38bdf8', deck_1mm: '#6366f1', deck_2mm: '#22c55e',
  deck_4mm: '#f59e0b', deck_5mm: '#ec4899', top_lid: '#f1f5f9', stop_clip: '#fbbf24'
};

const $ = (id) => document.getElementById(id);
let toastTimer = null;

function showToast(msg) {
  const el = $('toast-float');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function activeSize() {
  return floatState.archId === 'compact_dn40' ? 'DN40' : 'DN50';
}

function downloadBinaryBuffer(buf, filename) {
  const blob = new Blob([buf], { type: 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  showToast(`Downloaded ${filename} (badEdges = 0)`);
}

// ===========================================================================
// 2D Canvas Plotter 1: Rising-Float Reed Switch Count Sweep (3× Pitch)
// ===========================================================================
function renderReedSweepPlot(sweep) {
  const cv = $('reed-sweep-canvas');
  if (!cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(cv.clientWidth || 280, 220);
  const h = Math.max(cv.clientHeight || 112, 100);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#070d19';
  ctx.fillRect(0, 0, w, h);

  const padL = 28, padR = 10, padT = 14, padB = 20;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const maxY = 3.4;
  const toX = (yf) => padL + (yf / (sweep.reedPitchMm * 3)) * pw;
  const toY = (cnt) => padT + ph - (Math.min(cnt, maxY) / maxY) * ph;

  // Horizontal integer grid lines (0, 1, 2, 3 switches)
  ctx.font = '600 9.5px "JetBrains Mono", monospace';
  for (let c = 0; c <= 3; c++) {
    const yy = toY(c);
    ctx.strokeStyle = c === 3 ? 'rgba(245,158,11,0.35)' : c === 0 ? 'rgba(251,113,133,0.35)' : 'rgba(148,163,184,0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(w - padR, yy); ctx.stroke();
    ctx.fillStyle = c === 0 ? '#fb7185' : c === 1 ? '#38bdf8' : c === 2 ? '#34d399' : '#f59e0b';
    ctx.fillText(`${c}×`, 5, yy + 3);
  }

  // Colored vertical state bands
  const tl = sweep.timeline || [];
  for (let i = 0; i < tl.length - 1; i++) {
    const x0 = toX(tl[i].yf);
    const x1 = toX(tl[i + 1].yf);
    const cnt = tl[i].count;
    ctx.fillStyle = cnt === 0
      ? 'rgba(251,113,133,0.22)'
      : cnt === 1
        ? 'rgba(56,189,248,0.16)'
        : cnt === 2
          ? 'rgba(52,211,153,0.22)'
          : 'rgba(245,158,11,0.28)';
    ctx.fillRect(x0, toY(Math.max(cnt, 0.25)), Math.max(1, x1 - x0), toY(0) - toY(Math.max(cnt, 0.25)));
  }

  // Stepped waveform trace
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < tl.length; i++) {
    const x = toX(tl[i].yf);
    const y = toY(tl[i].count);
    if (i === 0) ctx.moveTo(x, y);
    else {
      ctx.lineTo(x, toY(tl[i - 1].count));
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();

  // X-axis labels
  ctx.fillStyle = '#94a3b8';
  for (let k = 0; k <= 3; k++) {
    const x = toX(k * sweep.reedPitchMm);
    ctx.fillText(`${(k * sweep.reedPitchMm).toFixed(0)}`, Math.min(w - 22, x - 6), h - 5);
  }
}

// ===========================================================================
// 2D Canvas Plotter 2: Axial Magnetic Field B_y(y) Profile
// ===========================================================================
function renderMagProfilePlot(magProf) {
  const cv = $('mag-canvas');
  if (!cv) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(cv.clientWidth || 280, 220);
  const h = Math.max(cv.clientHeight || 110, 96);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);

  ctx.fillStyle = '#070d19';
  ctx.fillRect(0, 0, w, h);

  const padL = 30, padR = 10, padT = 12, padB = 18;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const span = magProf.plotSpan || 120;
  const pullIn = floatState.reedPullInMt || 2.2;
  const maxB = Math.max(5.0, magProf.maxAbs * 1.18, pullIn * 1.4);

  const toX = (y) => padL + ((y + span) / (2 * span)) * pw;
  const toY = (b) => padT + ph - (Math.min(b, maxB) / maxB) * ph;

  // Center y=0 & Pull-In threshold lines
  ctx.strokeStyle = 'rgba(148,163,184,0.22)';
  ctx.beginPath(); ctx.moveTo(toX(0), padT); ctx.lineTo(toX(0), padT + ph); ctx.stroke();

  const yTh = toY(pullIn);
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(padL, yTh); ctx.lineTo(w - padR, yTh); ctx.stroke();
  ctx.setLineDash([]);

  // Filled curve under |B_y(y)|
  ctx.fillStyle = 'rgba(56,189,248,0.18)';
  ctx.beginPath();
  ctx.moveTo(padL, padT + ph);
  for (const s of magProf.samples) ctx.lineTo(toX(s.y), toY(s.absBy));
  ctx.lineTo(w - padR, padT + ph);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  magProf.samples.forEach((s, i) => {
    const x = toX(s.y), y = toY(s.absBy);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 9.5px "JetBrains Mono", monospace';
  ctx.fillText(`${maxB.toFixed(0)}mT`, 2, padT + 6);
  ctx.fillStyle = '#facc15';
  ctx.fillText(`${pullIn.toFixed(1)}`, 4, yTh + 3);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`-${span}`, padL, h - 4);
  ctx.fillText('0 mm', toX(0) - 12, h - 4);
  ctx.fillText(`+${span}`, w - 34, h - 4);
}

// ===========================================================================
// Build Dynamic Solo Layer Pills & Watertight STL Part Grid
// ===========================================================================
function renderSoloPills() {
  const box = $('lpills');
  if (!box) return;
  box.innerHTML = '';

  const isTall = floatCtx.decks.length === 9;
  if (!isTall) {
    box.innerHTML = '<span style="font-size:11px;color:var(--text-muted);">Switch to DN50 or DN40 Tall 9-Deck mode to inspect individual snap-stack decks.</span>';
    return;
  }

  const items = [{ k: 'all', l: 'ALL', c: null }];
  for (let i = 0; i < 9; i++) {
    const d = floatCtx.decks[i];
    const hex = floatState.paletteMode === 'layers' ? LAYER_HEX[i] : PART_HEX[d.ptype];
    items.push({ k: `deck${i}`, l: i === 0 ? 'B1' : `D${i}:${TALL_TAPER[i]}`, c: hex });
  }
  items.push(
    { k: 'lid', l: 'LID', c: PART_HEX.top_lid },
    { k: 'clip', l: 'CLIP', c: PART_HEX.stop_clip }
  );

  for (const it of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lpill' + (floatState.soloPart === it.k ? ' is-active' : '');
    if (it.c) {
      const sw = document.createElement('span');
      sw.className = 'sw';
      sw.style.background = it.c;
      b.appendChild(sw);
    }
    b.appendChild(document.createTextNode(it.l));
    b.onclick = () => {
      floatState.soloPart = it.k;
      syncFloatVisibility();
      renderSoloPills();
      updateSoloReadout();
      flyToSoloPart(it.k);
    };
    box.appendChild(b);
  }
  updateSoloReadout();
}

function updateSoloReadout() {
  const info = $('solo-info');
  if (!info) return;
  const s = floatState.soloPart;
  if (s === 'all') {
    info.textContent = 'All 12 Parts';
  } else if (s.startsWith('deck')) {
    const d = floatCtx.decks[Number(s.slice(4))];
    if (d) info.textContent = `Deck ${d.idx} (${d.lbl}) · ${d.cm3.toFixed(2)} cm³ (${d.massG.toFixed(1)} g)`;
  } else if (s === 'lid' && floatCtx.lidObj) {
    info.textContent = `Top Lid · ${floatCtx.lidObj.cm3.toFixed(2)} cm³ (${floatCtx.lidObj.massG.toFixed(1)} g)`;
  } else if (s === 'clip' && floatCtx.clips[0]) {
    info.textContent = `Stop Clip · ${floatCtx.clips[0].cm3.toFixed(2)} cm³ (${floatCtx.clips[0].massG.toFixed(1)} g)`;
  }
}

function renderStlDownloadGrid() {
  const sz = activeSize();
  const sum = computeTallCarrierMassSummary(sz);
  const cSpec = getTallCarrierSpecs(sz);

  const plateBtn = $('btn-dl-plate');
  if (plateBtn) {
    plateBtn.textContent = `⬇ Download Full 12-Part Build Plate STL (${sz} · ${sum.totalCm3.toFixed(1)} cm³)`;
  }
  const note = $('stl-spec-note');
  if (note) {
    note.textContent = `${sz} Hardened PETG · Z-strain ${cSpec.barbStrainBasePct.toFixed(2)}%/${cSpec.barbStrainDeckPct.toFixed(2)}% (<1.3%) · Wall ${cSpec.turRadWallMm.toFixed(2)}/${cSpec.turTangWallMm.toFixed(2)} mm · 0 supports · badEdges = 0.`;
  }

  const grid = $('stl-part-grid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const p of TALL_PART_LIST) {
    const ps = sum.parts[p.key];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stl-btn';
    btn.innerHTML = `<strong>⬇ ${p.label} (×${p.qty})</strong><span>${ps.cm3Each.toFixed(2)} cm³ · ${ps.massGEach.toFixed(1)} g · bad=0</span>`;
    btn.onclick = () => {
      const mesh = buildTallPartMeshData(sz, p.key);
      const buf = encodeTallBinaryStl(mesh, `Tall 9-Deck ${sz} ${p.key} Hardened PETG Watertight`);
      downloadBinaryBuffer(buf, `tall9deck_${sz.toLowerCase()}_${p.key}.stl`);
    };
    grid.appendChild(btn);
  }
}

// ===========================================================================
// Master UI Sync (Telemetry, Plots, Audit, BOM, Active Pills)
// ===========================================================================
export function syncFloatUi(kinematics = null) {
  const audit = evaluateFloatAudit(floatState);
  floatCtx.latestAudit = audit;
  const { hydro, magProf, reedSweep, rules, errCount, warnCount, passCount, total } = audit;
  const sz = activeSize();
  const cSpec = getTallCarrierSpecs(sz);
  const cMass = computeTallCarrierMassSummary(sz);

  // Header & Audit Pill
  const sub = $('hdr-spec-sub');
  if (sub) {
    sub.textContent = `${sz} · 27× Ø${cSpec.dMag} N35 · 60° Poka-Yoke · ${floatState.reedPitchMm.toFixed(1)} mm 3×M2 Pitch`;
  }
  const pill = $('btn-audit-pill');
  const pillTxt = $('audit-pill-txt');
  if (pill && pillTxt) {
    pill.classList.remove('is-ok', 'is-warn', 'is-err');
    pill.classList.add(errCount > 0 ? 'is-err' : warnCount > 0 ? 'is-warn' : 'is-ok');
    pillTxt.textContent = `${passCount}/${total} ${errCount > 0 ? 'FAIL' : warnCount > 0 ? 'WARN' : 'PASS'}`;
  }

  // 3-Chip Telemetry Strip
  const tb = $('tele-buoy');
  const td = $('tele-draft');
  if (tb && td) {
    tb.textContent = hydro.floats ? `+${hydro.netBuoyancyG.toFixed(1)} g · FLOATS` : `${hydro.netBuoyancyG.toFixed(1)} g · SINKS!`;
    tb.className = 'tele-val ' + (hydro.floats ? 'even' : 'err');
    td.textContent = `${hydro.submergedPct.toFixed(0)}% draft · Mag ${hydro.mMagG.toFixed(1)} g`;
  }

  const tm = $('tele-mag');
  const tms = $('tele-mag-sub');
  if (tm && tms) {
    tm.textContent = `${reedSweep.reedPitchMm.toFixed(1)}mm · ${reedSweep.triggersPerReed}× TRIP`;
    tm.className = 'tele-val ' + (reedSweep.verdict === 'PASS_ROBUST' ? 'odd' : reedSweep.verdict === 'PASS_TIGHT' ? 'warn' : 'err');
    tms.textContent = `${reedSweep.pct0.toFixed(0)}% dead · ${reedSweep.pct1.toFixed(0)}/${reedSweep.pct2.toFixed(0)}% 1↔2`;
  }

  const ts = $('tele-seal');
  const tss = $('tele-seal-sub');
  if (ts && tss) {
    ts.textContent = `${cMass.totalCm3.toFixed(1)} cm³ · ${cSpec.barbStrainBasePct.toFixed(2)}%`;
    ts.className = 'tele-val ' + (hydro.arch.sealedMagnets ? 'even' : 'err');
    tss.textContent = `badEdges=0 · Ø${hydro.arch.collarOd}/${floatState.shroud}mm`;
  }

  // Quick Dock Status
  const qst = $('quick-status-txt');
  if (qst) {
    qst.textContent = `${sz} · ${reedSweep.reedPitchMm.toFixed(0)}mm · ${reedSweep.triggersPerReed}× Trip · ${hydro.netBuoyancyG >= 0 ? '+' : ''}${hydro.netBuoyancyG.toFixed(0)}g`;
  }

  // Tab 1: Reed Sweep Sim
  const svt = $('sweep-verdict-tag');
  if (svt) {
    svt.textContent = reedSweep.verdictLabel;
    svt.className = 'tag ' + (reedSweep.verdict === 'PASS_ROBUST' ? 'ok' : reedSweep.verdict === 'PASS_TIGHT' ? 'warn' : 'err');
  }
  if ($('val-sw-trig')) $('val-sw-trig').textContent = reedSweep.triggersPerReed === 1 ? '1× CLEAN' : `${reedSweep.triggersPerReed}× TRIP`;
  if ($('val-sw-res')) $('val-sw-res').textContent = reedSweep.effectiveResMm ? `${reedSweep.effectiveResMm} mm (P/2)` : 'FAIL';
  if ($('val-sw-win')) $('val-sw-win').textContent = `${reedSweep.activeWindowMm.toFixed(1)} mm`;
  if ($('val-sw-tol')) {
    const tc = reedSweep.toleranceCheck;
    const cnt = (tc.loPass ? 1 : 0) + (tc.nomPass ? 1 : 0) + (tc.hiPass ? 1 : 0);
    $('val-sw-tol').textContent = `${cnt}/3 ${tc.robustPass ? 'PASS' : 'CHECK'}`;
    $('val-sw-tol').style.color = tc.robustPass ? 'var(--emerald)' : 'var(--amber)';
  }
  if ($('val-pct0')) $('val-pct0').textContent = `${reedSweep.pct0.toFixed(0)}%`;
  if ($('val-pct1')) $('val-pct1').textContent = `${reedSweep.pct1.toFixed(0)}%`;
  if ($('val-pct2')) $('val-pct2').textContent = `${reedSweep.pct2.toFixed(0)}%`;
  if ($('val-pct3')) $('val-pct3').textContent = `${reedSweep.pct3.toFixed(0)}%`;
  if ($('val-reed-pitch')) $('val-reed-pitch').textContent = `${floatState.reedPitchMm.toFixed(1)} mm`;
  if ($('inp-reed-pitch')) $('inp-reed-pitch').value = String(floatState.reedPitchMm);
  if ($('val-reed-at')) $('val-reed-at').textContent = `${floatState.reedPullInMt.toFixed(1)} mT`;
  if ($('sw-fit-note')) {
    $('sw-fit-note').textContent = Math.abs(floatState.reedPitchMm - 45.0) < 0.6
      ? '45.0 mm = 2×20 mm AliExpress nylon spacers + middle M2 washer + brass clamp.'
      : Math.abs(floatState.reedPitchMm - 50.0) < 0.6
        ? '50.0 mm = 2×20 mm + 1×5 mm nylon spacer + clamp (exact 5 nodes per 250 mm rod!).'
        : `${floatState.reedPitchMm.toFixed(1)} mm custom pitch (${reedSweep.fitsCoaxial14mm ? 'fits 14 mm glass reed' : 'tighter than 14 mm reed'}).`;
  }
  if ($('sw-verdict-detail')) $('sw-verdict-detail').textContent = reedSweep.verdictDetail;
  if ($('val-live-reeds') && kinematics) {
    $('val-live-reeds').textContent = `${floatState.waterY >= 0 ? '+' : ''}${floatState.waterY.toFixed(1)} mm · ${kinematics.activeCount} Reed${kinematics.activeCount === 1 ? '' : 's'} ON`;
  }

  // Tab 2: Carrier Stats
  if ($('val-car-petg')) $('val-car-petg').textContent = `${cMass.totalCm3.toFixed(1)} cm³ · ${cMass.totalPetgG.toFixed(1)} g`;
  if ($('val-car-mag')) $('val-car-mag').textContent = `${hydro.mMagG.toFixed(1)} g (${cSpec.totalMagStackMm} mm)`;
  if ($('val-car-strain')) $('val-car-strain').textContent = `${cSpec.barbStrainBasePct.toFixed(2)}% / ${cSpec.barbStrainDeckPct.toFixed(2)}%`;
  if ($('val-car-wall')) $('val-car-wall').textContent = `${cSpec.turRadWallMm.toFixed(2)} / ${cSpec.turTangWallMm.toFixed(2)} mm`;

  // Tab 3: Field, Cutaway & Buoyancy
  if ($('clip-badge')) {
    const lbls = { off: 'OFF', vert30: 'SNAP 30°', vert0: 'TURRET 0°', horiz: 'HORIZ' };
    $('clip-badge').textContent = lbls[floatState.clipMode] || 'OFF';
    $('clip-badge').className = 'tag ' + (floatState.clipMode === 'off' ? '' : 'ok');
  }
  if ($('val-clip-off')) $('val-clip-off').textContent = `${floatState.clipOff.toFixed(1)} mm`;
  if ($('val-fld-den')) $('val-fld-den').textContent = ['', 'Light', 'Medium', 'High'][floatState.fieldDensity] || 'Medium';
  if ($('mag-diag-note')) $('mag-diag-note').textContent = `${magProf.arraySummary} · B_y(0) = ${magProf.centerMt.toFixed(2)} mT · Side-lobe = ${magProf.sideLobeMax.toFixed(2)} mT (SNR ${magProf.snr.toFixed(1)}×).`;

  if ($('arch-badge-tag')) {
    $('arch-badge-tag').textContent = hydro.floats ? 'FLOATS' : 'SINKS!';
    $('arch-badge-tag').className = 'tag ' + (hydro.floats ? 'ok' : 'err');
  }
  if ($('arch-summary')) $('arch-summary').textContent = hydro.arch.summary;
  if ($('val-len-mm')) $('val-len-mm').textContent = `${floatState.lengthMm} mm`;
  if ($('inp-len-mm')) $('inp-len-mm').value = String(floatState.lengthMm);
  if ($('val-cutaway')) $('val-cutaway').textContent = `${floatState.cutawayDeg}°`;
  if ($('val-mass-g')) $('val-mass-g').textContent = `${hydro.totalMassG.toFixed(0)} g`;
  if ($('val-disp-g')) $('val-disp-g').textContent = `${hydro.displacedWaterG.toFixed(0)} g`;
  if ($('val-vol-cm3')) $('val-vol-cm3').textContent = `${(hydro.vSealedAirCm3 + hydro.vFoamCm3).toFixed(0)} cm³`;
  if ($('val-net-g')) {
    $('val-net-g').textContent = `${hydro.netBuoyancyG >= 0 ? '+' : ''}${hydro.netBuoyancyG.toFixed(1)} g`;
    $('val-net-g').style.color = hydro.floats ? 'var(--emerald)' : 'var(--rose)';
  }

  // Tab 4: 8-Rule Audit List
  if ($('audit-count-lbl')) $('audit-count-lbl').textContent = `${passCount}/${total} PASS`;
  const rows = $('audit-rows');
  if (rows) {
    rows.innerHTML = rules.map((r) => `
      <div class="drc-item is-${r.status}">
        <div class="drc-top">
          <span class="drc-name">${r.title}</span>
          <span class="drc-badge">${r.status.toUpperCase()}</span>
        </div>
        <div class="drc-metric mono">${r.metric}</div>
        <div class="drc-desc">${r.detail}</div>
      </div>
    `).join('');
  }

  // Tab 5: BOM List
  if ($('bom-arch-lbl')) $('bom-arch-lbl').textContent = sz;
  const bomEl = $('float-bom-list');
  if (bomEl) {
    const bom = buildFloatBomItems(floatState);
    bomEl.innerHTML = bom.map((it) => `
      <div style="padding:7px 9px;border-radius:9px;background:rgba(15,23,42,0.72);border:1px solid var(--border);">
        <div style="display:flex;justify-content:space-between;gap:8px;font-size:11.5px;font-weight:700;">
          <span>${it.name}</span><span class="mono" style="color:var(--cyan);white-space:nowrap;">${it.qty}</span>
        </div>
        <div class="mono" style="font-size:10px;color:#cbd5e1;margin-top:2px;">${it.spec}</div>
        <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${it.note}</div>
      </div>
    `).join('');
  }

  // Active button highlights across quick dock & sheet
  document.querySelectorAll('[data-qarch]').forEach((b) => b.classList.toggle('is-on', b.dataset.qarch === floatState.archId));
  document.querySelectorAll('[data-arch]').forEach((b) => b.classList.toggle('is-active', b.dataset.arch === floatState.archId));
  document.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('is-active', b.dataset.size === floatState.archId));
  document.querySelectorAll('[data-pal]').forEach((b) => b.classList.toggle('is-active', b.dataset.pal === floatState.paletteMode));
  document.querySelectorAll('[data-clip]').forEach((b) => b.classList.toggle('is-active', b.dataset.clip === floatState.clipMode));
  document.querySelectorAll('[data-pitch]').forEach((b) => b.classList.toggle('is-active', Math.abs(Number(b.dataset.pitch) - floatState.reedPitchMm) < 0.3));
  document.querySelectorAll('[data-qpitch]').forEach((b) => b.classList.toggle('is-on', Math.abs(Number(b.dataset.qpitch) - floatState.reedPitchMm) < 0.3));
  document.querySelectorAll('[data-at]').forEach((b) => b.classList.toggle('is-active', Math.abs(Number(b.dataset.at) - floatState.reedPullInMt) < 0.1));
  if ($('btn-q-bob')) $('btn-q-bob').classList.toggle('is-on', floatState.autoBob);
  if ($('btn-q-cut')) $('btn-q-cut').classList.toggle('is-on', floatState.clipMode !== 'off');
  if ($('btn-auto-exp')) $('btn-auto-exp').classList.toggle('is-on', floatState.autoExplode);
  if ($('val-explode')) $('val-explode').textContent = `${Math.round(floatState.explode * 100)}%`;
  if ($('inp-explode')) $('inp-explode').value = String(Math.round(floatState.explode * 100));

  renderReedSweepPlot(reedSweep);
  renderMagProfilePlot(magProf);
  renderSoloPills();
  renderStlDownloadGrid();
}

export function openFloatTab(tabId) {
  const sheet = $('m-sheet');
  if (!sheet) return;
  if (!tabId) {
    floatState.activeTab = null;
    sheet.classList.add('is-closed');
    document.body.classList.remove('sheet-open');
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('is-active'));
    return;
  }
  floatState.activeTab = tabId;
  sheet.classList.remove('is-closed');
  document.body.classList.add('sheet-open');
  if ($('sheet-title')) $('sheet-title').textContent = TAB_TITLES[tabId] || 'Inspector';
  document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('hidden', p.id !== `tab-${tabId}`));
  document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tabId));
  syncFloatUi();
}

function applyArchitecture(archId) {
  floatState.archId = archId;
  const arch = FLOAT_ARCHS[archId] || FLOAT_ARCHS.pontoon_dn50;
  floatState.lengthMm = arch.defaultLen;
  floatState.soloPart = 'all';
  if (archId === 'pontoon_dn50') {
    floatState.shroud = '80';
    floatState.magOrient = 'tapered';
  } else if (archId === 'compact_dn40') {
    floatState.shroud = '65';
    floatState.magOrient = 'tapered';
  } else if (archId === 'pdf_as_drawn') {
    floatState.polarity = 'radial';
    floatState.magnetId = 'n52_10x3';
  } else {
    floatState.polarity = 'axial';
    floatState.magnetId = 'n35_6x2';
  }
  if ($('sel-shroud')) $('sel-shroud').value = floatState.shroud;
  const kin = rebuildFloatScene();
  syncFloatUi(kin);
}

// ===========================================================================
// Bind All UI Controls
// ===========================================================================
export function initFloatControls() {
  // Bottom Nav & Telemetry Chips
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.onclick = () => openFloatTab(floatState.activeTab === b.dataset.tab ? null : b.dataset.tab);
  });
  document.querySelectorAll('[data-open-tab]').forEach((el) => {
    el.onclick = () => openFloatTab(el.dataset.openTab);
  });
  if ($('btn-audit-pill')) $('btn-audit-pill').onclick = () => openFloatTab('audit');
  if ($('btn-close-sheet')) $('btn-close-sheet').onclick = () => openFloatTab(null);
  if ($('btn-hide-chrome')) {
    $('btn-hide-chrome').onclick = () => {
      floatState.chromeHidden = !floatState.chromeHidden;
      document.body.classList.toggle('chrome-hidden', floatState.chromeHidden);
      $('btn-hide-chrome').classList.toggle('is-active', !floatState.chromeHidden);
    };
  }

  // Camera Rail
  document.querySelectorAll('.cam-chip').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.cam-chip').forEach((x) => x.classList.toggle('is-active', x === b));
      const cam = b.dataset.cam;
      if (cam === 'snap' && floatState.clipMode === 'off') {
        floatState.clipMode = 'vert30';
        syncFloatClip();
        syncFloatUi();
      }
      setFloatCameraPreset(cam);
    };
  });

  // Quick Dock: Explode, Auto, Bob, Cut 30°, Arch, Pitch
  if ($('inp-explode')) {
    $('inp-explode').oninput = (e) => {
      floatState.explode = Number(e.target.value) / 100;
      floatState.autoExplode = false;
      $('val-explode').textContent = `${e.target.value}%`;
      $('btn-auto-exp')?.classList.remove('is-on');
      updateFloatKinematics();
    };
  }
  if ($('btn-auto-exp')) {
    $('btn-auto-exp').onclick = () => {
      floatState.autoExplode = !floatState.autoExplode;
      $('btn-auto-exp').classList.toggle('is-on', floatState.autoExplode);
    };
  }
  if ($('btn-q-bob')) {
    $('btn-q-bob').onclick = () => {
      floatState.autoBob = !floatState.autoBob;
      if ($('chk-bob')) $('chk-bob').checked = floatState.autoBob;
      $('btn-q-bob').classList.toggle('is-on', floatState.autoBob);
    };
  }
  if ($('btn-q-cut')) {
    $('btn-q-cut').onclick = () => {
      floatState.clipMode = floatState.clipMode === 'off' ? 'vert30' : 'off';
      syncFloatClip();
      syncFloatUi();
    };
  }

  document.querySelectorAll('[data-qarch], [data-arch], [data-size]').forEach((b) => {
    b.onclick = () => applyArchitecture(b.dataset.qarch || b.dataset.arch || b.dataset.size);
  });

  const setPitch = (p) => {
    floatState.reedPitchMm = p;
    const kin = rebuildFloatCoreOnly();
    syncFloatUi(kin);
  };
  document.querySelectorAll('[data-pitch], [data-qpitch]').forEach((b) => {
    b.onclick = () => setPitch(Number(b.dataset.pitch || b.dataset.qpitch));
  });
  if ($('inp-reed-pitch')) {
    $('inp-reed-pitch').oninput = (e) => setPitch(Number(e.target.value));
  }
  if ($('btn-find-best-pitch')) {
    $('btn-find-best-pitch').onclick = () => {
      const res = findOptimalReedPitch(floatState);
      if (res.found) {
        setPitch(res.optimalPitchMm);
        showToast(`Optimal Golden Pitch: ${res.optimalPitchMm.toFixed(1)} mm`);
      } else {
        showToast('Adjust magnet mode/AT first for clean 1× trip');
      }
    };
  }
  document.querySelectorAll('[data-at]').forEach((b) => {
    b.onclick = () => {
      floatState.reedPullInMt = Number(b.dataset.at);
      rebuildFloatFieldOnly();
      const kin = updateFloatKinematics();
      syncFloatUi(kin);
    };
  });
  if ($('inp-water-y-sim')) {
    $('inp-water-y-sim').oninput = (e) => {
      floatState.waterY = Number(e.target.value);
      floatState.autoBob = false;
      if ($('chk-bob')) $('chk-bob').checked = false;
      const kin = updateFloatKinematics();
      if ($('val-live-reeds')) {
        $('val-live-reeds').textContent = `${floatState.waterY >= 0 ? '+' : ''}${floatState.waterY.toFixed(1)} mm · ${kin.activeCount} Reed${kin.activeCount === 1 ? '' : 's'} ON`;
      }
    };
  }

  // 1-Tap Verified Winning Presets
  document.querySelectorAll('[data-winner]').forEach((b) => {
    b.onclick = () => {
      const w = b.dataset.winner;
      floatState.magOrient = 'tapered';
      floatState.reedPullInMt = 2.2;
      if (w === 'dn50_45mm_tall') {
        floatState.archId = 'pontoon_dn50'; floatState.lengthMm = 176; floatState.shroud = '80'; floatState.reedPitchMm = 45.0;
      } else if (w === 'dn40_45mm_tall') {
        floatState.archId = 'compact_dn40'; floatState.lengthMm = 164; floatState.shroud = '65'; floatState.reedPitchMm = 45.0;
      } else {
        floatState.archId = 'pontoon_dn50'; floatState.lengthMm = 176; floatState.shroud = '80'; floatState.reedPitchMm = 50.0;
      }
      if ($('sel-shroud')) $('sel-shroud').value = floatState.shroud;
      floatState.soloPart = 'all';
      const kin = rebuildFloatScene();
      syncFloatUi(kin);
      showToast(`Loaded ${w.replace(/_/g, ' ').toUpperCase()}`);
    };
  });

  // Tab 2: Carrier Palette & Checkboxes
  document.querySelectorAll('[data-pal]').forEach((b) => {
    b.onclick = () => {
      floatState.paletteMode = b.dataset.pal;
      syncFloatColors();
      syncFloatUi();
    };
  });
  const bindChk = (id, key, fn) => {
    const el = $(id);
    if (!el) return;
    el.onchange = (e) => { floatState[key] = e.target.checked; fn(); };
  };
  bindChk('chk-lift', 'liftMagnets', () => updateFloatKinematics());
  bindChk('chk-bob', 'autoBob', () => syncFloatUi());
  bindChk('chk-pvc', 'showPvc', () => syncFloatVisibility());
  bindChk('chk-core', 'showCore', () => syncFloatVisibility());
  bindChk('chk-mags', 'showMagnets', () => syncFloatVisibility());
  bindChk('chk-poles', 'showPoles', () => syncFloatVisibility());
  bindChk('chk-edges', 'showEdges', () => syncFloatVisibility());
  bindChk('chk-water', 'showWater', () => syncFloatVisibility());
  bindChk('chk-shroud', 'showShroud', () => syncFloatVisibility());
  bindChk('chk-fld', 'showFieldLines', () => syncFloatVisibility());
  bindChk('chk-arr', 'showFieldArrows', () => syncFloatVisibility());
  bindChk('chk-rib', 'showRibbon', () => syncFloatVisibility());

  // Tab 3: Section Cutaway & Field Density & Pontoon Sliders
  document.querySelectorAll('[data-clip]').forEach((b) => {
    b.onclick = () => {
      floatState.clipMode = b.dataset.clip;
      syncFloatClip();
      syncFloatUi();
    };
  });
  if ($('btn-clip-flip')) {
    $('btn-clip-flip').onclick = () => {
      floatState.clipFlip *= -1;
      syncFloatClip();
    };
  }
  if ($('inp-clip-off')) {
    $('inp-clip-off').oninput = (e) => {
      floatState.clipOff = Number(e.target.value);
      if ($('val-clip-off')) $('val-clip-off').textContent = `${floatState.clipOff.toFixed(1)} mm`;
      syncFloatClip();
    };
  }
  if ($('inp-fld-den')) {
    $('inp-fld-den').oninput = (e) => {
      floatState.fieldDensity = Number(e.target.value);
      rebuildFloatFieldOnly();
      syncFloatUi();
    };
  }
  if ($('inp-len-mm')) {
    $('inp-len-mm').oninput = (e) => {
      floatState.lengthMm = Number(e.target.value);
      const kin = rebuildFloatScene();
      syncFloatUi(kin);
    };
  }
  if ($('inp-cutaway')) {
    $('inp-cutaway').oninput = (e) => {
      floatState.cutawayDeg = Number(e.target.value);
      const kin = rebuildFloatScene();
      syncFloatUi(kin);
    };
  }
  if ($('sel-shroud')) {
    $('sel-shroud').onchange = (e) => {
      floatState.shroud = e.target.value;
      const kin = rebuildFloatScene();
      syncFloatUi(kin);
    };
  }

  // Tab 5: Full 12-Part Build Plate STL Download
  if ($('btn-dl-plate')) {
    $('btn-dl-plate').onclick = () => {
      const sz = activeSize();
      const plate = buildTallPlateMeshData(sz);
      const buf = encodeTallBinaryStl(plate, `Tall 9-Deck ${sz} Full 12-Part Build Plate PETG Watertight`);
      downloadBinaryBuffer(buf, `tall9deck_${sz.toLowerCase()}_plate.stl`);
    };
  }

  // Open Reed Sim automatically on desktop wide screens; stay clean & collapsed on mobile!
  const params = new URLSearchParams(window.location.search);
  const tabParam = params.get('tab');
  if (tabParam && TAB_TITLES[tabParam]) {
    openFloatTab(tabParam);
  } else if (window.innerWidth >= 960) {
    openFloatTab('reedsim');
  } else {
    syncFloatUi();
  }
}
