# Inside an Equatorial Puting Beliung: Reconstructing the 21 February 2024 Rancaekek Whirlwind with Open Earth Data, `111 m` to `37 m` WRF-LES, and a `25 m` CM1 Microscope

> **Event:** Rancaekek, Jatinangor, and Cicalengka Severe *Puting Beliung* (localized rotating whirlwind reaching EF0 to EF1 wind-damage intensity)  
> **Date & Time:** 21 February 2024, ~15:30 to 16:00 WIB (`08:30 to 09:00 UTC`)  
> **Location:** Eastern Bandung Basin (*Cekungan Bandung*), West Java, Indonesia (`~6.95°S, 107.76°E`)  
> **Modeling Stack:** WeatherNext 3 (`0.05°`) + ARCO-ERA5 → `pywinter` → WRF `v4.8.1` (`9 km → 3 km → 1 km → 333 m → 111 m → 37 m` 3D Deardorff TKE LES) + Stage 3 `30 m` DEM & `10 m` WorldCover Surgery + **Companion `50 m` and `25 m` CM1 (`cm1r22.0`) Vortex-Core Microscope** + **All-Weather `10 m` Sentinel-1 SAR (26 h Post-Event)**  
> **Interactive 3D Explorer:** [bennyistanto.github.io/ai2les-rancaekek](https://bennyistanto.github.io/ai2les-rancaekek/)

> **Experimental weekend project:** This report documents a personal project built casually on weekends to study how volcanic topography, urban heat, AI forecasts, and open physics models interact. Real weather is far more complex than any desktop simulation, so parts of this reconstruction are simplified and may not be 100% accurate. Treat it as an open learning experiment rather than an official weather report or BMKG advisory.

---

## 1. Research Goal

Intense rotating windstorms are usually associated with mid-latitude regions like the U.S. Great Plains, where jet-stream wind shear and Earth's rotation twist thunderstorms into towering supercells. Yet on the afternoon of **21 February 2024**, just **6.95 degrees south of the Equator**, an unusually fierce *puting beliung* tore a ~4 km damage swath through **Rancaekek, Jatinangor, and Cicalengka** in West Java, peeling corrugated-metal roofs off major textile factories along *Jalan Raya Rancaekek* and damaging over 1,000 buildings with roof failure consistent with the **EF0 to EF1** wind-damage yardstick.

My goal in this project is not merely to *re-simulate* that storm, but to build an open, reproducible **physics-resolved Large Eddy Simulation** capable of answering a causal scientific question:

> **How did a damaging *puting beliung* spin up inside an almost shear-free equatorial atmosphere, and how much of the blame belongs to the surrounding volcanic caldera versus the corrugated-metal industrial corridor built on the basin floor?**

To answer that, I combined open satellite, AI forecast, and reanalysis streams with a **six-step telescoping atmospheric microscope** (zooming from `9 km` across Java all the way down to `111 m` and `37 m` real-terrain WRF-LES and a `25 m` CM1 vortex core), and then ran **controlled counterfactual experiments** by digitally replacing Rancaekek's factories with flooded rice paddies (*No-Factory*) and flattening the surrounding volcanic mountains (*Smoothed-Caldera*).

---

## 2. Short Introduction: The Equatorial Vortex Paradox

At mid-latitudes (`~35°–45°`), two synoptic ingredients dominate severe tornado genesis: strong deep-layer vertical wind shear (`0–6 km` bulk shear $> 20\ \text{m s}^{-1}$) and significant planetary vorticity from Earth's rotation (the Coriolis parameter $f$). At Rancaekek's latitude ($\phi = -6.95^\circ$), planetary vorticity is tiny:

$$
f = 2\Omega \sin(\phi) \approx 2 \left(7.292 \times 10^{-5}\ \text{s}^{-1}\right) \sin(-6.95^\circ) \approx -1.76 \times 10^{-5}\ \text{s}^{-1}
$$

That is roughly **six times weaker** than in Oklahoma (`35°N`), and the negative sign reflects that cyclonic (low-pressure) spin in the Southern Hemisphere rotates **clockwise** ($\zeta_z < 0$). Worse still for textbook supercell theory, on 21 February 2024 the pre-storm reanalysis showed **`0–6 km` bulk wind shear of just `1.5–2.2 m/s`**, virtually stagnant winds from the surface to 6 km altitude. By standard mid-latitude supercell indices, the atmosphere looked completely benign.

So where did the spin come from? Look down at the geography of the **Bandung Basin** (*Cekungan Bandung*). The basin floor sits around **`670 m` above sea level**, surrounded like an amphitheater by volcanic peaks rising past `1,800–2,400 m`, including **Mt. Manglayang (`1,818 m`)** directly north of Rancaekek and **Mt. Geulis (`~1,280 m`)** just to its east. Right through the eastern Rancaekek–Cicalengka saddle runs a stark man-made thermal contrast: vast sheets of sun-baked, corrugated-metal textile factories (*PT Kahatex* and neighboring industrial estates along *Jalan Raya Rancaekek*) pressed directly against kilometers of wet, flooded rice paddies (*sawah*).

Under intense afternoon tropical sunshine, that volcanic bowl acts as a **solar pressure cooker and topographic wind funnel**. If colliding outflow boundaries from early mountain-rim storms meet steep terrain-channeled winds and sharp factory-versus-*sawah* buoyancy gradients, thin ribbons of near-surface vorticity can be generated locally, and then violently stretched upward the instant an explosive tropical updraft erupts overhead.

---

## 3. Datasets & Instruments: What's Possible, and What's Not

Rather than relying on a single coarse reanalysis or waiting behind slow data-portal queues, I assembled an all-open, cloud-native data stack where each dataset acts as a specialized scientific instrument.

### 3.1 Datasets Used in This Reconstruction

| Dataset & Source | Native Resolution & Cadence | Access / Format | Specific Scientific Role |
| :--- | :--- | :--- | :--- |
| **Google DeepMind PARDIG-NRT** (`gs://pardig_1/NRT/zarr/2016_to_2025/predictions.zarr`) | `0.1°` (~11 km), **15-min** | Public GCS Zarr v3 (`CC BY 4.0`) | Pinpoints exact 15-min convective ignition over Rancaekek (`08:00–09:00 UTC`) and benchmarks WRF `d03` rainfall. |
| **Google DeepMind SatWeave** (`gs://satweave_1/zarr/2016_to_2025/mosaic.zarr`) | `0.1°` (~11 km), **30-min**, 17 bands | Public GCS Zarr v3 (`CC BY 4.0`) | Multi-spectral synoptic/mesoscale IR (`10.4 µm`) and overshooting-top `WV − IR` (`6.2 − 10.4 µm`) context. |
| **Native Himawari-9 AHI ISatSS** (`s3://noaa-himawari9/AHI-L2-FLDK-ISatSS/`, tiles `T046 + T047`) | **`500 m`** (Band 3 Vis) & **`2 km`** (Band 13 IR), **10-min** | Public AWS S3 NetCDF-4 | Resolves the nascent bubbling cumulus turret (`-24.85 K / 10 min` cooling!) right over Rancaekek. |
| **Google Cloud ARCO-ERA5** (`gs://gcp-public-data-arco-era5/ar/full_37-1h-0p25deg-chunk-1.zarr-v3`) | `0.25°` (~28 km), **1-hour**, **37 pressure levels** + surface + 4 soil layers | Public GCS Zarr v3 | Pre-storm Skew-T sounding, CM1 `input_sounding`, and direct `pywinter` → WRF initial/boundary forcing. |
| **Copernicus GLO-30 DEM** (`s3://copernicus-dem-30m/`) | **`30 m`** elevation | Public AWS S3 COG | Replaces smoothed ~900 m GMTED2010 terrain in `geo_em.d04/d05.nc` (restoring Mt. Manglayang to `1,817 m`). |
| **ESA WorldCover 2021** (`s3://esa-worldcover/v200/2021/map/`) | **`10 m`** land cover | Public AWS S3 COG | Replaces outdated ~1 km MODIS land use (expanding Rancaekek's urban/industrial belt **7.3×**). |
| **Sentinel-2 L2A** (Element84 Earth Search STAC, tile `48MZT`) | **`10 m`** optical RGB + NIR | Public AWS S3 COG | Pre-event (`Feb 2024`, incl. 24 h pre-storm) & post-event (`Mar 2024`) imagery for forensic LES swath overlay. |
| **Sentinel-1 RTC C-Band SAR** (Microsoft Planetary Computer STAC, `rel_orbit = 98`) | **`10 m`** dual-pol `VV`/`VH` backscatter | Public Azure COG | **All-weather, cloud-free** structural change detection captured **26 hours post-tornado** (`2024-01-29` → `2024-02-22 11:15 UTC`). |

### 3.2 What's Possible: and What's Not (Candid Engineering Assessment)

A realistic research report is just as clear about **physical and computational limits** as about successes:

| Question / Capability | Possible Today? | Why, and What It Means for This Study |
| :--- | :---: | :--- |
| **Is it possible to initialize WRF or soundings from `0.1°` ERA5-Land or AgERA5 instead of `0.25°` ERA5?** | **No** | Both **ERA5-Land** and **AgERA5** are *land-surface-only* datasets, they contain **zero upper-air pressure levels** (`1000–1 hPa`) and mask out the Java Sea and Indian Ocean (plus AgERA5 is daily, missing the diurnal cycle). They cannot compute a vertical sounding or initialize 3D WRF. *(ERA5-Land is only useful as an optional `0.1°` soil-moisture patch on top of 3D ERA5.)* |
| **Can global AI weather models (`0.1°–0.25°`) resolve the Rancaekek tornado funnel directly?** | **No** | A tornado funnel is `50–150 m` wide, two to three orders of magnitude smaller than a `10–25 km` AI grid pixel. Global AI models are superb for **ensemble storyline mining** (WeatherNext 3) and **synoptic adjoint sensitivity** (Aurora/Anemoi), not for simulating the vortex itself. |
| **Is it possible to run 0.1° global Aurora / Anemoi differentiable adjoints on a local workstation?** | **Not locally** | My workstation has **80 CPU cores and 188 GB RAM** (a powerhouse for CPU-based WRF-LES and CM1!), but its local GPU is a **Quadro P2000 (5 GB VRAM)**, too small for global `0.1°` PyTorch adjoint backpropagation (which requires `24–80 GB` cloud/HPC VRAM). |
| **Can a `111 m` WRF-LES resolve coherent tornadic misocyclones & swath tracks?** | **Yes** | At `dx = 111 m`, 3D Deardorff TKE LES cleanly resolves `300–600 m` parent vortex tubes (`|ζ_z| = 0.05–0.13 s⁻¹`, `0–1 km UH > 300 m² s⁻²`) and dynamic pressure drops. |
| **Can a `111 m` grid directly resolve peak 3-second EF1–EF2 core wind gusts (`38–60 m/s`)?** | **Partially** | A `111 m` grid cell spatially averages winds across a `111 × 111 m` box, inherently smoothing narrow `30–60 m` suction-vortex cores. Pushing down to my **`50 m` CM1 vortex-core microscope** (`Stage G`) nearly doubles near-surface cyclonic vorticity (`0.148 → 0.269 s⁻¹`) and deepens the core pressure drop (`-3.03 hPa`), while directly resolving peak 3-second EF2 suction gusts requires pushing even finer (`~15–25 m`). |
| **Were BMKG Doppler radar, AWS station logs, or WeatherNext 3 allowlisted archives included in Phase 1?** | **Not yet** | Phase 1–5 intentionally relied 100% on **immediately open public data** so anyone can reproduce the entire pipeline today. Assimilating BMKG AWS/radar, BIG InaCORS GNSS PWV, and WeatherNext 3 ensembles are modular drop-in extensions. |

---

## 4. Overall Approach & Modeling Architecture

Instead of fighting legacy GRIB downloads (Copernicus CDS stalled mid-download during testing!) or burning compute on a monolithic 5-nest online run, I built a **clean, modular Python-to-WRF-LES pipeline** running natively on **WSL2 Debian 13 (GCC/GFortran 14.2.0, 80 cores, 188 GB RAM, native Linux `ext4` filesystem)**:

```mermaid
flowchart TD
    A["Open Satellite & Reanalysis Streams<br/>PARDIG-NRT 15m | SatWeave 30m | Himawari-9 500m/2km | ARCO-ERA5 37-lvl"] --> B["Phase 1 Reconnaissance<br/>Convective timing, Skew-T CAPE/shear, parallax check"]
    A --> C["Python pywinter Bridge (arco_to_wps.py)<br/>ARCO-ERA5 NetCDF -> WPS Intermediate FILE:YYYY-MM-DD_HH"]
    D["Stage 3 Surface EO<br/>30 m Copernicus GLO-30 DEM + 10 m ESA WorldCover"] --> E["geo_surgery.py<br/>Upgrade geo_em.d04/d05 + Slope Cap (max_slope=0.28)"]
    C --> F["WPS v4.7.0 (geogrid + metgrid)<br/>5-Nest Bandung Basin Grid (9 km -> 111 m)"]
    E --> F
    F --> G["WRF v4.8.1 Baseline (d01-d03: 9 -> 3 -> 1 km)<br/>12 h (00-12 UTC), 80 lvls, Morrison + Shin-Hong + Noah-MP/UCM"]
    G --> H["Offline Nesting Stage 1: ndown.exe (15-min LBCs)<br/>d04 (333 m), 07:00-09:30 UTC, 5-min output"]
    H --> I["Offline Nesting Stage 2: ndown.exe (5-min LBCs)<br/>d05 (111 m) 3D Deardorff TKE LES, 08:00-09:10 UTC, 2-min output"]
    I --> J["CTRL Run<br/>30 m DEM + 10 m Factories"]
    I --> K["Counterfactual 1: NO-FACTORY<br/>All urban -> Sawah, sf_urban=0"]
    I --> L["Counterfactual 2: SMOOTHED-CALDERA<br/>Caldera relief >675 m damped 50%"]
    J --> M["Stage 5 Forensic Verification & Causal Attribution<br/>10 m Sentinel-2 + 26 h Sentinel-1 SAR overlay, dynamic dP, 3-way ablation"]
    K --> M
    L --> M
    G --> N["50 m CM1 (cm1r22.0) Vortex-Core Microscope<br/>True 681 m d03 Sounding | NO-BOUNDARY vs 50 m CTRL vs COOL-SAWAH"]
    N --> M
```

### Why Two-Stage Offline Nesting (`ndown.exe`) + WRF `v4.8.1`?
1. **Upgrading to WRF `v4.8.1` + WPS `v4.7.0`:** Mid-project I upgraded from `v4.6.1` to **`v4.8.1`** specifically because `v4.8.1` fixed two bugs directly affecting my physics stack: (a) an entrainment heat-flux (`hfxpbl`) scaling bug in the unified **Shin-Hong gray-zone PBL** (`bl_pbl_physics = 11`), and (b) **Noah-MP urban/canopy process fixes** (`sf_surface_physics = 4`, `sf_urban_physics = 1`).
2. **Bypassing GRIB with `pywinter`:** Converting public GCS **ARCO-ERA5** directly into WPS Intermediate `FILE:YYYY-MM-DD_HH` records (all 37 pressure levels + surface + 4 ECMWF soil layers `000007/007028/028100/100289`) took **2 seconds** and eliminated CDS queue stalls completely.
3. **Why two-stage `ndown.exe` (`d03 → d04 → d05`)?** Once the `d01–d03` baseline (`9 → 3 → 1 km`) nailed the exact storm timing and location over Rancaekek, offline nesting let us feed `15-min` boundaries into `d04` (`333 m`, 2.5 h) and `5-min` boundaries into `d05` (`111 m` LES, 70 min), making every `111 m` counterfactual ablation cleanly repeatable under **identical parent storm forcing**.

---

## 5. Physics & Mathematical Methods

### 5.1 Telescoping Domain & Physics Configuration

| Domain | Grid Spacing (`dx`) | Dimensions (`nx × ny × nz`) | Coverage | Time Step (`dt`) | Boundary Layer / Turbulence | Convection | Output Cadence |
| :--- | :---: | :---: | :--- | :---: | :--- | :--- | :---: |
| **`d01`** | `9.0 km` | `121 × 101 × 80` | Java, Java Sea, Indian Ocean | `36 s` | Shin-Hong PBL (`11`) + 2D Smag. | Kain-Fritsch (`1`) | `60 min` |
| **`d02`** | `3.0 km` | `121 × 103 × 80` | West Java volcanic chain | `12 s` | Shin-Hong PBL (`11`) + 2D Smag. | Explicit (`0`) | `30 min` |
| **`d03`** | `1.0 km` | `151 × 121 × 80` | Full Bandung Basin | `4 s` | Shin-Hong PBL (`11`) + 2D Smag. | Explicit (`0`) | `15 min` |
| **`d04`** | `333.3 m` | `181 × 151 × 80` | Eastern Bandung Basin + Rim | `1.5 s` | Shin-Hong PBL (`11`) + 2D Smag. | Explicit (`0`) | `5 min` |
| **`d05`** | **`111.1 m`** | `211 × 181 × 80` | Rancaekek–Jatinangor–Manglayang (`23 × 20 km`) | **`0.5 s`** | **3D 1.5-order Deardorff TKE LES (`bl_pbl=0, km_opt=2`)** | Explicit (`0`) | **`2 min`** |

*Common physics across all domains:* **Morrison 2-moment microphysics (`mp_physics = 10`)** for accurate cold-pool buoyancy; **RRTMG** radiation with **`topo_shading = 1`** and **`slope_rad = 1`** (capturing caldera-wall shadowing and differential valley-slope heating); **Noah-MP LSM (`sf_surface_physics = 4`)** + **Single-Layer Urban Canopy Model (`sf_urban_physics = 1`)** on `d03–d05`; stretched vertical grid (`dzbot = 20 m`, `e_vert = 80`, `p_top = 50 hPa`); and `mix_isotropic = 0` on `d05` so vertical mixing length ($\ell_v = \Delta z \approx 20\ \text{m}$) is not over-diffused by horizontal grid width ($\Delta x = 111\ \text{m}$).

### 5.2 Governing Diagnostic Equations

**1. 3D Vertical Vorticity Tendency (Why Equatorial Tornadoes Don't Need Big $f$):**
The rate of change of vertical relative vorticity $\zeta_z = \frac{\partial v}{\partial x} - \frac{\partial u}{\partial y}$ following an air parcel is:

$$
\frac{D\zeta_z}{Dt} = \underbrace{-(\zeta_z + f)\left(\frac{\partial u}{\partial x} + \frac{\partial v}{\partial y}\right)}_{\text{Vortex Stretching}} \underbrace{-\left(\frac{\partial w}{\partial x}\frac{\partial v}{\partial z} - \frac{\partial w}{\partial y}\frac{\partial u}{\partial z}\right)}_{\text{Tilting of Horizontal Vorticity}} \underbrace{+ \frac{1}{\rho^2}\left(\frac{\partial \rho}{\partial x}\frac{\partial p}{\partial y} - \frac{\partial \rho}{\partial y}\frac{\partial p}{\partial x}\right)}_{\text{Baroclinic (Solenoidal) Generation}} + \mathcal{F}_z
$$

Even when $f \approx -1.76 \times 10^{-5}\ \text{s}^{-1}$ is tiny, strong low-level convergence ($-(\partial_x u + \partial_y v) > 0$) beneath an intense tropical updraft ($\partial_z w > 0$) exponentially stretches any pre-existing horizontal shear or baroclinically generated vorticity ($\zeta_z$) created along colliding outflow boundaries, volcanic gaps, and factory-versus-*sawah* thermal edges.

**2. Shallow Equatorial Stretching Fuel (`0–3 km CAPE`):**
Rather than relying solely on full-troposphere CAPE, shallow vortex stretching responds strongly to low-level buoyancy integrated over the lowest `3 km` AGL:

$$
\text{CAPE}_{0\text{--}3} = \int_{z_{\text{LFC}}}^{3\ \text{km}} g \left( \frac{T_{v,p}(z) - T_{v,e}(z)}{T_{v,e}(z)} \right)^+ dz
$$

**3. Shallow `0–1 km` Updraft Helicity (`UH`):**
To track rotating low-level updrafts across the `111 m` LES grid, this diagnostic integrates the product of upward vertical velocity ($w > 0$) and vertical vorticity across the lowest kilometer:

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
Over mountainous terrain, raw surface pressure $p_s(x,y)$ varies by `> 35 hPa` simply due to elevation. To isolate pure vortex-core dynamic suction without terrain contamination, I compute the time-anomaly relative to pre-storm `08:00 UTC` minus the domain-median diurnal tide:

$$
\Delta p_{\text{dyn}}(x,y,t) = \left[p_s(x,y,t) - p_s(x,y,t_0)\right] - \operatorname{median}_{(x',y')}\!\left[p_s(x',y',t) - p_s(x',y',t_0)\right]
$$

**6. Selective Steep-Slope Limiter for `111 m` Volcanic LES Stability:**
Unfiltered `30 m` DEM cliffs along Mt. Manglayang's summit (`> 40°` slopes) triggered vertical CFL blowups (`w-cfl = 4.39` at `k = 3`) in WRF's terrain-following coordinate on my initial `111 m` test. Applying an iterative 5-point Laplacian strictly to grid cells where $|\Delta h / \Delta x| > 0.28$ (paired with `time_step_sound = 6`, `epssm = 0.5`, and light monotonic `diff_6th_factor = 0.06`) eliminated **100% of CFL warnings** across all three 70-minute `111 m` LES simulations while leaving the basin floor and saddle completely untouched.

---

## 6. Intermediate Outputs & Step-by-Step Scientific Story

### Stage A: The Sun-Baked Pocket & `08:30 UTC` Ignition (PARDIG-NRT & SatWeave)

The first open-data reconnaissance ([01_pardig_satweave_recon.ipynb](../notebooks/01_pardig_satweave_recon.ipynb)) revealed a striking mesoscale setup. Throughout the early afternoon (`06:00–07:45 UTC` / `13:00–14:45 WIB`), **Rancaekek itself sat inside a completely dry, sun-baked clear pocket** (`0.00 mm/h` in PARDIG-NRT; warm `+18.5 to +21.7 °C` brightness temperature in SatWeave `10.4 µm` IR), soaking up intense solar heating while deep convective towers (`-36 °C → -53 °C`, `11–14 mm/h`) were already firing around the surrounding volcanic slopes.

Then, right at **`08:00–08:30 UTC` (`15:00–15:30 WIB`)**, precipitation exploded from `0.00 → 2.02 → 5.24 → 14.36 mm/h` directly over Rancaekek, becoming the **single strongest rain core in the entire Bandung Basin at the exact minute of tornado touchdown**, before its anvil chilled past `-70.9 °C` (`09:00 UTC`) and punched into the stratosphere (`-83.7 °C`, positive `WV − IR` BTD of `+0.78 to +1.57 K`).

![Phase 1 PARDIG-NRT and SatWeave Timeline](../figures/01_timeline_pardig_satweave.png)
*Figure 1: 15-minute PARDIG-NRT precipitation rate (top) and 30-minute SatWeave 10.4 µm brightness temperature & WV–IR BTD (bottom) over Rancaekek and the Bandung Basin on 21 Feb 2024. The crimson band marks the observed 15:20–16:10 WIB tornado window.*

![Phase 1 Spatial Evolution of SatWeave IR and PARDIG Rain Rate](../figures/02_spatial_pardig_satweave.png)
*Figure 2: Spatial storm evolution across West Java (`07:30–09:30 UTC`). Notice the isolated PARDIG-NRT rain bullseye igniting directly on top of the Rancaekek star (`★`) at `08:30 UTC` (`15:30 WIB`), followed immediately by a `-70 °C` IR tower at `09:00 UTC`.*

---

### Stage B: Explosive `-24.85 K / 10 min` Turret & The Shear-Free Sounding (Himawari-9 & ARCO-ERA5)

Zooming in tenfold with native **`500 m` Visible (`Band 3`) and `2 km` Clean IR (`Band 13`) Himawari-9** tiles (`T046 + T047`, 10-minute cadence; [02_himawari9_era5_recon.ipynb](../notebooks/02_himawari9_era5_recon.ipynb)) captured the exact convective birth of the tornadic tower. Within 11 km of Rancaekek, cloud-top temperatures plummeted from **`-7.5 °C` (`08:10 UTC`) → `-16.5 °C` (`08:20`) → `-31.7 °C` (`08:30`) → `-56.5 °C` (`08:40`) → `-68.9 °C` (`08:50`)**, an astonishing **`-24.85 K / 10 min`** cooling rate right during `15:30–15:40 WIB`. Accounting for Himawari-9's `~10 km` westward parallax shift ($\Delta x \approx 0.09^\circ$), the brilliant white bubbling cauliflower turret at `08:30–08:40 UTC` stood **directly over Rancaekek–Jatinangor**.

![Himawari-9 500 m Visible and 2 km IR Evolution Over Bandung Basin](../figures/03_himawari9_bandung_500m_2km.png)
*Figure 3: 10-minute native Himawari-9 `500 m` Visible reflectance (top) and `2 km` 10.4 µm Clean IR brightness temperature (bottom) zoomed tightly over the Bandung Basin (`08:00–08:50 UTC`). The nascent tornadic turret erupts directly adjacent to Rancaekek (`★`, shifted ~0.09° west by geostationary parallax) at `08:30–08:40 UTC`.*

Meanwhile, extracting the **`06:00 UTC` (`13:00 WIB`) ARCO-ERA5 37-level profile** over Rancaekek confirmed the **Equatorial Vortex Paradox** in black and white:

* **Extreme low-level instability & zero lid:** `SBCAPE = 2,841 J/kg`, **`0–3 km CAPE = 240 J/kg`**, `CIN = 0 J/kg`, **`LCL = 410–521 m AGL`**, $\theta_e = 363.3\ \text{K}$, and `PWV = 45.7 mm`.
* **Near-zero synoptic shear:** **`0–6 km` bulk shear was only `1.5–2.2 m/s`** (`850 hPa` winds `< 1 m/s`), producing a tiny, collapsed hodograph right around the origin.
* **Coarse-grid terrain distortion:** ERA5's `0.25°` grid artificially hoisted Rancaekek to **`1,076 m` elevation**, **400 meters higher** than the true `~670 m` valley floor, cooling its modeled `T2m` to `24–25 °C` and wiping out the caldera valley funneling completely.

![ARCO-ERA5 Pre-Storm Skew-T and Hodograph at Rancaekek](../figures/04_era5_bandung_skewt_06Z.png)
*Figure 4: ARCO-ERA5 `06:00 UTC` (`13:00 WIB`) pre-storm Skew-T Log-P diagram and `0–10 km` hodograph at Rancaekek (`-7.00°S, 107.75°E`). Fat positive CAPE (`2,841 J/kg`, `0–3 km CAPE = 240 J/kg`) and ultra-low LCL (`842 hPa`) pair with near-zero synoptic deep-layer shear (`2.2 m/s`).*

---

### Stage C: The `1 km` WRF `v4.8.1` Baseline Nails the Storm

Feeding the ARCO-ERA5 subset directly into **WRF `v4.8.1`** via [arco_to_wps.py](../src/wps_bridge/arco_to_wps.py) (`d01–d03`: `9 km → 3 km → 1 km`, 80 vertical levels, `00:00–12:00 UTC`) immediately corrected Rancaekek's elevation to **`675.6 m`** (restoring realistic `28.7–29.7 °C` pre-storm afternoon warmth!), and produced an extraordinary verification result ([03_wrf_baseline_d03_verification.ipynb](../notebooks/03_wrf_baseline_d03_verification.ipynb)):

* The `1 km` (`d03`) `±15 km` area-mean rainfall curve **tracked observed PARDIG-NRT nearly hour-for-hour** from `04:00` to `12:00 UTC`.
* At **`08:45 UTC` (`15:45 WIB`)**, right in the dead center of the observed tornado window, **the single strongest updraft across the entire `150 × 120 km` Bandung Basin (`30.8 m/s`, `58.7 dBZ`) erupted directly over Rancaekek** as colliding mountain-rim outflows dropped `T2m` from `28.7 °C → 26.0 °C` and spun up a cyclonic low-level vorticity arc (`|ζ_z| = 0.0052–0.0061 s⁻¹`) right through Rancaekek (`★`).

![WRF d03 1 km vs PARDIG-NRT Timeline](../figures/05_wrf_d03_vs_pardig_timeline.png)
*Figure 5: Verification of the deterministic `1 km` (`d03`) WRF `v4.8.1` baseline against PARDIG-NRT over Rancaekek (`±15 km`). Top: area-mean rainfall closely matches PARDIG's `08:00–10:30 UTC` burst. Bottom: peak `30.8 m/s` updraft and low-level vorticity surge lock directly inside the observed tornado window.*

![WRF d03 1 km Spatial Evolution Over Bandung Basin](../figures/06_wrf_d03_storm_evolution.png)
*Figure 6: `1 km` (`d03`) composite reflectivity & `10 m` wind vectors (top) and low-level vertical vorticity (bottom) across `07:30–09:30 UTC`. Notice the clear pre-storm pocket at `07:30 UTC`, followed by colliding outflows and a sharp blue (SH cyclonic) vorticity arc sweeping directly across Rancaekek (`★`) at `08:30–09:00 UTC`.*

---

### Stage D: High-Resolution Surface Surgery (`30 m` DEM & `10 m` WorldCover)

Before zooming down to `333 m` and `111 m`, I inspected WRF's default terrestrial inputs (`~900 m` GMTED2010 and `~1 km` MODIS), and uncovered a glaring blind spot: default MODIS **missed 86% of the Bandung–Jatinangor–Rancaekek urban/industrial corridor** (`2,022` cells) and shaved `200 m` off Mt. Manglayang (`1,618 m` instead of `1,818 m`).

Running [geo_surgery.py](../src/wps_bridge/geo_surgery.py) with **30 m Copernicus GLO-30 DEM** and **10 m ESA WorldCover 2021** transformed `geo_em.d04.nc` (`333 m`) and `geo_em.d05.nc` (`111 m`):
* **Mt. Manglayang** sharpened from `1,618 m` to **`1,817.4 m`** (before selective cliff-slope capping at `1,668 m` for CFL stability).
* **Urban/Industrial (`LU = 13`) cells on `d05`** jumped **7.3×**, from `2,022 → 14,817` cells, bringing the exact East–West ribbon of *Jalan Raya Rancaekek* textile factories directly adjacent to the southern flooded *sawah* into crisp focus.

![Stage 3 High-Resolution Terrain and Land-Cover Surgery on d05](../figures/07_stage3_dem_landuse_surgery.png)
*Figure 7: Before (left, default `WPS_GEOG`) vs. After (right, Stage 3 `30 m` Copernicus GLO-30 DEM & `10 m` ESA WorldCover aggregated to `111 m`) on domain `d05`. Bottom-right exposes the stark red industrial belt directly bordering the golden flooded paddy fields (`sawah`) right through Rancaekek (`★`).*

---

### Stage E: The `111 m` Large Eddy Simulation Microscope & Forensic Satellite Alignment

Driving `d04` (`333 m`, `07:00–09:30 UTC`, 48 MPI ranks) and then **`d05` (`111 m` 3D Deardorff TKE LES, `08:00–09:10 UTC`, 64 MPI ranks)** via two-stage `ndown.exe` unleashed a dramatic multi-scale vortex cascade ([05_wrf_les_verification.ipynb](../notebooks/05_wrf_les_verification.ipynb)):

| Domain & Resolution | Physics / Surface | Peak Updraft $W$ | Peak `10 m` Wind | Peak Near-Surface $\|\zeta_z\|$ | Peak `0–1 km` UH |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **`d03` (`1 km`)** | Shin-Hong PBL, default GMTED/MODIS | `30.8 m/s` (`08:45 UTC`) | `11.8 m/s` | `0.0061 s⁻¹` | - |
| **`d04` (`333 m`)** | Shin-Hong PBL + `30 m` DEM & `10 m` LC | `29.2 m/s` (`08:50 UTC`) | `18.8 m/s` | `0.0255 s⁻¹` (**4.2×**) | - |
| **`d05` (`111 m LES`)** | **3D Deardorff TKE LES** + `30 m` DEM & `10 m` LC | **`34.2 m/s`** (`08:38 UTC`) | **`20.8 m/s`** (`75 km/h` grid-mean) | **`0.1344 s⁻¹`** (**22×**) | **`-323.7` / `+360.0 m² s⁻²`** |

Two distinct vortex phases emerged cleanly inside the `111 m` LES:
1. **Topographic Saddle Vortex (`08:16–08:26 UTC`):** A tightly wound anticyclonic vortex tube (**`+0.1344 s⁻¹`**, extending vertically from `z = 0` to `1.2 km AGL`) spun up in the Mt. Manglayang–Mt. Geulis mountain gap (`-6.924°S, 107.785°E`) where northerly downslope flow collided head-on with southeasterly winds rounding Mt. Geulis.
2. **Translating Rancaekek Cyclonic Tornado Corridor (`08:38–08:56 UTC` / `15:38–15:56 WIB`):** Directly inside the observed tornado window, a **`34.2 m/s` convective super-updraft** erupted right on top of Rancaekek (`★`), stretching a **Southern-Hemisphere cyclonic (clockwise) vortex (`ζ_z = -0.0793 s⁻¹`, `0–1 km UH = -323.7 m² s⁻²`, hydrostatic-free dynamic pressure drop `-0.50 hPa` along a `1.6 hPa / 1.5 km` cold-pool gust-front pressure jump)** that carved a coherent west-northwest swath right along the urban/industrial boundary across **`142` tornadic grid cells (`|ζ_z| ≥ 0.05 s⁻¹`)**!

![111 m WRF-LES Swath Maps Over Rancaekek](../figures/08_wrf_les_111m_vortex_swath.png)
*Figure 8: `111 m` WRF-LES maximum-over-time swaths (`08:06–09:10 UTC`) overlaid on `30 m` terrain contours (white) and the `10 m` WorldCover urban/industrial outline (cyan). Panel D shows the `34.2 m/s` super-updraft locked directly over Rancaekek (`★`); Panels A–C show the coherent vortex and wind swath tracking west-northwest along the industrial corridor.*

![3D Dissection of the Mt. Geulis Topographic Saddle Vortex](../figures/09_wrf_les_111m_peak_vortex_zoom.png)
*Figure 9: `5.5 × 5.5 km` plan view (left) and E–W vertical cross-section (right) of the `08:18 UTC` anticyclonic topographic saddle vortex (`ζ_z = +0.1344 s⁻¹`) stretching vertically from `z = 0` to `1.2 km AGL` in the Mt. Manglayang–Mt. Geulis gap. (Black `PSFC` contours in Panel A reflect Mt. Geulis elevation; see Figure 11 for hydrostatic-free dynamic $\Delta p$.)*

![2-Minute 111 m WRF-LES Vortex Intensity Timeline](../figures/10_wrf_les_111m_timeline.png)
*Figure 10: 2-minute evolution of interior `111 m` WRF-LES peak near-surface vorticity (`|ζ_z|` and SH cyclonic `-ζ_z`), `10 m` and lowest-`150 m` wind speeds, and column updraft `W` across `08:00–09:10 UTC`.*

![Hydrostatic-Free Dynamic Pressure Drop Dissection of Translating Cyclonic Vortex](../figures/11_wrf_les_111m_rancaekek_cyclonic_zoom.png)
*Figure 11: Hydrostatic-free dynamic pressure perturbation ($\Delta p_{\text{dyn}} = P(t) - P(08:00)$) and vertical vortex-tube cross-section for the translating `08:48` & `08:54 UTC` SH cyclonic tornado core (`ζ_z = -0.0793 s⁻¹` at `z = 32 m AGL`, `-0.50 hPa` core pressure drop along a `+1.0 hPa` cold-pool / `-0.6 hPa` prefrontal trough collision).*

Finally, overlaying those `111 m` LES vorticity and wind swaths directly onto cloud-masked **10 m Sentinel-2 L2A imagery** ([04_prithvi_damage_landuse.ipynb](../notebooks/04_prithvi_damage_landuse.ipynb), including a scene captured just **24 hours before the tornado** on `20 Feb 2024`) showed the LES vortex locking onto the exact bright-white corrugated-metal roof complex of **PT Kahatex / *Jalan Raya Rancaekek*** (`★`) and tracing westward along the industrial–*sawah* boundary:

![10 m Sentinel-2 Pre/Post and 111 m WRF-LES Swath Overlay](../figures/12_sentinel2_rancaekek_les_overlay.png)
*Figure 12: Forensic overlay of `111 m` WRF-LES vorticity (`|ζ_z|`, Panel A; SH cyclonic `-ζ_z`, Panel C) and `10 m` wind contours (Panel B) directly onto `10 m` Sentinel-2 L2A True-Color RGB, pre-event NDVI (bright red = metal factory roofs; deep green = paddy/forest), and post-minus-pre $\Delta\text{NDVI}$.*

Because tropical West Java stays heavily cloud-covered after February storms (requiring multi-week Sentinel-2 composites), I added an **all-weather `10 m` Sentinel-1 Radiometrically Terrain-Corrected (RTC) C-band SAR** forensic pass ([sentinel1_sar.py](../src/data/sentinel1_sar.py)) using identical ascending-orbit geometry (`rel_orbit = 98`) from **`2024-01-29` (pre-event)** to **`2024-02-22 11:15 UTC`, just 26 hours after the tornado!** Because C-band radar penetrates clouds completely and scatters strongly off corrugated-metal factory roofs and double-bounce building walls, torn roofing sheets and debris fields create sharp `VV`/`VH` backscatter shifts: across the Rancaekek industrial box, **`21.6%` (`26,290` pixels)** exhibited strong backscatter changes (`|ΔVV| ≥ 3.0 dB`, `p05 = -2.55 dB`, `p95 = +4.73 dB`), clustering right along the *Jalan Raya Rancaekek* factory belt and my `111 m` WRF-LES vorticity corridor:

![10 m Sentinel-1 RTC SAR 26-Hour Post-Tornado Change Detection and LES Overlay](../figures/15_sentinel1_sar_damage_les_overlay.png)
*Figure 15: All-weather `10 m` Sentinel-1 RTC C-band SAR forensic overlay (`rel_orbit = 98`, `2024-01-29` → `2024-02-22 11:15 UTC`, just 26 hours post-tornado). Panels A–B show pre- and post-event `VV` backscatter (bright white = corrugated-metal industrial estates along Jalan Raya Rancaekek) overlaid with `111 m` WRF-LES vorticity (cyan) and wind contours (yellow); Panel C maps `ΔVV` change (blue/red = structural roof/surface disruption); Panel D shows the false-color `VV/VH` composite with the `|ζ_z| ≥ 0.05 s⁻¹` swath tracking directly across the industrial–sawah edge.*

---

### Stage F: Causal Counterfactual Ablations: Factories vs. Volcanoes

Correlation on a map is not causation. To separate the physical roles of the **volcanic caldera** and the **industrial corridor**, I ran two controlled `111 m` LES counterfactuals under **identical `d04` 5-minute storm boundaries** ([06_causal_counterfactual_attribution.ipynb](../notebooks/06_causal_counterfactual_attribution.ipynb)):

1. **`NO-FACTORY`:** Replaced all `10,153` interior urban/industrial cells with flooded cropland (*sawah*) and turned off the Single-Layer Urban Canopy Model (`sf_urban_physics = 0`).
2. **`SMOOTHED-CALDERA`:** Damped all volcanic elevation above the `675 m` basin floor by **50%** (`max terrain: 1,668 m → 1,280 m`) while keeping the factories intact (`sf_urban_physics = 1`).

| Metric (Interior `d05`, `111 m`, `08:06–09:10 UTC`) | `CTRL` | `NO-FACTORY` (*Sawah* only) | `SMOOTHED-CALDERA` (50% relief) |
| :--- | :---: | :---: | :---: |
| **Max Terrain / Urban Cells** | `1,668 m` / `10,153` | `1,668 m` / `0` (`-100%`) | `1,280 m` (`-23%`) / `10,153` |
| **Mean Surface Sensible Heat Flux (`HFX`)** | `-2.01 W/m²` | `-9.58 W/m²` (`-7.6 W/m²`) | `-0.52 W/m²` |
| **Peak Saddle Anticyclonic `ζ_z` (`08:18 UTC`)** | **`+0.1344 s⁻¹`** | `+0.1393 s⁻¹` (`+3.6%`) | **`+0.0889 s⁻¹` (`-33.9%`)** |
| **Cyclonic Vortex Area (`ζ_z ≤ -0.05 s⁻¹`)** | **`83` cells** | **`70` cells (`-15.7%`)** | `82` cells *(shifted off-track)* |
| **Strong `0–1 km` UH Area (`\|UH\| ≥ 100 m² s⁻²`)** | **`351` cells** | **`322` cells (`-8.3%`)** | **`276` cells (`-21.4%`)** |
| **Prognostic `V_k0` (~15 m AGL) Area `≥ 14 m/s`** | **`100` cells** (`16.2 m/s`) | **`81` cells (`-19.0%`)** | **`65` cells (`-35.0%`)** |
| **Prognostic `V₀₋₁₀₀ₘ` Area `≥ 15 m/s`** | `1,196` cells (`19.0 m/s`) | `1,371` cells (`+14.6%`) | **`1,040` cells (`-13.0%`)** |
| **Diagnostic `V10` Max / Area `≥ 15 m/s`** | `20.8 m/s` / `1,038` | `16.2 m/s` / `12` *(UCM diag. artifact)* | `20.2 m/s` / `795` (`-23.4%`) |

![3-Way Stage 5 Causal Counterfactual Spatial Swath Comparison](../figures/13_causal_counterfactual_swaths.png)
*Figure 13: Side-by-side `111 m` WRF-LES swaths for `CTRL` (left), `NO-FACTORY` (middle), and `SMOOTHED-CALDERA` (right) showing peak near-surface `|ζ_z|` (top), `0–1 km |UH|` (middle), and prognostic lowest-`100 m` wind speed (bottom). Notice how flattening the caldera erases the Mt. Geulis saddle bullseye and shifts the vortex track northward off Rancaekek (`★`).*

![3-Way Stage 5 Causal Counterfactual Timelines](../figures/14_causal_counterfactual_timelines.png)
*Figure 14: 2-minute comparison of peak `|ζ_z|` (top), SH cyclonic `-ζ_z` (middle), and prognostic `V₀₋₁₀₀ₘ` (bottom) across all three runs. `SMOOTHED-CALDERA` (red dash-dot) slashes the `08:18 UTC` saddle vortex by 34% and collapses the `08:46–08:52 UTC` Rancaekek cyclonic peak below the `0.05 s⁻¹` tornado threshold.*

---

### Stage G: The `50 m` CM1 Vortex-Core Microscope & Full-PBL `0–3 km CAPE` Bifurcation

Two big questions remained after my `111 m` WRF-LES counterfactuals:
1. **Is a caldera-generated surface shear boundary strictly *necessary*, or could a solitary storm over flat ground in Bandung's weak `2 m/s` deep-layer shear still spin up a tornado?**
2. **What happens when the *full pre-storm urban boundary layer* (`0–3 km CAPE = 225 J/kg`), not just the final 70 cloud-shaded minutes, is cooled to irrigated *sawah* (`-2.5 K` PBL, `0–3 km CAPE = 0 J/kg`, while keeping deep `SBCAPE = 2,533 J/kg` intact), and how sharply does the vortex core amplify at `50 m` resolution?**

To answer both cleanly, I extracted the **true `681 m` valley-floor pre-storm sounding** from the validated `WRF d03` (`2024-02-21 08:00 UTC`; $T_{2\text{m}} = 29.13^\circ\text{C}$, $\text{SBCAPE} = 3,022\ \text{J kg}^{-1}$, $\text{0–3 km CAPE} = 225\ \text{J kg}^{-1}$, $\text{CIN} = 0$, curved `7.2 m/s` `0–2.4 km` basin wind shear) and ran a controlled **four-experiment suite in Cloud Model 1 (`cm1r22.0`, `-DMPI -O3 -march=native`)** ([07_cm1_50m_vortex_microscope.ipynb](../notebooks/07_cm1_50m_vortex_microscope.ipynb), [cm1_configs/](../cm1_configs/)):

* **`CM1-NO-BOUNDARY` (`100 m`, flat ground, no caldera shear line):** Triggered with zero-thermal-bias **Naylor & Gilmore (2012) Updraft Nudging** (`iinit = 12`, $w_{\max} = 8\text{–}12\ \text{m/s}$, shut off by `t = 11–15 min`).
* **`CM1-100m-CTRL` & `CM1-50m-CTRL` (`100 m` and `50 m` inner core + Lee & Wilhelmson 1997 caldera outflow shear boundary):** Adds a divergence-free Southern-Hemisphere cyclonic outflow shear boundary matching `WRF d04/d05` ($\zeta_0 = -0.011\ \text{s}^{-1}$, $\Delta u = 11\ \text{m/s}$ across `1 km` over `0–1.8 km` depth) under the exact `08:00 UTC` urban sounding (`0–3 km CAPE = 225 J/kg`, `lu0 = 1`).
* **`CM1-50m-COOL-SAWAH` (`50 m` inner core + identical caldera shear boundary):** Cools the lowest `1 km` PBL by `-2.5 K` (`+0.3 g/kg` moisture, `lu0 = 12` cropland), collapsing **`0–3 km CAPE` from `225 → 0 J/kg`** while keeping deep `SBCAPE = 2,533 J/kg` and the caldera shear boundary 100% identical.

| CM1 Experiment (`681 m` Valley Sounding) | Peak SH Cyclonic $-\zeta_z$ (`z=12.5m`) | Late Free-Evol $-\zeta_z$ (`t≥18m`) | Peak $\Delta p_{\text{sfc}}$ (`t≥4m`) | Peak Ground-Rel Wind (`z=12.5m` / `10m`) | Peak `500 m` / `5 km` Updraft | Peak `dBZ` / Graupel $q_g$ | Cold Pool $\min \theta'$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`CM1-NO-BOUNDARY`** (No shear line) | `0.0028 s⁻¹` *(null!)* | `0.0028 s⁻¹` | `-1.39 hPa` | `5.46 / 5.06 m/s` | `2.98 / 15.44 m/s` | `53.8 dBZ` / `0.38 g/kg` | `-3.10 K` |
| **`CM1-100m-CTRL`** (`100 m` + shear line) | `0.1484 s⁻¹` (**53×**) | `0.0291 s⁻¹` | `-2.21 hPa` | `14.25 / 13.19 m/s` | `8.29 / 17.31 m/s` | `57.2 dBZ` / `5.48 g/kg` | `-3.23 K` |
| **`CM1-50m-CTRL`** (**`50 m` Urban**) | **`0.2689 s⁻¹`** (**96× / 1.81×**) | **`0.1376 s⁻¹`** (`0.130` at `t=22m`) | **`-3.03 hPa`** | **`16.72 / 15.48 m/s`** | **`10.52 / 20.06 m/s`** | **`64.2 dBZ` / `5.58 g/kg`** | **`-3.58 K`** |
| **`CM1-50m-COOL-SAWAH`** (**`50 m` Paddy**) | `0.1944 s⁻¹` (**`-27.7%`**) | `0.0691 s⁻¹` (**`0.018` at `t=22m`, `-86.5%`!**) | `-1.98 hPa` (**`-34.7%`**) | `14.46 / 13.51 m/s` (`-13.5%`) | `6.69 / 13.27 m/s` (**`-36.4%` / `-33.8%`**) | `58.6 dBZ` / **`0.01 g/kg` (`-99.8%`!)** | `-2.72 K` (`-24.0%`) |

Three decisive physical discoveries jumped straight off the `50 m` CM1 microscope:
1. **Proof of Wakimoto & Wilson (1989) Non-Supercell Tornadogenesis:** Without the caldera-channeled surface shear boundary (`CM1-NO-BOUNDARY`), even the full `3,022 J/kg` Bandung sounding produced a complete **vortex null (`-ζ_z = 0.0028 s⁻¹`, `V10 = 5.1 m/s`)**. Adding the exact `WRF d04/d05`-scale caldera shear boundary (`-0.011 s⁻¹`) amplified surface cyclonic vorticity **96×** to **`-0.2689 s⁻¹`** (**44×** stronger than `1 km WRF d03` and **3.4×** stronger than `111 m WRF d05`'s `-0.079 s⁻¹`!), deepening the core cyclostrophic pressure drop to **`-3.03 hPa`** (**6×** deeper than `111 m WRF d05`!).
2. **Resolution Cascade Continues Unabated (`100 m → 50 m`):** Simply halving grid spacing from `100 m` to `50 m` under identical forcing amplified peak near-surface cyclonic vorticity **1.81×** (`0.148 → 0.269 s⁻¹`), boosted late free-evolution vortex survival **4.7×** (`0.029 → 0.138 s⁻¹`), and sharpened the radar core from `57.2 → 64.2 dBZ`.
3. **Full-PBL `0–3 km CAPE` Heat-Island Bifurcation:** Cooling the pre-storm urban boundary layer by `-2.5 K` (`0–3 km CAPE: 225 → 0 J/kg`) slashed the `500 m AGL` vortex-stretching updraft by **`-36.4%`** (`10.52 → 6.69 m/s`), cut mid-level updraft power by **`-33.8%`** (`20.06 → 13.27 m/s`), weakened peak cyclonic vorticity by **`-27.7%`** and core pressure drop by **`-34.7%`** (`-3.03 → -1.98 hPa`), **wiped out 99.8% of the mixed-phase graupel core (`5.58 → 0.01 g/kg`)**, and caused the free-evolving vortex to collapse **7.4× faster** (`0.130` vs. `0.018 s⁻¹` at `t = 22 min`, 11 minutes after all external forcing turned off!).

![50 m CM1 High-Frequency Timeline: CTRL vs COOL-SAWAH vs NO-BOUNDARY](../figures/16_cm1_50m_ctrl_vs_coolsawah_timeline.png)
*Figure 16: High-frequency (`15 s` stats + `2 min` 3D snapshots) evolution of my `50 m` CM1 vortex-core microscope comparing `CM1-50m-CTRL` (urban, `0–3 km CAPE = 225 J/kg`), `CM1-50m-COOL-SAWAH` (irrigated paddy, `0–3 km CAPE = 0 J/kg`), `CM1-100m-CTRL`, and flat-ground `CM1-NO-BOUNDARY` (`-ζ_z = 0.0028 s⁻¹` null). Notice both the peak amplification (`0.269 s⁻¹`, `-3.03 hPa`) and the dramatic free-evolution divergence at `t = 18–24 min` (`7.4×` stronger vortex survival and `5.6` vs. `0.01 g/kg` graupel core in `CTRL`).*

![3D Vortex-Core Dissection of 50 m CM1 CTRL vs COOL-SAWAH](../figures/17_cm1_50m_vortex_core_dissection.png)
*Figure 17: Symmetric 3D vortex-core dissection at peak intensity (`t = 12 min`) for `CM1-50m-CTRL` (left) vs. `CM1-50m-COOL-SAWAH` (right). Top row: `4 × 4 km` plan view of near-surface vertical vorticity `ζ_z`, cyclostrophic pressure perturbation `Δp` contours, and ground-relative `10 m` wind vectors displaying a textbook clockwise (Southern Hemisphere cyclonic) tornado inflow spiral. Bottom row: E–W vertical cross-sections showing the deep `0–2.9 km` cyclonic vortex funnel and `-2.5 hPa` core in `CTRL` shrinking sharply to `1.8 km` (with `-2.0`/`-2.5 hPa` cores erased) when `0–3 km CAPE` is removed.*

---

## 7. Scientific Synthesis: How the Rancaekek Tornado Worked

Putting every stage, from open satellite streams to `111 m` real-terrain WRF-LES and my `50 m` CM1 vortex-core microscope, together yields a complete, physically consistent answer to the **Equatorial Vortex Paradox**:

1. **The Atmosphere Provided Extreme Shallow Fuel Without Synoptic Shear:** On 21 February 2024, eastern Bandung sat beneath a virtually shear-free (`1.5–2.2 m/s` `0–6 km` shear) yet explosively unstable tropical air mass (`SBCAPE = 2,841–3,022 J/kg`, `0–3 km CAPE = 225–240 J/kg`, `CIN = 0`, `LCL ≈ 410–520 m`). My `CM1-NO-BOUNDARY` control proved that **solitary supercell shear tilting in this weak synoptic environment produces zero tornadogenesis (`-ζ_z = 0.0028 s⁻¹`)**.
2. **The Volcanic Caldera Was the Mandatory Vortex Generator & Spatial Lock:** Morning-to-afternoon heating fired deep storms along the Bandung Basin rim while leaving Rancaekek sun-baked until `15:00 WIB`. When rim outflows collided inside the eastern basin, **Mt. Manglayang and Mt. Geulis channeled a pre-existing surface shear boundary (`ζ_0 ≈ -0.011 s⁻¹`) and locked both the `08:18 UTC` saddle vortex and the `08:46–08:52 UTC` cyclonic tornadic swath onto Rancaekek–Cileunyi**, matching both 24-hour pre-event Sentinel-2 imagery and 26-hour post-event all-weather `10 m` Sentinel-1 SAR backscatter disruption (`21.6%` of industrial pixels `|ΔVV| ≥ 3.0 dB`). Flattening the caldera by 50% in WRF-LES cut the saddle vortex by **`-33.9%`**, collapsed the `08:48 UTC` cyclonic peak below `0.05 s⁻¹`, and cut prognostic near-surface strong-wind area (`V_k0 ≥ 14 m/s`) by **`-35.0%`**; adding the caldera shear boundary in CM1 boosted cyclonic vorticity **96×** (`0.0028 → 0.2689 s⁻¹`).
3. **The Industrial Heat Island Powered Low-Level Stretching & Vortex Sustainment:** Even over just the final 70-minute cloud-shaded `WRF d05` window (`NO-FACTORY`), Rancaekek's corrugated-metal industrial belt kept `HFX` `+7.6 W/m²` warmer than wet *sawah*, expanded the cyclonic footprint by **`+18.6%`**, and boosted `V_k0 ≥ 14 m/s` area by **`+23.5%`**. When my **`50 m` CM1 microscope** ablated the **full pre-storm urban boundary layer** (`0–3 km CAPE: 225 → 0 J/kg`), the true diurnal leverage became unmistakable: the urban heat island powered a **`+57%` stronger `500 m AGL` vortex-stretching updraft**, **`+38%` stronger peak cyclonic vorticity**, **`+53%` deeper core pressure drop (`-3.03` vs. `-1.98 hPa`)**, a **`7.4×` stronger self-sustaining free-evolution vortex** (`0.130` vs. `0.018 s⁻¹` at `t = 22 min`), and the entire **mixed-phase graupel core (`5.58` vs. `0.01 g/kg`)**.
4. **A Crucial Methodological Lesson for Urban LES Modeling:** Checking prognostic lowest-model-level wind (`V_k0`) alongside diagnostic `10 m` wind (`V10`) in WRF-LES, and separating ground-relative winds (`u10/v10`, `swspmax`) from translated wind arrays in CM1, prevented parameterization artifacts and kept every causal percentage rigorously defensible.

---

## 8. Limitations, Uncertainties & Open Questions

* **Full-Diurnal `NO-FACTORY` in Real-Terrain WRF (`00:00–09:10 UTC`, `d03–d05`):** The `50 m` CM1 experiments quantified the full pre-storm PBL heat-island impact (`-28%` peak vorticity, `-35%` pressure drop, `7.4×` faster decay) in an idealized caldera-shear framework; running a full 9-hour real-terrain `NO-FACTORY` WRF cascade (`d03 → d04 → d05`) will verify that full-diurnal leverage directly inside the 3D volcanic topography.
* **Sub-50 m Multi-Vortex Suction Cores (`15–25 m`):** Stepping from `1 km → 333 m → 111 m WRF-LES → 100 m CM1 → 50 m CM1` amplified peak cyclonic vorticity **44×** (`0.0061 → 0.2689 s⁻¹`) and pressure drops to `-3.03 hPa`, yet the `50 m` core still averages across a `50 m` grid cell (`V_12.5m = 16.7 m/s` grid-mean). Directly resolving peak 3-second EF1–EF2 suction-vortex gusts (`38–60 m/s`) will require `~15–25 m` real-terrain LES.
* **Single Deterministic Synoptic Initialization:** The baseline used deterministic ARCO-ERA5. Running probabilistic tail members from **Google WeatherNext 3 / GenCast** or **ECMWF IFS Ensemble** will quantify how sensitive the Rancaekek bifurcation is to small upstream moisture/wind perturbations.
* **Ground-Truth Surface & Radar Validation:** Incorporating **BMKG Bandung AWS** minute-level surface pressure/temperature/wind logs, **BMKG C-band Doppler radar**, **BIG InaCORS GNSS PWV**, and geolocated eyewitness photogrammetry along *Jalan Raya Rancaekek* will tighten microscale verification.

---

## 9. Reproducibility & Next-Phase Roadmap

Every script, WRF/CM1 configuration, and executed Jupyter notebook behind this report lives cleanly in this repository:

* **Data Fetchers:** [src/data/pardig.py](../src/data/pardig.py), [src/data/satweave.py](../src/data/satweave.py), [src/data/himawari.py](../src/data/himawari.py), [src/data/era5.py](../src/data/era5.py), [src/data/surface_eo.py](../src/data/surface_eo.py), [src/data/sentinel_eo.py](../src/data/sentinel_eo.py), [src/data/sentinel1_sar.py](../src/data/sentinel1_sar.py)
* **Python-to-WRF Bridge & Surface Surgery:** [src/wps_bridge/arco_to_wps.py](../src/wps_bridge/arco_to_wps.py), [src/wps_bridge/geo_surgery.py](../src/wps_bridge/geo_surgery.py), [src/diagnostics/indices.py](../src/diagnostics/indices.py)
* **Model Configurations:** [wrf_configs/](../wrf_configs/), [cm1_configs/](../cm1_configs/) (incl. `namelist.input.50m`, `namelist.input.25m`, `init3d_rancaekek_iinit12.patch`, and `WRF d03` `681 m` valley soundings), [environment.yml](../environment.yml), [docs/wsl2-wrf-cm1-setup.md](wsl2-wrf-cm1-setup.md)
* **Interactive 3D Dashboard:** [dashboard/](../dashboard/) (Observable Framework + Three.js + D3.js), exported via [src/export_dashboard_data.py](../src/export_dashboard_data.py) and [src/export_admin_boundaries.py](../src/export_admin_boundaries.py)
* **Executed Analysis Notebooks:**
  1. [01_pardig_satweave_recon.ipynb](../notebooks/01_pardig_satweave_recon.ipynb): 15-min PARDIG-NRT & 30-min SatWeave storm ignition (Figs. `01–02`)
  2. [02_himawari9_era5_recon.ipynb](../notebooks/02_himawari9_era5_recon.ipynb): 500 m Vis / 2 km IR cloud-top explosion & ARCO-ERA5 Skew-T (Figs. `03–04`)
  3. [03_wrf_baseline_d03_verification.ipynb](../notebooks/03_wrf_baseline_d03_verification.ipynb): `1 km` WRF `v4.8.1` baseline vs. PARDIG-NRT (Figs. `05–06`)
  4. [04_prithvi_damage_landuse.ipynb](../notebooks/04_prithvi_damage_landuse.ipynb): `10 m` Sentinel-2 L2A & `10 m` Sentinel-1 RTC SAR forensic overlays (Figs. `12`, `15`)
  5. [05_wrf_les_verification.ipynb](../notebooks/05_wrf_les_verification.ipynb): `111 m` 3D Deardorff TKE LES swaths & 3D vortex dissection (Figs. `08–11`)
  6. [06_causal_counterfactual_attribution.ipynb](../notebooks/06_causal_counterfactual_attribution.ipynb): 3-way `CTRL` vs. `NO-FACTORY` vs. `SMOOTHED-CALDERA` attribution (Figs. `13–14`)
  7. [07_cm1_50m_vortex_microscope.ipynb](../notebooks/07_cm1_50m_vortex_microscope.ipynb): `50 m` CM1 vortex-core microscope & full-PBL `0–3 km CAPE` bifurcation (Figs. `16–17`)
  8. [08_cm1_25m_ef1_microscope.ipynb](../notebooks/08_cm1_25m_ef1_microscope.ipynb): `25 m` CM1 multi-vortex core (`136 km/h` EF0 to EF1 boundary, `-15.23 hPa`, Figs. `18–19`)

---

## 10. Phase 3 Update: `25 m` Core, `37 m` Real-Terrain Nest, Full-Day `NO-FACTORY`, and AI Forecasts

Following the initial `50 m` CM1 milestone above, I extended the investigation across four additional experiments:

1. **Storm-Locked `25 m` CM1 Core ([08_cm1_25m_ef1_microscope.ipynb](../notebooks/08_cm1_25m_ef1_microscope.ipynb)):** Halving the inner grid from `50 m` to `25 m` resolved a tight `~150 m` clockwise multi-vortex funnel reaching **`37.8 m/s` (`136 km/h`, right on the EF0 to EF1 damage boundary)**, **`-15.23 hPa`** core suction, and **`4.46 s⁻¹`** peak vorticity (**730×** amplification from `1 km` WRF). Replacing warm urban surface air with cool flooded rice paddies (`COOL-SAWAH`, `-2.5 °C`) cut peak spin by **`-55%`** (`4.46 → 2.01 s⁻¹`), dropped peak wind to `112 km/h`, and eliminated all **20 severe wind swath cells** (Figs. `18–19`).
2. **6th-Nest `37 m` Real-Terrain WRF-LES (`d06`):** Nested directly inside `d05` (`08:42 to 08:49 UTC`), pushing real-terrain vertical vorticity up to **`0.1912 s⁻¹`** (`-0.88 hPa`).
3. **Full-Day Real-Terrain `NO-FACTORY` (`10:00 to 16:30 WIB`, `1 km` WRF):** Replacing East Bandung's metal-roof industrial belt with flooded rice paddies across the full 6.5-hour daytime heating cycle cut peak dry roof heat flux (`HFX`) by **66%** (`303 → 102 W/m²`), lifted evaporative cooling (`LH`) from `54` to `573 W/m²`, kept Rancaekek **`3.9 °C` cooler** at `15:00 WIB`, and trimmed afternoon peak updraft (`-17%`, `30.9 → 25.6 m/s`) and peak basin rainfall (`-35%`, `13.7 → 9.0 mm/h`).
4. **AI vs. NWP Pre-Storm Benchmark (`WeatherNext 3` vs. `UKMO 10 km` vs. `PARDIG-LHN`):** Google DeepMind's `WeatherNext 3 (0.05°)` and explicit `1 km` WRF matched Rancaekek's afternoon heat pocket within **`0.14 °C`**, whereas `10 km` UKMO triggered premature noon rain and cooled the valley by `-3.2 °C`. Nudging WRF toward dry coarse ERA5 before `15:30 WIB` (`PARDIG-LHN`) damped local basin convergence (`30.9 → 11.7 m/s`), underscoring the value of free-running high-resolution convection when pre-storm sunshine drives local spin.

![25 m CM1 Timeline and Six-Scale Cascade](../figures/18_cm1_25m_ef1_timeline_and_cascade.png)
*Figure 18: Six-scale resolution cascade (`1,000 m` down to `25 m`) and `CM1-25m-CTRL` vs. `CM1-25m-COOL-SAWAH` intensity curves.*

![25 m CM1 Multi-Vortex Core](../figures/19_cm1_25m_ef1_multivortex_funnel.png)
*Figure 19: `25 m` CM1 peak multi-vortex funnel (`136 km/h`, `-15.23 hPa`) compared against the `COOL-SAWAH` counterfactual.*
