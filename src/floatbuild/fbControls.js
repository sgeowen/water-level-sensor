/**
 * Mobile-First UI Controllers, Live 2D SVG Cross-Section Renderer,
 * 6-Option Comparison Matrix & AU Bunnings/Holman BOM for float-build-cad.html (v4.3).
 */

import { fbState, fbCtx } from './fbState.js';
import { FB_OPTIONS, evaluateFloatBuild, buildFloatBuildBom } from './fbPhysics.js';
import { renderFloatCrossSectionSvg } from './fbCrossSection.js';
import { rebuildFloatBuildScene, updateFloatBuildKinematics, setFloatBuildCameraPreset } from './fbScene.js';

const TAB_TITLES = {
  section: '2D Cross-Section & Casing Controls',
  options: 'All 6 Float Casing Options Considered',
  bom: 'AU Bunnings / Holman BOM & Glue Notes'
};

const $ = (id) => document.getElementById(id);

export function syncFloatBuildUi(evIn = null) {
  const ev = evIn || evaluateFloatBuild(fbState);
  fbCtx.latestEval = ev;
  const { opt } = ev;

  const pill = $('btn-verdict-pill');
  const pillTxt = $('verdict-pill-txt');
  if (pill && pillTxt) {
    pill.classList.remove('is-ok', 'is-warn', 'is-err');
    pill.classList.add(ev.overallOk ? 'is-ok' : opt.verdict === 'warn' ? 'is-warn' : 'is-err');
    pillTxt.textContent = ev.overallOk ? 'PASS · FLOATS' : opt.verdictLabel;
  }

  if ($('hdr-spec-sub')) {
    $('hdr-spec-sub').textContent = `${opt.name} · ${opt.standards}`;
  }

  // 3-Chip Telemetry
  if ($('tele-lift')) {
    $('tele-lift').textContent = `${ev.netBuoyancyG >= 0 ? '+' : ''}${ev.netBuoyancyG.toFixed(1)} g · ${ev.floats ? 'FLOATS' : 'SINKS!'}`;
    $('tele-lift').className = 'tele-val ' + (ev.floats ? 'even' : 'err');
  }
  if ($('tele-lift-sub')) $('tele-lift-sub').textContent = `${ev.draftPct.toFixed(0)}% draft · ${ev.vSealedAirCm3.toFixed(0)} cm³ air`;

  if ($('tele-od')) {
    $('tele-od').textContent = `Ø${opt.maxCollarOd} mm MAX`;
    $('tele-od').className = 'tele-val ' + (ev.shroudFits ? 'odd' : 'err');
  }
  if ($('tele-od-sub')) {
    $('tele-od-sub').textContent = ev.shroudRadialClrMm !== null
      ? `DN${fbState.shroud}: ${ev.shroudRadialClrMm >= 0 ? '+' : ''}${ev.shroudRadialClrMm.toFixed(1)} mm/side`
      : 'No outer shroud';
  }

  if ($('tele-fit')) {
    $('tele-fit').textContent = opt.concentric ? (ev.nestGapMm > 0 ? `+${ev.nestGapMm} mm NEST` : 'SAME STD') : 'ECCENTRIC!';
    $('tele-fit').className = 'tele-val ' + (opt.concentric ? 'brass' : 'err');
  }
  if ($('tele-fit-sub')) $('tele-fit-sub').textContent = opt.estCostAud;

  if ($('quick-status-txt')) {
    $('quick-status-txt').textContent = `${opt.shortName} · ${ev.lengthMm}mm · ${ev.netBuoyancyG >= 0 ? '+' : ''}${ev.netBuoyancyG.toFixed(0)}g`;
  }

  // Cross-Section SVG + Sliders
  const svgHost = $('fb-svg-host');
  if (svgHost) svgHost.innerHTML = renderFloatCrossSectionSvg(ev, fbState);

  if ($('val-len')) $('val-len').textContent = `${ev.lengthMm} mm (total ${Math.round(ev.totalHeightMm)} mm)`;
  if ($('inp-len')) {
    $('inp-len').min = String(opt.minLen);
    $('inp-len').max = String(opt.maxLen);
    $('inp-len').value = String(ev.lengthMm);
  }
  if ($('val-explode')) $('val-explode').textContent = `${Math.round(fbState.explode * 100)}%`;
  if ($('fb-assembly-note')) $('fb-assembly-note').textContent = opt.assemblyNote;

  // All 6 Options Comparison Cards
  const optList = $('fb-options-list');
  if (optList) {
    const ordered = Object.values(FB_OPTIONS).sort((a, b) => a.order - b.order);
    optList.innerHTML = ordered.map((o) => {
      const e2 = evaluateFloatBuild({ optionId: o.id, lengthMm: o.defaultLen, shroud: fbState.shroud });
      const active = o.id === fbState.optionId;
      const cls = o.verdict === 'ok' ? 'is-ok' : o.verdict === 'warn' ? 'is-warn' : 'is-err';
      return `
        <button type="button" class="opt-card ${cls}${active ? ' is-selected' : ''}" data-pick-opt="${o.id}">
          <div class="opt-top">
            <span class="opt-name">${o.order}. ${o.name}</span>
            <span class="opt-badge">${o.verdictLabel}</span>
          </div>
          <div class="mono opt-metrics">
            Lift ${e2.netBuoyancyG >= 0 ? '+' : ''}${e2.netBuoyancyG.toFixed(0)}g · Max Ø${o.maxCollarOd}mm · ${o.estCostAud}
          </div>
          <div class="opt-desc">${o.pros[0]}</div>
          ${o.cons[0] ? `<div class="opt-con">⚠ ${o.cons[0]}</div>` : ''}
        </button>
      `;
    }).join('');
    optList.querySelectorAll('[data-pick-opt]').forEach((btn) => {
      btn.onclick = () => selectOption(btn.dataset.pickOpt);
    });
  }

  // BOM List
  const bomEl = $('fb-bom-list');
  if (bomEl) {
    bomEl.innerHTML = buildFloatBuildBom(ev).map((it) => `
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
  document.querySelectorAll('[data-qopt]').forEach((b) => b.classList.toggle('is-on', b.dataset.qopt === fbState.optionId));
  document.querySelectorAll('[data-cut]').forEach((b) => b.classList.toggle('is-active', b.dataset.cut === fbState.cutMode));
  document.querySelectorAll('[data-shroud]').forEach((b) => b.classList.toggle('is-active', b.dataset.shroud === fbState.shroud));
  if ($('btn-auto-exp')) $('btn-auto-exp').classList.toggle('is-on', fbState.autoExplode);
}

function selectOption(optionId) {
  const opt = FB_OPTIONS[optionId] || FB_OPTIONS.dwv50_hybrid;
  fbState.optionId = opt.id;
  fbState.lengthMm = opt.defaultLen;
  const ev = rebuildFloatBuildScene();
  syncFloatBuildUi(ev);
}

export function openFloatBuildTab(tabId) {
  const sheet = $('m-sheet');
  if (!sheet) return;
  if (!tabId) {
    fbState.activeTab = null;
    sheet.classList.add('is-closed');
    document.body.classList.remove('sheet-open');
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('is-active'));
    return;
  }
  fbState.activeTab = tabId;
  sheet.classList.remove('is-closed');
  document.body.classList.add('sheet-open');
  if ($('sheet-title')) $('sheet-title').textContent = TAB_TITLES[tabId] || 'Inspector';
  document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('hidden', p.id !== `tab-${tabId}`));
  document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tabId));
  syncFloatBuildUi();
}

export function initFloatBuildControls() {
  document.querySelectorAll('.nav-tab').forEach((b) => {
    b.onclick = () => openFloatBuildTab(fbState.activeTab === b.dataset.tab ? null : b.dataset.tab);
  });
  document.querySelectorAll('[data-open-tab]').forEach((el) => {
    el.onclick = () => openFloatBuildTab(el.dataset.openTab);
  });
  if ($('btn-verdict-pill')) $('btn-verdict-pill').onclick = () => openFloatBuildTab('options');
  if ($('btn-close-sheet')) $('btn-close-sheet').onclick = () => openFloatBuildTab(null);
  if ($('btn-hide-chrome')) {
    $('btn-hide-chrome').onclick = () => {
      fbState.chromeHidden = !fbState.chromeHidden;
      document.body.classList.toggle('chrome-hidden', fbState.chromeHidden);
      $('btn-hide-chrome').classList.toggle('is-active', !fbState.chromeHidden);
    };
  }

  document.querySelectorAll('.cam-chip').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('.cam-chip').forEach((x) => x.classList.toggle('is-active', x === b));
      setFloatBuildCameraPreset(b.dataset.cam);
    };
  });

  document.querySelectorAll('[data-qopt]').forEach((b) => {
    b.onclick = () => selectOption(b.dataset.qopt);
  });

  document.querySelectorAll('[data-cut]').forEach((b) => {
    b.onclick = () => { fbState.cutMode = b.dataset.cut; syncFloatBuildUi(rebuildFloatBuildScene()); };
  });
  document.querySelectorAll('[data-shroud]').forEach((b) => {
    b.onclick = () => { fbState.shroud = b.dataset.shroud; syncFloatBuildUi(rebuildFloatBuildScene()); };
  });

  if ($('inp-len')) {
    $('inp-len').oninput = (e) => {
      fbState.lengthMm = Number(e.target.value);
      syncFloatBuildUi(rebuildFloatBuildScene());
    };
  }
  if ($('inp-explode')) {
    $('inp-explode').oninput = (e) => {
      fbState.explode = Number(e.target.value) / 100;
      fbState.autoExplode = false;
      updateFloatBuildKinematics();
      if ($('val-explode')) $('val-explode').textContent = `${e.target.value}%`;
      $('btn-auto-exp')?.classList.remove('is-on');
    };
  }
  if ($('btn-auto-exp')) {
    $('btn-auto-exp').onclick = () => {
      fbState.autoExplode = !fbState.autoExplode;
      $('btn-auto-exp').classList.toggle('is-on', fbState.autoExplode);
    };
  }

  const bindChk = (id, key) => {
    const el = $(id);
    if (!el) return;
    el.onchange = (e) => { fbState[key] = e.target.checked; syncFloatBuildUi(rebuildFloatBuildScene()); };
  };
  bindChk('chk-carrier', 'showCarrier');
  bindChk('chk-guide', 'showGuide');
  bindChk('chk-shroud', 'showShroud');
  bindChk('chk-glue', 'showGlue');
  bindChk('chk-water', 'showWater');
  bindChk('chk-edges', 'showEdges');

  if ($('btn-dl-svg')) {
    $('btn-dl-svg').onclick = () => {
      const ev = evaluateFloatBuild(fbState);
      const svg = renderFloatCrossSectionSvg(ev, fbState);
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `float_cross_section_${fbState.optionId}.svg`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    };
  }

  if (window.innerWidth >= 960) {
    openFloatBuildTab('section');
  } else {
    syncFloatBuildUi();
  }
}
