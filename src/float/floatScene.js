/**
 * Extreme-Fidelity 3D PBR Scene, Live Archimedes Waterline Physics & Multi-Axis Explosion
 * for the Sealed PVC Magnetic Float & Buoyancy Mechanism Viewer.
 *
 * Models all 4 switchable architectures at 1:1 mm AS/NZS 1477 scale:
 *   1. compact_dn40 : Direct-on-DN15 Sealed DN40 Air Pontoon (40x20 reducers + STL 6-magnet carrier)
 *   2. pontoon_dn50 : Sealed DN50 PVC Air Pontoon around DN25 core (50x25 reducers)
 *   3. foam_collar  : Closed-Cell EVA/PE Foam Collar around epoxy-potted PDF DN25 + 25x20 core
 *   4. pdf_as_drawn : Exact PDF Report Baseline (DN25 + 2x reamed 25x20 on DN20 — floods & sinks!)
 */
import * as THREE from 'three';
import { createMetricThreadBumpTexture, createPolyolefinBumpTexture, createPvcPipeTexture } from '../three/textures.js';
import {
  AS1477,
  FLOAT_MAT,
  getFloatMagnetArray,
  evaluateFloatAudit,
  computeRingMagneticFieldMt,
  computeEffectiveReedFieldMt
} from './floatPhysics.js';
import {
  buildFloatCarrierBaseMeshData,
  buildFloatCarrierLidMeshData,
  getFloatCarrierSpecs,
  buildVerticalCoreMeshData,
  buildVerticalSleeveMeshData,
  getVerticalCarrierSpecs
} from './floatStl.js';
import { floatState, floatCtx, floatCamLerp } from './floatState.js';

function createFloatPbrMaterials() {
  const pvcTex = createPvcPipeTexture();
  const threadTex = createMetricThreadBumpTexture();
  threadTex.repeat.set(1, 24);
  const foamTex = createPolyolefinBumpTexture();
  foamTex.repeat.set(6, 10);

  return {
    pvcPipe: new THREE.MeshStandardMaterial({
      map: pvcTex,
      color: 0xe2e8f0,
      roughness: 0.34,
      metalness: 0.03,
      side: THREE.DoubleSide
    }),
    pvcInnerTrans: new THREE.MeshStandardMaterial({
      map: pvcTex,
      color: 0xe2e8f0,
      roughness: 0.32,
      metalness: 0.02,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    pvcFitting: new THREE.MeshStandardMaterial({
      color: 0xdbe4ef,
      roughness: 0.28,
      metalness: 0.04,
      side: THREE.DoubleSide
    }),
    pvcPrimerBlue: new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.05
    }),
    pvcOuterJacket: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.30,
      metalness: 0.03,
      side: THREE.DoubleSide
    }),
    airChamberGlow: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.15,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    floodedWater: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.35,
      roughness: 0.20,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    foamCollar: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.78,
      metalness: 0.0,
      bumpMap: foamTex,
      bumpScale: 0.16,
      side: THREE.DoubleSide
    }),
    carrierPetg: new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      roughness: 0.34,
      metalness: 0.06,
      bumpMap: foamTex,
      bumpScale: 0.03
    }),
    carrierLidPetg: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.30,
      metalness: 0.08,
      bumpMap: foamTex,
      bumpScale: 0.03
    }),
    carrierLidXray: new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.14,
      metalness: 0.04,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    glidePtfe: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.02
    }),
    epoxyPot: new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.12,
      transparent: true,
      opacity: 0.62
    }),
    magNorth: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28, metalness: 0.45 }),
    magSouth: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.28, metalness: 0.45 }),
    magNickel: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.92 }),
    brassRod: new THREE.MeshStandardMaterial({
      color: 0xd9ad42,
      metalness: 0.90,
      roughness: 0.26,
      bumpMap: threadTex,
      bumpScale: 0.08
    }),
    reedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      roughness: 0.08,
      transparent: true,
      opacity: 0.72
    }),
    reedIdle: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }),
    reedActive: new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.9,
      metalness: 0.4,
      roughness: 0.2
    }),
    haloActive: new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    spacerDisc: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.38 }),
    stopCollar: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }),
    shroudWall: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.5,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    waterBody: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    waterTop: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.40,
      roughness: 0.12,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    }),
    fluxAxial: new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.46 }),
    fluxRadial: new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.52 })
  };
}

function makeHollowCutCylinder(rOut, rIn, h, thetaStart, thetaLen, mat) {
  // LatheGeometry phi=0 starts on +Z (x = r*sin(phi), z = r*cos(phi)), matching CylinderGeometry!
  // Starting at thetaStart = cutRad/2 opens the cutaway cleanly straight toward the front +Z camera!
  const pts = [
    new THREE.Vector2(rIn, -h / 2),
    new THREE.Vector2(rOut, -h / 2),
    new THREE.Vector2(rOut, h / 2),
    new THREE.Vector2(rIn, h / 2),
    new THREE.Vector2(rIn, -h / 2)
  ];
  const geo = new THREE.LatheGeometry(pts, 48, thetaStart, thetaLen);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/** Authentic Holman AS/NZS 1477 Stepped Pressure PVC Reducer Skirt (LatheGeometry with chamfered bore). */
function makeSteppedReducer(rBigOut, rBigIn, rSmallOut, rSmallIn, hBig, hSmall, flipY, thetaStart, thetaLen, mat) {
  const s = flipY ? -1 : 1;
  const pts = [
    new THREE.Vector2(rSmallIn, 0),
    new THREE.Vector2(rSmallOut, 0),
    new THREE.Vector2(rSmallOut, s * (hSmall - 3)),
    new THREE.Vector2(rBigOut, s * (hSmall + 4)),
    new THREE.Vector2(rBigOut, s * (hSmall + hBig)),
    new THREE.Vector2(rBigIn, s * (hSmall + hBig)),
    new THREE.Vector2(rBigIn, s * (hSmall + 2)),
    new THREE.Vector2(rSmallIn + 1.2, s * (hSmall - 2)),
    new THREE.Vector2(rSmallIn, s * (hSmall - 4)),
    new THREE.Vector2(rSmallIn, 0)
  ];
  if (flipY) pts.reverse();
  const geo = new THREE.LatheGeometry(pts, 48, thetaStart, thetaLen);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function stlDataToGeo(meshData) {
  const { verts, faces } = meshData;
  const pos = new Float32Array(faces.length * 9);
  let k = 0;
  for (const [a, b, c] of faces) {
    const p0 = verts[a], p1 = verts[b], p2 = verts[c];
    pos[k++] = p0[0]; pos[k++] = p0[1]; pos[k++] = p0[2];
    pos[k++] = p1[0]; pos[k++] = p1[1]; pos[k++] = p1[2];
    pos[k++] = p2[0]; pos[k++] = p2[1]; pos[k++] = p2[2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a dual-colored Neodymium disc magnet (Red N-pole half, Blue S-pole half, Nickel rim)
 * oriented at arbitrary tilt `alphaDeg` from +Y toward inward radial (-R):
 *   0° = Flat Horizontal (N-Up), +45° = Conical N-Up & In, -45° = Conical N-Up & Out,
 *   +90° = Standing Vertical N-Inward, -90° = Standing Vertical S-Inward (N-Outward).
 * Uses STL-aligned azimuth where ring point sits at (R*cos(ang), y, -R*sin(ang)).
 */
function makeTiltedDiscMagnet(diaMm, thickMm, alphaDeg, angleRad, mats) {
  const g = new THREE.Group();
  const r = diaMm / 2;
  const hHalf = thickMm / 2;
  const nMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, hHalf, 22), mats.magNorth);
  nMesh.position.y = hHalf / 2;
  const sMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 0.96, hHalf, 22), mats.magSouth);
  sMesh.position.y = -hHalf / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r, r, thickMm * 0.92, 22, 1, true), mats.magNickel);
  g.add(nMesh, sMesh, rim);

  const a = (alphaDeg * Math.PI) / 180;
  const sa = Math.sin(a);
  const ca = Math.cos(a);
  const dirN = new THREE.Vector3(-sa * Math.cos(angleRad), ca, sa * Math.sin(angleRad)).normalize();
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirN);
  return g;
}

