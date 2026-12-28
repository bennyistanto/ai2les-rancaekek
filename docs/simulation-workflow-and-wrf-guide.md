# End-to-End Simulation Workflow & WRF/CM1 Configuration Guide

> **Purpose:** A practical, reproducible playbook covering the full pipeline for the 21 February 2024 Rancaekek *puting beliung* study: open data acquisition, Python-to-WRF preprocessing, stable volcanic-terrain WRF-LES (`9 km → 37 m`) and CM1 (`50 m → 25 m`) configuration, dashboard data export, and the main numerical pitfalls learned along the way.

*(For compiling WRF `v4.8.1`, WPS, and CM1 `cm1r22.0` on Debian WSL2 from scratch, see [wsl2-wrf-cm1-setup.md](wsl2-wrf-cm1-setup.md). For scientific results and analysis, see [rancaekek-puting-beliung-report.md](rancaekek-puting-beliung-report.md).)*

---

## 1. End-to-End Execution Order

```text
[1. Open Data Fetch]          src/data/*.py
         │
         ▼
[2. Python -> WPS Bridge]     src/wps_bridge/arco_to_wps.py
         │                    (writes Fortran FILE:YYYY-MM-DD_HH directly from ARCO-ERA5)
         ▼
[3. WPS Geogrid & Surface]    geogrid.exe + src/wps_bridge/geo_surgery.py
         │                    (injects 30 m GLO-30 DEM + 10 m ESA WorldCover + slope limiter)
         ▼
[4. Nested WRF v4.8.1]        d01–d03 (9->3->1 km) -> ndown -> d04 (333 m) -> d05 (111 m) -> d06 (37 m)
         │
         ▼
[5. Storm-Locked CM1 LES]     50 m & 25 m cm1r22.0 (valley sounding + custom iinit=12 boundary patch)
         │
         ▼
[6. Verification Notebooks]   notebooks/01..09 (*.ipynb -> figures/01..21.png)
         │
         ▼
[7. Interactive Dashboard]    src/export_dashboard_data.py + export_15s_cubes.py + export_admin_boundaries.py + export_terrain_textures.py
                              -> cd dashboard && npm run build
```

---

## 2. Step-by-Step Scripts to Run

### Step 1: Environment & API Setup
Create the Python analysis environment (WSL2 Debian or Linux/Windows):
```bash
mamba env create -f environment.yml
mamba activate ai2les-rancaekek
```
Copy `.env.example` to `.env` if you have optional Google Earth Engine (`GEE_PROJECT_ID`) access for `WeatherNext 3 (0.05° / 0.1°)`. All other datasets (`ARCO-ERA5`, `PARDIG-NRT`, `SatWeave`, `Himawari-9`, `Open-Meteo UKMO`, `Copernicus GLO-30`, `ESA WorldCover`, `Sentinel-1/2`) are 100% public without paid credentials.

### Step 2: Open-Data Acquisition (`src/data/`)
All event metadata, reference pins (`EVENT_CENTER`, `KAHATEX_LAT/LON`, `ITB_SWATH_LATLON`), and bounding boxes live in [src/config.py](../src/config.py).

