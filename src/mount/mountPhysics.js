/**
 * Pure-JS Engineering Physics, AS/NZS 1477 Dimensions, 8-Rule DRC,
 * Arduino Nano + LiFePO4 5 V Ups/UART-Divider Fit Checks, and AU Hardware BOM
 * for the Adjustable DN25 Stand & DN40/DN50 Upper MCU Cavity (v4.1).
 */

export const MOUNT_PVC = {
  dn15: { od: 21.3, id: 17.0, wall: 2.15, socketOd: 27.2, socketDepth: 20.0, capH: 22.0 },
  dn25: { od: 33.5, id: 28.5, wall: 2.50, socketOd: 40.5, socketDepth: 22.0, bushLen: 26.0, bushFlangeOd: 36.5, unionNutOd: 58.0, unionH: 58.0 },
  dn40: { od: 48.3, id: 42.7, wall: 2.80, socketOd: 57.5, unionNutOd: 74.0, unionH: 68.0 },
  dn50: { od: 60.3, id: 54.0, wall: 3.15, socketOd: 70.5, unionNutOd: 90.0, unionH: 76.0 },
  dn65: { od: 75.0, id: 68.0, wall: 3.50 },
  dn80: { od: 88.9, id: 82.0, wall: 3.45 }
};

export const FLANGE_SPECS = {
  pvc_flat: {
    id: 'pvc_flat',
    label: 'DN25 PVC Flat Flange',
    short: 'PVC Flat',
    audRange: '$8–$16 AUD',
    audMid: 12,
    weldable: true,
    note: 'True PVC-to-PVC solvent weld. Bolt blind from outside with 4× M5 SS screws + EPDM gasket.'
  },
  pvc_bulkhead: {
    id: 'pvc_bulkhead',
    label: 'DN25 PVC Bulkhead',
    short: 'Bulkhead',
    audRange: '$5–$10 AUD',
    audMid: 7.5,
    weldable: true,
    note: 'Cheapest watertight tank-top fitting (rubber gasket + hex back-nut). Needs inside manhole access.'
  },
  petg_printed: {
    id: 'petg_printed',
    label: '3D-Printed PETG Flange',
    short: 'PETG STL',
    audRange: '~$2 AUD filament',
    audMid: 2.0,
    weldable: false,
    note: 'Lowest cost if you print it. Bond with Sikaflex/silicone (NOT PVC solvent cement) + 4× M5 SS screws.'
  }
};

export const BACKUP_CELLS = {
  lifepo4_18650: {
    id: 'lifepo4_18650',
    label: '18650 LiFePO₄ (1500 mAh)',
    short: 'LiFePO₄ 18650',
    diaMm: 18.4,
    lenMm: 65.2,
    maxTempC: 60,
    estHours: 48,
    note: '3.2 V nominal, heat-safe on AU tank roofs (up to 60 °C). Charged by 5 V DC wire via LiFePO₄ board.'
  },
  lifepo4_14500: {
    id: 'lifepo4_14500',
    label: '14500 LiFePO₄ (600 mAh)',
    short: 'LiFePO₄ 14500',
    diaMm: 14.3,
    lenMm: 50.5,
    maxTempC: 60,
    estHours: 18,
    note: 'Compact AA-sized LiFePO₄ cell — ideal for DN40 upper cavity with safe thermal headroom.'
  },
  supercap: {
    id: 'supercap',
    label: '5.5 V 10 F Supercapacitor',
    short: 'Supercap 10F',
    diaMm: 13.0,
    lenMm: 28.0,
    maxTempC: 70,
    estHours: 0.25,
    note: 'Bridges brownouts while Nano flushes EEPROM + RTC timestamp. 10+ year lifespan in summer sun.'
  }
};

export const MCU_SLED_SPECS = {
  nanoW: 18.0,
  nanoL: 45.0,
  nanoH: 13.0,     // with headers/USB socket cleared
  perfboardW: 24.0,
  perfboardL: 52.0,
  chargerW: 19.0,
  chargerL: 28.0,
  chargerH: 8.0,
  sledThickness: 2.6,
  glandHoleMm: 12.5,
  glandHexOdMm: 16.0
};

/**
 * Evaluate exact radial clearances, floor-clearance kinematics, and 8-rule DRC
 * for the Tank-Top Adjustable Stand & DN40/DN50 Nano MCU Cavity.
 */
