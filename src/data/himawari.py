"""Fetchers for Himawari-9 AHI on AWS Open Data (s3://noaa-himawari9/).

Primary Phase 1 interface:
  fetch_himawari_isatss() — Fetches & stitches pre-calibrated NetCDF-4 ISatSS tiles
  (T046 + T047 covering Bandung Basin / West Java) for 500 m Band 3 Visible (C03)
  and 2 km Band 13 Clean IR (C13), attaching 2D geodetic lat/lon coordinates.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Iterable, Sequence

import netCDF4 as nc4
import numpy as np
import pandas as pd
import s3fs
import xarray as xr
from pyproj import CRS, Transformer

HIMAWARI_BUCKET = "noaa-himawari9"
BANDUNG_ISATSS_TILES = ("T046", "T047")

DEFAULT_SLOTS_UTC = (
    "0730", "0740", "0750",
    "0800", "0810", "0820", "0830", "0840", "0850",
    "0900", "0910", "0920", "0930",
)


def fetch_himawari_isatss(
    band: str = "C13",
    date_path: str = "2024/02/21",
    slots_utc: Sequence[str] = DEFAULT_SLOTS_UTC,
    tiles: Sequence[str] = BANDUNG_ISATSS_TILES,
    x_bounds_urad: tuple[float, float] = (-97000.0, -90000.0),
    y_bounds_urad: tuple[float, float] = (-24000.0, -17500.0),
    out_nc: str | Path | None = None,
) -> xr.Dataset:
    """Download, stitch, crop, and geolocate Himawari-9 ISatSS tiles over Bandung Basin."""
    s3 = s3fs.S3FileSystem(anon=True)
    keys_by_slot: dict[str, list[str]] = {}
    for slot in slots_utc:
        prefix = f"{HIMAWARI_BUCKET}/AHI-L2-FLDK-ISatSS/{date_path}/{slot}/"
        all_files = s3.ls(prefix)
        keys_by_slot[slot] = sorted([
            f for f in all_files
            if f"M1{band}-" in f and any(f"-{t}_" in f for t in tiles)
        ])

    all_keys = [k for slot in slots_utc for k in keys_by_slot[slot]]

    def _dl(key: str) -> tuple[str, bytes]:
        with s3.open(key, "rb") as f:
            return key, f.read()

    with ThreadPoolExecutor(max_workers=16) as ex:
        blob_map = dict(ex.map(_dl, all_keys))

    slices = []
    times = []
    pattrs = None
    date_iso = date_path.replace("/", "-")

    for idx, slot in enumerate(slots_utc):
        tile_ds = []
        for j, key in enumerate(keys_by_slot[slot]):
            ds_nc = nc4.Dataset(f"{band}_{idx}_{j}", mode="r", memory=blob_map[key])
            d = xr.open_dataset(xr.backends.NetCDF4DataStore(ds_nc))
            if pattrs is None:
                pattrs = dict(d["fixedgrid_projection"].attrs)
            y_slice = (
                slice(y_bounds_urad[1], y_bounds_urad[0])
                if float(d["y"][0]) > float(d["y"][-1])
                else slice(y_bounds_urad[0], y_bounds_urad[1])
            )
            sub = d[["Sectorized_CMI"]].sel(
                x=slice(x_bounds_urad[0], x_bounds_urad[1]),
                y=y_slice,
            ).load()
            d.close()
            if sub.sizes["x"] > 0 and sub.sizes["y"] > 0:
                tile_ds.append(sub)

        if tile_ds:
            stitched = xr.concat(tile_ds, dim="x").sortby("x").sortby("y")
            slices.append(stitched["Sectorized_CMI"].astype(np.float32))
            times.append(pd.Timestamp(f"{date_iso} {slot[:2]}:{slot[2:]}:00"))

    da = xr.concat(slices, dim="time").assign_coords(time=times)
    da.encoding.clear()

    h = float(pattrs["perspective_point_height"])
    lon0 = float(pattrs["longitude_of_projection_origin"])
    a = float(pattrs["semi_major"])
    b = float(pattrs["semi_minor"])
    sweep = pattrs.get("sweep_angle_axis", "y")
    geos_crs = CRS.from_proj4(f"+proj=geos +h={h} +lon_0={lon0} +a={a} +b={b} +sweep={sweep} +units=m")
    to_ll = Transformer.from_crs(geos_crs, "EPSG:4326", always_xy=True)

    xx, yy = np.meshgrid(da["x"].values * 1e-6 * h, da["y"].values * 1e-6 * h)
    lon2d, lat2d = to_ll.transform(xx, yy)

    out_ds = xr.Dataset(
        data_vars={"cmi": da},
        coords={
            "time": da["time"],
            "y": da["y"],
            "x": da["x"],
            "latitude": (("y", "x"), lat2d.astype(np.float32)),
            "longitude": (("y", "x"), lon2d.astype(np.float32)),
        },
        attrs={
            "source": f"s3://noaa-himawari9/AHI-L2-FLDK-ISatSS/ ({band}, tiles {','.join(tiles)})",
            "band": band,
            "perspective_point_height": h,
            "longitude_of_projection_origin": lon0,
        },
    )

    if out_nc is not None:
        out_path = Path(out_nc)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_ds.to_netcdf(out_path)

    return out_ds


if __name__ == "__main__":
    fetch_himawari_isatss("C13", out_nc="data/processed/himawari9_b13_2km_20240221.nc")
    fetch_himawari_isatss("C03", out_nc="data/processed/himawari9_b03_500m_20240221.nc")
