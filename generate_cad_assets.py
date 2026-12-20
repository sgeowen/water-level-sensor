#!/usr/bin/env python3
"""
Parametric CAD asset generator for the Modular M4 Brass Rod Water Level Sensor.

Generates and verifies:
  - exports/centering_washer_15.8mm.stl   (watertight genus-1 binary STL)
  - exports/centering_washer_15.8mm.svg   (1:1 scale print/drill template + drawing)
  - exports/coupler_clearance_section.svg (y=500 mm cross-section comparison)
  - exports/tolerance_audit.json          (audited dimensional & electrical metrics)
"""

import json
import math
import os
import struct
from collections import Counter

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "exports")
os.makedirs(OUT_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# 1. Exact Parametric Washer Profile (15.8 mm OD x 2.0 mm)
# ---------------------------------------------------------------------------
WASHER_OD = 15.8
WASHER_R = WASHER_OD / 2.0           # 7.90 mm
WASHER_T = 2.00                      # 2.00 mm
BORE_D = 4.20                        # M4 clearance bore
BORE_R = BORE_D / 2.0                # 2.10 mm
RIM_CHAMFER = 0.30                   # Outer top/bottom chamfer
BORE_CHAMFER = 0.25                  # Inner top/bottom lead-in chamfer

# Front relief slot (+Y): open from rim down to y = +3.4 mm, width 5.4 mm
FRONT_W = 5.40
FRONT_HALF_W = FRONT_W / 2.0         # 2.70 mm
FRONT_Y_MIN = 3.40
FRONT_CR = 0.40                      # Inner corner fillet radius

# Rear GND notch (-Y): open from rim down to y = -4.0 mm, width 2.2 mm
REAR_W = 2.20
REAR_HALF_W = REAR_W / 2.0           # 1.10 mm
REAR_Y_MIN = 4.00                    # negative Y magnitude
REAR_CR = 0.35


def arc_pts(cx, cy, r, a0, a1, n):
    return [
        (cx + r * math.cos(a0 + (a1 - a0) * i / n),
         cy + r * math.sin(a0 + (a1 - a0) * i / n))
        for i in range(n + 1)
    ]


def build_outer_contour(radius=WASHER_R, n_arc=48, n_wall=6, n_fillet=8):
    """Build CCW strictly star-shaped outer contour of the notched centering washer."""
    pts = []

    def add_unique(p_list):
        for p in p_list:
            if not pts or math.hypot(p[0] - pts[-1][0], p[1] - pts[-1][1]) > 1e-6:
                pts.append(p)

    # Key rim intersection angles (CCW from +X axis)
    # Front slot right wall x = +FRONT_HALF_W intersects circle at theta_fr
    fr_y_rim = math.sqrt(radius**2 - FRONT_HALF_W**2)
    theta_fr = math.atan2(fr_y_rim, FRONT_HALF_W)
    theta_fl = math.pi - theta_fr

    # Rear notch left wall x = -REAR_HALF_W intersects circle at theta_rl
    rr_y_rim = -math.sqrt(radius**2 - REAR_HALF_W**2)
    theta_rl = math.atan2(rr_y_rim, -REAR_HALF_W)  # negative -> add 2*pi
    if theta_rl < 0:
        theta_rl += 2 * math.pi
    theta_rr = 2 * math.pi - (theta_rl - math.pi)  # symmetric around 3*pi/2

    # 1) Right arc: from rear-right rim (theta_rr - 2*pi) -> front-right rim (theta_fr)
    a_start = theta_rr - 2 * math.pi
    add_unique(arc_pts(0, 0, radius, a_start, theta_fr, n_arc))

    # 2) Front slot (+Y): right wall down -> fillet -> floor -> fillet -> left wall up
    fr_fcx = FRONT_HALF_W - FRONT_CR
    fr_fcy = FRONT_Y_MIN + FRONT_CR
    fl_fcx = -FRONT_HALF_W + FRONT_CR
    fl_fcy = FRONT_Y_MIN + FRONT_CR

    # right wall down: y from fr_y_rim -> fr_fcy
    add_unique([
        (FRONT_HALF_W, fr_y_rim + (fr_fcy - fr_y_rim) * i / n_wall)
        for i in range(1, n_wall + 1)
    ])
    # right fillet: angle 0 -> -pi/2
    add_unique(arc_pts(fr_fcx, fr_fcy, FRONT_CR, 0.0, -math.pi / 2, n_fillet))
    # slot floor: x from fr_fcx -> fl_fcx at y = FRONT_Y_MIN
    add_unique([
        (fr_fcx + (fl_fcx - fr_fcx) * i / n_wall, FRONT_Y_MIN)
        for i in range(1, n_wall + 1)
    ])
    # left fillet: angle -pi/2 -> -pi
    add_unique(arc_pts(fl_fcx, fl_fcy, FRONT_CR, -math.pi / 2, -math.pi, n_fillet))
    # left wall up: y from fl_fcy -> fr_y_rim
    add_unique([
        (-FRONT_HALF_W, fl_fcy + (fr_y_rim - fl_fcy) * i / n_wall)
        for i in range(1, n_wall + 1)
    ])

    # 3) Left arc: theta_fl -> theta_rl
    add_unique(arc_pts(0, 0, radius, theta_fl, theta_rl, n_arc))

    # 4) Rear notch (-Y): left wall up (toward 0) -> fillet -> ceiling -> fillet -> right wall down
    rl_fcx = -REAR_HALF_W + REAR_CR
    rl_fcy = -REAR_Y_MIN - REAR_CR
    rr_fcx = REAR_HALF_W - REAR_CR
    rr_fcy = -REAR_Y_MIN - REAR_CR

    # left wall inward: y from rr_y_rim -> rl_fcy
    add_unique([
        (-REAR_HALF_W, rr_y_rim + (rl_fcy - rr_y_rim) * i / n_wall)
        for i in range(1, n_wall + 1)
    ])
    # left fillet: angle pi -> pi/2
    add_unique(arc_pts(rl_fcx, rl_fcy, REAR_CR, math.pi, math.pi / 2, n_fillet))
    # notch top (closest to center): x from rl_fcx -> rr_fcx at y = -REAR_Y_MIN
    add_unique([
        (rl_fcx + (rr_fcx - rl_fcx) * i / n_wall, -REAR_Y_MIN)
        for i in range(1, n_wall + 1)
    ])
    # right fillet: angle pi/2 -> 0
    add_unique(arc_pts(rr_fcx, rr_fcy, REAR_CR, math.pi / 2, 0.0, n_fillet))
    # right wall outward: y from rr_fcy -> rr_y_rim
    add_unique([
        (REAR_HALF_W, rr_fcy + (rr_y_rim - rr_fcy) * i / n_wall)
        for i in range(1, n_wall)
    ])

    return pts


def poly_area_signed(pts):
    s = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % len(pts)]
        s += x0 * y1 - x1 * y0
    return 0.5 * s


