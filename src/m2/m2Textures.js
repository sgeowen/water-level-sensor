import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

/** Helical 0.7 mm pitch M4 metric thread bump map. */
export function createMetricThreadBumpTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#505050';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 32;
  const pitch = 256 / rows;
  for (let i = -2; i <= rows + 2; i++) {
    const y = i * pitch;
    const g = ctx.createLinearGradient(0, y, 0, y + pitch);
    g.addColorStop(0.0, '#181818');
    g.addColorStop(0.35, '#9e9e9e');
    g.addColorStop(0.50, '#ffffff');
    g.addColorStop(0.68, '#888888');
    g.addColorStop(1.0, '#181818');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + pitch * 0.45);
    ctx.lineTo(256, y + pitch * 1.45);
    ctx.lineTo(0, y + pitch);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  return tex;
}

/** Anisotropic brushed CuZn39Pb3 machined brass roughness/bump map. */
export function createMachinedBrassTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 104 + Math.round(((Math.sin(y * 1.9) + Math.cos(y * 4.3)) * 0.5) * 34);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** 1% Metal-Film Blue 1.00 kOhm 5-band axial resistor texture (Brown-Black-Black-Brown-Brown). */
export function createMetalFilmResistorTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  // Metal film sky-blue lacquer body
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.0, '#2b6cb0');
  bg.addColorStop(0.5, '#3b82f6');
  bg.addColorStop(1.0, '#1d4ed8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // 5-band 1 kOhm 1%: Brown (1), Black (0), Black (0), Brown (x10), Brown (±1%)
  const bands = [
    { y: 34, h: 20, col: '#78350f' },
    { y: 74, h: 18, col: '#0f172a' },
    { y: 110, h: 18, col: '#0f172a' },
    { y: 146, h: 18, col: '#78350f' },
    { y: 202, h: 20, col: '#78350f' }
  ];
  bands.forEach((b) => {
    ctx.fillStyle = b.col;
    ctx.fillRect(0, b.y, 256, b.h);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Subtle polyolefin matte heat-shrink & PETG print layer grain. */
export function createPolyolefinBumpTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const x = (i * 37) % 128;
    const y = (i * 73) % 128;
    const v = 95 + ((i * 19) % 45);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 3, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  return tex;
}

/** AS/NZS 1477 DN15 Class 18 Pressure PVC pipe surface with crisp ink print stripe. */
export function createPvcPipeTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#dfe6ee';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle extrusion gloss variation
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.04)';
    ctx.fillRect(x, 0, 8, 512);
  }
  // Vertical technical pipe specification ink print
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('AS/NZS 1477  DN15  PN18  CLASS 18  PRESSURE PVC-U  OD 21.3mm', 0, 6);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp silkscreen PCB top texture for ESP32 DevKit or ADS1115 breakout. */
export function createPcbModuleTexture(kind) {
  const { c, ctx } = makeCanvas(256, 512);
  if (kind === 'esp32') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 256, 512);
    // PCB meander Wi-Fi antenna at top
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(16, 12, 224, 90);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(42, 92); ctx.lineTo(42, 28); ctx.lineTo(84, 28); ctx.lineTo(84, 78);
    ctx.lineTo(126, 78); ctx.lineTo(126, 28); ctx.lineTo(170, 28); ctx.lineTo(170, 78);
    ctx.lineTo(212, 78); ctx.lineTo(212, 28);
    ctx.stroke();
    // RF shield can
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(36, 114, 184, 168);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 114, 184, 168);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ESP-WROOM', 128, 192);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ESP32-S', 128, 224);
    // Pin headers
    for (let i = 0; i < 15; i++) {
      const py = 120 + i * 24;
      ctx.fillStyle = '#eab308';
      ctx.beginPath(); ctx.arc(16, py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(240, py, 6, 0, Math.PI * 2); ctx.fill();
    }
    // USB-C port at bottom
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(88, 466, 80, 40);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ESPHOME I2C', 128, 360);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px monospace';
    ctx.fillText('SDA:21 SCL:22', 128, 390);
  } else {
    // ADS1115 16-bit I2C Blue Breakout
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 492);
    // TSSOP-10 IC
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(78, 180, 100, 110);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ADS1115', 128, 92);
    ctx.font = '18px monospace';
    ctx.fillText('16-BIT ADC', 128, 124);
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('0x48 @ 3.3V', 128, 354);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '16px monospace';
    ctx.fillText('A0:SIG  A1:VDD', 128, 396);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = '#eab308';
      ctx.beginPath(); ctx.arc(26 + i * 22.5, 466, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp 3D sprite label badge texture for engineering dimensions and callouts. */
export function createBadgeTexture(line1, line2 = null, accent = '#38bdf8', textCol = '#e8eef7') {
  const { c, ctx } = makeCanvas(512, line2 ? 128 : 88);
  const w = c.width, h = c.height;
  ctx.fillStyle = 'rgba(13, 19, 31, 0.90)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = textCol;
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, w / 2, line2 ? 44 : h / 2 + 2);
  if (line2) {
    ctx.fillStyle = accent;
    ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText(line2, w / 2, 90);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
