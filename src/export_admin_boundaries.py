"""Clip BIG Indonesia standardized Kecamatan & Kabupaten boundaries to Bandung Basin d05 3D domain.

Reads GeoParquet directly from:
  C:/Users/benny/OneDrive/Documents/Github/idn-bnd/big/standardized/
and writes compact web-ready 3D-draped boundary lines + Kecamatan labels + POIs to:
  dashboard/src/data/admin_boundaries.json
"""

from __future__ import annotations

import json
from pathlib import Path
import numpy as np
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import box, LineString, MultiLineString, Polygon, MultiPolygon

REPO = Path("/mnt/c/Users/benny/OneDrive/Documents/Github/ai2les-rancaekek")
BIG_DIR = Path("/mnt/c/Users/benny/OneDrive/Documents/Github/idn-bnd/big/standardized")
TERRAIN_JSON = REPO / "dashboard/src/data/basin_terrain.json"
OUT_JSON = REPO / "dashboard/src/data/admin_boundaries.json"


def _extract_lines(geom):
    """Extract list of 2D coordinate rings/lines from Polygon/MultiPolygon/LineString."""
    lines = []
    if geom is None or geom.is_empty:
        return lines
    if isinstance(geom, Polygon):
        lines.append(list(geom.exterior.coords))
        for r in geom.interiors:
            lines.append(list(r.coords))
    elif isinstance(geom, MultiPolygon):
        for p in geom.geoms:
            lines.extend(_extract_lines(p))
    elif isinstance(geom, LineString):
        lines.append(list(geom.coords))
    elif isinstance(geom, MultiLineString):
        for ls in geom.geoms:
            lines.append(list(ls.coords))
    elif hasattr(geom, "geoms"):
        for g in geom.geoms:
            lines.extend(_extract_lines(g))
    return lines


def _densify_and_project(coords, lon_min, lon_max, lat_min, lat_max, x_min, x_max, y_min, y_max, max_seg_km=0.35):
    """Project lon/lat polyline into basin_terrain (x_km, y_km) and densify long segments so lines hug hills."""
    def to_xy(lon, lat):
        x = x_min + ((lon - lon_min) / (lon_max - lon_min)) * (x_max - x_min)
        y = y_min + ((lat - lat_min) / (lat_max - lat_min)) * (y_max - y_min)
        return x, y

    pts = []
    for k in range(len(coords)):
        x1, y1 = to_xy(coords[k][0], coords[k][1])
        if k == 0:
            pts.append([round(x1, 2), round(y1, 2)])
        else:
            x0, y0 = pts[-1]
            dist = float(np.hypot(x1 - x0, y1 - y0))
            if dist > max_seg_km:
                n_sub = int(np.ceil(dist / max_seg_km))
                for s in range(1, n_sub):
                    f = s / n_sub
                    pts.append([round(x0 + (x1 - x0) * f, 2), round(y0 + (y1 - y0) * f, 2)])
            if dist > 0.04:
                pts.append([round(x1, 2), round(y1, 2)])
    return pts


def _load_filtered_geoms(parquet_path: Path, name_col: str, parent_col: str, lon_min: float, lon_max: float, lat_min: float, lat_max: float):
    # Step 1: fast metadata + bbox scan without loading 600 MB of WKB
    meta_tbl = pq.read_table(parquet_path, columns=[name_col, parent_col, "geometry_bbox"])
    bboxes = meta_tbl["geometry_bbox"].to_pylist()
    keep_idx = []
    for i, bb in enumerate(bboxes):
        if bb is None:
            continue
        if bb["xmax"] >= lon_min and bb["xmin"] <= lon_max and bb["ymax"] >= lat_min and bb["ymin"] <= lat_max:
            keep_idx.append(i)
    print(f"{parquet_path.name}: {len(keep_idx)} features overlap domain bbox")

    # Step 2: read full table filtered by matched names via pyarrow predicate pushdown
    names = sorted({meta_tbl[name_col][i].as_py() for i in keep_idx if meta_tbl[name_col][i].as_py()})
    parents = sorted({meta_tbl[parent_col][i].as_py() for i in keep_idx if meta_tbl[parent_col][i].as_py()})
    tbl = pq.read_table(
        parquet_path,
        columns=[name_col, parent_col, "geometry"],
        filters=[(parent_col, "in", parents), (name_col, "in", names)],
    )
    clip_box = box(lon_min, lat_min, lon_max, lat_max)
    results = []
    for i in range(tbl.num_rows):
        nm = tbl[name_col][i].as_py()
        pr = tbl[parent_col][i].as_py()
        geom = wkb.loads(tbl["geometry"][i].as_py())
        if not geom.intersects(clip_box):
            continue
        clipped = geom.intersection(clip_box)
        if clipped.is_empty:
            continue
        results.append((nm, pr, clipped))
    return results


