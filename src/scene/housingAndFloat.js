import * as THREE from 'three';
import { M } from '../config/constants.js';
import { state, sim, ctx, getTank } from '../state/appState.js';
import { disposeGroup, applyClippingToGroup } from '../three/materials.js';
import { buildFloorFootMeshData } from './stlExporter.js';
import { meshDataToThreeGeo } from './spineAssembly.js';

/** Build an open-ended cylindrical pipe shell with optional radial cutaway opening toward +Z (front). */
function createCutawayPipe(rIn, rOut, height, cutawayDeg, segs = 40) {
  const openRad = (Math.min(355, Math.max(0, cutawayDeg)) * Math.PI) / 180;
  const sweep = Math.PI * 2 - openRad;
  // Open symmetrically around +Z (Three.js CylinderGeometry angle 0 is +Z!)
  const startTheta = openRad / 2;

  const grp = new THREE.Group();
  const outer = new THREE.CylinderGeometry(rOut, rOut, height, segs, 1, true, startTheta, sweep);
  const inner = new THREE.CylinderGeometry(rIn, rIn, height, segs, 1, true, startTheta, sweep);
  const topRing = new THREE.RingGeometry(rIn, rOut, segs, 1, startTheta - Math.PI / 2, sweep);
  const botRing = new THREE.RingGeometry(rIn, rOut, segs, 1, startTheta - Math.PI / 2, sweep);
  return { outer, inner, topRing, botRing, startTheta, sweep, openRad };
}

