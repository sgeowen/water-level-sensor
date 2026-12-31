/**
 * Entry point for the Dedicated Float Casing Construction & Cross-Section Studio (v4.3).
 */

import * as THREE from 'three';
import { fbState } from './fbState.js';
import { initFloatBuildScene, stepFloatBuildAnimation, setFloatBuildCameraPreset } from './fbScene.js';
import { initFloatBuildControls, openFloatBuildTab, syncFloatBuildUi } from './fbControls.js';

function boot() {
  const viewport = document.getElementById('viewport');
  if (!viewport) return;

  initFloatBuildScene(viewport);
  initFloatBuildControls();

  const params = new URLSearchParams(window.location.search);
  const cam = params.get('cam');
  if (cam) setFloatBuildCameraPreset(cam);
  const tab = params.get('tab');
  if (tab) openFloatBuildTab(tab);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const wasExp = fbState.autoExplode;
    stepFloatBuildAnimation(dt);
    if (wasExp) {
      const pct = Math.round(fbState.explode * 100);
      const ve = document.getElementById('val-explode');
      const ie = document.getElementById('inp-explode');
      if (ve && ie) { ve.textContent = `${pct}%`; ie.value = String(pct); }
    }
  }
  animate();
  syncFloatBuildUi();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
