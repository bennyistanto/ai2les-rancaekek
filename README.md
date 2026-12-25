# ai2les-rancaekek

**AI-Informed, Physics-Resolved Large Eddy Simulation (WRF-LES & CM1) of the 21 February 2024 Rancaekek Tornado**

> **Event:** Rancaekek–Jatinangor–Cicalengka Severe Vortex (*Puting Beliung* / EF1–EF2 Tornado)  
> **Date & Time:** 21 February 2024, ~15:30–16:00 WIB (`08:30–09:00 UTC`)  
> **Location:** Eastern Bandung Basin (*Cekungan Bandung*), West Java, Indonesia (`~6.95°S, 107.76°E`)

---

## Scientific Overview

At ~6.9°S, planetary vorticity ($f \approx -1.75 \times 10^{-5}\ \text{s}^{-1}$) and deep-layer shear are weak compared to mid-latitude supercell environments. This repository implements a five-stage hybrid framework—combining global AI weather/EO datasets with sub-kilometer **WRF-LES (111 m)** and **CM1 (50–100 m)** fluid dynamics—to reconstruct the multi-scale ingredients and causal mechanisms behind the 21 February 2024 Rancaekek tornado.

See **[docs/RANCAEKEK_TORNADO_REPORT.md](docs/RANCAEKEK_TORNADO_REPORT.md)** for the full scientific-popular technical report (datasets, equations, all **17** maps/charts, 3-way `111 m` WRF-LES causal counterfactuals, `10 m` 26-hour post-tornado Sentinel-1 SAR overlay, and **`50 m` CM1 vortex-core microscope**), [docs/RESEARCH_DESIGN.md](docs/RESEARCH_DESIGN.md) for the original five-stage research blueprint, and [docs/wsl2_wrf_cm1_setup.md](docs/wsl2_wrf_cm1_setup.md) for the Debian WSL2 build guide.

### Key Results Snapshot (21 Feb 2024, Eastern Bandung Basin)
- **Equatorial Vortex Paradox Verified:** Pre-storm ARCO-ERA5 (`06:00 UTC`) and validated `681 m` valley-floor `WRF d03` (`08:00 UTC`) soundings show extreme shallow buoyancy (`SBCAPE = 2,841–3,022 J/kg`, `0–3 km CAPE = 225–240 J/kg`, `LCL = 410–521 m`, `CIN = 0`) paired with near-zero synoptic deep-layer shear (`0–6 km shear = 1.5–2.2 m/s`).
- **Multi-Scale Resolution Cascade (`WRF v4.8.1` + `CM1 cm1r22.0`):** Peak near-surface vertical vorticity amplified **44×** across five scales: `0.0061 s⁻¹` (`WRF d03`, `1 km`) → `0.0255 s⁻¹` (`WRF d04`, `333 m`) → `0.1344 s⁻¹` (`WRF d05`, `111 m` 3D Deardorff TKE LES with `30 m` GLO-30 DEM & `10 m` ESA WorldCover) → `0.1484 s⁻¹` (`CM1 100 m`) → **`0.2689 s⁻¹`** (`CM1 50 m` SH cyclonic core with **`-3.03 hPa`** cyclostrophic drop and `64.2 dBZ` graupel core).
- **All-Weather 26-Hour Post-Tornado Sentinel-1 SAR:** Same-orbit (`rel_orbit = 98`) `10 m` Sentinel-1 RTC C-band SAR (`2024-01-29` → `2024-02-22 11:15 UTC`) reveals **`21.6%` (`26,290` pixels)** of the Rancaekek industrial corridor with `|ΔVV| ≥ 3.0 dB` aligned directly with our `111 m` WRF-LES swath.
- **3-Way `111 m` WRF-LES & `50 m` CM1 Causal Attribution:**
  - *Caldera Shear Boundary Is Mandatory:* Without the caldera-channeled shear line (`CM1-NO-BOUNDARY`), cyclonic vorticity stays null (`0.0028 s⁻¹` — **96×** weaker than `CM1-50m-CTRL`). In real-terrain `WRF d05`, flattening caldera relief 50% (`SMOOTHED-CALDERA`) cut the saddle vortex by **`-33.9%`**, collapsed the `08:48 UTC` Rancaekek cyclonic peak below `0.05 s⁻¹`, and shrank prognostic `V_k0 ≥ 14 m/s` area by **`-35.0%`**.
  - *Industrial Corridor Powers Stretching & Sustainment:* Removing factories over just the 70-min `WRF d05` window (`NO-FACTORY`) shrank cyclonic area by **`-15.7%`** and `V_k0 ≥ 14 m/s` area by **`-19.0%`**. Ablating the full pre-storm urban boundary layer in **`50 m` CM1 (`COOL-SAWAH`, `0–3 km CAPE: 225 → 0 J/kg`)** cut `500 m` stretching updrafts by **`-36.4%`**, peak cyclonic vorticity by **`-27.7%`**, core pressure drop by **`-34.7%`**, wiped out **99.8%** of graupel (`5.58 → 0.01 g/kg`), and caused free-evolving vortex decay **7.4× faster** (`0.130 → 0.018 s⁻¹` at `t = 22 min`).

