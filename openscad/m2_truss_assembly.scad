// ============================================================================
// 3 x M2 (250 mm) Interlaced Brass Rod Triangular Truss Water Level Sensor
// Full Parametric 3D CAD Assembly (AS/NZS 1477 15 mm Class 18 Pressure PVC)
//
// view_mode:
//   "assembled"    - Complete 4 x 250 mm = 1,000 mm truss inside 15 mm PVC
//   "node_macro"   - Equilateral truss clamp (Nut-Washer-Uhook-Washer-Nut) + open-air solder tack
//   "coupler_250"  - y = 250 mm joint with 3 x Ø4.0 mm F-F round brass standoffs + spacer discs
//   "top_cap"      - Top-anchored 3x M2 rods + ring lugs + marine epoxy plug + IP65 box
//   "bottom_float" - Free-floating silicone expansion pad + silica gel desiccant pack
// ============================================================================

use <m2_truss_spacer_disc.scad>;

$fn = 64;

view_mode       = "node_macro"; // assembled | node_macro | coupler_250 | top_cap | bottom_float
num_modules     = 4;            // 4 x 250 mm = 1,000 mm (scalable 2..12)
coupler_len     = 10.0;         // 8-10 mm M2 F-F round brass standoffs
show_pvc        = true;
show_shroud     = true;         // Optional 65-80 mm perforated outer shroud

mod_len         = 250.0;
total_len       = num_modules * mod_len;
pcd             = 9.5;
r_pcd           = pcd / 2.0;    // 4.75 mm (8.23 mm center-to-center)
rod_d           = 2.0;
coupler_od      = 4.0;
nut_af          = 4.0;
nut_h           = 1.6;
washer_od       = 5.0;
washer_t        = 0.3;
pipe_od         = 21.3;
pipe_id         = 17.0;         // Spec nominal 17.0 mm (16.5 mm conservative min)
shroud_od       = 75.0;
shroud_id       = 68.0;

// Rod positions: [90 deg = Rod 1 GND, 210 deg = Rod 2 ODD, 330 deg = Rod 3 EVEN]
rod_xy = [
    [r_pcd * cos(90),  r_pcd * sin(90)],
    [r_pcd * cos(210), r_pcd * sin(210)],
    [r_pcd * cos(330), r_pcd * sin(330)]
];

c_brass  = [0.85, 0.68, 0.25];
c_brass2 = [0.74, 0.56, 0.18];
c_glass  = [0.75, 0.92, 0.98, 0.58];
c_res_o  = [0.20, 0.55, 0.88];
c_res_e  = [0.16, 0.72, 0.52];
c_pvc    = [0.86, 0.88, 0.90, 0.35];
c_nylon  = [0.92, 0.92, 0.88];
c_epoxy  = [0.88, 0.76, 0.42, 0.72];

module m2_clamp_stack(x, y, z) {
    translate([x, y, z]) {
        color(c_brass2) {
            translate([0, 0, -0.55/2 - washer_t - nut_h]) cylinder(h = nut_h, d = nut_af / cos(30), $fn = 6);
            translate([0, 0,  0.55/2 + washer_t])         cylinder(h = nut_h, d = nut_af / cos(30), $fn = 6);
        }
        color(c_brass) {
            translate([0, 0, -0.55/2 - washer_t]) cylinder(h = washer_t, d = washer_od);
            translate([0, 0,  0.55/2])            cylinder(h = washer_t, d = washer_od);
        }
    }
}

module interlaced_node(z_pos, is_even = false) {
    gnd = rod_xy[0];
    bus = is_even ? rod_xy[2] : rod_xy[1];

    z_reed_nut = z_pos - 8.2;  // Lower clamp nuts on Rod 1 (GND)
    z_res_nut  = z_pos + 9.0;  // Higher clamp nuts (+17.2 mm) on Rod 2 (ODD) or Rod 3 (EVEN)

    m2_clamp_stack(gnd[0], gnd[1], z_reed_nut);
    m2_clamp_stack(bus[0], bus[1], z_res_nut);

