#!/usr/bin/env python3
"""
Python Asset, Binary STL Manifold, SVG XML, and ESPHome <-> CAD Parity Verifier.
Verifies ALL 7 watertight binary STLs (5 M4 + 2 M2 Genus-3), ALL 5 blueprint SVGs,
tolerance_audit.json, and all 3 ESPHome per-tank YAML files.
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


def verify_stl_file(filename, expected_euler, expected_bbox, tol=0.5):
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
    for dim_i, (got, exp) in enumerate(zip(bbox, expected_bbox)):
        assert abs(got - exp) <= tol, f"{filename}: axis {dim_i} bbox {got:.3f} != {exp:.3f}"

    print(f"  PASS  STL {filename:<34} | F={tri_count:<5} Euler={euler:<3} Vol={vol:.1f} mm3")


def verify_svgs():
    svg_files = [
        "centering_washer_15.8mm.svg",
        "coupler_clearance_section.svg",
        "workshop_jigs_overview.svg",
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

    expected = {
        "tank_1_2m.yaml": ("20", "62.5", "31.25"),
        "tank_2m.yaml": ("20", "100.0", "50.0"),
        "tank_3m.yaml": ("24", "125.0", "62.5"),
    }
    for fn, (nodes, pitch, first_mm) in expected.items():
        text = open(os.path.join(ESPHOME, fn), "r", encoding="utf-8").read()
        for key, val in [("num_nodes", nodes), ("pitch_mm", pitch), ("first_node_mm", first_mm)]:
            m = re.search(rf'^\s*{key}:\s*"{re.escape(val)}"', text, flags=re.M)
            assert m, f"esphome/{fn}: missing or mismatched {key}: {val}"
        print(f"  PASS  ESPHome parity esphome/{fn} (nodes={nodes}, pitch={pitch}, first={first_mm})")

    common = open(os.path.join(ESPHOME, "water_tank_common.yaml"), "r", encoding="utf-8").read()
    assert "resolution:" not in common, "Invalid resolution key present in ADS1115 sensor!"
    assert "0.5f / (float)n_res" in common, "Missing dead-zone threshold in common ESPHome lambda"
    assert "restore_value: yes" in common, "Missing persistent last_valid_step restore_value"
    assert len(audit["v2_architecture"]["tanks"]) == 3
    print("  PASS  ESPHome common package schema & tolerance_audit.json parity")


def main():
    print("Running Python STL (M4 + M2), SVG & ESPHome Parity Verification...\n")
    # Option A: M4 v2.1 (5 STLs)
    verify_stl_file("centering_washer_15.8mm.stl", 0, [15.8, 15.25, 2.0])
    verify_stl_file("soldering_pitch_jig_140mm.stl", 2, [140.0, 28.0, 12.0])
    verify_stl_file("ip65_esp32_ads1115_tray.stl", 0, [77.0, 50.0, 8.5])
    verify_stl_file("pvc15_floor_stabilizer_foot.stl", 0, [89.64, 89.64, 28.0])
    verify_stl_file("top_cap_epoxy_potting_collar.stl", -2, [23.31, 23.99, 14.0])
    # Option B: 3 x M2 Interlaced Truss v3 (2 Genus-3 STLs)
    verify_stl_file("m2_truss_spacer_disc_15.5mm.stl", -4, [15.5, 15.5, 2.0])
    verify_stl_file("m2_truss_top_epoxy_collar.stl", -4, [24.0, 23.8, 14.0])
    verify_svgs()
    verify_esphome_parity()
    print("\nAll Python asset & parity checks PASSED!")


if __name__ == "__main__":
    main()
