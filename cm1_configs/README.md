# CM1 Companion LES Configurations

Fast idealized / semi-idealized 50–100 m LES experiments using George Bryan's **Cloud Model 1 (CM1)** (`~/Build_WRF/CM1`) to rapidly test Bandung Basin thermodynamic soundings, topographic channeling (30 m DEMNAS/GLO-30 terrain via `terrain_opt`), and surface heat-flux heterogeneity before full nested WRF-LES production runs.

## Planned Experiments
- `namelist.input.ctrl` — 100 m LES initialized with 21 Feb 2024 pre-storm Bandung sounding (ERA5 + WeatherNext 3 + BMKG AWS) and real eastern Bandung Basin terrain.
- `namelist.input.50m` — High-resolution 50 m vortex-stretching sensitivity test.
