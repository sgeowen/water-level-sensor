import * as THREE from 'three';
import { M } from '../config/constants.js';
import { state, ctx, getTank } from '../state/appState.js';
import { disposeGroup } from '../three/materials.js';
import { createBadgeTexture } from '../three/textures.js';

function addDimLine(grp, p1, p2, label1, label2, accent = '#38bdf8', scale = 72) {
  const pts = [new THREE.Vector3(...p1), new THREE.Vector3(...p2)];
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.72 })
  );
  grp.add(line);

  const mid = pts[0].clone().add(pts[1]).multiplyScalar(0.5);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createBadgeTexture(label1, label2, accent), transparent: true, depthTest: false })
  );
  sp.position.copy(mid);
  sp.scale.set(scale, label2 ? scale * 0.27 : scale * 0.20, 1);
  grp.add(sp);
}

export function buildDimensions3d() {
  const grp = ctx.groups.dims;
  disposeGroup(grp);
  if (!state.showDims) return;

  const tk = getTank();
  const exGap = (state.explodePct / 100) * 95.0;
  const topY = tk.rodLen + (tk.segments - 1) * exGap;
  const lastNodeY = tk.firstNodeY + (tk.nodes - 1) * tk.pitch;
  const tailMm = tk.rodLen - lastNodeY;

  // Overall Probe Height Callout (-X rail)
  addDimLine(
    grp,
    [-78, 0, 0],
    [-78, topY, 0],
    `ACTIVE PROBE ${tk.rodLen.toFixed(0)} mm`,
    `${tk.segments}×500 mm · ${tk.nodes} Reeds @ ${tk.pitch} mm`,
    '#38bdf8',
    120
  );

  // y = 500 mm Inter-Segment Joint Callout (neatly offset to -X)
  addDimLine(
    grp,
    [-54, 500 + exGap * 0.5, 0],
    [-14, 500 + exGap * 0.5, 0],
    'y = 500 mm COUPLER',
    `7 AF + Jams · +${((tk.pitch - 14 - 19.4) / 2).toFixed(1)} mm/side`,
    '#eab308',
    46
  );

  // Top-Cap Rod Tail & ESP32 IP65 Callout (placed cleanly ABOVE IP65 box)
  addDimLine(
    grp,
    [0, topY + 36, 0],
    [0, topY + 76, 0],
    'IP65 ESP32 + ADS1115',
    `Tail ${tailMm.toFixed(1)} mm (Req 32.5) · No Stub`,
    '#34d399',
    54
  );

  // Floor Stabilizer Foot Callout
  addDimLine(
    grp,
    [-72, M.floorY + 14, 0],
    [-46, M.floorY + 14, 0],
    'DN15 + Ø90 FOOT',
    'No Shroud · 4 Silt Slots',
    '#fb923c',
    48
  );
}