| Order | Script | Dataset & Resolution | Role in Pipeline |
| :---: | :--- | :--- | :--- |
| 1 | [src/data/pardig.py](../src/data/pardig.py) | Google DeepMind `PARDIG-NRT` (`0.1°`, 15 min) | Observed rainfall timing (`0.0 mm/h` pre-15:30 WIB, `14.36 mm/h` burst) |
| 2 | [src/data/satweave.py](../src/data/satweave.py) | `SatWeave` IR/WV (`0.04°`, 30 min) | Basin-wide overshooting-top brightness temperature |
| 3 | [src/data/himawari.py](../src/data/himawari.py) | AWS `noaa-himawari9` (`500 m` B03, `2 km` B13, 10 min) | Rapid cloud-top cooling (`-76.2 °C`) and parallax check |
| 4 | [src/data/era5.py](../src/data/era5.py) | Google Cloud `ARCO-ERA5` (`0.25°`, 37 pressure levels + 4 soil layers) | 3D initial and lateral boundary conditions for WRF |
| 5 | [src/data/weathernext3_ee.py](../src/data/weathernext3_ee.py) | DeepMind `WeatherNext 3` (`0.05°` / `0.1°` via GEE) | High-res AI forecast benchmark (`p10–p90` uncertainty fan) |
| 6 | [src/data/openmeteo_ukmo.py](../src/data/openmeteo_ukmo.py) | UK Met Office Global Deterministic (`10 km`) | Deterministic global NWP benchmark |
| 7 | [src/data/surface_eo.py](../src/data/surface_eo.py) | Copernicus `GLO-30` (`30 m` DEM) & `ESA WorldCover` (`10 m`) | Real topography & urban/paddy land cover injected into WRF |
| 8 | [src/data/sentinel_eo.py](../src/data/sentinel_eo.py) | Planetary Computer `Sentinel-2 L2A` (`10 m`) | Optical land-use & NDVI verification over PT. Kahatex |
| 9 | [src/data/sentinel1_sar.py](../src/data/sentinel1_sar.py) | Planetary Computer `Sentinel-1 RTC SAR` (`10 m`, Orbit 98) | Cloud-free structural roof-change verification (26 h post-event) |

### Step 3: Python-to-WRF Bridge & High-Resolution Surface Surgery (`src/wps_bridge/`)
1. **Skip `ungrib.exe` with [src/wps_bridge/arco_to_wps.py](../src/wps_bridge/arco_to_wps.py):** Reads `ARCO-ERA5` directly via `xarray` and writes Big-Endian Fortran WPS Intermediate records (`FILE:2024-02-21_00` through `FILE:2024-02-21_12`) containing all 37 pressure levels, 4 soil temperature/moisture layers (`ST/SM`), `SKINTEMP`, `LANDSEA`, `PMSL`, `PSFC`, `SOILHGT`, `TT`, `UU`, `VV`, `GHT`, and `RH`.
2. **Run `geogrid.exe`** using [wrf_configs/namelist.wps](../wrf_configs/namelist.wps) (`d01` to `d05` / `d06`).
3. **Inject `30 m` DEM & `10 m` WorldCover with [src/wps_bridge/geo_surgery.py](../src/wps_bridge/geo_surgery.py):** Replaces default coarse GMTED2010 (~900 m) and MODIS (~1 km) inside `geo_em.d04.nc`, `geo_em.d05.nc`, and `geo_em.d06.nc`. Supports three reproducible modes:
   * `mode="ctrl"` (real `30 m` volcanoes + `10 m` built-up urban/industrial footprint)
   * `mode="nofactory"` (converts MODIS class `13` urban pixels in East Bandung back to class `12` flooded rice paddies)
   * `mode="flatcaldera"` (reduces surrounding volcanic relief above `700 m` by 50%)
   * Automatically applies the **selective steep-slope CFL limiter** (`|Δh / Δx| > 0.28`) to prevent vertical terrain-following blowups on volcanic cliffs while leaving the valley floor untouched.
4. **Run `metgrid.exe`** to combine `FILE:*` and the upgraded `geo_em.*` files.

### Step 4: Nested WRF `v4.8.1` Execution (`wrf_configs/`)
Run all active WRF directories on native Linux `ext4` (`~/wrf_runs`, never `/mnt/c`) after loading `source ~/Build_WRF/wrf_env.sh`.

1. **Outer 3-domain baseline (`d01 9 km → d02 3 km → d03 1 km`, `00:00–12:00 UTC`):**
   * Config: [wrf_configs/namelist.input.ctrl](../wrf_configs/namelist.input.ctrl)
   * Run `mpirun -np 8 ./real.exe` then `mpirun -np 36 ./wrf.exe`.
