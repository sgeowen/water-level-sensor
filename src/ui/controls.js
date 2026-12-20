import * as THREE from 'three';
import { state, sim, ctx, getTank } from '../state/appState.js';
import { applyCameraPreset, flyCamera, triggerBeacon } from '../three/camera.js';
import { ensurePostProcessing } from '../three/postfx.js';
import { rebuildAll, refreshSimulationAndHud, refreshDrcAndVisuals, updateClippingPlanes } from '../scene/rebuild.js';
import { buildDrawingSvg, generateDxfForSheet, generateCutListCsv } from '../drawings/drawingsStudio.js';
import { BOM_STORAGE_KEY, getBomItems, generateBomCsv } from '../bom/bomTracker.js';
import { PRINTABLE_PARTS, encodeBinaryStl, verifyMeshManifold } from '../scene/stlExporter.js';

const FAULT_ORDER = ['none', 'vdd_sag', 'res_skew', 'power_cycle_dz', 'open_gnd'];
const FAULT_LABELS = {
  none: 'Fault: None',
  vdd_sag: 'Fault: VDD 3.05V',
  res_skew: 'Fault: ±Tol Skew',
  power_cycle_dz: 'Fault: Power Cycle',
  open_gnd: 'Fault: Open GND'
};

function downloadFile(content, filename, mime = 'application/octet-stream') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let bomChecked = {};
try {
  bomChecked = JSON.parse(localStorage.getItem(BOM_STORAGE_KEY) || '{}') || {};
} catch (_) {
  bomChecked = {};
}

export function renderBomModal() {
  const items = getBomItems(state.tankKey, state.bomScope);
  const done = items.filter((it) => !!bomChecked[it.id]).length;
  const pct = Math.round((done / items.length) * 100);

  const pill = document.getElementById('bom-pill-count');
  if (pill) pill.textContent = `${done}/${items.length}`;
  const progTxt = document.getElementById('bom-progress-text');
  if (progTxt) progTxt.textContent = `${done} / ${items.length} (${pct}%)`;
  const progBar = document.getElementById('bom-progress-bar');
  if (progBar) progBar.style.width = `${pct}%`;

  const scopeTitle = document.getElementById('bom-scope-title');
  if (scopeTitle) {
    scopeTitle.textContent = state.bomScope === 'all' ? 'Consolidated 3-Tank Build' : `${getTank().label} Only`;
  }
  const scopeBtn = document.getElementById('btn-bom-scope');
  if (scopeBtn) {
    scopeBtn.textContent = state.bomScope === 'all' ? 'Switch to Single Tank' : 'Switch to 3-Tank Total';
  }

  const listEl = document.getElementById('bom-list');
  if (!listEl) return;
  const q = (document.getElementById('bom-search')?.value || '').trim().toLowerCase();
  const filtered = items.filter(
    (it) => !q || it.name.toLowerCase().includes(q) || it.spec.toLowerCase().includes(q) || it.cat.toLowerCase().includes(q) || it.source.toLowerCase().includes(q)
  );
  listEl.innerHTML = '';

  filtered.forEach((it) => {
    const isDone = !!bomChecked[it.id];
    const row = document.createElement('div');
    row.className = isDone ? 'bom-row is-done' : 'bom-row';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = isDone;
    cb.className = 'bom-row-cb';
    cb.addEventListener('click', (e) => e.stopPropagation());
    cb.addEventListener('change', () => {
      bomChecked[it.id] = cb.checked;
      try { localStorage.setItem(BOM_STORAGE_KEY, JSON.stringify(bomChecked)); } catch (_) {}
      renderBomModal();
    });

    const body = document.createElement('div');
    body.className = 'bom-row-body';
    body.innerHTML = `
      <div class="bom-row-top">
        <span class="bom-row-name">${it.name}</span>
        <span class="bom-qty-badge">${it.qty} ${it.unit}</span>
      </div>
      <div class="bom-row-spec">${it.spec}</div>
      <div class="bom-row-meta"><span>${it.cat}</span><span>Source: ${it.source}</span><span>Click to focus 3D beacon</span></div>
    `;
    row.addEventListener('click', () => {
      document.getElementById('modal-bom')?.classList.add('hidden');
      flyCamera(
        new THREE.Vector3(it.focus[0] + 72, it.focus[1] + 28, it.focus[2] + 96),
        new THREE.Vector3(it.focus[0], it.focus[1], it.focus[2])
      );
      triggerBeacon(it.focus);
    });
    row.append(cb, body);
    listEl.appendChild(row);
  });
}

