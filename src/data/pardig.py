"""Fetcher for Google DeepMind PARDIG-NRT (15-min, 0.1 deg precipitation Zarr v3)."""

from __future__ import annotations

from pathlib import Path
import xarray as xr

from src.config import (
    PARDIG_NRT_ZARR,
    SIM_END_UTC,
    SIM_START_UTC,
    WEST_JAVA_BBOX,
    BoundingBox,
)


def fetch_pardig_nrt(
    start_utc: str = SIM_START_UTC,
    end_utc: str = SIM_END_UTC,
    bbox: BoundingBox = WEST_JAVA_BBOX,
    out_nc: str | Path | None = None,
) -> xr.Dataset:
    """Slice 15-min PARDIG-NRT precipitation over bbox and convert m/h -> mm/h."""
    ds = xr.open_zarr(PARDIG_NRT_ZARR, storage_options={"token": "anon"})

    # Ensure ascending latitude before slicing
    if ds.latitude.values[0] > ds.latitude.values[-1]:
        ds = ds.sortby("latitude")

    sub = ds.sel(
        time=slice(start_utc, end_utc),
        latitude=slice(bbox.lat_min, bbox.lat_max),
        longitude=slice(bbox.lon_min, bbox.lon_max),
    ).load()

    # Convert m h^-1 -> mm h^-1
    sub["precip_mm_h"] = sub["precipitation"] * 1000.0
    sub["precip_mm_h"].attrs = {
        "long_name": "PARDIG-NRT Instantaneous Precipitation Rate",
        "units": "mm h-1",
        "source": PARDIG_NRT_ZARR,
    }

    if out_nc is not None:
        out_path = Path(out_nc)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        sub.to_netcdf(out_path)

    return sub


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Fetch PARDIG-NRT 21 Feb 2024 West Java subset.")
    parser.add_argument("--out", default="data/processed/pardig_nrt_20240221_westjava.nc")
    args = parser.parse_args()
    ds = fetch_pardig_nrt(out_nc=args.out)
    print(ds)
    print(f"Saved PARDIG-NRT subset to {args.out}")
