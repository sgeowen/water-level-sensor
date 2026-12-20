import * as THREE from 'three';
import { M } from '../config/constants.js';
import { state, sim, ctx, getTank } from '../state/appState.js';
import { disposeGroup } from '../three/materials.js';
import { buildSpineAssembly } from './spineAssembly.js';
import { buildHousingAndFloat, updateWaterAndFloatPose } from './housingAndFloat.js';
import { buildTopBoxEsp32 } from './topBoxEsp32.js';
import { buildJigsBench } from './jigsBench.js';
import { buildDimensions3d } from './dimensions3d.js';
import { evaluateDrc } from '../analysis/clashCheck.js';
import { solveSensorStep, renderSimWaveform } from '../simulation/sensorSim.js';
import { flyCamera, triggerBeacon } from '../three/camera.js';

export function updateClippingPlanes() {
  const tk = getTank();
  if (!ctx.clipPlanes || ctx.clipPlanes.length < 2) return;
  const maxY = tk.rodLen + 260;
  const clipYVal = state.clipYPct >= 100 ? 9999 : M.floorY + (state.clipYPct / 100) * (maxY - M.floorY);
  const clipXVal = state.clipXPct >= 100 ? 9999 : (state.clipXPct / 100) * 65.0;
  ctx.clipPlanes[0].constant = clipXVal;
  ctx.clipPlanes[1].constant = clipYVal;
  ctx.needsRender = true;
}

export function refreshSimulationAndHud() {
  const tk = getTank();
  const res = solveSensorStep({
    tankKey: state.tankKey,
    levelMm: sim.levelMm,
    prevClosed: sim.closedNodes,
    lastValidStep: sim.lastValidStep,
    vdd: state.vdd,
    resTolPct: state.resTolPct,
    faultMode: sim.faultMode
  });

  Object.assign(sim, res);
  updateWaterAndFloatPose();
  if (ctx.renderer) ctx.renderer.shadowMap.needsUpdate = true;
  ctx.needsRender = true;

  // Animate internal reed blades & glowing cyan ring on actuated reed switch(es)
  const closedSet = new Set(sim.closedNodes);
  ctx.reedVisuals.forEach((rv) => {
    const active = closedSet.has(rv.nodeIdx);
    rv.glowRing.visible = active;
    rv.bladeTop.material = active ? ctx.mats.reedBladeActive : ctx.mats.reedBlade;
    rv.bladeBot.material = active ? ctx.mats.reedBladeActive : ctx.mats.reedBlade;
    rv.bladeTop.position.z = active ? 0.03 : 0.22;
    rv.bladeBot.position.z = active ? -0.03 : -0.22;
  });

  // Update Left Telemetry HUD
  const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  setText('hud-tank-dim', `${tk.rodLen.toLocaleString()} mm`);
  setText('hud-tank-sub', `${tk.segments}×500 · ${tk.pitch} mm pitch`);
  setText('hud-float-pct', sim.pct !== null ? `${sim.pct.toFixed(1)}%` : 'WAIT');
  setText('hud-float-node', sim.lastValidStep > 0 ? `Node ${sim.lastValidStep}/${tk.nodes} · ${sim.depthMm.toFixed(0)} mm` : 'No lock yet');
  setText('hud-adc-ratio', sim.ratio.toFixed(4));
  setText('hud-adc-cts', `${sim.adcCounts.toLocaleString()} cts · ${sim.vSig.toFixed(3)} V`);
  setText('sim-level-val', `${sim.levelMm.toFixed(1)} mm`);

  const pill = document.getElementById('sim-state-pill');
  if (pill) {
    if (sim.faultFlag) {
      pill.textContent = sim.faultFlag;
      pill.className = 'drc-tag err';
    } else if (sim.inDeadZone) {
      pill.textContent = 'DEAD-ZONE HOLD';
      pill.className = 'drc-tag warn';
    } else {
      pill.textContent = `REED #${sim.closedNodes.join(',')} CLOSED`;
      pill.className = 'drc-tag ok';
    }
  }
  setText(
    'sim-esphome-out',
    sim.lastValidStep > 0
      ? `Step ${sim.lastValidStep} (${sim.pct.toFixed(1)}%) · Err ${sim.matchErr.toFixed(4)}`
      : 'Holding Unknown (Power Cycle)'
  );

  renderSimWaveform(document.getElementById('sim-waveform-canvas'), state.tankKey, sim);
}

