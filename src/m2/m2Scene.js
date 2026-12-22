/**
 * 3 x M2 (250 mm) Interlaced Brass Rod Water Level Sensor — Procedural PBR 3D Scene Builder.
 *
 * Models all 4 Antigravity Refinement Tasks + 5 Pre-Build considerations in 1:1 mm precision:
 *   1. 3 x M2 Triangular Truss (9.5 mm PCD, 8.23 mm C-to-C) with Nut->Washer->U-hook->Washer->Nut
 *      clamps, MKA-14103 glass reed switches, E24 ODD/EVEN resistors, and open-air center solder tacks.
 *   2. 250 mm Round Brass Standoff Joints (3 x Ø4.0 mm) with abutting Ø15.5 mm PETG Spacer Discs.
 *   3. Exact STL-matched Genus-3 Spacer Discs & Top-Cap Epoxy Potting Collar.
 *   4. Top-Cap Rigid Anchor (40 mm stub, epoxy vapour plug, IP65 box, ring lugs, 10k PU + 100nF caps,
 *      Arduino Nano OR ESP32+ADS1115) + Bottom Thermal-Float Silicone Pad & Silica Gel Desiccant Pack.
 */
import * as THREE from 'three';
import { M2, getM2RodXZ } from './m2Constants.js';
import { m2State, m2Ctx, m2RodLen } from './m2State.js';
import { buildM2SpacerDiscMeshData, buildM2TopEpoxyCollarMeshData } from './m2StlExporter.js';
import { createBadgeTexture } from '../three/textures.js';

function stlDataToThreeGeometry(meshData) {
  const { verts, faces } = meshData;
  const positions = new Float32Array(faces.length * 9);
  let k = 0;
  for (const [a, b, c] of faces) {
    const p0 = verts[a], p1 = verts[b], p2 = verts[c];
    positions[k++] = p0[0]; positions[k++] = p0[1]; positions[k++] = p0[2];
    positions[k++] = p1[0]; positions[k++] = p1[1]; positions[k++] = p1[2];
    positions[k++] = p2[0]; positions[k++] = p2[1]; positions[k++] = p2[2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  // Transform standard Z-up slicer coordinates (X, Y, Z) -> Three.js Y-up (X, Z, -Y)
  // This aligns STL rod holes [90, 210, 330] deg and -Y pour notch (+Z facing camera) identically!
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function makeWireTube(points, radius, material, segs = 18) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, segs, radius, 8, false);
  return new THREE.Mesh(geo, material);
}

function makeCylinderBetween(pA, pB, radius, material, radialSegs = 12) {
  const vA = new THREE.Vector3(pA[0], pA[1], pA[2]);
  const vB = new THREE.Vector3(pB[0], pB[1], pB[2]);
  const dir = new THREE.Vector3().subVectors(vB, vA);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegs);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(vA).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

function makeBadgeSprite(line1, line2, accent, pos, scaleX = 56) {
  const tex = createBadgeTexture(line1, line2, accent);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.position.set(pos[0], pos[1], pos[2]);
  const aspect = line2 ? 128 / 512 : 88 / 512;
  sp.scale.set(scaleX, scaleX * aspect, 1);
  sp.renderOrder = 10;
  return sp;
}

function disposeGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.isSprite && obj.material) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  });
  while (group.children.length) group.remove(group.children[0]);
}

/** Build a single 5-layer washer-sandwich clamp: Nut -> Washer -> U-Hook -> Washer -> Nut */
function addClampAssembly(parent, x, y, z, outAngleRad, mats, sharedGeos) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Lower M2 hex nut (-1.38 mm) & upper M2 hex nut (+1.38 mm)
  const nutBot = new THREE.Mesh(sharedGeos.nut, mats.brassNut);
  nutBot.position.y = -1.38;
  const nutTop = new THREE.Mesh(sharedGeos.nut, mats.brassNut);
  nutTop.position.y = 1.38;

  // Lower & upper Ø5.0 mm brass washers (±0.43 mm)
  const wBot = new THREE.Mesh(sharedGeos.washer, mats.brassWasher);
  wBot.position.y = -0.43;
  const wTop = new THREE.Mesh(sharedGeos.washer, mats.brassWasher);
  wTop.position.y = 0.43;

  // Flat 180° tinned U-hook sandwiched right at y = 0 between the two washers
  const uHook = new THREE.Mesh(sharedGeos.uHook, mats.tinnedLead);
  uHook.rotation.y = outAngleRad;

  g.add(nutBot, nutTop, wBot, wTop, uHook);
  parent.add(g);
}

