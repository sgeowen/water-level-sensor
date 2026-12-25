/**
 * Mobile-First UI Controller, Bottom-Sheet Tab Manager, Live Interlaced Telemetry,
 * E24 Table, DRC, Pre-Build Checks, Drawings Studio, STL Downloads & Persistent BOM.
 */
import { M2, E24_SPEC_20, M2_PREBUILD_CHECKS, formatOhms, getM2Layout } from './m2Constants.js';
import { m2State, m2Sim, m2Ctx, m2RodLen } from './m2State.js';
import { rebuildM2Scene, updateM2FloatVisual, highlightM2ActiveReeds } from './m2Scene.js';
import { setM2CameraPreset, focusM2Point } from './m2Camera.js';
import { buildM2HeroNodeShowcase } from './m2HeroNode.js';
import { evaluateM2Interlaced, M2_FAULT_MODES } from './m2Sim.js';
import { computeM2Drc } from './m2Drc.js';
import { getM2DrawingSvg, buildM2SpacerDxf, buildM2E24Csv } from './m2Drawings.js';
import { buildM2BomItems, buildM2BomCsv } from './m2Bom.js';
import {
  buildM2SpacerDiscMeshData,
  buildM2TopEpoxyCollarMeshData,
  encodeM2BinaryStl
} from './m2StlExporter.js';

const M2_BOM_STORAGE_KEY = 'water_sensor_m2_bom_v4';

const SHEET_TITLES = {
  sim: 'Interlaced ODD/EVEN Simulator',
  options: '3-Tank & Nylon Spacer Options',
  drc: 'Spatial DRC & 5 Pre-Build Checks',
  drawings: '2D Blueprints, 1:1 Template & DXF',
  stlbom: 'Watertight STLs & Dynamic BOM'
};

function m2DownloadBlob(content, filename, mimeType) {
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

function loadBomDoneSet() {
  try {
    const raw = localStorage.getItem(M2_BOM_STORAGE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveBomDoneSet(doneSet) {
  try {
    localStorage.setItem(M2_BOM_STORAGE_KEY, JSON.stringify(Array.from(doneSet)));
  } catch {
    /* ignore storage quota errors */
  }
}

export function openM2Tab(tabName) {
  const sheet = document.getElementById('m-sheet');
  const titleEl = document.getElementById('sheet-title');
  if (!sheet) return;

  if (tabName === null || m2State.activeTab === tabName) {
    m2State.activeTab = null;
    sheet.classList.add('is-closed');
    document.body.classList.remove('sheet-open');
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('is-active'));
    m2Ctx.needsRender = true;
    return;
  }

  m2State.activeTab = tabName;
  sheet.classList.remove('is-closed');
  document.body.classList.add('sheet-open');
  if (titleEl) titleEl.textContent = SHEET_TITLES[tabName] || 'Inspector';

  document.querySelectorAll('.tab-pane').forEach((p) => {
    p.classList.toggle('hidden', p.id !== `tab-${tabName}`);
  });
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tab === tabName);
  });

  if (tabName === 'drawings') renderM2DrawingPreview();
  if (tabName === 'drc') renderM2DrcAndPrebuild();
  if (tabName === 'stlbom') renderM2Bom();
  if (tabName === 'sim') drawM2SimCanvas();
  m2Ctx.needsRender = true;
}

export function syncM2ClipPlane() {
  if (!m2Ctx.clipPlanes.length) return;
  const layout = getM2Layout(m2State);
  const totalH = layout.rodLen + (layout.segCount - 1) * (m2State.explode * 42.0) + 120;
  const pct = m2State.clipYPct;
  const lbl = document.getElementById('val-clipy');
  if (pct >= 100) {
    m2Ctx.clipPlanes[0].constant = 50000;
    if (lbl) lbl.textContent = 'OFF';
  } else {
    const cutY = -40 + (pct / 100) * (totalH + 40);
    m2Ctx.clipPlanes[0].constant = cutY;
    if (lbl) lbl.textContent = `${Math.round(cutY)} mm`;
  }
  m2Ctx.needsRender = true;
}

