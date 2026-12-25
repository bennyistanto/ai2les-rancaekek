"""Fetch 10 m Sentinel-1 RTC (Radiometrically Terrain-Corrected) SAR from Microsoft Planetary Computer.

Uses public anonymous SAS token signing (no credentials required) to read matching-orbit
pre-event vs. post-event VV/VH C-band backscatter over Rancaekek-Jatinangor-Cicalengka.
"""

from __future__ import annotations

import numpy as np
import rasterio
from rasterio.warp import calculate_default_transform, reproject, transform_bounds, Resampling
from rasterio.windows import from_bounds
import requests

PC_STAC_URL = "https://planetarycomputer.microsoft.com/api/stac/v1/search"
PC_SAS_URL = "https://planetarycomputer.microsoft.com/api/sas/v1/token/sentinel-1-rtc"

# Seamless Rancaekek-Jatinangor-Cicalengka corridor (covers full ITB damage swath through Borma Rancaekek)
RANCAEKEK_SAR_BBOX = [107.68, -7.00, 107.82, -6.895]


def get_pc_sas_token() -> str:
    resp = requests.get(PC_SAS_URL, timeout=30)
    resp.raise_for_status()
    return resp.json()["token"]


def search_s1_rtc(
    date_range: str,
    bbox: list[float] = RANCAEKEK_SAR_BBOX,
    rel_orbit: int | None = None,
    limit: int = 20,
) -> list[dict]:
    payload: dict = {
        "collections": ["sentinel-1-rtc"],
        "bbox": bbox,
        "datetime": date_range,
        "limit": limit,
    }
    if rel_orbit is not None:
        payload["query"] = {"sat:relative_orbit": {"eq": rel_orbit}}
    resp = requests.post(PC_STAC_URL, json=payload, timeout=30)
    resp.raise_for_status()
    feats = resp.json().get("features", [])
    feats.sort(key=lambda f: f["properties"]["datetime"])
    return feats


def read_s1_rtc_wgs84(
    item: dict,
    sas_token: str,
    pol: str = "vv",
    bbox: list[float] = RANCAEKEK_SAR_BBOX,
) -> tuple[np.ndarray, tuple[float, float, float, float]]:
    """Read windowed 10 m Sentinel-1 RTC linear gamma0, convert to dB, and reproject to WGS84."""
    href = item["assets"][pol]["href"]
    sep = "&" if "?" in href else "?"
    signed_url = f"{href}{sep}{sas_token}"

    with rasterio.open(signed_url) as src:
        b_utm = transform_bounds("EPSG:4326", src.crs, *bbox)
        win = from_bounds(*b_utm, transform=src.transform)
        arr = src.read(1, window=win).astype(np.float32)
        src_tf = src.window_transform(win)
        src_crs = src.crs

    # Convert linear gamma0 -> dB cleanly
    arr = np.where((arr > 1e-6) & np.isfinite(arr), 10.0 * np.log10(arr), np.nan).astype(np.float32)

    h, w = arr.shape
    dst_crs = "EPSG:4326"
    dst_tf, dw, dh = calculate_default_transform(
        src_crs, dst_crs, w, h, *rasterio.transform.array_bounds(h, w, src_tf)
    )
    dst = np.full((dh, dw), np.nan, dtype=np.float32)
    reproject(
        arr, dst,
        src_transform=src_tf, src_crs=src_crs,
        dst_transform=dst_tf, dst_crs=dst_crs,
        resampling=Resampling.bilinear,
        src_nodata=np.nan, dst_nodata=np.nan,
    )
    bounds = rasterio.transform.array_bounds(dh, dw, dst_tf)  # (left, bottom, right, top)
    return dst, bounds
