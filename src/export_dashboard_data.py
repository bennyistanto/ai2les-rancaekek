"""Export compact web-ready 3D atmospheric cubes & synced timelines for Observable Framework dashboard.

Generates lightweight JSON payloads in `dashboard/src/data/`:
  1. `basin_terrain.json`   : Real 30 m GLO-30 DEM + 10 m WorldCover land-use grid for Bandung Basin d05
  2. `wrf_d05_cube.json`    : Time-evolving 3D vortex tubes, updraft plumes, surface winds & dP (CTRL/NO-FACTORY/SMOOTHED-CALDERA)
  3. `cm1_25m_cube.json`    : Time-evolving 3D EF1 tornado funnel voxels & 3D winds (CM1-25m-CTRL vs COOL-SAWAH, t=0..24m)
  4. `timelines.json`       : Synced multi-scale timelines (PARDIG, WeatherNext3 0.05/0.1, UKMO 10km, WRF d03/d05/d06, CM1 50m/25m, Phase 3C)
"""

from __future__ import annotations

import glob
import json
from pathlib import Path
import numpy as np
import pandas as pd
import xarray as xr

REPO = Path("/mnt/c/Users/benny/OneDrive/Documents/Github/ai2les-rancaekek")
OUT_DIR = REPO / "dashboard" / "src" / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def _r(arr, dec=2):
    return np.round(np.asarray(arr, dtype=np.float64), dec).tolist()


def export_basin_terrain():
    """Export downsampled (stride=2 -> 90x105) Bandung Basin d05 30 m terrain & 10 m WorldCover class."""
    f = "/home/bennyistanto/wrf_runs/les_ctrl/wrf_d05_111m_les/wrfout_d01_2024-02-21_08:00:00"
    f_flat = "/home/bennyistanto/wrf_runs/les_flatcaldera/wrf_d05_111m_les/wrfout_d01_2024-02-21_08:00:00"
    ds = xr.open_dataset(f)
    ds_f = xr.open_dataset(f_flat)
    s = 2
    hgt = ds["HGT"].isel(Time=0).values[::s, ::s]
    hgt_flat = ds_f["HGT"].isel(Time=0).values[::s, ::s]
    lu = ds["LU_INDEX"].isel(Time=0).values[::s, ::s].astype(int)
    lat = ds["XLAT"].isel(Time=0).values[::s, ::s]
    lon = ds["XLONG"].isel(Time=0).values[::s, ::s]
    ny, nx = hgt.shape
    ds.close(); ds_f.close()

    # Map coordinates to normalized km relative to domain center
    dx_km = 0.111111 * s
    x_km = (np.arange(nx) - (nx - 1) / 2.0) * dx_km
    y_km = (np.arange(ny) - (ny - 1) / 2.0) * dx_km

    def latlon_to_xy(la, lo):
        d = np.hypot(lat - la, lon - lo)
        j, i = np.unravel_index(np.argmin(d), d.shape)
        return [round(float(x_km[i]), 2), round(float(y_km[j]), 2), round(float(hgt[j, i]), 1)]

    payload = {
        "nx": int(nx),
        "ny": int(ny),
        "dx_km": round(dx_km, 4),
        "x_min": round(float(x_km[0]), 2),
        "x_max": round(float(x_km[-1]), 2),
        "y_min": round(float(y_km[0]), 2),
        "y_max": round(float(y_km[-1]), 2),
        "lat_bounds": [round(float(lat.min()), 4), round(float(lat.max()), 4)],
        "lon_bounds": [round(float(lon.min()), 4), round(float(lon.max()), 4)],
        "hgt_ctrl": _r(hgt, 1),
        "hgt_flat": _r(hgt_flat, 1),
        "lu": lu.tolist(),
        "landmarks": {
            "PT Kahatex (Rancaekek)": latlon_to_xy(-6.961347, 107.7926873),
            "Mt. Manglayang (1,818 m)": latlon_to_xy(-6.878, 107.744),
            "Mt. Geulis (1,280 m)": latlon_to_xy(-6.935, 107.798),
            "Cileunyi": latlon_to_xy(-6.938, 107.742),
            "Cicalengka": latlon_to_xy(-6.985, 107.835),
        },
    }
    out = OUT_DIR / "basin_terrain.json"
    out.write_text(json.dumps(payload, separators=(",", ":")))
    print(f"Wrote {out.name} ({out.stat().st_size/1024:.0f} KB)")


