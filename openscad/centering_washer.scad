// ============================================================================
// Notched Centering Washer - Modular M4 Brass Rod Water Level Sensor
// Fits inside AS/NZS 1477 15 mm Class 18 Pressure PVC (~16.5 mm min ID)
// Recommended material: PETG or Nylon (PA6/PA12), 100% infill, 0.12-0.16 mm layer
// ============================================================================

$fn = 96;

// --- Core Parametric Dimensions (mm) ---
washer_od        = 15.8;   // 15.5-16.0 mm OD spec (0.35 mm radial clr to 16.5 mm ID)
washer_thick     = 2.0;    // Disc thickness
bore_d           = 4.2;    // M4 rod clearance bore (use 4.9 if sliding over heat-shrink)
rim_chamfer      = 0.30;   // Lead-in bevel on top/bottom OD edges for smooth pipe glide

// Front Relief Slot (resistor ladder + reed lead pass-through)
// Centered along +Y axis, opening radially outward to the rim
front_slot_w     = 5.4;    // Fits reed (2.0) + gap (0.4) + resistor (2.3) = 4.7 mm (or 5.1 mm 2-pin header)
front_slot_y_min = 3.4;    // Leaves 1.30 mm solid radial bridge to M4 bore (3.4 - 2.1)
front_corner_r   = 0.4;    // Inner fillet radius to reduce stress concentration

// Rear Notch (24 AWG insulated GND return wire)
// Centered along -Y axis, opening radially outward to the rim
rear_notch_w     = 2.2;    // Fits 24 AWG PVC (~1.5 mm) or PTFE (~1.2 mm) with slip clearance
rear_notch_y_min = 4.0;    // Leaves 1.90 mm solid radial bridge to M4 bore (4.0 - 2.1)
rear_corner_r    = 0.35;   // Inner fillet radius

// Optional drill-guide dimples (for CNC / hand-drilled nylon blanks)
show_drill_marks = false;

// --- 2D Profile ---
module rounded_slot(w, y_min, y_max, cr) {
    translate([-w/2 + cr, y_min + cr])
        offset(r = cr)
            square([w - 2*cr, (y_max - y_min) - 2*cr]);
}

module washer_2d() {
    difference() {
        // Outer disc
        circle(d = washer_od);

        // Center M4 clearance bore
        circle(d = bore_d);

        // Front ladder relief slot (+Y)
        rounded_slot(front_slot_w, front_slot_y_min, washer_od/2 + 2.0, front_corner_r);

        // Rear GND return wire notch (-Y)
        mirror([0, 1])
            rounded_slot(rear_notch_w, rear_notch_y_min, washer_od/2 + 2.0, rear_corner_r);

        if (show_drill_marks) {
            // 1.5 mm index pinholes for hand-drilling blanks
            translate([0, 5.2]) circle(d = 0.8);
            translate([0, -5.0]) circle(d = 0.8);
        }
    }
}

// --- 3D Chamfered Disc ---
module centering_washer_3d() {
    difference() {
        // Outer body with top/bottom lead-in chamfers
        hull() {
            translate([0, 0, rim_chamfer])
                linear_extrude(height = washer_thick - 2 * rim_chamfer)
                    circle(d = washer_od);
            linear_extrude(height = washer_thick)
                circle(d = washer_od - 2 * rim_chamfer);
        }

        // Subtract bore & radial notches through full height
        translate([0, 0, -0.5])
            linear_extrude(height = washer_thick + 1.0) {
                circle(d = bore_d);
                rounded_slot(front_slot_w, front_slot_y_min, washer_od/2 + 2.0, front_corner_r);
                mirror([0, 1])
                    rounded_slot(rear_notch_w, rear_notch_y_min, washer_od/2 + 2.0, rear_corner_r);
            }

        // Slight chamfer on M4 bore lead-ins (helps threading over M4 rod)
        translate([0, 0, -0.05])
            cylinder(h = 0.35, d1 = bore_d + 0.5, d2 = bore_d);
        translate([0, 0, washer_thick - 0.30])
            cylinder(h = 0.35, d1 = bore_d, d2 = bore_d + 0.5);
    }
}

centering_washer_3d();
