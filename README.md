# AI-Informed, Physics-Resolved Large Eddy Simulation

**From 0.05° AI Forecasts to 25 m, of the 21 February 2024 Rancaekek *Puting Beliung***

> **Event:** Rancaekek, Jatinangor, and Cicalengka Severe *Puting Beliung* (localized rotating whirlwind reaching the EF0 to EF1 wind-damage range)  
> **Date & Time:** 21 February 2024, ~15:30 to 16:00 WIB (`08:30 to 09:00 UTC`)  
> **Location:** Eastern Bandung Basin (*Cekungan Bandung*), West Java, Indonesia (`~6.95°S, 107.76°E`)  
> **Interactive 3D Explorer:** [bennyistanto.github.io/ai2les-rancaekek](https://bennyistanto.github.io/ai2les-rancaekek/)

> **Experimental weekend project:** This repository is a casual personal project built on weekends to study how volcanic topography, urban surface heat, global AI weather forecasts, and open physics models interact. Real weather is far more complex than any desktop simulation, so parts of this reconstruction are simplified and may not be 100% accurate. Treat this as an open learning experiment rather than an official weather report or BMKG advisory.

![Rancaekek Puting Beliung Interactive 3D Explorer](figures/hero.png)
*Preview of the [Interactive 3D Explorer](https://bennyistanto.github.io/ai2les-rancaekek/): 10 m ESA WorldCover + 30 m hillshade terrain, draped BIG Kecamatan/Kabupaten borders, cyan cold-pool gust front, 3D storm clouds, and billowing whirlwind lifecycle.*

---

## Overview

At `6.95°S`, Earth's rotational Coriolis force ($f \approx -1.75 \times 10^{-5}\ \text{s}^{-1}$) and upper-level wind shear are weak compared to mid-latitude severe-storm environments. In this repository, I combine open satellite observations and global AI weather forecasts (`WeatherNext 3` at `0.05°`, `UKMO` at `10 km`, `ERA5`, `Himawari-9`, `PARDIG-NRT`, `Sentinel-1/2`) with nested **WRF-ARW / WRF-LES** (`9 km` down to `37 m`) and **CM1** (`50 m` and `25 m`) fluid-physics simulations to reconstruct what powered the 21 February 2024 Rancaekek *puting beliung*.

### Documentation
- **[docs/rancaekek-puting-beliung-report.md](docs/rancaekek-puting-beliung-report.md):** Full technical report in scientific-popular style (datasets, governing equations, figures, multi-scale verification, and counterfactual experiments).
- **[docs/simulation-workflow-and-wrf-guide.md](docs/simulation-workflow-and-wrf-guide.md):** End-to-end reproducibility playbook covering script execution order, tuned WRF `v4.8.1` (`9 km → 37 m`) and CM1 (`50 m / 25 m`) configs, volcanic CFL fixes, and practical pitfalls.
- **[docs/wsl2-wrf-cm1-setup.md](docs/wsl2-wrf-cm1-setup.md):** Reproducible Debian WSL2 build guide for WRF v4.8.1, WPS, and CM1 `cm1r22.0`.
- **[docs/research-design.md](docs/research-design.md):** Original five-stage research design and open-data inventory.

---

## Key Findings Snapshot

- **Why Standard Forecasts Missed It:** Pre-storm ERA5 (`06:00 UTC`) and valley-floor `1 km` WRF (`08:00 UTC`) soundings show abundant shallow convective energy (`SBCAPE = 2,841 to 3,022 J/kg`, `0 to 3 km CAPE = 225 to 240 J/kg`, `LCL = 410 to 521 m`, `CIN = 0`) paired with weak deep-layer wind shear (`0 to 6 km shear = 1.5 to 2.2 m/s`). While `10 km` UKMO triggered premature noon rain and cooled the valley by `-3.2 °C`, both Google's `WeatherNext 3 (0.05°)` and explicit `1 km` WRF matched the pre-storm warmth within `0.14 °C`.
- **Six-Scale Resolution Cascade (`1,000 m → 25 m`):** Near-surface clockwise vertical vorticity amplified **730×** across six grid sizes: `0.0061 s⁻¹` (`WRF d03`, `1 km`, `42 km/h`) → `0.0255 s⁻¹` (`WRF d04`, `333 m`, `68 km/h`) → `0.1344 s⁻¹` (`WRF d05`, `111 m` 3D LES, `75 km/h`, `6.9 km` mature ground track) → `0.1912 s⁻¹` (`WRF d06`, `37 m` 6th-nest real terrain) → `0.2689 s⁻¹` (`CM1 50 m`) → **`4.4579 s⁻¹`** (`CM1 25 m` storm-locked core reaching **`136 km/h`** at the EF0 to EF1 damage boundary and **`-15.23 hPa`** central pressure suction).
- **Independent Verification From Orbit:**
  - **Himawari-9 Band 13 (10-min IR):** Cloud tops plunged `78.8 °C` in 90 minutes (to **`-76.2 °C`**, ~15 km altitude) between `14:30` and `16:00 WIB`, matching the `14.36 mm/h` `PARDIG-NRT` satellite rainfall jump at `15:30 WIB`.
  - **10 m Sentinel-1 SAR (26 hours post-event):** Same-orbit (`rel_orbit = 98`) C-band backscatter change (`|ΔVV| >= 3.0 dB`) flags **`21.6%` (`26,290` pixels)** of Rancaekek's industrial roofs aligned along the simulated `111 m` rotating track.
- **Causal Attribution (Volcanoes = Match, Factories = Fuel):**
  - *Volcanic rim is mandatory:* Removing the low-level caldera shear boundary (`CM1-NO-BOUNDARY`) drops cyclonic spin by **`-99.9%`** (`0.0028 s⁻¹`, peak wind `18 km/h`). Flattening the surrounding volcanic rim by 50% in real-terrain `111 m` WRF cuts saddle spin by **`-33.9%`** and strong-wind area by **`-35.0%`**.
  - *Built-up urban and industrial roofs intensify and sustain the funnel:* Replacing the warm urban surface layer with cool flooded rice paddies (`CM1 25 m COOL-SAWAH`, `-2.5 °C`) cuts peak spin by **`-55%`**, lowers peak winds from **`136` to `112 km/h`**, removes all **20 severe wind swath squares**, shrinks funnel height from `2.9 km` to `1.8 km`, and speeds up dissipation **7.4×**. Over a full 6.5-hour daytime real-terrain cascade (`10:00 to 16:30 WIB`, `1 km → 333 m → 111 m LES`), converting East Bandung's built-up urban/industrial footprint back to flooded rice paddies cuts `1 km` dry roof heating (`HFX`) by **66%** (`303 → 102 W/m²`), raises evaporative cooling (`LH`) from `54` to `573 W/m²`, keeps the valley `3.9 °C` cooler at `15:00 WIB`, and inside the nested **`111 m` LES** slashes peak 10 m gusts by **`-54%`** (`75 → 35 km/h`), cuts strong clockwise vortex cells by **`-83%`** (`316 → 55`), and eliminates **100%** of extreme rotating-updraft cores (`4 → 0`).
- **Perturbed Ensemble, Microphysics Audit & Observation-Guided `NW → SE` Reconstruction:** Across four inflow perturbations (`Warm+Moist`, `Cool+Dry`, `East`, `West`) plus a `Thompson (mp_physics = 8)` microphysics test, every free-running run still produces a `58 to 61 dBZ` East Bandung storm (`18.5 to 31.5 m/s` updrafts) while drifting westward under the `700 to 500 hPa` `SE → NW` steering confirmed independently in both **ERA5** and **NOAA GFS `0.25°`**. Restoring clear-sky pre-`15:30 WIB` valley warmth over PT. Kahatex (`23.6 → 27.1 °C`) and applying observed `NW → SE` flanking-line steering in an **Observation-Guided `111 m` WRF-LES** locks the mature clockwise vortex within **`0.88 km` of PT. Kahatex** (`0.0879 s⁻¹`, `37.8 m/s` updraft) and walks it **`NW → SE`** right alongside ITB's observed damage swath. A companion translating `25 m` CM1 core (`15 km/h` `NW → SE` with ground drag) sustains `124.8 km/h` gusts with a **`+30.7 km/h` northeast-flank asymmetry** (`124.8` vs. `94.2 km/h`) over the PT. Kahatex side of the track.

- **Interactive 15-Second 3D Explorer & Visual Labs (`dashboard/`):**
  - **15-Second 3D Atmospheric Cubes (`241` WRF frames across `15:06 to 16:06 WIB` + `97` CM1 `25 m` frames):** Smooth 60-fps interpolated clouds, rain curtains, valley-floor cold pool, draped BIG Kecamatan/Kabupaten borders, and a shared scenario-agnostic full-domain `CMAX` (`≥ 40 dBZ`) storm-core ground track (`core_xy`).
  - **Section 1 & 3 Interactive Diagnostics:** 45° Skew-T Log-P pre-storm sounding (Southern-Hemisphere WMO wind barbs + 681 m valley-floor parcel toggle unlocking `3,022 J/kg` CAPE) and `WeatherNext 3 (0.1°)` multi-variable lead-time explorer (`00Z / 03Z / 06Z`).
  - **Section 5 All-Scenario Track Map, 15 s Evolution Chart & Interactive Condition Lab:** Zoomable (`1.0×` to `10.0×` + `Focus PT. Kahatex (3.5×)`), hover-to-isolate map plotting all four 111 m WRF full-domain `CMAX` tracks (dashed counterfactuals) and translucent valley-floor clockwise vortex footprints (`ζ ≤ −0.035 s⁻¹`) against ITB's observed swath; a 241-frame 15-second valley evolution chart (`3 km` corridor spin, peak `111 m` wind, and storm updraft lift) with click-to-jump-3D; and an **Interactive Condition Lab** (`#sec-condition-lab`) with 4 physical sliders, 5 verified WRF/CM1 anchor presets, a live 3-step physics chain strip, animated valley airflow with steering shift and roof-peeling visual, EF0/EF1 wind-damage threshold bar, and a two-way hover-and-drag `Match × Fuel` stability regime map.

### Scenario Provenance (Which Numbers Come From Which Run)
* **Real-World Free-Running (`CTRL`, default headline):** Unassisted ERA5-forced WRF (`9 km → 37 m`) + stationary `25 m` CM1 core (`136 km/h`, `-15.2 hPa`, `6.9 km` track).
* **Observation-Guided (`Obs-Guided · PT. Kahatex`):** `111 m` WRF with restored pre-`15:30 WIB` valley warmth + observed `NW → SE` steering (`0.88 km` to PT. Kahatex, `0.0879 s⁻¹`) paired with `25 m` CM1 translating `15 km/h` `NW → SE` (`125 km/h`, NE flank `+30.7 km/h`).
* **What-If Counterfactuals (`NO-FACTORY` / `COOL-SAWAH` & `SMOOTHED-CALDERA` / `NO-BOUNDARY`):** Controlled urban-removal and volcano-flattening runs isolating the "Match + Fuel" mechanism.
* **Live Dashboard Sync:** Switching the **Active Scenario** bar or 3D Explorer dropdown dynamically updates the 4 simulated top cards, the 3D Explorer, the Volcanic Bowl profile, and the 2D Vertical Slicer together. The 2 satellite cards (`Himawari-9`, `Sentinel-1`) stay fixed as real observations, and comparison charts in Sections 3 to 7 plot all experiments side by side.

---

## Repository Layout

```text
ai2les-rancaekek/
├── .github/workflows/
│   └── deploy-pages.yml                    # Auto-builds & deploys Observable dashboard to GitHub Pages
├── dashboard/                              # Interactive 3D & D3.js Explorer (Observable Framework)
│   ├── observablehq.config.js
│   ├── package.json
│   └── src/
│       ├── index.md                        # 7-chapter visual story + 3D Cube + 2D Slicer
│       ├── style.css                       # Swiss editorial light-paper styling
│       ├── components/                     # vortexCube3D.js, verticalSlicer.js, d3Charts.js
│       └── data/                           # Compact web-ready JSON cubes, slices, timelines & BIG borders
├── docs/
│   ├── rancaekek-puting-beliung-report.md  # Full scientific-popular technical report
│   ├── simulation-workflow-and-wrf-guide.md # Step-by-step script order & tuned WRF/CM1 config guide
│   ├── research-design.md                  # Five-stage research blueprint & open-data guide
│   └── wsl2-wrf-cm1-setup.md               # WSL2 Debian WRF/WPS/CM1 installation guide
├── cm1_configs/                            # 50 m & 25 m CM1 core namelists, patch & valley soundings
├── wrf_configs/                            # 5-nest & 6-nest WRF-ARW / WRF-LES namelists
├── figures/                                # 22 publication-grade verification & counterfactual plates + hero.png
├── notebooks/                              # 9 executed analysis & verification notebooks (01 to 09)
├── src/
│   ├── config.py                           # Event coordinates, UTC window & domain definitions
│   ├── data/                               # Fetchers for PARDIG, WeatherNext 3, UKMO, Himawari-9, ERA5, S1/S2, DEM
│   ├── wps_bridge/                         # xarray -> WPS Intermediate, met_em/geo_em & PARDIG-LHN tools
│   ├── diagnostics/                        # Tropical vortex indices (0-3 km CAPE, LCL, vorticity, UH)
│   ├── export_dashboard_data.py            # Exports WRF/CM1 NetCDFs -> compact web JSON payloads
│   ├── export_15s_cubes.py                 # Exports 241-frame 15 s WRF d05 cubes & 97-frame CM1 25 m cube
│   └── export_admin_boundaries.py          # Clips BIG Indonesia Kecamatan/Kabupaten boundaries to 3D cube
├── environment.yml                         # Conda/Mamba Python analysis environment
└── .env.example                            # Placeholder for optional API keys (never commit .env)
```

---

## Quickstart

### 1. Run the Interactive 3D Dashboard Locally (Windows / macOS / Linux)
```bash
cd dashboard
npm install
npm run dev
```
Open `http://127.0.0.1:3000/` to explore the 15-second 3D atmospheric cube (with dynamic North arrow and draped BIG Kecamatan/Kabupaten boundaries), 45° Skew-T Log-P sounding, WeatherNext 3 lead-time charts, 2D vertical cross-section slicer, zoomable all-scenario CMAX track & vortex-footprint map, 241-frame 15-second valley evolution chart, interactive *Puting Beliung* Condition Lab, counterfactual lab, and institutional comparisons (BMKG, BRIN, IPB, ITB).

### 2. Python Analysis Environment (WSL2 / Linux / Windows)
```bash
mamba env create -f environment.yml
mamba activate ai2les-rancaekek
```

### 3. WRF / WPS / CM1 Runtime Environment (WSL2 Debian)
All model builds and active simulation scratch directories live on WSL2's native Linux `ext4` filesystem (`~/Build_WRF` and `~/wrf_runs`, never `/mnt/c/...`). See [docs/wsl2-wrf-cm1-setup.md](docs/wsl2-wrf-cm1-setup.md) for the full setup guide.

```bash
source ~/Build_WRF/wrf_env.sh
```