def export_wrf_d05_cube():
    """Export 3D vortex tubes, updraft plumes, and 2D wind/dP fields for CTRL, NO-FACTORY, SMOOTHED-CALDERA."""
    nf_diurnal = Path("/home/bennyistanto/wrf_runs/nofactory_diurnal/wrf_d05_111m_les")
    nf_folder = str(nf_diurnal) if len(list(nf_diurnal.glob("wrfout_d01_*"))) >= 30 else "/home/bennyistanto/wrf_runs/les_nofactory/wrf_d05_111m_les"
    scenarios = {
        "ctrl": "/home/bennyistanto/wrf_runs/les_ctrl/wrf_d05_111m_les",
        "nofactory": nf_folder,
        "flatcaldera": "/home/bennyistanto/wrf_runs/les_flatcaldera/wrf_d05_111m_les",
    }
    obs_guided_dir = Path("/home/bennyistanto/wrf_runs/les_obs_guided/wrf_d05_111m_les")
    if len(list(obs_guided_dir.glob("wrfout_d01_*"))) >= 30:
        scenarios["obs_guided"] = str(obs_guided_dir)

    dx = 111.111
    pad = 10
    z_idx_vort = [0, 3, 6, 9, 12, 16, 20]  # ~15 m to ~2.5 km AGL
    z_idx_w    = [8, 14, 20, 26, 32, 38]   # ~1 km to ~8 km AGL

    out_data = {"scenarios": {}, "times": []}

    for key, folder in scenarios.items():
        files = sorted(glob.glob(f"{folder}/wrfout_d01_*"))
        # Sample every frame from 08:06 to 09:06 (every 2 min = 31 frames)
        files = [f for f in files if "08:06:00" <= f.split("_")[-1] <= "09:06:00"]
        ds0 = xr.open_dataset(sorted(glob.glob(f"{folder}/wrfout_d01_*"))[0])
        p0 = ds0["PSFC"].isel(Time=0).values / 100.0
        t2_0 = ds0["T2"].isel(Time=0).values - 273.15
        prev_rainnc = ds0["RAINNC"].isel(Time=0).values.copy()
        hgt = ds0["HGT"].isel(Time=0).values
        ny, nx = hgt.shape
        x_km = (np.arange(nx) - (nx - 1) / 2.0) * 0.111111
        y_km = (np.arange(ny) - (ny - 1) / 2.0) * 0.111111
        ds0.close()

        z_idx_cld = [6, 10, 14, 18, 22, 26, 30, 34]   # ~0.8 to ~6.8 km AGL
        z_idx_rn  = [1, 4, 8, 12, 16]                 # near ground to ~2.2 km AGL

        frames = []
        times_list = []
        for f in files:
            ts = f.split("_")[-1][:5]  # HH:MM
            times_list.append(ts)
            ds = xr.open_dataset(f)
            u3 = ds["U"].isel(Time=0).values
            v3 = ds["V"].isel(Time=0).values
            w3 = ds["W"].isel(Time=0).values
            ph = (ds["PH"].isel(Time=0).values + ds["PHB"].isel(Time=0).values) / 9.81
            z_mid = 0.5 * (ph[:-1] + ph[1:])  # MSL (m)
            ps = ds["PSFC"].isel(Time=0).values / 100.0
            dp_raw = ps - p0
            dp = dp_raw - np.median(dp_raw[pad:-pad, pad:-pad])

            t2_c = ds["T2"].isel(Time=0).values - 273.15
            dt2 = t2_c - t2_0
            rainnc = ds["RAINNC"].isel(Time=0).values
            rain_rate = np.maximum(0.0, (rainnc - prev_rainnc) * 30.0)  # mm/2min -> mm/h
            prev_rainnc = rainnc.copy()

            qcld = (ds["QCLOUD"].isel(Time=0).values + ds["QICE"].isel(Time=0).values) * 1000.0
            qrain = (ds["QRAIN"].isel(Time=0).values + ds["QGRAUP"].isel(Time=0).values) * 1000.0

            # 3D Vortex points [x_km, y_km, z_msl_km, zvort] where |zvort| >= 0.025
            vort_pts = []
            max_cyc = 0.0
            max_anti = 0.0
            for k in z_idx_vort:
                uc = 0.5 * (u3[k, :, :-1] + u3[k, :, 1:])
                vc = 0.5 * (v3[k, :-1, :] + v3[k, 1:, :])
                zv = np.gradient(vc, dx, axis=1) - np.gradient(uc, dx, axis=0)
                if k == 0:
                    sub = zv[pad:-pad, pad:-pad]
                    max_cyc = float(-sub.min())
                    max_anti = float(sub.max())
                    u0, v0 = uc, vc
                mask = np.zeros_like(zv, dtype=bool)
                mask[pad:-pad:2, pad:-pad:2] = np.abs(zv[pad:-pad:2, pad:-pad:2]) >= 0.025
                js, is_ = np.where(mask)
                if len(js) > 300:
                    order = np.argsort(np.abs(zv[js, is_]))[-300:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    vort_pts.append([
                        round(float(x_km[ii]), 2),
                        round(float(y_km[jj]), 2),
                        round(float(z_mid[k, jj, ii]) / 1000.0, 2),
                        round(float(zv[jj, ii]), 3),
                    ])

            # 3D Updraft plume points [x_km, y_km, z_msl_km, w] where w >= 9 m/s
            w_pts = []
            max_w = float(w3[:, pad:-pad, pad:-pad].max())
            for k in z_idx_w:
                wk = 0.5 * (w3[k] + w3[k + 1])
                mask = np.zeros_like(wk, dtype=bool)
                mask[pad:-pad:3, pad:-pad:3] = wk[pad:-pad:3, pad:-pad:3] >= 9.0
                js, is_ = np.where(mask)
                if len(js) > 180:
                    order = np.argsort(wk[js, is_])[-180:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    w_pts.append([
                        round(float(x_km[ii]), 2),
                        round(float(y_km[jj]), 2),
                        round(float(z_mid[k, jj, ii]) / 1000.0, 2),
                        round(float(wk[jj, ii]), 1),
                    ])

            # 3D Evolving Thunderstorm Clouds (QCLOUD + QICE >= 0.35 g/kg)
            cld_pts = []
            for k in z_idx_cld:
                sl = qcld[k]
                mask = np.zeros_like(sl, dtype=bool)
                mask[pad:-pad:5, pad:-pad:5] = sl[pad:-pad:5, pad:-pad:5] >= 0.35
                js, is_ = np.where(mask)
                if len(js) > 45:
                    order = np.argsort(sl[js, is_])[-45:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    cld_pts.append([
                        round(float(x_km[ii]), 1),
                        round(float(y_km[jj]), 1),
                        round(float(z_mid[k, jj, ii]) / 1000.0, 2),
                        round(float(sl[jj, ii]), 2),
                    ])

            # 3D Falling Rain & Hail Curtains (QRAIN + QGRAUP >= 0.7 g/kg)
            rn_pts = []
            for k in z_idx_rn:
                sl = qrain[k]
                mask = np.zeros_like(sl, dtype=bool)
                mask[pad:-pad:5, pad:-pad:5] = sl[pad:-pad:5, pad:-pad:5] >= 0.70
                js, is_ = np.where(mask)
                if len(js) > 40:
                    order = np.argsort(sl[js, is_])[-40:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    rn_pts.append([
                        round(float(x_km[ii]), 1),
                        round(float(y_km[jj]), 1),
                        round(float(z_mid[k, jj, ii]) / 1000.0, 2),
                        round(float(sl[jj, ii]), 2),
                    ])

            # Coarse 2D near-surface environment grids (stride 10 -> 18x21)
            ws = 10
            u_grid = _r(u0[::ws, ::ws], 1)
            v_grid = _r(v0[::ws, ::ws], 1)
            dt2_grid = _r(dt2[::ws, ::ws], 1)
            rain_grid = _r(rain_rate[::ws, ::ws], 1)
            vk0_max = float(np.hypot(u0, v0)[pad:-pad, pad:-pad].max())
            v10_max = float(np.hypot(ds["U10"].isel(Time=0).values, ds["V10"].isel(Time=0).values)[pad:-pad, pad:-pad].max())
            cld_frac = float((qcld[:, pad:-pad, pad:-pad].max(axis=0) >= 0.25).mean())

            frames.append({
                "t": ts,
                "max_cyc": round(max_cyc, 4),
                "max_anti": round(max_anti, 4),
                "max_w": round(max_w, 1),
                "vk0_max": round(vk0_max, 1),
                "v10_max": round(v10_max, 1),
                "dp_min": round(float(dp[pad:-pad, pad:-pad].min()), 2),
                "dt2_min": round(float(dt2[pad:-pad, pad:-pad].min()), 1),
                "rain_max": round(float(rain_rate[pad:-pad, pad:-pad].max()), 1),
                "cld_frac": round(cld_frac, 2),
                "vort": vort_pts,
                "w_plume": w_pts,
                "clouds": cld_pts,
                "rain_3d": rn_pts,
                "u_s": u_grid,
                "v_s": v_grid,
                "dt2_s": dt2_grid,
                "rain_s": rain_grid,
            })
            ds.close()

        out_data["scenarios"][key] = frames
        if not out_data["times"]:
            out_data["times"] = times_list

    out = OUT_DIR / "wrf_d05_cube.json"
    out.write_text(json.dumps(out_data, separators=(",", ":")))
    print(f"Wrote {out.name} ({out.stat().st_size/1024:.0f} KB, scenarios={list(out_data['scenarios'].keys())})")


def export_cm1_25m_cube():
    """Export 25 m EF1 tornado funnel 3D voxels & 3D winds for CTRL vs COOL-SAWAH (t=0..24m)."""
    runs = {
        "ctrl": "/home/bennyistanto/wrf_runs/cm1_25m_ctrl",
        "coolsawah": "/home/bennyistanto/wrf_runs/cm1_25m_coolsawah",
    }
    out_data = {"runs": {}, "times_min": []}
    for key, folder in runs.items():
        files = sorted(glob.glob(f"{folder}/cm1out_t*.nc"))
        frames = []
        tlist = []
        for f in files:
            ds = xr.open_dataset(f)
            tm = round(float(ds["time"][0]) / 60.0, 1)
            tlist.append(tm)
            xf, yf = ds["xf"].values, ds["yf"].values
            xh, yh, zh = ds["xh"].values, ds["yh"].values, ds["zh"].values
            # Restrict to inner 2.2 x 2.2 km uniform 25 m core
            ixf = np.where(np.abs(xf) <= 1.15)[0]
            iyf = np.where(np.abs(yf) <= 1.15)[0]
            ixh = np.where(np.abs(xh) <= 1.15)[0]
            iyh = np.where(np.abs(yh) <= 1.15)[0]
            kz = np.where(zh <= 3.6)[0]

            zv = ds["zvort"].isel(time=0, zh=kz, yf=iyf, xf=ixf).values
            dp = ds["prspert"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values / 100.0
            w  = ds["winterp"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values
            qc = ds["qc"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values * 1000.0
            qr = (ds["qr"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values + ds["qg"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values) * 1000.0
            thp0 = ds["thpert"].isel(time=0, zh=0, yh=iyh, xh=ixh).values
            dbz0 = ds["dbz"].isel(time=0, zh=0, yh=iyh, xh=ixh).values
            u10 = ds["u10"].isel(time=0, yh=iyh, xh=ixh).values
            v10 = ds["v10"].isel(time=0, yh=iyh, xh=ixh).values
            spd10 = np.hypot(u10, v10)

            # Extract 3D tornado funnel voxels (|zv| >= 0.16 s^-1, stride 1 near eye!)
            funnel = []
            for ki in range(0, len(kz), 1):
                z_val = float(zh[kz[ki]])
                sl = zv[ki]
                thr = 0.22 if z_val < 0.2 else 0.14
                js, is_ = np.where(np.abs(sl) >= thr)
                if len(js) > 190:
                    order = np.argsort(np.abs(sl[js, is_]))[-190:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    funnel.append([
                        round(float(xf[ixf[ii]]), 3),
                        round(float(yf[iyf[jj]]), 3),
                        round(z_val, 3),
                        round(float(sl[jj, ii]), 2),
                    ])

            # Extract 3D pressure-suction core voxels (dp <= -3.0 hPa)
            p_core = []
            for ki in range(0, len(kz), 2):
                slp = dp[ki]
                js, is_ = np.where(slp <= -3.0)
                if len(js) > 100:
                    order = np.argsort(slp[js, is_])[:100]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    p_core.append([
                        round(float(xh[ixh[ii]]), 3),
                        round(float(yh[iyh[jj]]), 3),
                        round(float(zh[kz[ki]]), 3),
                        round(float(slp[jj, ii]), 1),
                    ])

            # Extract REAL lowering wall cloud & condensation funnel (qc >= 0.25 g/kg)
            clouds = []
            for ki in range(0, len(kz), 2):
                slc = qc[ki]
                mask = np.zeros_like(slc, dtype=bool)
                mask[::3, ::3] = slc[::3, ::3] >= 0.25
                js, is_ = np.where(mask)
                if len(js) > 45:
                    order = np.argsort(slc[js, is_])[-45:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    clouds.append([
                        round(float(xh[ixh[ii]]), 2),
                        round(float(yh[iyh[jj]]), 2),
                        round(float(zh[kz[ki]]), 2),
                        round(float(slc[jj, ii]), 2),
                    ])

            # Extract REAL wrapping rain/hail curtain (qr+qg >= 1.2 g/kg)
            rain_3d = []
            for ki in range(0, len(kz), 3):
                slr = qr[ki]
                mask = np.zeros_like(slr, dtype=bool)
                mask[::4, ::4] = slr[::4, ::4] >= 1.2
                js, is_ = np.where(mask)
                if len(js) > 35:
                    order = np.argsort(slr[js, is_])[-35:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    rain_3d.append([
                        round(float(xh[ixh[ii]]), 2),
                        round(float(yh[iyh[jj]]), 2),
                        round(float(zh[kz[ki]]), 2),
                        round(float(slr[jj, ii]), 1),
                    ])

            # Downsampled 2D surface fields (stride 4 -> ~23x23): winds, cold-pool gust front, radar hook-echo!
            ws = 4
            frames.append({
                "t": tm,
                "cyc_max": round(float(-zv[0].min()), 3),
                "dp_min": round(float(dp[0].min()), 2),
                "v10_max": round(float(spd10.max()), 1),
                "w_max": round(float(w.max()), 1),
                "thp_min": round(float(thp0.min()), 2),
                "dbz_max": round(float(dbz0.max()), 1),
                "funnel": funnel,
                "p_core": p_core,
                "clouds": clouds,
                "rain_3d": rain_3d,
                "u10": _r(u10[::ws, ::ws], 1),
                "v10": _r(v10[::ws, ::ws], 1),
                "thp_s": _r(thp0[::ws, ::ws], 2),
                "dbz_s": _r(dbz0[::ws, ::ws], 1),
            })
            ds.close()
        out_data["runs"][key] = frames
        if not out_data["times_min"]:
            out_data["times_min"] = tlist

    out = OUT_DIR / "cm1_25m_cube.json"
    out.write_text(json.dumps(out_data, separators=(",", ":")))
    print(f"Wrote {out.name} ({out.stat().st_size/1024:.0f} KB)")


def export_timelines():
    """Export synced multi-model timelines (PARDIG, WeatherNext 3 0.05/0.1, UKMO 10 km, WRF d03/d05/d06, CM1 25m/50m)."""
    data = {}

    # 1. PARDIG-NRT (15-min) East Bandung Basin storm core (max & mean)
    p_nc = REPO / "data/processed/pardig_nrt_20240221_westjava.nc"
    if p_nc.exists():
        ds = xr.open_dataset(p_nc)
        rv = "precip_mm_h" if "precip_mm_h" in ds.data_vars else next(
            v for v in ds.data_vars if any(k in v.lower() for k in ("precip", "rain", "rate", "pred"))
        )
        lat_n = "latitude" if "latitude" in ds.coords else "lat"
        lon_n = "longitude" if "longitude" in ds.coords else "lon"
        tn = "time" if "time" in ds.coords else list(ds[rv].dims)[0]
        lats, lons = ds[lat_n].values, ds[lon_n].values
        ml = (lats >= -7.12) & (lats <= -6.80)
        mo = (lons >= 107.60) & (lons <= 107.92)
        arr = ds[rv].values[:, ml, :][:, :, mo]
        ts = pd.to_datetime(ds[tn].values)
        data["pardig"] = [
            {
                "t": t.strftime("%H:%M"),
                "hour": round(t.hour + t.minute / 60.0, 3),
                "rain_mmh": round(float(np.nanmax(a)), 2),
                "rain_mean": round(float(np.nanmean(a)), 2),
            }
            for t, a in zip(ts, arr) if t.day == 21 and t.hour <= 12
        ]
        ds.close()

    # 1b. Himawari-9 Band 13 (10.4 um IR) 10-min coldest cloud-top temperature over Bandung Basin
    h_nc = REPO / "data/processed/himawari9_b13_2km_20240221.nc"
    if h_nc.exists():
        ds = xr.open_dataset(h_nc)
        v = list(ds.data_vars)[0]
        lat2 = ds["latitude"].values
        lon2 = ds["longitude"].values
        m2 = (lat2 >= -7.08) & (lat2 <= -6.82) & (lon2 >= 107.64) & (lon2 <= 107.88)
        ts = pd.to_datetime(ds["time"].values)
        rows = []
        for idx, t in enumerate(ts):
            sl = ds[v].isel(time=idx).values[m2]
            if sl.size > 0:
                bt_min = float(np.nanmin(sl))
                bt_med = float(np.nanmedian(sl))
                if bt_min > 100:
                    bt_min -= 273.15
                    bt_med -= 273.15
                rows.append({
                    "t": t.strftime("%H:%M"),
                    "hour": round(t.hour + t.minute / 60.0, 3),
                    "bt_min_c": round(bt_min, 1),
                    "bt_med_c": round(bt_med, 1),
                })
        data["himawari_b13"] = rows
        ds.close()

    # 2. WeatherNext 3 (0.05 deg & 0.1 deg) 00Z cycle + all lead-time cycles
    wn05 = REPO / "data/processed/weathernext3_0p05deg_rancaekek_20240221_cycles.csv"
    if wn05.exists():
        df = pd.read_csv(wn05)
        sub = df[df["start_time"] == "2024-02-21T00:00:00Z"].copy()
        data["weathernext3_0p05"] = [
            {
                "t": str(r["end_time"])[11:16],
                "hour": int(str(r["end_time"])[11:13]),
                "t2m": round(float(r["station_head_temperature_2m_mean"]) - 273.15, 2),
                "t2m_p10": round(float(r["station_head_temperature_2m_p10"]) - 273.15, 2),
                "t2m_p90": round(float(r["station_head_temperature_2m_p90"]) - 273.15, 2),
                "td2m": round(float(r["station_head_dewpoint_temperature_2m_mean"]) - 273.15, 2),
            }
            for _, r in sub.iterrows() if str(r["end_time"]).startswith("2024-02-21") and int(str(r["end_time"])[11:13]) <= 12
        ]
        # Export all available forecast cycles for the Forecast Uncertainty Fan Chart
        cycles = {}
        for st_val, grp in df.groupby("start_time"):
            rows = []
            for _, r in grp.iterrows():
                et = str(r["end_time"])
                if not et.startswith("2024-02-21"):
                    continue
                hh = int(et[11:13])
                if hh <= 12:
                    rows.append({
                        "t": et[11:16],
                        "hour": hh,
                        "t2m": round(float(r["station_head_temperature_2m_mean"]) - 273.15, 2),
                        "t2m_p10": round(float(r["station_head_temperature_2m_p10"]) - 273.15, 2),
                        "t2m_p90": round(float(r["station_head_temperature_2m_p90"]) - 273.15, 2),
                        "td2m": round(float(r["station_head_dewpoint_temperature_2m_mean"]) - 273.15, 2),
                    })
            if rows:
                cycles[str(st_val)] = rows
        data["weathernext3_cycles"] = cycles

    wn10 = REPO / "data/processed/weathernext3_0p1deg_rancaekek_20240221_cycles.csv"
    if wn10.exists():
        df = pd.read_csv(wn10)
        sub = df[df["start_time"] == "2024-02-21T00:00:00Z"].copy()
        data["weathernext3_0p1"] = [
            {
                "t": str(r["end_time"])[11:16],
                "hour": int(str(r["end_time"])[11:13]),
                "t2m": round(float(r["temperature_2m_mean"]) - 273.15, 2),
                "rain_mean": round(float(r["experimental_tp_1hr_mean"]) * 1000.0, 2),
                "rain_p90": round(float(r["experimental_tp_1hr_p90"]) * 1000.0, 2),
            }
            for _, r in sub.iterrows() if int(str(r["end_time"])[11:13]) <= 12
        ]

    # 3. UKMO 10 km (Open-Meteo)
    ukmo = REPO / "data/processed/ukmo_10km_rancaekek_20240221.csv"
    if ukmo.exists():
        df = pd.read_csv(ukmo).iloc[:13]
        data["ukmo_10km"] = [
            {
                "t": str(r["time"])[11:16],
                "hour": int(str(r["time"])[11:13]),
                "t2m": round(float(r["temperature_2m"]), 2),
                "cape": round(float(r["cape"]), 0),
                "rain_mmh": round(float(r["precipitation"]), 2),
                "cloud_pct": round(float(r["cloud_cover"]), 0),
            }
            for _, r in df.iterrows()
        ]

    # 4. WRF d03 (1 km) baseline + Phase 3A Full-Day NO-FACTORY + Phase 3C PARDIG-LHN & Ensemble
    # Compute exact urban/factory mask from CTRL d03 inside East Bandung (Rancaekek-Cileunyi-Jatinangor)
    ctrl_ref_files = sorted(glob.glob("/home/bennyistanto/wrf_runs/baseline_era5/wrf_d01_d03/wrfout_d03_*"))
    urb_mask_global = None
    j0_ref, i0_ref = 60, 75
    if ctrl_ref_files:
        ds_ref = xr.open_dataset(ctrl_ref_files[0])
        lat_r, lon_r = ds_ref["XLAT"][0].values, ds_ref["XLONG"][0].values
        lu_r = ds_ref["LU_INDEX"][0].values
        j0_ref, i0_ref = np.unravel_index(np.argmin(np.hypot(lat_r - (-6.95), lon_r - 107.76)), lat_r.shape)
        box_m = (lat_r >= -7.02) & (lat_r <= -6.88) & (lon_r >= 107.68) & (lon_r <= 107.84)
        urb_mask_global = box_m & (lu_r == 13)
        ds_ref.close()

    def _extract_d03_series(pattern):
        files = sorted(glob.glob(pattern))
        if not files:
            return []
        ds0 = xr.open_dataset(files[0])
        lat, lon = ds0["XLAT"][0].values, ds0["XLONG"][0].values
        j0, i0 = np.unravel_index(np.argmin(np.hypot(lat - (-6.95), lon - 107.76)), lat.shape)
        ds0.close()
        use_urb = urb_mask_global is not None and urb_mask_global.shape == lat.shape and int(urb_mask_global.sum()) > 0
        prev_rain = None
        rows = []
        for f in files:
            ts = f.split("_")[-1]
            hh, mm = int(ts[:2]), int(ts[3:5])
            ds = xr.open_dataset(f)
            t2_full = ds["T2"].isel(Time=0).values - 273.15
            hfx_full = ds["HFX"].isel(Time=0).values
            lh_full = ds["LH"].isel(Time=0).values
            t2_patch = t2_full[j0-2:j0+3, i0-2:i0+3]
            hfx_patch = hfx_full[j0-2:j0+3, i0-2:i0+3]
            lh_patch = lh_full[j0-2:j0+3, i0-2:i0+3]
            t2_urb = float(t2_full[urb_mask_global].mean()) if use_urb else float(t2_patch.mean())
            hfx_urb = float(hfx_full[urb_mask_global].mean()) if use_urb else float(hfx_patch.mean())
            lh_urb = float(lh_full[urb_mask_global].mean()) if use_urb else float(lh_patch.mean())
            wmax = float(ds["W"].isel(Time=0).values[:, j0-15:j0+16, i0-15:i0+16].max())
            rain_arr = (ds["RAINNC"].isel(Time=0).values + ds["RAINC"].isel(Time=0).values)[j0-15:j0+16, i0-15:i0+16]
            rain_tot = float(rain_arr.mean())
            rain_rate = 0.0 if prev_rain is None else max(0.0, (rain_tot - prev_rain) * 4.0)
            prev_rain = rain_tot
            rows.append({
                "t": ts[:5],
                "hour": round(hh + mm / 60.0, 3),
                "t2m": round(float(t2_patch.mean()), 2),
                "t2m_urb": round(t2_urb, 2),
                "hfx": round(float(hfx_patch.mean()), 1),
                "hfx_urb": round(hfx_urb, 1),
                "lh": round(float(lh_patch.mean()), 1),
                "lh_urb": round(lh_urb, 1),
                "w_max": round(wmax, 1),
                "rain_mmh": round(rain_rate, 2),
            })
            ds.close()
        return rows

    ctrl_d03 = _extract_d03_series("/home/bennyistanto/wrf_runs/baseline_era5/wrf_d01_d03/wrfout_d03_*")
    if ctrl_d03:
        data["wrf_d03"] = ctrl_d03

    nf_diurnal_d03 = _extract_d03_series("/home/bennyistanto/wrf_runs/nofactory_diurnal/wrf_d03_standalone/wrfout_d01_*")
    nf_d05_done = len(glob.glob("/home/bennyistanto/wrf_runs/nofactory_diurnal/wrf_d05_111m_les/wrfout_d01_*")) >= 30
    data["diurnal_nofactory"] = {
        "ctrl_d03": [r for r in ctrl_d03 if 3.0 <= r["hour"] <= 9.51],
        "nofactory_d03": nf_diurnal_d03,
        "d05_111m_ready": bool(nf_d05_done),
        "d05_111m_stats": {
            "ctrl": {"abs_zeta": 0.1344, "cyc_zeta": -0.0793, "cells_z05": 142, "cells_cyc04": 316, "uh_cyc": -122.6, "uh100_cells": 4, "v10_ms": 20.8, "v100_ms": 19.0, "w_max": 34.2},
            "nofactory_diurnal": {"abs_zeta": 0.0942, "cyc_zeta": -0.0575, "cells_z05": 41, "cells_cyc04": 55, "uh_cyc": -94.1, "uh100_cells": 0, "v10_ms": 9.6, "v100_ms": 11.5, "w_max": 21.2},
        },
    }

    # Phase 3C: PARDIG-LHN + 4 WeatherNext-bracketed perturbed WRF ensemble members
    p3c_members = {}
    p3c_specs = [
        ("pardig_lhn", "WRF + PARDIG Rain Nudging (LHN)", "/home/bennyistanto/wrf_runs/phase3c_d03/pardig_lhn/wrfout_d01_*"),
        ("ens_warm_moist", "Warm + Moist Inflow (+1.2 K, +6% q)", "/home/bennyistanto/wrf_runs/phase3c_d03/ens_warm_moist/wrfout_d01_*"),
        ("ens_cool_dry", "Cool + Dry Inflow (-1.2 K, -6% q)", "/home/bennyistanto/wrf_runs/phase3c_d03/ens_cool_dry/wrfout_d01_*"),
        ("ens_east_inflow", "Easterly Inflow Shift (-1.5 U, +1.0 V)", "/home/bennyistanto/wrf_runs/phase3c_d03/ens_east_inflow/wrfout_d01_*"),
        ("ens_west_inflow", "Westerly Inflow Shift (+1.5 U, -1.0 V)", "/home/bennyistanto/wrf_runs/phase3c_d03/ens_west_inflow/wrfout_d01_*"),
    ]
    for key, label, pat in p3c_specs:
        series = _extract_d03_series(pat)
        complete = len(series) >= 18
        p3c_members[key] = {
            "label": label,
            "complete": complete,
            "n_steps": len(series),
            "series": series if complete else [],
        }
    data["phase3c_ensemble"] = p3c_members

    # 5. Multi-scale resolution cascade summary
    data["resolution_cascade"] = [
        {"stage": "WRF d03", "dx_m": 1000, "type": "Real-Terrain NWP", "vort": 0.0061, "wind_ms": 11.8, "dp_hpa": -0.15, "w_max": 30.8},
        {"stage": "WRF d04", "dx_m": 333, "type": "Real-Terrain Gray-Zone", "vort": 0.0255, "wind_ms": 18.8, "dp_hpa": -0.30, "w_max": 29.2},
        {"stage": "WRF d05", "dx_m": 111, "type": "Real-Terrain 3D LES", "vort": 0.1344, "wind_ms": 20.8, "dp_hpa": -0.50, "w_max": 34.2},
        {"stage": "WRF d06", "dx_m": 37, "type": "Real-Terrain 6th-Nest LES", "vort": 0.1912, "wind_ms": 17.2, "dp_hpa": -0.88, "w_max": 19.9},
        {"stage": "CM1 50m", "dx_m": 50, "type": "Vortex Microscope", "vort": 0.2689, "wind_ms": 16.7, "dp_hpa": -3.03, "w_max": 23.1},
        {"stage": "CM1 25m", "dx_m": 25, "type": "Storm-Locked EF1 Core", "vort": 4.4579, "wind_ms": 37.8, "dp_hpa": -15.23, "w_max": 34.8},
    ]

    # 6. Causal attribution cards
    data["causal_summary"] = {
        "wrf_111m": [
            {"case": "CTRL (Urban + Caldera)", "saddle_vort": 0.1344, "cyc_cells": 316, "uh100_cells": 4, "vk0_14_cells": 142, "v10_kmh": 74.9, "w_max": 34.2},
            {"case": "NO-FACTORY (Full-Day 6.5h)", "saddle_vort": 0.0942, "cyc_cells": 55, "uh100_cells": 0, "vk0_14_cells": 41, "v10_kmh": 34.6, "w_max": 21.2},
            {"case": "SMOOTHED-CALDERA (50%)", "saddle_vort": 0.0889, "cyc_cells": 82, "uh100_cells": 2, "vk0_14_cells": 152, "v10_kmh": 72.7, "w_max": 30.1},
        ],
        "cm1_25m": [
            {"case": "CM1-NO-BOUNDARY", "vort": 0.0028, "wind10": 5.1, "dp": -1.39, "w500": 3.0, "ef0_cells": 0},
            {"case": "CM1-25m-COOL-SAWAH", "vort": 2.0138, "wind10": 31.1, "dp": -11.69, "w500": 18.4, "ef0_cells": 0},
            {"case": "CM1-25m-CTRL (Urban)", "vort": 4.4579, "wind10": 37.8, "dp": -15.23, "w500": 27.1, "ef0_cells": 20},
        ],
    }

    out = OUT_DIR / "timelines.json"
    out.write_text(json.dumps(data, separators=(",", ":")))
    print(f"Wrote {out.name} ({out.stat().st_size/1024:.0f} KB)")


def export_vertical_slices():
    """Export 2D vertical cross-sections (height vs distance) for both WRF 111 m valley and CM1 25 m core."""
    payload = {}

    # ------------------------------------------------------------------
    # PART 1: WRF 111 m Valley N->S Transect (Mt. Manglayang -> Rancaekek -> South Sawah)
    # ------------------------------------------------------------------
    z_grid_km = np.round(np.linspace(0.65, 7.65, 29), 2)  # 29 vertical levels (250 m spacing, MSL)
    nf_diurnal_d05 = Path("/home/bennyistanto/wrf_runs/nofactory_diurnal/wrf_d05_111m_les")
    nf_folder = str(nf_diurnal_d05) if len(list(nf_diurnal_d05.glob("wrfout_d01_*"))) >= 30 else "/home/bennyistanto/wrf_runs/les_nofactory/wrf_d05_111m_les"
    wrf_scenarios = {
        "ctrl": "/home/bennyistanto/wrf_runs/les_ctrl/wrf_d05_111m_les",
        "nofactory": nf_folder,
    }

    # Identify exact column passing through Rancaekek (107.756 E) and Mt. Manglayang slope
    f_ref = sorted(glob.glob(f"{wrf_scenarios['ctrl']}/wrfout_d01_*"))[0]
    ds0 = xr.open_dataset(f_ref)
    lat0 = ds0["XLAT"].isel(Time=0).values
    lon0 = ds0["XLONG"].isel(Time=0).values
    hgt0 = ds0["HGT"].isel(Time=0).values
    lu0 = ds0["LU_INDEX"].isel(Time=0).values
    ny, nx = hgt0.shape
    j_rck, i_col = np.unravel_index(np.argmin(np.hypot(lat0 - (-6.950), lon0 - 107.755)), lat0.shape)
    # North -> South transect: j goes from north (ny-12) down to south (12), stride 3 -> ~52 pts (~17.5 km)
    j_idx = np.arange(ny - 12, 11, -3)
    ns_n = len(j_idx)
    dist_km = np.round(np.arange(ns_n) * 3 * 0.111111, 2)
    terrain_m = np.round(hgt0[j_idx, i_col], 1).tolist()
    lu_line = lu0[j_idx, i_col].astype(int).tolist()
    # Landmark positions along transect
    j_mang = int(np.argmax(hgt0[j_idx[:22], i_col]))
    j_rck_pos = int(np.argmin(np.abs(j_idx - j_rck)))
    ds0.close()

    valley_out = {
        "dist_km": dist_km.tolist(),
        "z_km": z_grid_km.tolist(),
        "terrain_m": terrain_m,
        "lu": lu_line,
        "landmarks": [
            {"name": "Mt. Manglayang Slope", "x_km": float(dist_km[j_mang]), "h_m": float(terrain_m[j_mang])},
            {"name": "East Bandung Urban Belt", "x_km": float(dist_km[j_rck_pos]), "h_m": float(terrain_m[j_rck_pos])},
            {"name": "South Rice Paddies", "x_km": float(dist_km[-7]), "h_m": float(terrain_m[-7])},
        ],
        "times": [],
        "scenarios": {},
    }

    dx = 111.111
    for skey, folder in wrf_scenarios.items():
        all_files = sorted(glob.glob(f"{folder}/wrfout_d01_*"))
        # Baseline potential temperature profile at 08:00 UTC for thermal anomaly (dTheta)
        ds_b = xr.open_dataset(all_files[0])
        th_base = (ds_b["T"].isel(Time=0).values + 300.0)[:, j_idx, i_col-2:i_col+3].mean(axis=2)
        ph_b = (ds_b["PH"].isel(Time=0).values + ds_b["PHB"].isel(Time=0).values) / 9.81
        zm_b = (0.5 * (ph_b[:-1] + ph_b[1:]))[:, j_idx, i_col] / 1000.0
        # Interpolate baseline theta onto z_grid_km (mean across valley floor columns)
        th_ref_z = np.zeros(len(z_grid_km))
        for ki, zv in enumerate(z_grid_km):
            vals = []
            for p in range(ns_n):
                if zm_b[0, p] <= zv <= zm_b[-1, p]:
                    vals.append(float(np.interp(zv, zm_b[:, p], th_base[:, p])))
            th_ref_z[ki] = np.mean(vals) if vals else 305.0
        ds_b.close()

        # Select 17 key frames every 2 min from 08:20 to 08:52 UTC (15:20 to 15:52 WIB) plus 08:12 & 08:58
        want = {"08:12:00", "08:16:00", "08:20:00", "08:24:00", "08:28:00", "08:30:00", "08:32:00",
                "08:34:00", "08:36:00", "08:38:00", "08:40:00", "08:42:00", "08:44:00", "08:46:00",
                "08:48:00", "08:50:00", "08:54:00", "08:58:00", "09:02:00"}
        sel_files = [f for f in all_files if f.split("_")[-1] in want]
        frames = []
        tlist = []
        for f in sel_files:
            ts = f.split("_")[-1][:5]
            tlist.append(ts)
            ds = xr.open_dataset(f)
            ph = (ds["PH"].isel(Time=0).values + ds["PHB"].isel(Time=0).values) / 9.81
            z_mid = (0.5 * (ph[:-1] + ph[1:])) / 1000.0  # km MSL
            th = ds["T"].isel(Time=0).values + 300.0
            w3 = ds["W"].isel(Time=0).values
            w_mid = 0.5 * (w3[:-1] + w3[1:])
            v3 = ds["V"].isel(Time=0).values
            v_mid = 0.5 * (v3[:, :-1, :] + v3[:, 1:, :])
            u3 = ds["U"].isel(Time=0).values
            u_mid = 0.5 * (u3[:, :, :-1] + u3[:, :, 1:])
            qcld = (ds["QCLOUD"].isel(Time=0).values + ds["QICE"].isel(Time=0).values) * 1000.0
            qrain = (ds["QRAIN"].isel(Time=0).values + ds["QGRAUP"].isel(Time=0).values) * 1000.0

            # Average across a ±440 m (9-cell) slab around i_col for smooth, physically faithful cross-section,
            # while taking peak cyclonic spin across ±1.1 km so the funnel passing nearby always shows cleanly!
            ic0, ic1 = i_col - 4, i_col + 5
            iv0, iv1 = i_col - 10, i_col + 11
            nz_wrf = th.shape[0]
            # Compute cyclonic vorticity (clockwise in SH -> -zv) in slab [iv0:iv1]
            zv_slab = (
                np.gradient(v_mid[:, :, iv0:iv1], dx, axis=2)
                - np.gradient(u_mid[:, :, iv0:iv1], dx, axis=1)
            )
            cyc_slab = np.maximum(0.0, -zv_slab).max(axis=2)  # (nz, ny)

            th_sl = th[:, j_idx, ic0:ic1].mean(axis=2)
            w_sl = w_mid[:, j_idx, ic0:ic1].mean(axis=2)
            # Along-transect wind: transect goes North -> South, so positive s is -V!
            vs_sl = -v_mid[:, j_idx, ic0:ic1].mean(axis=2)
            qc_sl = qcld[:, j_idx, ic0:ic1].mean(axis=2)
            qr_sl = qrain[:, j_idx, ic0:ic1].mean(axis=2)
            cy_sl = cyc_slab[:, j_idx]
            zm_sl = z_mid[:, j_idx, i_col]

            nz_out = len(z_grid_km)
            dth_g = np.full((nz_out, ns_n), np.nan)
            w_g = np.full((nz_out, ns_n), np.nan)
            vs_g = np.full((nz_out, ns_n), np.nan)
            qc_g = np.full((nz_out, ns_n), np.nan)
            qr_g = np.full((nz_out, ns_n), np.nan)
            cy_g = np.full((nz_out, ns_n), np.nan)

            for p in range(ns_n):
                zp = zm_sl[:, p]
                terr_km = terrain_m[p] / 1000.0
                valid = z_grid_km >= terr_km
                if not np.any(valid):
                    continue
                zv = z_grid_km[valid]
                dth_g[valid, p] = np.interp(zv, zp, th_sl[:, p]) - th_ref_z[valid]
                w_g[valid, p] = np.interp(zv, zp, w_sl[:, p])
                vs_g[valid, p] = np.interp(zv, zp, vs_sl[:, p])
                qc_g[valid, p] = np.interp(zv, zp, qc_sl[:, p])
                qr_g[valid, p] = np.interp(zv, zp, qr_sl[:, p])
                cy_g[valid, p] = np.interp(zv, zp, cy_sl[:, p])

            # Replace NaN (underground) with None for compact JSON
            def _pack(arr, dec=1):
                out_r = []
                for row in arr:
                    out_r.append([None if np.isnan(x) else round(float(x), dec) for x in row])
                return out_r

            # Coarse airflow vectors (every 4th horiz, every 3rd vert)
            vecs = []
            for ki in range(1, nz_out, 3):
                for p in range(2, ns_n - 1, 4):
                    if not np.isnan(vs_g[ki, p]):
                        vecs.append([p, ki, round(float(vs_g[ki, p]), 1), round(float(w_g[ki, p]), 1)])

            frames.append({
                "t": ts,
                "w_max": round(float(np.nanmax(w_g)), 1),
                "dth_min": round(float(np.nanmin(dth_g[:6, :])), 1),
                "cyc_max": round(float(np.nanmax(cy_g[:10, :])), 3),
                "dth": _pack(dth_g, 1),
                "w": _pack(w_g, 1),
                "qc": _pack(qc_g, 2),
                "qr": _pack(qr_g, 2),
                "cyc": _pack(cy_g, 3),
                "vecs": vecs,
            })
            ds.close()

        valley_out["scenarios"][skey] = frames
        if not valley_out["times"]:
            valley_out["times"] = tlist

    payload["valley_111m"] = valley_out

    # ------------------------------------------------------------------
    # PART 2: CM1 25 m Eye-Centered Vertical Cross-Section (W -> E through funnel eye)
    # ------------------------------------------------------------------
    cm1_runs = {
        "ctrl": "/home/bennyistanto/wrf_runs/cm1_25m_ctrl",
        "coolsawah": "/home/bennyistanto/wrf_runs/cm1_25m_coolsawah",
    }
    x_rel_km = np.round(np.linspace(-1.0, 1.0, 41), 2)   # 50 m spacing across ±1.0 km
    z_agl_km = np.round(np.linspace(0.02, 3.02, 26), 2)  # 120 m vertical spacing up to 3.0 km AGL
    core_out = {
        "x_km": x_rel_km.tolist(),
        "z_km": z_agl_km.tolist(),
        "times_min": [],
        "runs": {},
    }
    want_min = {4, 6, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24}

    for rkey, folder in cm1_runs.items():
        files = sorted(glob.glob(f"{folder}/cm1out_t*.nc"))
        frames = []
        tlist = []
        for f in files:
            ds = xr.open_dataset(f)
            tm = int(round(float(ds["time"][0]) / 60.0))
            if tm not in want_min:
                ds.close()
                continue
            tlist.append(tm)
            xh, yh, zh = ds["xh"].values, ds["yh"].values, ds["zh"].values
            xf, yf = ds["xf"].values, ds["yf"].values
            kz = np.where(zh <= 3.25)[0]
            zk = zh[kz]

            # Center slice on minimum surface pressure (the true dynamic eye!)
            dp0 = ds["prspert"].isel(time=0, zh=0).values / 100.0
            inner_y = np.where(np.abs(yh) <= 1.2)[0]
            inner_x = np.where(np.abs(xh) <= 1.2)[0]
            sub_dp = dp0[np.ix_(inner_y, inner_x)]
            jy_loc, ix_loc = np.unravel_index(np.argmin(sub_dp), sub_dp.shape)
            jy = int(inner_y[jy_loc])
            xc = float(xh[inner_x[ix_loc]])

            # Extract W-E cross-section at y = yh[jy]
            thp = ds["thpert"].isel(time=0, zh=kz, yh=jy).values
            dp = ds["prspert"].isel(time=0, zh=kz, yh=jy).values / 100.0
            w = ds["winterp"].isel(time=0, zh=kz, yh=jy).values
            u = ds["uinterp"].isel(time=0, zh=kz, yh=jy).values
            qc = ds["qc"].isel(time=0, zh=kz, yh=jy).values * 1000.0
            qr = (ds["qr"].isel(time=0, zh=kz, yh=jy).values + ds["qg"].isel(time=0, zh=kz, yh=jy).values) * 1000.0
            jy_f = int(np.argmin(np.abs(yf - yh[jy])))
            zv = -ds["zvort"].isel(time=0, zh=kz, yf=jy_f).values  # cyclonic positive

            # Bilinear-ish 1D-then-1D interpolation onto (z_agl_km, x_rel_km + xc)
            x_targ = x_rel_km + xc
            def _interp2d(field, x_src):
                tmp = np.array([np.interp(x_targ, x_src, field[k]) for k in range(len(zk))])
                out_a = np.array([np.interp(z_agl_km, zk, tmp[:, ix]) for ix in range(len(x_targ))]).T
                return out_a

            thp_g = _interp2d(thp, xh)
            dp_g = _interp2d(dp, xh)
            w_g = _interp2d(w, xh)
            u_g = _interp2d(u, xh)
            qc_g = _interp2d(qc, xh)
            qr_g = _interp2d(qr, xh)
            cy_g = np.maximum(0.0, _interp2d(zv, xf))

            vecs = []
            for ki in range(1, len(z_agl_km), 3):
                for ix in range(2, len(x_rel_km) - 1, 4):
                    vecs.append([ix, ki, round(float(u_g[ki, ix]), 1), round(float(w_g[ki, ix]), 1)])

            frames.append({
                "t": tm,
                "dp_min": round(float(dp_g.min()), 2),
                "cyc_max": round(float(cy_g.max()), 2),
                "thp_min": round(float(thp_g[:4, :].min()), 2),
                "w_max": round(float(w_g.max()), 1),
                "thp": _r(thp_g, 2),
                "dp": _r(dp_g, 1),
                "w": _r(w_g, 1),
                "qc": _r(qc_g, 2),
                "qr": _r(qr_g, 2),
                "cyc": _r(cy_g, 2),
                "vecs": vecs,
            })
            ds.close()

        core_out["runs"][rkey] = frames
        if not core_out["times_min"]:
            core_out["times_min"] = tlist

    payload["core_25m"] = core_out
    out = OUT_DIR / "vertical_slices.json"
    out.write_text(json.dumps(payload, separators=(",", ":")))
    print(f"Wrote {out.name} ({out.stat().st_size/1024:.0f} KB)")


if __name__ == "__main__":
    import sys
    only = set(sys.argv[1:])
    if not only or "terrain" in only:
        export_basin_terrain()
    if not only or "wrf" in only:
        export_wrf_d05_cube()
    if not only or "cm1" in only:
        export_cm1_25m_cube()
    if not only or "timelines" in only:
        export_timelines()
    if not only or "slices" in only:
        export_vertical_slices()
    print("ALL DASHBOARD DATA EXPORTED CLEANLY!")
