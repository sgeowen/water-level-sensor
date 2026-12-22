#!/usr/bin/env python3
"""
Parametric CAD Asset Generator & Manifold Verifier (v2.1)
Modular M4 Brass Rod & Axial Resistor 3-Tank Water Level Sensor

Generates and mathematically verifies:
  1. exports/centering_washer_15.8mm.stl      (Genus 1, Euler=0,  15.8 x 15.25 x 2.0 mm)
  2. exports/soldering_pitch_jig_140mm.stl    (Genus 0, Euler=2,  140.0 x 28.0 x 12.0 mm)
  3. exports/ip65_esp32_ads1115_tray.stl      (Genus 1, Euler=0,  77.0 x 50.0 x 8.5 mm)
  4. exports/pvc15_floor_stabilizer_foot.stl  (Genus 1, Euler=0,  90.0 x 90.0 x 28.0 mm)
  5. exports/top_cap_epoxy_potting_collar.stl (Genus 2, Euler=-2, 24.0 x 24.0 x 14.0 mm)

Also exports:
  - exports/centering_washer_15.8mm.svg       (1:1 print/drill template + 3:1 detail)
  - exports/coupler_clearance_section.svg     (y=500 mm radial clearance comparison)
  - exports/workshop_jigs_overview.svg        (Dimensioned blueprint of all 4 jigs/mounts)
  - exports/tolerance_audit.json              (Verified mesh stats + v2 3-tank audit)
"""

import json
import math
import os
import struct
from collections import Counter

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "exports")
os.makedirs(OUT_DIR, exist_ok=True)


# ===========================================================================
# Shared Computational Geometry & Manifold Verification Primitives
# ===========================================================================
def arc_pts(cx, cy, r, a0, a1, n):
    return [
        (cx + r * math.cos(a0 + (a1 - a0) * i / n),
         cy + r * math.sin(a0 + (a1 - a0) * i / n))
        for i in range(n + 1)
    ]


def circle_pts(cx, cy, r, n=72):
    return [(cx + r * math.cos(2.0 * math.pi * i / n), cy + r * math.sin(2.0 * math.pi * i / n)) for i in range(n)]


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
    return (
        cross2(a, b, p) >= -1e-10
        and cross2(b, c, p) >= -1e-10
        and cross2(c, a, p) >= -1e-10
    )


def _find_visible_bridge_vertex(outer_pts, hole_pt):
    """
    Eberly's algorithm: find an outer-loop vertex mutually visible from the
    rightmost vertex `hole_pt` of a strictly-interior hole via +X ray cast.
    """
    mx, my = hole_pt
    n = len(outer_pts)
    best_x = float("inf")
    best_edge = None

    for i in range(n):
        ax, ay = outer_pts[i]
        bx, by = outer_pts[(i + 1) % n]
        # Does horizontal ray y=my, x>=mx intersect segment (a, b)?
        if (ay > my) == (by > my):
            continue
        t = (my - ay) / (by - ay)
        ix = ax + t * (bx - ax)
        if ix >= mx - 1e-10 and ix < best_x:
            best_x = ix
            best_edge = (i, (i + 1) % n)

    if best_edge is None:
        # Fallback: pick rightmost outer vertex with x >= mx
        return max(range(n), key=lambda idx: outer_pts[idx][0] - abs(outer_pts[idx][1] - my) * 0.01)

    i0, i1 = best_edge
    # Candidate visible vertex P is the endpoint of best_edge with larger X
    p_idx = i0 if outer_pts[i0][0] >= outer_pts[i1][0] else i1
    p = outer_pts[p_idx]
    intersect_pt = (best_x, my)

    # Check if any reflex vertex lies inside triangle (hole_pt, intersect_pt, p)
    tri_a, tri_b, tri_c = hole_pt, intersect_pt, p
    if cross2(tri_a, tri_b, tri_c) < 0:
        tri_b, tri_c = tri_c, tri_b

    best_cand = p_idx
    best_ang = float("inf")
    best_dist = math.hypot(p[0] - mx, p[1] - my)
    for k in range(n):
        if k in (i0, i1):
            continue
        q = outer_pts[k]
        if q[0] < mx - 1e-10:
            continue
        if pt_in_tri(q, tri_a, tri_b, tri_c):
            ang = abs(math.atan2(q[1] - my, q[0] - mx))
            dist = math.hypot(q[0] - mx, q[1] - my)
            if ang < best_ang - 1e-10 or (abs(ang - best_ang) < 1e-10 and dist < best_dist):
                best_ang = ang
                best_dist = dist
                best_cand = k
    return best_cand


def ear_clip_polygon_with_holes(outer_pts, outer_ids, holes):
    """
    Triangulate a 2D simple polygon with 0, 1, or more strictly interior disjoint holes.
    `holes` is a list of `(hole_pts, hole_ids)`.
    Returns CCW (+Z normal) triangles `(id0, id1, id2)` with exact area check.
    """
    o_pts = list(outer_pts)
    o_ids = list(outer_ids)
    if poly_area_signed(o_pts) < 0:
        o_pts.reverse()
        o_ids.reverse()

    expected_area = abs(poly_area_signed(o_pts))

    # Normalize holes to CW winding & sort rightmost-vertex-first (descending max X)
    norm_holes = []
    for h_pts, h_ids in holes:
        hp = list(h_pts)
        hi = list(h_ids)
        if poly_area_signed(hp) > 0:
            hp.reverse()
            hi.reverse()
        expected_area -= abs(poly_area_signed(hp))
        rm = max(range(len(hp)), key=lambda idx: hp[idx][0])
        norm_holes.append((hp[rm][0], rm, hp, hi))
    norm_holes.sort(key=lambda item: item[0], reverse=True)

    # Splice each hole into the outer loop via a mutually visible bridge
    ring_pts = list(o_pts)
    ring_ids = list(o_ids)
    for _, rm, hp, hi in norm_holes:
        h_rot_p = hp[rm:] + hp[:rm]
        h_rot_i = hi[rm:] + hi[:rm]
        v_idx = _find_visible_bridge_vertex(ring_pts, h_rot_p[0])
        ring_pts = (
            ring_pts[: v_idx + 1]
            + h_rot_p
            + [h_rot_p[0], ring_pts[v_idx]]
            + ring_pts[v_idx + 1 :]
        )
        ring_ids = (
            ring_ids[: v_idx + 1]
            + h_rot_i
            + [h_rot_i[0], ring_ids[v_idx]]
            + ring_ids[v_idx + 1 :]
        )

    # Ear-clipping loop
    idxs = list(range(len(ring_pts)))
    tris = []
    guard = 0
    max_guard = len(idxs) * len(idxs) + 500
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
                if abs(cross2(a, b, c)) < 1e-9:
                    del idxs[k]
                    clipped = True
                    break
                continue
            cr = cross2(a, b, c)
            if cr <= 1e-10:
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
            raise RuntimeError(f"Ear-clipping stalled with {len(idxs)} vertices left")

    if len(idxs) == 3:
        ida, idb, idc = ring_ids[idxs[0]], ring_ids[idxs[1]], ring_ids[idxs[2]]
        if len({ida, idb, idc}) == 3 and cross2(ring_pts[idxs[0]], ring_pts[idxs[1]], ring_pts[idxs[2]]) > 1e-10:
            tris.append((ida, idb, idc))

    # Build quick lookup from vertex id -> 2D point for exact area verification
    id_to_pt = {rid: pt for rid, pt in zip(ring_ids, ring_pts)}
    actual_area = sum(0.5 * abs(cross2(id_to_pt[a], id_to_pt[b], id_to_pt[c])) for a, b, c in tris)
    if abs(actual_area - expected_area) > 5e-2:
        raise RuntimeError(f"Cap area mismatch: got {actual_area:.4f}, expected {expected_area:.4f}")
    return tris