/** Evaluates interlaced ODD/EVEN state, updates 3D glowing reeds, live telemetry chips & sim canvas. */
export function runM2SimStep() {
  const res = evaluateM2Interlaced({
    floatY: m2State.floatY,
    tankKey: m2State.tankKey,
    pitchMode: m2State.pitchMode,
    rodSegLen: m2State.rodSegLen,
    controller: m2State.controller,
    faultMode: m2State.faultMode,
    prevClosedOdd: m2Sim.prevClosedOdd,
    prevClosedEven: m2Sim.prevClosedEven,
    lastValidHeight: m2Sim.lastValidHeight,
    lastValidLabel: m2Sim.lastValidLabel
  });

  m2Sim.prevClosedOdd = res.closedOdd;
  m2Sim.prevClosedEven = res.closedEven;
  if (res.state !== 'HOLD' && res.state !== 'FAULT') {
    m2Sim.lastValidHeight = res.decodedHeight;
    m2Sim.lastValidLabel = res.decodedLabel;
  }
  m2Sim.latest = res;
  m2Sim.history.push({
    oddPct: res.odd.adc / res.ctrl.adcMax,
    evenPct: res.even.adc / res.ctrl.adcMax,
    state: res.state
  });
  if (m2Sim.history.length > 72) m2Sim.history.shift();

  highlightM2ActiveReeds(res.closedOdd, res.closedEven);

  // Update always-visible 3-chip telemetry strip
  const teleH = document.getElementById('tele-height');
  const teleS = document.getElementById('tele-state');
  const teleO = document.getElementById('tele-odd');
  const teleOV = document.getElementById('tele-odd-v');
  const teleE = document.getElementById('tele-even');
  const teleEV = document.getElementById('tele-even-v');

  if (teleH) {
    teleH.textContent = `${res.decodedHeight.toFixed(1)} mm · ${res.decodedLabel}`;
    teleH.className = `tele-val ${res.severity === 'err' ? 'err' : res.severity === 'warn' ? 'warn' : 'brass'}`;
  }
  if (teleS) teleS.textContent = `${res.pct.toFixed(1)}% · ${res.stateDetail}`;

  if (teleO) teleO.textContent = res.odd.isOpen ? `OPEN · ${res.odd.adc}` : `k=${res.odd.step} · ${res.odd.adc}`;
  if (teleOV) {
    teleOV.textContent = res.odd.isOpen
      ? `${res.odd.vPin.toFixed(2)} V · Idle`
      : `${res.odd.vPin.toFixed(2)} V · ${formatOhms(res.odd.rEff)}`;
  }

  if (teleE) teleE.textContent = res.even.isOpen ? `OPEN · ${res.even.adc}` : `k=${res.even.step} · ${res.even.adc}`;
  if (teleEV) {
    teleEV.textContent = res.even.isOpen
      ? `${res.even.vPin.toFixed(2)} V · Idle`
      : `${res.even.vPin.toFixed(2)} V · ${formatOhms(res.even.rEff)}`;
  }

  // Update Simulator Sheet widgets
  const modeTag = document.getElementById('sim-mode-tag');
  if (modeTag) {
    modeTag.textContent = `${res.state} · ${res.decodedLabel}`;
    modeTag.className = `tag ${res.severity === 'err' ? 'err' : res.severity === 'warn' ? 'warn' : 'ok'}`;
  }
  const valFloat = document.getElementById('val-float-mm');
  const inpFloat = document.getElementById('inp-float-mm');
  if (valFloat) valFloat.textContent = `${m2State.floatY.toFixed(1)} mm`;
  if (inpFloat) {
    inpFloat.max = String(res.rodLen);
    inpFloat.value = String(m2State.floatY);
  }

  const a0Txt = document.getElementById('sim-a0-txt');
  const a1Txt = document.getElementById('sim-a1-txt');
  const bar0 = document.getElementById('bar-a0');
  const bar1 = document.getElementById('bar-a1');
  if (a0Txt) a0Txt.textContent = `${res.odd.adc} (${res.odd.vPin.toFixed(2)}V)`;
  if (a1Txt) a1Txt.textContent = `${res.even.adc} (${res.even.vPin.toFixed(2)}V)`;
  if (bar0) bar0.style.width = `${Math.round((res.odd.adc / res.ctrl.adcMax) * 100)}%`;
  if (bar1) bar1.style.width = `${Math.round((res.even.adc / res.ctrl.adcMax) * 100)}%`;

  const diag = document.getElementById('sim-diag-line');
  if (diag) {
    diag.textContent = `Z_src = ${(res.maxZSrc / 1000).toFixed(2)} kΩ (<10 kΩ) · 100 nF RC = ${res.rcMs.toFixed(2)} ms · ${res.ctrl.shortName}`;
  }

  // Highlight active row(s) in E24 table
  document.querySelectorAll('#e24-tbody tr').forEach((tr) => {
    const rowK = Number(tr.dataset.k);
    const active = res.odd.step === rowK || res.even.step === rowK;
    tr.classList.toggle('is-active', active);
  });

  if (m2State.activeTab === 'sim') drawM2SimCanvas();
}

