/**
 * Extreme-Fidelity Single-Reed Switch System Hero Showcase & Multi-Axis Explosion Module
 * for the 3 x M2 Brass Rod Interlaced Architecture.
 *
 * Isolates ONE complete 3-rod node assembly with extreme macro CAD geometry:
 *   - True 3D sculpted 0.4 mm pitch ISO M2 helical-profile threaded brass rods
 *   - Beveled DIN 934 M2 brass hex nuts with chamfered washer crowns & bores
 *   - Stamped chamfered Ø5.0 x 0.32 mm brass flat washers
 *   - Sculpted 210 deg flat tinned U-hook leads wrapping snugly around the M2 rods
 *   - Blown borosilicate glass MKA-14103 reed switch with Kovar green hermetic seals
 *     and twin cantilevered rhodium-tipped magnetic blades that physically flex shut!
 *   - Concave molten-tin open-air solder meniscus + rosin flux halo
 *   - Contoured dog-bone 1/4W 1% metal-film E24 axial resistor with LIVE 5-band
 *     IEC 60062 color codes matching any selected step k = 1..20 (470 Ohm .. 240 kOhm)
 *   - Precision multi-axis CAD explosion choreography (0..100%) with dashed axis guides
 */
import * as THREE from 'three';
import { M2, E24_SPEC_20, getM2RodXZ, getE24FiveBands } from './m2Constants.js';
import { createBadgeTexture } from './m2Textures.js';

function createFiveBandResistorCanvasTexture(ohms) {
  const { bands } = getE24FiveBands(ohms);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Classic 1% precision metal-film sky-blue ceramic lacquer gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#1e6091');
  grad.addColorStop(0.2, '#3b82f6');
  grad.addColorStop(0.5, '#60a5fa');
  grad.addColorStop(0.8, '#3b82f6');
  grad.addColorStop(1.0, '#1e40af');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle ceramic micro-speckle
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 180; i++) {
    ctx.fillRect((i * 53) % 512, (i * 97) % 512, 3, 2);
  }

  // Paint the 5 crisp IEC bands along V (y = 0 is bottom of lathe, y = 512 is top)
  // Top-down reading order: Band 1 (top), Band 2, Band 3, Multiplier, Tolerance (bottom)
  const yPositions = [78, 152, 222, 294, 412];
  const widths = [38, 34, 34, 34, 40];
  bands.forEach((band, idx) => {
    ctx.fillStyle = band.hex;
    ctx.fillRect(0, yPositions[idx], 512, widths[idx]);
    // Crisp lacquer edge highlight
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, yPositions[idx] + widths[idx], 512, 3);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** True sculpted 3D ISO M2 threaded rod (0.40 mm pitch, 60 deg metric V-thread profile + 45 deg chamfered cut ends). */
function createSculptedM2ThreadedRodGeo(lengthMm = 54.0, pitch = 0.40) {
  const halfL = lengthMm / 2;
  const rMaj = 1.00;
  const rMin = 0.785;
  const pts = [];

  // Bottom chamfered cut face
  pts.push(new THREE.Vector2(0.001, -halfL));
  pts.push(new THREE.Vector2(rMin * 0.92, -halfL));
  pts.push(new THREE.Vector2(rMaj * 0.95, -halfL + 0.35));

  const startY = -halfL + 0.50;
  const endY = halfL - 0.50;
  const teeth = Math.floor((endY - startY) / pitch);
  for (let i = 0; i < teeth; i++) {
    const y0 = startY + i * pitch;
    pts.push(new THREE.Vector2(rMin, y0));
    pts.push(new THREE.Vector2(rMaj, y0 + pitch * 0.42));
    pts.push(new THREE.Vector2(rMaj, y0 + pitch * 0.58));
  }
  pts.push(new THREE.Vector2(rMin, startY + teeth * pitch));

  // Top chamfered cut face
  pts.push(new THREE.Vector2(rMaj * 0.95, halfL - 0.35));
  pts.push(new THREE.Vector2(rMin * 0.92, halfL));
  pts.push(new THREE.Vector2(0.001, halfL));

  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

/** Beveled DIN 934 M2 Brass Hex Nut (4.0 mm AF / 4.62 mm AC, height 1.60 mm) with chamfered edges & Ø2.0 mm bore. */
function createBeveledM2HexNutGeo() {
  const rOuter = M2.nutAC / 2; // 2.31 mm
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    const x = rOuter * Math.cos(a);
    const y = rOuter * Math.sin(a);
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.96, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: 1.24,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.16,
    bevelSegments: 3,
    curveSegments: 24
  });
  // Center along Z then rotate into Y-up orientation
  extrude.translate(0, 0, -0.62);
  extrude.rotateX(-Math.PI / 2);
  extrude.computeVertexNormals();
  return extrude;
}

