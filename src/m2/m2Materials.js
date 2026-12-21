/**
 * Physically Based Rendering (PBR) Materials for 3 x M2 Triangular Truss CAD Pro.
 * Self-contained for M2 (imports only procedural textures from ../three/textures.js).
 */
import * as THREE from 'three';
import {
  createMetricThreadBumpTexture,
  createMachinedBrassTexture,
  createPolyolefinBumpTexture,
  createPvcPipeTexture,
  createPcbModuleTexture
} from '../three/textures.js';
import { m2Ctx } from './m2State.js';

function createM2ResistorBandTexture(tintHex, bandHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, 128, 128);
  const bands = [
    { y: 18, h: 11, col: bandHex },
    { y: 40, h: 10, col: '#0f172a' },
    { y: 60, h: 10, col: '#b45309' },
    { y: 94, h: 11, col: '#78350f' }
  ];
  for (const b of bands) {
    ctx.fillStyle = b.col;
    ctx.fillRect(0, b.y, 128, b.h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSilicaPacketTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SILICA GEL', 128, 96);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px monospace';
  ctx.fillText('DESICCANT', 128, 138);
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('DO NOT EAT', 128, 182);
  ctx.fillStyle = '#475569';
  ctx.font = '16px monospace';
  ctx.fillText('DRY 240kΩ GUARD', 128, 214);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNanoPcbTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 236, 492);
  // Mini-USB / USB-C at top
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(78, 8, 100, 48);
  // ATmega328P TQFP-32 rotated 45 deg
  ctx.save();
  ctx.translate(128, 240);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-48, -48, 96, 96);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.strokeRect(-48, -48, 96, 96);
  ctx.restore();
  // Header pins
  for (let i = 0; i < 15; i++) {
    const py = 74 + i * 28;
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(20, py, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(236, py, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ARDUINO NANO', 128, 128);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('A0:ODD  A1:EVEN', 128, 378);
  ctx.fillStyle = '#34d399';
  ctx.font = '16px monospace';
  ctx.fillText('10kΩ PU + 100nF', 128, 412);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createM2Materials() {
  const threadTex = createMetricThreadBumpTexture();
  threadTex.repeat.set(1, 40); // Finer 0.4 mm M2 thread pitch
  const brassTex = createMachinedBrassTexture();
  const polyTex = createPolyolefinBumpTexture();
  const pvcTex = createPvcPipeTexture();

  const clip = m2Ctx.clipPlanes;

  return {
    brassRod: new THREE.MeshStandardMaterial({
      color: 0xd9ad42,
      metalness: 0.90,
      roughness: 0.28,
      bumpMap: threadTex,
      bumpScale: 0.09,
      clippingPlanes: clip
    }),
    brassNut: new THREE.MeshStandardMaterial({
      color: 0xe7bd4d,
      metalness: 0.92,
      roughness: 0.22,
      roughnessMap: brassTex,
      clippingPlanes: clip
    }),
    brassWasher: new THREE.MeshStandardMaterial({
      color: 0xf0c95c,
      metalness: 0.94,
      roughness: 0.18,
      clippingPlanes: clip
    }),
    brassStandoff: new THREE.MeshStandardMaterial({
      color: 0xc9962b,
      metalness: 0.92,
      roughness: 0.24,
      roughnessMap: brassTex,
      clippingPlanes: clip
    }),
    solderTin: new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.96,
      roughness: 0.14,
      clippingPlanes: clip
    }),
    tinnedLead: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.90,
      roughness: 0.22,
      clippingPlanes: clip
    }),
    reedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      metalness: 0.0,
      roughness: 0.08,
      transmission: 0.72,
      transparent: true,
      opacity: 0.78,
      thickness: 1.0,
      clippingPlanes: clip
    }),
    reedBladeIdle: new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.25,
      clippingPlanes: clip
    }),
    reedBladeOdd: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.6,
      metalness: 0.5,
      roughness: 0.2,
      clippingPlanes: clip
    }),
    reedBladeEven: new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.6,
      metalness: 0.5,
      roughness: 0.2,
      clippingPlanes: clip
    }),
    resOdd: new THREE.MeshStandardMaterial({
      map: createM2ResistorBandTexture('#2563eb', '#38bdf8'),
      roughness: 0.36,
      metalness: 0.06,
      clippingPlanes: clip
    }),
    resEven: new THREE.MeshStandardMaterial({
      map: createM2ResistorBandTexture('#047857', '#34d399'),
      roughness: 0.36,
      metalness: 0.06,
      clippingPlanes: clip
    }),
    spacerPetg: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.38,
      metalness: 0.04,
      bumpMap: polyTex,
      bumpScale: 0.04,
      clippingPlanes: clip
    }),
    collarPetg: new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      roughness: 0.38,
      metalness: 0.05,
      bumpMap: polyTex,
      bumpScale: 0.04,
      clippingPlanes: clip
    }),
    pvcInner: new THREE.MeshStandardMaterial({
      map: pvcTex,
      color: 0xe2e8f0,
      roughness: 0.34,
      metalness: 0.02,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      clippingPlanes: clip
    }),
    pvcCap: new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.32,
      metalness: 0.04,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.68,
      clippingPlanes: clip
    }),
    pvcShroud: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.52,
      metalness: 0.05,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      clippingPlanes: clip
    }),
    floatBody: new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.32,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
      clippingPlanes: clip
    }),
    magnetFerrite: new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.35,
      clippingPlanes: clip
    }),
    fluxLines: new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.32,
      wireframe: true
    }),
    waterLiquid: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.16,
      metalness: 0.05,
      transparent: true,
      opacity: 0.20,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    waterMeniscus: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide
    }),
    siliconePad: new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      roughness: 0.78,
      metalness: 0.0,
      clippingPlanes: clip
    }),
    silicaPack: new THREE.MeshStandardMaterial({
      map: createSilicaPacketTexture(),
      roughness: 0.85,
      metalness: 0.0,
      clippingPlanes: clip
    }),
    epoxyAmber: new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.12,
      metalness: 0.0,
      transparent: true,
      opacity: 0.64,
      clippingPlanes: clip
    }),
    epdmGasket: new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.85,
      clippingPlanes: clip
    }),
    ip65Box: new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.44,
      metalness: 0.08,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    ip65Rim: new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.40,
      metalness: 0.12
    }),
    nanoPcb: new THREE.MeshStandardMaterial({
      map: createNanoPcbTexture(),
      roughness: 0.42,
      metalness: 0.18
    }),
    esp32Pcb: new THREE.MeshStandardMaterial({
      map: createPcbModuleTexture('esp32'),
      roughness: 0.42,
      metalness: 0.2
    }),
    ads1115Pcb: new THREE.MeshStandardMaterial({
      map: createPcbModuleTexture('ads1115'),
      roughness: 0.42,
      metalness: 0.2
    }),
    ceramicCap: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.08
    }),
    wireGnd: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }),
    wireOdd: new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 }),
    wireEven: new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.45 }),
    wireVdd: new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }),
    haloOdd: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    haloEven: new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  };
}