export function renderM2E24Table() {
  const tbody = document.getElementById('e24-tbody');
  const badge = document.getElementById('e24-ctrl-badge');
  if (!tbody) return;
  const res = m2Sim.latest || evaluateM2Interlaced({
    tankKey: m2State.tankKey, pitchMode: m2State.pitchMode, rodSegLen: m2State.rodSegLen, controller: m2State.controller
  });
  if (badge) badge.textContent = `${res.ctrl.shortName} · ${res.table.length} Steps`;

  tbody.innerHTML = res.table
    .map(
      (r) => `
      <tr data-k="${r.k}" data-oddy="${r.oddY}" style="cursor:pointer" title="Tap to move float to ${r.oddY} mm">
        <td>${r.k}</td>
        <td style="color:var(--odd)">${r.oddY.toFixed(1)}</td>
        <td style="color:var(--even)">${r.evenY.toFixed(1)}</td>
        <td><strong>${r.label}</strong></td>
        <td>${r.expectedV.toFixed(2)}V</td>
        <td>${r.expectedAdc}</td>
      </tr>`
    )
    .join('');

  tbody.querySelectorAll('tr').forEach((tr) => {
    tr.addEventListener('click', () => {
      m2State.simAuto = false;
      const btnAuto = document.getElementById('btn-sim-auto');
      if (btnAuto) btnAuto.textContent = 'Auto Sweep';
      m2State.floatY = Number(tr.dataset.oddy);
      updateM2FloatVisual(m2State.floatY);
      runM2SimStep();
    });
  });
}