function makePolarizedDiscMagnet(diaMm, thickMm, polarity, angleRad, mats) {
  return makeTiltedDiscMagnet(diaMm, thickMm, polarity === 'radial' ? 90 : 0, -angleRad, mats);
}

function makeDashedAxis(pA, pB, colorHex) {
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...pA),
    new THREE.Vector3(...pB)
  ]);
  const mat = new THREE.LineDashedMaterial({ color: colorHex, dashSize: 3.0, gapSize: 2.2, transparent: true, opacity: 0.72 });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function disposeObjTree(group) {
  if (!group) return;
  group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
  });
  while (group.children.length) group.remove(group.children[0]);
}

export function initFloatMaterials() {
  floatCtx.mats = createFloatPbrMaterials();
}

export function rebuildFloatScene() {
  const mats = floatCtx.mats;
  if (!mats || !floatCtx.scene) return;

  if (floatCtx.rootGroup) {
    disposeObjTree(floatCtx.rootGroup);
    floatCtx.scene.remove(floatCtx.rootGroup);
  }

  const root = new THREE.Group();
  floatCtx.rootGroup = root;
  floatCtx.reedNodes = [];
  floatCtx.scene.add(root);

  const audit = evaluateFloatAudit(floatState);
  floatCtx.latestAudit = audit;
  const { hydro } = audit;
  const { arch, mag } = hydro;

  const cutRad = (floatState.cutawayDeg * Math.PI) / 180;
  const thetaStart = cutRad / 2;
  const thetaLen = Math.max(0.05, Math.PI * 2 - cutRad);

  const solo = Boolean(floatState.carrierSolo);

  // =========================================================================
  // 1. STATIONARY INNER DN15 SENSOR CONDUIT + 3xM2 CENTERED REED TRUSS
  // =========================================================================
  const stationaryGrp = new THREE.Group();
  stationaryGrp.visible = !solo;
  root.add(stationaryGrp);

  const pipeH = 340;
  const dn15Wall = makeHollowCutCylinder(AS1477.dn15.od / 2, AS1477.dn15.id / 2, pipeH, thetaStart, thetaLen, mats.pvcInnerTrans);
  stationaryGrp.add(dn15Wall);

  // Stationary DN20 middle guide sleeve ONLY on architectures that retain the PDF's DN20 guide pipe
  if (arch.guidePipe.includes('DN20')) {
    const dn20Wall = makeHollowCutCylinder(AS1477.dn20.od / 2, AS1477.dn20.id / 2, pipeH - 12, thetaStart, thetaLen, mats.pvcInnerTrans);
    stationaryGrp.add(dn20Wall);
  }

  // Bottom float stop collar at y = -138 mm (rest height when tank is empty or float SINKS!)
  const stopR = (arch.guidePipe.includes('DN20') ? AS1477.dn20.od : AS1477.dn15.od) / 2;
  const bottomStop = new THREE.Mesh(new THREE.TorusGeometry(stopR + 1.8, 1.8, 12, 36), mats.stopCollar);
  bottomStop.rotation.x = Math.PI / 2;
  bottomStop.position.y = -138;
  stationaryGrp.add(bottomStop);

  // Centered 3xM2 Brass Rod Truss & Vertical Glass Reed Switches at configurable reedPitchMm inside DN15!
  if (floatState.showCore) {
    const rodAngles = [90, 210, 330];
    const rodGeo = new THREE.CylinderGeometry(1.0, 1.0, pipeH - 16, 12);
    for (const deg of rodAngles) {
      const rad = (deg * Math.PI) / 180;
      const rm = new THREE.Mesh(rodGeo, mats.brassRod);
      rm.position.set(4.75 * Math.cos(rad), 0, -4.75 * Math.sin(rad));
      stationaryGrp.add(rm);
    }
    // Spacer discs cleanly positioned at exact half-pitch midpoints so they NEVER collide with a glass reed!
    const pitch = Math.max(8.0, Math.min(65.0, floatState.reedPitchMm || 16.0));
    const spGeo = new THREE.CylinderGeometry(7.75, 7.75, 2.0, 28);
    const spIdx = Math.max(2, Math.round(105 / pitch));
    for (const sy of [-(spIdx + 0.5) * pitch, -0.5 * pitch, (spIdx - 0.5) * pitch]) {
      if (Math.abs(sy) > 152) continue;
      const sp = new THREE.Mesh(spGeo, mats.spacerDisc);
      sp.position.y = sy;
      stationaryGrp.add(sp);
    }
    // Strictly Vertical & Centered Glass Reed Switches at configurable reedPitchMm along (0, 0)
    const glassLen = pitch < 14.5 ? 9.6 : 11.4; // MKA-10110 (10 mm) visual fit for tight <14.5 mm pitch vs MKA-14103 (14 mm)
    const rGlassGeo = new THREE.CylinderGeometry(1.0, 1.0, glassLen, 12);
    const rBladeGeo = new THREE.BoxGeometry(0.36, glassLen * 0.76, 0.16);
    const rHaloGeo = new THREE.TorusGeometry(2.2, 0.24, 8, 20);
    const oddBandMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const evenBandMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const rBandGeo = new THREE.CylinderGeometry(1.06, 1.06, 0.9, 12);
    const maxIdx = Math.floor(145 / pitch);
    for (let idx = -maxIdx; idx <= maxIdx; idx++) {
      const ry = +(idx * pitch).toFixed(2);
      const isEven = (Math.abs(idx) % 2) === 1;
      const rx = pitch < 14.5 ? (isEven ? 0.95 : -0.95) : 0;
      const gMesh = new THREE.Mesh(rGlassGeo, mats.reedGlass);
      gMesh.position.set(rx, ry, 0);
      const bMesh = new THREE.Mesh(rBladeGeo, mats.reedIdle);
      bMesh.position.set(rx, ry, 0);
      const cBand = new THREE.Mesh(rBandGeo, isEven ? evenBandMat : oddBandMat);
      cBand.position.set(rx, ry + glassLen / 2 - 0.5, 0);
      const hMesh = new THREE.Mesh(rHaloGeo, mats.haloActive);
      hMesh.position.set(rx, ry, 0);
      hMesh.rotation.x = Math.PI / 2;
      hMesh.visible = false;
      stationaryGrp.add(gMesh, bMesh, cBand, hMesh);
      floatCtx.reedNodes.push({ y: ry, channel: isEven ? 'EVEN' : 'ODD', bladeMesh: bMesh, haloMesh: hMesh });
    }
  }

  // Optional 65 mm or 80 mm Outer Protective PVC Shroud Envelope
  if (floatState.showShroud && floatState.shroud !== 'none') {
    const shId = floatState.shroud === '80' ? 82.0 : 68.0;
    const shOd = floatState.shroud === '80' ? 88.9 : 75.3;
    const shWall = makeHollowCutCylinder(shOd / 2, shId / 2, pipeH - 20, Math.max(thetaStart, 1.45), Math.min(thetaLen, Math.PI * 2 - 2.9), mats.shroudWall);
    stationaryGrp.add(shWall);
  }

  // =========================================================================
  // 2. MOVING SEALED PVC FLOAT & BUOYANCY MECHANISM ASSEMBLY
  // =========================================================================
  const floatGrp = new THREE.Group();
  floatCtx.floatAssemblyGroup = floatGrp;
  root.add(floatGrp);

  const L = floatState.lengthMm;
  const halfL = L / 2;

  const topCapGrp = new THREE.Group();
  const botCapGrp = new THREE.Group();
  const outerBodyGrp = new THREE.Group();
  const innerCoreGrp = new THREE.Group();
  const magnetRingGrp = new THREE.Group();
  const fluxGrp = new THREE.Group();
  const guidesGrp = new THREE.Group();
  const carrierGuidesGrp = new THREE.Group();
  floatGrp.add(innerCoreGrp, outerBodyGrp, topCapGrp, botCapGrp, magnetRingGrp, fluxGrp, guidesGrp, carrierGuidesGrp);

  const magPivotItems = [];
  let carrierBaseMesh = null;
  let carrierLidMesh = null;
  let yBaseOffset = -3.4;

  const isPontoon = arch.id === 'compact_dn40' || arch.id === 'pontoon_dn50';

  if (isPontoon || solo) {
    // --- HERMETICALLY SEALED DOUBLE-WALL ANNULAR PVC AIR PONTOON ---
    const refArch = isPontoon ? arch : { outerId: 42.7, innerTubeOd: 26.7, innerTubeId: 22.1, outerOd: 48.3, collarOd: 56.0, glideBoreId: 23.4 };
    const rInOut = refArch.innerTubeOd / 2;
    const rInIn = refArch.innerTubeId / 2;
    const rOutOut = refArch.outerOd / 2;
    const rOutIn = refArch.outerId / 2;
    const rCollar = refArch.collarOd / 2;

    if (!solo) {
      // Continuous Sealed Inner PVC Core (water ONLY touches smooth inner bore!)
      innerCoreGrp.add(makeHollowCutCylinder(rInOut, rInIn, L + 26, thetaStart, thetaLen, mats.pvcPipe));

      // Low-friction white PETG/PTFE chamfered anti-silt glide bushings at top & bottom of inner bore
      const glideRIn = refArch.glideBoreId / 2;
      for (const gy of [halfL + 10, -halfL - 10]) {
        const bush = makeHollowCutCylinder(rInIn + 0.1, glideRIn, 6.0, thetaStart, thetaLen, mats.glidePtfe);
        bush.position.y = gy;
        innerCoreGrp.add(bush);
      }

      // Outer Hermetically Sealed Pressure PVC Buoyancy Jacket (DN40 or DN50)
      outerBodyGrp.add(makeHollowCutCylinder(rOutOut, rOutIn, L, thetaStart, thetaLen, mats.pvcOuterJacket));
      // Translucent Dry Trapped Air Chamber Visualization inside the annular void!
      outerBodyGrp.add(makeHollowCutCylinder(rOutIn - 0.3, rInOut + 0.3, L - 4, thetaStart, thetaLen, mats.airChamberGlow));

      // Top & Bottom Solvent-Welded Holman Pressure Reducers (40x20 or 50x25) + Blue Primer Weld Rings!
      const topRed = makeSteppedReducer(rCollar, rOutOut, rInOut + 3.2, rInOut, 18, 16, true, thetaStart, thetaLen, mats.pvcFitting);
      topRed.position.y = halfL + 16;
      topCapGrp.add(topRed);
      const weldTop = new THREE.Mesh(new THREE.TorusGeometry(rOutOut + 0.25, 0.55, 8, 36, thetaLen), mats.pvcPrimerBlue);
      weldTop.rotation.x = Math.PI / 2;
      weldTop.rotation.z = Math.PI / 2 - thetaStart - thetaLen;
      weldTop.position.y = halfL - 1.5;
      topCapGrp.add(weldTop);

      const botRed = makeSteppedReducer(rCollar, rOutOut, rInOut + 3.2, rInOut, 18, 16, false, thetaStart, thetaLen, mats.pvcFitting);
      botRed.position.y = -halfL - 16;
      botCapGrp.add(botRed);
      const weldBot = new THREE.Mesh(new THREE.TorusGeometry(rOutOut + 0.25, 0.55, 8, 36, thetaLen), mats.pvcPrimerBlue);
      weldBot.rotation.x = Math.PI / 2;
      weldBot.rotation.z = Math.PI / 2 - thetaStart - thetaLen;
      weldBot.position.y = -halfL + 1.5;
      botCapGrp.add(weldBot);
    }

    // =========================================================================
    // MULTI-OPTION 2-PART PERMANENT SNAP-LOCK MAGNET CARRIER STUDIO!
    //   Supports live toggling of:
    //     * # of Rings (1 Ring vs 2 Rings stacked ONE VERTICALLY ABOVE THE OTHER!)
    //     * # of Magnets / Ring (3 vs 6, showing open optional pockets clearly!)
    //     * Orientation: Horizontal 0° | Vertical 90° Push-Pull | 45° Conical | Halbach Hybrid
    // =========================================================================
    const orient = floatState.magOrient || 'horiz';
    const rCnt = floatState.ringCount === 1 ? 1 : 2;
    const magArr = getFloatMagnetArray(floatState);
    const od = refArch.outerId > 48 ? 53.3 : 42.2;
    const bore = refArch.innerTubeOd > 30 ? 33.8 : 27.0;
    const lidMat = floatState.xrayLid ? mats.carrierLidXray : mats.carrierLidPetg;

    if (orient === 'vert' || orient === 'halbach') {
      // PRINT DESIGN 2: Vertical 2-Ring Slotted Core (Teal) + Outer Snap-Over Locking Sleeve (Amber/X-Ray)
      const vOpts = { od, bore, magDia: mag.diaMm, magThick: mag.thickMm };
      const vsp = getVerticalCarrierSpecs(vOpts);
      yBaseOffset = -((vsp.zRing1Center + vsp.zRing2Center) / 2); // Centers the 2 stacked rings dead-on y = 0 (±5.5 mm)!

      const coreGeo = stlDataToGeo(buildVerticalCoreMeshData(vOpts));
      carrierBaseMesh = new THREE.Mesh(coreGeo, mats.carrierPetg);
      carrierBaseMesh.position.y = yBaseOffset;
      magnetRingGrp.add(carrierBaseMesh);

      const sleeveGeo = stlDataToGeo(buildVerticalSleeveMeshData({ ...vOpts, printOriented: false }));
      carrierLidMesh = new THREE.Mesh(sleeveGeo, lidMat);
      carrierLidMesh.position.y = yBaseOffset;
      magnetRingGrp.add(carrierLidMesh);

      // In Halbach Hybrid mode, add a subtle horizontal mid-deck shelf ring at y = 0 visually framing the center Horizontal N↑ discs!
      if (orient === 'halbach') {
        const shelf = makeHollowCutCylinder(od / 2 - 0.5, vsp.rBarrel - 0.1, 1.4, 0, Math.PI * 2, mats.carrierPetg);
        shelf.position.y = -yBaseOffset - mag.thickMm / 2 - 0.8;
        carrierBaseMesh.add(shelf);
      }

      // Render every active ring of magnets + crisp radial insertion guide lines!
      for (const ring of magArr.rings) {
        const isVertRing = Math.abs(ring.alphaDeg) >= 60;
        const stepDeg = 360 / ring.count;
        for (let i = 0; i < ring.count; i++) {
          const deg = ring.phaseDeg + i * stepDeg;
          const ang = (deg * Math.PI) / 180;
          const mx = ring.radiusMm * Math.cos(ang);
          const mz = -ring.radiusMm * Math.sin(ang);
          const mObj = makeTiltedDiscMagnet(mag.diaMm, mag.thickMm, ring.alphaDeg, ang, mats);
          mObj.position.set(mx, ring.y0Mm, mz);
          magnetRingGrp.add(mObj);
          magPivotItems.push({
            obj: mObj,
            ang,
            baseR: ring.radiusMm,
            baseY: ring.y0Mm,
            alphaDeg: ring.alphaDeg,
            mode: isVertRing ? 'vert_radial_out' : 'halbach_mid'
          });
          if (isVertRing) {
            carrierGuidesGrp.add(
              makeDashedAxis(
                [ring.radiusMm * Math.cos(ang), ring.y0Mm, -ring.radiusMm * Math.sin(ang)],
                [(ring.radiusMm + 11) * Math.cos(ang), ring.y0Mm, -(ring.radiusMm + 11) * Math.sin(ang)],
                ring.alphaDeg > 0 ? 0xf87171 : 0x38bdf8
              )
            );
          } else {
            carrierGuidesGrp.add(makeDashedAxis([mx, -14, mz], [mx, 14, mz], 0xfbbf24));
          }
        }
      }

      // 3 Amber vertical snap-lock harpoon guide axes at 30°, 150°, 270°
      for (const degSnap of [30, 150, 270]) {
        const angS = (degSnap * Math.PI) / 180;
        const sx = vsp.rFlangeSnapPcd * Math.cos(angS);
        const sz = -vsp.rFlangeSnapPcd * Math.sin(angS);
        carrierGuidesGrp.add(makeDashedAxis([sx, yBaseOffset - 2, sz], [sx, yBaseOffset + 44, sz], 0xf59e0b));
      }
    } else if (orient === 'angle45') {
      // 45° CONICAL HALBACH 2-PART INTERLOCKING FUNNEL CLAMSHELL (Teal Lower 45° Ring + Amber Upper 45° Ring!)
      const rIn = bore / 2;
      const rOut = od / 2;
      const lowerGrp = new THREE.Group();
      const upperGrp = new THREE.Group();

      // Sculpted 45° conical bevel rings with crisp machined CAD crease normals (prints support-free at 45°!)
      const addCrispLathe = (pts, mat) => {
        const g = new THREE.LatheGeometry(pts, 64).toNonIndexed();
        g.computeVertexNormals();
        return new THREE.Mesh(g, mat);
      };
      const botPts = [
        new THREE.Vector2(rIn, -10.0),
        new THREE.Vector2(rOut, -10.0),
        new THREE.Vector2(rOut, -5.6),
        new THREE.Vector2(rIn + 2.2, -1.0),
        new THREE.Vector2(rIn, -1.0),
        new THREE.Vector2(rIn, -10.0)
      ];
      lowerGrp.add(addCrispLathe(botPts, mats.carrierPetg));

      // 3 Raised Snap-Lock Latch Posts on Lower Ring (30°, 150°, 270°)
      const latchGeo = new THREE.BoxGeometry(2.6, 5.2, 3.2);
      const barbGeo = new THREE.ConeGeometry(1.7, 2.2, 4);
      for (const degSnap of [30, 150, 270]) {
        const angS = (degSnap * Math.PI) / 180;
        const rL = rOut - 1.6;
        const post = new THREE.Mesh(latchGeo, mats.carrierPetg);
        post.position.set(rL * Math.cos(angS), -3.2, -rL * Math.sin(angS));
        post.rotation.y = angS;
        const barb = new THREE.Mesh(barbGeo, mats.carrierPetg);
        barb.position.set(rL * Math.cos(angS), -0.2, -rL * Math.sin(angS));
        lowerGrp.add(post, barb);
        carrierGuidesGrp.add(makeDashedAxis([rL * Math.cos(angS), -14, -rL * Math.sin(angS)], [rL * Math.cos(angS), 20, -rL * Math.sin(angS)], 0xf59e0b));
      }

      const topPts = [
        new THREE.Vector2(rIn, 1.0),
        new THREE.Vector2(rIn + 2.2, 1.0),
        new THREE.Vector2(rOut, 5.6),
        new THREE.Vector2(rOut, 10.0),
        new THREE.Vector2(rIn, 10.0),
        new THREE.Vector2(rIn, 1.0)
      ];
      upperGrp.add(addCrispLathe(topPts, lidMat));

      // 3 Downward Crown Interlock Claws on Upper Ring (90°, 210°, 330°)
      const clawGeo = new THREE.BoxGeometry(3.2, 5.5, 4.4);
      for (const degK of [90, 210, 330]) {
        const angK = (degK * Math.PI) / 180;
        const rK = rOut - 1.8;
        const claw = new THREE.Mesh(clawGeo, lidMat);
        claw.position.set(rK * Math.cos(angK), 3.0, -rK * Math.sin(angK));
        claw.rotation.y = angK;
        upperGrp.add(claw);
      }

      yBaseOffset = 0;
      carrierBaseMesh = lowerGrp;
      carrierLidMesh = upperGrp;
      magnetRingGrp.add(carrierBaseMesh, carrierLidMesh);

      for (const ring of magArr.rings) {
        const stepDeg = 360 / ring.count;
        for (let i = 0; i < ring.count; i++) {
          const deg = ring.phaseDeg + i * stepDeg;
          const ang = (deg * Math.PI) / 180;
          const mx = ring.radiusMm * Math.cos(ang);
          const mz = -ring.radiusMm * Math.sin(ang);
          const mObj = makeTiltedDiscMagnet(mag.diaMm, mag.thickMm, ring.alphaDeg, ang, mats);
          mObj.position.set(mx, ring.y0Mm, mz);
          magnetRingGrp.add(mObj);
          magPivotItems.push({
            obj: mObj,
            ang,
            baseR: ring.radiusMm,
            baseY: ring.y0Mm,
            alphaDeg: ring.alphaDeg,
            mode: 'angle45_split'
          });
          carrierGuidesGrp.add(makeDashedAxis([mx, -16, mz], [mx, 18, mz], 0x38bdf8));
        }
      }
    } else if (orient === 'tapered') {
      // TALL 9-DECK GAUSSIAN-TAPERED PETG SPINE CARRIER (Engineered for 50.0 mm Reed Pitch!)
      const rIn = bore / 2;
      const rOut = od / 2;
      const spanH = magArr.rings.length > 1
        ? magArr.rings[magArr.rings.length - 1].y0Mm - magArr.rings[0].y0Mm
        : 120;
      const spineH = spanH + 12.0;

      const spineGrp = new THREE.Group();
      // Thin inner PETG centering sleeve hugging the DN20/DN25 inner tube
      spineGrp.add(makeHollowCutCylinder(rIn + 1.35, rIn, spineH, 0, Math.PI * 2, mats.carrierPetg));
      // 3 Structural vertical rib pillars at 30°, 150°, 270° (clear of staggered 0/60° magnet pockets!)
      const ribRad = (rOut - rIn) - 1.2;
      const ribGeo = new THREE.BoxGeometry(ribRad, spineH, 2.6);
      for (const degRib of [30, 150, 270]) {
        const angR = (degRib * Math.PI) / 180;
        const rMid = rIn + 0.8 + ribRad / 2;
        const rib = new THREE.Mesh(ribGeo, mats.carrierPetg);
        rib.position.set(rMid * Math.cos(angR), 0, -rMid * Math.sin(angR));
        rib.rotation.y = angR;
        spineGrp.add(rib);
        carrierGuidesGrp.add(makeDashedAxis([rMid * Math.cos(angR), -spineH / 2 - 6, -rMid * Math.sin(angR)], [rMid * Math.cos(angR), spineH / 2 + 28, -rMid * Math.sin(angR)], 0xf59e0b));
      }
      // 9 Thin Horizontal Deck Shelves + Bottom Base Collar
      const botFlange = makeHollowCutCylinder(rOut, rIn, 3.0, 0, Math.PI * 2, mats.carrierPetg);
      botFlange.position.y = -spineH / 2 + 1.5;
      spineGrp.add(botFlange);
      for (const ring of magArr.rings) {
        const shelf = makeHollowCutCylinder(rOut - 0.3, rIn + 1.2, 1.3, 0, Math.PI * 2, mats.carrierPetg);
        shelf.position.y = ring.y0Mm - (ring.thickMm || 2) / 2 - 0.65;
        spineGrp.add(shelf);
      }

      // Amber Top Snap-Lock Retaining Collar (locks all 9 decks into the pontoon!)
      const capGrp = new THREE.Group();
      const topCapRing = makeHollowCutCylinder(rOut, rIn, 4.2, 0, Math.PI * 2, lidMat);
      topCapRing.position.y = spineH / 2 + 2.1;
      capGrp.add(topCapRing);
      const lugGeo = new THREE.BoxGeometry(ribRad + 0.4, 7.5, 4.2);
      for (const degRib of [30, 150, 270]) {
        const angR = (degRib * Math.PI) / 180;
        const rMid = rIn + 0.8 + ribRad / 2;
        const lug = new THREE.Mesh(lugGeo, lidMat);
        lug.position.set(rMid * Math.cos(angR), spineH / 2 - 2.0, -rMid * Math.sin(angR));
        lug.rotation.y = angR;
        capGrp.add(lug);
      }

      yBaseOffset = 0;
      carrierBaseMesh = spineGrp;
      carrierLidMesh = capGrp;
      magnetRingGrp.add(carrierBaseMesh, carrierLidMesh);

      // Render all 27 graduated-thickness N↑ discs [1, 2, 4, 5, 5, 5, 4, 2, 1] mm!
      for (const ring of magArr.rings) {
        const dMm = ring.diaMm ?? mag.diaMm;
        const tMm = ring.thickMm ?? mag.thickMm;
        const stepDeg = 360 / ring.count;
        for (let i = 0; i < ring.count; i++) {
          const deg = ring.phaseDeg + i * stepDeg;
          const ang = (deg * Math.PI) / 180;
          const mx = ring.radiusMm * Math.cos(ang);
          const mz = -ring.radiusMm * Math.sin(ang);
          const mObj = makeTiltedDiscMagnet(dMm, tMm, ring.alphaDeg, ang, mats);
          mObj.position.set(mx, ring.y0Mm, mz);
          magnetRingGrp.add(mObj);
          magPivotItems.push({
            obj: mObj,
            ang,
            baseR: ring.radiusMm,
            baseY: ring.y0Mm,
            mode: 'tapered_radial_out'
          });
          carrierGuidesGrp.add(
            makeDashedAxis(
              [ring.radiusMm * Math.cos(ang), ring.y0Mm, -ring.radiusMm * Math.sin(ang)],
              [(ring.radiusMm + 12) * Math.cos(ang), ring.y0Mm, -(ring.radiusMm + 12) * Math.sin(ang)],
              tMm >= 4 ? 0x34d399 : 0x38bdf8
            )
          );
        }
      }
    } else {
      // PRINT DESIGN 1: Horizontal Flat 1-Ring OR Vertically Stacked 2-Ring Castle-Crown Snap-Lock Clamshell!
      const sepMm = rCnt === 2 ? Math.max(mag.thickMm + 0.5, floatState.horizRingSepMm || 3.0) : null;
      const carrierOpts = { od, bore, magDia: mag.diaMm, magThick: mag.thickMm, magCount: 6, ringCount: rCnt, ringSepMm: sepMm };
      const sp = getFloatCarrierSpecs(carrierOpts);
      yBaseOffset = -(sp.zMagFloor + sp.stackThick / 2);

      const baseGeo = stlDataToGeo(buildFloatCarrierBaseMeshData(carrierOpts));
      carrierBaseMesh = new THREE.Mesh(baseGeo, mats.carrierPetg);
      carrierBaseMesh.position.y = yBaseOffset;
      magnetRingGrp.add(carrierBaseMesh);

      const lidGeo = stlDataToGeo(buildFloatCarrierLidMeshData({ ...carrierOpts, printOriented: false }));
      carrierLidMesh = new THREE.Mesh(lidGeo, lidMat);
      carrierLidMesh.position.y = yBaseOffset;
      magnetRingGrp.add(carrierLidMesh);

      // Render 1 or 2 vertically stacked rings of 3 or 6 flat N-Up magnets (empty pockets stay visibly open!)
      for (let rIdx = 0; rIdx < magArr.rings.length; rIdx++) {
        const ring = magArr.rings[rIdx];
        const stepDeg = 360 / ring.count;
        for (let i = 0; i < ring.count; i++) {
          const deg = ring.phaseDeg + i * stepDeg;
          const ang = (deg * Math.PI) / 180;
          const mx = sp.rPcd * Math.cos(ang);
          const mz = -sp.rPcd * Math.sin(ang);
          const mObj = makeTiltedDiscMagnet(mag.diaMm, mag.thickMm, ring.alphaDeg, ang, mats);
          mObj.position.set(mx, ring.y0Mm, mz);
          magnetRingGrp.add(mObj);
          magPivotItems.push({
            obj: mObj,
            ang,
            baseR: sp.rPcd,
            baseY: ring.y0Mm,
            ringIdx: rIdx,
            ringCount: magArr.rings.length,
            mode: 'horiz_stack'
          });
          carrierGuidesGrp.add(makeDashedAxis([mx, yBaseOffset - 8, mz], [mx, yBaseOffset + sp.zRoofTop + 20, mz], rIdx === 0 ? 0x38bdf8 : 0x34d399));
        }
      }

      // In Helmholtz Wide-Band 2-Ring mode (Δy > magThick + 1 mm), show printable white PETG spacer slugs supporting the upper ring!
      if (rCnt === 2 && sepMm && sepMm > mag.thickMm + 1.1 && magArr.rings.length === 2) {
        const topRing = magArr.rings[1];
        const isStaggered3 = topRing.count === 3;
        const spacerH = Math.max(0.8, isStaggered3 ? sepMm - 0.15 : sepMm - mag.thickMm - 0.15);
        const spacerY = isStaggered3 ? -mag.thickMm / 2 : 0;
        const spacerGeo = new THREE.CylinderGeometry(mag.diaMm * 0.44, mag.diaMm * 0.44, spacerH, 18);
        const stepDeg = 360 / topRing.count;
        for (let i = 0; i < topRing.count; i++) {
          const deg = topRing.phaseDeg + i * stepDeg;
          const ang = (deg * Math.PI) / 180;
          const sx = sp.rPcd * Math.cos(ang);
          const sz = -sp.rPcd * Math.sin(ang);
          const sMesh = new THREE.Mesh(spacerGeo, mats.glidePtfe);
          sMesh.position.set(sx, spacerY, sz);
          magnetRingGrp.add(sMesh);
          magPivotItems.push({
            obj: sMesh,
            ang,
            baseR: sp.rPcd,
            baseY: spacerY,
            ringIdx: 0,
            ringCount: 1,
            mode: 'horiz_stack'
          });
        }
      }

      // 3 Amber dashed snap-lock harpoon engagement axes at 30°, 150°, 270°
      for (const degSnap of [30, 150, 270]) {
        const angS = (degSnap * Math.PI) / 180;
        const sx = sp.rPcd * Math.cos(angS);
        const sz = -sp.rPcd * Math.sin(angS);
        carrierGuidesGrp.add(makeDashedAxis([sx, yBaseOffset - 8, sz], [sx, yBaseOffset + sp.zRoofTop + 22, sz], 0xf59e0b));
      }
    }

    // In Solo Carrier Studio mode, draw crisp reference clearance rings for inner DN20 OD & outer DN40 ID!
    if (solo) {
      const refY = orient === 'vert' || orient === 'halbach' ? yBaseOffset - 1.5 : -10.5;
      const refInner = new THREE.Mesh(
        new THREE.TorusGeometry(rInOut, 0.16, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
      );
      refInner.rotation.x = Math.PI / 2;
      refInner.position.y = refY;
      const refOuter = new THREE.Mesh(
        new THREE.TorusGeometry(rOutIn, 0.16, 8, 64),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.35 })
      );
      refOuter.rotation.x = Math.PI / 2;
      refOuter.position.y = refY;
      magnetRingGrp.add(refInner, refOuter);
    }
  } else {
    // --- PDF DUAL-REDUCER CORE (foam_collar OR pdf_as_drawn) ---
    innerCoreGrp.add(makeHollowCutCylinder(AS1477.dn25.od / 2, AS1477.dn25.id / 2, L, thetaStart, thetaLen, mats.pvcOuterJacket));

    const skirtA = makeSteppedReducer(20.75, 16.75, 17.0, 13.55, 28, 24, false, thetaStart, thetaLen, mats.pvcFitting);
    skirtA.position.y = -halfL - 22;
    botCapGrp.add(skirtA);

    const skirtB = makeSteppedReducer(20.75, 16.75, 17.0, 13.55, 28, 24, true, thetaStart, thetaLen, mats.pvcFitting);
    skirtB.position.y = halfL + 22;
    topCapGrp.add(skirtB);

    if (arch.id === 'foam_collar') {
      const foamH = Math.max(40, L - 10);
      outerBodyGrp.add(makeHollowCutCylinder(arch.outerOd / 2, AS1477.dn25.od / 2 + 0.15, foamH, thetaStart, thetaLen, mats.foamCollar));
      const potRing = makeHollowCutCylinder(16.65, 13.50, mag.diaMm + 2.5, thetaStart, thetaLen, mats.epoxyPot);
      potRing.position.y = -halfL + 6;
      magnetRingGrp.add(potRing);
    } else {
      outerBodyGrp.add(makeHollowCutCylinder(14.20, 13.40, L + 16, thetaStart, thetaLen, mats.floodedWater));
    }

    const rMagRing = arch.magRadiusMm;
    const yMagPocket = -halfL + 6;
    for (let i = 0; i < mag.count; i++) {
      const ang = (2 * Math.PI * i) / mag.count;
      const mObj = makePolarizedDiscMagnet(mag.diaMm, mag.thickMm, floatState.polarity, ang, mats);
      mObj.position.set(rMagRing * Math.cos(ang), yMagPocket, rMagRing * Math.sin(ang));
      magnetRingGrp.add(mObj);
      magPivotItems.push({ obj: mObj, ang, baseR: rMagRing, baseY: yMagPocket, mode: 'pdf_radial' });
    }
  }

  // =========================================================================
  // 3. LIVE 3D MAGNETIC DIPOLE FLUX LOOPS (FOCUSED AXIAL vs BROKEN 0 mT NULL)
  // =========================================================================
  const yMagLocal = (isPontoon || solo) ? 0 : -halfL + 6;
  const isBrokenNull = audit.magProf.hasCenterNull;
  fluxGrp.position.y = yMagLocal;
  fluxGrp.visible = floatState.showFlux;
  const fluxMat = isBrokenNull ? mats.fluxRadial : mats.fluxAxial;
  const loopCount = (isPontoon || solo) ? (floatState.magsPerRing === 3 ? 3 : 6) : 6;
  for (let i = 0; i < loopCount; i++) {
    const ang = (2 * Math.PI * i) / loopCount;
    const pts = [];
    if (!isBrokenNull) {
      // Focused vertical axial flux bridge passing straight down the center reed at (0, 0)!
      const isTapered = floatState.magOrient === 'tapered';
      const loopR = isTapered ? 10.5 : floatState.magOrient === 'vert' || floatState.magOrient === 'halbach' ? 7.6 : 8.5;
      const loopY = isTapered ? 56.0 : floatState.magOrient === 'vert' || floatState.magOrient === 'halbach' ? 11.5 : 13.5;
      for (let t = 0; t <= 24; t++) {
        const a = (t / 24) * Math.PI * 2;
        const r = loopR + loopR * Math.cos(a);
        const y = loopY * Math.sin(a);
        pts.push(new THREE.Vector3(r * Math.cos(ang), y, -r * Math.sin(ang)));
      }
    } else {
      // Broken 1-ring radial/vertical NULL: flux splits above & below y = 0!
      for (let t = 0; t <= 20; t++) {
        const a = (t / 20) * Math.PI;
        const r = 13.5 * Math.sin(a) + 2.2;
        const y = 13.0 * Math.cos(a);
        pts.push(new THREE.Vector3(r * Math.cos(ang), y + (y >= 0 ? 3.5 : -3.5), -r * Math.sin(ang)));
      }
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !isBrokenNull), 32, solo ? 0.20 : 0.24, 6, !isBrokenNull);
    fluxGrp.add(new THREE.Mesh(geo, fluxMat));
  }

  // CAD Dashed Explosion Axis Lines (full float)
  guidesGrp.add(
    makeDashedAxis([0, -halfL - 70, 0], [0, halfL + 70, 0], 0x38bdf8),
    makeDashedAxis([arch.outerOd / 2 + 4, -halfL - 55, 0], [arch.outerOd / 2 + 4, halfL + 55, 0], 0xeab308)
  );

  // =========================================================================
  // 4. TRANSLUCENT TANK WATER COLUMN + MENISCUS SURFACE
  // =========================================================================
  const waterGrp = new THREE.Group();
  const wR = 64.0;
  const wCyl = new THREE.Mesh(new THREE.CylinderGeometry(wR, wR, 1.0, 44), mats.waterBody);
  wCyl.name = 'wCyl';
  const wTop = new THREE.Mesh(new THREE.RingGeometry(AS1477.dn15.od / 2 + 0.6, wR, 44), mats.waterTop);
  wTop.rotation.x = -Math.PI / 2;
  wTop.name = 'wTop';
  waterGrp.add(wCyl, wTop);
  waterGrp.visible = floatState.showWater && !solo;
  floatCtx.waterGroup = waterGrp;
  root.add(waterGrp);

  floatCtx.explodeRefs = {
    topCapGrp,
    botCapGrp,
    outerBodyGrp,
    magnetRingGrp,
    guidesGrp,
    carrierGuidesGrp,
    carrierBaseMesh,
    carrierLidMesh,
    yBaseOffset,
    carrierOrient: floatState.magOrient || 'horiz',
    magPivotItems,
    yMagLocal,
    halfL,
    solo
  };

  applyFloatExplode(floatState.explode);
  updateFloatWaterline();
  if (floatCtx.renderer) floatCtx.renderer.shadowMap.needsUpdate = true;
  floatCtx.needsRender = true;
}