    // Strictly vertical & centered glass reed switch on centerline (0, 0)
    color(c_glass)
        translate([0, 0, z_pos - 1.8])
            cylinder(h = 11.2, d = 2.0, center = true);
    // Open-air center solder tack on centerline (0, 0)
    color([0.82, 0.85, 0.90])
        translate([0, 0, z_pos + 4.3])
            sphere(d = 1.6);
    // Strictly vertical & centered E24 axial resistor coaxially above reed on (0, 0)
    color(is_even ? c_res_e : c_res_o)
        translate([0, 0, z_pos + 7.2])
            cylinder(h = 4.8, d = 2.3, center = true);
    // Radial tinned leads: Rod 1 (lower) -> center reed & center resistor -> Rod 2/3 (higher)
    color([0.78, 0.80, 0.84]) {
        hull() {
            translate([gnd[0], gnd[1], z_reed_nut]) sphere(d = 0.5);
            translate([0, 0, z_reed_nut]) sphere(d = 0.5);
        }
        hull() {
            translate([0, 0, z_pos + 9.6]) sphere(d = 0.5);
            translate([bus[0], bus[1], z_res_nut]) sphere(d = 0.5);
        }
    }
}

module pipe_cutaway(od, id, h, z0 = 0) {
    translate([0, 0, z0])
        difference() {
            cylinder(h = h, d = od);
            translate([0, 0, -1]) cylinder(h = h + 2, d = id);
            translate([-od, -od, -1]) cube([od * 2, od, h + 2]);
        }
}

if (view_mode == "node_macro") {
    for (p = rod_xy) color(c_brass) translate([p[0], p[1], -30]) cylinder(h = 60, d = rod_d);
    interlaced_node(-12.5, false); // Odd
    interlaced_node( 12.5, true);  // Even
    color(c_nylon) translate([0, 0, -27]) m2_truss_spacer_disc();
    color(c_nylon) translate([0, 0,  25]) m2_truss_spacer_disc();
    if (show_pvc) color(c_pvc) pipe_cutaway(pipe_od, pipe_id, 60, -30);
}
else if (view_mode == "coupler_250") {
    for (p = rod_xy) {
        color(c_brass)  translate([p[0], p[1], -30]) cylinder(h = 60, d = rod_d);
        color(c_brass2) translate([p[0], p[1], -coupler_len/2]) cylinder(h = coupler_len, d = coupler_od);
    }
    color(c_nylon) translate([0, 0, -coupler_len/2 - 2.0]) m2_truss_spacer_disc();
    color(c_nylon) translate([0, 0,  coupler_len/2])       m2_truss_spacer_disc();
    interlaced_node(-12.5, true);
    interlaced_node( 12.5, false);
    if (show_pvc) color(c_pvc) pipe_cutaway(pipe_od, pipe_id, 60, -30);
}
else if (view_mode == "bottom_float") {
    for (p = rod_xy) color(c_brass) translate([p[0], p[1], 0]) cylinder(h = 55, d = rod_d);
    interlaced_node(12.5, false);
    interlaced_node(37.5, true);
    color(c_nylon) translate([0, 0, 2]) m2_truss_spacer_disc();
    // Free-floating silicone/foam thermal expansion pad at bottom
    color([0.22, 0.25, 0.30]) translate([0, 0, -6]) cylinder(h = 6, d = 15.5);
    // Silica gel desiccant packet resting in bottom pocket
    color([0.95, 0.95, 0.90]) translate([-5, -4, -18]) cube([10, 8, 11]);
    if (show_pvc) color(c_pvc) pipe_cutaway(pipe_od, pipe_id, 78, -22);
}
else {
    // Full assembled 4 x 250 mm truss
    for (p = rod_xy) color(c_brass) translate([p[0], p[1], 0]) cylinder(h = total_len + 45, d = rod_d);
    for (j = [1 : num_modules - 1]) {
        jz = j * mod_len;
        for (p = rod_xy) color(c_brass2) translate([p[0], p[1], jz - coupler_len/2]) cylinder(h = coupler_len, d = coupler_od);
        color(c_nylon) translate([0, 0, jz - coupler_len/2 - 2]) m2_truss_spacer_disc();
        color(c_nylon) translate([0, 0, jz + coupler_len/2])     m2_truss_spacer_disc();
    }
    for (n = [0 : num_modules * 10 - 1]) {
        interlaced_node(12.5 + n * 25.0, (n % 2) == 1);
    }
    if (show_pvc) color(c_pvc) pipe_cutaway(pipe_od, pipe_id, total_len + 25, -20);
    if (show_shroud) color([0.65, 0.68, 0.72, 0.22]) pipe_cutaway(shroud_od, shroud_id, total_len + 30, -28);
}
