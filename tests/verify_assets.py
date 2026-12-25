#!/usr/bin/env python3
"""
Python Asset, Binary STL Manifold, SVG XML, and 3-Tank ESPHome <-> CAD Parity Verifier (v4.0).
Verifies ALL 6 exported watertight binary STLs:
  - 2x 3xM2 Genus-3 STLs (m2_truss_spacer_disc_15.5mm.stl, m2_truss_top_epoxy_collar.stl)
  - 2x Shared DN15/IP65 STLs (ip65_esp32_ads1115_tray.stl, pvc15_floor_stabilizer_foot.stl)
  - 2x Hardened 12-Part Tall 9-Deck Build Plate STLs (tall9deck_dn50_plate.stl, tall9deck_dn40_plate.stl)
Plus M2 SVGs, tolerance_audit.json, and 3-tank dual-channel ESPHome YAML parity!
"""

import json
import os
import re
import struct
import xml.etree.ElementTree as ET
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORTS = os.path.join(ROOT, "exports")
ESPHOME = os.path.join(ROOT, "esphome")


def verify_stl_file(filename, expected_euler, expected_bbox=None, tol=0.6):
    path = os.path.join(EXPORTS, filename)
    assert os.path.exists(path), f"Missing STL: {filename}"
    with open(path, "rb") as f:
        hdr = f.read(80)
        assert len(hdr) == 80
        tri_count = struct.unpack("<I", f.read(4))[0]
        assert tri_count > 100, f"{filename}: too few triangles ({tri_count})"

        v_map = {}
        verts = []
        faces = []
        for _ in range(tri_count):
            d = struct.unpack("<12fH", f.read(50))
            pts = [(d[3], d[4], d[5]), (d[6], d[7], d[8]), (d[9], d[10], d[11])]
            tri = []
            for p in pts:
                key = (round(p[0], 4), round(p[1], 4), round(p[2], 4))
                idx = v_map.get(key)
                if idx is None:
                    idx = len(verts)
                    v_map[key] = idx
                    verts.append(p)
                tri.append(idx)
            faces.append(tuple(tri))

    assert os.path.getsize(path) == 84 + tri_count * 50, f"{filename}: byte size mismatch"

    vol = 0.0
    ec = Counter()
    for a, b, c in faces:
        p0, p1, p2 = verts[a], verts[b], verts[c]
        vol += (
            p0[0] * (p1[1] * p2[2] - p1[2] * p2[1])
            + p0[1] * (p1[2] * p2[0] - p1[0] * p2[2])
            + p0[2] * (p1[0] * p2[1] - p1[1] * p2[0])
        ) / 6.0
        ec[(a, b)] += 1
        ec[(b, c)] += 1
        ec[(c, a)] += 1

    bad = sum(1 for (u, v), cnt in ec.items() if cnt != 1 or ec.get((v, u), 0) != 1)
    euler = len(verts) - (len(ec) // 2) + len(faces)
    xs = [v[0] for v in verts]
    ys = [v[1] for v in verts]
    zs = [v[2] for v in verts]
    bbox = [max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs)]

    assert bad == 0, f"{filename}: NOT manifold (bad_edges={bad})"
    assert euler == expected_euler, f"{filename}: Euler={euler} != {expected_euler}"
    assert vol > 0, f"{filename}: non-positive signed volume ({vol})"
    assert abs(min(zs)) < 0.01, f"{filename}: not resting flat on z=0 (min_z={min(zs)})"
    if expected_bbox is not None:
        for dim_i, (got, exp) in enumerate(zip(bbox, expected_bbox)):
            assert abs(got - exp) <= tol, f"{filename}: axis {dim_i} bbox {got:.3f} != {exp:.3f}"

    print(f"  PASS  STL {filename:<34} | F={tri_count:<6} Euler={euler:<5} Vol={vol/1000:.2f} cm3")