def build_rectilinear_solid(xs, ys, zs, occupy_fn):
    """
    Build a 100% T-junction-free, manifold, watertight solid from a non-uniform
    3D rectilinear grid (`xs`, `ys`, `zs`) and an occupancy predicate
    `occupy_fn(cx, cy, cz) -> bool` evaluated at each slab center.
    """
    nx, ny, nz = len(xs) - 1, len(ys) - 1, len(zs) - 1
    occ = [
        [
            [
                bool(occupy_fn(0.5 * (xs[i] + xs[i + 1]), 0.5 * (ys[j] + ys[j + 1]), 0.5 * (zs[k] + zs[k + 1])))
                for k in range(nz)
            ]
            for j in range(ny)
        ]
        for i in range(nx)
    ]

    vert_map = {}
    verts = []

    def vid(ix, iy, iz):
        key = (ix, iy, iz)
        idx = vert_map.get(key)
        if idx is None:
            idx = len(verts)
            vert_map[key] = idx
            verts.append((xs[ix], ys[iy], zs[iz]))
        return idx

    def is_occ(i, j, k):
        if 0 <= i < nx and 0 <= j < ny and 0 <= k < nz:
            return occ[i][j][k]
        return False

    faces = []
    for i in range(nx):
        for j in range(ny):
            for k in range(nz):
                if not occ[i][j][k]:
                    continue
                # +Z top
                if not is_occ(i, j, k + 1):
                    a, b, c, d = vid(i, j, k + 1), vid(i + 1, j, k + 1), vid(i + 1, j + 1, k + 1), vid(i, j + 1, k + 1)
                    faces.append((a, b, c))
                    faces.append((a, c, d))
                # -Z bottom
                if not is_occ(i, j, k - 1):
                    a, b, c, d = vid(i, j, k), vid(i, j + 1, k), vid(i + 1, j + 1, k), vid(i + 1, j, k)
                    faces.append((a, b, c))
                    faces.append((a, c, d))
                # +X right
                if not is_occ(i + 1, j, k):
                    a, b, c, d = vid(i + 1, j, k), vid(i + 1, j + 1, k), vid(i + 1, j + 1, k + 1), vid(i + 1, j, k + 1)
                    faces.append((a, b, c))
                    faces.append((a, c, d))
                # -X left
                if not is_occ(i - 1, j, k):
                    a, b, c, d = vid(i, j + 1, k), vid(i, j, k), vid(i, j, k + 1), vid(i, j + 1, k + 1)
                    faces.append((a, b, c))
                    faces.append((a, c, d))
                # +Y front
                if not is_occ(i, j + 1, k):
                    a, b, c, d = vid(i + 1, j + 1, k), vid(i, j + 1, k), vid(i, j + 1, k + 1), vid(i + 1, j + 1, k + 1)
                    faces.append((a, b, c))
                    faces.append((a, c, d))
                # -Y rear
                if not is_occ(i, j - 1, k):
                    a, b, c, d = vid(i, j, k), vid(i + 1, j, k), vid(i + 1, j, k + 1), vid(i, j, k + 1)
                    faces.append((a, b, c))
                    faces.append((a, c, d))

    return verts, faces


def verify_and_stats(name, verts, faces, expected_euler=None):
    """Verify outward normals, positive volume, manifoldness, and Euler characteristic."""
    def signed_vol(vs, fs):
        vol = 0.0
        for i0, i1, i2 in fs:
            x0, y0, z0 = vs[i0]
            x1, y1, z1 = vs[i1]
            x2, y2, z2 = vs[i2]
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

    edge_counts = Counter()
    for a, b, c in faces:
        edge_counts[(a, b)] += 1
        edge_counts[(b, c)] += 1
        edge_counts[(c, a)] += 1

    bad_edges = sum(1 for (u, v), cnt in edge_counts.items() if cnt != 1 or edge_counts.get((v, u), 0) != 1)
    used_verts = {idx for tri in faces for idx in tri}
    num_v = len(used_verts)
    num_e = len(edge_counts) // 2
    num_f = len(faces)
    euler = num_v - num_e + num_f

    if bad_edges != 0:
        raise RuntimeError(f"[{name}] NOT manifold! bad_edges={bad_edges}")
    if expected_euler is not None and euler != expected_euler:
        raise RuntimeError(f"[{name}] Euler mismatch: got {euler}, expected {expected_euler}")
    if sv <= 0:
        raise RuntimeError(f"[{name}] Non-positive volume: {sv}")

    xs = [verts[i][0] for i in used_verts]
    ys = [verts[i][1] for i in used_verts]
    zs = [verts[i][2] for i in used_verts]

    return verts, faces, {
        "vertices": num_v,
        "edges": num_e,
        "faces": num_f,
        "euler": euler,
        "bad_edges": bad_edges,
        "volume_mm3": round(sv, 2),
        "bbox_mm": [
            round(max(xs) - min(xs), 3),
            round(max(ys) - min(ys), 3),
            round(max(zs) - min(zs), 3),
        ],
    }


def write_binary_stl(path, verts, faces, header_text):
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
            f.write(struct.pack("<12fH", nx / nl, ny / nl, nz / nl, *p0, *p1, *p2, 0))


# ===========================================================================
# Part 1: Notched Centering Washer (15.8 mm OD x 2.0 mm, Genus 1)
# ===========================================================================
WASHER_OD = 15.8
WASHER_R = WASHER_OD / 2.0
WASHER_T = 2.00
BORE_D = 4.20
BORE_R = BORE_D / 2.0
RIM_CHAMFER = 0.30
BORE_CHAMFER = 0.25
FRONT_W = 5.40
FRONT_HALF_W = FRONT_W / 2.0
FRONT_Y_MIN = 3.40
FRONT_CR = 0.40
REAR_W = 2.20
REAR_HALF_W = REAR_W / 2.0
REAR_Y_MIN = 4.00
REAR_CR = 0.35


def build_washer_outer_contour(radius=WASHER_R, n_arc=48, n_wall=6, n_fillet=8):
    pts = []

    def add_unique(p_list):
        for p in p_list:
            if not pts or math.hypot(p[0] - pts[-1][0], p[1] - pts[-1][1]) > 1e-6:
                pts.append(p)

    fr_y_rim = math.sqrt(radius**2 - FRONT_HALF_W**2)
    theta_fr = math.atan2(fr_y_rim, FRONT_HALF_W)
    theta_fl = math.pi - theta_fr
    rr_y_rim = -math.sqrt(radius**2 - REAR_HALF_W**2)
    theta_rl = math.atan2(rr_y_rim, -REAR_HALF_W)
    if theta_rl < 0:
        theta_rl += 2 * math.pi
    theta_rr = 2 * math.pi - (theta_rl - math.pi)

    add_unique(arc_pts(0, 0, radius, theta_rr - 2 * math.pi, theta_fr, n_arc))
    fr_fcx, fr_fcy = FRONT_HALF_W - FRONT_CR, FRONT_Y_MIN + FRONT_CR
    fl_fcx, fl_fcy = -FRONT_HALF_W + FRONT_CR, FRONT_Y_MIN + FRONT_CR
    add_unique([(FRONT_HALF_W, fr_y_rim + (fr_fcy - fr_y_rim) * i / n_wall) for i in range(1, n_wall + 1)])
    add_unique(arc_pts(fr_fcx, fr_fcy, FRONT_CR, 0.0, -math.pi / 2, n_fillet))
    add_unique([(fr_fcx + (fl_fcx - fr_fcx) * i / n_wall, FRONT_Y_MIN) for i in range(1, n_wall + 1)])
    add_unique(arc_pts(fl_fcx, fl_fcy, FRONT_CR, -math.pi / 2, -math.pi, n_fillet))
    add_unique([(-FRONT_HALF_W, fl_fcy + (fr_y_rim - fl_fcy) * i / n_wall) for i in range(1, n_wall + 1)])

    add_unique(arc_pts(0, 0, radius, theta_fl, theta_rl, n_arc))
    rl_fcx, rl_fcy = -REAR_HALF_W + REAR_CR, -REAR_Y_MIN - REAR_CR
    rr_fcx, rr_fcy = REAR_HALF_W - REAR_CR, -REAR_Y_MIN - REAR_CR
    add_unique([(-REAR_HALF_W, rr_y_rim + (rl_fcy - rr_y_rim) * i / n_wall) for i in range(1, n_wall + 1)])
    add_unique(arc_pts(rl_fcx, rl_fcy, REAR_CR, math.pi, math.pi / 2, n_fillet))
    add_unique([(rl_fcx + (rr_fcx - rl_fcx) * i / n_wall, -REAR_Y_MIN) for i in range(1, n_wall + 1)])
    add_unique(arc_pts(rr_fcx, rr_fcy, REAR_CR, math.pi / 2, 0.0, n_fillet))
    add_unique([(REAR_HALF_W, rr_fcy + (rr_y_rim - rr_fcy) * i / n_wall) for i in range(1, n_wall)])
    return pts


def build_washer_mesh():
    outer_full = build_washer_outer_contour(radius=WASHER_R)
    outer_cham = build_washer_outer_contour(radius=WASHER_R - RIM_CHAMFER)
    inner_full = circle_pts(0, 0, BORE_R, 96)
    inner_cham = circle_pts(0, 0, BORE_R + BORE_CHAMFER, 96)

    verts = []

    def add_ring(pts2d, z):
        s = len(verts)
        for x, y in pts2d:
            verts.append((x, y, z))
        return list(range(s, s + len(pts2d)))

    o0, o1 = add_ring(outer_cham, 0.0), add_ring(outer_full, RIM_CHAMFER)
    o2, o3 = add_ring(outer_full, WASHER_T - RIM_CHAMFER), add_ring(outer_cham, WASHER_T)
    i0, i1 = add_ring(inner_cham, 0.0), add_ring(inner_full, BORE_CHAMFER)
    i2, i3 = add_ring(inner_full, WASHER_T - BORE_CHAMFER), add_ring(inner_cham, WASHER_T)

    faces = []

    def strip(ra, rb, flip=False):
        m = len(ra)
        for k in range(m):
            kn = (k + 1) % m
            if not flip:
                faces.append((ra[k], ra[kn], rb[kn]))
                faces.append((ra[k], rb[kn], rb[k]))
            else:
                faces.append((ra[k], rb[kn], ra[kn]))
                faces.append((ra[k], rb[k], rb[kn]))

    strip(o0, o1, False)
    strip(o1, o2, False)
    strip(o2, o3, False)
    strip(i0, i1, True)
    strip(i1, i2, True)
    strip(i2, i3, True)

    top_tris = ear_clip_polygon_with_holes(outer_cham, o3, [(inner_cham, i3)])
    bot_tris = ear_clip_polygon_with_holes(outer_cham, o0, [(inner_cham, i0)])
    faces.extend(top_tris)
    faces.extend([(a, c, b) for a, b, c in bot_tris])

    verts, faces, stats = verify_and_stats("centering_washer", verts, faces, expected_euler=0)
    stats["outer_contour"] = outer_full
    return verts, faces, stats