def cross2(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])


def pt_in_tri(p, a, b, c):
    c1 = cross2(a, b, p)
    c2 = cross2(b, c, p)
    c3 = cross2(c, a, p)
    return c1 >= -1e-11 and c2 >= -1e-11 and c3 >= -1e-11


def ear_clip_annulus(outer_pts, outer_ids, inner_pts, inner_ids):
    """
    Triangulate a 2D annulus (outer CCW, inner CCW) by bridging along +X (y=0)
    where outer starts/contains the rightmost point and inner contains its
    matching rightmost point, then ear-clipping the resulting simple polygon.
    Returns list of (id0, id1, id2) triangles oriented CCW (+Z normal).
    """
    # Ensure outer is CCW and inner is CW for hole winding
    if poly_area_signed(outer_pts) < 0:
        outer_pts = list(reversed(outer_pts))
        outer_ids = list(reversed(outer_ids))
    if poly_area_signed(inner_pts) > 0:
        inner_pts = list(reversed(inner_pts))
        inner_ids = list(reversed(inner_ids))

    # Find exact rightmost vertices (near y=0, x>0) to form a guaranteed unobstructed bridge
    io = max(range(len(outer_pts)), key=lambda i: outer_pts[i][0] - abs(outer_pts[i][1]) * 1e-3)
    ii = max(range(len(inner_pts)), key=lambda i: inner_pts[i][0] - abs(inner_pts[i][1]) * 1e-3)

    # Rotate lists so bridge starts at io / ii
    o_pts = outer_pts[io:] + outer_pts[:io]
    o_ids = outer_ids[io:] + outer_ids[:io]
    i_pts = inner_pts[ii:] + inner_pts[:ii]
    i_ids = inner_ids[ii:] + inner_ids[:ii]

    # Combined single-loop polygon (with zero-width bridge duplicated at both ends)
    ring_pts = o_pts + [o_pts[0]] + i_pts + [i_pts[0]]
    ring_ids = o_ids + [o_ids[0]] + i_ids + [i_ids[0]]

    # Ear-clipping loop
    idxs = list(range(len(ring_pts)))
    tris = []
    guard = 0
    max_guard = len(idxs) * len(idxs) + 100
    while len(idxs) > 3 and guard < max_guard:
        guard += 1
        clipped = False
        m = len(idxs)
        for k in range(m):
            i_prev = idxs[(k - 1) % m]
            i_curr = idxs[k]
            i_next = idxs[(k + 1) % m]
            a, b, c = ring_pts[i_prev], ring_pts[i_curr], ring_pts[i_next]
            ida, idb, idc = ring_ids[i_prev], ring_ids[i_curr], ring_ids[i_next]
            if ida == idb or idb == idc or ida == idc:
                if abs(cross2(a, b, c)) < 1e-10:
                    del idxs[k]
                    clipped = True
                    break
                continue
            cr = cross2(a, b, c)
            if cr <= 1e-11:
                continue
            inside = False
            for j in idxs:
                if j in (i_prev, i_curr, i_next):
                    continue
                if ring_ids[j] in (ida, idb, idc):
                    continue
                if pt_in_tri(ring_pts[j], a, b, c):
                    inside = True
                    break
            if not inside:
                tris.append((ida, idb, idc))
                del idxs[k]
                clipped = True
                break
        if not clipped:
            raise RuntimeError(f"Ear-clipping stalled with {len(idxs)} remaining vertices")

    if len(idxs) == 3:
        ida, idb, idc = ring_ids[idxs[0]], ring_ids[idxs[1]], ring_ids[idxs[2]]
        if len({ida, idb, idc}) == 3:
            a, b, c = ring_pts[idxs[0]], ring_pts[idxs[1]], ring_pts[idxs[2]]
            if cross2(a, b, c) > 1e-11:
                tris.append((ida, idb, idc))

    return tris