export function evaluateMountDrc(st) {
  const cav = st.cavitySize === 'DN40' ? MOUNT_PVC.dn40 : MOUNT_PVC.dn50;
  const fl = FLANGE_SPECS[st.flangeType] || FLANGE_SPECS.pvc_flat;
  const cell = BACKUP_CELLS[st.backupType] || BACKUP_CELLS.lifepo4_18650;

  // Radial clearance of DN15 pipe (21.3 OD) sliding through DN25 stand (28.5 ID)
  const dn15SlideRadialClr = (MOUNT_PVC.dn25.id - MOUNT_PVC.dn15.od) / 2; // 3.60 mm

  // DN15 end cap vs bore clearance
  const capClearInsideDn25 = MOUNT_PVC.dn25.id - st.dn15CapOdMm;
  const capClearInCavity = cav.id - st.dn15CapOdMm;

  // Internal electronics sled diagonal / width check inside DN40 (42.7 ID) or DN50 (54.0 ID)
  // Sled holds Nano (front) + separator plate (2.6 mm) + Battery/Holder (rear)
  const stackDepthMm = MCU_SLED_SPECS.nanoH + MCU_SLED_SPECS.sledThickness + cell.diaMm + 2.5; // battery clip
  const stackWidthMm = Math.max(MCU_SLED_SPECS.perfboardW, cell.diaMm + 4.0);
  const stackDiagMm = Math.hypot(stackWidthMm, stackDepthMm);
  const sledRadialClrMm = (cav.id - stackDiagMm) / 2;

  // Sled vertical height check (DN15 cap stub + epoxy wire bend + sled + top gland clearance)
  const requiredCavityH = 22 + 12 + Math.max(cell.lenMm + 12, MCU_SLED_SPECS.nanoL + 26) + 18;
  const cavityHeightMarginMm = st.cavityHeightMm - requiredCavityH;

  // Simulated bottom floor clearance (baseline 30 mm @ reducerSlideMm = 35 mm)
  const floorClearanceMm = Math.max(0, 30 + (st.reducerSlideMm - 35));

  // Solvent-weld overlap inside reamed DN25 x DN15 reducer socket
  const reducerWeldLapMm = 20.0;

  // Outer shroud clearance around float (DN50 float collar=68, DN40 float collar=56)
  const floatOd = st.shroudSize === '65' ? 56.0 : 68.0;
  const shroudId = st.shroudSize === '65' ? MOUNT_PVC.dn65.id : st.shroudSize === '80' ? MOUNT_PVC.dn80.id : null;
  const shroudRadialClr = shroudId ? (shroudId - floatOd) / 2 : null;

  // Build 8-rule DRC checklist
  const rules = [
    {
      id: 'cap_bore_fit',
      title: '1. DN15 End Cap vs Bore Clearance',
      status: st.capPlacement === 'above_reducer'
        ? 'ok'
        : capClearInsideDn25 >= 1.5 ? 'ok' : capClearInsideDn25 >= 0.5 ? 'warn' : 'err',
      metric: st.capPlacement === 'above_reducer'
        ? `Cavity ${cav.id.toFixed(1)} mm ID vs Ø${st.dn15CapOdMm.toFixed(1)} cap (+${capClearInCavity.toFixed(1)} mm)`
        : `DN25 ${MOUNT_PVC.dn25.id.toFixed(1)} mm ID vs Ø${st.dn15CapOdMm.toFixed(1)} cap (${capClearInsideDn25.toFixed(1)} mm gap)`,
      detail: st.capPlacement === 'above_reducer'
        ? 'Sitting the DN15 end cap inside the wider upper cavity above the reducing bush eliminates DN25 bore binding across all PVC brands.'
        : 'Tight brand-dependent fit! Measure your DN15 cap OD with calipers before gluing — keep ≥1.5 mm diametric clearance or switch to Above Bush.'
    },
    {
      id: 'dn15_slide',
      title: '2. Reamed Reducing Bush Slide & Lap',
      status: dn15SlideRadialClr >= 2.0 ? 'ok' : 'warn',
      metric: `${dn15SlideRadialClr.toFixed(2)} mm radial slide · ${reducerWeldLapMm.toFixed(0)} mm weld lap`,
      detail: 'Flush DN25×DN15 reducing bush sits inside the continuous DN25 pipe (above & below). Chamfer out its internal stop so DN15 slides freely before cementing.'
    },
    {
      id: 'mcu_sled_radial',
      title: '3. Nano + Backup Cell Diagonal Fit',
      status: sledRadialClrMm >= 2.0 ? 'ok' : sledRadialClrMm >= 0.0 ? 'warn' : 'err',
      metric: `Stack Ø${stackDiagMm.toFixed(1)} mm inside ${cav.id.toFixed(1)} mm ${st.cavitySize} (${sledRadialClrMm >= 0 ? '+' : ''}${sledRadialClrMm.toFixed(1)} mm/side)`,
      detail: sledRadialClrMm >= 2.0
        ? `Clean fit: Arduino Nano (front) + 2.6 mm PETG sled + ${cell.short} (rear) slides smoothly into ${st.cavitySize} cavity.`
        : sledRadialClrMm >= 0
          ? `Snug inside ${st.cavitySize}! Trim headers flush or switch to DN50 (54.0 mm ID) / 14500 LiFePO₄ for easier wire routing.`
          : `Interference in ${st.cavitySize}! Switch cavity to DN50 (54.0 mm ID) or pick a smaller backup cell (14500 / supercap).`
    },
    {
      id: 'cavity_height',
      title: '4. Upper Cavity Axial Height Margin',
      status: cavityHeightMarginMm >= 12 ? 'ok' : cavityHeightMarginMm >= 0 ? 'warn' : 'err',
      metric: `${st.cavityHeightMm} mm cut vs ${requiredCavityH.toFixed(1)} mm min (${cavityHeightMarginMm >= 0 ? '+' : ''}${cavityHeightMarginMm.toFixed(1)} mm)`,
      detail: 'Accounts for DN15 cap stub, epoxy wire-exit bend, Nano + battery sled height, and clearance under the PG7 cable gland.'
    },
    {
      id: 'floor_clearance',
      title: '5. Tank Floor Sediment Clearance',
      status: floorClearanceMm >= 20 && floorClearanceMm <= 50 ? 'ok' : floorClearanceMm >= 10 ? 'warn' : 'err',
      metric: `${floorClearanceMm.toFixed(0)} mm gap above floor (target 25–40 mm)`,
      detail: 'Slide the DN15 probe via the reamed DN25×DN15 reducer to keep bottom end cap clear of silt while maximizing usable tank depth.'
    },
    {
      id: 'thermal_backup',
      title: '6. AU Roof Heat & Power/EEPROM Backup',
      status: cell.maxTempC >= 55 ? 'ok' : 'warn',
      metric: `${cell.short} · rated ${cell.maxTempC} °C · ~${cell.estHours >= 1 ? `${cell.estHours} h` : '15 min'} runtime`,
      detail: `5 V DC wire charges ${cell.short} and powers Nano. EEPROM + RTC preserves cleansed height & time-based rate-of-change through outages.`
    },
    {
      id: 'uart_level_shift',
      title: '7. Nano (5 V) → ESP32 (3.3 V) UART Handoff',
      status: 'ok',
      metric: 'TX: 1 kΩ / 2 kΩ divider (3.33 V) · 1× PG7 (4-core)',
      detail: 'Cleansed level + fault frame sent over 4-core cable (+5 V, GND, TX_3V3, RX). Voltage divider protects ESP32 GPIO from 5 V logic.'
    },
    {
      id: 'shroud_flange',
      title: '8. Tank Flange Seal & Shroud Clearance',
      status: shroudRadialClr === null || shroudRadialClr >= 6.0 ? 'ok' : 'warn',
      metric: `${fl.short} (${fl.audRange})${shroudRadialClr !== null ? ` · Shroud +${shroudRadialClr.toFixed(1)} mm` : ''}`,
      detail: `${fl.note} ${shroudRadialClr !== null ? `Outer DN${st.shroudSize} leaves ${shroudRadialClr.toFixed(1)} mm radial glide around float.` : 'No outer shroud selected.'}`
    }
  ];

  const errCount = rules.filter((r) => r.status === 'err').length;
  const warnCount = rules.filter((r) => r.status === 'warn').length;
  const passCount = rules.filter((r) => r.status === 'ok').length;

  return {
    cavityIdMm: cav.id,
    cavityOdMm: cav.od,
    unionNutOdMm: cav.unionNutOd,
    dn15SlideRadialClr,
    capClearInsideDn25,
    capClearInCavity,
    stackDiagMm,
    sledRadialClrMm,
    requiredCavityH,
    cavityHeightMarginMm,
    floorClearanceMm,
    flange: fl,
    cell,
    shroudRadialClr,
    rules,
    errCount,
    warnCount,
    passCount,
    total: rules.length
  };
}

