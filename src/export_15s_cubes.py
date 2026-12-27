"""Export compact true 15-second 3D atmospheric cubes for Observable Framework dashboard.

Reads 15-second WRF `aux15s_d01_*` bundles (241 frames, 08:06:00 to 09:06:00 UTC) into
per-scenario lazy-loaded JSON files (`dashboard/src/data/wrf_d05_<scenario>.json`, ~1.2 MB each)
and 15-second CM1 `cm1out_t*.nc` files (97 frames, 0 to 24 min) into `cm1_25m_cube.json`.
"""

from __future__ import annotations

import argparse
import glob
import json
from pathlib import Path
import numpy as np
import xarray as xr

REPO = Path("/mnt/c/Users/benny/OneDrive/Documents/Github/ai2les-rancaekek")
OUT_DIR = REPO / "dashboard" / "src" / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)

WRF_ORIG_DIRS = {
    "ctrl": "/home/bennyistanto/wrf_runs/les_ctrl/wrf_d05_111m_les",
    "obs_guided": "/home/bennyistanto/wrf_runs/les_obs_guided/wrf_d05_111m_les",
    "nofactory": "/home/bennyistanto/wrf_runs/nofactory_diurnal/wrf_d05_111m_les",
    "flatcaldera": "/home/bennyistanto/wrf_runs/les_flatcaldera/wrf_d05_111m_les",
}


def _r(arr, dec=1):
    return np.round(np.asarray(arr, dtype=np.float64), dec).tolist()