# ===========================================================================
# Part 2: Node-Pitch & Hex-Flat Alignment Soldering Jig (140 x 28 x 12 mm)
# ===========================================================================
def build_soldering_jig_mesh():
    # Datum X marks: 7.5 (0), 70.0 (+62.5), 107.5 (+100.0), 132.5 (+125.0)
    datums = [7.5, 70.0, 107.5, 132.5]
    x_set = {0.0, 140.0}
    for d in datums:
        x_set.update([d - 3.3, d - 0.6, d + 0.6, d + 3.3])
    xs = sorted(x_set)
    ys = [-14.0, -5.6, -4.0, -3.575, -2.2, 2.2, 3.575, 4.0, 6.4, 10.5, 14.0]
    zs = [0.0, 2.4, 4.5, 5.4, 5.6, 10.5, 12.0]

    def occ(cx, cy, cz):
        # Cut central M4 rod channel (z > 4.5, |y| < 2.2)
        if abs(cy) < 2.2 and cz > 4.5:
            return False
        # Cut 4 hex-flat locking pockets (7.15 mm AF width locks DIN 439 nuts flat)
        if abs(cy) < 3.575 and cz > 2.4:
            for d in datums:
                if abs(cx - d) < 3.3:
                    return False
        # Cut front reed + resistor cradle channel (y in [4.0, 6.4], z > 5.4)
        if 4.0 < cy < 6.4 and cz > 5.4:
            return False
        # Cut rear 24 AWG GND return wire groove (y in [-5.6, -4.0], z > 5.6)
        if -5.6 < cy < -4.0 and cz > 5.6:
            return False
        # Cut front datum rim index ticks (y > 10.5, z > 10.5)
        if cy > 10.5 and cz > 10.5:
            for d in datums:
                if abs(cx - d) < 0.6:
                    return False
        return True

    verts, faces = build_rectilinear_solid(xs, ys, zs, occ)
    return verify_and_stats("soldering_pitch_jig", verts, faces, expected_euler=2)


# ===========================================================================
# Part 3: IP65 (85 x 58 mm) ESP32 + ADS1115 Internal Carrier Tray (77 x 50 x 8.5 mm)
# ===========================================================================
def build_ip65_tray_mesh():
    xs = [-38.5, -36.0, -34.0, -31.5, -14.0, -11.0, 5.0, 7.0, 8.0, 9.0, 31.5, 36.5, 38.5]
    ys = [-25.0, -22.5, -20.5, -18.0, -17.0, -14.5, -9.0, -4.5, -2.5, 2.5, 4.5, 9.0, 14.5, 17.0, 18.0, 20.5, 22.5, 25.0]
    zs = [0.0, 2.5, 5.5, 8.0, 8.5]

    def occ(cx, cy, cz):
        # 4 corner screw-pillar relief notches (7 x 7 mm open corners)
        if abs(cx) > 31.5 and abs(cy) > 18.0:
            return False
        # Central M4 rod anchor + SIG lug + wire port through-window (16 x 18 mm)
        if -11.0 < cx < 5.0 and -9.0 < cy < 9.0:
            return False
        # Solid base plate up to z = 2.5 mm
        if cz < 2.5:
            return True
        # ESP32 DevKit rails (+X bay, antenna at far +X away from brass rod)
        if 8.0 < cx < 36.5 and (14.5 < cy < 17.0 or -17.0 < cy < -14.5) and cz < 8.5:
            return True
        # ESP32 inner stop rail
        if 7.0 < cx < 9.0 and -17.0 < cy < 17.0 and cz < 5.5:
            return True
        # ADS1115 breakout cradle (upper-left bay)
        if -36.0 < cx < -14.0 and (20.5 < cy < 22.5 or 2.5 < cy < 4.5) and cz < 8.5:
            return True
        if -36.0 < cx < -34.0 and 2.5 < cy < 22.5 and cz < 8.5:
            return True
        # 3-pin JST-XH + 1M + 100nF passive terminal bay (lower-left bay)
        if -36.0 < cx < -14.0 and (-22.5 < cy < -20.5 or -4.5 < cy < -2.5) and cz < 8.0:
            return True
        if -36.0 < cx < -34.0 and -22.5 < cy < -2.5 and cz < 8.0:
            return True
        return False

    verts, faces = build_rectilinear_solid(xs, ys, zs, occ)
    return verify_and_stats("ip65_esp32_ads1115_tray", verts, faces, expected_euler=0)


# ===========================================================================
# Part 4: 3.0 m Pipe Anti-Sway Floor-Stabilizer Foot (Ø90 x 28 mm, Genus 1)
# ===========================================================================
def build_notched_flange_contour(radius=45.0, slot_w=8.0, slot_inner_r=21.0, n_arc=24):
    """CCW circle of radius `radius` with 4 symmetric radial silt-flush slots at 0/90/180/270 deg."""
    hw = slot_w / 2.0
    rim_half_ang = math.asin(hw / radius)
    x_rim = math.sqrt(radius**2 - hw**2)
    pts = []

    def add_u(p):
        if not pts or math.hypot(p[0] - pts[-1][0], p[1] - pts[-1][1]) > 1e-6:
            pts.append(p)

    for q in range(4):
        base = q * math.pi / 2.0
        # Arc between slot q and slot q+1
        a0 = base + rim_half_ang
        a1 = base + math.pi / 2.0 - rim_half_ang
        for p in arc_pts(0, 0, radius, a0, a1, n_arc):
            add_u(p)
        # Slot at angle `base + pi/2`
        sa = base + math.pi / 2.0
        cs, sn = math.cos(sa), math.sin(sa)

        def rot(u, v):
            return (u * cs - v * sn, u * sn + v * cs)

        # Enter slot along right wall (v = -hw), cross bottom at u = slot_inner_r, exit along left wall (v = +hw)
        add_u(rot(x_rim, -hw))
        add_u(rot(slot_inner_r, -hw))
        add_u(rot(slot_inner_r, +hw))
        add_u(rot(x_rim, +hw))
    if len(pts) > 1 and math.hypot(pts[-1][0] - pts[0][0], pts[-1][1] - pts[0][1]) < 1e-5:
        pts.pop()
    return pts


def build_floor_foot_mesh():
    flange_r = 45.0
    flange_h = 5.0
    hub_r = 19.0        # Ø38.0 mm heavy outer wall (< 21.0 mm flush-slot inner floor)
    hub_h = 28.0
    cap_r = 13.8        # Ø27.6 mm slip socket for AS/NZS 1477 DN15 PVC end cap
    drain_r = 4.0       # Ø8.0 mm bottom drain hole
    cham = 0.5

    flange_pts = build_notched_flange_contour(flange_r, 8.0, 21.0, n_arc=20)
    hub_pts = circle_pts(0, 0, hub_r, 72)
    hub_top_pts = circle_pts(0, 0, hub_r - cham, 72)
    cap_pts = circle_pts(0, 0, cap_r, 72)
    cap_top_pts = circle_pts(0, 0, cap_r + cham, 72)
    drain_pts = circle_pts(0, 0, drain_r, 48)

    verts = []

    def add_ring(pts2d, z):
        s = len(verts)
        for x, y in pts2d:
            verts.append((x, y, z))
        return list(range(s, s + len(pts2d)))

    f0, f5 = add_ring(flange_pts, 0.0), add_ring(flange_pts, flange_h)
    d0, d5 = add_ring(drain_pts, 0.0), add_ring(drain_pts, flange_h)
    h5, h27, h28 = add_ring(hub_pts, flange_h), add_ring(hub_pts, hub_h - cham), add_ring(hub_top_pts, hub_h)
    c5, c27, c28 = add_ring(cap_pts, flange_h), add_ring(cap_pts, hub_h - cham), add_ring(cap_top_pts, hub_h)

    faces = []

    def strip(ra, rb, flip=False):
        m = len(ra)
        for k in range(m):
            kn = (k + 1) % m
            if not flip:
                faces.append((ra[k], ra[kn], rb[kn]))
                faces.append((ra[k], rb[kn], rb[k]))
            else:
                faces.append((ra[k], rb[kn], ra[kn]))
                faces.append((ra[k], rb[k], rb[kn]))

    # Vertical walls
    strip(f0, f5, False)
    strip(d0, d5, True)
    strip(h5, h27, False)
    strip(h27, h28, False)
    strip(c5, c27, True)
    strip(c27, c28, True)

    # Horizontal annular faces
    # 1) Bottom z=0 (normal -Z): flange \ drain
    bot_t = ear_clip_polygon_with_holes(flange_pts, f0, [(drain_pts, d0)])
    faces.extend([(a, c, b) for a, b, c in bot_t])
    # 2) Top of flange z=5 outside hub (normal +Z): flange \ hub
    faces.extend(ear_clip_polygon_with_holes(flange_pts, f5, [(hub_pts, h5)]))
    # 3) Socket floor z=5 inside hub (normal +Z): cap \ drain
    faces.extend(ear_clip_polygon_with_holes(cap_pts, c5, [(drain_pts, d5)]))
    # 4) Top hub rim z=28 (normal +Z): hub_top \ cap_top
    faces.extend(ear_clip_polygon_with_holes(hub_top_pts, h28, [(cap_top_pts, c28)]))

    return verify_and_stats("pvc15_floor_stabilizer_foot", verts, faces, expected_euler=0)


