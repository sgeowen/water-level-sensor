// ============================================================================
// Modular M4 Brass Rod & Axial Resistor Water Level Sensor (v2 — 3-Tank System)
// Full Parametric 3D CAD Assembly (AS/NZS 1477 15 mm Class 18 Pressure PVC)
//
// Tank Presets (tank_preset):
//   "1.2m" : 3 x 500 mm (cut top to 1,260 mm), 62.5 mm pitch, 20 nodes
//   "2.0m" : 4 x 500 mm (2,000 mm),           100.0 mm pitch, 20 nodes
//   "3.0m" : 6 x 500 mm (3,000 mm),           125.0 mm pitch, 24 nodes
//
// View Modes (view_mode):
//   "assembled"     - Complete probe inside cutaway 15 mm PVC pipe
//   "exploded"      - Segments separated vertically before coupling
//   "coupler_macro" - Macro view at y = 500 mm (hex coupler, jam nuts, Option 1 tags)
//   "top_cap"       - Top-cap vapour seal, reducer cap, IP65 box, ESP32 + ADS1115
//   "cross_section" - Thin slice at y = 500 mm inside 16.5 mm ID pipe
// ============================================================================

use <centering_washer.scad>;
use <workshop_jigs_and_mounts.scad>;

$fn = 64;

// --- Primary Selectors ---
tank_preset      = "2.0m";          // "1.2m" | "2.0m" | "3.0m"
view_mode        = "coupler_macro"; // assembled | exploded | coupler_macro | top_cap | cross_section
show_pvc_cutaway = true;
show_shroud      = false;           // Default false (sheltered/indoor/potable tanks)
use_solder_tags  = true;            // Option 1: M4 solder tag + twin DIN 439 jam nuts per node
explode_gap      = 120;

// --- Derived Preset Parameters ---
seg_count     = (tank_preset == "1.2m") ? 3 : ((tank_preset == "3.0m") ? 6 : 4);
rod_total_len = (tank_preset == "1.2m") ? 1260.0 : ((tank_preset == "3.0m") ? 3000.0 : 2000.0);
node_pitch    = (tank_preset == "1.2m") ? 62.5 : ((tank_preset == "3.0m") ? 125.0 : 100.0);
total_nodes   = (tank_preset == "3.0m") ? 24 : 20;
first_node_z  = node_pitch / 2.0;

// --- Hardware Dimensions (mm) ---
seg_len       = 500.0;
rod_d         = 4.0;
hs_d          = 4.8;
coupler_len   = 12.0;     // 10-15 mm DIN 6334 M4 hex brass coupling nut
hex_af        = 7.0;      // 7.0 mm AF / 8.08 mm AC across corners
jam_nut_h     = 2.2;      // DIN 439 thin M4 brass hex jam nut
tag_thk       = 0.5;      // M4 brass solder ring tag

reed_d        = 2.0;
reed_len      = 14.0;
res_d         = 2.3;
res_len       = 6.5;
gnd_wire_d    = 1.5;      // 24 AWG PVC insulated

// AS/NZS 1477 DN15 Class 18 Pressure PVC
inner_pipe_od = 21.3;
inner_pipe_id = 16.5;     // Conservative min ID
shroud_od     = 75.0;     // Optional 65 mm nominal shroud
shroud_id     = 68.0;

// Float & Top-Cap
float_id      = 26.0;
float_od      = 50.0;
float_h       = 36.0;
float_level_z = first_node_z + 7 * node_pitch;
epoxy_plug_h  = 15.0;
cap_wall_h    = 4.0;
epdm_gasket_h = 2.0;
ip65_w        = 85.0;
ip65_d        = 58.0;
ip65_h        = 35.0;
ip65_wall     = 3.0;

// Colors
c_brass  = [0.83, 0.67, 0.25];
c_brass2 = [0.72, 0.56, 0.18];
c_hs     = [0.16, 0.17, 0.20];
c_glass  = [0.75, 0.90, 0.95, 0.65];
c_res    = [0.22, 0.52, 0.82];
c_gnd    = [0.18, 0.20, 0.22];
c_pos    = [0.85, 0.22, 0.20];
c_pvc    = [0.86, 0.87, 0.88, 0.35];
c_shroud = [0.60, 0.63, 0.66, 0.25];
c_float  = [0.95, 0.45, 0.12];
c_epoxy  = [0.88, 0.80, 0.55, 0.72];
c_box    = [0.78, 0.80, 0.82, 0.45];
c_nylon  = [0.92, 0.91, 0.86];