export function rebuildM2Scene() {
  const mats = m2Ctx.mats;
  if (!mats || !m2Ctx.scene) return;

  if (m2Ctx.rootGroup) {
    disposeGroup(m2Ctx.rootGroup);
    m2Ctx.scene.remove(m2Ctx.rootGroup);
  }
  if (m2Ctx.dimGroup) {
    disposeGroup(m2Ctx.dimGroup);
    m2Ctx.scene.remove(m2Ctx.dimGroup);
  }

  const root = new THREE.Group();
  const dims = new THREE.Group();
  m2Ctx.rootGroup = root;
  m2Ctx.dimGroup = dims;
  m2Ctx.reedNodes = [];
  m2Ctx.scene.add(root);
  m2Ctx.scene.add(dims);

  const mods = m2State.modules;
  const rodLen = m2RodLen();
  const explodeGap = m2State.explode * 42.0;
  const totalExplodedLen = rodLen + (mods - 1) * explodeGap;
  const cLen = m2State.couplerLen;
  const pipeId = m2State.pipeId;
  const pipeInnerR = pipeId / 2;

  const rodsXZ = [0, 1, 2].map((i) => getM2RodXZ(i));

  // Shared geometries for fast low-draw-call rendering
  const sharedGeos = {
    nut: new THREE.CylinderGeometry(M2.nutAC / 2, M2.nutAC / 2, M2.nutH, 6),
    washer: new THREE.CylinderGeometry(M2.washerR, M2.washerR, M2.washerT, 20),
    uHook: new THREE.TorusGeometry(1.55, 0.28, 8, 16, Math.PI * 1.25),
    standoff: new THREE.CylinderGeometry(M2.couplerR, M2.couplerR, cLen, 20),
    standoffSeam: new THREE.CylinderGeometry(M2.couplerR + 0.04, M2.couplerR + 0.04, 0.25, 20),
    reedGlass: new THREE.CylinderGeometry(M2.reedD / 2, M2.reedD / 2, 11.2, 16),
    reedEndCap: new THREE.CylinderGeometry(0.65, 0.65, 0.5, 12),
    reedBlade: new THREE.BoxGeometry(0.34, 8.6, 0.16),
    resBody: new THREE.CylinderGeometry(M2.resD / 2, M2.resD / 2, 4.8, 16),
    solderBlob: new THREE.SphereGeometry(0.82, 12, 10),
    halo: new THREE.TorusGeometry(1.85, 0.20, 8, 20),
    spacerDisc: stlDataToThreeGeometry(
      buildM2SpacerDiscMeshData({ od: m2State.discOd, bore: m2State.discBore, pcd: M2.pcd, thick: M2.spacerThick })
    ),
    topCollar: stlDataToThreeGeometry(
      buildM2TopEpoxyCollarMeshData({ pcd: M2.pcd, bore: m2State.discBore })
    )
  };
  sharedGeos.uHook.rotateX(Math.PI / 2);
  sharedGeos.solderBlob.scale(1.0, 1.35, 1.0);

  // =========================================================================
  // 1. MODULAR 250 mm TRIANGULAR TRUSS SEGMENTS (3 x M2 RODS + NODES + SPACERS)
  // =========================================================================
  for (let m = 0; m < mods; m++) {
    const modGroup = new THREE.Group();
    const yBase = m * M2.modLen;
    const yOff = m * explodeGap;
    modGroup.position.y = yBase + yOff;
    root.add(modGroup);

    // 3 x M2 Brass Threaded Rods (250 mm each)
    const rodGeo = new THREE.CylinderGeometry(M2.rodR, M2.rodR, M2.modLen, 14);
    for (let r = 0; r < 3; r++) {
      const rodMesh = new THREE.Mesh(rodGeo, mats.brassRod);
      rodMesh.position.set(rodsXZ[r].x, M2.modLen / 2, rodsXZ[r].z);
      rodMesh.castShadow = true;
      modGroup.add(rodMesh);
    }

    // Mid-module & end spacer discs (every 125 mm + abutting 250 mm joints)
    const spacerLocalYs = [125.0 - M2.spacerThick / 2];
    if (m === 0) spacerLocalYs.push(2.0);
    if (m > 0) spacerLocalYs.push(cLen / 2); // Directly above lower standoff
    if (m < mods - 1) spacerLocalYs.push(M2.modLen - cLen / 2 - M2.spacerThick); // Directly below upper standoff
    if (m === mods - 1) spacerLocalYs.push(M2.modLen - 4.0);

    for (const sy of spacerLocalYs) {
      const disc = new THREE.Mesh(sharedGeos.spacerDisc, mats.spacerPetg);
      disc.position.y = sy;
      disc.castShadow = true;
      disc.receiveShadow = true;
      modGroup.add(disc);
    }

    // 10 Nodes per 250 mm module (12.5, 37.5 ... 237.5 mm)
    // Strictly vertical & centered coaxial layout on (x = 0, z = 0):
    //   - Lower clamp nuts on Rod 1 (GND) connect bottom lead of centered vertical reed switch
    //   - Open-air center solder tack joins top reed lead to bottom resistor lead on centerline (0, 0)
    //   - Centered vertical E24 axial resistor rises coaxially above reed switch
    //   - Higher Y-axis clamp nuts (+17.2 mm) on Rod 2 (ODD) or Rod 3 (EVEN) connect top resistor lead
    for (let n = 0; n < M2.nodesPerMod; n++) {
      const localY = M2.firstNodeY + n * M2.nodePitch;
      const worldY = yBase + localY;
      const isOdd = n % 2 === 0;
      const channel = isOdd ? 'ODD' : 'EVEN';
      const k = m * M2.pairsPerMod + Math.floor(n / 2) + 1;

      const pGnd = rodsXZ[0];
      const pCh = isOdd ? rodsXZ[1] : rodsXZ[2];

      // Small end-cell clearance shift adjacent to 250 mm standoff + abutting 2 mm spacer discs
      const halfJoint = cLen / 2 + M2.spacerThick; // 7.0 mm @ 10 mm coupler, 6.0 mm @ 8 mm
      let yShift = 0;
      if (m > 0 && n === 0) yShift = Math.max(0, halfJoint - 1.6);
      if (m < mods - 1 && n === M2.nodesPerMod - 1) yShift = -Math.max(0, halfJoint - 1.0);
      const yCell = localY + yShift;

      const yReedNut = yCell - 8.2;    // Lower clamp nuts on Rod 1 (GND)
      const yReedBot = yCell - 7.4;    // Bottom of centered vertical reed glass
      const yReedTop = yCell + 3.8;    // Top of centered vertical reed glass (11.2 mm glass + caps)
      const yReedMid = (yReedBot + yReedTop) / 2;
      const ySolder = yCell + 4.3;     // Open-air center solder tack on (0, 0)
      const yResBot = yCell + 4.8;     // Bottom of centered vertical E24 resistor
      const yResTop = yCell + 9.6;     // Top of centered vertical E24 resistor (4.8 mm body)
      const yResMid = (yResBot + yResTop) / 2;
      const yResNut = yCell + 9.0;     // Higher Y-axis clamp nuts (+17.2 mm) on Rod 2 / Rod 3

      // Clamp 1 (LOWER Y) on Rod 1 (GND) pointing radially inward toward center (0, 0)
      const angleToCenterFromGnd = Math.atan2(pGnd.z, -pGnd.x);
      addClampAssembly(modGroup, pGnd.x, yReedNut, pGnd.z, angleToCenterFromGnd, mats, sharedGeos);

      // Clamp 2 (HIGHER Y) on Rod 2 (ODD) or Rod 3 (EVEN) pointing radially inward toward center (0, 0)
      const angleToCenterFromCh = Math.atan2(pCh.z, -pCh.x);
      addClampAssembly(modGroup, pCh.x, yResNut, pCh.z, angleToCenterFromCh, mats, sharedGeos);

      // Strictly Vertical & Centered Glass Reed Switch on (x = 0, z = 0)
      const glassMesh = new THREE.Mesh(sharedGeos.reedGlass, mats.reedGlass);
      glassMesh.position.set(0, yReedMid, 0);

      const capBot = new THREE.Mesh(sharedGeos.reedEndCap, mats.tinnedLead);
      capBot.position.set(0, yReedBot - 0.15, 0);
      const capTop = new THREE.Mesh(sharedGeos.reedEndCap, mats.tinnedLead);
      capTop.position.set(0, yReedTop + 0.15, 0);

      const bladeMesh = new THREE.Mesh(sharedGeos.reedBlade, mats.reedBladeIdle);
      bladeMesh.position.set(0, yReedMid, 0);

      const haloMesh = new THREE.Mesh(sharedGeos.halo, isOdd ? mats.haloOdd : mats.haloEven);
      haloMesh.position.set(0, yReedMid, 0);
      haloMesh.rotation.x = Math.PI / 2;
      haloMesh.visible = false;

      modGroup.add(glassMesh, capBot, capTop, bladeMesh, haloMesh);
      m2Ctx.reedNodes.push({ channel, k, y: worldY, bladeMesh, haloMesh });

      // Strictly Centered Open-Air Solder Tack on (x = 0, z = 0)
      const solderMesh = new THREE.Mesh(sharedGeos.solderBlob, mats.solderTin);
      solderMesh.position.set(0, ySolder, 0);
      modGroup.add(solderMesh);

      // Strictly Vertical & Centered 1/4W E24 Axial Resistor coaxially above reed on (x = 0, z = 0)
      const resMesh = new THREE.Mesh(sharedGeos.resBody, isOdd ? mats.resOdd : mats.resEven);
      resMesh.position.set(0, yResMid, 0);
      modGroup.add(resMesh);

      // Bottom tinned lead: Rod 1 (GND) lower clamp -> horizontal radial to (0, 0) -> 90 deg up into reed
      modGroup.add(
        makeWireTube(
          [
            [pGnd.x * 0.72, yReedNut, pGnd.z * 0.72],
            [0, yReedNut, pGnd.z * 0.30],
            [0, yReedNut, 0],
            [0, yReedBot, 0]
          ],
          0.24,
          mats.tinnedLead,
          12
        )
      );

      // Coaxial vertical center stem through open-air solder tack (reed top -> resistor bottom)
      modGroup.add(makeCylinderBetween([0, yReedTop, 0], [0, yResBot, 0], 0.24, mats.tinnedLead, 8));

      // Top tinned lead: vertical resistor top -> crisp radial bend out to higher Rod 2 / Rod 3 clamp nuts
      modGroup.add(
        makeWireTube(
          [
            [0, yResTop, 0],
            [0, yResTop + 0.55, 0],
            [pCh.x * 0.32, yResTop + 0.35, pCh.z * 0.32],
            [pCh.x * 0.72, yResNut, pCh.z * 0.72]
          ],
          0.24,
          mats.tinnedLead,
          12
        )
      );
    }

    // 3 x Ø4.0 mm Round Brass F-F Standoff Couplers at every 250 mm inter-module joint
    if (m < mods - 1) {
      const jointY = (m + 1) * M2.modLen + m * explodeGap + explodeGap * 0.5;
      for (let r = 0; r < 3; r++) {
        const coupler = new THREE.Mesh(sharedGeos.standoff, mats.brassStandoff);
        coupler.position.set(rodsXZ[r].x, jointY, rodsXZ[r].z);
        coupler.castShadow = true;
        root.add(coupler);

        const seam = new THREE.Mesh(sharedGeos.standoffSeam, mats.epdmGasket);
        seam.position.set(rodsXZ[r].x, jointY, rodsXZ[r].z);
        root.add(seam);
      }
    }
  }

  // =========================================================================
  // 2. BOTTOM END CAP, FLOATING SILICONE THERMAL PAD & SILICA GEL PACKET
  // =========================================================================
  const bottomGroup = new THREE.Group();
  bottomGroup.position.y = -m2State.explode * 22.0;
  root.add(bottomGroup);

  const cutRad = (m2State.cutawayDeg * Math.PI) / 180;
  const pvcThetaStart = cutRad / 2;
  const pvcThetaLen = Math.max(0.01, Math.PI * 2 - cutRad);

  // Floating Silicone / Closed-Cell Foam Thermal-Expansion Pad (y = -8 .. 0 mm, unbolted!)
  const padMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(7.4, 7.4, M2.bottomPadH, 28),
    mats.siliconePad
  );
  padMesh.position.y = -M2.bottomPadH / 2;
  bottomGroup.add(padMesh);

  // Labeled Silica Gel Desiccant Packet tucked cleanly inside dry bottom pipe chamber
  const silicaMesh = new THREE.Mesh(new THREE.BoxGeometry(9.5, 16.0, 3.2), mats.silicaPack);
  silicaMesh.position.set(0, -14.5, -3.2);
  silicaMesh.rotation.y = 0.14;
  bottomGroup.add(silicaMesh);

  // 15 mm Pressure PVC Solvent-Welded Bottom End Cap (cutaway synced to inner pipe)
  const capOuterR = M2.innerPipeR + 2.7; // Ø26.7 mm socket OD
  const capH = M2.bottomCapDepth;
  const capWall = new THREE.Mesh(
    new THREE.CylinderGeometry(capOuterR, capOuterR, capH, 40, 1, true, pvcThetaStart, pvcThetaLen),
    mats.pvcCap
  );
  capWall.position.y = -capH / 2 + 4.0;
  bottomGroup.add(capWall);

  const capFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(capOuterR, capOuterR, 4.0, 40, 1, false, pvcThetaStart, pvcThetaLen),
    mats.pvcCap
  );
  capFloor.position.y = -capH + 2.0;
  bottomGroup.add(capFloor);

  // External Nylon Float Bottom Stop Collar (aligns float magnet with Node 1 at y = 12.5 mm)
  const stopCollar = new THREE.Mesh(
    new THREE.TorusGeometry(M2.innerPipeR + 1.4, 1.4, 12, 32),
    mats.epdmGasket
  );
  stopCollar.rotation.x = Math.PI / 2;
  stopCollar.position.y = 1.5;
  bottomGroup.add(stopCollar);

  // =========================================================================
  // 3. INNER 15 mm CLASS 18 PRESSURE PVC PIPE (CUTAWAY) & OUTER SHROUD OPTION
  // =========================================================================
  const topRise = m2State.topStub ? M2.topStubLen : 12.5;
  const pipeTopY = totalExplodedLen + (m2State.topStub ? 16.0 : 4.0);
  const pipeBotY = -M2.bottomCapDepth + 6.0;
  const pipeTotalH = pipeTopY - pipeBotY;

  if (m2State.showPvc) {
    // Outer wall & inner bore shell for realistic wall thickness visualization
    const pipeOut = new THREE.Mesh(
      new THREE.CylinderGeometry(M2.innerPipeR, M2.innerPipeR, pipeTotalH, 40, 1, true, pvcThetaStart, pvcThetaLen),
      mats.pvcInner
    );
    pipeOut.position.y = pipeBotY + pipeTotalH / 2;
    root.add(pipeOut);

    const pipeIn = new THREE.Mesh(
      new THREE.CylinderGeometry(pipeInnerR, pipeInnerR, pipeTotalH, 40, 1, true, pvcThetaStart, pvcThetaLen),
      mats.pvcInner
    );
    pipeIn.position.y = pipeBotY + pipeTotalH / 2;
    root.add(pipeIn);

    // Cutaway end-cap ring rim at top & bottom of pipe wall
    const rimGeo = new THREE.RingGeometry(pipeInnerR, M2.innerPipeR, 40, 1, pvcThetaStart - Math.PI / 2, pvcThetaLen);
    const rimTop = new THREE.Mesh(rimGeo, mats.pvcCap);
    rimTop.rotation.x = -Math.PI / 2;
    rimTop.position.y = pipeTopY;
    root.add(rimTop);
  }

  // Optional Perforated 65 mm or 80 mm Outer PVC Shroud (with real 50 mm pitch perforation holes!)
  if (m2State.shroud !== 'none') {
    const shR = m2State.shroud === '80' ? 44.45 : 37.65;
    const shH = totalExplodedLen + 26.0;
    const shCut = Math.max(cutRad, (170 * Math.PI) / 180);
    const shStart = shCut / 2;
    const shLen = Math.PI * 2 - shCut;
    const shroudMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(shR, shR, shH, 44, 1, true, shStart, shLen),
      mats.pvcShroud
    );
    shroudMesh.position.y = -4.0 + shH / 2;
    root.add(shroudMesh);

    // Perforation hole rings every 50 mm + top headspace vents
    const holeGeo = new THREE.CylinderGeometry(3.0, 3.0, 2.6, 12);
    holeGeo.rotateZ(Math.PI / 2);
    for (let hy = 25; hy <= totalExplodedLen + 10; hy += 50) {
      for (const angDeg of [135, 225, 180]) {
        const rad = (angDeg * Math.PI) / 180;
        const hm = new THREE.Mesh(holeGeo, mats.epdmGasket);
        hm.position.set(shR * Math.sin(rad), hy, shR * Math.cos(rad));
        hm.rotation.y = rad + Math.PI / 2;
        root.add(hm);
      }
    }
  }

  // =========================================================================
  // 4. TOP-CAP ANCHOR: STUB, STL EPOXY COLLAR, EPOXY PLUG, IP65 BOX, NANO/ESP32
  // =========================================================================
  const topGroup = new THREE.Group();
  topGroup.position.y = totalExplodedLen + m2State.explode * 30.0;
  root.add(topGroup);

  // Optional 40 mm M2 Top Anchor Stub (3 couplers at y = rodLen + 3 x 40 mm rods)
  const stubRodH = m2State.topStub ? M2.topStubLen : 12.5;
  if (m2State.topStub) {
    for (let r = 0; r < 3; r++) {
      const c = new THREE.Mesh(sharedGeos.standoff, mats.brassStandoff);
      c.position.set(rodsXZ[r].x, 0, rodsXZ[r].z);
      topGroup.add(c);

      const ext = new THREE.Mesh(
        new THREE.CylinderGeometry(M2.rodR, M2.rodR, stubRodH, 12),
        mats.brassRod
      );
      ext.position.set(rodsXZ[r].x, stubRodH / 2, rodsXZ[r].z);
      topGroup.add(ext);
    }
  }

  const capBaseY = m2State.topStub ? 16.0 : 2.0;

  // Teal STL-Generated M2 Top-Cap Drill Guide & Epoxy Potting Collar (pour funnel faces +Z!)
  const collarMesh = new THREE.Mesh(sharedGeos.topCollar, mats.collarPetg);
  // Orient flange at top (capBaseY + 2) and spigot dipping 10 mm into pipe
  collarMesh.rotation.z = Math.PI;
  collarMesh.position.y = capBaseY + 2.0;
  topGroup.add(collarMesh);

  // Translucent Amber 15 mm Marine-Epoxy Vapour-Seal Plug inside top of pipe
  const epoxyMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(pipeInnerR - 0.15, pipeInnerR - 0.15, M2.epoxyPlugH, 32),
    mats.epoxyAmber
  );
  epoxyMesh.position.y = capBaseY - M2.epoxyPlugH / 2;
  topGroup.add(epoxyMesh);

  // PVC Top Reducer Cap + EPDM Waterproof Gasket
  const topPvcCap = new THREE.Mesh(
    new THREE.CylinderGeometry(16.0, 14.5, M2.pvcCapH + 6.0, 36),
    mats.pvcCap
  );
  topPvcCap.position.y = capBaseY + 1.0;
  topGroup.add(topPvcCap);

  const gasket = new THREE.Mesh(
    new THREE.CylinderGeometry(15.2, 15.2, M2.gasketH, 32),
    mats.epdmGasket
  );
  gasket.position.y = capBaseY + 6.0 + M2.gasketH / 2;
  topGroup.add(gasket);

  // IP65 Enclosure (85 x 58 x 36 mm) seated cleanly atop EPDM gasket
  const boxFloorY = capBaseY + 6.0 + M2.gasketH;
  const ip65Floor = new THREE.Mesh(new THREE.BoxGeometry(M2.ip65W, M2.ip65FloorT, M2.ip65D), mats.ip65Rim);
  ip65Floor.position.y = boxFloorY + M2.ip65FloorT / 2;
  topGroup.add(ip65Floor);

  const ip65Shell = new THREE.Mesh(new THREE.BoxGeometry(M2.ip65W, M2.ip65H, M2.ip65D), mats.ip65Box);
  ip65Shell.position.y = boxFloorY + M2.ip65H / 2;
  topGroup.add(ip65Shell);

  // PG7 Cable Gland on -X wall of IP65 box
  const gland = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 14.0, 16), mats.epdmGasket);
  gland.rotation.z = Math.PI / 2;
  gland.position.set(-M2.ip65W / 2 - 7.0, boxFloorY + 16.0, 0);
  topGroup.add(gland);

  // 3 x M2 Ring Terminals / Solder Lugs + Double Lock Nuts anchoring the 3 rods inside IP65 floor
  const lugY = boxFloorY + M2.ip65FloorT + 2.8;
  const lugMats = [mats.wireGnd, mats.wireOdd, mats.wireEven];
  const lugPositions = [];
  for (let r = 0; r < 3; r++) {
    const rx = rodsXZ[r].x;
    const rz = rodsXZ[r].z;
    // Lower + upper M2 lock nuts + washer
    const n1 = new THREE.Mesh(sharedGeos.nut, mats.brassNut);
    n1.position.set(rx, lugY - 1.4, rz);
    const n2 = new THREE.Mesh(sharedGeos.nut, mats.brassNut);
    n2.position.set(rx, lugY + 1.4, rz);
    const lugRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.45, 8, 18), mats.solderTin);
    lugRing.rotation.x = Math.PI / 2;
    lugRing.position.set(rx, lugY, rz);
    const lugTab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 2.2), mats.solderTin);
    lugTab.position.set(rx + 3.0, lugY, rz);
    topGroup.add(n1, n2, lugRing, lugTab);
    lugPositions.push([rx + 4.8, lugY, rz]);
  }

  // Controller Board inside +X bay of IP65 box (Nano 5V OR ESP32 + ADS1115 option!)
  const pcbY = boxFloorY + M2.ip65FloorT + 7.5;
  if (m2State.controller === 'nano5v') {
    const nano = new THREE.Mesh(new THREE.BoxGeometry(18.0, 2.0, 43.0), mats.nanoPcb);
    nano.position.set(22.0, pcbY, 0);
    topGroup.add(nano);
  } else {
    const esp = new THREE.Mesh(new THREE.BoxGeometry(25.5, 2.2, 46.0), mats.esp32Pcb);
    esp.position.set(24.0, pcbY, 0);
    const ads = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.8, 25.0), mats.ads1115Pcb);
    ads.position.set(-24.0, pcbY, -8.0);
    topGroup.add(esp, ads);
  }

  // Dual 10 kOhm (1%) Pull-Up Resistors + Dual 100 nF Ceramic Filter Caps on A0 (ODD) & A1 (EVEN)
  for (let ch = 0; ch < 2; ch++) {
    const cz = ch === 0 ? -9.0 : 9.0;
    const puRes = new THREE.Mesh(sharedGeos.resBody, ch === 0 ? mats.resOdd : mats.resEven);
    puRes.rotation.z = Math.PI / 2;
    puRes.position.set(9.5, pcbY + 2.5, cz);
    topGroup.add(puRes);

    // 100 nF Amber Ceramic Disc Filter Cap (A0/A1 -> GND)
    const capDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 1.6, 16), mats.ceramicCap);
    capDisc.rotation.x = Math.PI / 2;
    capDisc.position.set(11.0, pcbY + 6.5, cz + (ch === 0 ? 3.5 : -3.5));
    topGroup.add(capDisc);

    // Color-coded harness wire from M2 ring lug to controller A0 / A1 + GND
    const rodIdx = ch + 1;
    topGroup.add(
      makeWireTube(
        [
          lugPositions[rodIdx],
          [8.0, lugY + 5.0, cz],
          [16.0, pcbY + 2.0, cz]
        ],
        0.55,
        lugMats[rodIdx],
        12
      )
    );
  }
  // Rod 1 (GND) harness wire to controller GND
  topGroup.add(
    makeWireTube(
      [
        lugPositions[0],
        [7.0, lugY + 4.5, -14.0],
        [16.0, pcbY + 1.5, -16.0]
      ],
      0.55,
      mats.wireGnd,
      12
    )
  );

  // =========================================================================
  // 5. MAGNETIC RING FLOAT + FLUX TORUS + WATER COLUMN (DYNAMIC GROUPS)
  // =========================================================================
  const floatGroup = new THREE.Group();
  const floatLathePts = [
    new THREE.Vector2(M2.floatID / 2, -M2.floatH / 2 + 2),
    new THREE.Vector2(M2.floatOD / 2 - 2, -M2.floatH / 2),
    new THREE.Vector2(M2.floatOD / 2, -M2.floatH / 2 + 3),
    new THREE.Vector2(M2.floatOD / 2, M2.floatH / 2 - 3),
    new THREE.Vector2(M2.floatOD / 2 - 2, M2.floatH / 2),
    new THREE.Vector2(M2.floatID / 2, M2.floatH / 2 - 2),
    new THREE.Vector2(M2.floatID / 2, -M2.floatH / 2 + 2)
  ];
  const floatBody = new THREE.Mesh(
    new THREE.LatheGeometry(floatLathePts, 36, pvcThetaStart, pvcThetaLen),
    mats.floatBody
  );
  floatGroup.add(floatBody);

  // Embedded Ferrite Ring Magnet centered vertically inside float
  const magRing = new THREE.Mesh(
    new THREE.CylinderGeometry(M2.floatID / 2 + 4.5, M2.floatID / 2 + 4.5, 6.0, 32, 1, true, pvcThetaStart, pvcThetaLen),
    mats.magnetFerrite
  );
  floatGroup.add(magRing);

  // Magnetic Flux Torus (toggleable)
  const fluxTorus = new THREE.Mesh(new THREE.TorusGeometry(14.0, 6.5, 10, 24), mats.fluxLines);
  fluxTorus.rotation.x = Math.PI / 2;
  fluxTorus.visible = m2State.showFlux;
  floatGroup.add(fluxTorus);

  m2Ctx.floatGroup = floatGroup;
  root.add(floatGroup);

  // Water Column + Meniscus (lightweight MeshStandardMaterial — zero WebGL compositor stall!)
  const waterGroup = new THREE.Group();
  const waterR = m2State.shroud === '80' ? 40.0 : m2State.shroud === '65' ? 33.2 : 34.0;
  const waterCyl = new THREE.Mesh(new THREE.CylinderGeometry(waterR, waterR, 1.0, 36), mats.waterLiquid);
  waterCyl.name = 'waterCyl';
  const waterTop = new THREE.Mesh(new THREE.RingGeometry(M2.innerPipeR + 0.5, waterR, 36), mats.waterMeniscus);
  waterTop.rotation.x = -Math.PI / 2;
  waterTop.name = 'waterTop';
  waterGroup.add(waterCyl, waterTop);
  waterGroup.visible = m2State.showWater;
  m2Ctx.waterGroup = waterGroup;
  root.add(waterGroup);

  // =========================================================================
  // 6. 3D ENGINEERING DIMENSION CALLOUTS (TOGGLEABLE)
  // =========================================================================
  dims.visible = m2State.showDims;
  dims.add(
    makeBadgeSprite(
      '3×M2 TRIANGULAR TRUSS',
      '9.5mm PCD · 8.23mm C-to-C · 25mm Pitch',
      '#eab308',
      [54, totalExplodedLen * 0.52, 0],
      78
    ),
    makeBadgeSprite(
      'y = 250 mm STANDOFFS',
      `3× Ø4.0×${cLen}mm Brass + Ø${m2State.discOd.toFixed(1)} Discs`,
      '#38bdf8',
      [-48, 250 + explodeGap * 0.5, 10],
      68
    ),
    makeBadgeSprite(
      'CENTERED VERTICAL STACK',
      'Reed + Res @ (0,0) · Res Nuts +17mm Y',
      '#34d399',
      [44, 212.5, 12],
      66
    ),
    makeBadgeSprite(
      'TOP-CAP EPOXY + 100nF',
      m2State.controller === 'nano5v' ? 'Nano 5V · 10kΩ PU · Rigid Top Anchor' : 'ESP32+ADS1115 · 16-bit I2C · Rigid Top',
      '#f59e0b',
      [58, totalExplodedLen + 46, 0],
      76
    ),
    makeBadgeSprite(
      'THERMAL FLOAT + SILICA',
      'Unbolted Silicone Pad · Dry 240kΩ Guard',
      '#fb7185',
      [-50, -8, 12],
      72
    )
  );

  // Pulsing 3D Focus Beacon (for DRC / Pre-Build / BOM tap-to-focus)
  if (!m2Ctx.beacon) {
    const bGeo = new THREE.RingGeometry(10.0, 12.2, 32);
    const bMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.0 });
    const bMesh = new THREE.Mesh(bGeo, bMat);
    bMesh.rotation.x = Math.PI / 2;
    m2Ctx.beacon = bMesh;
    m2Ctx.scene.add(bMesh);
  }

  updateM2FloatVisual(m2State.floatY);
  if (m2Ctx.renderer) m2Ctx.renderer.shadowMap.needsUpdate = true;
  m2Ctx.needsRender = true;
}

