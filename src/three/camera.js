import * as THREE from 'three';
import { M, BEACON_DUR } from '../config/constants.js';
import { state, camLerp, ctx, getTank } from '../state/appState.js';

export function flyCamera(pos, target) {
  camLerp.active = true;
  camLerp.startPos.copy(ctx.camera.position);
  camLerp.endPos.copy(pos);
  camLerp.startTarget.copy(ctx.controls.target);
  camLerp.endTarget.copy(target);
  camLerp.t = 0;
  ctx.needsRender = true;
}

export function getDefaultCameraPose() {
  const tk = getTank();
  const midY = tk.rodLen * 0.48;
  // Frame full height from floor foot (-29) to IP65 box (+55) with generous top/bottom margins
  const dist = tk.rodLen * 1.52 + 340;
  return {
    pos: new THREE.Vector3(dist * 0.34, midY + 120, dist * 0.94),
    target: new THREE.Vector3(state.showJigs ? 45 : 0, midY, 0)
  };
}

export function applyCameraPreset(name) {
  const tk = getTank();
  state.activeCam = name;
  document.querySelectorAll('.cam-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.cam === name);
  });

  if (name === 'overview') {
    const def = getDefaultCameraPose();
    flyCamera(def.pos, def.target);
  } else if (name === 'coupler') {
    flyCamera(new THREE.Vector3(76, 520, 118), new THREE.Vector3(0, 500, 0));
  } else if (name === 'node') {
    const nodeY = tk.firstNodeY + Math.floor(tk.nodes * 0.4) * tk.pitch;
    flyCamera(new THREE.Vector3(46, nodeY + 16, 72), new THREE.Vector3(0, nodeY, 3));
  } else if (name === 'washer') {
    flyCamera(new THREE.Vector3(34, 540, 54), new THREE.Vector3(0, 513, 0));
  } else if (name === 'topcap') {
    const topY = tk.rodLen;
    flyCamera(new THREE.Vector3(114, topY + 42, 152), new THREE.Vector3(4, topY + 8, 0));
  } else if (name === 'foot') {
    flyCamera(new THREE.Vector3(106, 40, 146), new THREE.Vector3(0, 2, 0));
  } else if (name === 'jigs') {
    flyCamera(new THREE.Vector3(M.jigsBenchX + 18, 178, 352), new THREE.Vector3(M.jigsBenchX, M.floorY + 12, 8));
  }
}

export function triggerBeacon(targetCoords) {
  if (!ctx.groups.beacon) return;
  ctx.groups.beacon.position.set(targetCoords[0], targetCoords[1], targetCoords[2]);
  ctx.groups.beacon.visible = true;
  ctx.beaconTimer = BEACON_DUR;
}
