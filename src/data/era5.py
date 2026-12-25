"""ERA5 data fetchers for the 21 February 2024 Rancaekek Tornado.

Supports two backends:
1. fetch_arco_era5(): Fast public GCS Zarr v3 (Google Cloud ARCO-ERA5, 37 pressure
   levels + surface + 4 soil layers, 0.25 deg hourly) — ideal for Python recon,
   CM1 soundings, and pywinter -> WPS Intermediate conversion.
2. download_era5_cds(): Copernicus CDS API (GRIB for direct WPS ungrib.exe or NetCDF).
"""

from __future__ import annotations

from pathlib import Path
from typing import Iterable, Sequence

import xarray as xr

ARCO_ERA5_ZARR = "gs://gcp-public-data-arco-era5/ar/full_37-1h-0p25deg-chunk-1.zarr-v3"

# Generous bounding box [North, West, South, East] covering WRF d01 (9 km) + buffer
WRF_D01_ERA5_AREA = [0.0, 100.0, -14.0, 116.0]

ARCO_DEFAULT_VARS = [
    "geopotential",
    "temperature",
    "specific_humidity",
    "u_component_of_wind",
    "v_component_of_wind",
    "vertical_velocity",
    "2m_temperature",
    "2m_dewpoint_temperature",
    "10m_u_component_of_wind",
    "10m_v_component_of_wind",
    "surface_pressure",
    "mean_sea_level_pressure",
    "geopotential_at_surface",
    "skin_temperature",
    "sea_surface_temperature",
    "land_sea_mask",
    "total_column_water_vapour",
    "convective_available_potential_energy",
    "convective_inhibition",
    "total_precipitation",
    "soil_temperature_level_1",
    "soil_temperature_level_2",
    "soil_temperature_level_3",
    "soil_temperature_level_4",
    "volumetric_soil_water_layer_1",
    "volumetric_soil_water_layer_2",
    "volumetric_soil_water_layer_3",
    "volumetric_soil_water_layer_4",
]

ERA5_PRESSURE_LEVELS = [
    "1", "2", "3", "5", "7", "10", "20", "30", "50", "70",
    "100", "125", "150", "175", "200", "225", "250", "300", "350",
    "400", "450", "500", "550", "600", "650", "700", "750", "775",
    "800", "825", "850", "875", "900", "925", "950", "975", "1000",
]


def fetch_arco_era5(
    out_nc: str | Path = "data/processed/era5_20240221_westjava.nc",
    start_utc: str = "2024-02-21T00:00:00",
    end_utc: str = "2024-02-21T12:00:00",
    area: Sequence[float] = WRF_D01_ERA5_AREA,
    variables: Sequence[str] = ARCO_DEFAULT_VARS,
) -> xr.Dataset:
    """Slice 37-level + surface ERA5 from public GCS ARCO-ERA5 Zarr v3."""
    north, west, south, east = area
    ds = xr.open_zarr(ARCO_ERA5_ZARR, storage_options={"token": "anon"})
    present = [v for v in variables if v in ds.data_vars]

    lat_slice = slice(north, south) if ds.latitude.values[0] > ds.latitude.values[-1] else slice(south, north)
    sub = ds[present].sel(
        time=slice(start_utc, end_utc),
        latitude=lat_slice,
        longitude=slice(west, east),
    ).sortby("latitude").load()

    out_path = Path(out_nc)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sub.to_netcdf(out_path)
    return sub


def download_era5_cds(
    out_dir: str | Path,
    year: str = "2024",
    month: str = "02",
    days: Sequence[str] = ("21",),
    times: Iterable[str] = tuple(f"{h:02d}:00" for h in range(0, 13)),
    area: Sequence[float] = WRF_D01_ERA5_AREA,
    data_format: str = "grib",
) -> tuple[Path, Path]:
    """Download ERA5 pressure-level and single-level files from Copernicus CDS."""
    import cdsapi

    out_path = Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    ext = "nc" if data_format == "netcdf" else "grib"
    day_tag = "-".join(days)

    pl_target = out_path / f"era5_pl_{year}{month}{day_tag}.{ext}"
    sl_target = out_path / f"era5_sl_{year}{month}{day_tag}.{ext}"

    client = cdsapi.Client()

    if not pl_target.exists():
        client.retrieve(
            "reanalysis-era5-pressure-levels",
            {
                "product_type": ["reanalysis"],
                "variable": [
                    "geopotential", "relative_humidity", "specific_humidity",
                    "temperature", "u_component_of_wind", "v_component_of_wind",
                    "vertical_velocity",
                ],
                "year": [year],
                "month": [month],
                "day": list(days),
                "time": list(times),
                "pressure_level": ERA5_PRESSURE_LEVELS,
                "data_format": data_format,
                "area": list(area),
            },
            str(pl_target),
        )

    if not sl_target.exists():
        client.retrieve(
            "reanalysis-era5-single-levels",
            {
                "product_type": ["reanalysis"],
                "variable": [
                    "10m_u_component_of_wind", "10m_v_component_of_wind",
                    "2m_dewpoint_temperature", "2m_temperature",
                    "geopotential", "land_sea_mask", "mean_sea_level_pressure",
                    "sea_ice_cover", "sea_surface_temperature", "skin_temperature",
                    "snow_depth", "surface_pressure",
                    "soil_temperature_level_1", "soil_temperature_level_2",
                    "soil_temperature_level_3", "soil_temperature_level_4",
                    "volumetric_soil_water_layer_1", "volumetric_soil_water_layer_2",
                    "volumetric_soil_water_layer_3", "volumetric_soil_water_layer_4",
                ],
                "year": [year],
                "month": [month],
                "day": list(days),
                "time": list(times),
                "data_format": data_format,
                "area": list(area),
            },
            str(sl_target),
        )

    return pl_target, sl_target


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Fetch ERA5 for 21 Feb 2024 Rancaekek case.")
    parser.add_argument("--source", choices=["arco", "cds"], default="arco")
    parser.add_argument("--out", default="data/processed/era5_20240221_westjava.nc")
    parser.add_argument("--cds-format", choices=["netcdf", "grib"], default="grib")
    args = parser.parse_args()
    if args.source == "arco":
        ds = fetch_arco_era5(out_nc=args.out)
        print("Saved ARCO-ERA5 subset:", args.out, dict(ds.sizes))
    else:
        pl, sl = download_era5_cds(args.out, data_format=args.cds_format)
        print(f"Downloaded CDS ERA5:\n  PL: {pl}\n  SL: {sl}")
