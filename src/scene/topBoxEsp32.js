import * as THREE from 'three';
import { M } from '../config/constants.js';
import { state, ctx, getTank } from '../state/appState.js';
import { disposeGroup, applyClippingToGroup } from '../three/materials.js';
import { buildIp65TrayMeshData, buildPottingCollarMeshData } from './stlExporter.js';
import { meshDataToThreeGeo } from './spineAssembly.js';

export function buildTopBoxEsp32() {
  const grp = ctx.groups.topBox;
  disposeGroup(grp);

  const tk = getTank();
  const mats = ctx.mats;
  const exY = (state.explodePct / 100) * (tk.segments * 95.0 + 40.0);
  const topY = tk.rodLen + exY;
  const capBaseY = topY - 30.0; // Clean 32.5 mm stack fits inside every tank's >=41.25 mm rod tail

  const boxGrp = new THREE.Group();
  boxGrp.position.y = capBaseY;

  // 1. 15 mm Marine Epoxy Vapour-Seal Plug inside upper 15 mm PVC pipe
  const epoxy = new THREE.Mesh(
    new THREE.CylinderGeometry(M.pipeInnerR - 0.1, M.pipeInnerR - 0.1, M.epoxyPlugH, 32),
    mats.epoxyAmber
  );
  epoxy.position.y = M.epoxyPlugH / 2;
  boxGrp.add(epoxy);

  // 2. 3D-Printable Top-Cap Epoxy Potting Alignment Collar (inverted so spigot drops into pipe)
  const collarGeo = meshDataToThreeGeo(buildPottingCollarMeshData(), true);
  const collarMesh = new THREE.Mesh(collarGeo, mats.petgTeal);
  collarMesh.rotation.z = Math.PI; // Flip from bed-print orientation so flange sits on pipe rim & spigot points down
  collarMesh.position.y = M.epoxyPlugH + 3.8;
  boxGrp.add(collarMesh);

  // 3. PVC Reducer Cap (Ø34 flange + skirt over Ø21.3 pipe)
  const capFlange = new THREE.Mesh(new THREE.CylinderGeometry(17.0, 17.0, M.capWallH, 32), mats.pvcFitting);
  capFlange.position.y = M.epoxyPlugH + M.capWallH / 2;
  capFlange.castShadow = true;
  boxGrp.add(capFlange);

  const capSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(M.pipeOuterR + 3.0, M.pipeOuterR + 3.0, 14.0, 32, 1, true, 0.5, Math.PI * 1.7),
    mats.pvcFitting
  );
  capSkirt.position.y = M.epoxyPlugH - 7.0;
  boxGrp.add(capSkirt);

  // 4. EPDM Sealing Gasket (2 mm)
  const gasket = new THREE.Mesh(new THREE.CylinderGeometry(15.8, 15.8, M.epdmGasketH, 32), mats.epdmBlack);
  gasket.position.y = M.epoxyPlugH + M.capWallH + M.epdmGasketH / 2;
  boxGrp.add(gasket);

  // 5. IP65 Enclosure (85 x 58 x 35 mm)
  const boxFloorY = M.epoxyPlugH + M.capWallH + M.epdmGasketH;
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(M.ip65W, M.ip65Wall, M.ip65D), mats.pvcFitting);
  floorMesh.position.y = boxFloorY + M.ip65Wall / 2;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  boxGrp.add(floorMesh);

  // 4 Translucent IP65 Box Walls (front wall very subtle so interior is unobstructed)
  const wallH = M.ip65H - M.ip65Wall;
  const wallMidY = boxFloorY + M.ip65Wall + wallH / 2;
  const sideWallGeo = new THREE.BoxGeometry(M.ip65Wall, wallH, M.ip65D);
  const fbWallGeo = new THREE.BoxGeometry(M.ip65W - 2 * M.ip65Wall, wallH, M.ip65Wall);

  const leftW = new THREE.Mesh(sideWallGeo, mats.ip65Box);
  leftW.position.set(-M.ip65W / 2 + M.ip65Wall / 2, wallMidY, 0);
  const rightW = new THREE.Mesh(sideWallGeo, mats.ip65Box);
  rightW.position.set(M.ip65W / 2 - M.ip65Wall / 2, wallMidY, 0);
  const backW = new THREE.Mesh(fbWallGeo, mats.ip65Box);
  backW.position.set(0, wallMidY, -M.ip65D / 2 + M.ip65Wall / 2);
  const frontW = new THREE.Mesh(fbWallGeo, mats.ip65Lid);
  frontW.position.set(0, wallMidY, M.ip65D / 2 - M.ip65Wall / 2);
  const topLid = new THREE.Mesh(new THREE.BoxGeometry(M.ip65W, 2.2, M.ip65D), mats.ip65Lid);
  topLid.position.y = boxFloorY + M.ip65H + 1.1;
  mats.ip65Lid.opacity = state.lidOpacity;
  mats.ip65Lid.visible = state.lidOpacity > 0.02;
  boxGrp.add(leftW, rightW, backW, frontW, topLid);

  // 6. 3D-Printable Internal ESP32 + ADS1115 Carrier Tray (exact STL mesh!)
  const trayGeo = meshDataToThreeGeo(buildIp65TrayMeshData(), true);
  const trayMesh = new THREE.Mesh(trayGeo, mats.petgSlate);
  trayMesh.position.y = boxFloorY + M.ip65Wall + 0.1;
  trayMesh.castShadow = true;
  trayMesh.receiveShadow = true;
  boxGrp.add(trayMesh);

  // 7. M4 Brass Flat Washer + SIG Solder Ring Terminal + Double DIN 439 Lock Nuts
  const nutBaseY = boxFloorY + M.ip65Wall;
  const fWasher = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.9, 20), mats.brassNut);
  fWasher.position.y = nutBaseY + 0.45;
  boxGrp.add(fWasher);

  const sigLug = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 0.8, 18), mats.brassTag);
  sigLug.position.y = nutBaseY + 1.3;
  boxGrp.add(sigLug);
  const sigArm = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.8, 3.0), mats.brassTag);
  sigArm.position.set(-5.0, nutBaseY + 1.3, 0);
  boxGrp.add(sigArm);

  const hexR = M.hexAc / 2;
  for (let i = 0; i < 2; i++) {
    const ln = new THREE.Mesh(new THREE.CylinderGeometry(hexR, hexR, M.jamNutH, 6), mats.brassNut);
    ln.position.y = nutBaseY + 2.8 + i * M.jamNutH;
    boxGrp.add(ln);
  }

  // 8. ESP32 DevKit (+X bay, PCB antenna facing far +X clear of brass rod!)
  // Remember meshDataToThreeGeo maps STL +X -> Three -X! So ESP32 bay (+8..+36.5 in STL) is at Three X in [-36.5..-8.0]
  // Wait: let's flip trayMesh.rotation.y = Math.PI so STL +X matches Three +X (ESP32 on the right +X side, ADS1115 on the left -X side)!
  trayMesh.rotation.y = Math.PI;
  // With rotation.y = PI: Three (x, y, z) = (stlX, stlZ, -stlY).
  // Wait: anchor window is stlX in [-11, 5], stlY in [-9, 9] -> centered around Three X = -3, Z = 0. Perfect!
  const espMesh = new THREE.Mesh(new THREE.BoxGeometry(27.0, 3.2, 31.0), mats.esp32Pcb);
  espMesh.position.set(22.2, nutBaseY + 5.2, 0);
  espMesh.castShadow = true;
  boxGrp.add(espMesh);

  // 9. ADS1115 16-Bit I2C Breakout (left rear bay: X = -25, Z = -12.5)
  const adsMesh = new THREE.Mesh(new THREE.BoxGeometry(18.0, 2.2, 16.5), mats.ads1115Pcb);
  adsMesh.position.set(-25.0, nutBaseY + 4.4, -12.5);
  adsMesh.castShadow = true;
  boxGrp.add(adsMesh);

  // 10. 3-Pin JST-XH Sensor Plug + 1 MOhm Pull-Down + 100 nF Ceramic Cap (left front bay: X = -25, Z = +12.5)
  const jst = new THREE.Mesh(new THREE.BoxGeometry(10.0, 6.2, 5.8), mats.jstWhite);
  jst.position.set(-25.0, nutBaseY + 5.8, 12.5);
  boxGrp.add(jst);

  const r1m = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 6.5, 12), mats.resistorBody);
  r1m.rotation.z = Math.PI / 2;
  r1m.position.set(-24.0, nutBaseY + 4.2, 7.0);
  boxGrp.add(r1m);

  const cap100n = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 10), mats.brassTag);
  cap100n.scale.set(1.0, 1.2, 0.5);
  cap100n.position.set(-19.5, nutBaseY + 4.5, 13.0);
  boxGrp.add(cap100n);

  // 11. Color-Coded Internal Harness (SIG yellow, +3.3V red, GND black, SDA green, SCL cyan)
  const addWire = (pts, mat, rad = 0.55) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    boxGrp.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, rad, 8, false), mat));
  };
  // SIG: ring lug -> JST -> ADS1115 A0
  addWire([[-8, nutBaseY + 1.5, 0], [-16, nutBaseY + 7, 5], [-25, nutBaseY + 8, 11], [-25, nutBaseY + 7, -6]], mats.wireSig);
  // +3.3V & GND rising from epoxy wire port -> JST -> ADS1115 A1 & ESP32
  addWire([[1.0, 2, M.wirePortOffsetZ], [1.0, nutBaseY + 8, M.wirePortOffsetZ], [-18, nutBaseY + 9, 12], [-22, nutBaseY + 7, -10]], mats.wirePos);
  addWire([[-1.0, 2, M.wirePortOffsetZ], [-1.0, nutBaseY + 7, M.wirePortOffsetZ], [-20, nutBaseY + 7, 14], [-28, nutBaseY + 6, -12]], mats.wireGnd);
  // I2C SDA/SCL between ESP32 & ADS1115
  addWire([[10, nutBaseY + 7, -6], [0, nutBaseY + 12, -14], [-17, nutBaseY + 6.5, -14]], mats.wireSda);
  addWire([[10, nutBaseY + 7, -10], [0, nutBaseY + 13.5, -17], [-17, nutBaseY + 6.5, -17]], mats.wireScl);

  // 12. PG7 Cable Gland on Right (+X) Wall for Wired DC Power
  const gland = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 14.0, 16), mats.glandDark);
  gland.rotation.z = Math.PI / 2;
  gland.position.set(M.ip65W / 2 + 7.0, boxFloorY + 18.0, 0);
  boxGrp.add(gland);
  const pwrCord = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 42.0, 12), mats.wireGnd);
  pwrCord.rotation.z = Math.PI / 2;
  pwrCord.position.set(M.ip65W / 2 + 34.0, boxFloorY + 18.0, 0);
  boxGrp.add(pwrCord);

  grp.add(boxGrp);
  applyClippingToGroup(grp);
}
