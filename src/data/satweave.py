"""Fetcher for Google DeepMind SatWeave (30-min, 0.1 deg 17-band geostationary Zarr v3)."""

from __future__ import annotations

from pathlib import Path
from typing import Sequence
import xarray as xr

from src.config import (
    SATWEAVE_ZARR,
    SIM_END_UTC,
    SIM_START_UTC,
    WEST_JAVA_BBOX,
    BoundingBox,
)

DEFAULT_SATWEAVE_BANDS = (
    "mosaic_470_nm",    # Blue Vis
    "mosaic_509_nm",    # Green Vis
    "mosaic_640_nm",    # Red Vis
    "mosaic_863_nm",    # Veggie NIR
    "mosaic_6200_nm",   # Upper-level WV (6.2 um)
    "mosaic_6900_nm",   # Mid-level WV (6.9 um)
    "mosaic_7330_nm",   # Lower-level WV (7.3 um)
    "mosaic_10400_nm",  # Clean LW IR window (10.4 um)
    "mosaic_12400_nm",  # Dirty LW IR window (12.4 um)
)


def fetch_satweave(
    start_utc: str = SIM_START_UTC,
    end_utc: str = SIM_END_UTC,
    bbox: BoundingBox = WEST_JAVA_BBOX,
    bands: Sequence[str] = DEFAULT_SATWEAVE_BANDS,
    out_nc: str | Path | None = None,
) -> xr.Dataset:
    """Slice 30-min SatWeave bands over bbox (normalizing latitude ascending)."""
    ds = xr.open_zarr(SATWEAVE_ZARR, storage_options={"token": "anon"})
    ds = ds[list(bands)]

    # SatWeave latitude is descending (+90 -> -90); slice appropriately then sort ascending
    if ds.latitude.values[0] > ds.latitude.values[-1]:
        lat_slice = slice(bbox.lat_max, bbox.lat_min)
    else:
        lat_slice = slice(bbox.lat_min, bbox.lat_max)

    sub = ds.sel(
        time=slice(start_utc, end_utc),
        latitude=lat_slice,
        longitude=slice(bbox.lon_min, bbox.lon_max),
    ).sortby("latitude").load()

    # Derived convective overshooting-top diagnostic: BTD(6.2 um - 10.4 um)
    if "mosaic_6200_nm" in sub and "mosaic_10400_nm" in sub:
        sub["btd_wv_ir"] = sub["mosaic_6200_nm"] - sub["mosaic_10400_nm"]
        sub["btd_wv_ir"].attrs = {
            "long_name": "Water Vapor minus Clean IR Brightness Temperature Difference (6.2 - 10.4 um)",
            "units": "K",
            "note": "Values >= 0 K indicate strong stratospheric penetration / overshooting tops.",
        }

    if out_nc is not None:
        out_path = Path(out_nc)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        sub.to_netcdf(out_path)

    return sub


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Fetch SatWeave 21 Feb 2024 West Java subset.")
    parser.add_argument("--out", default="data/processed/satweave_20240221_westjava.nc")
    args = parser.parse_args()
    ds = fetch_satweave(out_nc=args.out)
    print(ds)
    print(f"Saved SatWeave subset to {args.out}")
