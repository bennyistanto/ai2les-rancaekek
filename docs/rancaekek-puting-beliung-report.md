# Inside an Equatorial *Puting Beliung*: Reconstructing the 21 February 2024 Rancaekek Whirlwind From 0.05° AI Forecasts to 25 m Physics-Resolved Large Eddy Simulation

> **Event:** Rancaekek, Jatinangor, and Cicalengka Severe *Puting Beliung* (localized rotating whirlwind reaching EF0 to EF1 wind-damage intensity)  
> **Date & Time:** 21 February 2024, ~15:30 to 16:00 WIB (`08:30 to 09:00 UTC`)  
> **Location:** Eastern Bandung Basin (*Cekungan Bandung*), West Java, Indonesia (`~6.95°S, 107.76°E`)  
> **Modeling Stack:** WeatherNext 3 (`0.05°`) + UKMO (`10 km`) + ARCO-ERA5 (`0.25°`) → `pywinter` → WRF `v4.8.1` (`9 km → 3 km → 1 km → 333 m → 111 m → 37 m` 3D Deardorff TKE LES) with `30 m` DEM & `10 m` WorldCover + Companion `50 m` and `25 m` CM1 (`cm1r22.0`) Vortex-Core Microscope + All-Weather `10 m` Sentinel-1 SAR (26 h post-event)  
> **Interactive 3D Explorer:** [bennyistanto.github.io/ai2les-rancaekek](https://bennyistanto.github.io/ai2les-rancaekek/)

> **Experimental weekend project:** This report documents a personal project built casually on weekends to study how volcanic topography, urban surface heat, global AI weather forecasts, and open physics models interact. Real weather is far more complex than any desktop simulation, so parts of this reconstruction are simplified and may not be 100% accurate. Please treat it as an open learning experiment rather than an official weather report or BMKG advisory.

---

## 1. Research Goal

Intense rotating windstorms are usually associated with mid-latitude regions like the U.S. Great Plains, where jet-stream wind shear and Earth's rotation twist thunderstorms into towering supercells. Yet on the afternoon of **21 February 2024**, just **6.95 degrees south of the Equator**, an unusually fierce *puting beliung* carved a ~4 km damage swath (~516 m wide, 305 hectares) through **Sayang (Jatinangor), PT. Kahatex, Rancaekek, and Borma KM 25** in West Java, peeling corrugated-metal roofs off major textile factories along *Jalan Raya Rancaekek* and damaging over 1,000 buildings with roof failure consistent with the **EF0 to EF1** wind-damage yardstick.

My goal in this project is not merely to re-simulate that afternoon storm, but to build an open, reproducible **physics-resolved Large Eddy Simulation** capable of answering a causal scientific question:

> **How did a damaging *puting beliung* spin up inside an almost shear-free equatorial atmosphere, and how much of the blame belongs to the surrounding volcanic caldera versus the built-up urban and industrial footprint on the basin floor?**

To answer that, I combined open satellite observations, global AI weather forecasts, and reanalysis streams with a **six-scale telescoping atmospheric microscope** (zooming from `9 km` across Java down to `111 m` and `37 m` real-terrain WRF-LES and a `25 m` CM1 vortex core), and ran **controlled counterfactual experiments** by digitally replacing East Bandung's built-up urban and industrial corridor with flooded rice paddies (*No-Factory / Cool-Sawah*) and flattening the surrounding volcanic mountains (*Smoothed-Caldera*).

### How to Read Numbers Across Scenarios (Simulation Provenance)
Because this study spans free-running baselines, observation-guided refinements, counterfactual "what-if" landscapes, and real satellite observations, every number in this report and the interactive dashboard belongs to a clearly separated source:

| Scenario / Data Source | Grid & Scope | Purpose & Headline Numbers |
| :--- | :---: | :--- |
| **Satellite & Field Observations** *(Fixed Ground Truth)* | `10 m` SAR/S2 · `500 m–2 km` Himawari-9 · ITB Survey | Independent verification: `-76.2 °C` cloud top, `14.4 mm/h` `PARDIG-NRT` burst, `21.6%` Sentinel-1 roof change, `4 km` `NW → SE` ITB swath across PT. Kahatex. |
| **Real-World Free-Running (`CTRL`)** *(Default Baseline)* | `9 km → 37 m` WRF (`d01–d06`) + `50 m / 25 m` CM1 | Unassisted ERA5 physics baseline: `75 km/h` (`111 m`), `136 km/h` & `-15.2 hPa` (`25 m` core), `6.9 km` mature ground track (drifts `ESE → WNW` 2–4 km west of PT. Kahatex under `700 hPa` steering). |
| **Obs-Guided (`Observation-Guided · NW → SE`)** *(Corridor Refinement)* | `111 m` WRF (`les_obs_guided`) + `25 m` CM1 (`15 km/h` moving frame) | Restores clear-sky pre-`15:30 WIB` Kahatex warmth & observed `NW → SE` steering: locks within **`0.88 km` of PT. Kahatex** (`0.0879 s⁻¹`, `37.8 m/s` updraft) and shows **`+30.7 km/h`** NE-flank asymmetry (`124.8` vs. `94.2 km/h`) at `25 m`. |
| **Counterfactual: `NO-FACTORY` / `COOL-SAWAH`** *(Urban Removal)* | Full-day `6.5 h` `1 km → 111 m` WRF + `25 m` CM1 | Replaces East Bandung's built-up corridor with flooded rice paddies: `-66% HFX`, `-3.9 °C` at `15:00 WIB`, `-54%` `111 m` gusts (`75 → 35 km/h`), `-83%` strong cyclonic cells, `0` extreme UH cores, `136 → 112 km/h` at `25 m`. |
| **Counterfactual: `SMOOTHED-CALDERA` / `NO-BOUNDARY`** *(Terrain Removal)* | `111 m` WRF (`-50%` relief) + `100 m` CM1 (flat null) | Halving volcanic relief cuts saddle spin `-34%` and strong-wind area `-35%`; removing the volcanic shear boundary cuts spin `-99.9%` (`18 km/h` peak). |

*(In the interactive dashboard, switching the **Active Scenario** bar or 3D Explorer dropdown dynamically updates the 4 simulated top summary cards, the 3D Explorer, the Volcanic Bowl profile, and the 2D Vertical Slicer, while the 2 satellite cards stay fixed as real observations and Sections 3 to 7 plot all experiments side by side.)*

---

## 2. The Equatorial Vortex Paradox & Bandung Basin Geography

At mid-latitudes (`~35° to 45°`), two synoptic ingredients dominate severe rotating windstorms: strong deep-layer vertical wind shear (`0 to 6 km` bulk shear $> 20\ \text{m s}^{-1}$) and significant planetary vorticity from Earth's rotation (the Coriolis parameter $f$). At Rancaekek's latitude ($\phi = -6.95^\circ$), planetary vorticity is tiny:

$$
f = 2\Omega \sin(\phi) \approx 2 \left(7.292 \times 10^{-5}\ \text{s}^{-1}\right) \sin(-6.95^\circ) \approx -1.76 \times 10^{-5}\ \text{s}^{-1}
$$

That is roughly **six times weaker** than in Oklahoma (`35°N`), and the negative sign reflects that cyclonic (low-pressure) spin in the Southern Hemisphere rotates **clockwise** ($\zeta_z < 0$). Worse still for textbook supercell theory, on 21 February 2024 the pre-storm reanalysis showed **`0 to 6 km` bulk wind shear of just `1.5 to 2.2 m/s`** (nearly stagnant deep-layer shear). By standard mid-latitude severe-storm indices, the afternoon looked ordinary.

So where did the spin come from? Look down at the geography of the **Bandung Basin** (*Cekungan Bandung*). The basin floor sits around **`675 m` above sea level**, surrounded like an amphitheater by volcanic peaks rising past `1,800 to 2,400 m`, including **Mt. Manglayang (`1,818 m`)** directly north of Rancaekek and **Mt. Geulis (`1,280 m`)** just to its east. Across the eastern basin floor sits a sharp land-cover contrast: dense built-up urban areas (housing, asphalt roads, and sprawling corrugated-metal textile factories such as *PT. Kahatex* along *Jalan Raya Rancaekek*) pressed directly against kilometers of wet, flooded rice paddies (*sawah*).

Under intense afternoon tropical sunshine, that volcanic bowl acts as a **solar pressure cooker and topographic wind funnel**. When colliding rain-cooled outflows from early mountain-rim storms meet terrain-channeled gap winds and sharp urban-versus-*sawah* buoyancy gradients, thin ribbons of near-surface vorticity form locally and are violently stretched upward the instant a deep tropical updraft erupts overhead.

---

## 3. Open Datasets, Instruments & Engineering Limits

### 3.1 Open Datasets Used in This Study

| Dataset & Source | Native Resolution & Cadence | Access / Format | Specific Scientific Role |
| :--- | :--- | :--- | :--- |
| **Google DeepMind WeatherNext 3** (`Earth Engine 0.05°` & `0.1°`) | `0.05°` (~5.5 km) & `0.1°`, **1-hour**, ensemble `p10/mean/p90` | Earth Engine / GCS | High-resolution AI pre-storm heat benchmark and probabilistic forecast uncertainty fan (`00Z`, `03Z`, `06Z` cycles). |
| **UK Met Office Global Deterministic** (`Open-Meteo Archive`) | `10 km`, **1-hour** | Public REST API | Deterministic global NWP benchmark exposing how premature noon convective rain cools the valley and misses afternoon heat. |
| **Google DeepMind PARDIG-NRT** (`gs://pardig_1/NRT/zarr/2016_to_2025/predictions.zarr`) | `0.1°` (~11 km), **15-min** | Public GCS Zarr v3 (`CC BY 4.0`) | Pinpoints exact 15-min convective ignition over Rancaekek (`08:00 to 09:00 UTC`) and benchmarks WRF rainfall. |
| **Google DeepMind SatWeave** (`gs://satweave_1/zarr/2016_to_2025/mosaic.zarr`) | `0.1°` (~11 km), **30-min**, 17 bands | Public GCS Zarr v3 (`CC BY 4.0`) | Multi-spectral synoptic/mesoscale IR (`10.4 µm`) and overshooting-top `WV − IR` (`6.2 − 10.4 µm`) context. |
| **Native Himawari-9 AHI ISatSS** (`s3://noaa-himawari9/AHI-L2-FLDK-ISatSS/`, tiles `T046 + T047`) | **`500 m`** (Band 3 Vis) & **`2 km`** (Band 13 IR), **10-min** | Public AWS S3 NetCDF-4 | Resolves the explosive bubbling cumulus turret (`-24.85 K / 10 min` cooling, plunging to `-76.2 °C`) right over East Bandung. |
| **Google Cloud ARCO-ERA5** (`gs://gcp-public-data-arco-era5/ar/full_37-1h-0p25deg-chunk-1.zarr-v3`) | `0.25°` (~28 km), **1-hour**, **37 pressure levels** + surface + 4 soil layers | Public GCS Zarr v3 | Complete 3D vertical column & 4-layer soil state for pre-storm Skew-T sounding, CM1 `input_sounding`, and `pywinter` → WRF forcing. |
| **Copernicus GLO-30 DEM** (`s3://copernicus-dem-30m/`) | **`30 m`** elevation | Public AWS S3 COG | Replaces smoothed ~900 m GMTED2010 terrain in `geo_em.d04/d05.nc` (restoring Mt. Manglayang to `1,817 m`) and generates 3D hillshade. |
| **ESA WorldCover 2021** (`s3://esa-worldcover/v200/2021/map/`) | **`10 m`** land cover | Public AWS S3 COG | Replaces outdated ~1 km MODIS land use (expanding East Bandung's mapped urban/industrial footprint **7.3×**). |
| **Sentinel-2 L2A** (Element84 Earth Search STAC, tile `48MZT`) | **`10 m`** optical RGB + NIR | Public AWS S3 COG | Pre-event (`Feb 2024`, incl. 24 h pre-storm) & post-event (`Mar 2024`) optical imagery for forensic swath overlay. |
| **Sentinel-1 RTC C-Band SAR** (Microsoft Planetary Computer STAC, `rel_orbit = 98`) | **`10 m`** dual-pol `VV`/`VH` backscatter | Public Azure COG | **All-weather, cloud-free** structural roof-damage detection captured **26 hours post-event** (`2024-01-29` → `2024-02-22 11:15 UTC`). |
| **BIG Indonesia Standardized Boundaries** (`2026-06-01`) | Official Kecamatan & Kabupaten vectors | Standardized GeoParquet | Draped administrative boundaries and POIs providing clear geographic orientation inside the 3D Explorer. |

### 3.2 What Is Possible, and What Is Not (Candid Engineering Assessment)

| Question / Capability | Possible Today? | Physical & Technical Reason |
| :--- | :---: | :--- |
| **Why use `25 km` ERA5 to initialize 3D WRF instead of `0.05°` WeatherNext 3, `10 km` UKMO, or `0.1°` ERA5-Land?** | **ERA5 required** | Starting 3D WRF with Noah-MP requires a complete vertical atmospheric column (~37 pressure levels of `U, V, T, RH, geopotential`) plus 4-layer soil temperature and moisture. WeatherNext 3 (`0.05°`) and historical UKMO (`10 km`) only expose surface/limited fields for February 2024, while ERA5-Land and AgERA5 contain zero upper-air pressure levels and mask out the ocean. |
| **Can global AI weather models (`0.05° to 0.25°`) resolve the *puting beliung* funnel directly?** | **No** | The ground funnel core is only `~150 m` wide, roughly 35× to 160× smaller than a global AI grid cell. Global AI models are strong for pre-storm heat screening and probability envelopes, not for simulating the funnel itself. |
| **Can a `111 m` WRF-LES resolve coherent rotating tracks, and what happens at `37 m` and `25 m`?** | **Yes (with strong scale jump)** | At `111 m`, 3D Deardorff TKE LES cleanly resolves parent vortex tubes (`|ζ_z| = 0.05 to 0.13 s⁻¹`, `75 km/h` grid-mean). Stepping down to `37 m` real-terrain `d06` (`0.19 s⁻¹`) and a storm-locked `25 m` CM1 core (`4.46 s⁻¹`) resolves a tight `~150 m` multi-vortex funnel reaching **`136 km/h` (EF0 to EF1 boundary)** and **`-15.23 hPa`** central suction. |
| **Can a free-running model started 8.5 hours ahead lock onto exact street corners without Doppler radar?** | **No** | Without live 5-minute Doppler radar volume assimilation (not publicly open), chaotic outflow collisions naturally shift an individual funnel by 2 to 10 km and can flip drift direction along a weak-shear valley channel (audited honestly in Section 8). |

---

## 4. Modeling Architecture & Governing Equations

Instead of relying on slow legacy GRIB queues or a monolithic online nest, I built a modular Python-to-WRF-LES and CM1 workflow running natively on **WSL2 Debian 13 (GCC/GFortran 14.2.0, 40 physical / 80 logical cores, 188 GB RAM, native Linux `ext4`)**:

```mermaid
flowchart TD
    A["Open Satellite, AI & Reanalysis Data<br/>WeatherNext 3 0.05° | UKMO 10 km | PARDIG 15m | Himawari-9 | ARCO-ERA5 37-lvl"] --> B["Observational Diagnostics<br/>Convective ignition, Skew-T CAPE/shear, AI vs NWP benchmark"]
    A --> C["Python pywinter Bridge (arco_to_wps.py)<br/>ARCO-ERA5 NetCDF -> WPS Intermediate FILE:YYYY-MM-DD_HH"]
    D["High-Res Surface EO<br/>30 m Copernicus GLO-30 DEM + 10 m ESA WorldCover"] --> E["geo_surgery.py<br/>Upgrade geo_em.d04/d05/d06 + Slope Cap (max_slope=0.28)"]
    C --> F["WPS v4.7.0 (geogrid + metgrid)<br/>6-Nest Bandung Basin Grid (9 km -> 37 m)"]
    E --> F
    F --> G["WRF v4.8.1 Baseline (d01-d03: 9 -> 3 -> 1 km)<br/>12 h (00-12 UTC), 80 lvls, Morrison + Shin-Hong + Noah-MP/UCM"]
    G --> H["Offline Nesting (ndown.exe)<br/>d04 (333 m) -> d05 (111 m LES) -> d06 (37 m Real-Terrain LES)"]
    H --> I["Real-Terrain Attribution<br/>CTRL vs NO-FACTORY (70m & Full-Day) vs SMOOTHED-CALDERA"]
    G --> J["Storm-Locked CM1 (cm1r22.0) Microscope<br/>50 m & 25 m Core | NO-BOUNDARY vs CTRL vs COOL-SAWAH"]
    I --> K["Forensic Verification & Interactive 3D Explorer<br/>10 m Sentinel-1/2 SAR, ITB 4 km Track, Observable + Three.js"]
    J --> K
```

### 4.1 Telescoping Domain & Physics Configuration

| Model / Domain | Grid Spacing (`dx`) | Dimensions (`nx × ny × nz`) | Coverage | Time Step (`dt`) | Boundary Layer / Turbulence | Output Cadence |
| :--- | :---: | :---: | :--- | :---: | :--- | :---: |
| **`WRF d01`** | `9.0 km` | `121 × 101 × 80` | Java, Java Sea, Indian Ocean | `36 s` | Shin-Hong PBL (`11`) + Kain-Fritsch (`1`) | `60 min` |
| **`WRF d02`** | `3.0 km` | `121 × 103 × 80` | West Java volcanic chain | `12 s` | Shin-Hong PBL (`11`), explicit convection | `30 min` |
| **`WRF d03`** | `1.0 km` | `151 × 121 × 80` | Full Bandung Basin | `4 s` | Shin-Hong PBL (`11`), explicit convection | `15 min` |
| **`WRF d04`** | `333.3 m` | `181 × 151 × 80` | Eastern Bandung Basin + Rim | `1.5 s` | Shin-Hong PBL (`11`), explicit convection | `5 min` |
| **`WRF d05`** | **`111.1 m`** | `211 × 181 × 80` | Rancaekek, Jatinangor, Manglayang (`23 × 20 km`) | **`0.5 s`** | **3D 1.5-order Deardorff TKE LES (`bl_pbl=0, km_opt=2`)** | **`15 s` (`241` frames) / `2 min`** |
| **`WRF d06`** | **`37.0 m`** | `199 × 199 × 80` | Inner Rancaekek real-terrain core (`7.4 × 7.4 km`) | **`0.18 s`** | **3D Deardorff TKE LES (`bl_pbl=0, km_opt=2`)** | **`1 min`** |
| **`CM1 50m / 25m`** | **`50 m` / `25 m`** | Stretched core (`2.2 × 2.2 km` uniform) | Storm-locked vortex core (`681 m` valley sounding) | **`0.25 s`** | **TKE LES + Morrison microphysics** | **`15 s` (`97` frames) / `1 min`** |

*Common WRF `v4.8.1` physics:* **Morrison 2-moment microphysics (`mp_physics = 10`)**; **RRTMG** radiation with **`topo_shading = 1`** and **`slope_rad = 1`** (volcanic ridge shadowing); **Noah-MP LSM (`sf_surface_physics = 4`)** + **Single-Layer Urban Canopy Model (`sf_urban_physics = 1`)** on `d03 to d06` (`v4.8.1` specifically fixes Shin-Hong `hfxpbl` scaling and Noah-MP urban canopy bugs present in `v4.6.1`); 80 stretched vertical levels (`dzbot = 20 m`, `p_top = 50 hPa`); and `mix_isotropic = 0` on LES nests so vertical mixing length ($\ell_v = \Delta z \approx 20\ \text{m}$) is not over-diffused by horizontal cell width.

### 4.2 Governing Diagnostic Equations

**1. 3D Vertical Vorticity Tendency (Why Equatorial Whirlwinds Do Not Need Large $f$):**
The rate of change of vertical relative vorticity $\zeta_z = \frac{\partial v}{\partial x} - \frac{\partial u}{\partial y}$ following an air parcel is:

$$
\frac{D\zeta_z}{Dt} = \underbrace{-(\zeta_z + f)\left(\frac{\partial u}{\partial x} + \frac{\partial v}{\partial y}\right)}_{\text{Vortex Stretching}} \underbrace{-\left(\frac{\partial w}{\partial x}\frac{\partial v}{\partial z} - \frac{\partial w}{\partial y}\frac{\partial u}{\partial z}\right)}_{\text{Tilting of Horizontal Vorticity}} \underbrace{+ \frac{1}{\rho^2}\left(\frac{\partial \rho}{\partial x}\frac{\partial p}{\partial y} - \frac{\partial \rho}{\partial y}\frac{\partial p}{\partial x}\right)}_{\text{Baroclinic (Solenoidal) Generation}} + \mathcal{F}_z
$$

Even when $f \approx -1.76 \times 10^{-5}\ \text{s}^{-1}$ is tiny, strong low-level convergence ($-(\partial_x u + \partial_y v) > 0$) beneath an intense tropical updraft ($\partial_z w > 0$) exponentially stretches pre-existing horizontal shear or baroclinically generated vorticity ($\zeta_z$) created along colliding outflow boundaries, volcanic gaps, and urban-versus-*sawah* thermal edges.

**2. Shallow Equatorial Stretching Fuel (`0 to 3 km CAPE`):**

$$
\text{CAPE}_{0\text{--}3} = \int_{z_{\text{LFC}}}^{3\ \text{km}} g \left( \frac{T_{v,p}(z) - T_{v,e}(z)}{T_{v,e}(z)} \right)^+ dz
$$

**3. Shallow `0 to 1 km` Updraft Helicity (`UH`):**

$$
\text{UH}_{0\text{--}1} = \int_{0}^{1000\ \text{m}} w^+(z)\,\zeta_z(z)\,dz \qquad \left[\text{m}^2\,\text{s}^{-2}\right]
$$

In the Southern Hemisphere, **negative** $\text{UH}_{0\text{--}1}$ marks a cyclonic (clockwise) rotating updraft, while **positive** $\text{UH}_{0\text{--}1}$ marks an anticyclonic (counter-clockwise) vortex.

**4. Geostationary Parallax Geometry (Himawari-9 Cloud-Top Positioning):**
Because Himawari-9 orbits above `140.7°E` (`33°` east of Rancaekek, viewing zenith angle $\theta_z \approx 38^\circ$), a convective turret of height $H$ directly above Rancaekek appears displaced westward on the Earth ellipsoid by:

$$
\Delta x_{\text{parallax}} \approx H \tan(\theta_z) \approx 13\ \text{km} \times \tan(38^\circ) \approx 10.2\ \text{km} \approx 0.09^\circ\ \text{West}
$$

**5. Hydrostatic-Free Dynamic Pressure Perturbation:**
Over mountainous terrain, raw surface pressure $p_s(x,y)$ varies by `> 35 hPa` simply due to elevation. Isolating pure vortex-core dynamic suction removes terrain elevation and the diurnal tide:

$$
\Delta p_{\text{dyn}}(x,y,t) = \left[p_s(x,y,t) - p_s(x,y,t_0)\right] - \mathrm{median}_{(x',y')}\,\left[p_s(x',y',t) - p_s(x',y',t_0)\right]
$$

**6. Selective Steep-Slope Limiter for Volcanic LES Stability:**
Unfiltered `30 m` DEM cliffs along Mt. Manglayang's summit (`> 40°` slopes) triggered vertical CFL blowups (`w-cfl = 4.39` at `k = 3`) in WRF's terrain-following coordinate on the initial `111 m` test. Applying an iterative 5-point Laplacian strictly to grid cells where $|\Delta h / \Delta x| > 0.28$ (paired with `time_step_sound = 6`, `epssm = 0.5`, and `diff_6th_factor = 0.06`) eliminated 100% of CFL warnings across all `111 m` and `37 m` LES runs while leaving the basin floor and saddle untouched.

---

## 5. Observational Reconstruction: Sky, AI Forecasts & Space Radar

### 5.1 The Sun-Baked Morning Pocket & `15:30 WIB` Eruption (PARDIG-NRT & SatWeave)

Satellite reconnaissance ([01_pardig_satweave_recon.ipynb](../notebooks/01_pardig_satweave_recon.ipynb)) revealed a striking mesoscale setup. For five straight hours (`09:30 to 14:45 WIB` / `02:30 to 07:45 UTC`), **Rancaekek sat inside a completely dry, sun-baked clear pocket** (`0.00 mm/h` in PARDIG-NRT; warm `+18.5 to +21.7 °C` IR brightness temperature in SatWeave), soaking up intense solar heating while early storms (`11 to 14 mm/h`) fired around the surrounding volcanic rim.

Then, right at **`15:00 to 15:30 WIB` (`08:00 to 08:30 UTC`)**, precipitation jumped from `0.00 → 2.02 → 5.24 → 14.36 mm/h` directly over East Bandung, followed by an anvil chilling past `-70.9 °C` (`09:00 UTC`) and punching into the stratosphere (`-83.7 °C`, positive `WV − IR` BTD of `+0.78 to +1.57 K`).

![PARDIG-NRT and SatWeave Timeline](../figures/01_timeline_pardig_satweave.png)
*Figure 1: 15-minute PARDIG-NRT precipitation rate (top) and 30-minute SatWeave 10.4 µm brightness temperature & WV–IR BTD (bottom) over Rancaekek and the Bandung Basin on 21 Feb 2024.*

![Spatial Evolution of SatWeave IR and PARDIG Rain Rate](../figures/02_spatial_pardig_satweave.png)
*Figure 2: Spatial storm evolution across West Java (`07:30 to 09:30 UTC`), showing the isolated PARDIG-NRT rain bullseye igniting directly over Rancaekek (`★`) at `08:30 UTC` (`15:30 WIB`).*

### 5.2 Explosive `-24.85 K / 10 min` Turret & Shear-Free Pre-Storm Sounding (Himawari-9 & ERA5)

Native **`500 m` Visible (`Band 3`) and `2 km` Clean IR (`Band 13`) Himawari-9** imagery ([02_himawari9_era5_recon.ipynb](../notebooks/02_himawari9_era5_recon.ipynb)) captured cloud tops plunging **`78.8 °C` in 90 minutes** (to **`-76.2 °C`**, ~15 km altitude, peaking at `-24.85 K / 10 min` between `15:30` and `15:40 WIB`). Accounting for Himawari-9's `~10 km` westward parallax shift ($\Delta x \approx 0.09^\circ$), the bubbling cauliflower turret stood directly over Rancaekek and Jatinangor.

![Himawari-9 500 m Visible and 2 km IR Evolution Over Bandung Basin](../figures/03_himawari9_bandung_500m_2km.png)
*Figure 3: 10-minute native Himawari-9 `500 m` Visible reflectance (top) and `2 km` 10.4 µm Clean IR brightness temperature (bottom) over the Bandung Basin (`08:00 to 08:50 UTC`).*

Extracting the **`03:00 to 09:00 UTC` (`10:00 to 16:00 WIB`) ARCO-ERA5 37-level profiles** confirmed the Equatorial Vortex Paradox and revealed why coarse grids disguise local instability (also interactive in the dashboard's **45° Skew-T Log-P Sounding & Southern-Hemisphere WMO Wind Barbs**):
* **Coarse 25 km grid vs. real valley-floor buoyancy:** Because ERA5's `0.25°` terrain lifts Rancaekek to `1,076 m` elevation (~400 m above the true `681 m` basin floor), its raw grid-box parcel caps out at `626 J/kg` CAPE (`CIN = 42 J/kg`) at `13:00 WIB` (`06:00 UTC`) and `389 J/kg` (`CIN = 105 J/kg`) at `15:00 WIB`. Lifting the real `681 m` valley-floor parcel (`29.3 °C`, `24.0 °C` dewpoint, matching `WRF d03`) through the exact same ERA5 column unlocks **`3,022 J/kg` SB-CAPE** (`2,841 J/kg` in the raw ERA5 sounding column), **`0 to 3 km CAPE = 225 to 240 J/kg`**, **`CIN = 0 J/kg`**, **`LCL = 856 hPa (21.7 °C, 410 to 521 m AGL)`**, $\theta_e = 363.3\ \text{K}$, and `PWV = 45.7 to 46.8 mm`.
* **Weak synoptic deep-layer shear & `700 hPa` SSE steering:** `0 to 6 km` bulk wind shear stayed weak all day (`3.5 to 4.4 m/s` on the `925 to 500 hPa` column; `1.5 to 2.2 m/s` near-surface to mid-troposphere), while `700 hPa` (~`3.15 km`) winds accelerated gently from **`3.4 m/s` (`177°` S) at `10:00 WIB`** to **`5.6 m/s` (`155°` SSE) at `15:00 WIB`** and **`6.0 m/s` (`148°` SSE, ~11 to 12 kt) at `16:00 WIB`**, explaining why free-running cloud towers naturally drifted `SE → NW`.

![ARCO-ERA5 Pre-Storm Skew-T and Hodograph at Rancaekek](../figures/04_era5_bandung_skewt_06Z.png)
*Figure 4: ARCO-ERA5 `06:00 UTC` (`13:00 WIB`) pre-storm Skew-T Log-P diagram and `0 to 10 km` hodograph at Rancaekek.*

### 5.3 Global AI vs. Deterministic NWP Pre-Storm Benchmark

Comparing afternoon valley temperatures across global models explained why operational 10 km guidance underestimated the storm:
* **UK Met Office `10 km` (`Open-Meteo`):** Triggered artificial morning/midday rain (`6.4 mm/h` at noon), cooling Rancaekek by **`-3.2 °C`** and draining afternoon buoyancy before `15:30 WIB`.
* **Google DeepMind `WeatherNext 3 (0.05° / 0.1°)` Multi-Cycle Lead-Time Evolution (`00Z`, `03Z`, `06Z`) & explicit `1 km WRF`:** Both kept the morning dry and matched Rancaekek's pre-storm afternoon warmth (`~29.3 °C`) within **`0.14 °C`**. Inspecting all three `0.1°` WeatherNext 3 initialization cycles (`00:00`, `03:00`, `06:00 UTC` / `8.5 h`, `5.5 h`, and `2.5 h` lead time) showed strong midday-to-early-afternoon solar heating (`587 to 637 W/m²` mean; `736 to 818 W/m²` at `p90`) and rising convective rainfall probability right at `15:00 to 18:00 WIB` (`p90` reaching `4.0 to 5.9 mm/h` at `16:00 WIB`). Crucially, however, even the `p90` upper envelope for `10 m` wind stayed capped at **`5.1 to 7.9 km/h`** (`3.1 to 4.6 km/h` ensemble mean), proving why a `0.1°` (~11 km) global AI forecast can flag the convective afternoon window but cannot resolve a `150 m` damaging funnel (`136 km/h`) without physics-resolved LES downscaling.
* **Pseudo-Radar Nudging (`PARDIG-LHN`):** Nudging WRF `1 km` toward coarse dry ERA5 during the dry hours before `15:30 WIB` (`grid_fdda = 1`) damped local mountain-valley convergence (`30.9 → 11.7 m/s` peak updraft), showing that free-running high-resolution convection outperformed coarse nudging when pre-storm sunshine drove local spin.

### 5.4 All-Weather 26-Hour Space Radar & Optical Verification (Sentinel-1 & Sentinel-2)

Because tropical West Java remains cloud-covered after February storms, I paired `10 m` **Sentinel-2 L2A** optical imagery (captured 24 hours pre-storm on 20 Feb 2024) with an all-weather **`10 m` Sentinel-1 RTC C-band SAR** pass ([04_prithvi_damage_landuse.ipynb](../notebooks/04_prithvi_damage_landuse.ipynb), identical ascending orbit `rel_orbit = 98`, `2024-01-29` → `2024-02-22 11:15 UTC`, just **26 hours post-event**). Across Rancaekek's industrial belt, **`21.6%` (`26,290` pixels)** exhibited sharp radar backscatter disruption (`|ΔVV| ≥ 3.0 dB`, `p05 = -2.55 dB`, `p95 = +4.73 dB`), clustering along the *Jalan Raya Rancaekek* textile factory strip.

![10 m Sentinel-2 Pre/Post and 111 m WRF-LES Swath Overlay](../figures/12_sentinel2_rancaekek_les_overlay.png)
*Figure 12: Overlay of `111 m` WRF-LES vorticity and wind contours onto `10 m` Sentinel-2 L2A RGB, pre-event NDVI, and post-minus-pre $\Delta\text{NDVI}$.*

![10 m Sentinel-1 RTC SAR 26-Hour Post-Event Change Detection and LES Overlay](../figures/15_sentinel1_sar_damage_les_overlay.png)
*Figure 15: All-weather `10 m` Sentinel-1 RTC C-band SAR backscatter change (`2024-01-29` → `2024-02-22 11:15 UTC`, 26 hours post-event), flagging `21.6%` industrial roof disruption along Jalan Raya Rancaekek.*

---

## 6. Multi-Scale Physics Reconstruction (`1 km` Down to `25 m`)

### 6.1 Six-Scale Resolution Cascade Summary

| Model / Experiment | Grid Size | Peak Spin $\lvert \zeta_z \rvert$ (`s⁻¹`) | Peak Wind (`km/h` · `m/s`) | Core Suction $\Delta p$ (`hPa`) | Peak Updraft (`m/s`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`WRF d03`** (City-Scale NWP) | `1,000 m` | `0.0061` (`1×`) | `42 km/h` (`11.8`) | `-0.15` | `30.8` |
| **`WRF d04`** (Sub-km + `30 m` DEM) | `333 m` | `0.0255` (`4.2×`) | `68 km/h` (`18.8`) | `-0.30` | `29.2` |
| **`WRF d05`** (Bandung Basin 3D LES) | `111 m` | `0.1344` (`22×`) | `75 km/h` (`20.8`) | `-0.50` | `34.2` |
| **`WRF d05 Obs-Guided`** (`NW → SE` Kahatex) | `111 m` | `0.0879` *(cyc)* | `60 km/h` (`16.8`) | `-0.46` | `37.8` |
| **`WRF d06`** (6th-Nest Real Terrain) | `37 m` | `0.1912` (`31×`) | `62 km/h` (`17.2`) | `-0.88` | `19.9` |
| **`CM1 50m CTRL`** (Vortex Microscope) | `50 m` | `0.2689` (`44×`) | `60 km/h` (`16.7`) | `-3.03` | `23.1` |
| **`CM1 25m CTRL`** (**Storm-Locked Core**) | **`25 m`** | **`4.4579` (`730×`)** | **`136 km/h` (`37.8`, EF0/EF1)** | **`-15.23`** | **`34.8`** |
| **`CM1 25m Translating`** (`15 km/h NW → SE`) | `25 m` | `3.7436` (`614×`) | `125 km/h` (`34.7`, NE `+31 km/h`) | `-11.35` | `33.5` |

### 6.2 `1 km` Basin Baseline & High-Resolution Surface Upgrade

Feeding ARCO-ERA5 directly into **WRF `v4.8.1`** (`d01 to d03`) restored Rancaekek's elevation to `675.6 m` and realistic `28.7 to 29.7 °C` afternoon warmth ([03_wrf_baseline_d03_verification.ipynb](../notebooks/03_wrf_baseline_d03_verification.ipynb)). At **`15:45 WIB` (`08:45 UTC`)**, the single strongest updraft across the entire `150 × 120 km` Bandung Basin (`30.8 m/s`, `58.7 dBZ`) erupted over East Bandung, matching PARDIG-NRT's rainfall curve hour-for-hour.

![WRF d03 1 km vs PARDIG-NRT Timeline](../figures/05_wrf_d03_vs_pardig_timeline.png)
*Figure 5: Verification of the `1 km` (`d03`) WRF `v4.8.1` baseline against PARDIG-NRT over Rancaekek (`±15 km`).*

![WRF d03 1 km Spatial Evolution Over Bandung Basin](../figures/06_wrf_d03_storm_evolution.png)
*Figure 6: `1 km` (`d03`) composite reflectivity, `10 m` wind vectors, and low-level vertical vorticity across `07:30 to 09:30 UTC`.*

Inspecting WRF's default terrestrial inputs (`~900 m` GMTED2010 and `~1 km` MODIS) uncovered a major blind spot: default MODIS missed **86% of East Bandung's built-up urban and industrial corridor** (`2,022` cells) and shaved `200 m` off Mt. Manglayang. Running [geo_surgery.py](../src/wps_bridge/geo_surgery.py) with **`30 m` Copernicus GLO-30 DEM** and **`10 m` ESA WorldCover** expanded mapped urban/industrial cells on `d05` **7.3×** (`2,022 → 14,817` cells) and restored Mt. Manglayang to `1,817.4 m`.

![High-Resolution Terrain and Land-Cover Surgery on d05](../figures/07_stage3_dem_landuse_surgery.png)
*Figure 7: Default `WPS_GEOG` (left) vs. upgraded `30 m` Copernicus GLO-30 DEM and `10 m` ESA WorldCover (right) on domain `d05` (`111 m`).*

### 6.3 Real-Terrain `111 m` & `37 m` WRF-LES Swaths

Two distinct vortex episodes emerged inside the `111 m` LES ([05_wrf_les_verification.ipynb](../notebooks/05_wrf_les_verification.ipynb)):
1. **Topographic Saddle Vortex (`08:16 to 08:26 UTC`):** An anticyclonic vortex tube (`+0.1344 s⁻¹`, extending from `z = 0` to `1.2 km AGL`) spun up in the Mt. Manglayang–Mt. Geulis mountain gap (`-6.924°S, 107.785°E`).
2. **Translating Cyclonic *Puting Beliung* Corridor (`15:30 to 15:52 WIB` / `08:30 to 08:52 UTC`):** A `34.2 m/s` convective updraft stretched a Southern-Hemisphere cyclonic (clockwise) vortex (`ζ_z = -0.0793 s⁻¹`, `0 to 1 km UH = -323.7 m² s⁻²`, hydrostatic-free dynamic pressure drop `-0.50 hPa`) carving a **`6.9 km` mature ground track** (`6.67 km` straight-line, `11.9 km` including early descent) across `142` grid cells (`|ζ_z| ≥ 0.05 s⁻¹`). Nesting a 6th real-terrain domain (`d06`, `37 m`, `08:42 to 08:49 UTC`) further sharpened real-terrain spin to **`0.1912 s⁻¹`** (`-0.88 hPa`).

![111 m WRF-LES Swath Maps Over Rancaekek](../figures/08_wrf_les_111m_vortex_swath.png)
*Figure 8: `111 m` WRF-LES maximum-over-time swaths (`08:06 to 09:10 UTC`) overlaid on `30 m` terrain contours (white) and the `10 m` WorldCover urban/industrial outline (cyan).*

![3D Dissection of the Mt. Geulis Topographic Saddle Vortex](../figures/09_wrf_les_111m_peak_vortex_zoom.png)
*Figure 9: `5.5 × 5.5 km` plan view and vertical cross-section of the `08:18 UTC` topographic saddle vortex (`ζ_z = +0.1344 s⁻¹`) in the Mt. Manglayang–Mt. Geulis gap.*

![2-Minute 111 m WRF-LES Vortex Intensity Timeline](../figures/10_wrf_les_111m_timeline.png)
*Figure 10: 2-minute evolution of interior `111 m` WRF-LES peak near-surface vorticity, wind speeds, and column updraft `W`.*

![Hydrostatic-Free Dynamic Pressure Drop Dissection of Translating Cyclonic Vortex](../figures/11_wrf_les_111m_rancaekek_cyclonic_zoom.png)
*Figure 11: Hydrostatic-free dynamic pressure perturbation ($\Delta p_{\text{dyn}}$) and vertical vortex-tube slice for the translating `08:48` and `08:54 UTC` clockwise cyclonic core (`-0.50 hPa` core pressure drop).*

![6th-Nest 37 m Real-Terrain WRF-LES Vortex Swath](../figures/20_wrf_d06_37m_realterrain_vortex.png)
*Figure 20: 6th-nest `37 m` real-terrain 3D WRF-LES (`d06`, `5 × 5 km` zoom over the translating vortex core) showing near-surface spin (`0.1912 s⁻¹`, `+42%` over `111 m`), clockwise core spin, `10 m` gusts, and hydrostatic-free pressure suction (`-0.88 hPa`).*

### 6.4 Storm-Locked `50 m` & `25 m` CM1 Vortex-Core Microscope

To resolve the actual `~150 m` ground funnel without `111 m` grid averaging, I extracted the validated `681 m` valley-floor pre-storm sounding from `WRF d03` (`08:00 UTC`; `T2m = 29.13 °C`, `SBCAPE = 3,022 J/kg`, `0 to 3 km CAPE = 225 J/kg`, `CIN = 0`) and ran controlled **`50 m` and `25 m` Cloud Model 1 (`cm1r22.0`)** simulations ([07_cm1_50m_vortex_microscope.ipynb](../notebooks/07_cm1_50m_vortex_microscope.ipynb), [08_cm1_25m_ef1_microscope.ipynb](../notebooks/08_cm1_25m_ef1_microscope.ipynb)):
* At **`50 m`**, peak clockwise spin jumped to `0.2689 s⁻¹` (`-3.03 hPa`, `64.2 dBZ` hook echo, coherent `2.9 km` tall funnel).
* Halving the inner grid to **`25 m`** unleashed a tight **`~150 m` multi-vortex funnel** reaching **`37.8 m/s` (`136 km/h`, right on the EF0 to EF1 damage boundary)**, **`-15.23 hPa`** central suction drop (roughly equivalent to shooting upward 135 m in an elevator in one second), and **`4.4579 s⁻¹`** clockwise spin (**730×** higher than `1 km` WRF), carving **20 severe wind swath squares** (`>= 105 km/h`).
* Adding ITB's observed **`15 km/h` (`4.17 m/s`) `NW → SE` (`121°`) ground translation** inside a moving `25 m` frame (`imove = 1`, `bbc = 3` surface drag) sustained **`125 km/h` (`34.7 m/s`, EF0)** gusts (`3.74 s⁻¹`, `-11.35 hPa`, `33.5 m/s` updraft) and revealed a striking **`+30.7 km/h` flank asymmetry**: because a clockwise Southern-Hemisphere vortex moving `NW → SE` adds translation speed to its **northeast (left-of-track) wall**, peak gusts hit **`124.8 km/h`** on the northeast flank vs. **`94.2 km/h`** on the southwest flank, consistent with the concentrated roof-peeling damage along the northern/PT. Kahatex side of Jl. Raya Bandung–Garut.

![50 m CM1 High-Frequency Timeline](../figures/16_cm1_50m_ctrl_vs_coolsawah_timeline.png)
*Figure 16: High-frequency `50 m` CM1 evolution comparing `CTRL` (warm urban layer), `COOL-SAWAH` (irrigated paddy), `100 m CTRL`, and flat-ground `NO-BOUNDARY` (`0.0028 s⁻¹` null).*

![3D Vortex-Core Dissection of 50 m CM1 CTRL vs COOL-SAWAH](../figures/17_cm1_50m_vortex_core_dissection.png)
*Figure 17: Plan view and vertical cross-sections of the `50 m` CM1 core showing the `2.9 km` urban funnel (left) collapsing to `1.8 km` (right) when shallow `0 to 3 km` urban buoyancy is removed.*

![25 m CM1 Timeline and Six-Scale Cascade](../figures/18_cm1_25m_ef1_timeline_and_cascade.png)
*Figure 18: Six-scale resolution cascade (`1,000 m` down to `25 m`) and `CM1-25m-CTRL` (`136 km/h`, `-15.23 hPa`) vs. `CM1-25m-COOL-SAWAH` (`112 km/h`) intensity curves.*

![25 m CM1 Multi-Vortex Core](../figures/19_cm1_25m_ef1_multivortex_funnel.png)
*Figure 19: `25 m` CM1 peak multi-vortex funnel (`136 km/h`, `4.46 s⁻¹`, `-15.23 hPa`, 20 EF0+ swath cells) vs. the `COOL-SAWAH` counterfactual (`-55%` spin, 0 severe swath cells).*

---

## 7. Causal Counterfactual Attribution: Volcanoes vs. Built-Up Urban Footprint

To separate correlation from causation, I ran controlled counterfactual experiments across three complementary setups:

### 7.1 Real-Terrain `111 m` WRF-LES Ablations (`70-min` Window)

| Metric (Interior `d05`, `111 m`, `08:06 to 09:10 UTC`) | `CTRL` (Real World) | `NO-FACTORY` (*Sawah* only) | `SMOOTHED-CALDERA` (50% relief) |
| :--- | :---: | :---: | :---: |
| **Max Terrain / Built-Up Cells** | `1,668 m` / `10,153` | `1,668 m` / `0` (`-100%`) | `1,280 m` (`-23%`) / `10,153` |
| **Mean Surface Sensible Heat Flux (`HFX`)** | `-2.01 W/m²` | `-9.58 W/m²` (`-7.6 W/m²`) | `-0.52 W/m²` |
| **Peak Saddle Anticyclonic `ζ_z` (`08:18 UTC`)** | **`+0.1344 s⁻¹`** | `+0.1393 s⁻¹` (`+3.6%`) | **`+0.0889 s⁻¹` (`-33.9%`)** |
| **Cyclonic Vortex Area (`ζ_z ≤ -0.05 s⁻¹`)** | **`83` cells** | **`70` cells (`-15.7%`)** | `82` cells *(shifted off-track)* |
| **Strong `0 to 1 km` UH Area (`\|UH\| ≥ 100 m² s⁻²`)** | **`351` cells** | **`322` cells (`-8.3%`)** | **`276` cells (`-21.4%`)** |
| **Prognostic `V_k0` (~15 m AGL) Area `≥ 14 m/s`** | **`100` cells** (`16.2 m/s`) | **`81` cells (`-19.0%`)** | **`65` cells (`-35.0%`)** |

![3-Way Causal Counterfactual Spatial Swath Comparison](../figures/13_causal_counterfactual_swaths.png)
*Figure 13: Side-by-side `111 m` WRF-LES swaths for `CTRL` (left), `NO-FACTORY` (middle), and `SMOOTHED-CALDERA` (right).*

![3-Way Causal Counterfactual Timelines](../figures/14_causal_counterfactual_timelines.png)
*Figure 14: 2-minute comparison of peak `|ζ_z|`, clockwise cyclonic `-ζ_z`, and prognostic lowest-`100 m` wind speed across the three `111 m` scenarios.*

### 7.2 Full-Day Real-Terrain `NO-FACTORY` (`10:00 to 16:30 WIB`, `1 km → 333 m → 111 m LES`), Ensemble Sensitivity & `25 m` CM1 Core

Because the 70-minute `111 m` test started after afternoon clouds had already shaded the valley, I tested the **full daytime heating cycle** across the complete real-terrain cascade (`1 km → 333 m → 111 m LES`) and paired it with a 5-member `1 km` perturbed inflow ensemble plus controlled `25 m` CM1 runs:
1. **Full 6.5-hour real-terrain `NO-FACTORY` (`10:00 to 16:30 WIB`, `1 km → 333 m → 111 m LES`):** Converting East Bandung's built-up urban and industrial corridor back to flooded rice paddies from morning sunshine onward slashed `1 km` peak dry roof heat flux (`HFX`) by **66%** (`303 → 102 W/m²`), boosted evaporative cooling (`LH`) more than **10×** (`54 → 573 W/m²`), kept the valley **`3.9 °C` cooler** right at `15:00 WIB` (`25.2 °C` vs. `29.1 °C`), and cut `1 km` afternoon peak updraft (`-17%`, `30.9 → 25.6 m/s`) and peak basin rainfall (`-35%`, `13.7 → 9.0 mm/h`). When that cooler morning air propagated all the way down into the **`111 m` 3D LES (`d05`)**, the impact was decisive:

| Full-Day Real-Terrain `111 m` LES (`08:06 to 09:10 UTC`) | `CTRL` (Real World) | `NO-FACTORY` (Full-Day 6.5 h) | Change |
| :--- | :---: | :---: | :---: |
| **Peak 10 m Wind (`V10`)** | `75 km/h` (`20.8 m/s`) | **`35 km/h` (`9.6 m/s`)** | **`-54%`** |
| **Peak Prognostic `0 to 100 m` Wind (`V100`)** | `68 km/h` (`19.0 m/s`) | **`41 km/h` (`11.5 m/s`)** | **`-39%`** |
| **Peak Column Updraft (`W`)** | `34.2 m/s` | **`21.2 m/s`** | **`-38%`** |
| **Peak Near-Surface Vorticity (`\|ζ_z\|`)** | `0.1344 s⁻¹` | **`0.0942 s⁻¹`** | **`-30%`** |
| **Severe Spin Cells (`\|ζ_z\| >= 0.05 s⁻¹`)** | `142` cells | **`41` cells** | **`-71%`** |
| **Strong Clockwise Vortex Cells (`-ζ_z >= 0.04 s⁻¹`)** | `316` cells | **`55` cells** | **`-83%`** |
| **Extreme Rotating-Updraft Cores (`UH <= -100 m²/s²`)** | `4` cells (`-122.6`) | **`0` cells** (`-94.1`) | **`-100%`** |

2. **5-Member Perturbed Inflow Ensemble & Rain Nudging (`1 km d03`):** Perturbing the pre-storm boundary layer (`12:00 WIB`) across four thermodynamic and wind envelopes (`Warm+Moist +1.2 K / +6% q`, `Cool+Dry -1.2 K / -6% q`, `East Inflow -1.5 U / +1.0 V`, `West Inflow +1.5 U / -1.0 V`) confirmed that **every single perturbation** still triggered a `58 to 61 dBZ` East Bandung thunderstorm (peak updrafts `18.5 to 31.5 m/s`, localized rain `100 to 132 mm/h`), showing the afternoon outbreak was a robust basin response rather than a lucky seed. By contrast, nudging WRF toward coarse dry ERA5 during the dry hours before `15:30 WIB` (`PARDIG-LHN`) damped local convergence (`30.8 → 11.6 m/s`).

![Full-Day Urban Removal 111 m LES and Perturbed Ensemble Synthesis](../figures/21_full_diurnal_nofactory_and_ensemble.png)
*Figure 21: Synthesis of the full-day 6.5-hour `NO-FACTORY` `111 m` LES vortex impact (`-54%` wind, `-83%` strong cyclonic cells, `0` extreme UH cores), the `1 km` morning-to-afternoon roof heating vs. evaporation switch, and the 5-member perturbed inflow ensemble + `PARDIG-LHN` spread.*

3. **`25 m` & `50 m` CM1 full-PBL experiments (`NO-BOUNDARY` vs. `COOL-SAWAH` vs. `CTRL`):**

| CM1 Core Experiment (`681 m` Valley Sounding) | Grid | Peak Cyclonic $-\zeta_z$ | Peak 10 m Wind | Core Suction $\Delta p$ | Severe Swath Cells (`>= 105 km/h`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`CM1-NO-BOUNDARY`** (Flat ground, no caldera shear) | `100 m` | `0.0028 s⁻¹` *(null, −99.9%)* | `18 km/h` (`5.1 m/s`) | `-1.39 hPa` | `0` |
| **`CM1-25m-COOL-SAWAH`** (Volcanoes + Cool Rice Paddies, −2.5 °C) | `25 m` | `2.0138 s⁻¹` (`-55%`) | `112 km/h` (`31.1 m/s`, EF0) | `-11.69 hPa` | **`0`** |
| **`CM1-25m-CTRL`** (**Volcanoes + Warm Urban Air**) | **`25 m`** | **`4.4579 s⁻¹`** | **`136 km/h` (`37.8 m/s`, EF0/EF1)** | **`-15.23 hPa`** | **`20`** |

**Causal Verdict (Match + Fuel):**
* **Volcanoes were the match (mandatory):** Without the mountain-channeled low-level wind boundary, cyclonic spin drops by **99.9%** (`0.0028 s⁻¹`) and no whirlwind forms even under `3,022 J/kg` of convective fuel.
* **Built-up urban and industrial roofs were the fuel (intensifier & sustainer):** Removing pre-storm urban heating cuts peak 25 m spin by **55%**, lowers peak gusts from `136` to `112 km/h`, removes all **20 severe swath cells**, shrinks the funnel from `2.9 km` to `1.8 km`, wipes out **99.8%** of mixed-phase graupel (`50 m` test), and causes the free-evolving vortex to decay **7.4× faster**.

---

## 8. Honest Model Audit & Comparing Indonesian Scientific Perspectives

### 8.1 Track & Direction Audit: Free-Running WRF vs. `Obs-Guided` Reconstruction & ITB's Observed Swath

Comparing the free-running `111 m` WRF track directly against **ITB's field damage survey** (`Peta Luas Kerusakan Tornado`, Tim Lab Meteorologi Terapan ITB, 25 Feb 2024) reveals both what matched and where a free-running ERA5 run diverged:
* **Observed ITB swath:** Starts near **Desa Sayang / Cintamulya (Jatinangor)** (`-6.9425, 107.7680`), sweeps **NW → SE** (`~121°` axis, `~15 km/h`) across **PT. Gistex**, **PT. Kahatex** (`-6.9613, 107.7927`), the geolocated **Blue-Dome Mosque** on Jl. Raya Bandung–Garut (`-6.9650, 107.8056`), and ends near **Borma Toserba Rancaekek** (`-6.9660, 107.8090`), spanning ~4 to 5 km (~516 m wide, 305 ha, ~30 min duration).
* **Simulated `111 m` WRF track:** Aligns on the **exact same WNW–ESE valley axis (`297°`, within `4°`)** and matches the timing (`15:30 to 15:50 WIB`) and speed (~18 km/h), **but drifts in the opposite direction (`ESE → WNW`)** roughly **2 to 4 km west of PT. Kahatex** (while weaker secondary vortices spin up within 1 km of PT. Kahatex).
* **Root cause independently verified across ERA5, NOAA GFS `0.25°`, and Thompson microphysics (`mp_physics = 8`):** Auditing vertical wind profiles in raw ERA5 (`09:00 UTC`), `WRF d03` (`08:30 to 08:45 UTC`), and independent **NOAA GFS `0.25°` (`06Z f003 = 09:00 UTC`)** over Bandung confirmed zero coding or sign bugs (WRF matched ERA5 within `< 0.5 m/s`): at `16:00 WIB`, **low-level `850 hPa` valley flow was weak or eastward** (`+2.3 to +3.1 m/s` in WRF/ERA5; `0.4 m/s` near-calm in GFS), while **mid-level `700 to 500 hPa` steering winds blew SE → NW in both global datasets** (`5.9 m/s` in ERA5; `2.9 m/s` toward `326°` at `700 hPa` and `4.0 m/s` toward `341°` at `500 hPa` in NOAA GFS). A dedicated microphysics sensitivity run switching from **Morrison (`mp_physics = 10`)** to **Thompson (`mp_physics = 8`)** produced a milder cold pool (`-5.01 °C` vs. `-6.34 °C`), weaker `15:30 to 15:45 WIB` updrafts (`19.6 m/s` peak vs. Morrison's `30.8 m/s`, passing `8.1 km` south of PT. Kahatex vs. Morrison's `3.0 km`), and still drifted westward (`dE = -21.8 km`), just like all four perturbed inflow runs. In addition, inspecting the `15:00 WIB` (`08:00 UTC`) `d04 → d05` initial state revealed that a premature model shower had already cooled PT. Kahatex to `23.6 °C` (while satellite `PARDIG-NRT` still observed `0.0 mm/h`).
* **`Obs-Guided` (Observation-Guided) `111 m` WRF-LES Reconstruction (`NW → SE` across PT. Kahatex):** To test whether removing those two pre-storm biases reproduces the observed track inside full 3D Navier–Stokes physics, I ran an `Obs-Guided` `111 m` WRF-LES (`les_obs_guided`) over the exact same `30 m` volcanoes and `10 m` WorldCover with three transparent constraints: (1) shifting the `1.5 to 5.5 km` steering layer to match ITB's observed `~11 to 14 km/h` `NW → SE` (`115°`) flanking-line motion while leaving `0 to 500 m` valley flow untouched, (2) restoring pre-`15:30 WIB` clear-sky valley warmth over the prematurely cooled PT. Kahatex–Borma floor (`23.6 → 27.1 °C`), and (3) seeding a gentle warm-moist trigger (`+1.6 K`, `+10% q`) just NW of Desa Sayang. The result closed the spatial offset by ~75%: corridor clockwise spin jumped **`+70%`** (`0.0517 → 0.0879 s⁻¹`, `37.8 m/s` updraft), the basin #1 vortex core locked within **`0.88 km` of PT. Kahatex** at `15:42 WIB`, and the mature touchdown core marched cleanly **`NW → SE`** from **Desa Sayang (`15:38 WIB`)** across **PT. Gistex (`15:44–15:48 WIB`, `-0.064 s⁻¹`)** straight past **PT. Kahatex (`15:50–15:52 WIB`)** toward Borma. Both the **Free-Running ERA5 Baseline** and the **`Obs-Guided` (`NW → SE`) Reconstruction** are available side-by-side in the interactive 3D Explorer.

![Free-Running ERA5 vs. Obs-Guided 111 m WRF-LES Over PT. Kahatex](../figures/22_obs_guided_vs_freerunning_kahatex.png)
*Figure 22: Comparison of the Free-Running ERA5 baseline (Panel A, main core shifted 3–7 km west) against the `Obs-Guided` (Observation-Guided) `111 m` WRF-LES reconstruction (Panel B, clockwise vortex locked along ITB's yellow swath and within `0.88 km` of PT. Kahatex right during `15:32 to 15:52 WIB`).*

### 8.2 Comparing Findings With BMKG, BRIN, IPB, and ITB

* **BMKG (Guswanto, Teguh Rahayu & Meteorology Division), Aligned:** Confirms abundant wet-season moisture, local convective instability (`SBCAPE = 3,022 J/kg`, weak upper shear), and *puting beliung* framing. The grid-cascade (`42 km/h` at `1 km` vs. `136 km/h` at `25 m`) also explains constructively how BMKG's Jatinangor AWS measured `36.8 km/h` outside the narrow `~150 m` core.
* **BRIN (Dr. Erma Yulihastin), Diverges on satellite scale; partial overlap on urban heat:** My analysis **does not support** describing Himawari-9 imagery as showing a visible ground vortex eye (2 km IR / 500 m visible pixels observe the opaque ~15 km `-76.2 °C` cloud top, not a `~150 m` ground funnel underneath). On urban land conversion, my runs show urban heat acted as secondary fuel rather than the sole cause, as volcanic topography was still required to generate initial spin.
* **IPB (Kiki et al., *Theoretical & Applied Climatology* 2026; *JMG*; *Frontiers in Climate*), Strongly aligned:** Independently converges on the exact same `111 m` boundary-driven, non-supercell (landspout) vorticity-stretching mechanism; the `25 m` hook echo (`60 to 68 dBZ`) and `2.9 km` urban vortex height match their `1.2 to 3.1 km` Indonesian radar TVD range; and their 15-year national inventory (63.3% of events on Java, DJF peak, +189% infrastructure damage rise) frames Rancaekek in national context.
* **ITB (Dr. Nurjanna Joko Trilaksono, Dr. Muhammad Rais Abdillah, Dr. Prasanti Widyasih Sarli & FITB/FTSL), Aligned:** Empirical ~4 km × 516 m field damage swath, ~30 min duration, >1,000 damaged buildings, and EF0 to EF1 structural roof assessment align closely with BMKG, IPB, and the `136 km/h` `25 m` core + `21.6%` Sentinel-1 SAR roof disruption.

---

## 9. Limitations, Interactive 3D Explorer & Reproducibility

### Remaining Limitations
* **No live Doppler radar or minute-level AWS assimilation:** Assimilating BMKG C-band Doppler radial velocity/reflectivity right at `15:00 to 15:20 WIB` would be required to lock individual convective cells onto exact street coordinates.
* **Single global reanalysis forcing (ERA5):** While NOAA GFS `0.25°` independently confirmed ERA5's `700 to 500 hPa` `SE → NW` steering and a Thompson (`mp_physics = 8`) sensitivity run confirmed westward drift with a milder `-5.01 °C` cold pool (confirming Morrison `mp_physics = 10` as the closer `15:30 to 15:45 WIB` match), running full 3D LES nests driven by high-frequency local radar/AWS data assimilation remains the logical next step for street-level deterministic replays.

### Open Code, Notebooks & Interactive Dashboard
Every script, WRF/CM1 configuration, executed Jupyter notebook, and the interactive web dashboard is archived in this repository:
* **Interactive 3D Explorer (GitHub Pages):** [dashboard/](../dashboard/) (Observable Framework + Three.js + D3.js), featuring:
  * **15-second full-hour 3D atmospheric cubes (`241` frames, `15:06 to 16:06 WIB`)** across all four `111 m` WRF-LES scenarios plus **`97` frames** (`0 to 24 min`) for the `25 m` CM1 core cube, sharing a single scenario-agnostic **full-domain `200 × 180` WRF `CMAX` (`≥ 40 dBZ`) storm-core track (`core_xy`)** between 3D and 2D (`0.000 km` divergence).
  * **Interactive Section 5 All-Scenario Track Map, 15-Second Valley Evolution Chart & Condition Lab:** Zoomable (`1.0×` to `10.0×` + `Focus PT. Kahatex (3.5×)`), hover-to-isolate basin map comparing full-domain `CMAX` storm-core trajectories (solid real/guided runs vs. dashed counterfactuals) and translucent valley-floor clockwise vortex footprints (`ζ ≤ -0.035 s⁻¹`, `h < 800 m`) against ITB's observed swath; a 241-frame 15-second multi-scenario timeline (`3 km` PT. Kahatex corridor spin, peak `111 m` wind, and peak storm updraft lift) with click-to-jump-3D; and an **Interactive Condition Lab** (`#sec-condition-lab`) anchored to verified WRF/CM1 runs with 4 physical levers, 3-step physics chain strip, animated airflow + steering shift, EF0/EF1 wind-damage threshold bar, and a two-way hover-and-drag `Match × Fuel` regime map.
  * **45° Skew-T Log-P sounding** (Southern-Hemisphere WMO wind barbs + `681 m` valley-floor parcel toggle), **WeatherNext 3 (`0.1°`) `00Z/03Z/06Z` multi-variable lead-time explorer**, 4-metric **Resolution Microscope**, and Plain-English Glossary. Powered by [src/export_dashboard_data.py](../src/export_dashboard_data.py), [src/export_15s_cubes.py](../src/export_15s_cubes.py), [src/export_admin_boundaries.py](../src/export_admin_boundaries.py), and [src/export_terrain_textures.py](../src/export_terrain_textures.py).
* **Data Fetchers:** [src/data/](../src/data/) (`pardig.py`, `satweave.py`, `himawari.py`, `era5.py`, `weathernext3_ee.py`, `openmeteo_ukmo.py`, `surface_eo.py`, `sentinel_eo.py`, `sentinel1_sar.py`).
* **Python-to-WRF Bridge & Surface Surgery:** [src/wps_bridge/arco_to_wps.py](../src/wps_bridge/arco_to_wps.py), [src/wps_bridge/geo_surgery.py](../src/wps_bridge/geo_surgery.py), [src/wps_bridge/pardig_lhn.py](../src/wps_bridge/pardig_lhn.py), [src/diagnostics/indices.py](../src/diagnostics/indices.py).
* **Model Configurations, Workflow & Build Guide:** [wrf_configs/](../wrf_configs/), [cm1_configs/](../cm1_configs/), [environment.yml](../environment.yml), [docs/simulation-workflow-and-wrf-guide.md](simulation-workflow-and-wrf-guide.md), [docs/wsl2-wrf-cm1-setup.md](wsl2-wrf-cm1-setup.md).
* **Executed Analysis Notebooks:**
  1. [01_pardig_satweave_recon.ipynb](../notebooks/01_pardig_satweave_recon.ipynb): 15-min PARDIG-NRT & 30-min SatWeave ignition (Figs. `01 to 02`)
  2. [02_himawari9_era5_recon.ipynb](../notebooks/02_himawari9_era5_recon.ipynb): 500 m Vis / 2 km IR cloud-top explosion & ARCO-ERA5 Skew-T (Figs. `03 to 04`)
  3. [03_wrf_baseline_d03_verification.ipynb](../notebooks/03_wrf_baseline_d03_verification.ipynb): `1 km` WRF `v4.8.1` baseline vs. PARDIG-NRT (Figs. `05 to 06`)
  4. [04_prithvi_damage_landuse.ipynb](../notebooks/04_prithvi_damage_landuse.ipynb): `10 m` Sentinel-2 L2A & `10 m` Sentinel-1 RTC SAR forensic overlays (Figs. `12`, `15`)
  5. [05_wrf_les_verification.ipynb](../notebooks/05_wrf_les_verification.ipynb): `111 m` 3D Deardorff TKE LES swaths & 3D vortex dissection (Figs. `08 to 11`)
  6. [06_causal_counterfactual_attribution.ipynb](../notebooks/06_causal_counterfactual_attribution.ipynb): 3-way `CTRL` vs. `NO-FACTORY` vs. `SMOOTHED-CALDERA` attribution (Figs. `13 to 14`)
  7. [07_cm1_50m_vortex_microscope.ipynb](../notebooks/07_cm1_50m_vortex_microscope.ipynb): `50 m` CM1 vortex-core microscope & full-PBL `0 to 3 km CAPE` bifurcation (Figs. `16 to 17`)
  8. [08_cm1_25m_ef1_microscope.ipynb](../notebooks/08_cm1_25m_ef1_microscope.ipynb): `25 m` CM1 multi-vortex core (`136 km/h` EF0 to EF1 boundary, `-15.23 hPa`, Figs. `18 to 19`)
  9. [09_full_diurnal_d06_and_ensemble.ipynb](../notebooks/09_full_diurnal_d06_and_ensemble.ipynb): `37 m` 6th-nest real-terrain LES (`d06`), full-day `111 m` `NO-FACTORY` ablation, and 5-member perturbed inflow ensemble synthesis (Figs. `20 to 21`)
