/**
 * Mobile-First UI Controller, Live Axial-vs-Radial B_y(y) Magnetic Field Plotter,
 * Live Critical Audit Panel, STL Exporter & Dynamic BOM for Sealed PVC Float CAD Pro.
 */
import { FLOAT_ARCHS, FLOAT_MAGNETS, FLOAT_MAT, evaluateFloatAudit } from './floatPhysics.js';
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
  buoyancy: 'Buoyancy & Magnetic Field Lab',
  options: 'Hardware, Magnet & View Options',
  audit: 'Critical Engineering Audit (6 Rules)',
  stlbom: 'Magnet Carrier STL & AS/NZS 1477 BOM'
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
  const maxY = Math.max(12, magProf.maxAbs * 1.12);

  // Center vertical datum line y = 0 mm
  ctx.strokeStyle = 'rgba(148,163,184,0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();

  // Horizontal MKA-14103 pull-in threshold line (2.2 mT)
  const thY = h - 10 - (FLOAT_MAT.reedPullInMt / maxY) * (h - 22);
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(0, thY);
  ctx.lineTo(w, thY);
  ctx.stroke();
  ctx.restore();

  // Plot |B_y(y)| across [-32 .. +32 mm]
  const col = magProf.hasCenterNull ? '#fb7185' : magProf.hasSideLobeCollision ? '#f59e0b' : '#38bdf8';
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  magProf.samples.forEach((pt, idx) => {
    const x = ((pt.y + 32) / 64) * w;
    const py = h - 10 - (pt.absBy / maxY) * (h - 22);
    if (idx === 0) ctx.moveTo(x, py);
    else ctx.lineTo(x, py);
  });
  ctx.stroke();

  // Highlight center (y = 0) dot
  const cPy = h - 10 - (magProf.centerMt / maxY) * (h - 22);
  ctx.fillStyle = magProf.hasCenterNull ? '#fb7185' : '#34d399';
  ctx.beginPath();
  ctx.arc(w / 2, cPy, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = 'bold 10px monospace';
  ctx.fillStyle = col;
  ctx.fillText(`|B_y(0)| = ${magProf.centerMt.toFixed(1)} mT`, 8, 13);
  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'right';
  ctx.fillText('2.2 mT Reed Pull-In', w - 8, 13);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('+32mm', w - 6, h - 3);
  ctx.textAlign = 'left';
  ctx.fillText('-32mm', 6, h - 3);
}

export function syncFloatUi() {
  const audit = evaluateFloatAudit(floatState);
  floatCtx.latestAudit = audit;
  const { hydro, magProf, rules, errCount, warnCount, passCount, total } = audit;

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
    tMag.textContent = magProf.hasCenterNull
      ? '0.0 mT · NULL!'
      : `${magProf.centerMt.toFixed(1)} mT (${magProf.mtPerMagnet.toFixed(2)}/m)`;
    tMag.className = `tele-val ${magProf.hasCenterNull ? 'err' : magProf.hasSideLobeCollision || magProf.isAsymmetric ? 'warn' : 'odd'}`;
    tMagSub.textContent = magProf.hasCenterNull
      ? 'Null! Use 2 Rings or Horiz'
      : `${magProf.totalMagnets} mags · SNR ${magProf.snr.toFixed(1)}×`;
  }

  const tSeal = document.getElementById('tele-seal');
  const tSealSub = document.getElementById('tele-seal-sub');
  if (tSeal && tSealSub) {
    tSeal.textContent = hydro.arch.sealedMagnets ? 'DRY SEALED' : 'FLOODS!';
    tSeal.className = `tele-val ${hydro.arch.sealedMagnets ? 'even' : 'err'}`;
    tSealSub.textContent = `Ø${hydro.arch.collarOd} · ${hydro.arch.shroudFit}`;
  }

  // Quick Dock status line & pill states
  const orientLabels = { horiz: 'Horiz 0°', vert: 'Vert 90°', angle45: '45° Tilt', halbach: 'Halbach' };
  const qTxt = document.getElementById('quick-status-txt');
  if (qTxt) {
    qTxt.textContent = `${floatState.ringCount}R×${floatState.magsPerRing} ${orientLabels[floatState.magOrient] || 'Horiz'} · ${magProf.centerMt.toFixed(1)} mT (${magProf.mtPerMagnet.toFixed(2)}/mag)`;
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

  // Buoyancy Tab Readouts
  const archTag = document.getElementById('arch-badge-tag');
  if (archTag) {
    archTag.textContent = hydro.floats ? 'FLOATS' : 'SINKS!';
    archTag.className = `tag ${hydro.floats ? 'ok' : 'err'}`;
  }
  const archSum = document.getElementById('arch-summary');
  if (archSum) archSum.textContent = hydro.arch.summary;
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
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
}

function selectArchitecture(archId) {
  const arch = FLOAT_ARCHS[archId];
  if (!arch) return;
  floatState.archId = archId;
  floatState.lengthMm = arch.defaultLen;
  // When user picks PDF As-Drawn baseline, auto-show the PDF's exact radial polarity + N52 magnets so they see the full audit!
  if (archId === 'pdf_as_drawn') {
    floatState.polarity = 'radial';
    floatState.magnetId = 'n52_10x3';
  } else if (floatState.polarity === 'radial') {
    // Switch cleanly back to recommended Axial N-Up + N35 when picking an engineered floating mechanism!
    floatState.polarity = 'axial';
    floatState.magnetId = 'n35_6x2';
  }
  const inpLen = document.getElementById('inp-len-mm');
  if (inpLen) inpLen.value = String(floatState.lengthMm);
  const selMag = document.getElementById('sel-magnet');
  if (selMag) selMag.value = floatState.magnetId;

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
    if (magOrient) floatState.magOrient = magOrient;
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

  // Waterline & Length sliders
  document.getElementById('inp-water-y')?.addEventListener('input', (e) => {
    floatState.waterY = parseInt(e.target.value, 10);
    updateFloatWaterline();
    syncFloatUi();
  });
  document.getElementById('inp-len-mm')?.addEventListener('input', (e) => {
    floatState.lengthMm = parseInt(e.target.value, 10);
    rebuildFloatScene();
    syncFloatUi();
  });

  // Options Tab controls
  document.getElementById('sel-magnet')?.addEventListener('change', (e) => {
    floatState.magnetId = e.target.value;
    rebuildFloatScene();
    syncFloatUi();
  });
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

  // Download Watertight STLs for BOTH Print Design 1 (Horizontal) & Print Design 2 (Vertical 2-Ring Push-Pull)!
  const getCarrierOpts = () => {
    const isDn50 = floatState.archId === 'pontoon_dn50';
    const mag = FLOAT_MAGNETS[floatState.magnetId] || FLOAT_MAGNETS.n35_6x2;
    return {
      od: isDn50 ? 53.3 : 42.2,
      bore: isDn50 ? 33.8 : 27.0,
      magDia: mag.diaMm,
      magThick: mag.thickMm,
      magCount: 6,
      ringCount: floatState.ringCount === 1 ? 1 : 2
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
  // Mobile-First: sheet starts closed on phones (<960px); docks open to Buoyancy Lab on desktop (>=960px)
  if (window.innerWidth >= 960) {
    openFloatTab('buoyancy');
  }
}
