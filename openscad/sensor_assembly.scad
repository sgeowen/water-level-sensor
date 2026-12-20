// ============================================================================
// Modular M4 Brass Rod & Axial Resistor Water Level Sensor (2 x 500 mm)
// Full Parametric 3D CAD Assembly (AS/NZS 1477 Metric Pressure PVC)
//
// Supported view_mode values:
//   "assembled"     - Complete 1,000 mm dual-segment probe with cut-away PVC
//   "exploded"      - Two 500 mm modules separated vertically before coupling
//   "coupler_macro" - Detailed y = 500 mm joint (Nodes 19-22, nut, ladder, GND)
//   "top_cap"       - Top-cap anchor, 50 mm stub, epoxy plug, IP65 box, lug
//   "cross_section" - Slice right at y = 500 mm inside 16.5 mm ID PVC pipe
// ============================================================================

use <centering_washer.scad>;

$fn = 64;

// --- View Selector ---
view_mode       = "coupler_macro"; // assembled | exploded | coupler_macro | top_cap | cross_section
coupler_type    = "hex";           // "hex" (7 mm AF / 8.08 mm AC) | "round" (6 mm OD)
include_jam_nuts = true;
explode_gap     = 110;             // mm separation between 500 mm modules in exploded view
show_pvc_cutaway = true;
show_shroud     = true;

// --- Key Dimensions (mm) ---
seg_len         = 500.0;
node_pitch      = 25.0;
first_node_z    = 12.5;
nodes_per_seg   = 20;

rod_d           = 4.0;
hs_d            = 4.8;
hs_len          = 18.0;

coupler_len     = 10.0;     // 10-15 mm; 10 mm minimizes reed glass overlap
hex_af          = 7.0;      // DIN 6334 M4 hex coupling nut across flats
round_coupler_d = 6.0;      // Alternate round M4 brass coupling nut
jam_nut_h       = 2.2;      // DIN 439 thin M4 brass hex jam nut
jam_nut_af      = 7.0;

reed_d          = 2.0;
reed_len        = 14.0;
res_d           = 2.3;
res_len         = 6.5;
gnd_wire_d      = 1.5;      // 24 AWG PVC insulated (~1.4-1.6 mm OD)
ladder_wire_d   = 0.8;      // Bridge / bus lead wire

// AS/NZS 1477 Pressure PVC
inner_pipe_od   = 21.3;     // DN15 Class 18
inner_pipe_id   = 16.5;     // Conservative min ID
shroud_od       = 75.0;     // 65 mm nominal pressure PVC ~75 mm OD (~68 mm ID)
shroud_id       = 68.0;
floor_clearance = 28.0;     // 25-30 mm gap above tank floor

// Float
float_id        = 26.0;
float_od        = 50.0;
float_h         = 36.0;
float_level_z   = 362.5;    // Position along probe

// Top-Cap Anchor
anchor_stub_len = 50.0;     // Extension stub above y = 1000 mm (fixes 12.5 mm tail shortfall!)
epoxy_plug_h    = 15.0;
cap_wall_h      = 4.0;
epdm_gasket_h   = 2.0;
ip65_w          = 85.0;
ip65_d          = 58.0;
ip65_h          = 35.0;
ip65_wall       = 3.0;

// Colors
c_brass  = [0.83, 0.67, 0.25];
c_brass2 = [0.72, 0.56, 0.18];
c_hs     = [0.16, 0.17, 0.20];
c_glass  = [0.75, 0.90, 0.95, 0.65];
c_res    = [0.22, 0.52, 0.82];   // 1% metal film blue body
c_gnd    = [0.18, 0.20, 0.22];
c_pos    = [0.85, 0.22, 0.20];
c_pvc    = [0.86, 0.87, 0.88, 0.35];
c_shroud = [0.60, 0.63, 0.66, 0.28];
c_float  = [0.95, 0.45, 0.12];
c_epoxy  = [0.88, 0.80, 0.55, 0.72];
c_box    = [0.78, 0.80, 0.82, 0.50];
c_nylon  = [0.92, 0.91, 0.86];

// --- Helper Modules ---
module hex_prism(af, h) {
    cylinder(h = h, d = af / cos(30), $fn = 6);
}