def export_wrf_scenario_15s(scenario: str, aux_dir: str) -> Path:
    """Export one 111 m WRF-LES scenario at true 15-second cadence (08:06:00 to 09:06:00 UTC)."""
    orig_dir = WRF_ORIG_DIRS[scenario]
    f0 = sorted(glob.glob(f"{orig_dir}/wrfout_d01_*"))[0]
    ds0 = xr.open_dataset(f0)
    p0 = ds0["PSFC"].isel(Time=0).values / 100.0
    t2_0 = ds0["T2"].isel(Time=0).values - 273.15
    hgt = ds0["HGT"].isel(Time=0).values
    ny, nx = hgt.shape
    ds0.close()

    dx = 111.111
    pad = 10
    x_km = (np.arange(nx) - (nx - 1) / 2.0) * 0.111111
    y_km = (np.arange(ny) - (ny - 1) / 2.0) * 0.111111

    z_idx_cld = [6, 10, 14, 18, 22, 26, 30, 34]   # ~0.8 to ~6.8 km AGL
    z_idx_rn = [1, 4, 8, 12, 16]                  # near ground to ~2.2 km AGL

    aux_files = sorted(glob.glob(f"{aux_dir}/aux15s_d01_*"))
    if not aux_files:
        raise FileNotFoundError(f"No aux15s_d01_* files in {aux_dir}")

    frames = []
    times_list = []
    rain_hist: list[np.ndarray] = []

    for fp in aux_files:
        ds = xr.open_dataset(fp)
        n_t = ds.sizes["Time"]
        for ti in range(n_t):
            t_raw = ds["Times"].isel(Time=ti).values
            t_str = t_raw.tobytes().decode("utf-8").strip() if hasattr(t_raw, "tobytes") else str(t_raw)
            hms = t_str.split("_")[-1][:8]  # HH:MM:SS
            if not ("08:06:00" <= hms <= "09:06:00"):
                continue
            if times_list and times_list[-1] == hms:
                continue

            u3 = ds["U"].isel(Time=ti).values
            v3 = ds["V"].isel(Time=ti).values
            w3 = ds["W"].isel(Time=ti).values
            ph = (ds["PH"].isel(Time=ti).values + ds["PHB"].isel(Time=ti).values) / 9.81
            z_mid = 0.5 * (ph[:-1] + ph[1:])
            ps = ds["PSFC"].isel(Time=ti).values / 100.0
            dp_raw = ps - p0
            dp = dp_raw - np.median(dp_raw[pad:-pad, pad:-pad])

            t2_c = ds["T2"].isel(Time=ti).values - 273.15
            dt2 = t2_c - t2_0

            rainnc = ds["RAINNC"].isel(Time=ti).values
            rain_hist.append(rainnc.copy())
            if len(rain_hist) >= 5:
                rain_rate = np.maximum(0.0, (rainnc - rain_hist[-5]) * 60.0)  # 1-min rolling mm/h
            elif len(rain_hist) >= 2:
                rain_rate = np.maximum(0.0, (rainnc - rain_hist[-2]) * 240.0)
            else:
                rain_rate = np.zeros_like(rainnc)

            qcld = (ds["QCLOUD"].isel(Time=ti).values + ds["QICE"].isel(Time=ti).values) * 1000.0
            qrain = (ds["QRAIN"].isel(Time=ti).values + ds["QGRAUP"].isel(Time=ti).values) * 1000.0

            # Low-level vortex column (k=0..12, ~15 m to ~1.2 km AGL) for accurate storm-core tracking
            u0 = 0.5 * (u3[0, :, :-1] + u3[0, :, 1:])
            v0 = 0.5 * (v3[0, :-1, :] + v3[0, 1:, :])
            zv0 = np.gradient(v0, dx, axis=1) - np.gradient(u0, dx, axis=0)
            sub = zv0[pad:-pad, pad:-pad]
            max_cyc = float(-sub.min())
            max_anti = float(sub.max())

            # Column-min clockwise vorticity across lowest ~1.2 km so surface friction never drops the vortex core
            zv_col_min = zv0.copy()
            for kv in (3, 6, 9, 12):
                uk = 0.5 * (u3[kv, :, :-1] + u3[kv, :, 1:])
                vk = 0.5 * (v3[kv, :-1, :] + v3[kv, 1:, :])
                zvk = np.gradient(vk, dx, axis=1) - np.gradient(uk, dx, axis=0)
                zv_col_min = np.minimum(zv_col_min, zvk)

            mask_v = np.zeros_like(zv_col_min, dtype=bool)
            mask_v[pad:-pad:2, pad:-pad:2] = zv_col_min[pad:-pad:2, pad:-pad:2] <= -0.025
            js, is_ = np.where(mask_v)
            if len(js) > 36:
                order = np.argsort(zv_col_min[js, is_])[:36]  # most negative (strongest clockwise)
                js, is_ = js[order], is_[order]
            vort_pts = [
                [round(float(x_km[ii]), 2), round(float(y_km[jj]), 2),
                 round(float(z_mid[3, jj, ii]) / 1000.0, 2), round(float(zv_col_min[jj, ii]), 3)]
                for jj, ii in zip(js, is_)
            ]

            max_w = float(w3[:, pad:-pad, pad:-pad].max())

            # Compact 3D clouds (~80 strongest puffs across 8 altitude layers)
            cld_pts = []
            for k in z_idx_cld:
                sl = qcld[k]
                mask = np.zeros_like(sl, dtype=bool)
                mask[pad:-pad:6, pad:-pad:6] = sl[pad:-pad:6, pad:-pad:6] >= 0.35
                js, is_ = np.where(mask)
                if len(js) > 12:
                    order = np.argsort(sl[js, is_])[-12:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    cld_pts.append([
                        round(float(x_km[ii]), 1),
                        round(float(y_km[jj]), 1),
                        round(float(z_mid[k, jj, ii]) / 1000.0, 2),
                        round(float(sl[jj, ii]), 1),
                    ])

            # Compact 3D falling rain curtains (~36 strongest shafts across 5 layers)
            rn_pts = []
            for k in z_idx_rn:
                sl = qrain[k]
                mask = np.zeros_like(sl, dtype=bool)
                mask[pad:-pad:6, pad:-pad:6] = sl[pad:-pad:6, pad:-pad:6] >= 0.70
                js, is_ = np.where(mask)
                if len(js) > 8:
                    order = np.argsort(sl[js, is_])[-8:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    rn_pts.append([
                        round(float(x_km[ii]), 1),
                        round(float(y_km[jj]), 1),
                        round(float(z_mid[k, jj, ii]) / 1000.0, 2),
                        round(float(sl[jj, ii]), 1),
                    ])

            # Compact 2D near-surface environment grids (stride 14 -> 13x15, smoothly interpolated in Three.js)
            ws = 14
            u_grid = _r(u0[::ws, ::ws], 1)
            v_grid = _r(v0[::ws, ::ws], 1)
            dt2_grid = _r(dt2[::ws, ::ws], 1)
            vk0_max = float(np.hypot(u0, v0)[pad:-pad, pad:-pad].max())
            v10_max = float(np.hypot(ds["U10"].isel(Time=ti).values, ds["V10"].isel(Time=ti).values)[pad:-pad, pad:-pad].max())
            cld_frac = float((qcld[:, pad:-pad, pad:-pad].max(axis=0) >= 0.25).mean())

            times_list.append(hms)
            frames.append({
                "t": hms,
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
                "clouds": cld_pts,
                "rain_3d": rn_pts,
                "u_s": u_grid,
                "v_s": v_grid,
                "dt2_s": dt2_grid,
            })
        ds.close()

    payload = {
        "scenario": scenario,
        "dt_sec": 15,
        "times": times_list,
        "frames": frames,
    }
    out = OUT_DIR / f"wrf_d05_{scenario}.json"
    out.write_text(json.dumps(payload, separators=(",", ":")))
    print(f"Wrote {out.name}: {len(frames)} frames (15s), {out.stat().st_size / 1024:.0f} KB")
    return out


def export_cm1_15s(ctrl_dir: str, cool_dir: str) -> Path:
    """Export 25 m CM1 CTRL and COOL-SAWAH at true 15-second cadence (97 frames, 0 to 24 min)."""
    runs = {"ctrl": ctrl_dir, "coolsawah": cool_dir}
    out_data = {"dt_sec": 15, "runs": {}, "times_min": []}

    for key, folder in runs.items():
        files = sorted(glob.glob(f"{folder}/cm1out_t*.nc"))
        if not files:
            raise FileNotFoundError(f"No cm1out_t*.nc in {folder}")
        frames = []
        tlist = []
        for f in files:
            ds = xr.open_dataset(f)
            tm = round(float(ds["time"][0]) / 60.0, 2)
            tlist.append(tm)
            xf, yf = ds["xf"].values, ds["yf"].values
            xh, yh, zh = ds["xh"].values, ds["yh"].values, ds["zh"].values
            ixf = np.where(np.abs(xf) <= 1.15)[0]
            iyf = np.where(np.abs(yf) <= 1.15)[0]
            ixh = np.where(np.abs(xh) <= 1.15)[0]
            iyh = np.where(np.abs(yh) <= 1.15)[0]
            kz = np.where(zh <= 3.6)[0]

            zv = ds["zvort"].isel(time=0, zh=kz, yf=iyf, xf=ixf).values
            dp = ds["prspert"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values / 100.0
            w = ds["winterp"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values
            qc = ds["qc"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values * 1000.0
            qr = (ds["qr"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values + ds["qg"].isel(time=0, zh=kz, yh=iyh, xh=ixh).values) * 1000.0
            thp0 = ds["thpert"].isel(time=0, zh=0, yh=iyh, xh=ixh).values
            dbz0 = ds["dbz"].isel(time=0, zh=0, yh=iyh, xh=ixh).values
            u10 = ds["u10"].isel(time=0, yh=iyh, xh=ixh).values
            v10 = ds["v10"].isel(time=0, yh=iyh, xh=ixh).values
            spd10 = np.hypot(u10, v10)

            # Compact low-level cyclonic funnel core points (top 18 near ground for exact tracking)
            sl0 = zv[0]
            js, is_ = np.where(sl0 <= -0.18)
            if len(js) > 18:
                order = np.argsort(sl0[js, is_])[:18]
                js, is_ = js[order], is_[order]
            funnel = [
                [round(float(xf[ixf[ii]]), 3), round(float(yf[iyf[jj]]), 3),
                 round(float(zh[kz[0]]), 3), round(float(sl0[jj, ii]), 2)]
                for jj, ii in zip(js, is_)
            ]

            # Compact 3D wall cloud & condensation funnel (~55 points)
            clouds = []
            for ki in range(0, len(kz), 2):
                slc = qc[ki]
                mask = np.zeros_like(slc, dtype=bool)
                mask[::4, ::4] = slc[::4, ::4] >= 0.25
                js, is_ = np.where(mask)
                if len(js) > 10:
                    order = np.argsort(slc[js, is_])[-10:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    clouds.append([
                        round(float(xh[ixh[ii]]), 2),
                        round(float(yh[iyh[jj]]), 2),
                        round(float(zh[kz[ki]]), 2),
                        round(float(slc[jj, ii]), 1),
                    ])

            # Compact 3D rain curtain (~20 points)
            rain_3d = []
            for ki in range(0, len(kz), 3):
                slr = qr[ki]
                mask = np.zeros_like(slr, dtype=bool)
                mask[::5, ::5] = slr[::5, ::5] >= 1.2
                js, is_ = np.where(mask)
                if len(js) > 6:
                    order = np.argsort(slr[js, is_])[-6:]
                    js, is_ = js[order], is_[order]
                for jj, ii in zip(js, is_):
                    rain_3d.append([
                        round(float(xh[ixh[ii]]), 2),
                        round(float(yh[iyh[jj]]), 2),
                        round(float(zh[kz[ki]]), 2),
                        round(float(slr[jj, ii]), 1),
                    ])

            ws = 6  # ~15x15 smooth floor grid
            frames.append({
                "t": tm,
                "cyc_max": round(float(-zv[0].min()), 3),
                "dp_min": round(float(dp[0].min()), 2),
                "v10_max": round(float(spd10.max()), 1),
                "w_max": round(float(w.max()), 1),
                "thp_min": round(float(thp0.min()), 2),
                "dbz_max": round(float(dbz0.max()), 1),
                "funnel": funnel,
                "clouds": clouds,
                "rain_3d": rain_3d,
                "u10": _r(u10[::ws, ::ws], 1),
                "v10": _r(v10[::ws, ::ws], 1),
                "thp_s": _r(thp0[::ws, ::ws], 1),
                "dbz_s": _r(dbz0[::ws, ::ws], 0),
            })
            ds.close()

        out_data["runs"][key] = frames
        if not out_data["times_min"]:
            out_data["times_min"] = tlist

    out = OUT_DIR / "cm1_25m_cube.json"
    out.write_text(json.dumps(out_data, separators=(",", ":")))
    print(f"Wrote {out.name}: {len(out_data['times_min'])} frames (15s), {out.stat().st_size / 1024:.0f} KB")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--wrf", nargs=2, metavar=("SCENARIO", "AUX_DIR"))
    ap.add_argument("--cm1", nargs=2, metavar=("CTRL_DIR", "COOL_DIR"))
    args = ap.parse_args()
    if args.wrf:
        export_wrf_scenario_15s(args.wrf[0], args.wrf[1])
    if args.cm1:
        export_cm1_15s(args.cm1[0], args.cm1[1])


if __name__ == "__main__":
    main()