# ===========================================================================
# Part 5: Top-Cap Drill Guide & Marine-Epoxy Potting Collar (Ø24 x 14 mm, Genus 2)
# ===========================================================================
def build_notched_circle_left(radius, notch_x, notch_half_y, n_arc=64):
    """CCW circle with a rectangular pour/vent notch cut into the -X edge up to x = notch_x (<0)."""
    y_rim = notch_half_y
    x_rim = -math.sqrt(radius**2 - y_rim**2)
    theta_top = math.atan2(y_rim, x_rim)    # ~pi - eps
    theta_bot = math.atan2(-y_rim, x_rim)   # ~-pi + eps
    # Main arc goes CCW from theta_bot -> theta_top (through +X)
    pts = arc_pts(0, 0, radius, theta_bot, theta_top, n_arc)
    pts.append((notch_x, +y_rim))
    pts.append((notch_x, -y_rim))
    return pts


def build_potting_collar_mesh():
    spigot_r = 8.15     # Ø16.3 mm (0.1 mm radial slip inside Ø16.5 mm PVC ID)
    flange_r = 12.00    # Ø24.0 mm rim collar resting flat on printer bed (z=0..4)
    flange_h = 4.0
    total_h = 14.0      # Spigot rises z=4..14 (zero supports, zero rotation in slicer)
    cham = 0.35

    # Keep spigot contour STRICTLY inside flange contour everywhere:
    # flange pour funnel x=-5.2, y in [-4.0, +4.0]; spigot clears wider x=-4.2, y in [-4.5, +4.5]
    flange_pts = build_notched_circle_left(flange_r, notch_x=-5.2, notch_half_y=4.0, n_arc=56)
    spigot_pts = build_notched_circle_left(spigot_r, notch_x=-4.2, notch_half_y=4.5, n_arc=56)
    spigot_top_pts = build_notched_circle_left(spigot_r - cham, notch_x=-4.2, notch_half_y=4.5, n_arc=56)

    rod_hole = circle_pts(0.0, 0.0, 2.10, 48)       # Ø4.20 mm M4 brass rod concentric bore
    wire_hole = circle_pts(0.0, 5.50, 1.65, 40)     # Ø3.30 mm +3.3V/GND wire pass-through

    verts = []

    def add_ring(pts2d, z):
        s = len(verts)
        for x, y in pts2d:
            verts.append((x, y, z))
        return list(range(s, s + len(pts2d)))

    fl0, fl4 = add_ring(flange_pts, 0.0), add_ring(flange_pts, flange_h)
    s4, s13, s14 = add_ring(spigot_pts, flange_h), add_ring(spigot_pts, total_h - cham), add_ring(spigot_top_pts, total_h)
    r0, r14 = add_ring(rod_hole, 0.0), add_ring(rod_hole, total_h)
    w0, w14 = add_ring(wire_hole, 0.0), add_ring(wire_hole, total_h)

    faces = []

    def strip(ra, rb, flip=False):
        m = len(ra)
        for k in range(m):
            kn = (k + 1) % m
            if not flip:
                faces.append((ra[k], ra[kn], rb[kn]))
                faces.append((ra[k], rb[kn], rb[k]))
            else:
                faces.append((ra[k], rb[kn], ra[kn]))
                faces.append((ra[k], rb[k], rb[kn]))

    strip(fl0, fl4, False)
    strip(s4, s13, False)
    strip(s13, s14, False)
    strip(r0, r14, True)
    strip(w0, w14, True)

    # Bottom bed face z=0 (normal -Z): flange \ {rod, wire}
    bot_t = ear_clip_polygon_with_holes(flange_pts, fl0, [(rod_hole, r0), (wire_hole, w0)])
    faces.extend([(a, c, b) for a, b, c in bot_t])
    # Flange top shoulder z=4 (normal +Z): flange \ spigot
    faces.extend(ear_clip_polygon_with_holes(flange_pts, fl4, [(spigot_pts, s4)]))
    # Spigot top bevel face z=14 (normal +Z): spigot_top \ {rod, wire}
    faces.extend(ear_clip_polygon_with_holes(spigot_top_pts, s14, [(rod_hole, r14), (wire_hole, w14)]))

    return verify_and_stats("top_cap_epoxy_potting_collar", verts, faces, expected_euler=-2)


# ===========================================================================
# SVG Technical Blueprints
# ===========================================================================
def write_washer_svg(path, outer_pts):
    def pts_to_path(pts, cx, cy, scale):
        return " ".join(
            f"{'M' if idx == 0 else 'L'}{cx + x * scale:.3f},{cy - y * scale:.3f}"
            for idx, (x, y) in enumerate(pts)
        ) + " Z"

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
  <text x="5" y="7" font-size="3.2" font-weight="bold">NOTCHED CENTERING WASHER — 15.8 mm OD × 2.0 mm (PETG / Nylon)</text>
  <text x="5" y="10.5" font-size="2.0" fill="#475569">Print at 100% scale (verify 20.0 mm bar). AS/NZS 1477 15 mm Class 18 PVC (~16.5 mm ID).</text>
  <text x="20" y="14.5" font-size="2.0" text-anchor="middle" font-weight="bold">1:1 PRINT TEMPLATE</text>
  <circle cx="20" cy="24" r="{16.5/2:.3f}" class="pipe"/>
  <path d="{p11}" class="part"/>
  <circle cx="20" cy="24" r="{BORE_R:.3f}" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>
  <line x1="10" y1="24" x2="30" y2="24" class="ctr"/>
  <line x1="20" y1="14" x2="20" y2="34" class="ctr"/>
  <text x="20" y="36" font-size="1.8" text-anchor="middle" fill="#dc2626">Dashed: Ø16.5 mm Pipe ID</text>
  <g transform="translate(10, 46)">
    <line x1="0" y1="0" x2="20" y2="0" stroke="#0f172a" stroke-width="0.4"/>
    <line x1="0" y1="-2" x2="0" y2="2" stroke="#0f172a" stroke-width="0.4"/>
    <line x1="10" y1="-1.2" x2="10" y2="1.2" stroke="#0f172a" stroke-width="0.3"/>
    <line x1="20" y1="-2" x2="20" y2="2" stroke="#0f172a" stroke-width="0.4"/>
    <text x="10" y="4.2" font-size="2.0" text-anchor="middle" font-weight="bold">20.0 mm SCALE CHECK</text>
  </g>
  <text x="20" y="56.5" font-size="1.9" text-anchor="middle" font-weight="bold">SIDE PROFILE (1:1, t = 2.0 mm)</text>
  <polygon points="12.4,59 27.6,59 27.9,59.3 27.9,60.7 27.6,61 12.4,61 12.1,60.7 12.1,59.3" class="part"/>
  <line x1="42" y1="12" x2="42" y2="67" stroke="#cbd5e1" stroke-width="0.25"/>
  <text x="78" y="14.5" font-size="2.2" text-anchor="middle" font-weight="bold">3:1 DIMENSIONED DETAIL</text>
  <circle cx="78" cy="34" r="{16.5/2*3:.3f}" class="pipe"/>
  <path d="{p31}" class="part"/>
  <circle cx="78" cy="34" r="{BORE_R*3:.3f}" fill="#ffffff" stroke="#0f172a" stroke-width="0.35"/>
  <line x1="50" y1="34" x2="106" y2="34" class="ctr"/>
  <line x1="78" y1="8" x2="78" y2="61" class="ctr"/>
  <line x1="{78-FRONT_HALF_W*3:.2f}" y1="14" x2="{78-FRONT_HALF_W*3:.2f}" y2="23.8" class="dim"/>
  <line x1="{78+FRONT_HALF_W*3:.2f}" y1="14" x2="{78+FRONT_HALF_W*3:.2f}" y2="23.8" class="dim"/>
  <line x1="{78-FRONT_HALF_W*3:.2f}" y1="15.8" x2="{78+FRONT_HALF_W*3:.2f}" y2="15.8" class="dim"/>
  <text x="78" y="15.0" font-size="2.0" text-anchor="middle" fill="#0284c7" font-weight="bold">5.4 mm</text>
  <text x="96" y="19" font-size="1.9" fill="#0284c7">Front ladder slot</text>
  <text x="96" y="21.4" font-size="1.7" fill="#475569">y_min = +3.4 mm · web 1.30</text>
  <text x="51" y="32" font-size="1.9" fill="#0284c7">Ø4.2 bore</text>
  <line x1="54.3" y1="62.5" x2="101.7" y2="62.5" class="dim"/>
  <text x="78" y="65.2" font-size="2.1" text-anchor="middle" fill="#0284c7" font-weight="bold">Ø15.8 mm OD (0.35 mm radial clr to Ø16.5 ID)</text>
  <text x="96" y="51" font-size="1.9" fill="#0284c7">Rear GND notch (2.2 mm)</text>
