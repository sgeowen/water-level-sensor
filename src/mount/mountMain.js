/**
 * Entry point for the Standalone Mobile-First Tank-Top Stand,
 * DN40/DN50 Nano MCU Cavity & Barrel Union CAD Studio (v4.1).
 */

import * as THREE from 'three';
import { mountState } from './mountState.js';
import { initMountScene, stepMountAnimation, setMountCameraPreset } from './mountScene.js';
import { initMountControls, openMountTab, syncMountUi } from './mountControls.js';

function boot() {
  const viewport = document.getElementById('viewport');
  if (!viewport) return;

  initMountScene(viewport);
  initMountControls();

  const params = new URLSearchParams(window.location.search);
  const cam = params.get('cam');
  if (cam) setMountCameraPreset(cam);
  const tab = params.get('tab');
  if (tab) openMountTab(tab);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const wasExp = mountState.autoExplode;
    stepMountAnimation(dt);
    if (wasExp) {
      const pct = Math.round(mountState.explode * 100);
      const ve = document.getElementById('val-explode');
      const ie = document.getElementById('inp-explode');
      if (ve && ie) { ve.textContent = `${pct}%`; ie.value = String(pct); }
    }
  }
  animate();
  syncMountUi();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