def build_washer_mesh():
    """
    Build watertight genus-1 triangle mesh:
      - 4 outer wall rings (z = 0.0 cham, 0.3 full, 1.7 full, 2.0 cham)
      - 4 inner bore rings (z = 0.0 cham, 0.25 full, 1.75 full, 2.0 cham)
      - Ear-clipped flat annular top (z = 2.0) and bottom (z = 0.0) caps
    """
    outer_full = build_outer_contour(radius=WASHER_R)
    outer_cham = build_outer_contour(radius=WASHER_R - RIM_CHAMFER)
    if len(outer_full) != len(outer_cham):
        raise RuntimeError("Mismatch between full and chamfered contour vertex counts")

    n_out = len(outer_full)
    n_in = 96
    in_angles = [2.0 * math.pi * i / n_in for i in range(n_in)]
    inner_full = [(BORE_R * math.cos(a), BORE_R * math.sin(a)) for a in in_angles]
    inner_cham = [((BORE_R + BORE_CHAMFER) * math.cos(a), (BORE_R + BORE_CHAMFER) * math.sin(a)) for a in in_angles]

    verts = []

    def add_ring(pts2d, z):
        start = len(verts)
        for x, y in pts2d:
            verts.append((x, y, z))
        return list(range(start, start + len(pts2d)))

    o0 = add_ring(outer_cham, 0.0)
    o1 = add_ring(outer_full, RIM_CHAMFER)
    o2 = add_ring(outer_full, WASHER_T - RIM_CHAMFER)
    o3 = add_ring(outer_cham, WASHER_T)

    i0 = add_ring(inner_cham, 0.0)
    i1 = add_ring(inner_full, BORE_CHAMFER)
    i2 = add_ring(inner_full, WASHER_T - BORE_CHAMFER)
    i3 = add_ring(inner_cham, WASHER_T)

    faces = []

    def strip(r_a, r_b, flip=False):
        m = len(r_a)
        for k in range(m):
            kn = (k + 1) % m
            a, b, c, d = r_a[k], r_a[kn], r_b[kn], r_b[k]
            if not flip:
                faces.append((a, b, c))
                faces.append((a, c, d))
            else:
                faces.append((a, c, b))
                faces.append((a, d, c))

    # Outer walls (CCW outer, increasing z => outward normal)
    strip(o0, o1, flip=False)
    strip(o1, o2, flip=False)
    strip(o2, o3, flip=False)

    # Inner bore walls (CCW inner, increasing z => inward normal needs flip)
    strip(i0, i1, flip=True)
    strip(i1, i2, flip=True)
    strip(i2, i3, flip=True)

    # Top cap (z = 2.0, normal +Z => CCW)
    top_tris = ear_clip_annulus(outer_cham, o3, inner_cham, i3)
    faces.extend(top_tris)

    # Bottom cap (z = 0.0, normal -Z => reverse winding)
    bot_tris = ear_clip_annulus(outer_cham, o0, inner_cham, i0)
    faces.extend([(a, c, b) for a, b, c in bot_tris])

    # Signed volume check
    def signed_vol(vs, fs):
        vol = 0.0
        for i0_, i1_, i2_ in fs:
            x0, y0, z0 = vs[i0_]
            x1, y1, z1 = vs[i1_]
            x2, y2, z2 = vs[i2_]
            vol += (
                x0 * (y1 * z2 - z1 * y2)
                + y0 * (z1 * x2 - x1 * z2)
                + z0 * (x1 * y2 - y1 * x2)
            ) / 6.0
        return vol

    sv = signed_vol(verts, faces)
    if sv < 0:
        faces = [(a, c, b) for a, b, c in faces]
        sv = -sv

    # Cap area sanity check
    expected_top_area = abs(poly_area_signed(outer_cham)) - abs(poly_area_signed(inner_cham))
    actual_top_area = sum(
        0.5 * abs(cross2(verts[a][:2], verts[b][:2], verts[c][:2]))
        for a, b, c in top_tris
    )
    if abs(actual_top_area - expected_top_area) > 1e-3:
        raise RuntimeError(f"Top cap area mismatch: got {actual_top_area:.4f}, expected {expected_top_area:.4f}")

    # Topological & manifold verification
    edge_counts = Counter()
    for a, b, c in faces:
        edge_counts[(a, b)] += 1
        edge_counts[(b, c)] += 1
        edge_counts[(c, a)] += 1

    bad_edges = 0
    for (u, v), cnt in edge_counts.items():
        if cnt != 1 or edge_counts.get((v, u), 0) != 1:
            bad_edges += 1

    num_v = len(verts)
    num_e = len(edge_counts) // 2
    num_f = len(faces)
    euler = num_v - num_e + num_f  # genus-1 torus => 0

    xs = [v[0] for v in verts]
    ys = [v[1] for v in verts]
    zs = [v[2] for v in verts]

    area_full = abs(poly_area_signed(outer_full)) - math.pi * BORE_R**2
    est_vol = area_full * WASHER_T

    if bad_edges != 0:
        raise RuntimeError(f"Mesh is NOT manifold! bad_edges={bad_edges}")
    if euler != 0:
        raise RuntimeError(f"Unexpected Euler characteristic for genus-1 washer: {euler}")

    return verts, faces, {
        "vertices": num_v,
        "edges": num_e,
        "faces": num_f,
        "euler": euler,
        "bad_edges": bad_edges,
        "volume_mm3": round(sv, 2),
        "est_unbeveled_volume_mm3": round(est_vol, 2),
        "top_cap_area_mm2": round(actual_top_area, 3),
        "bbox_mm": [
            round(max(xs) - min(xs), 3),
            round(max(ys) - min(ys), 3),
            round(max(zs) - min(zs), 3),
        ],
        "outer_contour": outer_full,
    }


