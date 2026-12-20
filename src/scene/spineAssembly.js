import * as THREE from 'three';
import { M } from '../config/constants.js';
import { state, ctx, getTank } from '../state/appState.js';
import { disposeGroup, applyClippingToGroup } from '../three/materials.js';
import { buildWasherMeshData } from './stlExporter.js';

/** Convert STL-space (X, Y, Z-up) mesh data into Three.js (X, Y-up, Z-front) BufferGeometry. */
export function meshDataToThreeGeo(data, swapZUpToYUp = true) {
  const { verts, faces } = data;
  const pos = new Float32Array(faces.length * 9);
  let ptr = 0;
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i];
    for (let k = 0; k < 3; k++) {
      const v = verts[f[k]];
      if (swapZUpToYUp) {
        // STL (x, y_front, z_up) -> Three (x, z_up, y_front)
        // Wait: (x, y, z) -> (x, z, y) flips handedness! Use (x, z, -y) OR mirror X->-X?
        // Better: rotateX(-PI/2) maps (x, y, z) -> (x, z, -y) which preserves right-handed winding!
        // To keep +Y_stl (Front slot) pointing toward +Z_three (Front camera), rotateX(-PI/2) then rotateY(PI):
        // (x, y, z) -> (-x, z, y) — determinant = (-1)*(-1) = +1 (right-handed, preserves outward normals!)
        pos[ptr++] = -v[0];
        pos[ptr++] = v[2];
        pos[ptr++] = v[1];
      } else {
        pos[ptr++] = v[0];
        pos[ptr++] = v[1];
        pos[ptr++] = v[2];
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildSpineAssembly() {
  const grp = ctx.groups.spine;
  disposeGroup(grp);
  ctx.reedVisuals = [];

  const tk = getTank();
  const mats = ctx.mats;
  const exGap = (state.explodePct / 100) * 95.0;
  const hexRotRad = (state.hexRotDeg * Math.PI) / 180;
  const hexR = M.hexAc / 2;

  // Radial projection of rotated hex nut along +Z (Front) and -Z (Rear)
  const hexProj = (dirDeg) => {
    let mx = 0;
    for (let k = 0; k < 6; k++) {
      const a = ((state.hexRotDeg + k * 60) * Math.PI) / 180;
      const dp = hexR * (Math.cos(a) * Math.cos((dirDeg * Math.PI) / 180) + Math.sin(a) * Math.sin((dirDeg * Math.PI) / 180));
      if (dp > mx) mx = dp;
    }
    return mx;
  };
  const frontNutZ = hexProj(90);
  const rearNutZ = hexProj(-90);
  const ladderZ = frontNutZ + M.hsBarrierThk + 1.15;
  const gndZ = -(rearNutZ + M.hsBarrierThk + M.gndWireOd / 2);

  // Shared geometries for instancing/reuse across all segments & nodes
  const hexNutGeo = new THREE.CylinderGeometry(hexR, hexR, M.jamNutH, 6);
  const couplerGeo = new THREE.CylinderGeometry(hexR, hexR, M.couplerLen, 6);
  const couplerHsGeo = new THREE.CylinderGeometry(hexR + M.hsBarrierThk, hexR + M.hsBarrierThk, M.couplerLen + 2 * M.jamNutH + 0.8, 20);
  const tagRingGeo = new THREE.CylinderGeometry(3.7, 3.7, M.solderTagThk, 18);
  const tagTabGeo = new THREE.BoxGeometry(3.2, M.solderTagThk, 4.6);
  const reedGlassGeo = new THREE.CylinderGeometry(M.reedR, M.reedR, M.reedLen, 16);
  const reedCapGeo = new THREE.CylinderGeometry(M.reedR * 0.92, M.reedR * 0.92, 0.8, 12);
  const reedBladeGeo = new THREE.BoxGeometry(0.45, 5.2, 0.14);
  const resBodyGeo = new THREE.CylinderGeometry(M.resR, M.resR, M.resLen, 16);
  const resCapGeo = new THREE.CylinderGeometry(M.resR * 1.04, M.resR * 1.04, 1.1, 14);
  const leadGeo = new THREE.CylinderGeometry(0.28, 0.28, 1, 8);
  const solderBlobGeo = new THREE.SphereGeometry(0.68, 10, 8);
  const glowRingGeo = new THREE.TorusGeometry(2.6, 0.24, 10, 24);
  const washerGeo = meshDataToThreeGeo(
    buildWasherMeshData({ od: state.washerOd, bore: state.washerBore }),
    true
  );

  // Build each 500 mm modular brass rod segment
  for (let s = 0; s < tk.segments; s++) {
    const segZ0 = s * M.segLen;
    const segLen = s === tk.segments - 1 ? (tk.rodLen - segZ0) : M.segLen;
    const yShift = s * exGap;
    const segGrp = new THREE.Group();
    segGrp.position.y = yShift;

    // 1. M4 Brass Threaded Rod Segment
    const rodGeo = new THREE.CylinderGeometry(M.rodR, M.rodR, segLen, 18);
    const rodMesh = new THREE.Mesh(rodGeo, mats.brassRod);
    rodMesh.position.y = segZ0 + segLen / 2;
    rodMesh.castShadow = true;
    rodMesh.receiveShadow = true;
    segGrp.add(rodMesh);

    // 2. Rear 24 AWG Insulated GND Return Wire
    const gndGeo = new THREE.CylinderGeometry(M.gndWireOd / 2, M.gndWireOd / 2, segLen, 10);
    const gndMesh = new THREE.Mesh(gndGeo, mats.wireGnd);
    gndMesh.position.set(0, segZ0 + segLen / 2, gndZ);
    gndMesh.castShadow = true;
    segGrp.add(gndMesh);

    // Micro zip-ties holding GND wire every 100 mm
    for (let ty = segZ0 + 50; ty < segZ0 + segLen - 20; ty += 100) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(M.rodR + 0.85, 0.22, 6, 16), mats.heatShrinkBlack);
      tie.rotation.x = Math.PI / 2;
      tie.position.set(0, ty, -0.6);
      segGrp.add(tie);
    }

    // 3. Populate Reed Nodes & Heat-Shrink Sleeves inside this segment
    let prevNodeY = null;
    for (let k = 1; k <= tk.nodes; k++) {
      const ny = tk.firstNodeY + (k - 1) * tk.pitch;
      if (ny < segZ0 || ny >= segZ0 + segLen - 15) continue;

      const nodeGrp = new THREE.Group();
      nodeGrp.position.y = ny;

      // Option 1: Twin DIN 439 thin M4 brass jam nuts clamping stamped M4 brass solder tag
      const nutBot = new THREE.Mesh(hexNutGeo, mats.brassNut);
      nutBot.position.y = -(M.solderTagThk / 2 + M.jamNutH / 2);
      nutBot.rotation.y = hexRotRad;
      nutBot.castShadow = true;
      nodeGrp.add(nutBot);

      const nutTop = new THREE.Mesh(hexNutGeo, mats.brassNut);
      nutTop.position.y = M.solderTagThk / 2 + M.jamNutH / 2;
      nutTop.rotation.y = hexRotRad;
      nutTop.castShadow = true;
      nodeGrp.add(nutTop);

      const tagRing = new THREE.Mesh(tagRingGeo, mats.brassTag);
      nodeGrp.add(tagRing);
      const tagTab = new THREE.Mesh(tagTabGeo, mats.brassTag);
      tagTab.position.set(0, 0, 3.0);
      nodeGrp.add(tagTab);

      // Solder fillet from tag tab to glass reed lower lead
      const blob = new THREE.Mesh(solderBlobGeo, mats.solderTin);
      blob.position.set(M.reedX, -M.reedLen / 2 - 1.2, ladderZ - 0.5);
      nodeGrp.add(blob);

      // Glass Reed Switch (MKA-14103, 2.0 x 14.0 mm) with internal gold-tipped ferromagnetic blades
      const reedGrp = new THREE.Group();
      reedGrp.position.set(M.reedX, 0, ladderZ);
      const glass = new THREE.Mesh(reedGlassGeo, mats.reedGlass);
      reedGrp.add(glass);
      const capT = new THREE.Mesh(reedCapGeo, mats.solderTin);
      capT.position.y = M.reedLen / 2;
      const capB = new THREE.Mesh(reedCapGeo, mats.solderTin);
      capB.position.y = -M.reedLen / 2;
      reedGrp.add(capT, capB);

      const bladeTop = new THREE.Mesh(reedBladeGeo, mats.reedBlade);
      bladeTop.position.set(0, 2.2, 0.22);
      const bladeBot = new THREE.Mesh(reedBladeGeo, mats.reedBlade);
      bladeBot.position.set(0, -2.2, -0.22);
      reedGrp.add(bladeTop, bladeBot);

      // Active reed cyan glow halo (shown when actuated by ring magnet)
      const glowRing = new THREE.Mesh(glowRingGeo, mats.reedBladeActive);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.visible = false;
      reedGrp.add(glowRing);

      // Reed top/bottom leads connecting to resistor bus and brass tag
      const rLead = new THREE.Mesh(leadGeo, mats.leadWire);
      rLead.scale.set(1, M.reedLen + 4.4, 1);
      reedGrp.add(rLead);
      nodeGrp.add(reedGrp);

      // Track for live float/magnet simulation updates
      ctx.reedVisuals.push({
        nodeIdx: k,
        worldY: ny,
        bladeTop,
        bladeBot,
        glowRing
      });

      // 1 kOhm 1% Metal-Film Blue Axial Resistor alongside reed
      const resGrp = new THREE.Group();
      resGrp.position.set(M.resX, 0, ladderZ + 0.12);
      const resBody = new THREE.Mesh(resBodyGeo, mats.resistorBody);
      resBody.castShadow = true;
      resGrp.add(resBody);
      const rcT = new THREE.Mesh(resCapGeo, mats.resistorBody);
      rcT.position.y = M.resLen / 2 - 0.55;
      const rcB = new THREE.Mesh(resCapGeo, mats.resistorBody);
      rcB.position.y = -M.resLen / 2 + 0.55;
      resGrp.add(rcT, rcB);
      const resLead = new THREE.Mesh(leadGeo, mats.leadWire);
      resLead.scale.set(1, tk.pitch * 0.92, 1);
      resGrp.add(resLead);
      nodeGrp.add(resGrp);

      // Horizontal bridge wire tying reed top lead into resistor ladder node
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, M.resX - M.reedX, 8), mats.leadWire);
      bridge.rotation.z = Math.PI / 2;
      bridge.position.set((M.reedX + M.resX) / 2, M.reedLen / 2 + 1.8, ladderZ + 0.05);
      nodeGrp.add(bridge);

      // Heat-shrink insulating sleeve on bare brass rod between previous node and current node
      if (prevNodeY !== null) {
        const slLen = tk.pitch - 10.0;
        const hsMesh = new THREE.Mesh(new THREE.CylinderGeometry(M.hsR, M.hsR, slLen, 16), mats.heatShrinkBlack);
        hsMesh.position.y = (prevNodeY + ny) / 2;
        segGrp.add(hsMesh);
      }
      prevNodeY = ny;
      segGrp.add(nodeGrp);
    }

    // Extra top/bottom guard-band resistors (1 kOhm below Node 1, 1 kOhm above Node N)
    if (s === 0) {
      const rBot = new THREE.Mesh(resBodyGeo, mats.resistorBody);
      rBot.position.set(M.resX, tk.firstNodeY - 16, ladderZ + 0.12);
      segGrp.add(rBot);
    }
    if (s === tk.segments - 1) {
      const lastY = tk.firstNodeY + (tk.nodes - 1) * tk.pitch;
      const rTop = new THREE.Mesh(resBodyGeo, mats.resistorBody);
      rTop.position.set(M.resX, lastY + 16, ladderZ + 0.12);
      segGrp.add(rTop);
      // Red +3.3V feeder wire up into top-cap epoxy plug
      const feedLen = Math.max(12, tk.rodLen - (lastY + 16));
      const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, feedLen, 10), mats.wirePos);
      feed.position.set(M.resX, lastY + 16 + feedLen / 2, ladderZ + 0.12);
      segGrp.add(feed);
    }

    // Centering washers on each segment (adjacent to bottom joint & mid-segment)
    const washerYs = segLen > 320 ? [15.0, 250.0, 485.0] : [15.0, segLen - 32.0];
    washerYs.forEach((wy) => {
      const gy = segZ0 + wy;
      if (gy < tk.rodLen - 28) {
        const wMesh = new THREE.Mesh(washerGeo, mats.petgWhite);
        wMesh.position.y = gy - M.washerThk / 2;
        wMesh.castShadow = true;
        wMesh.receiveShadow = true;
        segGrp.add(wMesh);
      }
    });

    grp.add(segGrp);

    // 4. Inter-Segment DIN 6334 Hex 7 mm AF Coupler + Twin DIN 439 Jam Nuts + 0.4 mm HS Barrier
    if (s < tk.segments - 1) {
      const jointY = (s + 1) * M.segLen + (s + 0.5) * exGap;
      const cGrp = new THREE.Group();
      cGrp.position.y = jointY;

      const cNut = new THREE.Mesh(couplerGeo, mats.brassNut);
      cNut.rotation.y = hexRotRad;
      cNut.castShadow = true;
      cGrp.add(cNut);

      const jBot = new THREE.Mesh(hexNutGeo, mats.brassNut);
      jBot.position.y = -(M.couplerLen / 2 + M.jamNutH / 2);
      jBot.rotation.y = hexRotRad;
      cGrp.add(jBot);

      const jTop = new THREE.Mesh(hexNutGeo, mats.brassNut);
      jTop.position.y = M.couplerLen / 2 + M.jamNutH / 2;
      jTop.rotation.y = hexRotRad;
      cGrp.add(jTop);

      const hsWrap = new THREE.Mesh(couplerHsGeo, mats.heatShrinkBarrier);
      cGrp.add(hsWrap);

      // Continuous red ladder jumper past coupler
      const jumper = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, M.couplerLen + 26, 8), mats.wirePos);
      jumper.position.set(M.resX, 0, ladderZ + 0.12);
      cGrp.add(jumper);

      grp.add(cGrp);
    }
  }

  applyClippingToGroup(grp);
}
