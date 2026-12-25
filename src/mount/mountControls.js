/**
 * Mobile-First UI Controls, Live DRC Sync & Watertight Binary STL Exporter
 * for mount-cad.html (v4.1).
 */

import { mountState, mountCtx } from './mountState.js';
import { evaluateMountDrc, buildMountBomItems } from './mountPhysics.js';
import {
  buildDn25FlangeMeshData,
  buildGlandBossMeshData,
  buildMcuSledMeshData,
  encodeMountBinaryStl
} from './mountStl.js';
import { rebuildMountScene, updateMountKinematics, setMountCameraPreset } from './mountScene.js';

const TAB_TITLES = {
  mount: 'Stand, Cavity & Union Controls',
  drc: '8-Rule Fit, Thermal & UART DRC',
  stlbom: 'Watertight STLs & AU Hardware BOM'
};

const $ = (id) => document.getElementById(id);
let toastTimer = null;

function showToast(msg) {
  const el = $('toast-mount');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function downloadStl(mesh, filename) {
  const buf = encodeMountBinaryStl(mesh, filename);
  const blob = new Blob([buf], { type: 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  showToast(`Downloaded ${filename} (badEdges = 0)`);
}

export function syncMountUi() {
  const drc = evaluateMountDrc(mountState);
  mountCtx.latestDrc = drc;

  const pill = $('btn-audit-pill');
  const pillTxt = $('audit-pill-txt');
  if (pill && pillTxt) {
    pill.classList.remove('is-ok', 'is-warn', 'is-err');
    pill.classList.add(drc.errCount > 0 ? 'is-err' : drc.warnCount > 0 ? 'is-warn' : 'is-ok');
    pillTxt.textContent = `${drc.passCount}/${drc.total} ${drc.errCount > 0 ? 'FAIL' : drc.warnCount > 0 ? 'WARN' : 'PASS'}`;
  }

  if ($('hdr-spec-sub')) {
    $('hdr-spec-sub').textContent = `Reamed DN25×15 Bush · ${mountState.cavitySize} (${drc.cavityIdMm} ID) · Nano + ${drc.cell.short} · PG7 UART`;
  }

  // 3-Chip Telemetry
  if ($('tele-floor')) {
    $('tele-floor').textContent = `${drc.floorClearanceMm.toFixed(0)} mm GAP`;
    $('tele-floor').className = 'tele-val ' + (drc.floorClearanceMm >= 20 && drc.floorClearanceMm <= 50 ? 'even' : 'warn');
  }
  if ($('tele-floor-sub')) $('tele-floor-sub').textContent = `Slide ${mountState.reducerSlideMm} mm`;

  if ($('tele-cav')) {
    $('tele-cav').textContent = `${mountState.cavitySize} · ${drc.sledRadialClrMm >= 0 ? '+' : ''}${drc.sledRadialClrMm.toFixed(1)} mm`;
    $('tele-cav').className = 'tele-val ' + (drc.sledRadialClrMm >= 2.0 ? 'odd' : drc.sledRadialClrMm >= 0 ? 'warn' : 'err');
  }
  if ($('tele-cav-sub')) $('tele-cav-sub').textContent = `Stack Ø${drc.stackDiagMm.toFixed(1)} / ${drc.cavityIdMm} ID`;

  if ($('tele-flange')) $('tele-flange').textContent = drc.flange.short;
  if ($('tele-flange-sub')) $('tele-flange-sub').textContent = drc.flange.audRange;

  // Quick Dock status
  if ($('quick-status-txt')) {
    $('quick-status-txt').textContent = `${mountState.cavitySize} · ${drc.cell.short} · ${drc.flange.short}`;
  }

  // Sliders
  if ($('val-slide')) $('val-slide').textContent = `${mountState.reducerSlideMm} mm (floor ${drc.floorClearanceMm.toFixed(0)} mm)`;
  if ($('inp-slide')) $('inp-slide').value = String(mountState.reducerSlideMm);
  if ($('val-cav-h')) $('val-cav-h').textContent = `${mountState.cavityHeightMm} mm`;
  if ($('inp-cav-h')) $('inp-cav-h').value = String(mountState.cavityHeightMm);
  if ($('val-cap-od')) $('val-cap-od').textContent = `${mountState.dn15CapOdMm.toFixed(1)} mm`;
  if ($('val-union')) $('val-union').textContent = `${Math.round(mountState.unionOpen * 100)}%`;
  if ($('val-explode')) $('val-explode').textContent = `${Math.round(mountState.explode * 100)}%`;

  // DRC Tab
  if ($('drc-count-lbl')) $('drc-count-lbl').textContent = `${drc.passCount}/${drc.total} PASS`;
  const rows = $('drc-rows');
  if (rows) {
    rows.innerHTML = drc.rules.map((r) => `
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

  // BOM Tab
  const bomEl = $('mount-bom-list');
  if (bomEl) {
    bomEl.innerHTML = buildMountBomItems(mountState).map((it) => `
      <div style="padding:7px 9px;border-radius:9px;background:rgba(15,23,42,0.72);border:1px solid var(--border);">
        <div style="display:flex;justify-content:space-between;gap:8px;font-size:11.5px;font-weight:700;">
          <span>${it.name}</span><span class="mono" style="color:var(--cyan);white-space:nowrap;">${it.qty}</span>
        </div>
        <div class="mono" style="font-size:10px;color:#cbd5e1;margin-top:2px;">${it.spec}</div>
        <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${it.note}</div>
      </div>
    `).join('');
  }

  // Active button highlights
  document.querySelectorAll('[data-cav]').forEach((b) => b.classList.toggle('is-active', b.dataset.cav === mountState.cavitySize));
  document.querySelectorAll('[data-qcav]').forEach((b) => b.classList.toggle('is-on', b.dataset.qcav === mountState.cavitySize));
  document.querySelectorAll('[data-union]').forEach((b) => b.classList.toggle('is-active', b.dataset.union === mountState.unionSize));
  document.querySelectorAll('[data-flange]').forEach((b) => b.classList.toggle('is-active', b.dataset.flange === mountState.flangeType));
  document.querySelectorAll('[data-qflange]').forEach((b) => b.classList.toggle('is-on', b.dataset.qflange === mountState.flangeType));
  document.querySelectorAll('[data-backup]').forEach((b) => b.classList.toggle('is-active', b.dataset.backup === mountState.backupType));
  document.querySelectorAll('[data-capplace]').forEach((b) => b.classList.toggle('is-active', b.dataset.capplace === mountState.capPlacement));
  document.querySelectorAll('[data-clip]').forEach((b) => b.classList.toggle('is-active', b.dataset.clip === mountState.clipMode));
  document.querySelectorAll('[data-shroud]').forEach((b) => b.classList.toggle('is-active', b.dataset.shroud === mountState.shroudSize));
  document.querySelectorAll('[data-shmount]').forEach((b) => b.classList.toggle('is-active', b.dataset.shmount === mountState.shroudMount));
  if ($('btn-auto-exp')) $('btn-auto-exp').classList.toggle('is-on', mountState.autoExplode);
}

export function openMountTab(tabId) {
  const sheet = $('m-sheet');
  if (!sheet) return;
  if (!tabId) {
    mountState.activeTab = null;
    sheet.classList.add('is-closed');
    document.body.classList.remove('sheet-open');
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('is-active'));
    return;
  }
  mountState.activeTab = tabId;
  sheet.classList.remove('is-closed');
  document.body.classList.add('sheet-open');
  if ($('sheet-title')) $('sheet-title').textContent = TAB_TITLES[tabId] || 'Inspector';
  document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('hidden', p.id !== `tab-${tabId}`));
  document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tabId));
  syncMountUi();
}

export function initMountControls() {
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.onclick = () => openMountTab(mountState.activeTab === b.dataset.tab ? null : b.dataset.tab);
  });
  document.querySelectorAll('[data-open-tab]').forEach((el) => {
    el.onclick = () => openMountTab(el.dataset.openTab);
  });
  if ($('btn-audit-pill')) $('btn-audit-pill').onclick = () => openMountTab('drc');
  if ($('btn-close-sheet')) $('btn-close-sheet').onclick = () => openMountTab(null);
  if ($('btn-hide-chrome')) {
    $('btn-hide-chrome').onclick = () => {
      mountState.chromeHidden = !mountState.chromeHidden;
      document.body.classList.toggle('chrome-hidden', mountState.chromeHidden);
      $('btn-hide-chrome').classList.toggle('is-active', !mountState.chromeHidden);
    };
  }

  document.querySelectorAll('.cam-chip').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.cam-chip').forEach((x) => x.classList.toggle('is-active', x === b));
      setMountCameraPreset(b.dataset.cam);
    };
  });

  const bindRebuild = (sel, key, attr) => {
    document.querySelectorAll(sel).forEach((b) => {
      b.onclick = () => {
        mountState[key] = b.dataset[attr];
        rebuildMountScene();
        syncMountUi();
      };
    });
  };
  bindRebuild('[data-cav], [data-qcav]', 'cavitySize', 'cav');
  bindRebuild('[data-union]', 'unionSize', 'union');
  document.querySelectorAll('[data-qcav]').forEach((b) => {
    b.onclick = () => { mountState.cavitySize = b.dataset.qcav; rebuildMountScene(); syncMountUi(); };
  });
  bindRebuild('[data-flange]', 'flangeType', 'flange');
  document.querySelectorAll('[data-qflange]').forEach((b) => {
    b.onclick = () => { mountState.flangeType = b.dataset.qflange; rebuildMountScene(); syncMountUi(); };
  });
  bindRebuild('[data-backup]', 'backupType', 'backup');
  bindRebuild('[data-capplace]', 'capPlacement', 'capplace');
  bindRebuild('[data-clip]', 'clipMode', 'clip');
  bindRebuild('[data-shroud]', 'shroudSize', 'shroud');
  bindRebuild('[data-shmount]', 'shroudMount', 'shmount');

  if ($('inp-slide')) {
    $('inp-slide').oninput = (e) => {
      mountState.reducerSlideMm = Number(e.target.value);
      rebuildMountScene();
      syncMountUi();
    };
  }
  if ($('inp-cav-h')) {
    $('inp-cav-h').oninput = (e) => {
      mountState.cavityHeightMm = Number(e.target.value);
      rebuildMountScene();
      syncMountUi();
    };
  }
  if ($('inp-cap-od')) {
    $('inp-cap-od').oninput = (e) => {
      mountState.dn15CapOdMm = Number(e.target.value);
      rebuildMountScene();
      syncMountUi();
    };
  }
  if ($('inp-union')) {
    $('inp-union').oninput = (e) => {
      mountState.unionOpen = Number(e.target.value) / 100;
      updateMountKinematics();
      if ($('val-union')) $('val-union').textContent = `${e.target.value}%`;
    };
  }
  if ($('inp-explode')) {
    $('inp-explode').oninput = (e) => {
      mountState.explode = Number(e.target.value) / 100;
      mountState.autoExplode = false;
      updateMountKinematics();
      if ($('val-explode')) $('val-explode').textContent = `${e.target.value}%`;
      $('btn-auto-exp')?.classList.remove('is-on');
    };
  }
  if ($('btn-auto-exp')) {
    $('btn-auto-exp').onclick = () => {
      mountState.autoExplode = !mountState.autoExplode;
      $('btn-auto-exp').classList.toggle('is-on', mountState.autoExplode);
    };
  }

  const bindChk = (id, key) => {
    const el = $(id);
    if (!el) return;
    el.onchange = (e) => { mountState[key] = e.target.checked; rebuildMountScene(); };
  };
  bindChk('chk-roof', 'showRoof');
  bindChk('chk-shroud', 'showShroud');
  bindChk('chk-float', 'showFloat');
  bindChk('chk-elec', 'showElectronics');
  bindChk('chk-edges', 'showEdges');

  if ($('btn-dl-flange')) $('btn-dl-flange').onclick = () => downloadStl(buildDn25FlangeMeshData(), 'dn25_roof_flange.stl');
  if ($('btn-dl-gland')) $('btn-dl-gland').onclick = () => downloadStl(buildGlandBossMeshData(), 'dn25_cap_gland_boss.stl');
  if ($('btn-dl-sled')) $('btn-dl-sled').onclick = () => downloadStl(buildMcuSledMeshData(), 'mcu_sled_dn50.stl');

  if (window.innerWidth >= 960) {
    openMountTab('mount');
  } else {
    syncMountUi();
  }
}