### Five-Stage Pipeline
1. **Probabilistic Storyline Mining** — WeatherNext 3 / GenCast ensemble tail selection (*vortex-primed* vs. *null* members in tropical vortex ingredient space).
2. **Differentiable Adjoint Sensitivity** — Upstream forcing sensitivity ($\nabla_{X_0} J$) via Microsoft Aurora / ECMWF AIFS-Anemoi.
3. **Boundary-Layer & Surface Anchoring** — BMKG AWS + Prithvi-WxC PBL bias correction, 8–30 m terrain (DEMNAS / GLO-30), and 30 m industrial heat-island / damage-scar mapping (Prithvi-EO, Sentinel-1/2).
4. **Python → WRF-LES & CM1 Physics Bridge** — Direct `xarray`/`pywinter` WPS Intermediate injection, 5-nest telescoping WRF-ARW → WRF-LES (`9 km → 3 km → 1 km → 333 m → 111 m`), pseudo-radar Latent Heat Nudging (LHN) from 15-min **PARDIG**, and rapid **CM1** LES experiments.
5. **Forensic Verification & Counterfactual Ablations** — Swath verification against the ~4 km damage track plus *No-Factory* and *Smoothed-Caldera* causal ablations.

---

## Repository Layout

```text
ai2les-rancaekek/
├── docs/
│   ├── RANCAEKEK_TORNADO_REPORT.md  # Full scientific-popular report (17 figures, tables, equations)
│   ├── RESEARCH_DESIGN.md           # Full scientific framework & dataset guide
│   └── wsl2_wrf_cm1_setup.md        # WSL2 Debian WRF/WPS/CM1 installation guide
├── environment.yml                  # Conda/Mamba analysis & preprocessing environment
├── figures/                         # 17 publication-grade verification & counterfactual figures
├── notebooks/                       # 7 executed analysis & verification notebooks (01–07)
├── src/
│   ├── config.py                    # Event coordinates, UTC window, and domain definitions
│   ├── data/                        # Fetchers for PARDIG, SatWeave, Himawari-9, ERA5, S1/S2, DEM/LC
│   ├── wps_bridge/                  # xarray → WPS Intermediate / met_em & geo_em injectors
│   └── diagnostics/                 # Tropical vortex indices (0-3 km CAPE, LCL, vorticity, UH)
├── wrf_configs/
│   ├── namelist.wps                 # 5-nest Bandung Basin telescoping grid (9 km → 111 m)
│   ├── namelist.input.ctrl          # Control WRF-ARW → WRF-LES configuration
│   ├── namelist.input.nofactory     # Counterfactual: industrial heat-island ablation
│   └── namelist.input.flatcaldera   # Counterfactual: eastern caldera relief ablation
└── cm1_configs/                     # 50 m CM1 vortex-core microscope configs, patch & valley soundings
```

---

## Quickstart

### 1. Python Analysis Environment (WSL2 / Linux / Windows)
```bash
mamba env create -f environment.yml
mamba activate ai2les-rancaekek
```

### 2. WRF / WPS / CM1 Runtime Environment (WSL2 Debian)
All model builds and active simulation scratch directories live on WSL2's native Linux `ext4` filesystem (`~/Build_WRF` and `~/wrf_runs`, never `/mnt/c/...`).

```bash
source ~/Build_WRF/wrf_env.sh
```
