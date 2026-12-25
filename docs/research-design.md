# Reconstructing the 21 February 2024 Rancaekek Puting Beliung: From Global AI Forecasts to Physics-Resolved Large Eddy Simulation

> **Event:** Rancaekek, Jatinangor, and Cicalengka Severe *Puting Beliung* (localized rotating whirlwind reaching EF0 to EF1 wind-damage intensity)  
> **Date & Time:** 21 February 2024, ~15:30 to 16:00 WIB (`08:30 to 09:00 UTC`)  
> **Location:** Eastern Bandung Basin (*Cekungan Bandung*), West Java, Indonesia (`~6.95°S, 107.76°E`)  
> **Core Premise:** Global AI weather models (`0.05° to 0.25°`) cannot resolve a 50 to 150 m whirlwind funnel, but they excel at diagnosing the multi-scale ingredients, uncertainty tails, and upstream sensitivities that made the event possible. Coupling them with high-resolution satellite/EO observations and a sub-kilometer **WRF-LES / CM1** physics microscope turns a standard hindcast into a causal reconstruction.

---

## 1. The Scientific Puzzle: The Equatorial Vortex Paradox

Mid-latitude Great Plains tornadoes rely on strong deep-layer vertical wind shear (0–6 km bulk shear > 20 m/s) and large planetary vorticity ($f$) to organize rotating supercell mesocyclones. At **~6.9°S** in West Java:

* Planetary vorticity is tiny ($f \approx -1.75 \times 10^{-5}\ \text{s}^{-1}$), and large-scale deep-layer shear is typically weak.
* Yet on **21 February 2024**, a violent vortex carved a ~4 km damage track across Rancaekek, Jatinangor, and Cicalengka, inflicting structural damage consistent with **EF1–EF2** intensity on heavy industrial warehouses and residences.
* **The Local Engine:** The **Bandung Basin** (~650–700 m elevation, enclosed by 2,000+ m volcanic peaks including Mt. Manglayang and Mt. Geulis) acts as a diurnal solar pressure cooker and topographic wind funnel. Low-level horizontal shear, outflow/upslope convergence through the eastern Rancaekek–Cicalengka saddle, and stark thermal contrasts between corrugated-metal textile factories and adjacent flooded rice paddies (*sawah*) can generate near-surface horizontal vorticity that an explosive tropical updraft rapidly tilts and stretches into a tornado.

A vanilla deterministic **ERA5 → WRF** run often misses convective initiation by 15 km or 45 minutes and cannot separate synoptic inevitability from microscale boundary-layer luck. The five-stage approach below addresses that gap.

---

## 2. Five-Stage Reconstruction Architecture

Instead of treating AI weather models as a single coarse replacement for ERA5, each ecosystem serves as a distinct mathematical instrument feeding a sub-kilometer fluid-dynamics microscope.

```text
  [Google WeatherNext 3 / GenCast] ──► Large ensemble ─► Mine "Vortex-Primed" vs "Null" storylines
  [ECMWF Anemoi / Microsoft Aurora] ─► Backprop (∂J/∂X₀) ─► Differentiable adjoint of upstream triggers
  [Google PARDIG (15-min GPM AI)] ───► Diabatic rain rates ─► Pseudo-radar Latent Heat Nudging (LHN)
  [IBM-NASA Prithvi-WxC] ────────────► Fuse BMKG AWS + MERRA-2 ─► De-biased tropical PBL profile
  [IBM-NASA Prithvi-EO + Himawari-9] ► 30 m LU/heat-island + 500 m Vis cloud tops + damage scar
                                                 │
                                                 ▼ (Python xarray/pywinter → WPS Intermediate / met_em)
                                  [WRF-ARW → WRF-LES (100 m) / CM1]
                                                 │
                                                 ▼ (Damage-swath alignment & counterfactual ablations)
                                  Causal Reconstruction of 21 Feb 2024
```

### Stage 1: Probabilistic Storyline Mining (Google WeatherNext 3 / GenCast)
* **Problem:** Convective timing in the tropics is hypersensitive to small synoptic/mesoscale perturbations, and running a 200-member global physics ensemble is prohibitive.
* **Approach:** Use Google's probabilistic ensembles (**WeatherNext 3** / **GenCast**) initialized 6–48 hours before `08:30 UTC` on 21 Feb 2024.
* **Do not force WRF with the ensemble mean** (which smears out convergence boundaries). Instead, project every ensemble member into a **tropical-vortex ingredient space** over the eastern Bandung Basin (`06:00–09:00 UTC`):
  * 0–1 km vertical vorticity and moisture flux convergence,
  * **0–3 km CAPE** (more diagnostic than total CAPE for shallow equatorial stretching),
  * Near-surface Lifted Condensation Level (**LCL**) and equivalent potential temperature ($\theta_e$) gradients,
  * Low-level wind vector entering the Rancaekek–Cicalengka topographic gap.
