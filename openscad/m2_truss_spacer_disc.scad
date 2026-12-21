// ============================================================================
// 3 x M2 Triangular Truss Spacer Disc (15.5 mm OD x 2.0 mm, 9.5 mm PCD)
// Fits smoothly inside AS/NZS 1477 15 mm Class 18 PVC (~16.5-17.0 mm ID)
// Recommended print: PETG or Nylon, 100% infill, 0.12-0.16 mm layer, 0 supports
// ============================================================================

$fn = 96;

// --- Parametric Dimensions (mm) ---
disc_od      = 15.5;   // 15.5 mm spec OD (1.5 mm diametral clr to 17.0 mm ID)
disc_thick   = 2.0;    // Disc thickness
pcd          = 9.5;    // Pitch circle diameter for equilateral M2 rod triangle
hole_d       = 2.2;    // M2 rod slip-fit clearance bore (rod OD = 2.0 mm)
rim_chamfer  = 0.30;   // Smooth top/bottom OD lead-in chamfer for pipe insertion
bore_chamfer = 0.20;   // Bore lead-in bevel for threading M2 rods effortlessly

// Rod angular layout (equilateral 120 deg):
//   0 deg -> Rod 1 (GND) at (+4.75, 0) or +Y (90 deg)
//   90 deg (Rod 1 GND), 210 deg (Rod 2 ODD), 330 deg (Rod 3 EVEN)
rod_angles = [90, 210, 330];

module m2_truss_spacer_disc() {
    r_pcd = pcd / 2.0;
    difference() {
        // Chamfered outer cylinder
        hull() {
            translate([0, 0, rim_chamfer])
                cylinder(h = disc_thick - 2 * rim_chamfer, d = disc_od);
            cylinder(h = disc_thick, d = disc_od - 2 * rim_chamfer);
        }

        // Three equilateral M2 through-holes + top/bottom lead-in chamfers
        for (a = rod_angles) {
            hx = r_pcd * cos(a);
            hy = r_pcd * sin(a);
            translate([hx, hy, -0.5])
                cylinder(h = disc_thick + 1.0, d = hole_d);
            translate([hx, hy, -0.05])
                cylinder(h = bore_chamfer + 0.05, d1 = hole_d + 2 * bore_chamfer, d2 = hole_d);
            translate([hx, hy, disc_thick - bore_chamfer])
                cylinder(h = bore_chamfer + 0.05, d1 = hole_d, d2 = hole_d + 2 * bore_chamfer);
        }
    }
}

// Companion Top-Cap Drill Guide & Marine-Epoxy Alignment Collar (print-bed ready)
module m2_truss_top_epoxy_collar() {
    flange_od = 24.0;
    flange_h  = 4.0;
    spigot_od = 16.3;
    spigot_h  = 10.0;
    r_pcd     = pcd / 2.0;

    difference() {
        union() {
            cylinder(h = flange_h, d = flange_od);
            translate([0, 0, flange_h])
                cylinder(h = spigot_h, d = spigot_od);
        }
        // Three equilateral M2 bores on 9.5 mm PCD
        for (a = rod_angles) {
            translate([r_pcd * cos(a), r_pcd * sin(a), -1])
                cylinder(h = flange_h + spigot_h + 2, d = hole_d);
        }
        // Side epoxy pour / vent slot on -X between Rod 1 and Rod 2
        translate([-flange_od/2 - 1, -2.8, -1])
            cube([flange_od/2 - 5.2, 5.6, flange_h + 1.5]);
        translate([-spigot_od/2 - 1, -3.2, flange_h - 0.1])
            cube([spigot_od/2 - 4.4, 6.4, spigot_h + 2]);
    }
}

m2_truss_spacer_disc();