</svg>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)


def write_clearance_svg(path):
    scale = 3.2
    panels = [
        {"cx": 38, "title": "A) Round Ø6.0 mm (No Jam)", "subtitle": "Stack 9.80 mm · Min clr +3.29 mm", "nut": "round", "r": 3.0, "front_kind": "wire"},
        {"cx": 102, "title": "B) Hex 7 mm AF (Flat — v2 Rec.)", "subtitle": "Stack 11.60 mm · Min clr +1.62 mm", "nut": "hex_flat", "r": 3.5, "front_kind": "reed_res"},
        {"cx": 166, "title": "C) Hex 7 mm (AC 8.08 Corner)", "subtitle": "Stack 12.68 mm · Min clr +1.11 mm", "nut": "hex_corner", "r": 4.041, "front_kind": "reed_res"},
    ]

    def hex_poly(cx, cy, af, rot_deg):
        rc = (af / 2.0) / math.cos(math.radians(30)) * scale
        return " ".join(f"{cx + rc * math.cos(math.radians(rot_deg + k * 60)):.2f},{cy - rc * math.sin(math.radians(rot_deg + k * 60)):.2f}" for k in range(6))

    body = []
    cy = 44
    for p in panels:
        cx = p["cx"]
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{10.65*scale:.2f}" fill="#e2e8f0" stroke="#64748b" stroke-width="0.4"/>')
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{8.25*scale:.2f}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>')
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{7.9*scale:.2f}" fill="none" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="1.2,0.8"/>')
        if p["nut"] == "round":
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{3.4*scale:.2f}" fill="#fde68a" fill-opacity="0.45" stroke="#d97706" stroke-width="0.35"/>')
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{3.0*scale:.2f}" fill="#d4a741" stroke="#78350f" stroke-width="0.35"/>')
        else:
            rot = 0 if p["nut"] == "hex_flat" else 30
            body.append(f'<circle cx="{cx}" cy="{cy}" r="{(4.041+0.4)*scale:.2f}" fill="#fde68a" fill-opacity="0.35" stroke="#d97706" stroke-width="0.3" stroke-dasharray="0.8,0.6"/>')
            body.append(f'<polygon points="{hex_poly(cx, cy, 7.0, rot)}" fill="#d4a741" stroke="#78350f" stroke-width="0.35"/>')
        body.append(f'<circle cx="{cx}" cy="{cy}" r="{2.0*scale:.2f}" fill="#b88924" stroke="#713f12" stroke-width="0.25" stroke-dasharray="0.8,0.5"/>')
        y_base = p["r"] + 0.4
        if p["front_kind"] == "wire":
            body.append(f'<circle cx="{cx}" cy="{cy - (y_base+0.75)*scale:.2f}" r="{0.75*scale:.2f}" fill="#ef4444" stroke="#7f1d1d" stroke-width="0.3"/>')
        else:
            body.append(f'<circle cx="{cx - 1.35*scale:.2f}" cy="{cy - (y_base+1.0)*scale:.2f}" r="{1.0*scale:.2f}" fill="#bae6fd" stroke="#0369a1" stroke-width="0.3"/>')
            body.append(f'<circle cx="{cx + 1.20*scale:.2f}" cy="{cy - (y_base+1.15)*scale:.2f}" r="{1.15*scale:.2f}" fill="#3b82f6" stroke="#1e3a8a" stroke-width="0.3"/>')
        body.append(f'<circle cx="{cx}" cy="{cy + (y_base+0.75)*scale:.2f}" r="{0.75*scale:.2f}" fill="#334155" stroke="#0f172a" stroke-width="0.3"/>')
        body.append(f'<text x="{cx}" y="8.5" font-size="2.5" text-anchor="middle" font-weight="bold" fill="#0f172a">{p["title"]}</text>')
        body.append(f'<text x="{cx}" y="12" font-size="2.0" text-anchor="middle" fill="#0284c7">{p["subtitle"]}</text>')

    svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="204mm" height="88mm" viewBox="0 0 204 88">
  <rect width="204" height="88" fill="#ffffff"/>
  <rect x="2" y="2" width="200" height="84" fill="none" stroke="#94a3b8" stroke-width="0.3"/>
  <text x="102" y="84" font-size="2.0" text-anchor="middle" fill="#64748b">AS/NZS 1477 15 mm Class 18 PVC (Ø21.3 OD / Ø16.5 ID) · Gold = Brass Coupler · Blue = Reed/1kΩ · Charcoal = 24 AWG GND</text>
  {"".join(body)}
</svg>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)


def write_workshop_jigs_svg(path):
    """Dimensioned orthographic blueprint of all 4 workshop jigs/mounts (mm units)."""
    flange_pts = build_notched_flange_contour(45.0, 8.0, 21.0, n_arc=16)
    flange_d = " ".join(f"{'M' if i==0 else 'L'}{160 + x*0.6:.2f},{52 - y*0.6:.2f}" for i, (x, y) in enumerate(flange_pts)) + " Z"
    collar_pts = build_notched_circle_left(12.0, -4.8, 4.6, n_arc=32)
    collar_d = " ".join(f"{'M' if i==0 else 'L'}{160 + x*1.5:.2f},{114 - y*1.5:.2f}" for i, (x, y) in enumerate(collar_pts)) + " Z"

    datum_rects = "".join(
        f'<rect x="{12 + (d - 3.3)*0.75:.2f}" y="{34 - 3.575*0.75:.2f}" width="{6.6*0.75:.2f}" height="{7.15*0.75:.2f}" fill="#fde68a" stroke="#b45309" stroke-width="0.25"/>'
        f'<text x="{12 + d*0.75:.2f}" y="52" font-size="2.1" text-anchor="middle" fill="#0284c7">{d - 7.5:.1f}</text>'
        for d in [7.5, 70.0, 107.5, 132.5]
    )

    svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="145mm" viewBox="0 0 210 145">
  <rect width="210" height="145" fill="#ffffff"/>
  <rect x="3" y="3" width="204" height="139" fill="none" stroke="#94a3b8" stroke-width="0.35"/>
  <text x="8" y="10" font-size="3.6" font-weight="bold" fill="#0f172a">WORKSHOP JIGS &amp; PRINTABLE MOUNTS — WATER LEVEL SENSOR v2</text>
  <text x="8" y="14.5" font-size="2.2" fill="#475569">All parts print flat on bed with ZERO supports · Recommended PETG or Nylon, 4 perimeters, 30–100% infill.</text>

  <!-- Panel 1: Soldering Pitch Jig (0.75x) -->
  <text x="12" y="21" font-size="2.6" font-weight="bold" fill="#0f172a">1. Soldering Pitch &amp; Hex-Flat Jig (140 × 28 × 12 mm)</text>
  <rect x="12" y="23.5" width="105" height="21" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.35"/>
  <rect x="12" y="32.35" width="105" height="3.3" fill="#cbd5e1" stroke="#475569" stroke-width="0.2"/>
  <rect x="12" y="26.5" width="105" height="1.8" fill="#dbeafe" stroke="#2563eb" stroke-width="0.2"/>
  <rect x="12" y="38.2" width="105" height="1.2" fill="#e2e8f0" stroke="#334155" stroke-width="0.2"/>
  {datum_rects}
  <text x="64" y="56" font-size="2.0" text-anchor="middle" fill="#475569">Datum pockets (mm): 0.0 · 62.5 (1.2m) · 100.0 (2.0m) · 125.0 (3.0m) · 7.15 mm AF flat-lock</text>

  <!-- Panel 2: IP65 Tray (1.0x) -->
  <text x="12" y="67" font-size="2.6" font-weight="bold" fill="#0f172a">2. IP65 ESP32 + ADS1115 Carrier Tray (77 × 50 × 8.5 mm, 1:1)</text>
  <g transform="translate(54, 98)">
    <rect x="-38.5" y="-25" width="77" height="50" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.35"/>
    <rect x="-11" y="-9" width="16" height="18" fill="#ffffff" stroke="#dc2626" stroke-width="0.3"/>
    <rect x="8" y="-17" width="28.5" height="34" fill="#dbeafe" stroke="#2563eb" stroke-width="0.3"/>
    <rect x="-36" y="-22.5" width="22" height="20" fill="#fef3c7" stroke="#d97706" stroke-width="0.3"/>
    <rect x="-36" y="2.5" width="22" height="20" fill="#dcfce7" stroke="#16a34a" stroke-width="0.3"/>
    <text x="22" y="1" font-size="2.4" text-anchor="middle" fill="#1e3a8a" font-weight="bold">ESP32</text>
    <text x="-25" y="-11" font-size="2.1" text-anchor="middle" fill="#92400e">ADS1115</text>
    <text x="-25" y="13" font-size="2.0" text-anchor="middle" fill="#166534">JST+1M</text>
    <text x="-3" y="1" font-size="1.9" text-anchor="middle" fill="#dc2626">M4</text>
  </g>
  <text x="54" y="129" font-size="2.0" text-anchor="middle" fill="#475569">Drops into 85 × 58 mm IP65 box · Corner pillar cutouts · Antenna at far +X</text>

  <!-- Panel 3: Floor Stabilizer Foot (0.6x) -->
  <text x="160" y="21" font-size="2.6" text-anchor="middle" font-weight="bold" fill="#0f172a">3. 3.0 m Floor Foot (Ø90 × 28 mm)</text>
  <path d="{flange_d}" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.35"/>
  <circle cx="160" cy="52" r="11.4" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.3"/>
  <circle cx="160" cy="52" r="8.28" fill="#ffffff" stroke="#0284c7" stroke-width="0.3"/>
  <circle cx="160" cy="52" r="2.4" fill="#f8fafc" stroke="#0f172a" stroke-width="0.25"/>
  <text x="160" y="84" font-size="2.0" text-anchor="middle" fill="#475569">Ø27.6 mm DN15 cap socket · 4×8 mm silt slots</text>

  <!-- Panel 4: Epoxy Potting Collar (1.5x) -->
  <text x="160" y="93" font-size="2.6" text-anchor="middle" font-weight="bold" fill="#0f172a">4. Epoxy Potting &amp; Drill Collar (Ø24 × 14)</text>
  <path d="{collar_d}" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.35"/>
  <circle cx="160" cy="114" r="{8.15*1.5:.2f}" fill="none" stroke="#64748b" stroke-width="0.25" stroke-dasharray="1,0.8"/>
  <circle cx="160" cy="114" r="{2.1*1.5:.2f}" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>
  <circle cx="160" cy="{114 - 5.5*1.5:.2f}" r="{1.65*1.5:.2f}" fill="#ffffff" stroke="#dc2626" stroke-width="0.3"/>
  <text x="160" y="137" font-size="2.0" text-anchor="middle" fill="#475569">Ø4.2 rod bore + Ø3.3 wire bore @ y=+5.5 + pour notch</text>