export function renderDrawingsSheet() {
  const host = document.getElementById('drawing-svg-host');
  if (!host) return;
  host.innerHTML = buildDrawingSvg(state.activeSheet, {
    tankKey: state.tankKey,
    washerOd: state.washerOd,
    washerBore: state.washerBore
  });
  document.querySelectorAll('[data-sheet]').forEach((b) => {
    b.classList.toggle('is-active', Number(b.dataset.sheet) === state.activeSheet);
  });
}

export function renderStlCards() {
  const grid = document.getElementById('stl-cards-grid');
  if (!grid) return;
  grid.innerHTML = '';
  PRINTABLE_PARTS.forEach((part) => {
    const card = document.createElement('div');
    card.className = 'stl-card';
    const dimsText = part.id === 'washer'
      ? `Ø${state.washerOd.toFixed(1)} × 2.0 mm · Bore Ø${state.washerBore.toFixed(1)}`
      : part.dims;
    card.innerHTML = `
      <h3>${part.name}</h3>
      <div class="stl-meta">${dimsText} · ${part.qty3Tank}</div>
      <div class="stl-desc">${part.desc}</div>
      <button type="button" class="mini-btn primary">Download ${part.file}</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      const data = part.build({ od: state.washerOd, bore: state.washerBore });
      const check = verifyMeshManifold(data.verts, data.faces);
      if (check.badEdges !== 0) {
        console.error('Manifold assertion failed:', part.id, check);
        return;
      }
      const buf = encodeBinaryStl(data.verts, data.faces, `${part.name} (${dimsText})`);
      const fname = part.id === 'washer' ? `centering_washer_${state.washerOd.toFixed(1)}mm.stl` : part.file;
      downloadFile(buf, fname, 'application/octet-stream');
    });
    grid.appendChild(card);
  });
}

export function selectTankPreset(key) {
  state.tankKey = key;
  const tk = getTank();
  document.querySelectorAll('.preset-pill').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tank === key);
  });

  // Update float slider range & set to ~42% node cleanly
  const slider = document.getElementById('inp-float-level');
  if (slider) {
    slider.max = String(Math.round(tk.rodLen));
    const midStep = Math.round(tk.nodes * 0.45);
    sim.levelMm = tk.firstNodeY + (midStep - 1) * tk.pitch;
    sim.lastValidStep = midStep;
    sim.closedNodes = [midStep];
    slider.value = String(Math.round(sim.levelMm));
  }

  rebuildAll();
  renderBomModal();
  if (!document.getElementById('modal-drawings')?.classList.contains('hidden')) renderDrawingsSheet();
  applyCameraPreset(state.activeCam === 'overview' ? 'overview' : state.activeCam);
}

function closeAllModals() {
  ['modal-drawings', 'modal-stls', 'modal-bom'].forEach((id) => {
    document.getElementById(id)?.classList.add('hidden');
  });
}

export function bindUI() {
  // Tank Preset Pills
  document.querySelectorAll('.preset-pill').forEach((btn) => {
    btn.addEventListener('click', () => selectTankPreset(btn.dataset.tank));
  });

  // Camera Presets
  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyCameraPreset(btn.dataset.cam));
  });

  // Topbar Buttons
  document.getElementById('btn-clash-pill')?.addEventListener('click', () => {
    const firstIssue = ctx.drcResult?.checks.find((c) => c.status !== 'ok') || ctx.drcResult?.checks[0];
    if (firstIssue) {
      flyCamera(
        new THREE.Vector3(firstIssue.focus[0] + 62, firstIssue.focus[1] + 24, firstIssue.focus[2] + 88),
        new THREE.Vector3(...firstIssue.focus)
      );
      triggerBeacon(firstIssue.focus);
    }
  });

  document.getElementById('btn-toggle-sim')?.addEventListener('click', (e) => {
    state.showSimCard = !state.showSimCard;
    e.currentTarget.classList.toggle('is-active', state.showSimCard);
    document.getElementById('sim-hud-card')?.classList.toggle('hidden', !state.showSimCard);
  });

  document.getElementById('btn-open-drawings')?.addEventListener('click', () => {
    closeAllModals();
    renderDrawingsSheet();
    document.getElementById('modal-drawings')?.classList.remove('hidden');
  });

  document.getElementById('btn-open-stls')?.addEventListener('click', () => {
    closeAllModals();
    renderStlCards();
    document.getElementById('modal-stls')?.classList.remove('hidden');
  });

  document.getElementById('btn-open-bom')?.addEventListener('click', () => {
    closeAllModals();
    renderBomModal();
    document.getElementById('modal-bom')?.classList.remove('hidden');
  });

  document.getElementById('btn-toggle-dims')?.addEventListener('click', (e) => {
    state.showDims = !state.showDims;
    e.currentTarget.classList.toggle('is-active', state.showDims);
    rebuildAll();
  });

  document.getElementById('btn-toggle-ui')?.addEventListener('click', (e) => {
    state.showUi = !state.showUi;
    e.currentTarget.classList.toggle('is-active', state.showUi);
    e.currentTarget.textContent = state.showUi ? 'Hide UI' : 'Show UI';
    document.getElementById('details-hud')?.classList.toggle('hidden', !state.showUi);
    document.getElementById('inspector-dock')?.classList.toggle('hidden', !state.showUi);
  });

  // Simulator Controls
  document.getElementById('inp-float-level')?.addEventListener('input', (e) => {
    sim.autoPlay = false;
    const playBtn = document.getElementById('btn-sim-play');
    if (playBtn) playBtn.textContent = 'Auto Cycle';
    sim.levelMm = Number(e.target.value);
    refreshSimulationAndHud();
  });

  document.getElementById('btn-sim-play')?.addEventListener('click', (e) => {
    sim.autoPlay = !sim.autoPlay;
    e.currentTarget.textContent = sim.autoPlay ? 'Pause' : 'Auto Cycle';
  });

  const stepNode = (delta) => {
    const tk = getTank();
    sim.autoPlay = false;
    const curK = Math.max(1, Math.min(tk.nodes, (sim.lastValidStep || 1) + delta));
    sim.levelMm = tk.firstNodeY + (curK - 1) * tk.pitch;
    const slider = document.getElementById('inp-float-level');
    if (slider) slider.value = String(Math.round(sim.levelMm));
    refreshSimulationAndHud();
  };
  document.getElementById('btn-sim-step-up')?.addEventListener('click', () => stepNode(1));
  document.getElementById('btn-sim-step-dn')?.addEventListener('click', () => stepNode(-1));

  document.getElementById('btn-sim-fault')?.addEventListener('click', (e) => {
    const idx = (FAULT_ORDER.indexOf(sim.faultMode) + 1) % FAULT_ORDER.length;
    sim.faultMode = FAULT_ORDER[idx];
    e.currentTarget.textContent = FAULT_LABELS[sim.faultMode];
    e.currentTarget.classList.toggle('is-active', sim.faultMode !== 'none');
    refreshSimulationAndHud();
  });

  // Inspector Sliders & Toggles
  document.getElementById('inp-explode')?.addEventListener('input', (e) => {
    state.explodePct = Number(e.target.value);
    document.getElementById('val-explode').textContent = `${state.explodePct}%`;
    rebuildAll();
  });
  document.getElementById('inp-cutaway')?.addEventListener('input', (e) => {
    state.cutawayDeg = Number(e.target.value);
    document.getElementById('val-cutaway').textContent = `${state.cutawayDeg}°`;
    rebuildAll();
  });
  document.getElementById('inp-hexrot')?.addEventListener('input', (e) => {
    state.hexRotDeg = Number(e.target.value);
    document.getElementById('val-hexrot').textContent = `${state.hexRotDeg}°`;
    rebuildAll();
  });
  document.getElementById('inp-lid')?.addEventListener('input', (e) => {
    const pct = Number(e.target.value);
    state.lidOpacity = pct / 100;
    document.getElementById('val-lid').textContent = `${pct}%`;
    if (ctx.mats?.ip65Lid) {
      ctx.mats.ip65Lid.opacity = state.lidOpacity;
      ctx.mats.ip65Lid.visible = state.lidOpacity > 0.02;
      ctx.needsRender = true;
    }
  });

  const bindChk = (id, key, after = rebuildAll) => {
    document.getElementById(id)?.addEventListener('change', (e) => {
      state[key] = e.target.checked;
      after();
    });
  };
  bindChk('chk-pvc', 'showPvc');
  bindChk('chk-water', 'showWater');
  bindChk('chk-flux', 'showFlux', refreshSimulationAndHud);
  bindChk('chk-jigs', 'showJigs');
  bindChk('chk-shroud', 'showShroud');
  document.getElementById('chk-postfx')?.addEventListener('change', (e) => {
    state.postFxOn = e.target.checked;
    if (state.postFxOn) ensurePostProcessing();
    ctx.needsRender = true;
  });

  // Clipping Planes
  document.getElementById('inp-clipy')?.addEventListener('input', (e) => {
    state.clipYPct = Number(e.target.value);
    const tk = getTank();
    document.getElementById('val-clipy').textContent = state.clipYPct >= 100 ? 'OFF' : `${Math.round((state.clipYPct / 100) * tk.rodLen)} mm`;
    updateClippingPlanes();
  });
  document.getElementById('inp-clipx')?.addEventListener('input', (e) => {
    state.clipXPct = Number(e.target.value);
    document.getElementById('val-clipx').textContent = state.clipXPct >= 100 ? 'OFF' : `${Math.round((state.clipXPct / 100) * 65)} mm`;
    updateClippingPlanes();
  });
  document.getElementById('btn-clip-coupler')?.addEventListener('click', () => {
    const tk = getTank();
    const pct = Math.min(99, Math.max(1, Math.round(((500 - (-29)) / (tk.rodLen + 260 + 29)) * 100)));
    state.clipYPct = pct;
    const el = document.getElementById('inp-clipy');
    if (el) el.value = String(pct);
    document.getElementById('val-clipy').textContent = '500 mm';
    updateClippingPlanes();
    applyCameraPreset('coupler');
  });
  document.getElementById('btn-clip-reset')?.addEventListener('click', () => {
    state.clipYPct = 100;
    state.clipXPct = 100;
    ['inp-clipy', 'inp-clipx'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = '100'; });
    document.getElementById('val-clipy').textContent = 'OFF';
    document.getElementById('val-clipx').textContent = 'OFF';
    updateClippingPlanes();
  });

  // Electrical Sliders
  document.getElementById('inp-vdd')?.addEventListener('input', (e) => {
    state.vdd = Number(e.target.value);
    document.getElementById('val-vdd').textContent = `${state.vdd.toFixed(2)} V`;
    refreshSimulationAndHud();
  });
  document.getElementById('inp-tol')?.addEventListener('input', (e) => {
    state.resTolPct = Number(e.target.value);
    document.getElementById('val-tol').textContent = `±${state.resTolPct.toFixed(1)}%`;
    refreshDrcAndVisuals();
    refreshSimulationAndHud();
  });

  // Drawings Studio Modal Actions
  document.querySelectorAll('[data-sheet]').forEach((b) => {
    b.addEventListener('click', () => {
      state.activeSheet = Number(b.dataset.sheet);
      renderDrawingsSheet();
    });
  });
  document.getElementById('btn-dl-svg')?.addEventListener('click', () => {
    const svg = buildDrawingSvg(state.activeSheet, { tankKey: state.tankKey, washerOd: state.washerOd, washerBore: state.washerBore });
    downloadFile(svg, `water_sensor_${state.tankKey}_sheet${state.activeSheet}.svg`, 'image/svg+xml');
  });
  document.getElementById('btn-dl-dxf')?.addEventListener('click', () => {
    const dxf = generateDxfForSheet(state.activeSheet, { tankKey: state.tankKey, washerOd: state.washerOd, washerBore: state.washerBore });
    downloadFile(dxf, `water_sensor_${state.tankKey}_sheet${state.activeSheet}.dxf`, 'application/dxf');
  });
  document.getElementById('btn-dl-csv')?.addEventListener('click', () => {
    downloadFile(generateCutListCsv(state.tankKey), `water_sensor_${state.tankKey}_cutlist_and_nodes.csv`, 'text/csv');
  });
  document.getElementById('btn-print-pdf')?.addEventListener('click', () => {
    const host = document.getElementById('print-sheet-container');
    if (host) {
      host.innerHTML = buildDrawingSvg(state.activeSheet, { tankKey: state.tankKey, washerOd: state.washerOd, washerBore: state.washerBore });
      window.print();
    }
  });
  document.getElementById('btn-close-drawings')?.addEventListener('click', closeAllModals);

  // STL Modal Controls
  document.getElementById('inp-stl-wod')?.addEventListener('input', (e) => {
    state.washerOd = Number(e.target.value);
    document.getElementById('val-stl-wod').textContent = `${state.washerOd.toFixed(1)} mm`;
    renderStlCards();
    rebuildAll();
  });
  document.getElementById('inp-stl-wbore')?.addEventListener('input', (e) => {
    state.washerBore = Number(e.target.value);
    document.getElementById('val-stl-wbore').textContent = `${state.washerBore.toFixed(1)} mm`;
    renderStlCards();
    rebuildAll();
  });
  document.getElementById('btn-close-stls')?.addEventListener('click', closeAllModals);

  // BOM Modal Controls
  document.getElementById('bom-search')?.addEventListener('input', renderBomModal);
  document.getElementById('btn-bom-scope')?.addEventListener('click', () => {
    state.bomScope = state.bomScope === 'all' ? 'single' : 'all';
    renderBomModal();
  });
  document.getElementById('btn-bom-csv')?.addEventListener('click', () => {
    downloadFile(generateBomCsv(state.tankKey, state.bomScope), `water_sensor_bom_${state.bomScope}.csv`, 'text/csv');
  });
  document.getElementById('btn-close-bom')?.addEventListener('click', closeAllModals);

  // Click backdrop to close modals
  ['modal-drawings', 'modal-stls', 'modal-bom'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', (e) => {
      if (e.target.id === id) closeAllModals();
    });
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    ctx.keysHeld.add(k);
    if (k === 'escape') closeAllModals();
    else if (k === '1') selectTankPreset('1.2m');
    else if (k === '2') selectTankPreset('2.0m');
    else if (k === '3') selectTankPreset('3.0m');
    else if (k === 'f') document.getElementById('btn-toggle-sim')?.click();
    else if (k === 'd') document.getElementById('btn-open-drawings')?.click();
    else if (k === 'b') document.getElementById('btn-open-bom')?.click();
    else if (k === 'p') { const cb = document.getElementById('chk-postfx'); if (cb) { cb.checked = !cb.checked; cb.dispatchEvent(new Event('change')); } }
    else if (k === 'j') applyCameraPreset('jigs');
  });
  window.addEventListener('keyup', (e) => ctx.keysHeld.delete(e.key.toLowerCase()));
}