// Hex prism with FLAT faces oriented toward +Y / -Y (recommended alignment!)
module hex_prism_flat_y(af, h) {
    cylinder(h = h, d = af / cos(30), $fn = 6);
}

module hex_coupler_assy(center_z) {
    translate([0, 0, center_z - coupler_len / 2]) {
        color(c_brass2) hex_prism_flat_y(hex_af, coupler_len);
        // Thin 0.4 mm heat-shrink barrier over coupler + jam nuts
        color([0.92, 0.78, 0.15, 0.30])
            translate([0, 0, -jam_nut_h - 0.3])
                cylinder(h = coupler_len + 2 * jam_nut_h + 0.6, d = hex_af / cos(30) + 0.8);
    }
    color(c_brass2) {
        translate([0, 0, center_z - coupler_len / 2 - jam_nut_h])
            hex_prism_flat_y(hex_af, jam_nut_h);
        translate([0, 0, center_z + coupler_len / 2])
            hex_prism_flat_y(hex_af, jam_nut_h);
    }
}

module option1_node_assy(z_pos) {
    // Twin thin M4 brass jam nuts clamping an M4 solder tag (flat faces parallel to Y)
    if (use_solder_tags) {
        color(c_brass2) {
            translate([0, 0, z_pos - tag_thk/2 - jam_nut_h]) hex_prism_flat_y(hex_af, jam_nut_h);
            translate([0, 0, z_pos + tag_thk/2])             hex_prism_flat_y(hex_af, jam_nut_h);
        }
        // Solder tag tab projecting toward +Y ladder plane
        color([0.92, 0.74, 0.22])
            translate([0, 0, z_pos - tag_thk/2]) {
                cylinder(h = tag_thk, d = 7.4);
                translate([-1.8, 0, 0]) cube([3.6, 5.2, tag_thk]);
            }
    }

    // Flat-aligned clearance: nut flat (3.5) + 0.4 barrier = 3.9 mm -> component center ~5.0 mm
    y_off = use_solder_tags ? 5.05 : 3.55;
    translate([-1.3, y_off, z_pos]) {
        color(c_glass) cylinder(h = reed_len, d = reed_d, center = true);
        color([0.75, 0.75, 0.78]) cylinder(h = reed_len + 5.0, d = 0.55, center = true);
    }
    translate([1.25, y_off + 0.15, z_pos]) {
        color(c_res) cylinder(h = res_len, d = res_d, center = true);
        color([0.82, 0.82, 0.85]) cylinder(h = res_len + 8.0, d = 0.55, center = true);
    }
}

module rod_segment(seg_idx, z_len = seg_len) {
    z_start = seg_idx * seg_len;
    color(c_brass) cylinder(h = z_len, d = rod_d);
    color(c_gnd)   translate([0, -4.65, 0]) cylinder(h = z_len, d = gnd_wire_d);

    // Populate nodes falling inside [z_start, z_start + z_len]
    for (k = [0 : total_nodes - 1]) {
        gz = first_node_z + k * node_pitch;
        if (gz >= z_start && gz < z_start + z_len - 20.0) {
            option1_node_assy(gz - z_start);
        }
    }
    // Heat-shrink sleeves between nodes
    color(c_hs)
        for (k = [0 : total_nodes - 2]) {
            gz_mid = first_node_z + k * node_pitch + node_pitch / 2;
            if (gz_mid > z_start + 12 && gz_mid < z_start + z_len - 12) {
                sl = node_pitch - 8.0;
                translate([0, 0, gz_mid - z_start - sl/2])
                    cylinder(h = sl, d = hs_d);
            }
        }
    // Centering washers: at segment bottom + mid-segment (if > 300 mm)
    color(c_nylon) {
        if (z_len > 150) translate([0, 0, 14]) centering_washer_3d();
        if (z_len > 350) translate([0, 0, 250]) centering_washer_3d();
    }
}

module pipe_shell(od, id, h, z0 = 0, cutaway = true) {
    translate([0, 0, z0])
        difference() {
            cylinder(h = h, d = od);
            translate([0, 0, -1]) cylinder(h = h + 2, d = id);
            if (cutaway) translate([-od, -od, -1]) cube([od, od * 2, h + 2]);
        }
}