* **Selection:** Extract the **top 3–5 "primed" tail members** and the **3–5 closest "null" members** (nearly identical synoptic state, slightly misaligned convergence) to bracket the physical bifurcation point in WRF.

### Stage 2: Zero-Cost Differentiable Adjoints (Microsoft Aurora & ECMWF AIFS / Anemoi)
* **Problem:** Traditional `WRFPLUS` tangent-linear/adjoint modeling is brittle and complex to maintain.
* **Approach:** Global AI models are differentiable PyTorch computational graphs. Define a scalar target $J$ at `08:00 UTC` on 21 Feb 2024 over Bandung–Sumedang (e.g., integrated 850 hPa convergence + 925–700 hPa shear) and backpropagate $\nabla_{X_0} J$ 18–24 hours backward through **Microsoft Aurora** (0.1° HRES configuration) or **ECMWF AIFS / Anemoi**.
* **Payoff:** Instant nonlinear adjoint sensitivity maps showing which upstream forcing (Java Sea breeze pulse, Indian Ocean cross-equatorial surge, or Sunda Strait trough) had the highest leverage on the Rancaekek setup.
* **Stretched-Grid & Aerosol Extensions:**
  * **ECMWF Anemoi** stretched-grid graphs refine resolution over West Java while remaining globally coupled to Maritime Continent waves (avoiding lateral boundary reflections).
  * **Microsoft Aurora** atmospheric-composition heads allow testing whether Bandung's urban aerosol plume modulated cloud microphysics and cold-pool intensity.

### Stage 3: Boundary-Layer & Surface-Heterogeneity Anchoring (IBM-NASA Prithvi-WxC & Prithvi-EO)
Tropical WRF runs in the Bandung Basin commonly fail due to (a) data-sparse tropical boundary-layer biases and (b) outdated 1 km MODIS/USGS static land-use tables that misclassify Rancaekek's industrial belt as cropland.
* **Prithvi-WxC (Weather & Climate Foundation Model):** Fine-tuned on MERRA-2 with downscaling and off-grid point-assimilation capabilities; fuses sparse **BMKG Automatic Weather Station (AWS)** point logs and satellite radiances into coarse reanalysis grids to correct afternoon warm/dry PBL biases prior to WRF initialization.
* **Prithvi-EO (Harmonized Landsat / Sentinel-2):**
  1. *Pre-event composite (early Feb 2024):* Maps 30 m impervious industrial roofs vs. flooded rice paddies (*sawah*) vs. volcanic forest slopes, capturing the exact sensible/latent heat flux contrast that generates baroclinic (solenoidal) horizontal vorticity near the ground.
  2. *Post-event change detection (paired with Sentinel-1 SAR):* Maps the ~4 km structural damage scar and debris fall vectors as geospatial ground truth.

### Stage 4: The Python-to-WRF-LES (and CM1) Physics Bridge
Bypass legacy GRIB wrestling using a clean Python pipeline:
1. **Direct WPS Injection (`xarray` + `metpy` + `pywinter`):** Convert selected AI/reanalysis Zarr/NetCDF pressure-level fields directly into **WRF WPS Intermediate Format** (`FILE:YYYY-MM-DD_HH`), or patch `met_em.d01.*.nc` directly.
2. **High-Res Terrain & Urban Surgery (`rioxarray` + `geopandas`):** Replace default `geo_em` topography and land-use with **8 m BIG DEMNAS / 30 m Copernicus GLO-30** and **Prithvi-EO 30 m land cover / Google Open Buildings 2.5D** urban fractions.
3. **WRF-ARW → WRF-LES Nesting Configuration:**
   * **Domains:** e.g., `9 km → 3 km → 1 km → 333 m → 111 m` (or `3 km → 600 m → 120 m` from high-res HRES/Aurora/Anemoi), with `75–90` vertical levels stretched tightly in the lowest 2 km (first level ~15–20 m AGL).
   * **Initialization Time:** `00:00 UTC` (07:00 WIB) on 21 Feb 2024 (or `18:00 UTC` on 20 Feb) so the basin experiences a full morning solar heating cycle before `15:30 WIB`.
   * **Critical `namelist.input` Switches:**
     * `topo_shading = 1` and `slope_rad = 1` (essential for caldera-wall solar geometry driving afternoon upslope/valley flows).
     * **Avoid the Gray Zone ("Terra Incognita", ~300–600 m):** Use scale-aware **Shin–Hong PBL (`bl_pbl_physics = 11`)** at 1 km / 333 m, then switch cleanly to **3D 1.5-order TKE Deardorff LES (`bl_pbl_physics = 0`, `km_opt = 2`)** at ≤100–150 m so vortices are stretched rather than diffused.
     * `sf_urban_physics = 1` (Single-Layer Urban Canopy Model) for the Bandung–Rancaekek industrial corridor.
     * Double-moment microphysics (**Morrison `mp_physics = 10`** or **NSSL 2-moment `mp_physics = 17`**) for accurate cold-pool buoyancy and outflow-boundary speed.
   * **Pseudo-Radar Latent Heat Nudging (LHN):** Convert **PARDIG 15-min precipitation rates** (`07:30–08:30 UTC`) into a 3D diabatic heating profile to nudge convective initiation onto the exact Rancaekek cell when Doppler radar mosaics are unavailable.
