# ai2les-rancaekek

**AI-Informed, Physics-Resolved Large Eddy Simulation (WRF-LES & CM1) of the 21 February 2024 Rancaekek Tornado**

> **Event:** Rancaekek–Jatinangor–Cicalengka Severe Vortex (*Puting Beliung* / EF1–EF2 Tornado)  
> **Date & Time:** 21 February 2024, ~15:30–16:00 WIB (`08:30–09:00 UTC`)  
> **Location:** Eastern Bandung Basin (*Cekungan Bandung*), West Java, Indonesia (`~6.95°S, 107.76°E`)

---

## Scientific Overview

At ~6.9°S, planetary vorticity ($f \approx -1.75 \times 10^{-5}\ \text{s}^{-1}$) and deep-layer shear are weak compared to mid-latitude supercell environments. This repository implements a five-stage hybrid framework—combining global AI weather/EO datasets with sub-kilometer **WRF-LES (111 m)** and **CM1 (50–100 m)** fluid dynamics—to reconstruct the multi-scale ingredients and causal mechanisms behind the 21 February 2024 Rancaekek tornado.

See [docs/RESEARCH_DESIGN.md](docs/RESEARCH_DESIGN.md) for the complete scientific architecture and dataset strategy, and [docs/wsl2_wrf_cm1_setup.md](docs/wsl2_wrf_cm1_setup.md) for the Debian WSL2 build guide.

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
│   ├── RESEARCH_DESIGN.md           # Full scientific framework & dataset guide
│   └── wsl2_wrf_cm1_setup.md        # WSL2 Debian WRF/WPS/CM1 installation guide
├── environment.yml                  # Conda/Mamba analysis & preprocessing environment
├── notebooks/                       # Reconnaissance, storyline mining, & verification notebooks
├── src/
│   ├── config.py                    # Event coordinates, UTC window, and domain definitions
│   ├── data/                        # Fetchers for PARDIG, SatWeave, Himawari-9, ERA5, DEMNAS
│   ├── wps_bridge/                  # xarray → WPS Intermediate / met_em & geo_em injectors
│   └── diagnostics/                 # Tropical vortex indices (0-3 km CAPE, LCL, vorticity, UH)
├── wrf_configs/
│   ├── namelist.wps                 # 5-nest Bandung Basin telescoping grid (9 km → 111 m)
│   ├── namelist.input.ctrl          # Control WRF-ARW → WRF-LES configuration
│   ├── namelist.input.nofactory     # Counterfactual: industrial heat-island ablation
│   └── namelist.input.flatcaldera   # Counterfactual: eastern caldera relief ablation
└── cm1_configs/                     # Rapid 50-100 m LES sounding + terrain configs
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