2. **One-way `ndown.exe` cascade (`d03 1 km → d04 333 m → d05 111 m LES → d06 37 m LES`):**
   * Why one-way `ndown.exe` instead of 5-way online nesting? On a desktop workstation, decoupling `d04`, `d05`, and `d06` lets you reuse `d03` boundaries across multiple experiments (`CTRL`, `NO-FACTORY`, `SMOOTHED-CALDERA`, `Thompson mp=8`, `Obs-Guided`) without re-running the 12-hour outer domains.
   * Reference namelists: [namelist.input.ctrl](../wrf_configs/namelist.input.ctrl), [namelist.input.nofactory](../wrf_configs/namelist.input.nofactory), [namelist.input.flatcaldera](../wrf_configs/namelist.input.flatcaldera).
3. **Sensitivity & observation-guided runs (`d03` & `d05`):**
   * **4-Member Perturbed Inflow Ensemble (`1 km d03`, `05:00–09:30 UTC`):** Perturbs `wrfinput_d01` inside `0 to 2.5 km AGL` with a linear vertical taper (`1.0` at ground to `0.0` at `2.5 km`) across four envelopes: `ens_warm_moist` (`+1.2 K, +6% q`), `ens_cool_dry` (`-1.2 K, -6% q`), `ens_east_inflow` (`-1.5 m/s U, +1.0 m/s V`), and `ens_west_inflow` (`+1.5 m/s U, -1.0 m/s V`).
   * **Thompson Microphysics (`1 km d03`, `mp_physics = 8`):** Identical to `CTRL` `05:00–09:30 UTC` with Morrison (`10`) swapped to Thompson (`8`) to test cold-pool and track sensitivity.
   * **Satellite Rain Nudging (`PARDIG-LHN`):** Implemented in [src/wps_bridge/pardig_lhn.py](../src/wps_bridge/pardig_lhn.py) (`grid_fdda = 1`). Nudging toward coarse dry ERA5 during dry pre-storm hours damped local basin convergence, so free-running `d03` performed better.
   * **Observation-Guided `NW → SE` Reconstruction (`les_obs_guided`, `111 m d05`):** Applies three transparent constraints to `d05`'s `wrfinput` and mass-coupled `wrfbdy` (`U_B*/V_B*` coupled with `MUB + MU_B*`): (a) smooth `1.5–5.5 km` steering shift (`+5.2 U, -4.8 V`) matching ITB's observed `~11–14 km/h` `NW → SE` flanking-line propagation while preserving `0–500 m` valley flow, (b) restoring clear-sky pre-`15:30 WIB` valley warmth (`23.6 → 27.1 °C`) over prematurely rain-cooled PT. Kahatex pixels, and (c) a gentle `+1.6 K / +10% q` trigger just NW of Desa Sayang. This locks the mature `111 m` clockwise core within `0.88 km` of PT. Kahatex and walks it `NW → SE` along ITB's observed corridor.

### Complete Scenario & Experiment Matrix (All 10 Runs)