</svg>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)


# ===========================================================================
# Part 6: 3 x M2 Triangular Truss Spacer Disc (Ø15.5 x 2.0 mm, 9.5 mm PCD, Genus 3)
# ===========================================================================
def build_m2_spacer_disc_mesh(disc_od=15.5, thick=2.0, pcd=9.5, hole_d=2.2, rim_cham=0.30, bore_cham=0.20):
    r_out = disc_od / 2.0
    r_pcd = pcd / 2.0
    r_hole = hole_d / 2.0
    rod_angles_deg = [90.0, 210.0, 330.0]

    outer_full = circle_pts(0.0, 0.0, r_out, 96)
    outer_cham = circle_pts(0.0, 0.0, r_out - rim_cham, 96)

    verts = []

    def add_ring(pts2d, z):
        s = len(verts)
        for x, y in pts2d:
            verts.append((x, y, z))
        return list(range(s, s + len(pts2d)))

    o0, o1 = add_ring(outer_cham, 0.0), add_ring(outer_full, rim_cham)
    o2, o3 = add_ring(outer_full, thick - rim_cham), add_ring(outer_cham, thick)

    faces = []

    def strip(ra, rb, flip=False):
        m = len(ra)
        for k in range(m):
            kn = (k + 1) % m
            if not flip:
                faces.append((ra[k], ra[kn], rb[kn]))
                faces.append((ra[k], rb[kn], rb[k]))
            else:
                faces.append((ra[k], rb[kn], ra[kn]))
                faces.append((ra[k], rb[k], rb[kn]))

    strip(o0, o1, False)
    strip(o1, o2, False)
    strip(o2, o3, False)

    top_holes = []
    bot_holes = []
    for deg in rod_angles_deg:
        rad = math.radians(deg)
        hx, hy = r_pcd * math.cos(rad), r_pcd * math.sin(rad)
        h_full = circle_pts(hx, hy, r_hole, 40)
        h_cham = circle_pts(hx, hy, r_hole + bore_cham, 40)
        i0, i1 = add_ring(h_cham, 0.0), add_ring(h_full, bore_cham)
        i2, i3 = add_ring(h_full, thick - bore_cham), add_ring(h_cham, thick)
        strip(i0, i1, True)
        strip(i1, i2, True)
        strip(i2, i3, True)
        bot_holes.append((h_cham, i0))
        top_holes.append((h_cham, i3))

    faces.extend(ear_clip_polygon_with_holes(outer_cham, o3, top_holes))
    bot_t = ear_clip_polygon_with_holes(outer_cham, o0, bot_holes)
    faces.extend([(a, c, b) for a, b, c in bot_t])
    return verify_and_stats("m2_truss_spacer_disc", verts, faces, expected_euler=-4)


# ===========================================================================
# Part 7: 3 x M2 Top-Cap Drill Guide & Marine-Epoxy Potting Collar (Ø24 x 14, Genus 3)
# ===========================================================================
def build_m2_top_epoxy_collar_mesh(pcd=9.5, hole_d=2.2):
    r_pcd = pcd / 2.0
    r_hole = hole_d / 2.0
    flange_r = 12.0
    spigot_r = 8.15
    flange_h = 4.0
    total_h = 14.0
    cham = 0.35

    # Pour notch cut cleanly on -X away from Rod 1 (90°), Rod 2 (210°: x=-4.11, y=-2.375), Rod 3 (330°)
    # Place pour notch at +150°? Better: on -X with half_y=2.0 -> clears Rod 2 (-4.11, -2.375) since notch is at x=-5.8/-5.2, y in [-1.8, +1.8]!
    # Distance from Rod 2 (-4.114, -2.375, r=1.1) to (-5.2, -1.8): dx=-1.086, dy=+0.575 -> dist=1.23 -> 0.13mm? Too thin!
    # Put pour notch cleanly at 150 deg (exactly halfway between Rod 1 at 90 deg and Rod 2 at 210 deg!) or rotate rods [90, 210, 330] -> open gap is at 150, 270, 30 deg!
    # At 270 deg (-Y axis: x=0, y<0), Rod 2 is at (-4.11, -2.375) and Rod 3 is at (+4.11, -2.375) -> WIDE 6.03 mm open corridor right along -Y (x in [-2.0, +2.0], y down to -3.6)!
    # Or simpler: place pour notch along -X AFTER rotating rods to [0, 120, 240] (no, keep [90, 210, 330] and put a clean circular/notched contour along -Y)!
    def notched_bottom(r, notch_y, half_x, n_arc=56):
        # Cut rectangle into -Y edge up to y = notch_y (<0), x in [-half_x, +half_x]
        y_rim = -math.sqrt(r**2 - half_x**2)
        t_left = math.atan2(y_rim, -half_x)
        if t_left < 0:
            t_left += 2 * math.pi
        t_right = math.atan2(y_rim, +half_x)
        # CCW arc from t_right -> t_left (through +X, +Y, -X)
        pts = arc_pts(0, 0, r, t_right, t_left, n_arc)
        pts.append((-half_x, notch_y))
        pts.append((+half_x, notch_y))
        return pts

    flange_pts = notched_bottom(flange_r, notch_y=-5.4, half_x=2.2, n_arc=56)
    spigot_pts = notched_bottom(spigot_r, notch_y=-4.4, half_x=2.5, n_arc=56)
    spigot_top = notched_bottom(spigot_r - cham, notch_y=-4.4, half_x=2.5, n_arc=56)

    verts = []

    def add_ring(pts2d, z):
        s = len(verts)
        for x, y in pts2d:
            verts.append((x, y, z))
        return list(range(s, s + len(pts2d)))

    fl0, fl4 = add_ring(flange_pts, 0.0), add_ring(flange_pts, flange_h)
    s4, s13, s14 = add_ring(spigot_pts, flange_h), add_ring(spigot_pts, total_h - cham), add_ring(spigot_top, total_h)

    faces = []

    def strip(ra, rb, flip=False):
        m = len(ra)
        for k in range(m):
            kn = (k + 1) % m
            if not flip:
                faces.append((ra[k], ra[kn], rb[kn]))
                faces.append((ra[k], rb[kn], rb[k]))
            else:
                faces.append((ra[k], rb[kn], ra[kn]))
                faces.append((ra[k], rb[k], rb[kn]))

    strip(fl0, fl4, False)
    strip(s4, s13, False)
    strip(s13, s14, False)

    bot_holes = []
    top_holes = []
    for deg in [90.0, 210.0, 330.0]:
        rad = math.radians(deg)
        h_pts = circle_pts(r_pcd * math.cos(rad), r_pcd * math.sin(rad), r_hole, 40)
        h0, h14 = add_ring(h_pts, 0.0), add_ring(h_pts, total_h)
        strip(h0, h14, True)
        bot_holes.append((h_pts, h0))
        top_holes.append((h_pts, h14))

    bot_t = ear_clip_polygon_with_holes(flange_pts, fl0, bot_holes)
    faces.extend([(a, c, b) for a, b, c in bot_t])
    faces.extend(ear_clip_polygon_with_holes(flange_pts, fl4, [(spigot_pts, s4)]))
    faces.extend(ear_clip_polygon_with_holes(spigot_top, s14, top_holes))
    return verify_and_stats("m2_truss_top_epoxy_collar", verts, faces, expected_euler=-4)