module brass_rod_seg(len) {
    color(c_brass)
        cylinder(h = len, d = rod_d);
}

module heat_shrink_sleeves() {
    color(c_hs)
        for (i = [0 : nodes_per_seg - 2]) {
            z_mid = first_node_z + i * node_pitch + node_pitch / 2;
            translate([0, 0, z_mid - hs_len / 2])
                cylinder(h = hs_len, d = hs_d);
        }
}

module coupling_nut_assy(center_z) {
    translate([0, 0, center_z - coupler_len / 2]) {
        color(c_brass2)
            if (coupler_type == "hex")
                hex_prism(hex_af, coupler_len);
            else
                cylinder(h = coupler_len, d = round_coupler_d);

        // Thin insulating heat-shrink barrier over coupler (0.4 mm wall)
        color([0.92, 0.78, 0.15, 0.30])
            cylinder(h = coupler_len + 0.4,
                     d = (coupler_type == "hex" ? hex_af / cos(30) : round_coupler_d) + 0.8);
    }

    if (include_jam_nuts) {
        color(c_brass2) {
            translate([0, 0, center_z - coupler_len / 2 - jam_nut_h])
                hex_prism(jam_nut_af, jam_nut_h);
            translate([0, 0, center_z + coupler_len / 2])
                hex_prism(jam_nut_af, jam_nut_h);
        }
    }
}

module reed_and_resistor_node(z_pos, x_shift = 0, y_offset = 3.55) {
    // Glass reed switch (parallel to rod, front/outward)
    translate([-1.3 + x_shift, y_offset, z_pos]) {
        color(c_glass)
            cylinder(h = reed_len, d = reed_d, center = true);
        color([0.75, 0.75, 0.78])
            cylinder(h = reed_len + 5.0, d = 0.55, center = true);
    }
    // 1 kOhm 1/4W metal-film axial resistor alongside reed
    translate([1.25 + x_shift, y_offset + 0.15, z_pos]) {
        color(c_res)
            cylinder(h = res_len, d = res_d, center = true);
        color([0.82, 0.82, 0.85])
            cylinder(h = res_len + 8.0, d = 0.55, center = true);
    }
    // Tap solder bridge from reed lower lead to brass rod
    color([0.78, 0.78, 0.80])
        translate([-1.3, 1.9, z_pos - reed_len/2 - 1.5])
            rotate([-90, 0, 0])
                cylinder(h = y_offset - 1.9, d = 0.65);
}

module segment_module(node_range = [0 : nodes_per_seg - 1], with_washers = true) {
    brass_rod_seg(seg_len);
    heat_shrink_sleeves();

    // Nodes on +Y side (slightly pushed out near coupler ends if nut is wide)
    for (i = node_range) {
        z = first_node_z + i * node_pitch;
        near_joint = (i == 0 || i == nodes_per_seg - 1);
        y_off = (near_joint && coupler_type == "hex") ? 4.95 : 3.55;
        reed_and_resistor_node(z, 0, y_off);
    }

    // Rear 24 AWG GND return wire (-Y)
    color(c_gnd)
        translate([0, -3.15, 0])
            cylinder(h = seg_len, d = gnd_wire_d);

    // Centering washers at z = 25, 250, 475 mm (adjacent to coupler)
    if (with_washers) {
        color(c_nylon) {
            for (wz = [25, 250, 475])
                translate([0, 0, wz - 1.0])
                    centering_washer_3d();
        }
    }
}

module pipe_shell(od, id, h, z0 = 0, cutaway = true) {
    translate([0, 0, z0])
        difference() {
            cylinder(h = h, d = od);
            translate([0, 0, -1])
                cylinder(h = h + 2, d = id);
            if (cutaway)
                translate([-od, -od, -1])
                    cube([od, od * 2, h + 2]);
        }
}