| # | Scenario | Model & Grid | Time Window (UTC / WIB) | Key Config Difference vs. `CTRL` |
| :---: | :--- | :---: | :---: | :--- |
| 1 | **`CTRL` (Free-Running Baseline)** | WRF `9 km → 37 m` (`d01–d06`) | `00:00–12:00` (`07:00–19:00`) | Real `30 m` DEM + `10 m` WorldCover, SLUCM (`1`), Morrison (`10`) |
| 2 | **`NO-FACTORY` (Short 70-min)** | WRF `111 m` (`d05`) | `08:00–09:10` (`15:00–16:10`) | Urban class `13 → 12` (*sawah*), `sf_urban_physics = 0` on `d05` only |
| 3 | **`NO-FACTORY` (Full-Day 6.5 h)** | WRF `1 km → 333 m → 111 m` | `03:00–09:30` (`10:00–16:30`) | Urban class `13 → 12`, `sf_urban_physics = 0` from morning sunshine onward |
| 4 | **`SMOOTHED-CALDERA`** | WRF `111 m` (`d05`) | `08:00–09:10` (`15:00–16:10`) | Volcanic relief above `700 m` halved (`-50%`) via `geo_surgery.py` |
| 5 | **`Obs-Guided` (`les_obs_guided`)** | WRF `111 m` (`d05`) | `08:00–09:10` (`15:00–16:10`) | `1.5–5.5 km` `NW → SE` steering + restored Kahatex warmth + Sayang trigger |
| 6 | **4-Member Perturbed Ensemble** | WRF `1 km` (`d03`) | `05:00–09:30` (`12:00–16:30`) | `0–2.5 km` tapered `±1.2 K / ±6% q` and `±1.5 U / ∓1.0 V` at `05:00 UTC` |
| 7 | **`PARDIG-LHN`** | WRF `1 km` (`d03`) | `05:00–09:30` (`12:00–16:30`) | `grid_fdda = 1` nudging via `wrffdda_d01` (`pardig_lhn.py`) |
| 8 | **Thompson Microphysics** | WRF `1 km` (`d03`) | `05:00–09:30` (`12:00–16:30`) | `mp_physics = 8` (Thompson) instead of `10` (Morrison) |
| 9 | **CM1 Stationary Core Suite** | CM1 `100 m / 50 m / 25 m` | `0–24 min` | `CTRL` vs. `COOL-SAWAH` (`-2.5 °C` PBL) vs. `NO-BOUNDARY` (`U0 = 0`) |
| 10 | **CM1 Translating `NW → SE` Core** | CM1 `25 m` | `0–24 min` | `imove = 1`, `umove = 3.57`, `vmove = -2.15` (`15 km/h` toward `121°`, `bbc = 3`) |