module top_cap_esp32_assy(z_top = rod_total_len) {
    // Note: no extra stub needed in v2! Every tank has >= 41.25 mm tail above top node.
    z_cap = z_top - 30.0;
    translate([0, 0, z_cap]) {
        // 15 mm marine epoxy vapour-seal plug inside 15 mm pipe
        color(c_epoxy)
            difference() {
                cylinder(h = epoxy_plug_h, d = inner_pipe_id - 0.1);
                translate([0, 0, -0.5]) cylinder(h = epoxy_plug_h + 1, d = rod_d);
            }
        // PVC reducer cap
        color([0.90, 0.90, 0.92])
            translate([0, 0, epoxy_plug_h]) {
                difference() {
                    union() {
                        cylinder(h = cap_wall_h, d = 34.0);
                        translate([0, 0, -14]) cylinder(h = 14, d = inner_pipe_od + 6.0);
                    }
                    translate([0, 0, -15]) cylinder(h = 15, d = inner_pipe_od);
                    translate([0, 0, -1]) cylinder(h = cap_wall_h + 2, d = 4.2);
                    translate([0, 5.5, -1]) cylinder(h = cap_wall_h + 2, d = 3.2);
                }
            }
        // EPDM gasket
        color([0.12, 0.12, 0.14])
            translate([0, 0, epoxy_plug_h + cap_wall_h])
                difference() {
                    cylinder(h = epdm_gasket_h, d = 32.0);
                    translate([0, 0, -0.5]) cylinder(h = epdm_gasket_h + 1, d = 4.2);
                }
        // IP65 box (85 x 58 x 35 mm) with ESP32 + ADS1115 PCB footprint
        z_box = epoxy_plug_h + cap_wall_h + epdm_gasket_h;
        color(c_box)
            translate([0, 0, z_box])
                difference() {
                    translate([-ip65_w/2, -ip65_d/2, 0]) cube([ip65_w, ip65_d, ip65_h]);
                    translate([-ip65_w/2 + ip65_wall, -ip65_d/2 + ip65_wall, ip65_wall])
                        cube([ip65_w - 2*ip65_wall, ip65_d - 2*ip65_wall, ip65_h]);
                    if (show_pvc_cutaway)
                        translate([-ip65_w, -ip65_d, 0]) cube([ip65_w, ip65_d * 2, ip65_h + 5]);
                    translate([0, 0, -0.5]) cylinder(h = ip65_wall + 1, d = 4.2);
                }
        // Brass flat washer + SIG ring terminal + double jam nuts
        translate([0, 0, z_box + ip65_wall]) {
            color(c_brass) cylinder(h = 1.0, d = 9.0);
            color([0.92, 0.72, 0.20]) {
                translate([0, 0, 1.0]) cylinder(h = 0.8, d = 8.0);
                translate([0, 0, 1.0]) rotate([0, 90, 0]) cylinder(h = 12, d = 1.6);
            }
            color(c_brass2) translate([0, 0, 1.8]) hex_prism_flat_y(hex_af, jam_nut_h);
            color(c_brass2) translate([0, 0, 4.0]) hex_prism_flat_y(hex_af, jam_nut_h);
        }
        // Top-cap epoxy potting alignment collar seated on pipe rim
        color(c_nylon)
            translate([0, 0, 5.0])
                top_cap_epoxy_potting_collar();
        // IP65 internal ESP32 + ADS1115 carrier tray
        color([0.30, 0.34, 0.40])
            translate([0, 0, z_box + ip65_wall])
                ip65_esp32_ads1115_tray();
        // ESP32 + ADS1115 schematic block offset away from brass rod antenna area
        color([0.15, 0.40, 0.78]) translate([15, -14, z_box + 8]) cube([22, 28, 12]);
        color([0.15, 0.20, 0.25]) translate([ip65_w/2, 0, z_box + 17]) rotate([0, 90, 0]) cylinder(h = 16, d = 12.5); // PG7 power gland
        // +3.3V & GND leads rising from epoxy plug
        color(c_pos) translate([1.0, 5.5, -6]) cylinder(h = 34, d = 1.3);
        color(c_gnd) translate([-1.0, 5.5, -6]) cylinder(h = 34, d = 1.3);
    }
}