export function buildHousingAndFloat() {
  const grp = ctx.groups.housing;
  disposeGroup(grp);

  const tk = getTank();
  const mats = ctx.mats;
  const exX = (state.explodePct / 100) * 95.0;
  const pipeH = tk.rodLen - 12.0;
  const pipeBottomY = -8.0;

  const housingSub = new THREE.Group();
  housingSub.position.x = exX;

  // 1. AS/NZS 1477 15 mm Class 18 Pressure PVC Pipe (21.3 OD / 16.5 ID)
  if (state.showPvc) {
    const p = createCutawayPipe(M.pipeInnerR, M.pipeOuterR, pipeH, state.cutawayDeg, 44);
    const outMesh = new THREE.Mesh(p.outer, mats.pvcPipe);
    outMesh.position.y = pipeBottomY + pipeH / 2;
    outMesh.castShadow = true;
    outMesh.receiveShadow = true;
    housingSub.add(outMesh);

    const inMesh = new THREE.Mesh(p.inner, mats.pvcPipe);
    inMesh.position.y = pipeBottomY + pipeH / 2;
    housingSub.add(inMesh);

    // Cutaway wall edge caps if cutaway active
    if (p.openRad > 0.05) {
      const wallW = M.pipeOuterR - M.pipeInnerR;
      const wallMidR = (M.pipeOuterR + M.pipeInnerR) / 2;
      for (const ang of [p.startTheta, p.startTheta + p.sweep]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(wallW, pipeH, 0.25), mats.pvcFitting);
        edge.position.set(Math.sin(ang) * wallMidR, pipeBottomY + pipeH / 2, Math.cos(ang) * wallMidR);
        edge.rotation.y = ang + Math.PI / 2;
        housingSub.add(edge);
      }
    }

    // Solvent-welded DN15 bottom end cap + blue primer/cement weld bead
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(M.endCapOd / 2, M.endCapOd / 2, M.endCapH, 32), mats.pvcFitting);
    cap.position.y = pipeBottomY - 6.0;
    cap.castShadow = true;
    housingSub.add(cap);

    const blueBead = new THREE.Mesh(new THREE.TorusGeometry(M.pipeOuterR + 0.3, 0.7, 10, 32), mats.pvcBlueWeld);
    blueBead.rotation.x = Math.PI / 2;
    blueBead.position.y = pipeBottomY + 3.0;
    housingSub.add(blueBead);

    // Nylon cable-tie bottom float stop aligned with Node 1
    const stopRing = new THREE.Mesh(new THREE.TorusGeometry(M.pipeOuterR + 1.4, 1.35, 10, 32), mats.heatShrinkBlack);
    stopRing.rotation.x = Math.PI / 2;
    stopRing.position.y = tk.firstNodeY - M.floatH / 2;
    housingSub.add(stopRing);
  }

  // 2. 3D-Printable Anti-Sway Floor Stabilizer Foot (Ø90 x 28 mm, exact STL mesh)
  const footGeo = meshDataToThreeGeo(buildFloorFootMeshData(), true);
  const footMesh = new THREE.Mesh(footGeo, mats.petgTeal);
  footMesh.position.y = M.floorY;
  footMesh.castShadow = true;
  footMesh.receiveShadow = true;
  housingSub.add(footMesh);

  // 3. Toroidal PP/PE Magnetic Ring Float (26 ID / 50 OD / 36 H)
  const floatGrp = new THREE.Group();
  floatGrp.position.y = sim.levelMm;

  // Lathe profile for smoothly rounded toroidal float body
  const fProf = [
    new THREE.Vector2(M.floatId / 2, -M.floatH / 2 + 2.5),
    new THREE.Vector2(M.floatId / 2 + 2.5, -M.floatH / 2),
    new THREE.Vector2(M.floatOd / 2 - 3.0, -M.floatH / 2),
    new THREE.Vector2(M.floatOd / 2, -M.floatH / 2 + 3.5),
    new THREE.Vector2(M.floatOd / 2, M.floatH / 2 - 3.5),
    new THREE.Vector2(M.floatOd / 2 - 3.0, M.floatH / 2),
    new THREE.Vector2(M.floatId / 2 + 2.5, M.floatH / 2),
    new THREE.Vector2(M.floatId / 2, M.floatH / 2 - 2.5),
    new THREE.Vector2(M.floatId / 2, -M.floatH / 2 + 2.5)
  ];
  // Slight 115-deg front cutout on float when cutaway active so magnet & reed interaction are visible!
  const flSweep = state.cutawayDeg > 60 ? Math.PI * 1.42 : Math.PI * 2;
  const flStart = state.cutawayDeg > 60 ? Math.PI * 0.29 : 0;
  const floatMesh = new THREE.Mesh(new THREE.LatheGeometry(fProf, 36, flStart, flSweep), mats.floatOrange);
  floatMesh.castShadow = true;
  floatMesh.receiveShadow = true;
  floatGrp.add(floatMesh);

  // Embedded dark ferrite ring magnet band inside the float core
  const magMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(M.floatId / 2 + 4.8, M.floatId / 2 + 4.8, M.magnetBandH, 28, 1, true, flStart, flSweep),
    mats.ringMagnet
  );
  floatGrp.add(magMesh);

  // Magnetic flux coupling torus indicator
  const fluxRing = new THREE.Mesh(new THREE.TorusGeometry(M.pipeOuterR + 4.5, 2.2, 12, 36), mats.fluxCyan);
  fluxRing.rotation.x = Math.PI / 2;
  fluxRing.visible = state.showFlux;
  floatGrp.add(fluxRing);
  ctx.fluxRing = fluxRing;

  housingSub.add(floatGrp);
  ctx.floatGroup = floatGrp;

  // 4. Translucent Water Level Column + Meniscus Surface Ring
  const waterR = state.showShroud ? 32.0 : 62.0;
  const waterGeo = new THREE.CylinderGeometry(waterR, waterR, 1.0, 36);
  const waterMesh = new THREE.Mesh(waterGeo, mats.waterLiquid);
  waterMesh.visible = state.showWater;
  housingSub.add(waterMesh);
  ctx.waterMesh = waterMesh;

  const menGeo = new THREE.RingGeometry(M.floatOd / 2 + 1.0, waterR, 40);
  const menMesh = new THREE.Mesh(menGeo, mats.waterMeniscus);
  menMesh.rotation.x = -Math.PI / 2;
  menMesh.visible = state.showWater;
  housingSub.add(menMesh);
  ctx.meniscusMesh = menMesh;

  // 5. Optional 65 mm Outer Pressure PVC Shroud (OFF by default in v2!)
  if (state.showShroud) {
    const sh = createCutawayPipe(M.shroudId / 2, M.shroudOd / 2, tk.rodLen + 5, 160, 36);
    const shMesh = new THREE.Mesh(sh.outer, mats.shroudPvc);
    shMesh.position.set(exX * 0.8, M.floorY + 25 + (tk.rodLen + 5) / 2, 0);
    housingSub.add(shMesh);
  }

  grp.add(housingSub);
  updateWaterAndFloatPose();
  applyClippingToGroup(grp);
}

export function updateWaterAndFloatPose() {
  const tk = getTank();
  const minY = tk.firstNodeY;
  const maxY = tk.firstNodeY + (tk.nodes - 1) * tk.pitch;
  const clamped = Math.max(0, Math.min(tk.rodLen - 25, sim.levelMm));
  const floatY = Math.max(minY, Math.min(maxY, clamped));

  if (ctx.floatGroup) ctx.floatGroup.position.y = floatY;
  if (ctx.fluxRing) ctx.fluxRing.visible = state.showFlux;

  const waterH = Math.max(2.0, clamped - M.floorY);
  if (ctx.waterMesh) {
    ctx.waterMesh.visible = state.showWater && clamped > M.floorY + 3;
    ctx.waterMesh.scale.set(1, waterH, 1);
    ctx.waterMesh.position.y = M.floorY + waterH / 2;
  }
  if (ctx.meniscusMesh) {
    ctx.meniscusMesh.visible = state.showWater && clamped > M.floorY + 3;
    ctx.meniscusMesh.position.y = clamped;
  }
}