export function buildMountBomItems(st) {
  const fl = FLANGE_SPECS[st.flangeType] || FLANGE_SPECS.pvc_flat;
  const cell = BACKUP_CELLS[st.backupType] || BACKUP_CELLS.lifepo4_18650;
  const cav = st.cavitySize;
  const redStep = cav === 'DN50' ? 'DN50 × DN25' : 'DN40 × DN25';

  return [
    { name: 'DN25 Pressure PVC Stand Pipe', qty: '1× ~180 mm', spec: 'AS/NZS 1477 Class 18 (33.5 OD / 28.5 ID)', note: 'Continuous pipe extending above & below the reducing bush to the flange.' },
    { name: 'DN25 × DN15 Reducing Bush (Reamed)', qty: '1', spec: 'Flush male spigot; stop chamfered to 21.3 mm', note: 'Sits inside the DN25 pipe so the large pipe runs above & below while DN15 slides freely.' },
    { name: `${redStep} Expanding Socket/Reducer`, qty: '1', spec: 'AS/NZS 1477 pressure PVC', note: `Steps lower DN25 stand up into the ${cav} dry MCU cavity.` },
    { name: `${cav} Pressure PVC Cavity Pipe`, qty: `1× ${st.cavityHeightMm} mm`, spec: `AS/NZS 1477 Class 18 (${MOUNT_PVC[cav.toLowerCase()].id} mm ID)`, note: 'Houses vertical PETG sled (Nano + LiFePO4 + RTC + divider).' },
    { name: `${st.unionSize || 'DN25'} PVC Barrel Union (3-Piece Split)`, qty: '1', spec: `Threaded union above DN15 cap (${MOUNT_PVC[(st.unionSize || 'DN25').toLowerCase()].unionNutOd} mm nut)`, note: 'Unscrews right above the DN15 cap so the entire Piece 3 electronics pod lifts off!' },
    { name: '3-Pin Inline JST-XH Plug/Socket', qty: '1 pair', spec: '2.54 mm pitch · GND / ODD / EVEN', note: 'Sits inside the barrel union gap so Piece 3 unplugs cleanly from the DN15 probe.' },
    { name: `${cav} Glued Pressure PVC End Cap`, qty: '1', spec: `Solvent-welded top cap (${MOUNT_PVC[cav.toLowerCase()].socketOd} mm OD)`, note: 'Permanently glued at top of electronics pod; houses PG7/M12 cable gland.' },
    { name: 'DN15 Pressure PVC End Caps', qty: '2', spec: 'Top & bottom sealed probe caps (check OD!)', note: 'Drill 4 mm center hole in top cap; seal 3×M2 wires with epoxy.' },
    { name: fl.label, qty: '1', spec: `${fl.audRange} · ${fl.weldable ? 'Solvent-weldable' : 'Sikaflex/silicone'}`, note: fl.note },
    { name: 'PG7 / M12 Nylon Cable Gland', qty: '1', spec: 'IP68 · 3–6.5 mm 4-core cable', note: 'Top of union cap for +5 V DC, GND, UART TX (3.3 V), RX.' },
    { name: 'Arduino Nano + Perfboard + Divider', qty: '1 set', spec: '5 V ATmega328P · 2× 10 kΩ, 2× 100 nF, 1 kΩ/2 kΩ', note: 'Cleansed state inference between reed nodes + UART 5 V→3.3 V divider.' },
    { name: `${cell.label} + Charger`, qty: '1 set', spec: `Charged from 5 V DC wire · rated ${cell.maxTempC} °C`, note: cell.note },
    { name: 'DS3231 RTC / Desiccant Pack', qty: '1 + 1', spec: 'I2C RTC module + 5 g silica gel', note: 'Time-based measurements across outages; keeps cavity condensation-free.' },
    { name: 'Stainless M5 Bolts + EPDM Gasket', qty: '4 + 1', spec: '316 SS self-tappers/bolts + 3 mm rubber', note: 'Watertight bolted seal onto poly/corrugated tank roof.' }
  ];
}