export function drawM2SimCanvas() {
  const canvas = document.getElementById('sim-canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(240, Math.round(rect.width || 300));
  const h = Math.max(88, Math.round(rect.height || 104));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(148,163,184,0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gy = (h * i) / 4;
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }

  const hist = m2Sim.history;
  if (hist.length < 2) return;
  const dx = w / Math.max(hist.length - 1, 1);

  const drawTrace = (getter, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    hist.forEach((pt, idx) => {
      const x = idx * dx;
      const y = h - 8 - getter(pt) * (h - 16);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };

  drawTrace((p) => p.oddPct, '#38bdf8');
  drawTrace((p) => p.evenPct, '#34d399');

  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('A0 ODD', 8, 13);
  ctx.fillStyle = '#34d399';
  ctx.fillText('A1 EVEN', 62, 13);
  if (m2Sim.latest) {
    const resMm = getM2Layout(m2State).effectiveResMm;
    ctx.fillStyle = '#eab308';
    ctx.textAlign = 'right';
    ctx.fillText(`${resMm} mm: ${m2Sim.latest.decodedHeight.toFixed(1)} mm`, w - 8, 13);
    ctx.textAlign = 'left';
  }
}

export function renderM2DrcAndPrebuild() {
  const report = computeM2Drc(m2State);
  const pill = document.getElementById('btn-drc-pill');
  const pillTxt = document.getElementById('drc-pill-txt');
  const cntLbl = document.getElementById('drc-count-lbl');
  const rowsHost = document.getElementById('drc-rows');
  const preHost = document.getElementById('prebuild-rows');

  if (pill && pillTxt) {
    pill.classList.remove('is-ok', 'is-warn', 'is-err');
    if (report.errCount > 0) {
      pill.classList.add('is-err');
      pillTxt.textContent = `${report.errCount} CLASH`;
    } else if (report.warnCount > 0) {
      pill.classList.add('is-warn');
      pillTxt.textContent = `${report.warnCount} WARN`;
    } else {
      pill.classList.add('is-ok');
      pillTxt.textContent = '0 CLASH';
    }
  }

  if (cntLbl) cntLbl.textContent = `${report.passCount}/${report.total} PASS`;

  if (rowsHost) {
    rowsHost.innerHTML = report.rules
      .map(
        (r) => `
        <div class="drc-row" data-cam="${r.cam}" data-fy="${r.focusY}">
          <span class="tag ${r.status}">${r.status === 'ok' ? 'PASS' : r.status === 'warn' ? 'WARN' : 'FAIL'}</span>
          <div style="min-width:0;flex:1;">
            <div style="font-size:12px;font-weight:600;color:var(--text);">${r.title}</div>
            <div class="mono" style="font-size:11px;color:var(--cyan);margin-top:2px;">${r.metric}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${r.detail}</div>
          </div>
        </div>`
      )
      .join('');

    rowsHost.querySelectorAll('.drc-row').forEach((el) => {
      el.addEventListener('click', () => {
        focusM2Point(Number(el.dataset.fy), el.dataset.cam);
        if (window.innerWidth < 960) openM2Tab(null); // Reveal focused 3D view on mobile!
      });
    });
  }

  if (preHost) {
    const rodLen = m2RodLen();
    preHost.innerHTML = M2_PREBUILD_CHECKS.map((c) => {
      const fy = c.focusY === null ? rodLen + 42 : c.focusY;
      return `
        <div class="drc-row" data-cam="${c.cam}" data-fy="${fy}">
          <span class="tag ok">TIP</span>
          <div style="min-width:0;flex:1;">
            <div style="font-size:12px;font-weight:600;color:var(--text);">${c.title}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${c.summary}</div>
          </div>
        </div>`;
    }).join('');

    preHost.querySelectorAll('.drc-row').forEach((el) => {
      el.addEventListener('click', () => {
        focusM2Point(Number(el.dataset.fy), el.dataset.cam);
        if (window.innerWidth < 960) openM2Tab(null);
      });
    });
  }
}

export function renderM2DrawingPreview() {
  const host = document.getElementById('drawing-svg-host');
  if (!host) return;
  host.innerHTML = getM2DrawingSvg(m2State.activeSheet, m2State);
}

export function renderM2Bom() {
  const list = document.getElementById('bom-list');
  const cnt = document.getElementById('bom-cnt');
  if (!list) return;
  const items = buildM2BomItems(m2State);
  const done = loadBomDoneSet();
  const checkedCnt = items.filter((it) => done.has(it.id)).length;
  if (cnt) cnt.textContent = `${checkedCnt}/${items.length}`;

  list.innerHTML = items
    .map(
      (it) => `
      <div class="bom-item ${done.has(it.id) ? 'is-done' : ''}" data-id="${it.id}" data-cam="${it.cam}" data-fy="${it.focusY}">
        <input type="checkbox" ${done.has(it.id) ? 'checked' : ''} aria-label="Mark ${it.name} sourced" />
        <div style="min-width:0;flex:1;">
          <div class="bom-name">${it.name}</div>
          <div class="bom-spec">${it.spec}</div>
        </div>
        <span class="bom-qty">${it.qty}</span>
      </div>`
    )
    .join('');

  list.querySelectorAll('.bom-item').forEach((row) => {
    const chk = row.querySelector('input');
    chk.addEventListener('click', (e) => {
      e.stopPropagation();
      const set = loadBomDoneSet();
      if (chk.checked) set.add(row.dataset.id);
      else set.delete(row.dataset.id);
      saveBomDoneSet(set);
      renderM2Bom();
    });
    row.addEventListener('click', () => {
      focusM2Point(Number(row.dataset.fy), row.dataset.cam);
      if (window.innerWidth < 960) openM2Tab(null);
    });
  });
}

function fullM2RebuildAndSync() {
  const layout = getM2Layout(m2State);
  const rodLen = layout.rodLen;
  if (m2State.floatY > rodLen) m2State.floatY = Math.max(layout.firstNodeY, layout.lastNodeY);
  const slFloat = document.getElementById('inp-float-mm');
  if (slFloat) { slFloat.max = String(rodLen); slFloat.value = String(m2State.floatY); }

  const spanLbl = document.getElementById('opt-span-lbl');
  const valMods = document.getElementById('val-mods');
  const valPitch = document.getElementById('val-pitch-mode');
  const valRodSeg = document.getElementById('val-rodseg');
  const hdrSub = document.getElementById('m2-hdr-sub');
  const teleRes = document.getElementById('tele-res-lbl');
  const lblSteps = document.getElementById('lbl-float-steps');
  const btnUp = document.getElementById('btn-step-half-up');
  const btnDn = document.getElementById('btn-step-half-dn');

  if (spanLbl) spanLbl.textContent = `${rodLen.toLocaleString()} mm`;
  if (valMods) valMods.textContent = `${layout.tank.label} · ${layout.totalNodes} Reeds`;
  if (valPitch) valPitch.textContent = layout.pitchMode.shortLabel;
  if (valRodSeg) valRodSeg.textContent = `${layout.rodSegLen} mm`;
  if (hdrSub) hdrSub.textContent = `${layout.tank.label} · ${layout.pitchMode.shortLabel} (${layout.effectiveResMm} mm Res) · ${layout.spacers20Mm}×20mm Nylon`;
  if (teleRes) teleRes.textContent = `Decoded Level (${layout.effectiveResMm} mm)`;
  if (lblSteps) lblSteps.textContent = `Float Height (${layout.effectiveResMm} mm effective steps)`;
  if (btnUp) btnUp.textContent = `+${layout.effectiveResMm} mm`;
  if (btnDn) btnDn.textContent = `-${layout.effectiveResMm} mm`;

  rebuildM2Scene();
  syncM2ClipPlane();
  renderM2E24Table();
  runM2SimStep();
  renderM2DrcAndPrebuild();
  if (m2State.activeTab === 'drawings') renderM2DrawingPreview();
  if (m2State.activeTab === 'stlbom') renderM2Bom();
}

function syncHeroHud() {
  const dock = document.getElementById('hero-dock');
  if (dock) dock.classList.toggle('hidden', !m2State.heroMode);
  const expSlider = document.getElementById('inp-hero-explode');
  const expVal = document.getElementById('val-hero-explode');
  const pct = Math.round(m2State.heroExplode * 100);
  if (expSlider) expSlider.value = String(pct);
  if (expVal) expVal.textContent = `${pct}%`;

  const btnAuto = document.getElementById('btn-hero-auto');
  if (btnAuto) {
    btnAuto.classList.toggle('is-auto', m2State.heroAutoExplode);
    btnAuto.textContent = m2State.heroAutoExplode ? 'Pause' : 'Auto';
  }
  const btnMag = document.getElementById('btn-hero-magnet');
  if (btnMag) {
    btnMag.classList.toggle('is-mag', m2State.heroMagnetClosed);
    btnMag.textContent = m2State.heroMagnetClosed ? 'Magnet: CLOSED' : 'Magnet: OPEN';
  }
  const btnGlass = document.getElementById('btn-hero-glass');
  if (btnGlass) btnGlass.classList.toggle('is-on', m2State.heroGlassCutaway);
  const btnPvc = document.getElementById('btn-hero-pvc');
  if (btnPvc) btnPvc.classList.toggle('is-on', m2State.heroShowPvcMag);
  const btnLbl = document.getElementById('btn-hero-labels');
  if (btnLbl) btnLbl.classList.toggle('is-on', m2State.heroShowLabels);

  const info = document.getElementById('hero-band-info');
  if (info && m2Ctx.heroCtrl) {
    const { row, fiveBands } = m2Ctx.heroCtrl;
    const rodLbl = m2State.heroChannel === 'ODD' ? 'Rod 2 ODD' : 'Rod 3 EVEN';
    info.textContent = `k=${row.k} · ${row.label} · ${fiveBands.codeText} · ${rodLbl}`;
  }
}

export function rebuildM2HeroView() {
  if (!m2Ctx.scene || !m2Ctx.mats) return;
  if (m2Ctx.heroCtrl) {
    m2Ctx.scene.remove(m2Ctx.heroCtrl.group);
    m2Ctx.heroCtrl.dispose();
    m2Ctx.heroCtrl = null;
  }
  if (!m2State.heroMode) return;

  m2Ctx.heroCtrl = buildM2HeroNodeShowcase({
    stepK: m2State.heroStepK,
    channel: m2State.heroChannel,
    glassCutaway: m2State.heroGlassCutaway,
    showPvcMagnet: m2State.heroShowPvcMag,
    showLabels: m2State.heroShowLabels,
    explode: m2State.heroExplode,
    magnetClosed: m2State.heroMagnetClosed,
    baseMats: m2Ctx.mats
  });
  m2Ctx.scene.add(m2Ctx.heroCtrl.group);
  if (m2Ctx.renderer) m2Ctx.renderer.shadowMap.needsUpdate = true;
  m2Ctx.needsRender = true;
  syncHeroHud();
}

export function enterM2HeroMode(enabled, instant = false) {
  m2State.heroMode = Boolean(enabled);
  if (m2Ctx.rootGroup) m2Ctx.rootGroup.visible = !m2State.heroMode;
  if (m2Ctx.dimGroup) m2Ctx.dimGroup.visible = !m2State.heroMode && m2State.showDims && m2State.activeCam === 'overview';
  if (m2Ctx.gridHelper) m2Ctx.gridHelper.visible = !m2State.heroMode;

  if (m2State.heroMode) {
    if (m2State.activeTab !== null) openM2Tab(null);
    if (m2Ctx.controls) m2Ctx.controls.minDistance = 8;
    rebuildM2HeroView();
    setM2CameraPreset('hero', instant);
  } else {
    m2State.heroAutoExplode = false;
    if (m2Ctx.heroCtrl) {
      m2Ctx.scene.remove(m2Ctx.heroCtrl.group);
      m2Ctx.heroCtrl.dispose();
      m2Ctx.heroCtrl = null;
    }
    if (m2Ctx.controls) m2Ctx.controls.minDistance = 16;
    syncHeroHud();
    if (m2Ctx.renderer) m2Ctx.renderer.shadowMap.needsUpdate = true;
    m2Ctx.needsRender = true;
  }
}

export function bindM2Controls(onTogglePostFx) {
  // Populate Single-Reed Hero 20-step E24 selector (1..20, alternating ODD / EVEN)
  const heroSel = document.getElementById('sel-hero-step');
  if (heroSel) {
    heroSel.innerHTML = E24_SPEC_20.map(
      (r) =>
        `<option value="${r.k}:ODD"${r.k === 10 ? ' selected' : ''}>k=${r.k} ODD · ${r.label}</option>` +
        `<option value="${r.k}:EVEN">k=${r.k} EVEN · ${r.label}</option>`
    ).join('');
    heroSel.addEventListener('change', (e) => {
      const [kStr, ch] = e.target.value.split(':');
      m2State.heroStepK = Number(kStr);
      m2State.heroChannel = ch;
      rebuildM2HeroView();
    });
  }

  // Hero Explode Slider & Auto-Explode Toggle
  document.getElementById('inp-hero-explode')?.addEventListener('input', (e) => {
    m2State.heroAutoExplode = false;
    m2State.heroExplode = parseInt(e.target.value, 10) / 100;
    if (m2Ctx.heroCtrl) m2Ctx.heroCtrl.updateExplode(m2State.heroExplode);
    syncHeroHud();
    m2Ctx.needsRender = true;
  });
  document.getElementById('btn-hero-auto')?.addEventListener('click', () => {
    m2State.heroAutoExplode = !m2State.heroAutoExplode;
    syncHeroHud();
    m2Ctx.needsRender = true;
  });
  document.getElementById('btn-hero-magnet')?.addEventListener('click', () => {
    m2State.heroMagnetClosed = !m2State.heroMagnetClosed;
    if (m2Ctx.heroCtrl) m2Ctx.heroCtrl.updateMagnet(m2State.heroMagnetClosed);
    syncHeroHud();
    m2Ctx.needsRender = true;
  });
  document.getElementById('btn-hero-glass')?.addEventListener('click', () => {
    m2State.heroGlassCutaway = !m2State.heroGlassCutaway;
    rebuildM2HeroView();
  });
  document.getElementById('btn-hero-pvc')?.addEventListener('click', () => {
    m2State.heroShowPvcMag = !m2State.heroShowPvcMag;
    if (m2Ctx.heroCtrl) m2Ctx.heroCtrl.setPvcMagnetVisible(m2State.heroShowPvcMag);
    syncHeroHud();
    m2Ctx.needsRender = true;
  });
  document.getElementById('btn-hero-labels')?.addEventListener('click', () => {
    m2State.heroShowLabels = !m2State.heroShowLabels;
    if (m2Ctx.heroCtrl) m2Ctx.heroCtrl.setLabelsVisible(m2State.heroShowLabels);
    syncHeroHud();
    m2Ctx.needsRender = true;
  });

  // Bottom Nav Tabs
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => openM2Tab(btn.dataset.tab));
  });

  // Telemetry chips open Sim tab
  document.querySelectorAll('[data-open-tab]').forEach((el) => {
    el.addEventListener('click', () => openM2Tab(el.dataset.openTab));
  });

  // DRC pill opens DRC tab
  document.getElementById('btn-drc-pill')?.addEventListener('click', () => {
    if (m2State.activeTab === 'drc') openM2Tab(null);
    else openM2Tab('drc');
  });

  // Sheet close button & grip handle tap
  document.getElementById('btn-close-sheet')?.addEventListener('click', () => openM2Tab(null));

  // Hide/show HUD chrome button
  document.getElementById('btn-hide-chrome')?.addEventListener('click', (e) => {
    m2State.chromeHidden = !m2State.chromeHidden;
    e.currentTarget.classList.toggle('is-active', !m2State.chromeHidden);
    document.getElementById('m-telemetry')?.classList.toggle('hidden', m2State.chromeHidden);
    document.getElementById('m-bottom-chrome')?.classList.toggle('hidden', m2State.chromeHidden);
    document.getElementById('hero-dock')?.classList.toggle('hidden', m2State.chromeHidden || !m2State.heroMode);
    if (m2State.chromeHidden) openM2Tab(null);
  });

  // Thumb-zone Camera Presets (seamlessly enters/exits Single-Reed Hero mode!)
  document.querySelectorAll('.cam-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cam = btn.dataset.cam;
      if (cam === 'hero') {
        enterM2HeroMode(true, false);
        return;
      }
      if (m2State.heroMode) enterM2HeroMode(false, false);
      setM2CameraPreset(cam, false);
      // On mobile portrait, tapping a camera preset collapses the sheet so user sees full 3D!
      if (window.innerWidth < 960 && m2State.activeTab !== null) {
        openM2Tab(null);
      }
    });
  });

  // Simulator controls
  document.getElementById('inp-float-mm')?.addEventListener('input', (e) => {
    m2State.simAuto = false;
    const btnAuto = document.getElementById('btn-sim-auto');
    if (btnAuto) btnAuto.textContent = 'Auto Sweep';
    m2State.floatY = parseFloat(e.target.value);
    updateM2FloatVisual(m2State.floatY);
    runM2SimStep();
  });

  document.getElementById('btn-sim-auto')?.addEventListener('click', (e) => {
    m2State.simAuto = !m2State.simAuto;
    e.currentTarget.textContent = m2State.simAuto ? 'Pause Sweep' : 'Auto Sweep';
    m2Ctx.needsRender = true;
  });

  const stepFloat = (dir) => {
    m2State.simAuto = false;
    const btnAuto = document.getElementById('btn-sim-auto');
    if (btnAuto) btnAuto.textContent = 'Auto Sweep';
    const layout = getM2Layout(m2State);
    const step = layout.effectiveResMm;
    const idx = Math.round((m2State.floatY - layout.firstNodeY) / step) + dir;
    const maxIdx = layout.totalNodes * 2 - 2;
    const clampedIdx = Math.max(0, Math.min(maxIdx, idx));
    m2State.floatY = +(layout.firstNodeY + clampedIdx * step).toFixed(2);
    updateM2FloatVisual(m2State.floatY);
    runM2SimStep();
  };
  document.getElementById('btn-step-half-up')?.addEventListener('click', () => stepFloat(1));
  document.getElementById('btn-step-half-dn')?.addEventListener('click', () => stepFloat(-1));

  document.getElementById('btn-fault-cycle')?.addEventListener('click', (e) => {
    const idx = M2_FAULT_MODES.findIndex((f) => f.id === m2State.faultMode);
    const next = M2_FAULT_MODES[(idx + 1) % M2_FAULT_MODES.length];
    m2State.faultMode = next.id;
    e.currentTarget.textContent = next.label;
    e.currentTarget.classList.toggle('is-active', next.id !== 'none');
    runM2SimStep();
  });

  // Options: 3-Tank Presets (1.0m / 1.2m / 2.0m / 3.0m)
  document.querySelectorAll('#grp-tanks button').forEach((btn) => {
    btn.addEventListener('click', () => {
      m2State.tankKey = btn.dataset.tank;
      document.querySelectorAll('#grp-tanks button').forEach((b) => b.classList.toggle('is-active', b === btn));
      fullM2RebuildAndSync();
      setM2CameraPreset(m2State.activeCam, false);
    });
  });

  // Options: AliExpress Nylon Spacer Stack Pitch (45 / 50 / 25 mm)
  document.querySelectorAll('#grp-pitch button').forEach((btn) => {
    btn.addEventListener('click', () => {
      m2State.pitchMode = btn.dataset.pmode;
      document.querySelectorAll('#grp-pitch button').forEach((b) => b.classList.toggle('is-active', b === btn));
      fullM2RebuildAndSync();
    });
  });

  // Options: M2 Brass Rod Stock Segment Length (500 mm vs 250 mm)
  document.querySelectorAll('#grp-rodseg button').forEach((btn) => {
    btn.addEventListener('click', () => {
      m2State.rodSegLen = Number(btn.dataset.rodseg);
      document.querySelectorAll('#grp-rodseg button').forEach((b) => b.classList.toggle('is-active', b === btn));
      fullM2RebuildAndSync();
    });
  });

  // Options: Controller & Shroud selects
  document.getElementById('sel-controller')?.addEventListener('change', (e) => {
    m2State.controller = e.target.value;
    fullM2RebuildAndSync();
  });
  document.getElementById('sel-shroud')?.addEventListener('change', (e) => {
    m2State.shroud = e.target.value;
    fullM2RebuildAndSync();
  });

  // Options: Pipe ID (17.0 nom / 16.5 min) & Coupler Length (8 / 10 mm)
  document.querySelectorAll('#grp-pipeid button').forEach((btn) => {
    btn.addEventListener('click', () => {
      m2State.pipeId = parseFloat(btn.dataset.pipeid);
      document.querySelectorAll('#grp-pipeid button').forEach((b) => b.classList.toggle('is-active', b === btn));
      fullM2RebuildAndSync();
    });
  });
  document.querySelectorAll('#grp-coupler button').forEach((btn) => {
    btn.addEventListener('click', () => {
      m2State.couplerLen = parseFloat(btn.dataset.clen);
      document.querySelectorAll('#grp-coupler button').forEach((b) => b.classList.toggle('is-active', b === btn));
      fullM2RebuildAndSync();
    });
  });

  // Options: Explode, Cutaway, Clip Y
  document.getElementById('inp-explode')?.addEventListener('input', (e) => {
    const v = parseInt(e.target.value, 10);
    m2State.explode = v / 100;
    const lbl = document.getElementById('val-explode');
    if (lbl) lbl.textContent = `${v}%`;
    rebuildM2Scene();
    syncM2ClipPlane();
    runM2SimStep();
  });

  document.getElementById('inp-cutaway')?.addEventListener('input', (e) => {
    m2State.cutawayDeg = parseInt(e.target.value, 10);
    const lbl = document.getElementById('val-cutaway');
    if (lbl) lbl.textContent = `${m2State.cutawayDeg}°`;
    rebuildM2Scene();
    runM2SimStep();
  });

  document.getElementById('inp-clipy')?.addEventListener('input', (e) => {
    m2State.clipYPct = parseInt(e.target.value, 10);
    syncM2ClipPlane();
  });

  // Options: Checkboxes
  document.getElementById('chk-spacers')?.addEventListener('change', (e) => {
    m2State.showNylonSpacers = e.target.checked;
    rebuildM2Scene();
    runM2SimStep();
  });
  document.getElementById('chk-pvc')?.addEventListener('change', (e) => {
    m2State.showPvc = e.target.checked;
    rebuildM2Scene();
    runM2SimStep();
  });
  document.getElementById('chk-water')?.addEventListener('change', (e) => {
    m2State.showWater = e.target.checked;
    updateM2FloatVisual(m2State.floatY);
  });
  document.getElementById('chk-flux')?.addEventListener('change', (e) => {
    m2State.showFlux = e.target.checked;
    updateM2FloatVisual(m2State.floatY);
  });
  document.getElementById('chk-dims')?.addEventListener('change', (e) => {
    m2State.showDims = e.target.checked;
    if (m2Ctx.dimGroup) m2Ctx.dimGroup.visible = m2State.showDims;
    m2Ctx.needsRender = true;
  });
  document.getElementById('chk-stub')?.addEventListener('change', (e) => {
    m2State.topStub = e.target.checked;
    fullM2RebuildAndSync();
  });
  document.getElementById('chk-postfx')?.addEventListener('change', (e) => {
    m2State.postFx = e.target.checked;
    if (onTogglePostFx) onTogglePostFx(m2State.postFx);
  });

  // Drawings Studio controls
  document.querySelectorAll('#grp-sheets button').forEach((btn) => {
    btn.addEventListener('click', () => {
      m2State.activeSheet = Number(btn.dataset.sheet);
      document.querySelectorAll('#grp-sheets button').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderM2DrawingPreview();
    });
  });

  document.getElementById('btn-dl-svg')?.addEventListener('click', () => {
    const svg = getM2DrawingSvg(m2State.activeSheet, m2State);
    m2DownloadBlob(svg, `m2_truss_sheet${m2State.activeSheet}_${m2RodLen()}mm.svg`, 'image/svg+xml');
  });
  document.getElementById('btn-dl-dxf')?.addEventListener('click', () => {
    m2DownloadBlob(buildM2SpacerDxf(m2State), `m2_truss_spacer_${m2State.discOd.toFixed(1)}mm.dxf`, 'application/dxf');
  });
  document.getElementById('btn-dl-csv')?.addEventListener('click', () => {
    m2DownloadBlob(buildM2E24Csv(m2State), `m2_e24_lut_${m2State.tankKey}_p${m2State.pitchMode}_${m2State.controller}.csv`, 'text/csv');
  });
  document.getElementById('btn-print-pdf')?.addEventListener('click', () => {
    const pc = document.getElementById('print-sheet-container');
    if (pc) {
      pc.innerHTML = getM2DrawingSvg(3, m2State);
      window.print();
    }
  });

  // STL Sliders & Watertight Binary Downloads
  document.getElementById('inp-disc-od')?.addEventListener('input', (e) => {
    m2State.discOd = parseFloat(e.target.value);
    const lbl = document.getElementById('val-disc-od');
    if (lbl) lbl.textContent = `${m2State.discOd.toFixed(1)} mm`;
    fullM2RebuildAndSync();
  });
  document.getElementById('inp-disc-bore')?.addEventListener('input', (e) => {
    m2State.discBore = parseFloat(e.target.value);
    const lbl = document.getElementById('val-disc-bore');
    if (lbl) lbl.textContent = `${m2State.discBore.toFixed(1)} mm`;
    fullM2RebuildAndSync();
  });

  document.getElementById('btn-dl-spacer-stl')?.addEventListener('click', () => {
    const mesh = buildM2SpacerDiscMeshData({ od: m2State.discOd, bore: m2State.discBore, pcd: M2.pcd, thick: M2.spacerThick });
    const buf = encodeM2BinaryStl(mesh, `3xM2 Spacer Disc OD${m2State.discOd.toFixed(1)} PCD9.5`);
    m2DownloadBlob(buf, `${mesh.name}.stl`, 'application/sla');
  });
  document.getElementById('btn-dl-collar-stl')?.addEventListener('click', () => {
    const mesh = buildM2TopEpoxyCollarMeshData({ pcd: M2.pcd, bore: m2State.discBore });
    const buf = encodeM2BinaryStl(mesh, `3xM2 Top-Cap Epoxy Potting Collar PCD9.5`);
    m2DownloadBlob(buf, `${mesh.name}.stl`, 'application/sla');
  });

  document.getElementById('btn-bom-csv')?.addEventListener('click', () => {
    m2DownloadBlob(buildM2BomCsv(m2State), `m2_truss_bom_${m2RodLen()}mm.csv`, 'text/csv');
  });

  // Initial UI render
  renderM2E24Table();
  runM2SimStep();
  renderM2DrcAndPrebuild();
  renderM2Bom();
  renderM2DrawingPreview();

  // Mobile-First Default: keep bottom sheet closed on mobile (< 960px) so 3D viewport is unobstructed;
  // promote right-docked Simulator panel open automatically on wide desktop screens (>= 960px)!
  if (window.innerWidth >= 960) {
    openM2Tab('sim');
  }
}
