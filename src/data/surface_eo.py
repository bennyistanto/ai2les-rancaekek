"""Fetch 30 m Copernicus GLO-30 DEM and 10 m ESA WorldCover 2021 for Bandung Basin.

Both datasets are public on AWS Open Data (no credentials required):
- s3://copernicus-dem-30m/
- s3://esa-worldcover/v200/2021/map/
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import rasterio
from rasterio.merge import merge
import s3fs

# Bandung Basin spans lat [-7.5, -6.5], lon [107.1, 108.3]
# Copernicus 1x1 deg tiles: S07/S08 x E107/E108
COPERNICUS_TILES = ("S07_00_E107_00", "S07_00_E108_00", "S08_00_E107_00", "S08_00_E108_00")

# ESA WorldCover 3x3 deg tiles: S09E105 (covers -9..-6, 105..108) and S09E108 (covers -9..-6, 108..111)
WORLDCOVER_TILES = ("S09E105", "S09E108")


def fetch_copernicus_glo30(
    out_dir: str | Path = "data/raw/dem_glo30",
    mosaic_out: str | Path = "data/processed/bandung_glo30_30m.tif",
    bounds: tuple[float, float, float, float] = (107.0, -7.6, 108.5, -6.3),
) -> Path:
    """Download Copernicus GLO-30 30m DEM tiles and crop mosaic to Bandung Basin."""
    s3 = s3fs.S3FileSystem(anon=True)
    raw_dir = Path(out_dir)
    raw_dir.mkdir(parents=True, exist_ok=True)
    local_tifs = []

    for tag in COPERNICUS_TILES:
        stem = f"Copernicus_DSM_COG_10_{tag}_DEM"
        key = f"copernicus-dem-30m/{stem}/{stem}.tif"
        dst = raw_dir / f"{stem}.tif"
        if not dst.exists():
            print(f"Downloading {key} ...", flush=True)
            s3.get(key, str(dst))
        local_tifs.append(dst)

    srcs = [rasterio.open(p) for p in local_tifs]
    mosaic, out_trans = merge(srcs, bounds=bounds)
    meta = srcs[0].meta.copy()
    for s in srcs:
        s.close()

    meta.update(
        driver="GTiff",
        height=mosaic.shape[1],
        width=mosaic.shape[2],
        transform=out_trans,
        compress="deflate",
    )
    out_path = Path(mosaic_out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with rasterio.open(out_path, "w", **meta) as dst:
        dst.write(mosaic)
    print(f"Saved GLO-30 30m mosaic: {out_path} shape={mosaic.shape} min/max={np.nanmin(mosaic):.1f}/{np.nanmax(mosaic):.1f} m", flush=True)
    return out_path


def fetch_esa_worldcover(
    out_dir: str | Path = "data/raw/esa_worldcover",
    mosaic_out: str | Path = "data/processed/bandung_worldcover_10m.tif",
    bounds: tuple[float, float, float, float] = (107.0, -7.6, 108.5, -6.3),
) -> Path:
    """Download ESA WorldCover 2021 10m tiles and crop mosaic to Bandung Basin."""
    s3 = s3fs.S3FileSystem(anon=True)
    raw_dir = Path(out_dir)
    raw_dir.mkdir(parents=True, exist_ok=True)
    local_tifs = []

    for tag in WORLDCOVER_TILES:
        fname = f"ESA_WorldCover_10m_2021_v200_{tag}_Map.tif"
        key = f"esa-worldcover/v200/2021/map/{fname}"
        dst = raw_dir / fname
        if not dst.exists():
            print(f"Downloading {key} ...", flush=True)
            s3.get(key, str(dst))
        local_tifs.append(dst)

    srcs = [rasterio.open(p) for p in local_tifs]
    mosaic, out_trans = merge(srcs, bounds=bounds)
    meta = srcs[0].meta.copy()
    for s in srcs:
        s.close()

    meta.update(
        driver="GTiff",
        height=mosaic.shape[1],
        width=mosaic.shape[2],
        transform=out_trans,
        compress="deflate",
    )
    out_path = Path(mosaic_out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with rasterio.open(out_path, "w", **meta) as dst:
        dst.write(mosaic)
    vals, cnts = np.unique(mosaic, return_counts=True)
    print(f"Saved ESA WorldCover 10m mosaic: {out_path} shape={mosaic.shape} classes={dict(zip(vals.tolist(), cnts.tolist()))}", flush=True)
    return out_path


if __name__ == "__main__":
    fetch_copernicus_glo30()
    fetch_esa_worldcover()