/** Smoothly updates magnetic ring float height, water meniscus, and exploded mapping without scene rebuild. */
export function updateM2FloatVisual(floatY) {
  if (!m2Ctx.floatGroup || !m2Ctx.waterGroup) return;
  const explodeGap = m2State.explode * 42.0;
  const modIdx = Math.min(m2State.modules - 1, Math.floor(Math.max(0, floatY) / M2.modLen));
  const visualY = floatY + modIdx * explodeGap;

  m2Ctx.floatGroup.position.y = visualY;

  const waterBase = -M2.bottomCapDepth + 6.0;
  const h = Math.max(2.0, visualY - waterBase);
  const cyl = m2Ctx.waterGroup.getObjectByName('waterCyl');
  const top = m2Ctx.waterGroup.getObjectByName('waterTop');
  if (cyl && top) {
    cyl.scale.y = h;
    cyl.position.y = waterBase + h / 2;
    top.position.y = visualY;
  }

  m2Ctx.waterGroup.visible = m2State.showWater;
  if (m2Ctx.floatGroup.children[2]) {
    m2Ctx.floatGroup.children[2].visible = m2State.showFlux;
  }
  if (m2Ctx.renderer) m2Ctx.renderer.shadowMap.needsUpdate = true;
  m2Ctx.needsRender = true;
}

/** Highlights active closed ODD (cyan) and EVEN (emerald) reed switches inside the 3D truss. */
export function highlightM2ActiveReeds(closedOddSet, closedEvenSet) {
  const mats = m2Ctx.mats;
  if (!mats) return;
  for (const node of m2Ctx.reedNodes) {
    const active = node.channel === 'ODD' ? closedOddSet.has(node.k) : closedEvenSet.has(node.k);
    node.bladeMesh.material = active
      ? (node.channel === 'ODD' ? mats.reedBladeOdd : mats.reedBladeEven)
      : mats.reedBladeIdle;
    node.haloMesh.visible = active;
  }
  m2Ctx.needsRender = true;
}