module top_cap_anchor_assy(z_base = 1000.0) {
    // Anchor coupler joining top of Segment 2 (z=1000) to 50 mm brass anchor stub
    translate([0, 0, z_base]) {
        color(c_brass)
            cylinder(h = anchor_stub_len, d = rod_d);
        // Anchor coupler straddling z=1000 (sits slightly above Node 40 at 987.5)
        color(c_brass2)
            translate([0, 0, -5])
                hex_prism(hex_af, 10);

        // Epoxy vapour-seal plug inside upper 15 mm pipe
        color(c_epoxy)
            translate([0, 0, 8])
                difference() {
                    cylinder(h = epoxy_plug_h, d = inner_pipe_id - 0.1);
                    cylinder(h = epoxy_plug_h + 1, d = rod_d);
                }

        // PVC reducer cap seated over 15 mm pipe
        color([0.90, 0.90, 0.92])
            translate([0, 0, 23]) {
                difference() {
                    union() {
                        cylinder(h = cap_wall_h, d = 34.0);
                        translate([0, 0, -16])
                            cylinder(h = 16, d = inner_pipe_od + 6.0);
                    }
                    translate([0, 0, -17])
                        cylinder(h = 17, d = inner_pipe_od);
                    translate([0, 0, -1])
                        cylinder(h = cap_wall_h + 2, d = 4.2);
                    // Pass-through hole for +5V & GND wires
                    translate([0, 5.5, -1])
                        cylinder(h = cap_wall_h + 2, d = 3.2);
                }
            }

        // EPDM sealing gasket
        color([0.12, 0.12, 0.14])
            translate([0, 0, 27])
                difference() {
                    cylinder(h = epdm_gasket_h, d = 32.0);
                    translate([0, 0, -0.5]) cylinder(h = epdm_gasket_h + 1, d = 4.2);
                }

        // IP65 Enclosure (85 x 58 x 35 mm) cutaway
        color(c_box)
            translate([0, 0, 29])
                difference() {
                    translate([-ip65_w/2, -ip65_d/2, 0])
                        cube([ip65_w, ip65_d, ip65_h]);
                    translate([-ip65_w/2 + ip65_wall, -ip65_d/2 + ip65_wall, ip65_wall])
                        cube([ip65_w - 2*ip65_wall, ip65_d - 2*ip65_wall, ip65_h]);
                    if (show_pvc_cutaway)
                        translate([-ip65_w, -ip65_d, 0])
                            cube([ip65_w, ip65_d * 2, ip65_h + 5]);
                    translate([0, 0, -0.5]) cylinder(h = ip65_wall + 1, d = 4.2);
                    translate([0, 5.5, -0.5]) cylinder(h = ip65_wall + 1, d = 3.2);
                }

        // Brass clamping washer, SIG solder ring lug & double jam nuts inside IP65 box
        translate([0, 0, 32]) {
            color(c_brass) cylinder(h = 1.0, d = 9.0); // M4 flat washer
            color([0.92, 0.72, 0.20]) {                // Ring lug (SIG -> Nano A0)
                translate([0, 0, 1.0]) cylinder(h = 0.8, d = 8.0);
                translate([0, 0, 1.0]) rotate([0, 90, 0]) cylinder(h = 12, d = 1.6);
            }
            color(c_brass2) translate([0, 0, 1.8]) hex_prism(jam_nut_af, jam_nut_h);
            color(c_brass2) translate([0, 0, 4.0]) hex_prism(jam_nut_af, jam_nut_h);
        }

        // +5V & GND leads rising from epoxy plug to JST-XH header area
        color(c_pos) translate([1.0, 5.5, 5]) cylinder(h = 34, d = 1.3);
        color(c_gnd) translate([-1.0, 5.5, 5]) cylinder(h = 34, d = 1.3);

        // PG7 cable gland on right side of IP65 box
        color([0.25, 0.28, 0.32])
            translate([ip65_w/2, 0, 46])
                rotate([0, 90, 0])
                    cylinder(h = 16, d = 12.5);
    }
}