4. **Fast Companion Model, CM1 (Cloud Model 1):** George Bryan's **CM1** compiles in ~2 minutes on Debian WSL2, supports real 30 m terrain (`terrain_opt`), and can be initialized directly from a WeatherNext 3 + ERA5 + BMKG thermodynamic sounding at **50–100 m LES resolution**, ideal for rapid hypothesis testing before full WRF-LES production runs.

### Stage 5: Forensic Verification & Counterfactual Ablation
* **Geospatial Swath Verification (`wrf-python` + `geopandas`):** Overlay the 100 m WRF-LES swath of **0–1 km Updraft Helicity**, near-surface vertical vorticity ($\zeta_z > 0.05\ \text{s}^{-1}$), pressure drop ($\Delta p$), and peak 10 m tangential wind onto the **Prithvi-EO / Sentinel-1 damage corridor**.
* **Crowdsourced Photogrammetry Constraint:** Extract empirical funnel width, translation speed, and debris tangential velocity via optical flow on geolocated eyewitness smartphone videos along Jalan Raya Rancaekek.
* **Causal Counterfactuals (2–3 hour inner-domain re-runs):**
  1. *No-Factory Experiment:* Replace Rancaekek's industrial heat island with wet *sawah*, measure the drop in near-surface baroclinic vorticity.
  2. *Smoothed-Caldera Experiment:* Damp Mt. Manglayang / eastern rim relief by 50%, test whether convergence still locks over Rancaekek.

---

## 3. Dataset Strategy: WeatherNext 3, PARDIG, and High-Leverage Alternatives

### Understanding WeatherNext 3 & PARDIG Precisely

| Product | Spatial / Temporal Spec | 21 Feb 2024 Coverage & Access | Best Role in This Study |
| :--- | :--- | :--- | :--- |
| **WeatherNext 3** (Google DeepMind) | **0.05° (~5 km)** station-head $T_{2\text{m}}, Td_{2\text{m}}$; **0.1° (~10 km)** gridded surface; **0.25° (~25 km)** 3D pressure levels. 64-member ensemble. | **Yes (2024 historical archive):** 8 inits/day (`00, 03, 06, 09, 12, 15, 18, 21 UTC`) in BigQuery & Earth Engine; 4 inits/day raw 3D Zarr in GCS. *(Requires WeatherNext allowlist form.)* | Use **0.05° $T_{2\text{m}}/Td_{2\text{m}}$** from the `06:00 UTC` (13:00 WIB) run to map pre-storm **LCL & $\theta_e$** gradients across the Bandung Basin; use 0.25° 3D ensemble tails for storyline mining. |
| **PARDIG-NRT** (Google DeepMind) | **0.1° (~10 km)**, **15-minute** cadence (AI-densified NASA/JAXA GPM CORRA radar-radiometer + HRES + SatWeave). | **Yes (2016–present):** Public **CC BY 4.0** Zarr v3 (`gs://pardig_1/`) & Earth Engine. **Immediately open.** | Track exact 15-min convective burst timing (`07:30–09:30 UTC`) and drive **pseudo-radar Latent Heat Nudging (LHN)** in WRF. |
| **SatWeave** (Google DeepMind) | **0.1° (~10 km)**, **30-min** historical (2016–2025), 17 harmonized geostationary bands. | **Yes:** Public **CC BY 4.0** Zarr v3 (`gs://satweave_1/`) & Earth Engine. **Immediately open.** | Quick multi-spectral synoptic/mesoscale context over the Maritime Continent. |

### Most Intriguing Complementary Open Datasets