/** Stamped & chamfered Ø5.0 x 0.34 mm M2 Brass Flat Washer with Ø2.20 mm bore. */
function createChamferedM2WasherGeo() {
  const rIn = 1.10;
  const rOut = 2.50;
  const h = 0.17;
  const pts = [
    new THREE.Vector2(rIn, -h),
    new THREE.Vector2(rOut - 0.06, -h),
    new THREE.Vector2(rOut, -h + 0.06),
    new THREE.Vector2(rOut, h - 0.10),
    new THREE.Vector2(rOut - 0.12, h),
    new THREE.Vector2(rIn + 0.08, h),
    new THREE.Vector2(rIn, h - 0.08),
    new THREE.Vector2(rIn, -h)
  ];
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.computeVertexNormals();
  return geo;
}

/** Flame-sealed borosilicate glass reed switch envelope (Ø2.00 x 11.4 mm barrel + tapered pinched necks). */
function createBlownGlassReedGeo(cutaway = false) {
  const pts = [
    new THREE.Vector2(0.32, -5.85),
    new THREE.Vector2(0.56, -5.75),
    new THREE.Vector2(0.84, -5.35),
    new THREE.Vector2(0.99, -4.80),
    new THREE.Vector2(1.00, -4.30),
    new THREE.Vector2(1.00, 4.30),
    new THREE.Vector2(0.99, 4.80),
    new THREE.Vector2(0.84, 5.35),
    new THREE.Vector2(0.56, 5.75),
    new THREE.Vector2(0.32, 5.85)
  ];
  const phiStart = cutaway ? (75 * Math.PI) / 180 : 0;
  const phiLen = cutaway ? (210 * Math.PI) / 180 : Math.PI * 2;
  const geo = new THREE.LatheGeometry(pts, 40, phiStart, phiLen);
  geo.computeVertexNormals();
  return geo;
}

/** Contoured dog-bone 1/4W 1% metal-film axial resistor body (Ø2.32 mm flared ends, Ø2.04 mm waist, 5.10 mm long). */
function createDogBoneResistorGeo() {
  const pts = [
    new THREE.Vector2(0.28, -2.55),
    new THREE.Vector2(0.96, -2.52),
    new THREE.Vector2(1.16, -2.30),
    new THREE.Vector2(1.17, -1.75),
    new THREE.Vector2(1.06, -1.15),
    new THREE.Vector2(1.03, -0.50),
    new THREE.Vector2(1.03, 0.50),
    new THREE.Vector2(1.06, 1.15),
    new THREE.Vector2(1.17, 1.75),
    new THREE.Vector2(1.16, 2.30),
    new THREE.Vector2(0.96, 2.52),
    new THREE.Vector2(0.28, 2.55)
  ];
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.computeVertexNormals();
  return geo;
}