// --- Render Selected View Mode ---
if (view_mode == "coupler_macro") {
    // Macro view centered at y = 500 mm showing Nodes 19, 20, 21, 22
    translate([0, 0, -500]) {
        color(c_brass) translate([0, 0, 455]) cylinder(h = 45, d = rod_d);
        color(c_brass) translate([0, 0, 500]) cylinder(h = 45, d = rod_d);
        coupling_nut_assy(500);

        for (z = [462.5, 487.5, 512.5, 537.5]) {
            near = (z == 487.5 || z == 512.5);
            reed_and_resistor_node(z, 0, near ? 4.95 : 3.55);
        }

        // LADDER bridge wire routing cleanly past front of coupler
        color(c_pos)
            translate([1.25, 5.1, 487.5])
                cylinder(h = 25.0, d = 1.2);

        // GND return wire bowed smoothly past rear of coupler
        color(c_gnd)
            hull() {
                translate([0, -3.15, 475]) cylinder(h = 1, d = gnd_wire_d);
                translate([0, -4.65, 492]) cylinder(h = 1, d = gnd_wire_d);
            }
        color(c_gnd)
            translate([0, -4.65, 492]) cylinder(h = 16, d = gnd_wire_d);
        color(c_gnd)
            hull() {
                translate([0, -4.65, 508]) cylinder(h = 1, d = gnd_wire_d);
                translate([0, -3.15, 525]) cylinder(h = 1, d = gnd_wire_d);
            }

        // Adjacent washers
        color(c_nylon) {
            translate([0, 0, 474]) centering_washer_3d();
            translate([0, 0, 524]) centering_washer_3d();
        }

        // Cutaway 15 mm PVC pipe
        color(c_pvc)
            pipe_shell(inner_pipe_od, inner_pipe_id, 90, 455, show_pvc_cutaway);
    }
}
else if (view_mode == "top_cap") {
    translate([0, 0, -1000]) {
        color(c_brass) translate([0, 0, 965]) cylinder(h = 35, d = rod_d);
        reed_and_resistor_node(987.5, 0, 3.55);
        color(c_nylon) translate([0, 0, 974]) centering_washer_3d();
        color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, 60, 965, show_pvc_cutaway);
        top_cap_anchor_assy(1000);
    }
}
else if (view_mode == "exploded") {
    // Bottom Segment (0..500)
    segment_module();
    // Separated Coupling Nut at midpoint
    coupling_nut_assy(seg_len + explode_gap * 0.5);
    // Upper Segment shifted upward
    translate([0, 0, seg_len + explode_gap])
        segment_module();
    // Top Anchor lifted higher
    translate([0, 0, explode_gap * 1.45])
        top_cap_anchor_assy(1000);
    // Inner PVC Pipe & Float offset to the side (+X) for unobstructed reading
    translate([70, 0, -10]) {
        color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, 1040, 0, true);
        color(c_float)
            translate([0, 0, float_level_z])
                difference() {
                    cylinder(h = float_h, d = float_od);
                    translate([0, 0, -1]) cylinder(h = float_h + 2, d = float_id);
                }
    }
}
else if (view_mode == "cross_section") {
    // 2 mm thin slice centered at y = 500 mm
    color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, 2.0, -1.0, false);
    translate([0, 0, -1.0]) {
        color(c_brass2)
            if (coupler_type == "hex") hex_prism(hex_af, 2.0);
            else cylinder(h = 2.0, d = round_coupler_d);
        color([0.92, 0.78, 0.15, 0.4])
            cylinder(h = 2.0, d = (coupler_type == "hex" ? hex_af / cos(30) : round_coupler_d) + 0.8);
        color(c_glass) translate([-1.3, 4.95, 0]) cylinder(h = 2.0, d = reed_d);
        color(c_res)   translate([1.25, 5.10, 0]) cylinder(h = 2.0, d = res_d);
        color(c_gnd)   translate([0, -4.65, 0])   cylinder(h = 2.0, d = gnd_wire_d);
    }
}
else {
    // "assembled"
    segment_module();
    translate([0, 0, seg_len]) segment_module();
    coupling_nut_assy(seg_len);
    top_cap_anchor_assy(1000);
    color(c_pvc) pipe_shell(inner_pipe_od, inner_pipe_id, 1035, -12, show_pvc_cutaway);
    color([0.85, 0.86, 0.88]) translate([0, 0, -24]) cylinder(h = 16, d = inner_pipe_od + 6);
    color(c_float)
        translate([0, 0, float_level_z])
            difference() {
                cylinder(h = float_h, d = float_od);
                translate([0, 0, -1]) cylinder(h = float_h + 2, d = float_id);
            }
    if (show_shroud)
        color(c_shroud)
            pipe_shell(shroud_od, shroud_id, 1050, -floor_clearance, true);
}
