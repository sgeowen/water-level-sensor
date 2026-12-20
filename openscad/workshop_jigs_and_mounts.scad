// ============================================================================
// Workshop Jigs & Printable Hardware Pack — Modular M4 Water Level Sensor (v2)
//
// Select part via `part`:
//   "soldering_jig"  - 140 x 28 x 12 mm pitch & hex-flat alignment jig
//                      (indexes 0 / 62.5 / 100.0 / 125.0 mm taps for 3 tanks)
//   "ip65_tray"      - 77 x 50 x 8.5 mm ESP32 + ADS1115 + JST-XH carrier tray
//                      (fits inside 85 x 58 mm IP65 top enclosure)
//   "floor_foot"     - 90 mm OD anti-sway floor-stabilizer foot for 15 mm PVC
//                      (fits over standard DN15 PVC end cap, 4 silt flush slots)
//   "potting_collar" - 24 mm OD top-cap drill guide & 15 mm epoxy potting collar
//   "all"            - Print-bed overview layout of all 4 parts + washer
// ============================================================================

use <centering_washer.scad>;

$fn = 96;

part = "all"; // soldering_jig | ip65_tray | floor_foot | potting_collar | all

// ----------------------------------------------------------------------------
// 1. Node-Pitch & Hex-Flat Alignment Soldering Jig (140 x 28 x 12 mm)
// ----------------------------------------------------------------------------
module soldering_pitch_jig() {
    jig_len = 140.0;
    jig_w   = 28.0;
    jig_h   = 12.0;

    // Datum X positions along jig: 0, +62.5 (1.2m), +100.0 (2.0m), +125.0 (3.0m)
    datum_xs = [7.5, 70.0, 107.5, 132.5];

    difference() {
        // Base block centered in Y (-14..+14), X in [0..140]
        translate([0, -jig_w/2, 0])
            cube([jig_len, jig_w, jig_h]);

        // Full-length M4 brass rod channel (4.4 mm wide, floor z=4.5 -> rod center z=6.5)
        translate([-1, -2.2, 4.5])
            cube([jig_len + 2, 4.4, jig_h]);

        // 4x Hex-flat locking pockets (7.15 mm AF width locks DIN 439 nuts flat to +/-Y)
        for (dx = datum_xs) {
            translate([dx - 3.3, -3.575, 2.4])
                cube([6.6, 7.15, jig_h]);
            // Front datum index notch on outer rim (+Y)
            translate([dx - 0.6, 10.5, 10.5])
                cube([1.2, 4.5, 2.5]);
        }

        // Front reed (2.0) + resistor (2.3) soldering cradle at y = +4.0..+6.4 mm
        translate([-1, 4.0, 5.4])
            cube([jig_len + 2, 2.4, jig_h]);

        // Rear 24 AWG GND return wire retention groove at y = -5.6..-4.0 mm
        translate([-1, -5.6, 5.6])
            cube([jig_len + 2, 1.6, jig_h]);
    }
}

// ----------------------------------------------------------------------------
// 2. IP65 Enclosure (85 x 58 mm) ESP32 + ADS1115 Internal Carrier Tray
// ----------------------------------------------------------------------------
module ip65_esp32_ads1115_tray() {
    tray_l = 77.0;  // Fits inside ~79 mm internal box length
    tray_w = 50.0;  // Fits inside ~52 mm internal box width
    base_h = 2.5;
    wall_h = 8.5;

    difference() {
        union() {
            // Base plate centered at (0, 0)
            translate([-tray_l/2, -tray_w/2, 0])
                cube([tray_l, tray_w, base_h]);

            // ESP32 DevKit retaining side rails (+X bay, antenna at far +X edge)
            translate([8.0,  14.5, base_h]) cube([28.5, 2.5, wall_h - base_h]);
            translate([8.0, -17.0, base_h]) cube([28.5, 2.5, wall_h - base_h]);
            translate([7.0, -17.0, base_h]) cube([2.0, 34.0, 3.0]); // Inner stop wall

            // ADS1115 breakout cradle rails (upper-left bay)
            translate([-36.0, 20.5, base_h]) cube([22.0, 2.0, wall_h - base_h]);
            translate([-36.0,  2.5, base_h]) cube([22.0, 2.0, wall_h - base_h]);
            translate([-36.0,  2.5, base_h]) cube([2.0, 20.0, wall_h - base_h]);

            // 3-pin JST-XH + 1 MOhm + 100 nF terminal bay (lower-left)
            translate([-36.0, -22.5, base_h]) cube([22.0, 2.0, 5.5]);
            translate([-36.0,  -4.5, base_h]) cube([22.0, 2.0, 5.5]);
            translate([-36.0, -22.5, base_h]) cube([2.0, 20.0, 5.5]);
        }

        // Corner notches (7 x 7 mm) clearing IP65 box internal screw pillars
        for (sx = [-1, 1], sy = [-1, 1]) {
            translate([sx * (tray_l/2 - 3.5) - 3.5, sy * (tray_w/2 - 3.5) - 3.5, -1])
                cube([7.5, 7.5, wall_h + 2]);
        }

        // Central M4 rod anchor + SIG lug + wire-port clearance window (16 x 18 mm)
        translate([-11.0, -9.0, -1])
            cube([16.0, 18.0, wall_h + 2]);
    }
}

