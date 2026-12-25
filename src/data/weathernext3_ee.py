"""Google Earth Engine fetcher for Google DeepMind WeatherNext 3 (0.05 deg & 0.1 deg).

Fetches 21 February 2024 Bandung Basin ensemble quantiles from:
  1. `projects/gcp-public-data-weathernext/assets/weathernext_3_0_0_0p05deg`
     (0.05 deg / ~5.5 km station-head 2m temperature & 2m dew point: mean, p10..p90)
  2. `projects/gcp-public-data-weathernext/assets/weathernext_3_0_0_0p1deg`
     (0.10 deg / ~11 km gridded surface variables: precip, clouds, solar rad, 10m/100m wind)

Prerequisites:
  1. WeatherNext 3 access approved on your Google account.
  2. `pip install earthengine-api python-dotenv` inside `ai2les-rancaekek`.
  3. Run `earthengine authenticate --auth_mode=localhost` once and set `EE_PROJECT` in `.env`.
"""

from __future__ import annotations

import os
from pathlib import Path
import pandas as pd

ASSET_0P05 = "projects/gcp-public-data-weathernext/assets/weathernext_3_0_0_0p05deg"
ASSET_0P10 = "projects/gcp-public-data-weathernext/assets/weathernext_3_0_0_0p1deg"

RANCAEKEK_LON = 107.76
RANCAEKEK_LAT = -6.95


def fetch_weathernext3_cycles(
    ee_project: str | None = None,
    init_cycles: tuple[str, ...] = (
        "2024-02-21T00:00:00Z",
        "2024-02-21T03:00:00Z",
        "2024-02-21T06:00:00Z",
    ),
    max_forecast_hour: int = 14,
    lon: float = RANCAEKEK_LON,
    lat: float = RANCAEKEK_LAT,
    out_csv_dir: str | Path = "data/processed",
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Query WeatherNext 3 (0.05 deg & 0.1 deg) forecast cycles over Rancaekek on 21 Feb 2024."""
    import ee
    try:
        from dotenv import load_dotenv
        load_dotenv(Path(__file__).resolve().parents[2] / ".env")
    except ImportError:
        pass

    project = ee_project or os.environ.get("EE_PROJECT")
    if not project:
        raise ValueError("Set EE_PROJECT in `.env` or pass ee_project='<your-gcp-project>'.")
    ee.Initialize(project=project)

    pt = ee.Geometry.Point([lon, lat])
    out_dir = Path(out_csv_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    results = []
    for label, asset_id, scale_m in [
        ("weathernext3_0p05deg", ASSET_0P05, 5500),
        ("weathernext3_0p1deg", ASSET_0P10, 11000),
    ]:
        col = (
            ee.ImageCollection(asset_id)
            .filter(ee.Filter.inList("start_time", list(init_cycles)))
            .filter(ee.Filter.lte("forecast_hour", max_forecast_hour))
        )

        def _sample(img):
            vals = img.reduceRegion(reducer=ee.Reducer.first(), geometry=pt, scale=scale_m)
            return ee.Feature(
                None,
                vals.combine(
                    ee.Dictionary({
                        "start_time": img.get("start_time"),
                        "end_time": img.get("end_time"),
                        "forecast_hour": img.get("forecast_hour"),
                    }),
                    overwrite=True,
                ),
            )

        fc = col.map(_sample).getInfo()
        df = pd.DataFrame([f["properties"] for f in fc["features"]]).sort_values(
            ["start_time", "forecast_hour"]
        )
        csv_path = out_dir / f"{label}_rancaekek_20240221_cycles.csv"
        df.to_csv(csv_path, index=False)
        results.append(df)

    return results[0], results[1]


if __name__ == "__main__":
    df05, df10 = fetch_weathernext3_cycles()
    print(f"Fetched WeatherNext 3: 0.05deg ({len(df05)} rows), 0.10deg ({len(df10)} rows)")