def write_binary_stl(path, verts, faces, header_text="M4 Brass Rod Sensor Centering Washer 15.8x2.0mm"):
    hdr = header_text.encode("ascii")[:80].ljust(80, b" ")
    with open(path, "wb") as f:
        f.write(hdr)
        f.write(struct.pack("<I", len(faces)))
        for i0, i1, i2 in faces:
            p0, p1, p2 = verts[i0], verts[i1], verts[i2]
            ux, uy, uz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
            vx, vy, vz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
            nx = uy * vz - uz * vy
            ny = uz * vx - ux * vz
            nz = ux * vy - uy * vx
            nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
            nx, ny, nz = nx / nl, ny / nl, nz / nl
            f.write(struct.pack("<12fH", nx, ny, nz, *p0, *p1, *p2, 0))


# ---------------------------------------------------------------------------
# 2. Dimensioned 1:1 SVG Template + Orthographic Blueprint
# ---------------------------------------------------------------------------
def write_washer_svg(path, outer_pts):
    # Top view at 1:1 mm units (120 x 70 mm sheet, suitable for A4 print at 100%)
    # Left panel: 1:1 scale cut/drill template; Right panel: enlarged 3:1 dimensioned detail
    def pts_to_path(pts, cx, cy, scale):
        d = []
        for idx, (x, y) in enumerate(pts):
            sx = cx + x * scale
            sy = cy - y * scale  # SVG Y down -> flip so +Y is up
            d.append(f"{'M' if idx == 0 else 'L'}{sx:.3f},{sy:.3f}")
        d.append("Z")
        return " ".join(d)

    p11 = pts_to_path(outer_pts, 20, 24, 1.0)
    p31 = pts_to_path(outer_pts, 78, 34, 3.0)

    svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="128mm" height="72mm" viewBox="0 0 128 72">
  <defs>
    <style>
      text {{ font-family: Arial, Helvetica, sans-serif; fill: #1e293b; }}
      .dim {{ stroke: #0284c7; stroke-width: 0.25; fill: none; }}
      .ctr {{ stroke: #64748b; stroke-width: 0.18; stroke-dasharray: 1.2,0.8; }}
      .part {{ fill: #e2e8f0; stroke: #0f172a; stroke-width: 0.35; }}
      .pipe {{ fill: none; stroke: #dc2626; stroke-width: 0.28; stroke-dasharray: 1.5,1.0; }}
    </style>
  </defs>
  <rect width="128" height="72" fill="#ffffff"/>
  <rect x="2" y="2" width="124" height="68" fill="none" stroke="#94a3b8" stroke-width="0.3"/>

  <!-- Title -->
  <text x="5" y="7" font-size="3.2" font-weight="bold">NOTCHED CENTERING WASHER — 15.8 mm OD × 2.0 mm (PETG / Nylon)</text>
  <text x="5" y="10.5" font-size="2.0" fill="#475569">Print at 100% scale (verify 20.0 mm calibration bar). AS/NZS 1477 15 mm Class 18 PVC (~16.5 mm ID).</text>

  <!-- 1:1 Template -->
  <text x="20" y="14.5" font-size="2.0" text-anchor="middle" font-weight="bold">1:1 PRINT TEMPLATE</text>
  <circle cx="20" cy="24" r="{16.5/2:.3f}" class="pipe"/>
  <path d="{p11}" class="part"/>
  <circle cx="20" cy="24" r="{BORE_R:.3f}" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>
  <line x1="10" y1="24" x2="30" y2="24" class="ctr"/>
  <line x1="20" y1="14" x2="20" y2="34" class="ctr"/>
  <text x="20" y="36" font-size="1.8" text-anchor="middle" fill="#dc2626">Dashed: Ø16.5 mm Pipe ID</text>

  <!-- 20 mm Calibration Scale Bar -->
  <g transform="translate(10, 46)">
    <line x1="0" y1="0" x2="20" y2="0" stroke="#0f172a" stroke-width="0.4"/>
    <line x1="0" y1="-2" x2="0" y2="2" stroke="#0f172a" stroke-width="0.4"/>
    <line x1="10" y1="-1.2" x2="10" y2="1.2" stroke="#0f172a" stroke-width="0.3"/>
    <line x1="20" y1="-2" x2="20" y2="2" stroke="#0f172a" stroke-width="0.4"/>
    <text x="10" y="4.2" font-size="2.0" text-anchor="middle" font-weight="bold">20.0 mm SCALE CHECK</text>
  </g>

  <!-- Side Elevation 1:1 -->
  <text x="20" y="56.5" font-size="1.9" text-anchor="middle" font-weight="bold">SIDE PROFILE (1:1, t = 2.0 mm)</text>
  <polygon points="12.4,59 27.6,59 27.9,59.3 27.9,60.7 27.6,61 12.4,61 12.1,60.7 12.1,59.3" class="part"/>
  <line x1="17.9" y1="59" x2="17.9" y2="61" stroke="#0f172a" stroke-width="0.25" stroke-dasharray="0.6,0.4"/>
  <line x1="22.1" y1="59" x2="22.1" y2="61" stroke="#0f172a" stroke-width="0.25" stroke-dasharray="0.6,0.4"/>
  <text x="20" y="64" font-size="1.7" text-anchor="middle">0.3 mm × 45° glide chamfer</text>

  <!-- 3:1 Enlarged Dimensioned View -->
  <line x1="42" y1="12" x2="42" y2="67" stroke="#cbd5e1" stroke-width="0.25"/>
  <text x="78" y="14.5" font-size="2.2" text-anchor="middle" font-weight="bold">3:1 DIMENSIONED DETAIL</text>
  <circle cx="78" cy="34" r="{16.5/2*3:.3f}" class="pipe"/>
  <path d="{p31}" class="part"/>
  <circle cx="78" cy="34" r="{BORE_R*3:.3f}" fill="#ffffff" stroke="#0f172a" stroke-width="0.35"/>
  <line x1="50" y1="34" x2="106" y2="34" class="ctr"/>
  <line x1="78" y1="8" x2="78" y2="61" class="ctr"/>

  <!-- Callouts (3:1 scale) -->
  <!-- Front slot width 5.4 mm -->
  <line x1="{78-FRONT_HALF_W*3:.2f}" y1="14" x2="{78-FRONT_HALF_W*3:.2f}" y2="23.8" class="dim"/>
  <line x1="{78+FRONT_HALF_W*3:.2f}" y1="14" x2="{78+FRONT_HALF_W*3:.2f}" y2="23.8" class="dim"/>
  <line x1="{78-FRONT_HALF_W*3:.2f}" y1="15.8" x2="{78+FRONT_HALF_W*3:.2f}" y2="15.8" class="dim"/>
  <text x="78" y="15.0" font-size="2.0" text-anchor="middle" fill="#0284c7" font-weight="bold">5.4 mm</text>
  <text x="96" y="19" font-size="1.9" fill="#0284c7">Front ladder slot</text>
  <text x="96" y="21.4" font-size="1.7" fill="#475569">y_min = +3.4 mm</text>
  <text x="96" y="23.6" font-size="1.7" fill="#475569">web = 1.30 mm</text>

  <!-- Bore 4.2 mm -->
  <text x="51" y="32" font-size="1.9" fill="#0284c7">Ø4.2 bore</text>
  <text x="51" y="34.2" font-size="1.7" fill="#475569">(M4 rod clr)</text>

  <!-- OD 15.8 mm -->
  <line x1="54.3" y1="62.5" x2="101.7" y2="62.5" class="dim"/>
  <line x1="54.3" y1="34" x2="54.3" y2="63.5" class="dim"/>
  <line x1="101.7" y1="34" x2="101.7" y2="63.5" class="dim"/>
  <text x="78" y="65.2" font-size="2.1" text-anchor="middle" fill="#0284c7" font-weight="bold">Ø15.8 mm OD (0.35 mm radial clr to Ø16.5 ID)</text>

  <!-- Rear notch 2.2 mm -->
  <text x="96" y="51" font-size="1.9" fill="#0284c7">Rear GND notch</text>
  <text x="96" y="53.4" font-size="1.7" fill="#475569">w = 2.2 mm, y = -4.0</text>
  <text x="96" y="55.6" font-size="1.7" fill="#475569">web = 1.90 mm</text>
  <text x="48" y="58.5" font-size="1.8" fill="#334155">Bearing arc: 304° (2 × 152°)</text>
</svg>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)


# ---------------------------------------------------------------------------
# 3. Cross-Section Clearance Comparison SVG (y = 500 mm Coupler)
# ---------------------------------------------------------------------------
def write_clearance_svg(path):
    scale = 3.2
    panels = [
        {
            "cx": 38, "title": "A) Round Ø6.0 mm (No Jam Nuts)",
            "subtitle": "Stack 9.80 mm · Min clr +3.29 mm",
            "nut": "round", "r": 3.0, "front_kind": "wire", "clr": "+3.29 mm"
        },
        {
            "cx": 102, "title": "B) Hex 7 mm AF (Flat-Aligned)",
            "subtitle": "Stack 11.60 mm · Min clr +1.62 mm",
            "nut": "hex_flat", "r": 3.5, "front_kind": "reed_res", "clr": "+1.62 mm"
        },
        {
            "cx": 166, "title": "C) Hex 7 mm (AC 8.08 mm Corner)",
            "subtitle": "Stack 12.68 mm · Min clr +1.11 mm",
            "nut": "hex_corner", "r": 4.041, "front_kind": "reed_res", "clr": "+1.11 mm"
        },
    ]

    def hex_poly(cx, cy, af, rot_deg):
        rc = (af / 2.0) / math.cos(math.radians(30)) * scale
        pts = []
        for k in range(6):
            a = math.radians(rot_deg + k * 60)
            pts.append(f"{cx + rc * math.cos(a):.2f},{cy - rc * math.sin(a):.2f}")
        return " ".join(pts)

    body = []
    cy = 44
    for p in panels:
        cx = p["cx"]
        # PVC OD & ID
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{10.65*scale:.2f}" fill="#e2e8f0" stroke="#64748b" stroke-width="0.4"/>')
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{8.25*scale:.2f}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>')
        # Dashed R=7.9 washer reference
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{7.9*scale:.2f}" fill="none" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="1.2,0.8"/>')
        # Coupler nut + heat-shrink sleeve (0.4 mm)
        if p["nut"] == "round":
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{3.4*scale:.2f}" fill="#fde68a" fill-opacity="0.45" stroke="#d97706" stroke-width="0.35"/>')
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{3.0*scale:.2f}" fill="#d4a741" stroke="#78350f" stroke-width="0.35"/>')
        elif p["nut"] == "hex_flat":
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{(4.041+0.4)*scale:.2f}" fill="#fde68a" fill-opacity="0.35" stroke="#d97706" stroke-width="0.3" stroke-dasharray="0.8,0.6"/>')
            body.append(f'<polygon points="{hex_poly(cx, cy, 7.0, 0)}" fill="#d4a741" stroke="#78350f" stroke-width="0.35"/>')
        else:
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{(4.041+0.4)*scale:.2f}" fill="#fde68a" fill-opacity="0.35" stroke="#d97706" stroke-width="0.3" stroke-dasharray="0.8,0.6"/>')
            body.append(f'<polygon points="{hex_poly(cx, cy, 7.0, 30)}" fill="#d4a741" stroke="#78350f" stroke-width="0.35"/>')
        # M4 rod core
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{2.0*scale:.2f}" fill="#b88924" stroke="#713f12" stroke-width="0.25" stroke-dasharray="0.8,0.5"/>')

        # Front objects (+Y -> SVG up = cy - y*scale)
        y_base = p["r"] + 0.4
        if p["front_kind"] == "wire":
            yw = y_base + 0.75
            body.append(f'<circle cx="{cx}" cy="{cy - yw*scale:.2f}" r="{0.75*scale:.2f}" fill="#ef4444" stroke="#7f1d1d" stroke-width="0.3"/>')
        else:
            # Reed (2.0 mm OD) + Resistor (2.3 mm OD) side-by-side (gap 0.4 mm -> centers x=-1.35, +1.20)
            y_reed = y_base + 1.0
            y_res = y_base + 1.15
            body.append(f'<circle cx="{cx - 1.35*scale:.2f}" cy="{cy - y_reed*scale:.2f}" r="{1.0*scale:.2f}" fill="#bae6fd" stroke="#0369a1" stroke-width="0.3"/>')
            body.append(f'<circle cx="{cx + 1.20*scale:.2f}" cy="{cy - y_res*scale:.2f}" r="{1.15*scale:.2f}" fill="#3b82f6" stroke="#1e3a8a" stroke-width="0.3"/>')

        # Rear GND 24 AWG PVC wire (1.5 mm OD)
        yg = -(y_base + 0.75)
        body.append(f'<circle cx="{cx}" cy="{cy - yg*scale:.2f}" r="{0.75*scale:.2f}" fill="#334155" stroke="#0f172a" stroke-width="0.3"/>')

        # Crosshair & labels
        body.append(f'<line x1="{cx-9*scale:.1f}" y1="{cy}" x2="{cx+9*scale:.1f}" y2="{cy}" stroke="#94a3b8" stroke-width="0.18" stroke-dasharray="1,1"/>')
        body.append(f'<text x="{cx}" y="8.5" font-size="2.7" text-anchor="middle" font-weight="bold" fill="#0f172a">{p["title"]}</text>')
        body.append(f'<text x="{cx}" y="12" font-size="2.1" text-anchor="middle" fill="#0284c7">{p["subtitle"]}</text>')
        body.append(f'<text x="{cx}" y="81.5" font-size="2.0" text-anchor="middle" fill="#475569">Ø21.3 OD / Ø16.5 ID Pipe</text>')

    svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="204mm" height="88mm" viewBox="0 0 204 88">
  <rect width="204" height="88" fill="#ffffff"/>
  <rect x="2" y="2" width="200" height="84" fill="none" stroke="#94a3b8" stroke-width="0.3"/>
  <text x="102" y="85.2" font-size="2.0" text-anchor="middle" fill="#64748b">Legend: Gold = M4 Brass Coupler · Yellow Halo = 0.4 mm HS · Light Blue = Reed Ø2.0 · Blue = Resistor Ø2.3 · Red/Charcoal = 24 AWG Ø1.5 · Dashed Circle = Washer Ø15.8</text>
  {"".join(body)}
</svg>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)


def main():
    verts, faces, stats = build_washer_mesh()
    stl_path = os.path.join(OUT_DIR, "centering_washer_15.8mm.stl")
    write_binary_stl(stl_path, verts, faces)

    svg_path = os.path.join(OUT_DIR, "centering_washer_15.8mm.svg")
    write_washer_svg(svg_path, stats["outer_contour"])

    clr_svg_path = os.path.join(OUT_DIR, "coupler_clearance_section.svg")
    write_clearance_svg(clr_svg_path)

    audit = {
        "washer_mesh": {k: v for k, v in stats.items() if k != "outer_contour"},
        "washer_params_mm": {
            "od": WASHER_OD,
            "thickness": WASHER_T,
            "bore_d": BORE_D,
            "front_slot_w": FRONT_W,
            "front_slot_y_min": FRONT_Y_MIN,
            "front_web_mm": round(FRONT_Y_MIN - BORE_R, 2),
            "rear_notch_w": REAR_W,
            "rear_notch_y_min": -REAR_Y_MIN,
            "rear_web_mm": round(REAR_Y_MIN - BORE_R, 2),
            "rim_chamfer": RIM_CHAMFER,
        },
        "stl_bytes": os.path.getsize(stl_path),
        "v2_architecture": {
            "controller": "ESP32 + ADS1115 (16-bit I2C @ 3.3 V, A0=SIG, A1=VDD software ratiometric)",
            "software": "Home Assistant via ESPHome (1 shared package + 3 per-tank configs)",
            "coupler": "Hex 7.0 mm AF (8.08 mm AC) DIN 6334 M4 brass + thin DIN 439 jam nuts",
            "reed_attachment": "Option 1: M4 brass solder tags clamped between twin DIN 439 jam nuts",
            "outer_shroud": "Omitted (sheltered/indoor/potable tanks; flat floor locator cap advised on 3.0 m)",
            "resistor_value_ohms": 1000,
            "pulldown_ohms": 1000000,
            "filter_cap_nf": 100,
            "tanks": [
                {"name": "1.2m", "segments_500mm": 3, "rod_len_mm": 1260, "pitch_mm": 62.5, "nodes": 20, "resistors": 21, "top_tail_mm": 41.25, "coupler_end_margin_mm": 14.6, "jam_nuts": 47, "ads1115_cts_per_step": 1257},
                {"name": "2.0m", "segments_500mm": 4, "rod_len_mm": 2000, "pitch_mm": 100.0, "nodes": 20, "resistors": 21, "top_tail_mm": 50.0, "coupler_end_margin_mm": 33.3, "jam_nuts": 49, "ads1115_cts_per_step": 1257},
                {"name": "3.0m", "segments_500mm": 6, "rod_len_mm": 3000, "pitch_mm": 125.0, "nodes": 24, "resistors": 25, "top_tail_mm": 62.5, "coupler_end_margin_mm": 45.8, "jam_nuts": 61, "ads1115_cts_per_step": 1056},
            ],
            "totals": {"rods_500mm": 13, "couplers": 10, "reeds": 64, "resistors_1k": 67, "solder_tags": 64, "jam_nuts": 157},
        },
        "engineering_notes": [
            "DIN 6334 M4 hex nut is 7.0 mm AF / 8.08 mm AC; flat-aligned Option 1 stack is 11.60 mm (+1.62 mm min wall clr inside Ø16.5 mm ID).",
            "With 62.5 / 100 / 125 mm pitches, even a 15 mm hex coupler + 2x2.2 mm jam nuts (19.4 mm) has +14.6 to +45.8 mm/side clear gap to glass reeds.",
            "Every tank has >= 41.25 mm rod tail above its top node (> 32.5 mm required stack) — no extra anchor stub required.",
            "N + 1 x 1 kOhm resistors (1 kOhm below Node 1 and above Node N) avoid 0 V dead-zone collision; ESPHome compensates 1 MOhm loading mathematically."
        ]
    }
    audit_path = os.path.join(OUT_DIR, "tolerance_audit.json")
    with open(audit_path, "w", encoding="utf-8") as f:
        json.dump(audit, f, indent=2)

    print("Generated successfully:")
    print(f"  STL : {stl_path} ({os.path.getsize(stl_path)} bytes)")
    print(f"  Mesh: V={stats['vertices']} E={stats['edges']} F={stats['faces']} Euler={stats['euler']} bad_edges={stats['bad_edges']}")
    print(f"  BBox: {stats['bbox_mm']} mm | Vol={stats['volume_mm3']} mm3 (est unbeveled {stats['est_unbeveled_volume_mm3']} mm3)")
    print(f"  SVG : {svg_path}")
    print(f"  SVG : {clr_svg_path}")
    print(f"  JSON: {audit_path}")


if __name__ == "__main__":
    main()