// ----------------------------------------------------------------------------
// 3. 3.0 m Pipe Floor-Stabilizer Foot (90 mm OD, DN15 PVC Cap Socket)
// ----------------------------------------------------------------------------
module pvc15_floor_stabilizer_foot() {
    flange_od = 90.0;
    flange_h  = 5.0;
    hub_od    = 38.0;
    hub_h     = 28.0;
    cap_id    = 27.6;   // Slip/silicone fit over AS/NZS 1477 DN15 PVC end cap
    drain_d   = 8.0;
    slot_w    = 8.0;

    difference() {
        union() {
            // Wide anti-sway base flange
            cylinder(h = flange_h, d = flange_od);
            // Heavy-wall central cap socket hub
            cylinder(h = hub_h, d = hub_od);
        }
        // Blind socket for DN15 PVC end cap (23 mm deep engagement)
        translate([0, 0, flange_h])
            cylinder(h = hub_h, d = cap_id);
        // Bottom drain / centering vent hole
        translate([0, 0, -1])
            cylinder(h = flange_h + 2, d = drain_d);
        // 4 radial sediment-flush slots (prevents tank silt packing under float)
        for (ang = [0, 90, 180, 270]) {
            rotate([0, 0, ang])
                translate([21.0, -slot_w/2, -1])
                    cube([flange_od/2, slot_w, flange_h + 2]);
        }
    }
}

// ----------------------------------------------------------------------------
// 4. Top-Cap Drill Guide & 15 mm Marine-Epoxy Potting Alignment Collar
// ----------------------------------------------------------------------------
module top_cap_epoxy_potting_collar() {
    flange_od = 24.0;
    flange_h  = 4.0;
    spigot_od = 16.3;   // 0.1 mm radial slip inside Ø16.5 mm Class 18 PVC ID
    spigot_h  = 10.0;
    rod_bore  = 4.2;    // Concentric M4 brass rod bore
    wire_bore = 3.3;    // +3.3V / GND wire pass-through @ y = +5.5 mm

    difference() {
        union() {
            // Print-bed-ready flange on z=0..flange_h
            cylinder(h = flange_h, d = flange_od);
            // Alignment spigot rising z=flange_h..flange_h+spigot_h
            translate([0, 0, flange_h])
                cylinder(h = spigot_h, d = spigot_od);
        }
        // Center M4 brass rod concentric bore
        translate([0, 0, -1])
            cylinder(h = spigot_h + flange_h + 2, d = rod_bore);
        // Offset wire guide & drill jig bore (+Y = 5.5 mm)
        translate([0, 5.5, -1])
            cylinder(h = spigot_h + flange_h + 2, d = wire_bore);
        // Epoxy pour / air-vent notch on -X edge
        translate([-flange_od/2 - 1, -4.0, -1])
            cube([flange_od/2 - 5.2, 8.0, flange_h + 1.5]);
        translate([-spigot_od/2 - 1, -4.5, flange_h - 0.1])
            cube([spigot_od/2 - 4.2, 9.0, spigot_h + 2]);
    }
}

// --- Render Selection ---
if (part == "soldering_jig") {
    soldering_pitch_jig();
} else if (part == "ip65_tray") {
    ip65_esp32_ads1115_tray();
} else if (part == "floor_foot") {
    pvc15_floor_stabilizer_foot();
} else if (part == "potting_collar") {
    top_cap_epoxy_potting_collar();
} else {
    translate([-70, -55, 0]) soldering_pitch_jig();
    translate([0, 15, 0])    ip65_esp32_ads1115_tray();
    translate([95, 5, 0])    pvc15_floor_stabilizer_foot();
    translate([-65, 15, 0])  top_cap_epoxy_potting_collar();
    translate([-65, -20, 0]) centering_washer_3d();
}
