/**
 * Entry point for the Unified Mobile-First Tall 9-Deck Sealed PVC Float & 3D Magnetic Field Studio.
 */

import * as THREE from 'three';
import { floatState } from './floatState.js';
import { initFloatScene, stepFloatAnimation, setFloatCameraPreset } from './floatScene.js';
import { initFloatControls, openFloatTab, syncFloatUi } from './floatControls.js';

function boot() {
  const viewport = document.getElementById('viewport');
  if (!viewport) return;

  initFloatScene(viewport);
  initFloatControls();

  // Support deep links (?mode=snap, ?tab=carrier, ?size=dn40, ?pitch=50)
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'snap' || params.get('mode') === 'carrier') {
    setFloatCameraPreset('snap');
    openFloatTab('carrier');
  }

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const wasAnimating = floatState.autoExplode || floatState.autoBob;
    stepFloatAnimation(dt);
    if (wasAnimating) {
      const valExp = document.getElementById('val-explode');
      const inpExp = document.getElementById('inp-explode');
      if (floatState.autoExplode && valExp && inpExp) {
        const pct = Math.round(floatState.explode * 100);
        valExp.textContent = `${pct}%`;
        inpExp.value = String(pct);
      }
      if (floatState.autoBob) {
        const sl = document.getElementById('inp-water-y-sim');
        if (sl) sl.value = floatState.waterY.toFixed(1);
      }
    }
  }
  animate();
  syncFloatUi();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