def main():
    terrain = json.loads(TERRAIN_JSON.read_text())
    lat_min, lat_max = terrain["lat_bounds"]
    lon_min, lon_max = terrain["lon_bounds"]
    x_min, x_max = terrain["x_min"], terrain["x_max"]
    y_min, y_max = terrain["y_min"], terrain["y_max"]

    def to_xy(lon, lat):
        x = x_min + ((lon - lon_min) / (lon_max - lon_min)) * (x_max - x_min)
        y = y_min + ((lat - lat_min) / (lat_max - lat_min)) * (y_max - y_min)
        return round(float(x), 2), round(float(y), 2)

    # 1. Kecamatan boundaries & interior labels
    kec_rows = _load_filtered_geoms(
        BIG_DIR / "bataswilayah_kecamatan_20260601_std.parquet",
        "a3name", "a2name", lon_min, lon_max, lat_min, lat_max
    )
    kec_lines = []
    kec_labels = []
    for nm, pr, clipped in kec_rows:
        simp = clipped.simplify(0.00065, preserve_topology=True)
        for coords in _extract_lines(simp):
            pts = _densify_and_project(coords, lon_min, lon_max, lat_min, lat_max, x_min, x_max, y_min, y_max)
            if len(pts) >= 3:
                kec_lines.append(pts)
        # Keep label only if polygon occupies meaningful visible area inside domain
        area_km2 = clipped.area * (111.0 ** 2)
        if area_km2 >= 5.5:
            rp = clipped.representative_point()
            lx, ly = to_xy(rp.x, rp.y)
            # Keep slightly away from outer cube frame edge
            if abs(lx) <= 9.6 and abs(ly) <= 8.2:
                kec_labels.append({
                    "name": nm,
                    "kab": pr,
                    "x": lx,
                    "y": ly,
                    "area_km2": round(area_km2, 1),
                })

    # 2. Kabupaten/Kota borders (thick bolder line separating Kab. Bandung vs Kab. Sumedang!)
    kab_rows = _load_filtered_geoms(
        BIG_DIR / "bataswilayah_kabkota_20260601_std.parquet",
        "a2name", "a1name", lon_min, lon_max, lat_min, lat_max
    )
    kab_lines = []
    for nm, pr, clipped in kab_rows:
        simp = clipped.simplify(0.00065, preserve_topology=True)
        for coords in _extract_lines(simp):
            pts = _densify_and_project(coords, lon_min, lon_max, lat_min, lat_max, x_min, x_max, y_min, y_max)
            if len(pts) >= 3:
                kab_lines.append(pts)

    # 3. Curated Points of Interest (POIs) in East Bandung Basin
    poi_specs = [
        ("PT Kahatex (Rancaekek)", "factory", -6.961347, 107.7926873),
        ("Stasiun Rancaekek", "poi", -6.956, 107.760),
        ("UNPAD / Jatinangor", "poi", -6.926, 107.774),
        ("Tol Cileunyi", "poi", -6.942, 107.743),
        ("Mt. Manglayang (1,818 m)", "peak", -6.878, 107.744),
        ("Mt. Geulis (1,280 m)", "peak", -6.935, 107.798),
        ("Cicalengka", "poi", -6.985, 107.835),
    ]
    pois = []
    for name, kind, la, lo in poi_specs:
        if lat_min <= la <= lat_max and lon_min <= lo <= lon_max:
            px, py = to_xy(lo, la)
            pois.append({"name": name, "kind": kind, "x": px, "y": py, "lat": la, "lon": lo})

    # 4. Observed ITB Field Survey Damage Track (25 Feb 2024, NW -> SE, ~516 m wide)
    obs_specs = [
        ("Desa Sayang / Cintamulya (Observed Start)", -6.9425, 107.7680),
        ("Cintamulya Corridor", -6.9475, 107.7775),
        ("PT. Gistex / North Rancaekek", -6.9540, 107.7860),
        ("PT. Kahatex (Verified Footage)", -6.961347, 107.7926873),
        ("Blue-Dome Mosque (Jl. Raya Rancaekek)", -6.965022, 107.805603),
        ("Borma Toserba Rancaekek (Observed End)", -6.966028, 107.808984),
    ]
    observed_itb_track = {
        "source": "ITB Lab Meteorologi Terapan (25 Feb 2024) + Geolocated Footage",
        "width_km": 0.52,
        "direction": "NW to SE (~15 km/h)",
        "points": [
            {"name": nm, "lat": la, "lon": lo, "x": to_xy(lo, la)[0], "y": to_xy(lo, la)[1]}
            for nm, la, lo in obs_specs
        ],
    }

    payload = {
        "source": "BIG Indonesia Standardized Boundaries (2026-06-01)",
        "kab_lines": kab_lines,
        "kec_lines": kec_lines,
        "kec_labels": kec_labels,
        "pois": pois,
        "observed_itb_track": observed_itb_track,
    }
    OUT_JSON.write_text(json.dumps(payload, separators=(",", ":")))
    print(f"Wrote {OUT_JSON.name} ({OUT_JSON.stat().st_size/1024:.1f} KB): {len(kab_lines)} kab lines, {len(kec_lines)} kec lines, {len(kec_labels)} kec labels, {len(pois)} POIs")
    print("Kecamatan labels:", [f"{k['name']} ({k['kab']})" for k in kec_labels])


if __name__ == "__main__":
    main()
