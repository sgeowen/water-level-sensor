/**
 * Mobile-Aware Smooth Camera Presets & 3D Focus Beacon for 3 x M2 Triangular Truss.
 * Automatically widens framing on portrait mobile screens (< 768px) so the full truss
 * and every macro view sit cleanly between the top telemetry strip and bottom thumb rail.
 */
import * as THREE from 'three';
import { m2State, m2CamLerp, m2Ctx, m2RodLen } from './m2State.js';

function isPortraitViewport() {
  return window.innerHeight > window.innerWidth * 1.1;
}

export function getM2CameraPreset(name) {
  const rodLen = m2RodLen();
  const explodeGap = m2State.explode * 42.0;
  const totalH = rodLen + (m2State.modules - 1) * explodeGap;
  const portrait = isPortraitViewport();
  const pScale = portrait ? 1.38 : 1.0;

  switch (name) {
    case 'hero': {
      // Studio 3/4 macro framing for isolated Extreme-Fidelity Single-Reed Switch System
      // Shows full 100%-exploded span (-19..+21 mm) with generous top/bottom margins on mobile & desktop
      return {
        pos: [20 * pScale, 5.0, 56 * pScale],
        target: [0, 1.0, 0]
      };
    }
    case 'node': {
      // Macro view centered cleanly on Node 9 (212.5 mm ODD):
      // showcases vertical centered glass reed, center solder tack, vertical centered E24 resistor,
      // lower Rod 1 (GND) clamp nuts (-8.2 mm) & higher Rod 2 (ODD) clamp nuts (+9.0 mm)
      const y = 213.5;
      return {
        pos: [10 * pScale, y + 4, 42 * pScale],
        target: [0, y, 0]
      };
    }
    case 'coupler': {
      // Macro view of y = 250 mm 3 x Ø4.0 mm brass standoff joint + upper & lower Ø15.5 mm spacer discs
      const y = 250.0 + explodeGap * 0.5;
      return {
        pos: [22 * pScale, y + 8, 38 * pScale],
        target: [0, y, 0]
      };
    }
    case 'section': {
      // Top-down axial section showing 9.5 mm PCD, 8.23 mm C-to-C, 3.23 mm washer air gap inside 17 mm PVC
      const y = 125.0;
      return {
        pos: [0.2, y + 52 * pScale, 12 * pScale],
        target: [0, y, 0]
      };
    }
    case 'topcap': {
      // Macro view of Top-Cap Anchor: 40 mm stub, STL epoxy collar, amber epoxy plug, IP65 box, 3 x ring lugs, 10k PU + 100nF caps
      const y = totalH + m2State.explode * 30.0 + 34.0;
      return {
        pos: [74 * pScale, y + 32, 104 * pScale],
        target: [6, y - 2, 0]
      };
    }
    case 'bottom': {
      // Macro view of Bottom Thermal-Float Silicone Pad, Silica Gel Desiccant Pack, Float Stop & Node 1
      const y = 2.0 - m2State.explode * 16.0;
      return {
        pos: [36 * pScale, y + 18, 60 * pScale],
        target: [0, y - 4, 0]
      };
    }
    case 'overview':
    default: {
      const midY = totalH * 0.50 + 24;
      const dist = Math.max(760, totalH * (portrait ? 1.88 : 1.56));
      return {
        pos: [dist * 0.36, midY + totalH * 0.06, dist * 0.94],
        target: [0, midY, 0]
      };
    }
  }
}

export function setM2CameraPreset(name, instant = false) {
  m2State.activeCam = name;
  const preset = getM2CameraPreset(name);
  if (!m2Ctx.camera || !m2Ctx.controls) return;

  // Hide large overview 3D badges during tight macro inspections so hardware stays 100% unobstructed
  if (m2Ctx.dimGroup) {
    m2Ctx.dimGroup.visible = m2State.showDims && name === 'overview';
  }

  if (instant) {
    m2Ctx.camera.position.set(...preset.pos);
    m2Ctx.controls.target.set(...preset.target);
    m2Ctx.controls.update();
    m2CamLerp.active = false;
  } else {
    m2CamLerp.startPos = m2Ctx.camera.position.clone();
    m2CamLerp.endPos = new THREE.Vector3(...preset.pos);
    m2CamLerp.startTarget = m2Ctx.controls.target.clone();
    m2CamLerp.endTarget = new THREE.Vector3(...preset.target);
    m2CamLerp.t = 0;
    m2CamLerp.active = true;
  }

  document.querySelectorAll('.cam-chip').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.cam === name);
  });
  m2Ctx.needsRender = true;
}

export function focusM2Point(y, camPreset = null) {
  if (camPreset) {
    setM2CameraPreset(camPreset, false);
  } else if (m2Ctx.camera && m2Ctx.controls) {
    const pScale = isPortraitViewport() ? 1.35 : 1.0;
    m2CamLerp.startPos = m2Ctx.camera.position.clone();
    m2CamLerp.endPos = new THREE.Vector3(38 * pScale, y + 14, 58 * pScale);
    m2CamLerp.startTarget = m2Ctx.controls.target.clone();
    m2CamLerp.endTarget = new THREE.Vector3(0, y, 0);
    m2CamLerp.t = 0;
    m2CamLerp.active = true;
  }
  if (m2Ctx.beacon) {
    m2Ctx.beacon.position.set(0, y, 0);
    m2Ctx.beaconPhase = 1.0;
  }
  m2Ctx.needsRender = true;
}

export function tickM2CameraLerp(dt) {
  if (m2CamLerp.active && m2Ctx.camera && m2Ctx.controls) {
    m2CamLerp.t = Math.min(1, m2CamLerp.t + dt * 3.0);
    const e = 1 - Math.pow(1 - m2CamLerp.t, 3);
    m2Ctx.camera.position.lerpVectors(m2CamLerp.startPos, m2CamLerp.endPos, e);
    m2Ctx.controls.target.lerpVectors(m2CamLerp.startTarget, m2CamLerp.endTarget, e);
    m2Ctx.controls.update();
    if (m2CamLerp.t >= 1) m2CamLerp.active = false;
    m2Ctx.needsRender = true;
  }
  if (m2Ctx.beacon && m2Ctx.beaconPhase > 0) {
    m2Ctx.beaconPhase = Math.max(0, m2Ctx.beaconPhase - dt * 0.55);
    const s = 1.0 + (1.0 - m2Ctx.beaconPhase) * 0.65;
    m2Ctx.beacon.scale.set(s, s, 1);
    m2Ctx.beacon.material.opacity = Math.sin(m2Ctx.beaconPhase * Math.PI) * 0.85;
    m2Ctx.needsRender = true;
  }
}
