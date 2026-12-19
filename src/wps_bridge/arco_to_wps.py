"""Convert ARCO-ERA5 (or AI model 3D NetCDF/Zarr) directly to WRF WPS Intermediate files.

Bypasses GRIB/ungrib.exe cleanly using `pywinter`, producing `FILE:YYYY-MM-DD_HH`
ready for `metgrid.exe` and `real.exe` (including 37 pressure levels + 4 ECMWF soil layers).
"""

from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd
import xarray as xr
from pywinter import winter as pyw

G = 9.80665
SOIL_LEVELS_ERA5 = ["000007", "007028", "028100", "100289"]


def _rh_from_q_t_p(q: np.ndarray, t_k: np.ndarray, p_pa: np.ndarray) -> np.ndarray:
    """Compute relative humidity (%) from specific humidity (kg/kg), T (K), and P (Pa)."""
    # Bolton (1980) saturation vapor pressure over liquid water (Pa)
    t_c = t_k - 273.15
    es_pa = 611.2 * np.exp((17.67 * t_c) / (t_c + 243.5))
    q_safe = np.clip(q, 1e-8, 0.1)
    e_pa = (q_safe * p_pa) / (0.622 + 0.378 * q_safe)
    return np.clip(100.0 * e_pa / es_pa, 0.0, 100.0).astype(np.float32)


def _rh_from_t_td(t_k: np.ndarray, td_k: np.ndarray) -> np.ndarray:
    """Compute 2m relative humidity (%) from 2m temperature and dewpoint (K)."""
    t_c = t_k - 273.15
    td_c = td_k - 273.15
    es = np.exp((17.67 * t_c) / (t_c + 243.5))
    e = np.exp((17.67 * td_c) / (td_c + 243.5))
    return np.clip(100.0 * e / es, 0.0, 100.0).astype(np.float32)


def convert_arco_era5_to_wps(
    era5_nc: str | Path,
    out_dir: str | Path,
    prefix: str = "FILE",
) -> list[Path]:
    """Convert an ARCO-ERA5 NetCDF subset into hourly WPS Intermediate files."""
    out_path = Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    ds = xr.open_dataset(era5_nc)
    # Ensure ascending latitude & longitude to match pywinter Geo0 SWCORNER
    ds = ds.sortby("latitude").sortby("longitude")
    # Ensure descending pressure levels (1000 hPa -> 1 hPa)
    ds = ds.sortby("level", ascending=False)

    lats = ds["latitude"].values.astype(float)
    lons = ds["longitude"].values.astype(float)
    dlat = float(np.round(lats[1] - lats[0], 6))
    dlon = float(np.round(lons[1] - lons[0], 6))
    geoinfo = pyw.Geo0(float(lats[0]), float(lons[0]), dlat, dlon)

    plevs_pa = (ds["level"].values.astype(np.float64) * 100.0)
    p3d = plevs_pa[:, None, None]

    created: list[Path] = []
    for t_val in ds["time"].values:
        ts = pd.Timestamp(t_val)
        date_str = ts.strftime("%Y-%m-%d_%H")
        s = ds.sel(time=t_val)

        # 3D isobaric fields (level, lat, lon)
        tt_3d = s["temperature"].values.astype(np.float32)
        uu_3d = s["u_component_of_wind"].values.astype(np.float32)
        vv_3d = s["v_component_of_wind"].values.astype(np.float32)
        ght_3d = (s["geopotential"].values / G).astype(np.float32)
        q_3d = s["specific_humidity"].values.astype(np.float32)
        rh_3d = _rh_from_q_t_p(q_3d, tt_3d, p3d)

        # 2D surface fields (lat, lon)
        psfc = s["surface_pressure"].values.astype(np.float32)
        pmsl = s["mean_sea_level_pressure"].values.astype(np.float32)
        t2m = s["2m_temperature"].values.astype(np.float32)
        td2m = s["2m_dewpoint_temperature"].values.astype(np.float32)
        rh2m = _rh_from_t_td(t2m, td2m)
        u10m = s["10m_u_component_of_wind"].values.astype(np.float32)
        v10m = s["10m_v_component_of_wind"].values.astype(np.float32)
        skint = s["skin_temperature"].values.astype(np.float32)
        soilhgt = (s["geopotential_at_surface"].values / G).astype(np.float32)
        lsm = np.clip(s["land_sea_mask"].values, 0.0, 1.0).astype(np.float32)

        # Fill land NaNs in SST with SKINTEMP so coastal interpolation never sees NaN
        sst_raw = s["sea_surface_temperature"].values.astype(np.float32)
        sst = np.where(np.isfinite(sst_raw), sst_raw, skint).astype(np.float32)

        zeros = np.zeros_like(t2m, dtype=np.float32)

        # 4-layer ECMWF soil temperature (K) & volumetric soil moisture (m3/m3)
        st_stack = np.stack([
            np.where(np.isfinite(s[f"soil_temperature_level_{k}"].values), s[f"soil_temperature_level_{k}"].values, skint)
            for k in (1, 2, 3, 4)
        ], axis=0).astype(np.float32)

        sm_stack = np.stack([
            np.clip(
                np.where(np.isfinite(s[f"volumetric_soil_water_layer_{k}"].values), s[f"volumetric_soil_water_layer_{k}"].values, 0.25),
                0.0,
                1.0,
            )
            for k in (1, 2, 3, 4)
        ], axis=0).astype(np.float32)

        varias = [
            pyw.V3dp("TT", tt_3d, plevs_pa),
            pyw.V3dp("UU", uu_3d, plevs_pa),
            pyw.V3dp("VV", vv_3d, plevs_pa),
            pyw.V3dp("RH", rh_3d, plevs_pa),
            pyw.V3dp("GHT", ght_3d, plevs_pa),
            pyw.V2d("TT", t2m),
            pyw.V2d("RH", rh2m),
            pyw.V2d("UU", u10m),
            pyw.V2d("VV", v10m),
            pyw.V2d("PSFC", psfc),
            pyw.V2d("PMSL", pmsl),
            pyw.V2d("SKINTEMP", skint),
            pyw.V2d("SST", sst),
            pyw.V2d("LANDSEA", lsm),
            pyw.V2d("SOILHGT", soilhgt),
            pyw.V2d("SEAICE", zeros),
            pyw.V2d("SNOW", zeros),
            pyw.Vsl("ST", st_stack, SOIL_LEVELS_ERA5),
            pyw.Vsl("SM", sm_stack, SOIL_LEVELS_ERA5),
        ]

        pyw.cinter(prefix, date_str, geoinfo, varias, rout=str(out_path))
        created.append(out_path / f"{prefix}:{date_str}")

    return created


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Convert ARCO-ERA5 NetCDF to WPS Intermediate files.")
    parser.add_argument("--era5-nc", default="data/processed/era5_20240221_westjava.nc")
    parser.add_argument("--out-dir", required=True)
    parser.add_argument("--prefix", default="FILE")
    args = parser.parse_args()
    files = convert_arco_era5_to_wps(args.era5_nc, args.out_dir, prefix=args.prefix)
    print(f"Created {len(files)} WPS Intermediate files in {args.out_dir}:")
    print("  first:", files[0].name, "| last:", files[-1].name)