| Dataset | Resolution / Cadence | Access | Unique Scientific Value for Rancaekek |
| :--- | :--- | :--- | :--- |
| **Native Himawari-9** *(leverage existing `himawari` workflow!)* | **500 m** (Band 3 Vis), **1 km** (B1/B2/B4), **2 km** (Band 13 IR 10.4 µm), **10-min** | AWS Open Data (`s3://noaa-himawari9/`) / JAXA P-Tree | Track exact **overshooting top (OT) cooling rate**, IR sandwich textures, cloud-top divergence, and anvil rotation minutes before 15:30 WIB. |
| **BIG DEMNAS / Copernicus GLO-30** + **Google Open Buildings 2.5D** | **8–30 m** terrain & urban canopy | Open | Captures the exact volcanic saddle (Manglayang–Geulis–Cicalengka) and Rancaekek factory roughness/footprints for `geo_em` / CM1. |
| **NASA ECOSTRESS (ISS) / Landsat 8–9 Thermal IR** | **30–70 m** Land Surface Temperature (LST) | NASA Earthdata / Planetary Computer | Quantifies the pre-event sensible-heat contrast between metal factory roofs and wet paddy fields (*sawah*). |
| **Sentinel-1 SAR** + **Sentinel-2 Optical** | **10 m** pre/post 21 Feb 2024 | Copernicus / Planetary Computer | SAR interferometric coherence loss + optical change maps the ~4 km roof-damage scar even through wet-season clouds. |
| **BIG InaCORS GNSS** (Bandung/Sumedang GPS stations) | **30-second** Zenith Total Delay → PWV | BIG InaCORS | *Wildcard sensor:* Measures column Precipitable Water Vapor directly through clouds, detecting rapid low-level moisture convergence before 15:30 WIB. |
| **ECMWF IFS HRES** vs. **ERA5** | **0.09° (~9 km), 137 levels** vs. 0.25° | ECMWF Archive / CDS | Sharper terrain-resolving initial winds over Java's volcanic spine than ERA5. |

---

## 4. Compute & WSL2 (Debian) Execution Plan

You do **not** need WRF installed to start:

1. **Phase 1, Open-Data Reconnaissance (Pure Python, Today):** Pull `PARDIG` (`gs://pardig_1/`), `SatWeave` (`gs://satweave_1/`), native `Himawari-9`, and `ERA5` over the Bandung Basin (`lat: -7.4 to -6.5, lon: 107.2 to 108.2`) for `21 Feb 2024 00:00–12:00 UTC`.
2. **Phase 2, High-Res Physics (WSL2 Debian on ThinkStation P720 or Cloud):**
   * Keep source code, `Build_WRF`, and active `wrfout` scratch on WSL2's **native Linux ext4 filesystem** (`~/wrf_runs/`), **never** on `/mnt/c/...` (which is 10–20× slower for NetCDF I/O).
   * Configure `%UserProfile%\.wslconfig` to allocate sufficient RAM/cores (Windows defaults to capping WSL2 at 50% of host RAM).
   * Test rapid 100 m LES hypotheses in **CM1** first, then execute full nested **WRF-ARW → WRF-LES**.

---

## 5. Technical Audit of Your WRF-on-WSL2 Installation Gist

