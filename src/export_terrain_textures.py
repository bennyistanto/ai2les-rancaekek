"""Generate high-resolution (1400x1200) 10 m ESA WorldCover + 30 m GLO-30 Hillshade textures for the 3D terrain mesh.

Outputs crisp JPEG textures into `dashboard/src/data/`:
  - `terrain_ctrl.jpg`      : Real 10 m ESA WorldCover (factories, sawah, mountain forest, water) + 30 m hillshade
  - `terrain_nofactory.jpg` : Counterfactual with East Bandung factory belt converted to irrigated rice paddies
"""

from __future__ import annotations

import json
from pathlib import Path
import numpy as np
from PIL import Image
import rasterio
from rasterio.enums import Resampling
from rasterio.windows import from_bounds

REPO = Path("/mnt/c/Users/benny/OneDrive/Documents/Github/ai2les-rancaekek")
TERRAIN_JSON = REPO / "dashboard/src/data/basin_terrain.json"
WC_TIF = REPO / "data/processed/bandung_worldcover_10m.tif"
DEM_TIF = REPO / "data/processed/bandung_glo30_30m.tif"
OUT_DIR = REPO / "dashboard/src/data"

# Crisp editorial Swiss cartographic palette for ESA WorldCover 10 m classes
WC_PALETTE = {
    10: (46, 94, 58),    # Tree cover (volcanic mountain forest)
    20: (88, 122, 68),   # Shrubland
    30: (116, 146, 82),  # Grassland
    40: (146, 170, 86),  # Cropland / irrigated rice paddies (sawah)
    50: (196, 76, 58),   # Built-up / corrugated metal factories & urban
    60: (176, 162, 138), # Bare / sparse vegetation
    80: (52, 118, 172),  # Permanent water / rivers
    90: (86, 138, 120),  # Herbaceous wetland
}


def compute_hillshade(dem: np.ndarray, dx_m: float = 16.0, az_deg: float = 315.0, alt_deg: float = 42.0) -> np.ndarray:
    gy, gx = np.gradient(dem.astype(np.float32), dx_m)
    slope = np.arctan(np.hypot(gx, gy) * 1.45)  # slight relief boost for 3D clarity
    aspect = np.arctan2(-gx, gy)
    az = np.deg2rad(az_deg)
    alt = np.deg2rad(alt_deg)
    hs = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
    return np.clip(hs, 0.25, 1.0)


def render_texture(wc: np.ndarray, hs: np.ndarray, dem: np.ndarray, out_path: Path):
    h, w = wc.shape
    rgb = np.full((h, w, 3), (120, 142, 86), dtype=np.float32)
    for code, col in WC_PALETTE.items():
        mask = wc == code
        if np.any(mask):
            rgb[mask] = col

    # Subtle elevation brightness + crisp 30 m directional hillshade
    elev_lift = 0.88 + 0.20 * np.clip((dem - 650.0) / 1150.0, 0.0, 1.0)
    shade = (0.58 + 0.56 * hs) * elev_lift
    rgb = np.clip(rgb * shade[..., None], 0, 255).astype(np.uint8)
    Image.fromarray(rgb, mode="RGB").save(out_path, format="JPEG", quality=91, optimize=True)
    print(f"Wrote {out_path.name} ({out_path.stat().st_size / 1024:.1f} KB, {w}x{h})")


def main():
    terrain = json.loads(TERRAIN_JSON.read_text())
    lat_min, lat_max = terrain["lat_bounds"]
    lon_min, lon_max = terrain["lon_bounds"]
    out_w, out_h = 1400, 1200

    with rasterio.open(WC_TIF) as src:
        win = from_bounds(lon_min, lat_min, lon_max, lat_max, src.transform)
        wc = src.read(1, window=win, out_shape=(out_h, out_w), resampling=Resampling.nearest)

    with rasterio.open(DEM_TIF) as src:
        win = from_bounds(lon_min, lat_min, lon_max, lat_max, src.transform)
        dem = src.read(1, window=win, out_shape=(out_h, out_w), resampling=Resampling.bilinear)

    hs = compute_hillshade(dem, dx_m=17.0)

    # 1. Real World (with 10 m factories & urban)
    render_texture(wc, hs, dem, OUT_DIR / "terrain_ctrl.jpg")

    # 2. Counterfactual: Replace Rancaekek-East Bandung built-up pixels with irrigated rice paddies (class 40)
    wc_nf = wc.copy()
    lats = np.linspace(lat_max, lat_min, out_h)[:, None]
    lons = np.linspace(lon_min, lon_max, out_w)[None, :]
    valley_mask = (lats >= -7.02) & (lats <= -6.89) & (lons >= 107.68) & (lons <= 107.85) & (dem <= 850.0)
    wc_nf[valley_mask & (wc_nf == 50)] = 40
    render_texture(wc_nf, hs, dem, OUT_DIR / "terrain_nofactory.jpg")


if __name__ == "__main__":
    main()