/** Smoothly applies 0..100% multi-axis explosion tailored to the active 2-part carrier architecture! */
export function applyFloatExplode(e) {
  const refs = floatCtx.explodeRefs;
  if (!refs) return;
  const v = Math.max(0, Math.min(1, e));

  refs.topCapGrp.position.y = 46 * v;
  refs.botCapGrp.position.y = -46 * v;
  refs.outerBodyGrp.position.z = -24 * v;
  refs.magnetRingGrp.position.y = refs.solo ? 0 : 10 * v;
  refs.guidesGrp.visible = !refs.solo && v > 0.04;
  refs.carrierGuidesGrp.visible = Boolean(refs.carrierBaseMesh) && v > 0.04;

  if (refs.carrierBaseMesh && refs.carrierLidMesh) {
    if (refs.carrierOrient === 'tapered') {
      // Tall 9-Deck Tapered Spine: Amber top cap lifts UP, 27 graduated discs glide radially OUTWARD!
      refs.carrierBaseMesh.position.y = 0;
      refs.carrierLidMesh.position.y = +24 * v;
      for (const item of refs.magPivotItems) {
        const r = item.baseR + 10.5 * v;
        item.obj.position.x = r * Math.cos(item.ang);
        item.obj.position.z = -r * Math.sin(item.ang);
        item.obj.position.y = item.baseY;
      }
    } else if (refs.carrierOrient === 'vert' || refs.carrierOrient === 'halbach') {
      // Print Design 2: Amber Outer Locking Sleeve lifts UP off the Teal Vertical-Slot Core,
      // while the standing vertical magnets slide cleanly radially OUTWARD from their 2 stacked rings!
      refs.carrierBaseMesh.position.y = refs.yBaseOffset - 5 * v;
      refs.carrierLidMesh.position.y = refs.yBaseOffset + 27 * v;
      for (const item of refs.magPivotItems) {
        const dr = item.mode === 'vert_radial_out' ? 6.5 * v : 4.5 * v;
        const r = item.baseR + dr;
        item.obj.position.x = r * Math.cos(item.ang);
        item.obj.position.z = -r * Math.sin(item.ang);
        item.obj.position.y = item.baseY - 5 * v;
      }
    } else if (refs.carrierOrient === 'angle45') {
      // 45° Conical Halbach: Lower 45° funnel drops down, Upper 45° funnel lifts up, magnets separate cleanly!
      refs.carrierBaseMesh.position.y = -12 * v;
      refs.carrierLidMesh.position.y = +14 * v;
      for (const item of refs.magPivotItems) {
        const signY = item.baseY >= 0 ? 1 : -1;
        const r = item.baseR + 3.0 * v;
        item.obj.position.x = r * Math.cos(item.ang);
        item.obj.position.z = -r * Math.sin(item.ang);
        item.obj.position.y = item.baseY + signY * 3.5 * v;
      }
    } else {
      // Print Design 1 (Horizontal 1-Ring or Vertically Stacked 2-Ring):
      // Base drops down, Lower & Upper rings separate vertically so BOTH stacked decks are visible, Lid lifts UP!
      refs.carrierBaseMesh.position.y = refs.yBaseOffset - 13 * v;
      refs.carrierLidMesh.position.y = refs.yBaseOffset + 25 * v;
      for (const item of refs.magPivotItems) {
        item.obj.position.x = item.baseR * Math.cos(item.ang);
        item.obj.position.z = -item.baseR * Math.sin(item.ang);
        const yLift = item.ringCount === 2 ? (item.ringIdx === 0 ? -2.0 * v : +8.5 * v) : +3.5 * v;
        item.obj.position.y = item.baseY + yLift;
      }
    }
  } else {
    for (const item of refs.magPivotItems) {
      const r = item.baseR + 11.5 * v;
      item.obj.position.x = r * Math.cos(item.ang);
      item.obj.position.z = r * Math.sin(item.ang);
    }
  }
  floatCtx.needsRender = true;
}

