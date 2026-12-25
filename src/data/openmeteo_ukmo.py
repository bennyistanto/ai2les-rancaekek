"""Open-Meteo Historical Forecast API fetcher for UK Met Office 10 km Global Deterministic.

Fetches `ukmo_global_deterministic_10km` (and optional multi-model cross-check)
over Rancaekek (`-6.95 S, 107.76 E`) on 21 February 2024 for independent non-ECMWF
deterministic NWP verification alongside ARCO-ERA5, WeatherNext 3 (0.05 deg), and WRF.
"""

from __future__ import annotations

import json
import urllib.request
from pathlib import Path
import pandas as pd


def fetch_ukmo_10km_rancaekek(
    lat: float = -6.95,
    lon: float = 107.76,
    date: str = "2024-02-21",
    out_csv: str | Path = "data/processed/ukmo_10km_rancaekek_20240221.csv",
) -> pd.DataFrame:
    hourly_vars = ",".join([
        "temperature_2m",
        "dew_point_2m",
        "relative_humidity_2m",
        "precipitation",
        "cape",
        "cloud_cover",
        "cloud_cover_low",
        "cloud_cover_mid",
        "cloud_cover_high",
        "shortwave_radiation",
        "pressure_msl",
        "surface_pressure",
        "wind_speed_10m",
        "wind_direction_10m",
        "wind_gusts_10m",
    ])
    url = (
        f"https://historical-forecast-api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        f"&start_date={date}&end_date={date}"
        f"&hourly={hourly_vars}"
        f"&models=ukmo_global_deterministic_10km"
        f"&timezone=UTC"
    )
    with urllib.request.urlopen(url, timeout=20) as r:
        payload = json.loads(r.read().decode())
    df = pd.DataFrame(payload["hourly"])
    df.attrs["elevation_m"] = payload.get("elevation")
    out_path = Path(out_csv)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(out_path, index=False)
    return df


if __name__ == "__main__":
    repo = Path(__file__).resolve().parents[2]
    df = fetch_ukmo_10km_rancaekek(out_csv=repo / "data/processed/ukmo_10km_rancaekek_20240221.csv")
    print(f"UKMO 10 km elevation={df.attrs.get('elevation_m')} m | rows={len(df)}")
    cols = ["time", "temperature_2m", "dew_point_2m", "cape", "precipitation", "cloud_cover", "wind_speed_10m", "wind_gusts_10m"]
    print(df[cols].iloc[:15].to_string(index=False))