// --- View Selector ---
if (view_mode == "coupler_macro") {
    // Centered at y = 500 mm (shows adjacent nodes at 500 ± pitch/2 -> clear air gap!)
    translate([0, 0, -500]) {
        color(c_brass) translate([0, 0, 440]) cylinder(h = 60, d = rod_d);
        color(c_brass) translate([0, 0, 500]) cylinder(h = 60, d = rod_d);
        hex_coupler_assy(500);
        option1_node_assy(500 - node_pitch / 2);
        option1_node_assy(500 + node_pitch / 2);
        color(c_pos) translate([1.25, 5.2, 500 - node_pitch / 2]) cylinder(h = node_pitch, d = 1.2);
        color(c_gnd) translate([0, -4.65, 440]) cylinder(h = 120, d = gnd_wire_d);
        color(c_nylon) {
            translate([0, 0, 486]) centering_washer_3d();
            translate([0, 0, 512]) centering_washer_3d();
        }
        color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, 120, 440, show_pvc_cutaway);
    }
}
else if (view_mode == "top_cap") {
    translate([0, 0, -rod_total_len]) {
        z_last = first_node_z + (total_nodes - 1) * node_pitch;
        color(c_brass) translate([0, 0, rod_total_len - 95]) cylinder(h = 95, d = rod_d);
        option1_node_assy(z_last);
        color(c_nylon) translate([0, 0, z_last - 20]) centering_washer_3d();
        color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, 80, rod_total_len - 95, show_pvc_cutaway);
        top_cap_esp32_assy(rod_total_len);
    }
}
else if (view_mode == "exploded") {
    for (s = [0 : seg_count - 1]) {
        this_len = (s == seg_count - 1) ? (rod_total_len - s * seg_len) : seg_len;
        translate([0, 0, s * (seg_len + explode_gap)]) rod_segment(s, this_len);
        if (s < seg_count - 1)
            hex_coupler_assy((s + 1) * seg_len + s * explode_gap + explode_gap * 0.5);
    }
    translate([0, 0, (seg_count - 1) * explode_gap + 90]) top_cap_esp32_assy(rod_total_len);
    translate([75, 0, -10]) {
        color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, rod_total_len - 10, 0, true);
        color(c_nylon) translate([0, 0, -29]) pvc15_floor_stabilizer_foot();
        color(c_float) translate([0, 0, float_level_z])
            difference() { cylinder(h = float_h, d = float_od); translate([0, 0, -1]) cylinder(h = float_h + 2, d = float_id); }
    }
}
else if (view_mode == "cross_section") {
    color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, 2.0, -1.0, false);
    translate([0, 0, -1.0]) {
        color(c_brass2) hex_prism_flat_y(hex_af, 2.0);
        color([0.92, 0.78, 0.15, 0.4]) cylinder(h = 2.0, d = hex_af / cos(30) + 0.8);
        color(c_glass) translate([-1.3, 5.05, 0]) cylinder(h = 2.0, d = reed_d);
        color(c_res)   translate([1.25, 5.20, 0]) cylinder(h = 2.0, d = res_d);
        color(c_gnd)   translate([0, -4.65, 0])   cylinder(h = 2.0, d = gnd_wire_d);
    }
}
else {
    for (s = [0 : seg_count - 1]) {
        this_len = (s == seg_count - 1) ? (rod_total_len - s * seg_len) : seg_len;
        translate([0, 0, s * seg_len]) rod_segment(s, this_len);
        if (s < seg_count - 1) hex_coupler_assy((s + 1) * seg_len);
    }
    top_cap_esp32_assy(rod_total_len);
    color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, rod_total_len - 10, -10, show_pvc_cutaway);
    color([0.85, 0.86, 0.88]) translate([0, 0, -24]) cylinder(h = 16, d = inner_pipe_od + 6);
    color(c_nylon) translate([0, 0, -29]) pvc15_floor_stabilizer_foot();
    color(c_float) translate([0, 0, float_level_z])
        difference() { cylinder(h = float_h, d = float_od); translate([0, 0, -1]) cylinder(h = float_h + 2, d = float_id); }
    if (show_shroud) color(c_shroud) pipe_shell(shroud_od, shroud_id, rod_total_len + 10, -28, true);
}