def verify_svgs():
    svg_files = [
        "m2_truss_spacer_disc_15.5mm.svg",
        "m2_truss_section.svg",
    ]
    for fn in svg_files:
        path = os.path.join(EXPORTS, fn)
        assert os.path.exists(path), f"Missing SVG: {fn}"
        tree = ET.parse(path)
        assert tree.getroot().tag.endswith("svg"), f"Invalid SVG root in {fn}"
        print(f"  PASS  SVG {fn}")


def verify_esphome_parity():
    audit_path = os.path.join(EXPORTS, "tolerance_audit.json")
    with open(audit_path, "r", encoding="utf-8") as f:
        audit = json.load(f)

    tanks = {t["name"]: t for t in audit["v4_m2_nylon_architecture"]["tanks"]}
    file_map = {
        "tank_1_2m.yaml": "1.2m",
        "tank_2m.yaml": "2.0m",
        "tank_3m.yaml": "3.0m",
    }
    for fn, tk_name in file_map.items():
        tk = tanks[tk_name]
        text = open(os.path.join(ESPHOME, fn), "r", encoding="utf-8").read()
        checks = [
            ("pair_count", str(tk["pair_count"])),
            ("pitch_mm", f'{tk["pitch_mm"]:.1f}'),
            ("first_node_mm", f'{tk["first_node_mm"]:.1f}'),
            ("rod_len_mm", f'{tk["rod_len_mm"]:.1f}'),
            ("e24_ohms_csv", ", ".join(str(v) for v in tk["e24_ohms"])),
        ]
        for key, val in checks:
            m = re.search(rf'^\s*{key}:\s*"{re.escape(val)}"', text, flags=re.M)
            assert m, f"esphome/{fn}: missing or mismatched {key}: {val}"
        print(f"  PASS  ESPHome parity esphome/{fn} ({tk['nodes']} reeds, {tk['pair_count']} pairs @ {tk['pitch_mm']} mm)")

    common = open(os.path.join(ESPHOME, "water_tank_common.yaml"), "r", encoding="utf-8").read()
    assert "A0_GND" in common and "A1_GND" in common and "A2_GND" in common, "Missing dual-channel + VDD ref ADS1115 channels"
    assert "gain: 6.144" in common, "Expected gain: 6.144 to support both 3.3 V and external 5.0 V supply"
    assert "stuck_reed_fault" in common, "Missing stuck_reed_fault diagnostic binary sensor"
    assert "restore_value: yes" in common, "Missing persistent last_valid_height_mm"
    print("  PASS  ESPHome 3xM2 dual-channel common package & tolerance_audit.json v4.0 parity")


def main():
    print("Running Python STL Manifold (6 STLs), SVG & 3-Tank ESPHome Parity Verification...\n")
    # 3xM2 & Shared DN15/IP65 STLs (4 STLs)
    verify_stl_file("m2_truss_spacer_disc_15.5mm.stl", -4, [15.5, 15.5, 2.0])
    verify_stl_file("m2_truss_top_epoxy_collar.stl", -4, [24.0, 23.8, 14.0])
    verify_stl_file("ip65_esp32_ads1115_tray.stl", 0, [77.0, 50.0, 8.5])
    verify_stl_file("pvc15_floor_stabilizer_foot.stl", 0, [89.64, 89.64, 28.0])
    # Hardened 12-Part Tall 9-Deck Build Plate STLs (2 Plates)
    verify_stl_file("tall9deck_dn50_plate.stl", -224)
    verify_stl_file("tall9deck_dn40_plate.stl", -170)
    # Tank-Top Adjustable Stand & Nano Cavity STLs (3 STLs)
    verify_stl_file("dn25_roof_flange.stl", -8, [92.0, 92.0, 30.0])
    verify_stl_file("dn25_cap_gland_boss.stl", 0, [40.0, 40.0, 10.0])
    verify_stl_file("mcu_sled_dn50.stl", -8, [44.0, 102.0, 2.8])

    verify_svgs()
    verify_esphome_parity()
    print("\nAll Python v4.1 asset, manifold (9 STLs) & ESPHome parity checks PASSED!")


if __name__ == "__main__":
    main()