def write_m2_spacer_svg(path):
    r_pcd = 4.75
    angles = [90.0, 210.0, 330.0]
    holes_11 = "".join(
        f'<circle cx="{22 + r_pcd*math.cos(math.radians(a)):.3f}" cy="{26 - r_pcd*math.sin(math.radians(a)):.3f}" r="1.10" fill="#ffffff" stroke="#0f172a" stroke-width="0.3"/>'
        for a in angles
    )
    holes_31 = "".join(
        f'<circle cx="{80 + r_pcd*3*math.cos(math.radians(a)):.3f}" cy="{35 - r_pcd*3*math.sin(math.radians(a)):.3f}" r="3.30" fill="#ffffff" stroke="#0f172a" stroke-width="0.35"/>'
        f'<circle cx="{80 + r_pcd*3*math.cos(math.radians(a)):.3f}" cy="{35 - r_pcd*3*math.sin(math.radians(a)):.3f}" r="7.50" fill="none" stroke="#d97706" stroke-width="0.25" stroke-dasharray="1.2,0.8"/>'
        for a in angles
    )
    svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="128mm" height="72mm" viewBox="0 0 128 72">
  <rect width="128" height="72" fill="#ffffff"/>
  <rect x="2" y="2" width="124" height="68" fill="none" stroke="#94a3b8" stroke-width="0.3"/>
  <text x="5" y="7" font-size="3.1" font-weight="bold" fill="#0f172a">3 × M2 TRUSS SPACER DISC — Ø15.5 × 2.0 mm (9.5 mm PCD · 3 × Ø2.2 Bores)</text>
  <text x="5" y="10.5" font-size="2.0" fill="#475569">Print at 100% scale (verify 20.0 mm bar). Fits AS/NZS 1477 15 mm Class 18 PVC (17.0 mm nom / 16.5 mm min ID).</text>

  <!-- 1:1 Template -->
  <text x="22" y="15" font-size="2.0" text-anchor="middle" font-weight="bold" fill="#0f172a">1:1 PRINT TEMPLATE</text>
  <circle cx="22" cy="26" r="8.5" fill="none" stroke="#dc2626" stroke-width="0.25" stroke-dasharray="1.4,0.9"/>
  <circle cx="22" cy="26" r="7.75" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.35"/>
  <circle cx="22" cy="26" r="4.75" fill="none" stroke="#0284c7" stroke-width="0.2" stroke-dasharray="1,0.8"/>
  {holes_11}
  <text x="22" y="38.5" font-size="1.8" text-anchor="middle" fill="#dc2626">Red dashed: Ø17.0 Pipe ID</text>

  <g transform="translate(12, 48)">
    <line x1="0" y1="0" x2="20" y2="0" stroke="#0f172a" stroke-width="0.4"/>
    <line x1="0" y1="-2" x2="0" y2="2" stroke="#0f172a" stroke-width="0.4"/>
    <line x1="20" y1="-2" x2="20" y2="2" stroke="#0f172a" stroke-width="0.4"/>
    <text x="10" y="4.2" font-size="2.0" text-anchor="middle" font-weight="bold" fill="#0f172a">20.0 mm SCALE CHECK</text>
  </g>

  <!-- 3:1 Dimensioned Detail -->
  <line x1="44" y1="12" x2="44" y2="67" stroke="#cbd5e1" stroke-width="0.25"/>
  <text x="80" y="15" font-size="2.1" text-anchor="middle" font-weight="bold" fill="#0f172a">3:1 DETAIL (GOLD = Ø5.0 mm M2 WASHERS)</text>
  <circle cx="80" cy="35" r="25.5" fill="none" stroke="#dc2626" stroke-width="0.28" stroke-dasharray="1.6,1"/>
  <circle cx="80" cy="35" r="23.25" fill="#e2e8f0" stroke="#0f172a" stroke-width="0.38"/>
  <circle cx="80" cy="35" r="14.25" fill="none" stroke="#0284c7" stroke-width="0.25" stroke-dasharray="1.4,0.8"/>
  {holes_31}
  <text x="80" y="18.2" font-size="1.8" text-anchor="middle" fill="#0f172a" font-weight="bold">Rod 1 (GND)</text>
  <text x="56" y="47" font-size="1.8" text-anchor="middle" fill="#2563eb" font-weight="bold">Rod 2 (ODD)</text>
  <text x="104" y="47" font-size="1.8" text-anchor="middle" fill="#059669" font-weight="bold">Rod 3 (EVEN)</text>
  <text x="80" y="65.5" font-size="2.0" text-anchor="middle" fill="#0284c7" font-weight="bold">Ø15.5 OD · 9.5 PCD · 8.23 mm C-to-C · 3.23 mm Washer-to-Washer Gap · 1.90 mm Rim</text>
</svg>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)