### Step 5: Storm-Locked `50 m` & `25 m` CM1 Core Microscope (`cm1_configs/`)
To resolve the `~150 m` funnel core cleanly without `111 m` grid averaging:
1. Apply [cm1_configs/init3d_rancaekek_iinit12.patch](../cm1_configs/init3d_rancaekek_iinit12.patch) to `CM1 cm1r22.0` (`init3d.F`) and recompile `cm1.exe`. This custom `iinit = 12` option initializes a clean low-level caldera shear-line boundary with a warm updraft seed (and supports the `NO-BOUNDARY` null control by setting boundary shear to zero).
2. Run with the extracted `681 m` valley sounding ([input_sounding_wrfd03_08Z_675m](../cm1_configs/input_sounding_wrfd03_08Z_675m) for `CTRL`; [input_sounding_wrfd03_08Z_coolsawah](../cm1_configs/input_sounding_wrfd03_08Z_coolsawah) for `COOL-SAWAH`) and [namelist.input.50m](../cm1_configs/namelist.input.50m) / [namelist.input.25m](../cm1_configs/namelist.input.25m). An optional translating-frame sensitivity run (`imove = 1`, `umove = 3.57`, `vmove = -2.15`, matching ITB's `15 km/h` `NW → SE` motion with `bbc = 3` surface drag) quantifies the `+30.7 km/h` northeast-flank wind asymmetry (`124.8` vs. `94.2 km/h`).

### Step 6: Verification Notebooks, 15-Second Cube Export & Dashboard Build
1. Run Notebooks `01` through `09` in [notebooks/](../notebooks/) (using diagnostics in [src/diagnostics/indices.py](../src/diagnostics/indices.py)) to regenerate all 22 figures in [figures/](../figures/).
2. **15-Second High-Frequency Output Pipeline (Full Hour `15:06 to 16:06 WIB`):**
   * Writing full 200+ variable `wrfout_d05` files every 15 seconds (~`28.8 s` per write on `211 × 181 × 80`) would make a 1-hour LES run I/O-bound. Instead, configure WRF's runtime I/O stream `auxhist2` with a slim 15-variable field list (`iofields_filename = "my_iofields_15s.txt"`, `auxhist2_interval_s = 15`, `frames_per_auxhist2 = 40`), keeping only `U, V, W, T, P, PB, PH, PHB, QCLOUD, QRAIN, QGRAUP, U10, V10, T2, PSFC` + `REFL_10CM`. This cuts write time **10.5×** (`28.8 s → 2.7 s` per write) and produces **241 frames** (`08:06:00` to `09:06:00 UTC`) across all four `111 m` WRF scenarios (`CTRL`, `Obs-Guided`, `NO-FACTORY`, `SMOOTHED-CALDERA`).
   * For `CM1 25 m`, set `tapfrq = 15.0` to export **97 frames** (`0 to 24 min` at `15 s`) for both `CTRL` and `COOL-SAWAH`.
   * Run [src/export_15s_cubes.py](../src/export_15s_cubes.py) to track the `0 to 1.2 km AGL` column-minimum clockwise vorticity field (`vort`) and pack compact 15-second cubes (`wrf_d05_ctrl.json`, `wrf_d05_obs_guided.json`, `wrf_d05_nofactory.json`, `wrf_d05_flatcaldera.json`, and `cm1_25m_cube.json`).
   * **Full-Domain `CMAX` Storm-Core Tracking (`core_xy`):** To avoid truncation noise from the 40-particle `rain_3d` rendering subset or cyclic single-eddy jumps in surface vorticity, extract each scenario's continuous storm-core centroid directly from the full `200 × 180` 2D column-maximum reflectivity field (`REFL_10CM ≥ 40 dBZ`, `6.0 km` forward/backward entity association radius) across `wrfout_d01_*`, interpolate smoothly onto the 241 15-second timestamps, and store `core_xy` inside each cube. Both `vortexCube3D.js` (3D ground path) and `d3Charts.js` (Section 5 All-Scenario Track Map) consume `core_xy` through one shared `computeWrfTrackPoints()` helper, while short-lived valley-floor vortices (`ζ ≤ -0.035 s⁻¹`, `h < 800 m`) render as translucent spatial footprint swaths.
3. Export remaining web JSONs (including `dashboard/src/data/open_advanced_viz.json` for the interactive 45° Skew-T Log-P sounding and WeatherNext 3 `0.1°` `00Z/03Z/06Z` lead-time explorer), draped BIG boundaries, and high-res 3D terrain textures:
   ```bash
   python src/export_dashboard_data.py        # basin_terrain, timelines, vertical_slices, open_advanced_viz
   python src/export_15s_cubes.py             # 241-frame 15 s WRF d05 cubes & 97-frame 15 s CM1 25 m cube
   python src/export_admin_boundaries.py      # BIG Kecamatan/Kabupaten borders + ITB observed swath
   python src/export_terrain_textures.py      # 1400x1200 10 m WorldCover + 30 m hillshade JPEGs
   ```
4. Build or preview the interactive dashboard:
   ```bash
   cd dashboard
   npm install
   npm run dev     # local preview at http://127.0.0.1:3000/
   npm run build   # production bundle in dashboard/dist/
   ```

---

## 3. WRF Configuration Blueprint (What Works Over Steep Tropical Volcanoes)

Defining a stable, physically accurate WRF setup across a **240× grid cascade (`9 km → 37 m`)** inside a steep tropical volcanic caldera is the trickiest part of this workflow. Below is the exact physics and dynamics table that ran cleanly with **zero CFL crashes**:

### Domain & Timestep Matrix

| Nest | Grid Size (`dx`) | Grid Points (`e_we × e_sn × e_vert`) | Timestep (`dt`) | PBL / Turbulence | Cumulus (`cu_physics`) | Urban Model (`sf_urban_physics`) | Output Cadence |
| :--- | :---: | :---: | :---: | :--- | :---: | :---: | :---: |
| **`d01`** | `9,000 m` | `90 × 90 × 80` | `36 s` | Shin-Hong (`11`) | Tiedtke (`16`) | Off (`0`) | `60 min` |
| **`d02`** | `3,000 m` | `109 × 97 × 80` | `12 s` | Shin-Hong (`11`) | Off (`0`, explicit) | Off (`0`) | `30 min` |
| **`d03`** | `1,000 m` | `151 × 121 × 80` | `4 s` | Shin-Hong (`11`) | Off (`0`, explicit) | SLUCM (`1`) | `15 min` |
| **`d04`** | `333 m` | `169 × 145 × 80` | `1.5 s` | Shin-Hong (`11`) | Off (`0`, explicit) | SLUCM (`1`) | `5 min` |
| **`d05`** | `111 m` | `211 × 181 × 80` | `0.5 s` | **3D LES (`0`, `km_opt=2`)** | Off (`0`, explicit) | SLUCM (`1`) | `15 s` (`auxhist2`, 241 frames) & `2 min` (`wrfout`) |
| **`d06`** | `37 m` | `151 × 151 × 80` | `0.2 s` | **3D LES (`0`, `km_opt=2`)** | Off (`0`, explicit) | SLUCM (`1`) | `1 min` |
| **`CM1 25 m`** | `25 m` | Stretched core (`2.2 × 2.2 km` uniform) | `0.25 s` | **TKE LES + Morrison** | Off (explicit) | Sounding PBL | `15 s` (`tapfrq = 15.0`, 97 frames) |

### Critical `namelist.input` Choices & Why Each One Matters

1. **WRF Version (`v4.8.1` vs. older `v4.6.x`):**
   * Use `v4.8.1` or newer when combining **Shin-Hong PBL (`bl_pbl_physics = 11`)** with **Noah-MP (`sf_surface_physics = 4`) + SLUCM (`sf_urban_physics = 1`)**, as `v4.8.1` fixes `hfxpbl` heat-flux scaling and Noah-MP urban canopy bugs present in `v4.6.1`.
2. **Vertical Grid (`80` Stretched Levels):**
   * `auto_levels_opt = 2`, `dzbot = 20`, `dzstretch_s = 1.08`, `dzstretch_u = 1.10`, `p_top_requested = 5000` (`50 hPa`).
   * Keeps the first model level near `~10 m AGL` and places ~18 levels inside the lowest `1 km` to resolve shallow volcanic shear and urban boundary layers.
3. **Microphysics (`mp_physics = 10` Morrison vs. `mp_physics = 8` Thompson):**
   * **Morrison 2-moment (`mp_physics = 10`)** produced the best timing (`15:30–15:45 WIB`) and closest match to PT. Kahatex (`3.0 km`).
   * **Thompson (`mp_physics = 8`)** was tested in a dedicated sensitivity run: it produced a milder cold pool (`-5.01 °C` vs. `-6.34 °C`) and weaker `15:30–15:45 WIB` updrafts (`19.6` vs. `30.8 m/s`), shifting the core `8.1 km` south.
4. **Volcanic Radiation & Topography (`RRTMG` + Shadowing):**
   * `ra_lw_physics = 4`, `ra_sw_physics = 4`, `radt = 3` (or `1` on `d05/d06`), **`slope_rad = 1`**, **`topo_shading = 1`**, `shadlen = 25000.`.
   * Essential in steep mountain basins like Bandung so north/south volcanic slopes warm asymmetrically during morning sunshine.
5. **Gray-Zone to True 3D LES Transition (`d04 → d05/d06`):**
   * `d01–d04` (`9 km → 333 m`): `bl_pbl_physics = 11` (Shin-Hong scale-aware PBL), `diff_opt = 2`, `km_opt = 4` (2D Smagorinsky horizontal mixing).
   * `d05–d06` (`111 m` & `37 m`): **`bl_pbl_physics = 0`**, **`diff_opt = 2`**, **`km_opt = 2`** (3D 1.5-order Deardorff TKE subgrid closure), **`mix_isotropic = 0`**.
   * **Never leave `mix_isotropic = 1` on `111 m` LES with `dzbot = 20 m`:** isotropic length scaling ties vertical diffusion to `dx` (`111 m`), over-diffusing shallow near-ground vorticity by more than 5×.
6. **Acoustic & Steep-Terrain Stability (`d05 / d06`):**
   * Raw `30 m` DEM cliffs along Mt. Manglayang (`> 40°` slope) caused `w-cfl = 4.39` crashes at `k = 3` on initial `111 m` runs.
   * Solution that achieved **0 CFL warnings** across every `111 m` and `37 m` run:
     * Selective 5-point terrain Laplacian strictly where `|Δh / Δx| > 0.28` (`geo_surgery.py`)
     * `w_damping = 1`, `damp_opt = 3`, `zdamp = 5000.`, `dampcoef = 0.2`
     * `time_step_sound = 6`, `epssm = 0.5`, `diff_6th_opt = 2`, `diff_6th_factor = 0.06`
     * `moist_adv_opt = 1`, `scalar_adv_opt = 1` (positive-definite advection for microphysics & TKE).

---

## 4. Practical Pitfalls & Lessons Learned (Save Hours of Debugging)

1. **Diagnostic `V10` and `T2` Artifacts When Turning Off SLUCM (`sf_urban_physics = 0`):**
   * Comparing `CTRL` (`sf_urban_physics = 1`) against `NO-FACTORY` (`sf_urban_physics = 0`) using diagnostic `10 m` wind (`U10/V10`) or raw urban-tile `T2` can mislead because SLUCM uses a different urban-canyon similarity formula than Noah-MP cropland.
   * **Fix:** Always verify counterfactual wind and heat differences on **prognostic lowest-model-level winds (`V_k0`, `V_0-100m`)**, **surface energy fluxes (`HFX`, `LH`)**, **vertical updraft (`W`)**, and **valley-averaged `T2m`**.
2. **Short `70-Minute` vs. Full-Day `6.5-Hour` Land-Use Ablations:**
   * Swapping urban pixels to flooded rice paddies only 1 hour before touchdown (`15:00 WIB`) underestimates urban impact because pre-heated afternoon air is already sitting in the valley. Running the land-cover swap from **morning sunshine (`10:00 WIB`, `1 km → 333 m → 111 m`)** revealed the full impact (`-66% HFX`, `-3.9 °C` at `15:00 WIB`, `-54%` `111 m` peak wind, `-83%` strong cyclonic cells).
3. **Why Global Reanalysis Alone Cannot Guarantee Street-Level Track Lock:**
   * Both `ERA5` and `NOAA GFS 0.25°` had `700–500 hPa` winds blowing `SE → NW` while `850 hPa` inflow blew eastward. Free-running simulations without live Doppler radar assimilation couple to `700 hPa` steering and drift westward, whereas the real shallow vortex propagated `NW → SE` along low-level flanking-line outflow.
4. **Hardware & Wall-Clock Benchmarks (40-core / 188 GB RAM WSL2 Workstation):**
   * `1 km d03` (4.5 h window, 36 cores): ~35–45 min (`~0.59 s` per `4 s` step)
   * `333 m d04` (2.5 h window, 36 cores): ~2.2 hours (`~1.28 s` per `1.5 s` step)
   * `111 m d05` (70 min LES, 36 cores): ~3.5–4 hours (`~1.90 s` per `0.5 s` step)
   * `25 m CM1` (24 min core, 36 cores): ~8–10 minutes
   * Always run WRF on native WSL2 `ext4` (`~/wrf_runs`), never on `/mnt/c` (Windows 9p I/O is 5–10× slower and breaks MPI file locking).
