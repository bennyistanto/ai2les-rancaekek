"""Stage 3 High-Resolution Surface Surgery for WRF geo_em.d0*.nc files.

Upgrades default ~900 m GMTED2010 terrain and ~1 km MODIS land use inside
sub-kilometer WRF domains (d04 333 m, d05 111 m) with:
  1. 30 m Copernicus GLO-30 DEM (area-aggregated onto each WRF cell, with
     smooth boundary blending into parent terrain along the outer 6 grid rows/cols).
  2. 10 m ESA WorldCover 2021 mapped to WRF MODIS 21-class fractional LANDUSEF
     and dominant LU_INDEX (exposing Rancaekek's industrial/built-up corridor vs.
     surrounding flooded paddy / cropland and volcanic forest).

Also supports Stage 5 causal counterfactual modes:
  - mode='ctrl'        : True high-res 30 m DEM + 10 m WorldCover
  - mode='nofactory'   : Replaces Rancaekek industrial built-up with cropland (sawah)
  - mode='flatcaldera' : Damps eastern caldera relief above 675 m by 50%
"""

from __future__ import annotations

from pathlib import Path
import shutil
import netCDF4 as nc4
import numpy as np
import rasterio

# ESA WorldCover 2021 class -> WRF MODIS 21-class (1-based index)
ESA_TO_MODIS = {
    10: 2,   # Tree cover -> Evergreen Broadleaf Forest
    20: 7,   # Shrubland -> Open Shrublands
    30: 10,  # Grassland -> Grasslands
    40: 12,  # Cropland / paddy (sawah) -> Croplands
    50: 13,  # Built-up / industrial -> Urban and Built-Up
    60: 16,  # Bare / sparse -> Barren or Sparsely Vegetated
    80: 21,  # Permanent water -> Lakes (inland)
    90: 11,  # Herbaceous wetland -> Permanent Wetlands
    95: 11,  # Mangroves -> Permanent Wetlands
}


def _cell_bounds_indices(coord_2d: np.ndarray, origin: float, step: float, n_max: int) -> tuple[np.ndarray, np.ndarray]:
    """Compute half-cell [start, end) raster index ranges for each WRF cell."""
    # Estimate cell half-width in degrees from grid spacing
    d_lat_or_lon = abs(float(np.nanmedian(np.diff(coord_2d, axis=0 if step < 0 else 1))))
    if d_lat_or_lon < 1e-6:
        d_lat_or_lon = abs(float(np.nanmedian(np.diff(coord_2d, axis=1 if step < 0 else 0))))
    half = 0.5 * d_lat_or_lon

    if step > 0:
        i0 = np.floor((coord_2d - half - origin) / step).astype(np.int64)
        i1 = np.ceil((coord_2d + half - origin) / step).astype(np.int64)
    else:
        i0 = np.floor((coord_2d + half - origin) / step).astype(np.int64)
        i1 = np.ceil((coord_2d - half - origin) / step).astype(np.int64)

    i0 = np.clip(i0, 0, n_max - 1)
    i1 = np.clip(np.maximum(i1, i0 + 1), 1, n_max)
    return i0, i1