/** Concave molten-tin solder meniscus fillet wrapping overlapping reed & resistor center leads. */
function createSolderMeniscusGeo() {
  const pts = [
    new THREE.Vector2(0.26, -1.25),
    new THREE.Vector2(0.36, -0.95),
    new THREE.Vector2(0.68, -0.58),
    new THREE.Vector2(0.84, -0.18),
    new THREE.Vector2(0.86, 0.00),
    new THREE.Vector2(0.84, 0.18),
    new THREE.Vector2(0.68, 0.58),
    new THREE.Vector2(0.36, 0.95),
    new THREE.Vector2(0.26, 1.25)
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted smooth 210 deg flat U-hook + radial arm + 90 deg axial entry into center (0, 0). */
function createSculptedLeadGeo(rodXZ, yHook, yCenterEntry, bendUp, rWire = 0.25) {
  const rLoop = 1.44;
  // Angle from rod center pointing directly toward (0, 0)
  const dirX = -rodXZ.x;
  const dirZ = -rodXZ.z;
  const dist = Math.hypot(dirX, dirZ) || 1;
  const ux = dirX / dist;
  const uz = dirZ / dist;
  // Perpendicular vector in XZ plane
  const px = -uz;
  const pz = ux;

  const pts = [];
  // Wrap 215 deg flat around the back of the M2 rod so the U-hook clamps cleanly under Ø5.0 mm washers
  const segs = 16;
  const startA = -Math.PI * 0.15;
  const endA = Math.PI * 1.05;
  for (let i = 0; i <= segs; i++) {
    const a = startA + ((endA - startA) * i) / segs;
    const lx = rodXZ.x + (-ux * Math.sin(a) + px * Math.cos(a)) * rLoop;
    const lz = rodXZ.z + (-uz * Math.sin(a) + pz * Math.cos(a)) * rLoop;
    pts.push(new THREE.Vector3(lx, yHook, lz));
  }

  // Tangent clearance exit past M2 rod threads, then straight radially toward (0, 0)
  pts.push(new THREE.Vector3(rodXZ.x + ux * 1.45 - px * 0.92, yHook, rodXZ.z + uz * 1.45 - pz * 0.92));
  pts.push(new THREE.Vector3(rodXZ.x * 0.56, yHook, rodXZ.z * 0.56));
  pts.push(new THREE.Vector3(rodXZ.x * 0.22, yHook, rodXZ.z * 0.22));

  // Crisp needle-nose 90 deg transition onto centerline (0, 0)
  if (bendUp) {
    pts.push(new THREE.Vector3(rodXZ.x * 0.04, yHook + 0.12, rodXZ.z * 0.04));
    pts.push(new THREE.Vector3(0, yHook + 0.55, 0));
    pts.push(new THREE.Vector3(0, yCenterEntry, 0));
  } else {
    pts.push(new THREE.Vector3(rodXZ.x * 0.04, yCenterEntry + 0.45, rodXZ.z * 0.04));
    pts.push(new THREE.Vector3(0, yCenterEntry + 0.35, 0));
    pts.push(new THREE.Vector3(0, yCenterEntry, 0));
  }

  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.35);
  return new THREE.TubeGeometry(curve, 56, rWire, 14, false);
}

function makeHeroBadge(line1, line2, accent, pos, scaleX = 11.5) {
  const tex = createBadgeTexture(line1, line2, accent);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(mat);
  sp.position.set(pos[0], pos[1], pos[2]);
  const aspect = line2 ? 128 / 512 : 88 / 512;
  sp.scale.set(scaleX, scaleX * aspect, 1);
  sp.renderOrder = 12;
  return sp;
}

function makeDashedLine(pA, pB, colorHex) {
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(pA[0], pA[1], pA[2]),
    new THREE.Vector3(pB[0], pB[1], pB[2])
  ]);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.75,
    gapSize: 0.55,
    transparent: true,
    opacity: 0.72
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

export function disposeHeroGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.map && m.userData?.ownedTex) m.map.dispose();
        if (m.userData?.ownedMat) m.dispose();
      }
    }
  });
}

/**
 * Builds the complete isolated Extreme-Fidelity Single-Reed Switch System Group
 * and returns a controller API `{ group, updateExplode, updateMagnet, dispose }`.
 */
