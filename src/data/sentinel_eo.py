"""Fetch 10 m Sentinel-2 L2A pre/post imagery over Rancaekek from public Element84 Earth Search STAC.

Uses Cloud-Optimized GeoTIFFs (COGs) on AWS Open Data (no authentication required)
to read only the tight Rancaekek-Jatinangor-Cicalengka window via windowed rasterio reads.
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import rasterio
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds
import requests

STAC_SEARCH_URL = "https://earth-search.aws.element84.com/v1/search"
# Tight Rancaekek - Jatinangor - Cicalengka corridor [lon_min, lat_min, lon_max, lat_max]
RANCAEKEK_BBOX = [107.68, -7.01, 107.84, -6.89]


def search_sentinel2(
    date_range: str,
    bbox: list[float] = RANCAEKEK_BBOX,
    max_cloud: float = 70.0,
    limit: int = 12,
) -> list[dict]:
    """Search public Sentinel-2 L2A COGs covering Rancaekek."""
    payload = {
        "collections": ["sentinel-2-l2a"],
        "bbox": bbox,
        "datetime": date_range,
        "limit": limit,
        "query": {"eo:cloud_cover": {"lt": max_cloud}},
    }
    resp = requests.post(STAC_SEARCH_URL, json=payload, timeout=30)
    resp.raise_for_status()
    feats = resp.json().get("features", [])
    feats.sort(key=lambda f: f["properties"].get("eo:cloud_cover", 100.0))
    return feats


def read_s2_window(
    item: dict,
    bands: tuple[str, ...] = ("red", "green", "blue", "nir", "scl"),
    bbox: list[float] = RANCAEKEK_BBOX,
) -> dict[str, np.ndarray]:
    """Read windowed 10 m/20 m Sentinel-2 bands over bbox directly from AWS COG."""
    out: dict[str, np.ndarray] = {}
    ref_shape = None
    ref_transform = None
    ref_crs = None

    for b in bands:
        href = item["assets"][b]["href"]
        with rasterio.open(href) as src:
            b_utm = transform_bounds("EPSG:4326", src.crs, *bbox)
            win = from_bounds(*b_utm, transform=src.transform)
            if ref_shape is None:
                arr = src.read(1, window=win)
                ref_shape = arr.shape
                ref_transform = src.window_transform(win)
                ref_crs = src.crs
            else:
                arr = src.read(
                    1,
                    window=win,
                    out_shape=ref_shape,
                    resampling=rasterio.enums.Resampling.nearest if b == "scl" else rasterio.enums.Resampling.bilinear,
                )
            out[b] = arr

    out["_meta"] = {
        "id": item["id"],
        "datetime": item["properties"]["datetime"],
        "cloud_cover": item["properties"].get("eo:cloud_cover"),
        "crs": str(ref_crs),
        "transform": list(ref_transform)[:6],
        "shape": ref_shape,
        "bbox": bbox,
    }
    return out


if __name__ == "__main__":
    pre = search_sentinel2("2023-12-01T00:00:00Z/2024-02-20T23:59:59Z", max_cloud=60.0)
    post = search_sentinel2("2024-02-22T00:00:00Z/2024-04-30T23:59:59Z", max_cloud=60.0)
    print(f"Pre-event S2 scenes ({len(pre)}):")
    for f in pre[:5]:
        print(" ", f["id"], f["properties"]["datetime"], "cloud%=", f["properties"].get("eo:cloud_cover"))
    print(f"Post-event S2 scenes ({len(post)}):")
    for f in post[:5]:
        print(" ", f["id"], f["properties"]["datetime"], "cloud%=", f["properties"].get("eo:cloud_cover"))