def write_m2_section_svg(path):
    sc = 3.4
    cx, cy = 102, 44
    r_pcd = 4.75
    rods = [
        (90.0, "Rod 1 (GND)", "#334155"),
        (210.0, "Rod 2 (ODD · A0)", "#2563eb"),
        (330.0, "Rod 3 (EVEN · A1)", "#059669"),
    ]
    pts = [(cx + r_pcd * sc * math.cos(math.radians(a)), cy - r_pcd * sc * math.sin(math.radians(a))) for a, _, _ in rods]
    tri_poly = " ".join(f"{x:.2f},{y:.2f}" for x, y in pts)
    rod_elems = []
    for (x, y), (_, lbl, col) in zip(pts, rods):
        rod_elems.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{2.5*sc:.2f}" fill="#fde68a" fill-opacity="0.6" stroke="#b45309" stroke-width="0.35"/>')
        rod_elems.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{2.0*sc:.2f}" fill="none" stroke="#92400e" stroke-width="0.25" stroke-dasharray="1,0.7"/>')
        rod_elems.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{1.0*sc:.2f}" fill="#d4a741" stroke="{col}" stroke-width="0.45"/>')

    # Open-air solder midpoints between Rod 1 & Rod 2 (ODD) and Rod 1 & Rod 3 (EVEN)
    m_odd = ((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2)
    m_evn = ((pts[0][0] + pts[2][0]) / 2, (pts[0][1] + pts[2][1]) / 2)

    svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="204mm" height="88mm" viewBox="0 0 204 88">
  <rect width="204" height="88" fill="#ffffff"/>
  <rect x="2" y="2" width="200" height="84" fill="none" stroke="#94a3b8" stroke-width="0.3"/>
  <text x="102" y="8" font-size="3.1" text-anchor="middle" font-weight="bold" fill="#0f172a">3 × M2 TRIANGULAR TRUSS — CENTERED VERTICAL REED &amp; RESISTOR SECTION (Ø17.0 ID PVC)</text>
  <circle cx="{cx}" cy="{cy}" r="{10.65*sc:.2f}" fill="#e2e8f0" stroke="#64748b" stroke-width="0.4"/>
  <circle cx="{cx}" cy="{cy}" r="{8.50*sc:.2f}" fill="#f8fafc" stroke="#0f172a" stroke-width="0.5"/>
  <circle cx="{cx}" cy="{cy}" r="{8.25*sc:.2f}" fill="none" stroke="#dc2626" stroke-width="0.25" stroke-dasharray="1.4,0.9"/>
  <circle cx="{cx}" cy="{cy}" r="{7.75*sc:.2f}" fill="none" stroke="#0284c7" stroke-width="0.3" stroke-dasharray="1.8,1"/>
  <circle cx="{cx}" cy="{cy}" r="{r_pcd*sc:.2f}" fill="none" stroke="#64748b" stroke-width="0.22" stroke-dasharray="1,1"/>
  <polygon points="{tri_poly}" fill="none" stroke="#cbd5e1" stroke-width="0.22"/>
  <circle cx="{cx}" cy="{cy}" r="{2.25*sc:.2f}" fill="#e0f2fe" fill-opacity="0.35" stroke="#0284c7" stroke-width="0.25" stroke-dasharray="1.0,0.7"/>
  {"".join(rod_elems)}
  <line x1="{cx}" y1="{cy}" x2="{pts[0][0]:.2f}" y2="{pts[0][1]:.2f}" stroke="#334155" stroke-width="0.65"/>
  <line x1="{cx}" y1="{cy}" x2="{pts[1][0]:.2f}" y2="{pts[1][1]:.2f}" stroke="#2563eb" stroke-width="0.55" stroke-dasharray="1.2,0.8"/>
  <line x1="{cx}" y1="{cy}" x2="{pts[2][0]:.2f}" y2="{pts[2][1]:.2f}" stroke="#059669" stroke-width="0.55" stroke-dasharray="1.2,0.8"/>
  <circle cx="{cx}" cy="{cy}" r="{1.15*sc:.2f}" fill="#38bdf8" fill-opacity="0.72" stroke="#0369a1" stroke-width="0.35"/>
  <circle cx="{cx}" cy="{cy}" r="{1.0*sc:.2f}" fill="#e0f2fe" stroke="#0f172a" stroke-width="0.3"/>
  <text x="12" y="24" font-size="2.3" font-weight="bold" fill="#0f172a">KEY CLEARANCES</text>
  <text x="12" y="30" font-size="2.0" fill="#334155">• 9.50 mm PCD (8.23 mm C-to-C)</text>
  <text x="12" y="35" font-size="2.0" fill="#334155">• Clear Central Core: Ø4.50 mm</text>
  <text x="12" y="40" font-size="2.0" fill="#0284c7">• Centered Reed/Res Gap: +1.10..1.25 mm</text>
  <text x="12" y="45" font-size="2.0" fill="#16a34a">• Pipe Clr: 2.50 mm (17.0 ID) / 2.00 (16.5)</text>
  <text x="12" y="50" font-size="2.0" fill="#0284c7">• Washer↔Washer Gap: 3.23 mm</text>
  <text x="12" y="55" font-size="2.0" fill="#d97706">• Res Nuts +17.2 mm Higher Y than Reed</text>
  <text x="148" y="24" font-size="2.3" font-weight="bold" fill="#0f172a">LEGEND</text>
  <text x="148" y="30" font-size="2.0" fill="#334155">• Top: Rod 1 (GND · Lower Nuts)</text>
  <text x="148" y="35" font-size="2.0" fill="#2563eb">• Bot-Left: Rod 2 (ODD · Higher Y)</text>
  <text x="148" y="40" font-size="2.0" fill="#059669">• Bot-Right: Rod 3 (EVEN · Higher Y)</text>
  <text x="148" y="45" font-size="2.0" fill="#0369a1">• Center (0,0): Vertical Reed + Res</text>
  <text x="148" y="50" font-size="2.0" fill="#b45309">• Gold: Ø5.0 mm M2 Washers</text>
  <text x="148" y="55" font-size="2.0" fill="#dc2626">• Red Dashed: Ø16.5 Min ID</text>
</svg>
"""
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg)


# ===========================================================================
# Main Generator Entrypoint
# ===========================================================================
def main():
    parts = [
        ("centering_washer_15.8mm.stl", "M4 Sensor Centering Washer 15.8x2.0mm", build_washer_mesh),
        ("soldering_pitch_jig_140mm.stl", "M4 Sensor Pitch & Hex-Flat Soldering Jig 140x28x12mm", build_soldering_jig_mesh),
        ("ip65_esp32_ads1115_tray.stl", "IP65 85x58mm ESP32+ADS1115 Carrier Tray 77x50x8.5mm", build_ip65_tray_mesh),
        ("pvc15_floor_stabilizer_foot.stl", "DN15 PVC Floor Stabilizer Foot 90x28mm", build_floor_foot_mesh),
        ("top_cap_epoxy_potting_collar.stl", "Top-Cap Drill Guide & Epoxy Potting Collar 24x14mm", build_potting_collar_mesh),
        ("m2_truss_spacer_disc_15.5mm.stl", "3xM2 Truss Spacer Disc 15.5x2.0mm 9.5mm PCD", build_m2_spacer_disc_mesh),
        ("m2_truss_top_epoxy_collar.stl", "3xM2 Top-Cap Drill & Epoxy Potting Collar 24x14mm", build_m2_top_epoxy_collar_mesh),
    ]

    mesh_audit = {}
    washer_outer = None
    for filename, header, builder in parts:
        verts, faces, stats = builder()
        if "outer_contour" in stats:
            washer_outer = stats.pop("outer_contour")
        out_path = os.path.join(OUT_DIR, filename)
        write_binary_stl(out_path, verts, faces, header)
        stats["bytes"] = os.path.getsize(out_path)
        mesh_audit[filename] = stats
        print(
            f"  OK {filename:<34} | V={stats['vertices']:<5} F={stats['faces']:<5} "
            f"Euler={stats['euler']:<3} bad={stats['bad_edges']} "
            f"BBox={stats['bbox_mm']} Vol={stats['volume_mm3']} mm3 ({stats['bytes']} B)"
        )

    write_washer_svg(os.path.join(OUT_DIR, "centering_washer_15.8mm.svg"), washer_outer)
    write_clearance_svg(os.path.join(OUT_DIR, "coupler_clearance_section.svg"))
    write_workshop_jigs_svg(os.path.join(OUT_DIR, "workshop_jigs_overview.svg"))
    write_m2_spacer_svg(os.path.join(OUT_DIR, "m2_truss_spacer_disc_15.5mm.svg"))
    write_m2_section_svg(os.path.join(OUT_DIR, "m2_truss_section.svg"))

    audit = {
        "printable_stls": mesh_audit,
        "washer_mesh": mesh_audit["centering_washer_15.8mm.stl"],
        "m2_spacer_mesh": mesh_audit["m2_truss_spacer_disc_15.5mm.stl"],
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
        "m2_truss_architecture": {
            "rods": "3 x M2 brass threaded rod (0.4 mm pitch), equilateral on 9.5 mm PCD (8.23 mm C-to-C)",
            "module_length_mm": 250.0,
            "default_modules": 4,
            "default_span_mm": 1000.0,
            "couplers": "M2 F-F round brass standoffs (Ø4.0 mm x 8-10 mm), 3 per 250 mm joint",
            "outer_envelope_mm": 14.50,
            "air_gaps_mm": {"washer_to_rod": 4.73, "washer_to_washer": 3.23, "coupler_to_coupler": 4.23},
            "node_pitch_mm": 25.0,
            "effective_resolution_mm": 12.5,
            "pullup_ohms": 10000,
            "filter_cap_nf": 100,
            "e24_values_ohms": [470, 1000, 1600, 2200, 3000, 3900, 5100, 6200, 7500, 9100, 11000, 13000, 16000, 20000, 27000, 36000, 51000, 75000, 120000, 240000],
            "min_adc_step_gap_10bit": 38,
            "max_source_impedance_kohm": 9.60,
            "thermal_expansion_anchor": "Top-anchored only; bottom floats on silicone/foam pad + silica gel desiccant pack",
        },
        "v2_architecture": {
            "controller": "ESP32 + ADS1115 (16-bit I2C @ 3.3 V, A0=SIG, A1=VDD software ratiometric)",
            "software": "Home Assistant via ESPHome (1 shared package + 3 per-tank configs)",
            "coupler": "Hex 7.0 mm AF (8.08 mm AC) DIN 6334 M4 brass + thin DIN 439 jam nuts",
            "reed_attachment": "Option 1: M4 brass solder tags clamped between twin DIN 439 jam nuts",
            "outer_shroud": "Omitted (sheltered/indoor/potable tanks; Ø90 mm floor stabilizer foot on 3.0 m)",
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
            "M2 3-Rod Truss: 14.50 mm outer washer envelope clears 17.0 mm ID by 2.50 mm (16.5 mm min ID by 2.00 mm); 3.23 mm washer-to-washer air gap removes all heat-shrink.",
            "M2 E24 LUT: 38-count min gap on 10-bit Nano ADC (Steps 19-20), 9.60 kOhm max source Z stabilized by 100 nF caps on A0/A1; interlacing prevents same-channel parallel collisions.",
            "M4 3-Tank Option Retained: water-sensor-cad.html and esphome/ configs remain intact alongside m2-truss-cad.html."
        ]
    }
    audit_path = os.path.join(OUT_DIR, "tolerance_audit.json")
    with open(audit_path, "w", encoding="utf-8") as f:
        json.dump(audit, f, indent=2)
    print(f"  OK SVGs + {audit_path}")


if __name__ == "__main__":
    main()