/** Positions the float at its exact Archimedes equilibrium draft (or centers at y=0 in Solo Carrier Studio). */
export function updateFloatWaterline() {
  const audit = floatCtx.latestAudit || evaluateFloatAudit(floatState);
  const { hydro } = audit;
  const floatGrp = floatCtx.floatAssemblyGroup;
  const waterGrp = floatCtx.waterGroup;
  if (!floatGrp || !waterGrp) return;

  if (floatState.carrierSolo) {
    floatGrp.position.y = 0;
    waterGrp.visible = false;
    floatCtx.needsRender = true;
    return;
  }

  const halfTotal = hydro.totalHeightMm / 2;
  const minCenterY = -138 + halfTotal;
  const maxCenterY = 135 - halfTotal;

  let floatCenterY;
  if (hydro.floats) {
    const eqY = floatState.waterY + (0.5 - hydro.draftRatio) * hydro.totalHeightMm;
    floatCenterY = Math.max(minCenterY, Math.min(maxCenterY, eqY));
  } else {
    floatCenterY = minCenterY;
  }

  floatGrp.position.y = floatCenterY;

  const wFloor = -168;
  const wH = Math.max(4, floatState.waterY - wFloor);
  const wCyl = waterGrp.getObjectByName('wCyl');
  const wTop = waterGrp.getObjectByName('wTop');
  if (wCyl && wTop) {
    wCyl.scale.y = wH;
    wCyl.position.y = wFloor + wH / 2;
    wTop.position.y = floatState.waterY;
  }
  waterGrp.visible = floatState.showWater;

  const magWorldY = floatCenterY + (floatCtx.explodeRefs ? floatCtx.explodeRefs.yMagLocal : 0);
  const pullInMt = Number(floatState.reedPullInMt) || FLOAT_MAT.reedPullInMt;
  const mats = floatCtx.mats;
  let closedCount = 0;
  for (const node of floatCtx.reedNodes) {
    const dy = node.y - magWorldY;
    const byEffAbs = Math.abs(computeEffectiveReedFieldMt(dy, floatState, 10.0));
    const closed = byEffAbs >= pullInMt;
    node.bladeMesh.material = closed ? mats.reedActive : mats.reedIdle;
    node.haloMesh.visible = closed;
    if (closed) closedCount++;
  }
  floatCtx.activeReedCount = closedCount;
  floatCtx.magWorldY = magWorldY;

  floatCtx.needsRender = true;
}