export function refreshDrcAndVisuals() {
  const drc = evaluateDrc({
    tankKey: state.tankKey,
    hexRotDeg: state.hexRotDeg,
    washerOd: state.washerOd,
    washerBore: state.washerBore,
    resTolPct: state.resTolPct
  });
  ctx.drcResult = drc;

  // Update 3D DRC highlight rings
  const cGrp = ctx.groups.clash;
  disposeGroup(cGrp);
  drc.checks.forEach((chk) => {
    if (chk.status === 'ok') return;
    const mat = chk.status === 'err' ? ctx.mats.clashRed : ctx.mats.warnAmber;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.9, 12, 32), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(chk.focus[0], chk.focus[1], chk.focus[2]);
    cGrp.add(ring);
  });

  // Update Topbar & HUD Badges
  const fitBadge = document.getElementById('hud-fit-badge');
  if (fitBadge) fitBadge.textContent = `CLR ${drc.minPipeClr >= 0 ? '+' : ''}${drc.minPipeClr.toFixed(2)} mm`;
  const clashBtn = document.getElementById('btn-clash-pill');
  const clashTxt = document.getElementById('clash-pill-text');
  if (clashBtn && clashTxt) {
    clashBtn.className = `tb-btn tb-btn-status ${drc.clashes > 0 ? 'is-err' : (drc.warnings > 0 ? 'is-warn' : 'is-ok')}`;
    clashTxt.textContent = drc.clashes > 0
      ? `${drc.clashes} CLASH${drc.clashes > 1 ? 'ES' : ''}`
      : (drc.warnings > 0 ? `${drc.warnings} WARN` : '0 CLASHES');
  }
  const minClrEl = document.getElementById('hud-min-clr');
  if (minClrEl) {
    minClrEl.textContent = `${drc.minPipeClr >= 0 ? '+' : ''}${drc.minPipeClr.toFixed(2)} mm`;
    minClrEl.className = `hud-value ${drc.minPipeClr < 1.2 ? 'amber' : 'emerald'}`;
  }
  const tailEl = document.getElementById('hud-tail-margin');
  if (tailEl) tailEl.textContent = `Tail ${drc.tailMargin >= 0 ? '+' : ''}${drc.tailMargin.toFixed(1)} mm`;
  const sumEl = document.getElementById('drc-summary-lbl');
  if (sumEl) sumEl.textContent = `${drc.passCount}/${drc.totalCount} PASS`;

  const listEl = document.getElementById('drc-list');
  if (listEl) {
    listEl.innerHTML = '';
    drc.checks.forEach((chk) => {
      const row = document.createElement('div');
      row.className = 'drc-item';
      row.innerHTML = `
        <span class="drc-tag ${chk.status}">${chk.status === 'ok' ? 'PASS' : (chk.status === 'warn' ? 'WARN' : 'FAIL')}</span>
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;gap:6px;">
            <strong>${chk.name}</strong>
            <span class="mono">${chk.value}</span>
          </div>
          <div style="color:var(--text-muted);font-size:10.5px;">${chk.detail}</div>
        </div>
      `;
      row.addEventListener('click', () => {
        flyCamera(
          new THREE.Vector3(chk.focus[0] + 62, chk.focus[1] + 24, chk.focus[2] + 88),
          new THREE.Vector3(chk.focus[0], chk.focus[1], chk.focus[2])
        );
        triggerBeacon(chk.focus);
      });
      listEl.appendChild(row);
    });
  }
}

export function rebuildAll() {
  buildSpineAssembly();
  buildHousingAndFloat();
  buildTopBoxEsp32();
  buildJigsBench();
  buildDimensions3d();
  updateClippingPlanes();
  refreshDrcAndVisuals();
  refreshSimulationAndHud();
}
