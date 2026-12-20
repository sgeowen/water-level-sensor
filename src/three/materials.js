import * as THREE from 'three';
import { ctx } from '../state/appState.js';
import {
  createMetricThreadBumpTexture,
  createMachinedBrassTexture,
  createMetalFilmResistorTexture,
  createPolyolefinBumpTexture,
  createPvcPipeTexture,
  createPcbModuleTexture
} from './textures.js';

export function createMaterials() {
  const threadBump = createMetricThreadBumpTexture();
  const brassTex = createMachinedBrassTexture();
  const resMap = createMetalFilmResistorTexture();
  const polyBump = createPolyolefinBumpTexture();
  const pvcMap = createPvcPipeTexture();
  const esp32Map = createPcbModuleTexture('esp32');
  const adsMap = createPcbModuleTexture('ads1115');

  const m = {
    brassRod: new THREE.MeshStandardMaterial({
      color: 0xe6b647, metalness: 0.92, roughness: 0.24,
      bumpMap: threadBump, bumpScale: 0.52, roughnessMap: brassTex
    }),
    brassNut: new THREE.MeshStandardMaterial({
      color: 0xdba531, metalness: 0.94, roughness: 0.20,
      bumpMap: brassTex, bumpScale: 0.08
    }),
    brassTag: new THREE.MeshStandardMaterial({
      color: 0xf4c95d, metalness: 0.90, roughness: 0.22,
      side: THREE.DoubleSide
    }),
    solderTin: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0, metalness: 0.95, roughness: 0.16
    }),
    heatShrinkBlack: new THREE.MeshStandardMaterial({
      color: 0x1e2530, metalness: 0.06, roughness: 0.68,
      bumpMap: polyBump, bumpScale: 0.12
    }),
    heatShrinkBarrier: new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b, roughness: 0.28, metalness: 0.04, clearcoat: 0.4,
      transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide
    }),
    reedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe, roughness: 0.06, metalness: 0.02, envMapIntensity: 1.8,
      clearcoat: 1.0, clearcoatRoughness: 0.05,
      transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide
    }),
    reedBlade: new THREE.MeshStandardMaterial({
      color: 0xf8fafc, metalness: 0.95, roughness: 0.14
    }),
    reedBladeActive: new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95,
      metalness: 0.65, roughness: 0.18
    }),
    resistorBody: new THREE.MeshPhysicalMaterial({
      map: resMap, roughness: 0.28, metalness: 0.08, clearcoat: 0.42
    }),
    leadWire: new THREE.MeshStandardMaterial({
      color: 0xd8e1ec, metalness: 0.92, roughness: 0.20
    }),
    wireGnd: new THREE.MeshStandardMaterial({
      color: 0x1e293b, roughness: 0.52, metalness: 0.05
    }),
    wirePos: new THREE.MeshStandardMaterial({
      color: 0xef4444, roughness: 0.42, metalness: 0.06
    }),
    wireSig: new THREE.MeshStandardMaterial({
      color: 0xfacc15, roughness: 0.42, metalness: 0.06
    }),
    wireSda: new THREE.MeshStandardMaterial({
      color: 0x22c55e, roughness: 0.44, metalness: 0.05
    }),
    wireScl: new THREE.MeshStandardMaterial({
      color: 0x38bdf8, roughness: 0.44, metalness: 0.05
    }),
    petgWhite: new THREE.MeshPhysicalMaterial({
      color: 0xe9edf3, roughness: 0.36, metalness: 0.03, clearcoat: 0.22,
      bumpMap: polyBump, bumpScale: 0.06, side: THREE.DoubleSide
    }),
    petgSlate: new THREE.MeshPhysicalMaterial({
      color: 0x475569, roughness: 0.40, metalness: 0.08, clearcoat: 0.18,
      bumpMap: polyBump, bumpScale: 0.06, side: THREE.DoubleSide
    }),
    petgTeal: new THREE.MeshPhysicalMaterial({
      color: 0x0d9488, roughness: 0.34, metalness: 0.06, clearcoat: 0.25,
      bumpMap: polyBump, bumpScale: 0.06, side: THREE.DoubleSide
    }),
    pvcPipe: new THREE.MeshPhysicalMaterial({
      map: pvcMap, color: 0xe6edf5, roughness: 0.28, metalness: 0.03,
      clearcoat: 0.35, clearcoatRoughness: 0.18,
      transparent: true, opacity: 0.56, side: THREE.DoubleSide
    }),
    pvcFitting: new THREE.MeshPhysicalMaterial({
      color: 0xd9e2ec, roughness: 0.32, metalness: 0.03, clearcoat: 0.30,
      side: THREE.DoubleSide
    }),
    pvcBlueWeld: new THREE.MeshPhysicalMaterial({
      color: 0x0284c7, roughness: 0.18, clearcoat: 0.65,
      transparent: true, opacity: 0.85
    }),
    shroudPvc: new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8, roughness: 0.36, metalness: 0.05, clearcoat: 0.20,
      transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide
    }),
    floatOrange: new THREE.MeshPhysicalMaterial({
      color: 0xf97316, roughness: 0.30, metalness: 0.04, clearcoat: 0.40
    }),
    ringMagnet: new THREE.MeshStandardMaterial({
      color: 0x334155, metalness: 0.82, roughness: 0.32
    }),
    fluxCyan: new THREE.MeshStandardMaterial({
      color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.72,
      transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide
    }),
    waterLiquid: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.22,
      roughness: 0.14, metalness: 0.08,
      transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide
    }),
    waterMeniscus: new THREE.MeshStandardMaterial({
      color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.55,
      roughness: 0.14, transparent: true, opacity: 0.82
    }),
    epoxyAmber: new THREE.MeshPhysicalMaterial({
      color: 0xd97706, roughness: 0.14, metalness: 0.04, clearcoat: 0.90,
      transparent: true, opacity: 0.72, side: THREE.DoubleSide
    }),
    epdmBlack: new THREE.MeshStandardMaterial({
      color: 0x11151c, roughness: 0.88, metalness: 0.04
    }),
    ip65Box: new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1, roughness: 0.34, metalness: 0.06, clearcoat: 0.28,
      transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide
    }),
    ip65Lid: new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0, roughness: 0.24, metalness: 0.04, clearcoat: 0.55,
      transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide
    }),
    esp32Pcb: new THREE.MeshStandardMaterial({
      map: esp32Map, roughness: 0.38, metalness: 0.18
    }),
    ads1115Pcb: new THREE.MeshStandardMaterial({
      map: adsMap, roughness: 0.36, metalness: 0.16
    }),
    jstWhite: new THREE.MeshStandardMaterial({
      color: 0xf8fafc, roughness: 0.42, metalness: 0.05
    }),
    glandDark: new THREE.MeshStandardMaterial({
      color: 0x334155, roughness: 0.46, metalness: 0.10
    }),
    benchSlate: new THREE.MeshStandardMaterial({
      color: 0x111a2b, roughness: 0.72, metalness: 0.18
    }),
    clashRed: new THREE.MeshStandardMaterial({
      color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 1.15,
      transparent: true, opacity: 0.85, depthTest: false
    }),
    warnAmber: new THREE.MeshStandardMaterial({
      color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.85,
      transparent: true, opacity: 0.72, depthTest: false
    }),
    beaconCyan: new THREE.MeshStandardMaterial({
      color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.25,
      transparent: true, opacity: 0.85, depthTest: false
    })
  };

  Object.values(m).forEach((mat) => {
    mat.userData = { shared: true };
    mat.clippingPlanes = ctx.clipPlanes;
  });
  return m;
}

export function applyClippingToGroup(grp) {
  if (!grp) return;
  grp.traverse((n) => {
    if (n.isMesh && n.material) {
      const list = Array.isArray(n.material) ? n.material : [n.material];
      list.forEach((mat) => { mat.clippingPlanes = ctx.clipPlanes; });
    }
  });
}

export function disposeGroup(grp) {
  if (!grp) return;
  while (grp.children.length > 0) {
    const ch = grp.children[0];
    grp.remove(ch);
    ch.traverse((n) => {
      if (n.geometry) n.geometry.dispose();
      if (n.material) {
        const list = Array.isArray(n.material) ? n.material : [n.material];
        list.forEach((mat) => {
          if (!mat.userData || !mat.userData.shared) {
            if (mat.map) mat.map.dispose();
            mat.dispose();
          }
        });
      }
    });
  }
}