/** Responsive mobile-aware camera presets for the Float Viewer & 2-Part Carrier Studio. */
export function setFloatCameraPreset(name, instant = false) {
  const prevSolo = floatState.carrierSolo;
  floatState.activeCam = name;
  floatState.carrierSolo = name === 'carrier';
  if (floatState.carrierSolo && floatState.archId !== 'compact_dn40' && floatState.archId !== 'pontoon_dn50') {
    floatState.archId = 'compact_dn40';
    floatState.polarity = 'axial';
    floatState.magnetId = 'n35_6x2';
  }
  if (prevSolo !== floatState.carrierSolo) {
    rebuildFloatScene();
  }

  if (!floatCtx.camera || !floatCtx.controls) return;
  const portrait = window.innerHeight > window.innerWidth * 1.1;
  const ps = portrait ? 1.38 : 1.0;
  const cy = floatCtx.floatAssemblyGroup ? floatCtx.floatAssemblyGroup.position.y : 0;

  let pos, target;
  switch (name) {
    case 'carrier': {
      const isTower = floatState.magOrient === 'tapered';
      const isTall = floatState.magOrient === 'vert' || floatState.magOrient === 'halbach';
      const eOff = floatState.explode * (isTower ? 6.0 : isTall ? 9.0 : 4.5);
      const cs = (portrait ? 1.56 : 1.06) * (isTower ? 2.85 : isTall ? 1.44 : 1.0);
      pos = [38 * cs, (isTower ? 18 : 28) * cs + eOff, 54 * cs];
      target = [0, (isTower ? 4 : isTall ? 3 : 1) + eOff, 0];
      break;
    }
    case 'section':
      pos = [0.5, cy + 165 * ps, 42 * ps];
      target = [0, cy, 0];
      break;
    case 'magnet': {
      const my = cy + (floatCtx.explodeRefs ? floatCtx.explodeRefs.yMagLocal : 0);
      pos = [44 * ps, my + 16, 76 * ps];
      target = [0, my, 0];
      break;
    }
    case 'waterline':
      pos = [95 * ps, floatState.waterY + 12, 165 * ps];
      target = [0, floatState.waterY - 12, 0];
      break;
    case 'hero':
    default:
      pos = [108 * ps, cy + 42, 224 * ps];
      target = [0, cy - 2, 0];
      break;
  }

  if (instant) {
    floatCtx.camera.position.set(...pos);
    floatCtx.controls.target.set(...target);
    floatCtx.controls.update();
    floatCamLerp.active = false;
  } else {
    floatCamLerp.startPos = floatCtx.camera.position.clone();
    floatCamLerp.endPos = new THREE.Vector3(...pos);
    floatCamLerp.startTarget = floatCtx.controls.target.clone();
    floatCamLerp.endTarget = new THREE.Vector3(...target);
    floatCamLerp.t = 0;
    floatCamLerp.active = true;
  }
  document.querySelectorAll('.cam-chip').forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
  floatCtx.needsRender = true;
}

export function tickFloatCameraLerp(dt) {
  if (floatCamLerp.active && floatCtx.camera && floatCtx.controls) {
    floatCamLerp.t = Math.min(1, floatCamLerp.t + dt * 3.2);
    const e = 1 - Math.pow(1 - floatCamLerp.t, 3);
    floatCtx.camera.position.lerpVectors(floatCamLerp.startPos, floatCamLerp.endPos, e);
    floatCtx.controls.target.lerpVectors(floatCamLerp.startTarget, floatCamLerp.endTarget, e);
    floatCtx.controls.update();
    if (floatCamLerp.t >= 1) floatCamLerp.active = false;
    floatCtx.needsRender = true;
  }
}