Reviewed: [`0_install_WRF_on_WSL2.md`](https://gist.github.com/bennyistanto/fb5dcfb1f9d9b3b8745e199523368a62#file-0_install_wrf_on_wsl2-md) (tested on Windows 11 + WSL2 Debian 12, ThinkStation P720).

**Verdict:** Overall, this is a **solid, proven guide** (verified by your clean April 2024 `wrf.exe` build log), and you even caught the infamous GCC 10+ `-fallow-argument-mismatch` flag for MPICH! Before running it on a fresh Debian 12/13 WSL2 environment for this project, apply these **7 fixes**:

1. **Clone WRF with `--recurse-submodules` (Critical for WRF v4.4+):**
   * Current gist: `git clone https://github.com/wrf-model/WRF`
   * **Fix:** Use `git clone --recurse-submodules --branch v4.6.1 https://github.com/wrf-model/WRF` (or latest stable tag). Without `--recurse-submodules`, `phys/noahmp` is empty and builds/runs using Noah-MP fail.
2. **Do not export `LIBS` permanently in `~/.zshrc` / `~/.bashrc`:**
   * Section 3 appends `export LIBS="-lnetcdf -lz -lhdf5_hl -lhdf5 -lm"` permanently to your shell rc file. That can break unrelated C/Fortran compiles later (including CM1 or Python extensions).
   * **Fix:** Pass `LIBS="-lnetcdf -lz -lhdf5_hl -lhdf5 -lm"` inline *only* on the `netcdf-fortran` `./configure` command.
3. **Clarify `WPS` Serial (`1`) vs. `dmpar` (`3`) and Parallel HDF5:**
   * Section 6 text recommends **serial** WPS (`1`), then instructs `Type 3` (`dmpar`). Both work, **but**:
     * Standard WRF `dmpar` does **not** require parallel HDF5/NetCDF (`CC=mpicc --enable-parallel`) unless you explicitly use parallel NetCDF4 I/O (`io_form = 11`). Compiling HDF5/NetCDF-C/NetCDF-Fortran serially with standard `gcc`/`gfortran` avoids linker headaches in WPS.
     * If you *do* compile HDF5/NetCDF with `mpicc`, then you **must** choose WPS `dmpar` (`3`) and run `mpirun -np N ./geogrid.exe`.
4. **Fix the `missing rpc/types.h` warning (needed if you ever use moving/vortex-following nests):**
   * Install `sudo apt-get install libtirpc-dev m4 flex bison libcurl4-openssl-dev` alongside `build-essential`.
5. **Speed up library builds and skip slow/hanging `make check` loops:**
   * Replace single-core `make check` + `make install` (especially `--enable-large-file-tests --enable-parallel-tests` on `netcdf-c`) with `make -j$(nproc) && make install`. Rely on NCAR's Section 4 compatibility tests (`Fortran_C_NETCDF_MPI_tests.tar`) to verify the stack cleanly.
6. **Fix two small bugs in Section 7 (Static Geography Data):**
   * Archive filename mismatch: downloads `geog_high_res_mandatory.tar.gz`, then extracts `geog.tar.gz`. Use `tar -xzf geog_high_res_mandatory.tar.gz` (it already unpacks as `WPS_GEOG/`).
   * Missing single quotes in Fortran namelist: change `geog_data_path = /home/.../WPS_GEOG` to `geog_data_path = '/home/<user>/Build_WRF/WPS_GEOG'`.
7. **Shell & Modern GCC (Debian 12/13) Hygiene:**
   * Fresh Debian WSL2 defaults to `bash` (`~/.bashrc`), not `zsh` (`~/.zshrc`), update paths accordingly unless you install `zsh` first.
   * On Debian 13 (GCC 14+), ancient `jasper-1.900.1` and `libpng-1.2.50` can fail on strict implicit-function-declaration rules; add `CFLAGS="-Wno-implicit-function-declaration"` (or use modern `zlib`/`libpng` + `jasper` or Debian's apt packages).

---

## 6. Recommended Clean GitHub Repository Structure

```text
<repo-name>/
├── README.md                        # Project overview, science goals, key visuals
├── docs/
│   ├── RESEARCH_DESIGN.md           # This scientific architecture & dataset guide
│   └── wsl2_wrf_cm1_setup.md        # Patched Debian WSL2 WRF + CM1 setup notes
├── environment.yml                  # Conda/mamba env (xarray, zarr, gcsfs, metpy, rioxarray, wrf-python, pywinter)
├── notebooks/
│   ├── 01_pardig_satweave_recon.ipynb    # 15-min PARDIG + SatWeave storm ignition (21 Feb 2024)
│   ├── 02_himawari9_cloudtop.ipynb       # 500 m Vis & 2 km IR overshooting-top analysis
│   ├── 03_weathernext3_storylines.ipynb  # 0.05° LCL/θe + ensemble tail mining
│   ├── 04_prithvi_damage_landuse.ipynb   # Sentinel-1/2 scar + 30 m industrial heat-island map
│   └── 05_wrf_les_verification.ipynb     # 100 m UH/vorticity swath vs damage corridor
├── src/
│   ├── data/                        # Fetchers for PARDIG, SatWeave, Himawari-9, ERA5, DEMNAS
│   ├── wps_bridge/                  # Python xarray → WPS Intermediate / met_em & geo_em injectors
│   └── diagnostics/                 # Tropical tornado indices (0-3 km CAPE, LCL, 0-1 km vorticity, UH)
├── wrf_configs/
│   ├── namelist.wps                 # Bandung Basin nested domains
│   ├── namelist.input.ctrl          # Control WRF-LES run
│   ├── namelist.input.nofactory     # Counterfactual: industrial heat-island ablation
│   └── namelist.input.flatcaldera   # Counterfactual: Manglayang terrain ablation
└── cm1_configs/
    └── namelist.input               # Rapid 50-100 m LES sounding + DEMNAS terrain experiment
```