export function buildM2HeroNodeShowcase({
  stepK = 10,
  channel = 'ODD',
  glassCutaway = false,
  showPvcMagnet = true,
  showLabels = true,
  explode = 0.0,
  magnetClosed = false,
  baseMats
}) {
  const group = new THREE.Group();
  const row = E24_SPEC_20[Math.max(0, Math.min(19, stepK - 1))];
  const isOdd = channel === 'ODD';
  const rodsXZ = [0, 1, 2].map((i) => getM2RodXZ(i));
  const pGnd = rodsXZ[0];
  const pCh = isOdd ? rodsXZ[1] : rodsXZ[2];
  const chColorHex = isOdd ? 0x38bdf8 : 0x34d399;
  const chCss = isOdd ? '#38bdf8' : '#34d399';
  const fiveBands = getE24FiveBands(row.ohms);

  // Dedicated high-gloss macro materials (owned by Hero group for clean disposal)
  const ownMat = (mat) => {
    mat.userData.ownedMat = true;
    return mat;
  };
  const heroBrassRodMat = ownMat(
    new THREE.MeshStandardMaterial({ color: 0xe3b84c, metalness: 0.94, roughness: 0.20 })
  );
  const heroBrassNutMat = ownMat(
    new THREE.MeshStandardMaterial({ color: 0xedd064, metalness: 0.95, roughness: 0.16 })
  );
  const heroWasherMat = ownMat(
    new THREE.MeshStandardMaterial({ color: 0xf7da72, metalness: 0.96, roughness: 0.12 })
  );
  const heroGlassMat = ownMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf8ff,
      metalness: 0.0,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transmission: 0.86,
      ior: 1.48,
      thickness: 0.8,
      transparent: true,
      opacity: glassCutaway ? 0.55 : 0.44,
      side: THREE.DoubleSide
    })
  );
  const kovarSealMat = ownMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x15803d,
      metalness: 0.15,
      roughness: 0.12,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88
    })
  );
  const permalloyBladeMat = ownMat(
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.95, roughness: 0.14 })
  );
  const rhodiumTipMat = ownMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      metalness: 0.98,
      roughness: 0.08,
      emissive: 0x000000,
      emissiveIntensity: 0.0
    })
  );
  const solderGlossMat = ownMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.98, roughness: 0.08 })
  );
  const rosinFluxMat = ownMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.14,
      metalness: 0.0,
      transparent: true,
      opacity: 0.42
    })
  );
  const resTex = createFiveBandResistorCanvasTexture(row.ohms);
  const resBodyMat = ownMat(
    new THREE.MeshPhysicalMaterial({
      map: resTex,
      roughness: 0.24,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.20
    })
  );
  resBodyMat.userData.ownedTex = true;

  const endCapMetalMat = ownMat(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.18 })
  );
  const leadTinMat = ownMat(
    new THREE.MeshStandardMaterial({ color: 0xdce4ee, metalness: 0.94, roughness: 0.16 })
  );

  // =========================================================================
  // 1. THREE SCULPTED 3D M2 THREADED BRASS RODS (54 mm cut showcase section)
  // =========================================================================
  const rodGeo = createSculptedM2ThreadedRodGeo(54.0, 0.40);
  const rodMeshes = [];
  for (let i = 0; i < 3; i++) {
    const rm = new THREE.Mesh(rodGeo, heroBrassRodMat);
    rm.position.set(rodsXZ[i].x, 0.5, rodsXZ[i].z);
    rm.castShadow = true;
    rm.receiveShadow = true;
    group.add(rm);
    rodMeshes.push(rm);
  }

  // Subtle color-coded anodized base identification rings at bottom of the 3 rod stubs
  const ringColors = [0x64748b, 0x38bdf8, 0x34d399];
  for (let i = 0; i < 3; i++) {
    const idRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.16, 10, 24),
      ownMat(new THREE.MeshStandardMaterial({ color: ringColors[i], roughness: 0.35, metalness: 0.2 }))
    );
    idRing.rotation.x = Math.PI / 2;
    idRing.position.set(rodsXZ[i].x, -24.5, rodsXZ[i].z);
    group.add(idRing);
  }

  // =========================================================================
  // 2. FASTENER HARDWARE: 4x BEVELED DIN 934 HEX NUTS + 4x CHAMFERED WASHERS
  // =========================================================================
  const nutGeo = createBeveledM2HexNutGeo();
  const washerGeo = createChamferedM2WasherGeo();

  const yReedNutBase = -8.2;  // Lower Y clamp on Rod 1 (GND)
  const yResNutBase = 9.0;    // Higher Y clamp (+17.2 mm) on Rod 2 (ODD) or Rod 3 (EVEN)

  const makeFastenerStack = (rodXZ) => {
    const topNut = new THREE.Mesh(nutGeo, heroBrassNutMat);
    const topWasher = new THREE.Mesh(washerGeo, heroWasherMat);
    const botWasher = new THREE.Mesh(washerGeo, heroWasherMat);
    const botNut = new THREE.Mesh(nutGeo, heroBrassNutMat);
    [topNut, topWasher, botWasher, botNut].forEach((m) => {
      m.position.set(rodXZ.x, 0, rodXZ.z);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    });
    return { topNut, topWasher, botWasher, botNut };
  };

  const gndClamp = makeFastenerStack(pGnd);
  const chClamp = makeFastenerStack(pCh);

  // Sculpted translucent white AliExpress M2 Unthreaded Nylon Spacers (Ø4.5 OD / Ø2.2 ID) + Middle M2 Washer!
  const heroNylonMat = ownMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.35,
      transparent: true,
      opacity: 0.88
    })
  );
  const makeNylonSleeveGeo = (lenMm) => {
    const h = lenMm / 2;
    const rI = 1.12;
    const rO = 2.25;
    const ch = 0.22;
    const pts = [
      new THREE.Vector2(rI, -h),
      new THREE.Vector2(rO - ch, -h),
      new THREE.Vector2(rO, -h + ch),
      new THREE.Vector2(rO, h - ch),
      new THREE.Vector2(rO - ch, h),
      new THREE.Vector2(rI, h),
      new THREE.Vector2(rI, -h)
    ];
    const g = new THREE.LatheGeometry(pts, 36);
    g.computeVertexNormals();
    return g;
  };
  const heroNylonGeo = makeNylonSleeveGeo(14.5); // Cutaway portion of the 20 mm spacer visible in the 54 mm macro stage
  const gndSpacerTop = new THREE.Mesh(heroNylonGeo, heroNylonMat);
  gndSpacerTop.position.set(pGnd.x, yReedNutBase + 9.6, pGnd.z);
  const gndMidWasher = new THREE.Mesh(washerGeo, heroWasherMat);
  gndMidWasher.position.set(pGnd.x, yReedNutBase + 17.2, pGnd.z);
  const chSpacerBot = new THREE.Mesh(heroNylonGeo, heroNylonMat);
  chSpacerBot.position.set(pCh.x, yResNutBase - 9.6, pCh.z);
  group.add(gndSpacerTop, gndMidWasher, chSpacerBot);

  // =========================================================================
  // 3. CENTERED VERTICAL GLASS REED SWITCH ASSEMBLY (MKA-14103) + LOWER U-HOOK
  // =========================================================================
  const reedGroup = new THREE.Group();
  group.add(reedGroup);

  const yReedCenter = -1.8; // Spans -7.4 .. +3.8 mm strictly vertical on (0, 0)
  const glassEnvelope = new THREE.Mesh(createBlownGlassReedGeo(glassCutaway), heroGlassMat);
  glassEnvelope.position.set(0, yReedCenter, 0);
  reedGroup.add(glassEnvelope);

  // Authentic emerald-green Kovar-to-glass hermetic seal beads at top & bottom necks
  const sealGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.85, 20);
  const sealBot = new THREE.Mesh(sealGeo, kovarSealMat);
  sealBot.position.set(0, yReedCenter - 5.45, 0);
  const sealTop = new THREE.Mesh(sealGeo, kovarSealMat);
  sealTop.rotation.x = Math.PI;
  sealTop.position.set(0, yReedCenter + 5.45, 0);
  reedGroup.add(sealBot, sealTop);

  // Twin internal cantilevered Permalloy blades + Rhodium contact tips (animated!)
  const bladeBotPivot = new THREE.Group();
  bladeBotPivot.position.set(0, yReedCenter - 5.2, -0.14);
  const botStem = new THREE.Mesh(new THREE.BoxGeometry(0.66, 5.7, 0.11), permalloyBladeMat);
  botStem.position.set(0, 2.85, 0);
  const botTip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.15, 0.13), rhodiumTipMat);
  botTip.position.set(0, 5.35, 0.02);
  bladeBotPivot.add(botStem, botTip);

  const bladeTopPivot = new THREE.Group();
  bladeTopPivot.position.set(0, yReedCenter + 5.2, 0.14);
  const topStem = new THREE.Mesh(new THREE.BoxGeometry(0.66, 5.7, 0.11), permalloyBladeMat);
  topStem.position.set(0, -2.85, 0);
  const topTip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.15, 0.13), rhodiumTipMat);
  topTip.position.set(0, -5.35, -0.02);
  bladeTopPivot.add(topStem, topTip);

  reedGroup.add(bladeBotPivot, bladeTopPivot);

  // Contact arc glow sphere inside glass capsule (visible when magnetic field closes blades)
  const contactGlowMat = ownMat(
    new THREE.MeshBasicMaterial({ color: chColorHex, transparent: true, opacity: 0.0 })
  );
  const contactGlow = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), contactGlowMat);
  contactGlow.position.set(0, yReedCenter, 0);
  reedGroup.add(contactGlow);

  // Lower sculpted 210 deg U-hook lead from Rod 1 GND -> bottom of vertical reed switch
  const lowerLeadMesh = new THREE.Mesh(
    createSculptedLeadGeo(pGnd, yReedNutBase, yReedCenter - 5.45, true, 0.25),
    leadTinMat
  );
  lowerLeadMesh.castShadow = true;
  reedGroup.add(lowerLeadMesh);

  // Upper bare tinned wire tail exiting top of glass reed toward open-air solder joint
  const reedTopTail = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.55, 14), leadTinMat);
  reedTopTail.position.set(0, yReedCenter + 6.25, 0);
  reedGroup.add(reedTopTail);

  // =========================================================================
  // 4. OPEN-AIR CENTER SOLDER MENISCUS JOINT (y = +4.3 mm on (0, 0))
  // =========================================================================
  const solderGroup = new THREE.Group();
  solderGroup.position.set(0, 4.3, 0);
  group.add(solderGroup);

  const solderBead = new THREE.Mesh(createSolderMeniscusGeo(), solderGlossMat);
  solderBead.castShadow = true;
  const fluxHaloTop = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.10, 10, 24), rosinFluxMat);
  fluxHaloTop.rotation.x = Math.PI / 2;
  fluxHaloTop.position.y = 0.78;
  const fluxHaloBot = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.10, 10, 24), rosinFluxMat);
  fluxHaloBot.rotation.x = Math.PI / 2;
  fluxHaloBot.position.y = -0.78;
  solderGroup.add(solderBead, fluxHaloTop, fluxHaloBot);

  // =========================================================================
  // 5. CENTERED VERTICAL 5-BAND DOG-BONE E24 RESISTOR + HIGHER-Y U-HOOK
  // =========================================================================
  const resGroup = new THREE.Group();
  group.add(resGroup);

  const yResCenter = 7.35; // Spans +4.8 .. +9.9 mm strictly vertical on (0, 0)
  const resBody = new THREE.Mesh(createDogBoneResistorGeo(), resBodyMat);
  resBody.position.set(0, yResCenter, 0);
  resBody.castShadow = true;
  resGroup.add(resBody);

  // Metallic end-cap ferrules where tinned copper leads bond to the resistor body
  const capGeo = new THREE.CylinderGeometry(0.46, 0.62, 0.35, 20);
  const resCapBot = new THREE.Mesh(capGeo, endCapMetalMat);
  resCapBot.position.set(0, yResCenter - 2.62, 0);
  const resCapTop = new THREE.Mesh(capGeo, endCapMetalMat);
  resCapTop.rotation.x = Math.PI;
  resCapTop.position.set(0, yResCenter + 2.62, 0);
  resGroup.add(resCapBot, resCapTop);

  // Lower bare tinned resistor tail descending into open-air solder joint
  const resBotTail = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 14), leadTinMat);
  resBotTail.position.set(0, yResCenter - 3.20, 0);
  resGroup.add(resBotTail);

  // Upper sculpted 210 deg U-hook lead curving from top of vertical resistor to HIGHER Y clamp on Rod 2/3
  const upperLeadMesh = new THREE.Mesh(
    createSculptedLeadGeo(pCh, yResNutBase, yResCenter + 2.65, false, 0.25),
    leadTinMat
  );
  upperLeadMesh.castShadow = true;
  resGroup.add(upperLeadMesh);

  // =========================================================================
  // 6. OPTIONAL CUTAWAY 15 mm PVC WALL + TOROIDAL MAGNET & 3D FLUX LOOPS
  // =========================================================================
  const envGroup = new THREE.Group();
  envGroup.visible = showPvcMagnet;
  group.add(envGroup);

  // Cutaway rear arc of 15 mm Class 18 PVC pipe (Ø21.3 OD / Ø17.0 ID)
  const pvcSliceH = 44.0;
  const pvcCutStart = (105 * Math.PI) / 180;
  const pvcCutLen = (150 * Math.PI) / 180;
  const pvcShellOut = new THREE.Mesh(
    new THREE.CylinderGeometry(10.65, 10.65, pvcSliceH, 44, 1, true, pvcCutStart, pvcCutLen),
    baseMats.pvcInner
  );
  const pvcShellIn = new THREE.Mesh(
    new THREE.CylinderGeometry(8.50, 8.50, pvcSliceH, 44, 1, true, pvcCutStart, pvcCutLen),
    baseMats.pvcInner
  );
  const pvcRimTop = new THREE.Mesh(
    new THREE.RingGeometry(8.50, 10.65, 44, 1, pvcCutStart - Math.PI / 2, pvcCutLen),
    baseMats.pvcCap
  );
  pvcRimTop.rotation.x = -Math.PI / 2;
  pvcRimTop.position.y = pvcSliceH / 2;
  const pvcGroup = new THREE.Group();
  pvcGroup.add(pvcShellOut, pvcShellIn, pvcRimTop);
  envGroup.add(pvcGroup);

  // Cutaway Toroidal Ring Float & Ferrite Ring Magnet + 3D Magnetic Flux Loops
  const magGroup = new THREE.Group();
  magGroup.position.y = yReedCenter;
  const floatArc = new THREE.Mesh(
    new THREE.CylinderGeometry(23.0, 23.0, 16.0, 36, 1, true, (130 * Math.PI) / 180, (100 * Math.PI) / 180),
    baseMats.floatBody
  );
  const ferriteArc = new THREE.Mesh(
    new THREE.CylinderGeometry(16.5, 16.5, 5.5, 36, 1, true, (125 * Math.PI) / 180, (110 * Math.PI) / 180),
    baseMats.magnetFerrite
  );
  magGroup.add(floatArc, ferriteArc);

  // Sculpted 3D Dipole Magnetic Field Loops passing right vertically through the centered reed!
  const fluxLoopMat = ownMat(
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42 })
  );
  const fluxLoopsGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3;
    const loopPts = [];
    for (let t = 0; t <= 24; t++) {
      const a = (t / 24) * Math.PI * 2;
      const r = 6.2 + 5.6 * Math.cos(a);
      const y = 7.4 * Math.sin(a);
      loopPts.push(new THREE.Vector3(r * Math.cos(ang), y, r * Math.sin(ang)));
    }
    const loopGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts, true), 36, 0.08, 6, true);
    fluxLoopsGroup.add(new THREE.Mesh(loopGeo, fluxLoopMat));
  }
  magGroup.add(fluxLoopsGroup);
  envGroup.add(magGroup);

  // =========================================================================
  // 7. EXPLOSION AXIS GUIDES & PRECISION CALLOUT SPRITES
  // =========================================================================
  const guideGroup = new THREE.Group();
  guideGroup.add(
    makeDashedLine([0, -18, 0], [0, 22, 0], chColorHex),
    makeDashedLine([pGnd.x, -18, pGnd.z], [pGnd.x, 4, pGnd.z], 0xeab308),
    makeDashedLine([pCh.x, -2, pCh.z], [pCh.x, 22, pCh.z], chColorHex)
  );
  group.add(guideGroup);

  const labelGroup = new THREE.Group();
  labelGroup.visible = showLabels;
  const lblScale = window.innerWidth < 768 ? 8.2 : 11.2;
  const xOff = window.innerWidth < 768 ? 6.4 : 9.8;
  const lblRes = makeHeroBadge(
    `E24 ${row.label} (k=${row.k})`,
    `5-Band: ${fiveBands.codeText} · ±1%`,
    chCss,
    [xOff, 7.8, 2.5],
    lblScale
  );
  const lblSolder = makeHeroBadge(
    'OPEN-AIR SOLDER',
    '1-Sec Sn63 Meniscus @ (0,0)',
    '#f8fafc',
    [-xOff, 4.3, 2.5],
    lblScale
  );
  const lblReed = makeHeroBadge(
    'MKA-14103 REED',
    'Vertical @ (0,0) · +1.25mm Gap',
    '#38bdf8',
    [xOff, -2.0, 2.5],
    lblScale
  );
  const lblResNuts = makeHeroBadge(
    `${isOdd ? 'ROD 2 ODD' : 'ROD 3 EVEN'} NUTS`,
    'Higher Y (+17.2 mm) · Ø5 Washers',
    '#eab308',
    [isOdd ? -xOff : xOff, 12.2, 3.0],
    lblScale + 0.5
  );
  const lblGndNuts = makeHeroBadge(
    'ROD 1 GND NUTS',
    'Lower Y · Nut→Wash→U-Hook',
    '#94a3b8',
    [-xOff, -10.5, -2.5],
    lblScale
  );
  labelGroup.add(lblRes, lblSolder, lblReed, lblResNuts, lblGndNuts);
  group.add(labelGroup);

  // Subtle dark brushed metallic turntable disc beneath the 3 rods
  const stageDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(20.0, 20.6, 0.8, 48),
    ownMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.35 }))
  );
  stageDisc.position.y = -26.8;
  stageDisc.receiveShadow = true;
  group.add(stageDisc);

  // =========================================================================
  // 8. LIVE MULTI-AXIS EXPLOSION & MAGNETIC BLADE ACTUATION CONTROLLERS
  // =========================================================================
  function updateExplode(e) {
    const v = Math.max(0, Math.min(1, e));

    // Coaxial vertical separation around centered solder meniscus (y = +4.3):
    //   - Lower Reed Switch + Lower U-Hook shifts -3.4*v DOWN
    //   - Solder Meniscus stays centered at y = +4.3 (floats cleanly between bare wire tails!)
    //   - Upper 5-Band Resistor + Upper U-Hook shifts +4.2*v UP
    const reedShift = -3.4 * v;
    const resShift = 4.2 * v;

    reedGroup.position.y = reedShift;
    solderGroup.position.y = 4.3;
    solderGroup.position.z = 1.6 * v; // Gently peeks forward so both bare overlapping wire tips show!
    resGroup.position.y = resShift;

    // Explode Rod 1 (GND) Lower Washer-Sandwich Clamp symmetrically around its U-hook
    const gndY = yReedNutBase + reedShift;
    gndClamp.topNut.position.y = gndY + 1.38 + 4.4 * v;
    gndClamp.topWasher.position.y = gndY + 0.43 + 2.1 * v;
    gndClamp.botWasher.position.y = gndY - 0.43 - 2.1 * v;
    gndClamp.botNut.position.y = gndY - 1.38 - 4.4 * v;

    // Explode Rod 2/3 Higher Washer-Sandwich Clamp symmetrically around its U-hook
    const chY = yResNutBase + resShift;
    chClamp.topNut.position.y = chY + 1.38 + 4.4 * v;
    chClamp.topWasher.position.y = chY + 0.43 + 2.1 * v;
    chClamp.botWasher.position.y = chY - 0.43 - 2.1 * v;
    chClamp.botNut.position.y = chY - 1.38 - 4.4 * v;

    // Slide loose-fitting AliExpress nylon spacers + middle washer cleanly clear of brass clamp nuts
    gndSpacerTop.position.y = yReedNutBase + 9.6 + 5.8 * v;
    gndMidWasher.position.y = yReedNutBase + 17.2 + 7.2 * v;
    chSpacerBot.position.y = yResNutBase - 9.6 - 5.2 * v;

    // Gently peel back optional PVC shell & ring magnet so bare truss takes center stage
    pvcGroup.position.z = -6.5 * v;
    magGroup.position.z = -9.5 * v;

    // Fade in CAD dashed explosion axes smoothly
    guideGroup.visible = v > 0.04;

    // Track callout badges smoothly with exploded parts
    lblRes.position.y = 7.8 + resShift;
    lblReed.position.y = -2.0 + reedShift;
    lblResNuts.position.y = 12.2 + resShift + 3.2 * v;
    lblGndNuts.position.y = -10.5 + reedShift - 3.0 * v;
  }

  function updateMagnet(closed) {
    // Physically flex the twin rhodium-tipped cantilevered blades shut inside the glass tube!
    const tilt = closed ? 0.028 : 0.0;
    bladeBotPivot.rotation.x = tilt;
    bladeTopPivot.rotation.x = tilt;
    rhodiumTipMat.emissive.setHex(closed ? chColorHex : 0x000000);
    rhodiumTipMat.emissiveIntensity = closed ? 1.8 : 0.0;
    contactGlowMat.opacity = closed ? 0.55 : 0.0;
    fluxLoopMat.opacity = closed ? 0.72 : 0.24;
    fluxLoopsGroup.visible = showPvcMagnet && (closed || true);
  }

  updateExplode(explode);
  updateMagnet(magnetClosed);

  return {
    group,
    row,
    fiveBands,
    updateExplode,
    updateMagnet,
    setLabelsVisible: (vis) => {
      labelGroup.visible = vis;
    },
    setPvcMagnetVisible: (vis) => {
      envGroup.visible = vis;
    },
    dispose: () => disposeHeroGroup(group)
  };
}