def inject_highres_surface(
    geo_in: str | Path,
    geo_out: str | Path,
    dem_tif: str | Path,
    lc_tif: str | Path,
    mode: str = "ctrl",
    blend_width: int = 6,
    urban_thresh: float = 0.25,
    max_slope: float | None = 0.28,
) -> dict[str, float]:
    """Inject 30 m GLO-30 DEM and 10 m ESA WorldCover into a copy of geo_em.*.nc."""
    geo_in = Path(geo_in)
    geo_out = Path(geo_out)
    geo_out.parent.mkdir(parents=True, exist_ok=True)
    if geo_in.resolve() != geo_out.resolve():
        shutil.copy2(geo_in, geo_out)

    with nc4.Dataset(str(geo_out), "r+") as nc:
        lats = np.array(nc.variables["XLAT_M"][0], dtype=np.float64)
        lons = np.array(nc.variables["XLONG_M"][0], dtype=np.float64)
        hgt_orig = np.array(nc.variables["HGT_M"][0], dtype=np.float32)
        landmask = np.array(nc.variables["LANDMASK"][0], dtype=np.float32)
        lu_orig = np.array(nc.variables["LU_INDEX"][0], dtype=np.float32)
        luf_orig = np.array(nc.variables["LANDUSEF"][0], dtype=np.float32)
        ny, nx = lats.shape
        n_cat = luf_orig.shape[0]

        # ------------------------------------------------------------------
        # 1. 30 m Copernicus GLO-30 DEM -> HGT_M (cell area-mean)
        # ------------------------------------------------------------------
        with rasterio.open(dem_tif) as src:
            dem = src.read(1).astype(np.float32)
            t = src.transform
            dem_h, dem_w = dem.shape
            r0, r1 = _cell_bounds_indices(lats, t.f, t.e, dem_h)
            c0, c1 = _cell_bounds_indices(lons, t.c, t.a, dem_w)

        hgt_new = hgt_orig.copy()
        for j in range(ny):
            for i in range(nx):
                if landmask[j, i] > 0.5:
                    patch = dem[r0[j, i]:r1[j, i], c0[j, i]:c1[j, i]]
                    valid = patch[np.isfinite(patch)]
                    if valid.size > 0:
                        hgt_new[j, i] = max(0.0, float(valid.mean()))

        if mode == "flatcaldera":
            # Damp relief above Bandung Basin floor (675 m) by 50%
            basin_floor = 675.0
            hgt_new = np.where(
                hgt_new > basin_floor,
                basin_floor + 0.5 * (hgt_new - basin_floor),
                hgt_new,
            ).astype(np.float32)

        # Smoothly blend outer `blend_width` border cells toward original parent terrain
        if blend_width > 0:
            jj = np.minimum(np.arange(ny), ny - 1 - np.arange(ny))[:, None]
            ii = np.minimum(np.arange(nx), nx - 1 - np.arange(nx))[None, :]
            dist_edge = np.minimum(jj, ii)
            w_new = np.clip(dist_edge / float(blend_width), 0.0, 1.0).astype(np.float32)
            hgt_new = w_new * hgt_new + (1.0 - w_new) * hgt_orig

        # Selective steep-slope limiter (for WRF terrain-following coordinate stability at dx ~ 100 m)
        # Only smooths cells where local |dh/dx| exceeds `max_slope`, leaving valley/basin untouched.
        if max_slope is not None and max_slope > 0:
            dx_m = float(getattr(nc, "DX", 111.111))
            max_dh = max_slope * dx_m
            for _ in range(40):
                dh_x = np.abs(np.diff(hgt_new, axis=1))
                dh_y = np.abs(np.diff(hgt_new, axis=0))
                if dh_x.max() <= max_dh and dh_y.max() <= max_dh:
                    break
                steep = np.zeros_like(hgt_new, dtype=bool)
                steep[:, :-1] |= dh_x > max_dh
                steep[:, 1:] |= dh_x > max_dh
                steep[:-1, :] |= dh_y > max_dh
                steep[1:, :] |= dh_y > max_dh
                # 5-point Laplacian smoothing applied strictly to steep-cliff cells
                padded = np.pad(hgt_new, 1, mode="edge")
                smoothed = 0.2 * (
                    padded[1:-1, 1:-1] + padded[:-2, 1:-1] + padded[2:, 1:-1]
                    + padded[1:-1, :-2] + padded[1:-1, 2:]
                )
                hgt_new = np.where(steep, smoothed, hgt_new).astype(np.float32)

        nc.variables["HGT_M"][0, :, :] = hgt_new

        # ------------------------------------------------------------------
        # 2. 10 m ESA WorldCover -> MODIS 21-class LANDUSEF & LU_INDEX
        # ------------------------------------------------------------------
        with rasterio.open(lc_tif) as src:
            lc = src.read(1)
            t = src.transform
            lc_h, lc_w = lc.shape
            r0, r1 = _cell_bounds_indices(lats, t.f, t.e, lc_h)
            c0, c1 = _cell_bounds_indices(lons, t.c, t.a, lc_w)

        # Pre-map ESA codes to 0-based MODIS indices (-1 for unmapped)
        lut = np.full(256, -1, dtype=np.int16)
        for esa_code, modis_1based in ESA_TO_MODIS.items():
            if modis_1based <= n_cat:
                lut[esa_code] = modis_1based - 1
        lc_modis = lut[lc]

        luf_new = luf_orig.copy()
        lu_new = lu_orig.copy()
        urb_frac = np.zeros((ny, nx), dtype=np.float32)

        for j in range(ny):
            for i in range(nx):
                if landmask[j, i] < 0.5:
                    continue
                patch = lc_modis[r0[j, i]:r1[j, i], c0[j, i]:c1[j, i]].ravel()
                valid = patch[patch >= 0]
                if valid.size == 0:
                    continue
                counts = np.bincount(valid, minlength=n_cat).astype(np.float32)
                fracs = counts / float(valid.size)

                # Counterfactual: replace industrial/urban built-up (class 13 -> idx 12) across d05 with cropland/sawah (class 12 -> idx 11)
                if mode == "nofactory":
                    if (-7.05 <= lats[j, i] <= -6.85) and (107.64 <= lons[j, i] <= 107.87):
                        fracs[11] += fracs[12]
                        fracs[12] = 0.0

                luf_new[:, j, i] = fracs
                urb_frac[j, i] = fracs[12] if n_cat > 12 else 0.0

                # Assign Urban (13) if built-up fraction >= urban_thresh, else dominant class
                if urb_frac[j, i] >= urban_thresh:
                    lu_new[j, i] = 13.0
                else:
                    lu_new[j, i] = float(np.argmax(fracs) + 1)

        nc.variables["LANDUSEF"][0, :, :, :] = luf_new
        nc.variables["LU_INDEX"][0, :, :] = lu_new

        if "FRC_URB2D" in nc.variables:
            nc.variables["FRC_URB2D"][0, :, :] = urb_frac

        stats = {
            "hgt_orig_max": float(hgt_orig.max()),
            "hgt_new_max": float(hgt_new.max()),
            "hgt_rmse_diff": float(np.sqrt(np.mean((hgt_new - hgt_orig) ** 2))),
            "urban_cells_orig": int(np.sum(lu_orig == 13)),
            "urban_cells_new": int(np.sum(lu_new == 13)),
            "crop_cells_orig": int(np.sum(lu_orig == 12)),
            "crop_cells_new": int(np.sum(lu_new == 12)),
            "forest_cells_orig": int(np.sum(lu_orig == 2)),
            "forest_cells_new": int(np.sum(lu_new == 2)),
        }

    return stats
