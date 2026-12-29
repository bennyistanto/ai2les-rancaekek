---
title: Rancaekek Puting Beliung Explorer
style: style.css
---

```js
import {createVortexCubeExplorer} from "./components/vortexCube3D.js";
import {createVerticalCrossSection} from "./components/verticalSlicer.js";
import {
  createTornadoRecipeVisual,
  createVolcanicBowlSection,
  createMultiModelTimeline,
  createZoomMicroscopeLab,
  createCounterfactualLab,
  createWindImpactGauge,
  createForensicAtlas,
  createInstitutionComparison,
  createDiurnalNoFactoryChart,
  createForecastUncertaintyChart,
  createEra5SoundingChart,
  createWeatherNext3EnsembleChart,
  createPublicScenarioTrackMap,
  createPublicScenarioTimelineChart,
  createConditionLab,
} from "./components/d3Charts.js";

const terrainData = await FileAttachment("data/basin_terrain.json").json();
const wrfCtrl15s  = await FileAttachment("data/wrf_d05_ctrl.json").json();
const wrfCubeInput = {
  initial: wrfCtrl15s,
  order: ["ctrl", "obs_guided", "nofactory", "flatcaldera"],
  urls: {
    ctrl:        await FileAttachment("data/wrf_d05_ctrl.json").url(),
    obs_guided:  await FileAttachment("data/wrf_d05_obs_guided.json").url(),
    nofactory:   await FileAttachment("data/wrf_d05_nofactory.json").url(),
    flatcaldera: await FileAttachment("data/wrf_d05_flatcaldera.json").url(),
  },
};
const cm1CubeData = await FileAttachment("data/cm1_25m_cube.json").json();
const timelines   = await FileAttachment("data/timelines.json").json();
const openAdv     = await FileAttachment("data/open_advanced_viz.json").json();
const sliceData   = await FileAttachment("data/vertical_slices.json").json();
const adminData   = await FileAttachment("data/admin_boundaries.json").json();
const terrainTexUrls = {
  ctrl:      await FileAttachment("data/terrain_ctrl.jpg").url(),
  nofactory: await FileAttachment("data/terrain_nofactory.jpg").url(),
};

const plateUrls = {
  sar:      await FileAttachment("figures/15_sentinel1_sar_damage_les_overlay.png").url(),
  himawari: await FileAttachment("figures/03_himawari9_bandung_500m_2km.png").url(),
  s2:       await FileAttachment("figures/12_sentinel2_rancaekek_les_overlay.png").url(),
  swaths:   await FileAttachment("figures/13_causal_counterfactual_swaths.png").url(),
  funnel25: await FileAttachment("figures/19_cm1_25m_ef1_multivortex_funnel.png").url(),
  funnel50: await FileAttachment("figures/17_cm1_50m_vortex_core_dissection.png").url(),
  obsguide: await FileAttachment("figures/22_obs_guided_vs_freerunning_kahatex.png").url(),
  d06_37m:  await FileAttachment("figures/20_wrf_d06_37m_realterrain_vortex.png").url(),
};
```

<div popover id="info-scale" class="info-pop">
  <div class="info-head"><strong>Zoom Levels (Whole Valley vs. Vortex Core)</strong><button type="button" class="info-close" popovertarget="info-scale" popovertargetaction="hide">×</button></div>
  <p>A puting beliung funnel is tiny compared to surrounding volcanoes. No single weather grid can cover all of West Java at 25-meter detail, so this workflow zooms in step by step:</p>
  <ul>
    <li><strong>Whole Valley · 111 m (WRF-LES):</strong> Covers 23 × 20 km of real 30 m satellite elevation (Mt. Manglayang, Mt. Geulis, Rancaekek factories, and rice paddies) from 15:06 to 16:06 WIB.</li>
    <li><strong>Vortex Core · 25 m (CM1):</strong> A high-resolution fluid model locked onto the rotating eye (2.3 × 2.3 km), sharp enough to resolve 136 km/h near-ground winds.</li>
  </ul>
</div>

<div popover id="info-scenario" class="info-pop">
  <div class="info-head"><strong>What-If Experiments (Counterfactuals)</strong><button type="button" class="info-close" popovertarget="info-scenario" popovertargetaction="hide">×</button></div>
  <p>In real life, you cannot remove factories or lower mountains to see what changes. Inside a physics model, I can alter <em>one single surface feature</em> while keeping the weather identical:</p>
  <ul>
    <li><strong>Real World:</strong> Actual volcanoes plus East Bandung's built-up urban and industrial footprint (dense housing, asphalt, and Rancaekek's corrugated metal textile factories).</li>
    <li><strong>Remove Urban / Factories:</strong> Replaces the built-up valley footprint with cool, flooded rice paddies (<em>sawah</em>).</li>
    <li><strong>Flatten Volcanoes (−50%):</strong> Cuts the surrounding mountain ridges in half.</li>
  </ul>
</div>

<div popover id="info-layers" class="info-pop">
  <div class="info-head"><strong>How to Read the 3D Atmosphere</strong><button type="button" class="info-close" popovertarget="info-layers" popovertargetaction="hide">×</button></div>
  <ul>
    <li><strong>Condensation Funnel (Whirlwind &amp; Debris):</strong> Driven by simulated wind and spin. Skies start clear, then a misty funnel extends down from the cloud base to touchdown before thinning into a leaning rope and vanishing.</li>
    <li><strong>Clouds &amp; Rain:</strong> Real 3D simulated storm clouds (<code>QCLOUD + QICE</code>) growing overhead with falling rain curtains (<code>QRAIN + QGRAUP</code>) as daylight dims into misty overcast.</li>
    <li><strong>Cold Pool on Ground:</strong> Rain-cooled air (down to −5.4 °C) painted blue directly onto the valley terrain and 25 m floor, showing the outflow that eventually undercuts and ends the whirlwind.</li>
  </ul>
</div>

<header class="page-head">
  <div class="kicker">Visual Weather Investigation · 21 February 2024 · East Bandung, Indonesia</div>
  <h1>
    <svg class="title-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 5.5C3 4.1 7 3 12 3s9 1.1 9 2.5S17 8 12 8 3 6.9 3 5.5Z" fill="#1d5fb0"/>
      <path d="M5.5 9.5C5.5 8.5 8.4 7.8 12 7.8s6.5.7 6.5 1.7-2.9 1.7-6.5 1.7-6.5-.7-6.5-1.7Z" fill="#4f6475"/>
      <path d="M8 13.5c0-.7 1.8-1.2 4-1.2s4 .5 4 1.2-1.8 1.2-4 1.2-4-.5-4-1.2Z" fill="#a2431a"/>
      <path d="M10 17.3c0-.5.9-.9 2-.9s2 .4 2 .9-.9.9-2 .9-2-.4-2-.9Z" fill="#a2431a"/>
      <circle cx="11.8" cy="20.6" r="1.1" fill="#0b0b0b"/>
    </svg>
    Why Was the Rancaekek Puting Beliung So Strong?
  </h1>
  <p class="page-sub">From 0.05° AI Forecasts to 25 m Physics-Resolved <span class="sub-hot">Large Eddy Simulation</span></p>
  <p class="lede">
    On the afternoon of <strong>21 February 2024 (around 15:30 WIB)</strong>, an unusually fierce <em>puting beliung</em> (rotating whirlwind) ripped roofs off factories and homes across Rancaekek and Jatinangor in East Bandung.
    Localized whirlwinds happen regularly during Java's wet season, but rarely at this scale and intensity just 6.95° south of the equator.
    Using six nested weather simulations (from 1 km down to 25 meters), I rebuilt the storm in 3D to explore what powered it, and what happens when factories are replaced with flooded rice paddies or the surrounding volcanoes are lowered.
  </p>
  <div class="head-actions">
    <a class="btn-report" href="https://github.com/bennyistanto/ai2les-rancaekek/blob/main/docs/rancaekek-puting-beliung-report.md" target="_blank" rel="noopener">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
      Read Full Technical Report on GitHub ↗
    </a>
    <a class="btn-report-sec" href="https://github.com/bennyistanto/ai2les-rancaekek" target="_blank" rel="noopener">
      Explore Open Code &amp; Notebooks ↗
    </a>
  </div>
  <p class="jump">
    <strong>Jump to section:</strong>
    <a href="#sec-cube">Interactive 3D Cube</a>
    <a href="#sec-mystery">1 · Why It Surprised Forecasters</a>
    <a href="#sec-bowl">2 · Volcanic Bowl &amp; Side Slice</a>
    <a href="#sec-timeline">3 · Sky &amp; Forecast Spread</a>
    <a href="#sec-zoom">4 · Zooming In 40×</a>
    <a href="#sec-lab">5 · Volcanoes vs. Factories</a>
    <a href="#sec-condition-lab">Condition Lab</a>
    <a href="#sec-proof">6 · Proof From Space</a>
    <a href="#sec-voices">7 · BMKG, BRIN, IPB &amp; ITB</a>
  </p>
</header>

<div class="caution disclaimer-banner">
  <strong>Experimental weekend project:</strong> This explorer was put together casually on weekends to study how local terrain, urban heat, and open weather models interact. Real weather is far more complex than any desktop simulation, so parts of this reconstruction are simplified and may not be 100% accurate. Please treat it as an open learning experiment rather than an official weather report or BMKG advisory.
</div>

<div class="scenario-sync-bar" id="scenario-sync-bar">
  <div class="ss-head">
    <span class="ss-label">Active Scenario:</span>
    <div class="ss-pills" role="group" aria-label="Switch active simulation scenario">
      <button type="button" class="ss-pill" data-mode="wrf" data-scen="ctrl" aria-pressed="true">Real World · ERA5</button>
      <button type="button" class="ss-pill" data-mode="wrf" data-scen="obs_guided" aria-pressed="false">Obs-Guided · PT. Kahatex</button>
      <button type="button" class="ss-pill" data-mode="wrf" data-scen="nofactory" aria-pressed="false">What If: Rice Paddies</button>
      <button type="button" class="ss-pill" data-mode="wrf" data-scen="flatcaldera" aria-pressed="false">What If: Flattened Volcanoes</button>
      <button type="button" class="ss-pill" data-mode="cm1" data-scen="coolsawah" aria-pressed="false">25 m Core · Cool Sawah</button>
    </div>
  </div>
  <p class="ss-note" id="ss-note">Switching scenarios updates the 4 simulated cards below, the model audit note, the 3D Explorer, the Volcanic Bowl profile, and the 2D Vertical Slicer together. Satellite cards (Himawari-9, Sentinel-1) show fixed observations, and comparison charts in Sections 3 to 7 plot all runs side by side.</p>
</div>

<div class="answer-strip" id="answer-strip">
  <div class="tile" id="card-wind">
    <div class="tile-kicker"><span class="tk-text">Simulated Peak Wind</span><span class="tk-badge sim">Real World</span></div>
    <div class="tile-val hot">136 km/h</div>
    <div class="tile-lbl">Reaches the <b>EF0 to EF1 damage boundary</b> in the 25 m core model (75 km/h in 111 m WRF-LES), strong enough to peel metal factory roofs.</div>
  </div>
  <div class="tile" id="card-track">
    <div class="tile-kicker"><span class="tk-text">Simulated Ground Track</span><span class="tk-badge sim">Real World</span></div>
    <div class="tile-val cyc">6.9 km</div>
    <div class="tile-lbl">Mature touchdown path across East Bandung from <b>15:30 to 15:50 WIB</b> in the free-running 111 m model (11.9 km including early slope descent), with a ~150 m funnel core.</div>
  </div>
  <div class="tile">
    <div class="tile-kicker"><span class="tk-text">Cloud-Top Plunge</span><span class="tk-badge obs">Observed · Fixed</span></div>
    <div class="tile-val">−76.2 °C</div>
    <div class="tile-lbl">Himawari-9 satellite watched cloud tops cool <b>78.8 °C in 90 minutes</b>, towering roughly 15 km high (higher than commercial jet cruising altitude).</div>
  </div>
  <div class="tile" id="card-dp">
    <div class="tile-kicker"><span class="tk-text">Core Suction Drop</span><span class="tk-badge sim">Real World</span></div>
    <div class="tile-val hot">−15.2 hPa</div>
    <div class="tile-lbl">Air-pressure drop inside the 25 m core (−0.50 hPa at 111 m), roughly equal to shooting up <b>135 meters in an elevator in one second</b>, pulling roof panels upward.</div>
  </div>
  <div class="tile" id="card-driver">
    <div class="tile-kicker"><span class="tk-text">Two Local Drivers</span><span class="tk-badge sim">Real World</span></div>
    <div class="tile-val">Match + Fuel</div>
    <div class="tile-lbl"><b>Volcanoes were the match</b> (required to start ground spin). <b>Built-up urban heat was the fuel</b> (boosting peak gusts and lasting 7.4× longer).</div>
  </div>
  <div class="tile">
    <div class="tile-kicker"><span class="tk-text">Verified From Orbit</span><span class="tk-badge obs">Observed · Fixed</span></div>
    <div class="tile-val cyc">1 in 5 roofs</div>
    <div class="tile-lbl">Europe's 10 m Sentinel-1 radar passed 26 hours later and detected backscatter disruption across <b>21.6%</b> of Rancaekek's industrial pixels (26,290 cells).</div>
  </div>
</div>

<details class="track-note-banner" id="track-note-banner">
  <summary>
    <span class="tn-title" id="tn-title">Transparent model audit (Real World · ERA5): Free-running track vs. Observed ITB swath</span>
    <span class="tn-cue">Click to show / hide</span>
  </summary>
  <div class="tn-body" id="tn-body">
    Starting a 3D WRF simulation requires a complete vertical column (~37 pressure levels + 4 soil layers), making <b>25 km ERA5</b> the only complete open historical dataset for February 2024 (<b>WeatherNext 3 0.05°</b> and historical <b>UKMO 10 km</b> only expose surface or limited fields). On the 3D terrain below, the <b>yellow corridor</b> shows <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB's real field damage swath</a> (<b>NW → SE</b> from Sayang across PT. Kahatex to Borma Rancaekek). In the <b>Free-Running ERA5</b> mode, mid-level 700 hPa winds blew SE → NW in both ERA5 (5.9 m/s) and NOAA GFS 0.25° (2.9 m/s), so the free-running storm drifted <b>ESE → WNW</b> 2 to 4 km west of PT. Kahatex (a Thompson <code>mp_physics = 8</code> test also drifted westward 8.1 km south). Switch the <b>Active Scenario</b> bar above (or the 3D Explorer dropdown) to <b>Obs-Guided · PT. Kahatex</b> to inspect the observation-guided 111 m WRF-LES reconstruction walking <b>NW → SE</b> right alongside ITB's yellow swath.
  </div>
</details>

<div id="sec-cube"></div>

```js
const explorer = createVortexCubeExplorer(terrainData, wrfCubeInput, cm1CubeData, adminData, terrainTexUrls);
invalidation.then(() => explorer.dispose && explorer.dispose());
display(explorer);

// Dynamically sync the 4 simulated top cards and quick-switcher bar with the active 3D Explorer scenario
const CARD_PROFILES = {
  "wrf:ctrl": {
    tag: "Real World · ERA5",
    wind: { k: "Simulated Peak Wind", v: "136 km/h", cls: "hot", l: "Reaches the <b>EF0 to EF1 damage boundary</b> in the 25 m core model (75 km/h in 111 m free-running WRF-LES), strong enough to peel metal factory roofs." },
    track: { k: "Simulated Ground Track", v: "6.9 km", cls: "cyc", l: "Mature touchdown path from <b>15:30 to 15:50 WIB</b> in the free-running 111 m model (drifts ESE → WNW 2 to 4 km west of PT. Kahatex under 700 hPa flow)." },
    dp: { k: "Core Suction Drop", v: "−15.2 hPa", cls: "hot", l: "Air-pressure drop inside the 25 m core (−0.50 hPa at 111 m), roughly equal to shooting up <b>135 meters in an elevator in one second</b>." },
    drv: { k: "Two Local Drivers", v: "Match + Fuel", cls: "", l: "<b>Volcanoes were the match</b> (mandatory for initial spin). <b>Built-up urban heat was the fuel</b> (boosting gusts and sustaining the funnel 7.4× longer)." },
    auditTitle: "Transparent model audit (Real World · ERA5): Free-running track vs. Observed ITB swath",
    auditBody: 'Starting a 3D WRF simulation requires a complete vertical column (~37 pressure levels + 4 soil layers), making <b>25 km ERA5</b> the only complete open historical dataset for February 2024 (<b>WeatherNext 3 0.05°</b> and historical <b>UKMO 10 km</b> only expose surface or limited fields). On the 3D terrain below, the <b>yellow corridor</b> shows <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB\'s real field damage swath</a> (<b>NW → SE</b> from Sayang across PT. Kahatex to Borma Rancaekek). In this <b>Free-Running ERA5</b> baseline, mid-level 700 hPa winds blew SE → NW in both ERA5 (5.9 m/s) and NOAA GFS 0.25° (2.9 m/s), so the storm drifted <b>ESE → WNW</b> 2 to 4 km west of PT. Kahatex (a Thompson <code>mp_physics = 8</code> test also drifted westward 8.1 km south). Switch to <b>Obs-Guided · PT. Kahatex</b> above to inspect the observation-guided 111 m WRF-LES replay walking <b>NW → SE</b> directly alongside ITB\'s yellow swath.',
  },
  "wrf:obs_guided": {
    tag: "Obs-Guided · Kahatex",
    wind: { k: "Obs-Guided Peak Wind", v: "125 km/h", cls: "hot", l: "<b>124.8 km/h (EF0)</b> in the 25 m translating NW → SE core (<b>+30.7 km/h stronger on the NE / PT. Kahatex flank</b>); 60 km/h in 111 m real-terrain LES." },
    track: { k: "Distance to PT. Kahatex", v: "0.88 km", cls: "cyc", l: "Mature clockwise core locks within <b>880 m of PT. Kahatex</b> at 15:42 WIB and glides <b>NW → SE</b> from Sayang across PT. Gistex and PT. Kahatex (15:38 to 15:58 WIB)." },
    dp: { k: "Core Suction Drop", v: "−11.4 hPa", cls: "hot", l: "Central pressure drop in the 25 m translating NW → SE core with ground drag (−0.46 hPa at 111 m), lifting corrugated roof bays." },
    drv: { k: "Corridor Spin Boost", v: "+70% spin", cls: "cyc", l: "Restoring clear-sky pre-15:30 WIB valley warmth &amp; NW → SE steering boosts PT. Kahatex corridor spin to <b>0.0879 s⁻¹</b> and updrafts to <b>37.8 m/s</b>." },
    auditTitle: "Transparent model audit (Obs-Guided · NW → SE): How this replay locks onto PT. Kahatex",
    auditBody: 'This <b>Obs-Guided 111 m WRF-LES</b> run keeps the exact same 30 m volcanoes and 10 m WorldCover inside full 3D Navier–Stokes physics while transparently correcting two pre-storm biases found in the free-running ERA5 baseline: (1) shifting the <b>1.5 to 5.5 km steering layer</b> to match <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB\'s observed ~11 to 14 km/h NW → SE flanking-line motion</a> while leaving 0 to 500 m valley flow untouched, (2) restoring clear-sky pre-15:30 WIB warmth over prematurely cooled PT. Kahatex (23.6 → 27.1 °C), and (3) seeding a gentle warm-moist trigger NW of Desa Sayang. The clockwise vortex locks within <b>0.88 km of PT. Kahatex</b> (+70% corridor spin, 37.8 m/s updraft) and marches <b>NW → SE</b> right alongside ITB\'s yellow swath. Treat this as a guided physical reconstruction rather than an unassisted forecast.',
  },
  "wrf:nofactory": {
    tag: "What If: Rice Paddies",
    wind: { k: "111 m Peak Wind", v: "35 km/h", cls: "cyc", l: "<b>−54% drop</b> vs. Real World (75 → 35 km/h) when East Bandung's built-up area is flooded rice paddies all day (10:00 to 16:30 WIB); 25 m core drops to 112 km/h." },
    track: { k: "Extreme Updraft Cores", v: "0 cores", cls: "cyc", l: "<b>100% eliminated</b> (4 → 0 extreme UH ≤ −100 cores), strong clockwise cells drop <b>−83%</b> (316 → 55), and severe spin cells drop <b>−71%</b> (142 → 41)." },
    dp: { k: "15:00 WIB Valley Cooling", v: "−3.9 °C", cls: "cyc", l: "Valley floor stays <b>3.9 °C cooler</b> (25.2 vs. 29.1 °C) right before storm onset; 111 m core suction weakens to −0.22 hPa and peak updraft drops <b>−38%</b>." },
    drv: { k: "Surface Energy Switch", v: "−66% HFX", cls: "cyc", l: "Dry roof heating drops <b>303 → 102 W/m²</b> while evaporative cooling jumps more than <b>10×</b> (54 → 573 W/m²), starving the storm of shallow heat fuel." },
    auditTitle: "Transparent model audit (What If: Rice Paddies): Full-day 6.5 h counterfactual setup",
    auditBody: 'In this counterfactual experiment, East Bandung\'s entire 10 m ESA WorldCover built-up urban and industrial corridor is digitally replaced with flooded rice paddies (<em>sawah</em>) from morning sunshine onward (<b>10:00 to 16:30 WIB</b> across the nested <code>1 km → 333 m → 111 m</code> WRF-LES cascade), under identical ERA5 weather and 30 m volcanic mountains. Cutting morning dry roof heating by <b>−66%</b> and cooling the 15:00 WIB valley floor by <b>−3.9 °C</b> slashes 111 m gusts by <b>−54%</b> (75 → 35 km/h) and eliminates all extreme rotating-updraft cores (4 → 0). <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB\'s yellow damage swath</a> stays overlaid on the 3D terrain strictly as a real-world location reference.',
  },
  "wrf:flatcaldera": {
    tag: "What If: Flattened",
    wind: { k: "High-Wind Footprint", v: "−35% area", cls: "cyc", l: "Halving Mt. Manglayang's relief shrinks strong-wind coverage by <b>−35%</b> (111 m peak 73 km/h); removing the volcanic shear boundary entirely drops gusts to <b>18 km/h</b>." },
    track: { k: "Saddle Vortex Spin", v: "−34% spin", cls: "cyc", l: "Lowering surrounding volcanoes by 50% cuts mountain-saddle spin by <b>−33.9%</b> and pushes rotating cells off the Rancaekek corridor." },
    dp: { k: "Null Control Suction", v: "−1.4 hPa", cls: "cyc", l: "Without the caldera wind-shear boundary (CM1 flat-ground null), suction collapses from −15.2 to <b>−1.39 hPa</b> and spin drops <b>−99.9%</b> (0.0028 s⁻¹)." },
    drv: { k: "Volcanic Match Verdict", v: "Mandatory", cls: "hot", l: "Even with 3,022 J/kg of afternoon CAPE, <b>no whirlwind forms</b> on flat terrain. Bandung's volcanic bowl is the required match that starts ground rotation." },
    auditTitle: "Transparent model audit (What If: Flattened Volcanoes): Terrain ablation vs. Observed swath",
    auditBody: 'This terrain counterfactual halves volcanic relief above the 675 m basin floor (lowering Mt. Manglayang from 1,818 m to ~1,280 m) while keeping 10 m built-up urban surfaces and ERA5 atmospheric forcing unchanged. Halving the volcanic wall cuts mountain-saddle spin by <b>−33.9%</b>, shrinks strong-wind coverage by <b>−35.0%</b>, and shifts rotating cells off the Rancaekek corridor. Removing the volcanic wind-shear boundary completely in the companion CM1 flat-ground null test cuts spin by <b>−99.9%</b> (18 km/h peak). <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB\'s yellow swath</a> stays on the map as a geographic reference.',
  },
  "cm1:ctrl": {
    tag: "25 m Core · Real World",
    wind: { k: "25 m Peak Wind", v: "136 km/h", cls: "hot", l: "Reaches the <b>EF0 to EF1 damage boundary</b> (37.8 m/s) across a tight ~150 m multi-vortex funnel with 20 severe swath squares (≥ 105 km/h)." },
    track: { k: "Resolved Funnel Core", v: "~150 m", cls: "cyc", l: "At 25 m grid spacing, 6 grid cells span the eye: vertical spin jumps <b>730×</b> (4.46 s⁻¹) and the funnel reaches <b>2.9 km</b> tall." },
    dp: { k: "25 m Core Suction", v: "−15.2 hPa", cls: "hot", l: "Sharp vacuum inside the eye (equal to rising <b>135 m in one second</b>), generating intense upward lift on corrugated factory roofs." },
    drv: { k: "Sustained Lifespan", v: "7.4× longer", cls: "hot", l: "Shallow 0 to 3 km urban heat keeps the free-evolving funnel intact <b>7.4× longer</b> after minute 11 than cool rice-paddy air." },
    auditTitle: "Transparent model audit (25 m Core · Real World): Idealized storm-locked vortex microscope",
    auditBody: 'Unlike the 20 km geographic valley view, this <b>25 m CM1 cube</b> is a storm-locked <code>4 × 4 km</code> vortex-core microscope initialized with the validated 681 m East Bandung pre-storm sounding (3,022 J/kg CAPE, CIN = 0) and caldera low-level shear. Zooming to 25 m resolves the ~150 m multi-vortex wall without 111 m grid smearing (<b>136 km/h</b> EF0/EF1 gusts, <b>−15.2 hPa</b> suction). In a companion 25 m moving-frame test adding <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB\'s 15 km/h NW → SE ground speed</a>, peak gusts reach <b>124.8 km/h</b> with a <b>+30.7 km/h</b> stronger northeast (PT. Kahatex) flank.',
  },
  "cm1:coolsawah": {
    tag: "25 m Core · Cool Sawah",
    wind: { k: "25 m Peak Wind", v: "112 km/h", cls: "cyc", l: "Replacing warm urban air with cool rice-paddy air (−2.5 °C) lowers peak gusts from <b>136 down to 112 km/h</b> (low EF0) and cuts spin by <b>−55%</b>." },
    track: { k: "Severe Swath Squares", v: "0 squares", cls: "cyc", l: "<b>100% of severe swath squares eliminated</b> (20 → 0 cells ≥ 105 km/h), and funnel height collapses from 2.9 km down to <b>1.8 km</b>." },
    dp: { k: "25 m Core Suction", v: "−11.7 hPa", cls: "cyc", l: "Central pressure drop weakens from −15.2 down to <b>−11.69 hPa</b>, with mixed-phase graupel falling by <b>−99.8%</b> in the 50 m core test." },
    drv: { k: "Rapid Dissipation", v: "7.4× faster", cls: "cyc", l: "Once initial forcing ends at minute 11, cool paddy inflow undercuts the funnel and causes it to rope out and collapse <b>7.4× faster</b>." },
    auditTitle: "Transparent model audit (25 m Core · Cool Sawah): Removing shallow 0 to 3 km urban heat",
    auditBody: 'This idealized <code>4 × 4 km</code> <b>25 m CM1 counterfactual</b> preserves the exact same caldera wind-shear match as <b>25 m Core · Real World</b>, but replaces the warm urban lowest 3 km boundary layer with cooler irrigated rice-paddy air (<b>−2.5 °C</b>). Peak clockwise spin drops <b>−55%</b>, gusts fall from <b>136 to 112 km/h</b>, all <b>20 severe swath squares</b> (≥ 105 km/h) vanish, funnel height shrinks from 2.9 km to <b>1.8 km</b>, and the vortex decays <b>7.4× faster</b> once initial lift stops at minute 11.',
  },
};

function updateTopCards(mode, scenario) {
  const key = CARD_PROFILES[`${mode}:${scenario}`] ? `${mode}:${scenario}` : (mode === "cm1" ? "cm1:ctrl" : "wrf:ctrl");
  const prof = CARD_PROFILES[key];
  const setTile = (id, obj) => {
    const el = document.getElementById(id);
    if (!el || !obj) return;
    el.querySelector(".tk-text").textContent = obj.k;
    el.querySelector(".tk-badge").textContent = prof.tag;
    const vEl = el.querySelector(".tile-val");
    vEl.textContent = obj.v;
    vEl.className = `tile-val ${obj.cls || ""}`.trim();
    el.querySelector(".tile-lbl").innerHTML = obj.l;
  };
  setTile("card-wind", prof.wind);
  setTile("card-track", prof.track);
  setTile("card-dp", prof.dp);
  setTile("card-driver", prof.drv);
  const tnTitle = document.getElementById("tn-title");
  const tnBody = document.getElementById("tn-body");
  if (tnTitle && prof.auditTitle) tnTitle.textContent = prof.auditTitle;
  if (tnBody && prof.auditBody) tnBody.innerHTML = prof.auditBody;
  document.querySelectorAll("#scenario-sync-bar .ss-pill").forEach(btn => {
    const match = btn.dataset.mode === mode && btn.dataset.scen === scenario;
    btn.setAttribute("aria-pressed", match ? "true" : "false");
  });
}

const onGlobalScenario = (ev) => {
  const { mode, scenario } = ev.detail || {};
  if (mode && scenario) updateTopCards(mode, scenario);
};
window.addEventListener("ai2les-scenario", onGlobalScenario);
invalidation.then(() => window.removeEventListener("ai2les-scenario", onGlobalScenario));

document.querySelectorAll("#scenario-sync-bar .ss-pill").forEach(btn => {
  btn.onclick = () => {
    const m = btn.dataset.mode, s = btn.dataset.scen;
    explorer.jumpToState({ mode: m, scenario: s, tMin: m === "cm1" ? 13 : (s === "obs_guided" ? 42 : 38), preset: "overview" });
  };
});
```

<div id="story">

<!-- CHAPTER 1 -->
<section id="sec-mystery">
  <div class="chap-num">Section 1 · Why It Surprised Forecasters</div>
  <h2>How did an equatorial puting beliung grow so intense?</h2>
  <p class="chap-lead">
    Most Indonesian <em>puting beliung</em> last only a few minutes and break tree branches or loose tiles. Severe rotating windstorms in mid-latitude countries rely on strong Earth rotation (Coriolis force) and sharp wind shifts high in the jet stream.
    At 6.95°S, Bandung had almost neither. Instead, the valley floor hid two local substitutes that pushed this whirlwind into the EF0 to EF1 wind-damage range (105 to 138 km/h).
  </p>
  <div class="blk">
    <div>${createTornadoRecipeVisual()}</div>
    <div class="blk-side">
      <h3>How to read this comparison</h3>
      <p>The grey bars show what a classic mid-latitude rotating windstorm (such as in the US Plains) relies on. The coloured bars show what actually existed over Rancaekek at 15:00 WIB on 21 February 2024.</p>
      <div class="reading-box">
        <strong>Notice the flip:</strong> Both large-scale spinning ingredients (rows 1 and 2) were nearly absent. Instead, a clear morning packed the humid valley floor with storm energy (row 3), while Bandung's volcanic ring and warm built-up urban and factory roofs generated the missing spin close to the ground (row 4).
      </div>
      <div class="verdict-pill">
        <strong>Key takeaway:</strong> Standard severe-weather alert indices built for mid-latitudes rated this afternoon as ordinary, because the real trigger sat inside the local terrain rather than high in the upper atmosphere.
      </div>
    </div>
  </div>

  <div class="blk" style="margin-top:1.35rem;">
    <div>${createEra5SoundingChart(openAdv)}</div>
    <div class="blk-side">
      <h3>Why the upper sounding explains the track shift too</h3>
      <p>Switch between <strong>10:00, 13:00, 15:00, and 16:00 WIB</strong> and hover through the atmosphere from 925 hPa up to 100 hPa.</p>
      <div class="reading-box">
        <strong>1. Ultra-weak deep wind shear:</strong> Across 0 to 6 km (925 to 500 hPa), ERA5 wind shear stayed only <b>3.5 to 4.2 m/s</b> (far below the ~20+ m/s needed for classic supercells), confirming why volcanic terrain convergence was required to initiate spin.
      </div>
      <div class="reading-box">
        <strong>2. The 700 hPa SSE steering wind:</strong> Between 15:00 and 16:00 WIB, ERA5 mid-level winds at 700 hPa (~3.1 km) blew <b>5.6 to 6.0 m/s from 148° to 155° (SSE)</b>, visually showing why the free-running ERA5 baseline drifted westward instead of NW → SE.
      </div>
      <p class="fine">Note: ERA5's coarse 25 km grid-box mean CAPE reads 626 J/kg at 13:00 WIB because the grid averages mountain slopes and valley floor together; lifting the actual 29.3 °C Rancaekek valley-floor parcel through this same upper profile yields <strong>3,022 J/kg SB-CAPE</strong> with zero CIN.</p>
    </div>
  </div>
</section>

<!-- CHAPTER 2 -->
<section id="sec-bowl">
  <div class="chap-num">Section 2 · Geography Set the Trap</div>
  <h2>Inside Bandung's volcanic bowl: where mountain winds meet urban and factory roofs</h2>
  <p class="chap-lead">
    Rancaekek sits on a flat 675-meter valley floor ringed by steep volcanoes, including 1,818 m Mt. Manglayang just 8 km to the north.
    Use the buttons below to inspect the real 30-meter satellite topography and compare the two what-if experiments.
  </p>
  <div class="blk">
    <div>${(() => {
      const vb = createVolcanicBowlSection(terrainData);
      invalidation.then(() => vb.dispose && vb.dispose());
      return vb;
    })()}</div>
    <div class="blk-side">
      <h3>Two contrasting surfaces, side by side</h3>
      <p>Satellite land-cover maps (10 m ESA WorldCover) show a sharp thermal edge across East Bandung: dense built-up urban areas (housing, roads, and large metal-roofed textile factories along Jalan Raya Rancaekek, in <strong>red</strong>) sitting directly beside cool, flooded rice paddies (<strong>olive green</strong>).</p>
      <div class="reading-box">
        <strong>Try switching the surface:</strong> Click <b>Remove Urban Belt</b> to turn the built-up red footprint into cool rice paddies, or click <b>Flatten Volcanoes (−50%)</b> to lower Mt. Manglayang by half and watch how the airflow changes.
      </div>
      <p>Because the mountains funnel cool downslope air directly onto that warm built-up corridor, the wind already begins twisting near the ground before the thunderstorm arrives.</p>
    </div>
  </div>

  <div style="margin-top:1.35rem;">
    <h3 style="margin:0 0 0.35rem;font-size:1.12rem;font-weight:700;color:#191918;">Side-View Slicer: Cutting Vertically Through the Storm</h3>
    <p class="chap-lead" style="margin-bottom:0.8rem;">
      A 2D vertical cross-section makes the vertical heat engine easier to follow than 3D alone. Scrub through time or switch between the <strong>17 km North to South valley slice</strong> (Mt. Manglayang down to Rancaekek) and the <strong>25 m eye-centered funnel microscope</strong>, and hover anywhere in the air to read temperature, updraft speed, and spin.
    </p>
    ${(() => {
      const sl = createVerticalCrossSection(sliceData);
      invalidation.then(() => sl.dispose && sl.dispose());
      return sl;
    })()}
  </div>
</section>

<!-- CHAPTER 3 -->
<section id="sec-timeline">
  <div class="chap-num">Section 3 · The Afternoon Storm</div>
  <h2>Hour-by-hour: how a clear, hot morning erupted at 15:30 WIB</h2>
  <p class="chap-lead">
    Comparing satellite measurements alongside three weather models shows both <em>why</em> the storm built up so rapidly and <em>why</em> coarser global forecasts underestimated the afternoon heat.
  </p>
  <div class="blk">
    <div>${createMultiModelTimeline(timelines)}</div>
    <div class="blk-side">
      <h3>Three clues in one afternoon</h3>
      <p><strong>1. Five dry hours of heating (09:30 to 14:30 WIB):</strong> Satellite rainfall (PARDIG-NRT, blue shaded area) stayed at <strong>0.0 mm/h</strong> for five straight hours, letting sunshine heat the valley floor to <span class="dyn-hot">29.3 °C</span>.</p>
      <p><strong>2. Why 10 km global models misfired:</strong> The UK Met Office 10 km forecast (dashed amber) produced artificial morning rain too early (6.4 mm/h at noon), cooling the valley by −3.2 °C and draining its afternoon buoyancy.</p>
      <p><strong>3. The 15:30 WIB outbreak:</strong> Both Google's <span class="dyn-cyc">WeatherNext 3 (0.05°)</span> and the explicit <span class="dyn-hot">1 km WRF model</span> matched the afternoon heat within <strong>0.14 °C</strong>. At 15:30 WIB, satellite rain jumped to <strong>14.4 mm/h</strong> and Himawari-9 cloud tops plunged <strong>78.8 °C in 90 minutes</strong> (to −76.2 °C).</p>
    </div>
  </div>

  <div class="blk" style="margin-top:1.35rem;">
    <div>${createForecastUncertaintyChart(timelines)}</div>
    <div class="blk-side">
      <h3>Reading the forecast spread</h3>
      <p>Switch between WeatherNext 3's morning and midday initialization cycles to watch the <strong>10th to 90th percentile</strong> temperature fan tighten around the afternoon peak.</p>
      <div class="reading-box">
        <strong>An honest finding on rain nudging:</strong> In the <em>Updraft &amp; Rain Spread</em> tab, nudging WRF toward coarse ERA5 during the dry hours before 15:30 WIB (<code>PARDIG-LHN</code>) damped local mountain-valley convergence, cutting peak updrafts from <strong>30.9 down to 11.7 m/s</strong>. Free-running high-resolution convection performed better when pre-storm sunshine was the main driver.
      </div>
      <p class="fine">All 4 perturbed WRF inflow runs (Warm+Moist, Cool+Dry, East Inflow, West Inflow) are now plotted above: every single perturbation still triggers a 58 to 61 dBZ East Bandung thunderstorm (peak updrafts spanning <strong>18.5 to 31.5 m/s</strong> and localized rain <strong>100 to 132 mm/h</strong>), confirming the storm outbreak was a robust basin response rather than a lucky seed.</p>
    </div>
  </div>

  <div class="blk" style="margin-top:1.35rem;">
    <div>${createWeatherNext3EnsembleChart(openAdv)}</div>
    <div class="blk-side">
      <h3>What the AI forecast saw (and missed)</h3>
      <p>Compare how Google DeepMind's <strong>WeatherNext 3 (0.1°)</strong> evolved from its 07:00 WIB (00Z) run to its 13:00 WIB (06Z) update just 2.5 hours before touchdown.</p>
      <div class="reading-box">
        <strong>Strong solar heating &amp; late rain shift:</strong> All three AI cycles captured strong afternoon solar heating (~550 to 600 W/m²) and kept morning rain near zero, then raised afternoon rain probabilities from 15:00 to 18:00 WIB.
      </div>
      <div class="verdict-pill blue">
        <strong>Coarse-grid wind ceiling:</strong> Switch to the <b>10 m Wind</b> and <b>100 m Wind</b> tabs: even at its 90th percentile, a 0.1° (~11 km) AI grid caps Rancaekek surface winds near <b>5 to 8 km/h</b>, showing why downscaling into a 111 m → 25 m physics LES is essential to resolve a 150 m whirlwind.
      </div>
    </div>
  </div>
</section>

<!-- CHAPTER 4 -->
<section id="sec-zoom">
  <div class="chap-num">Section 4 · The Grid-Size Blind Spot</div>
  <h2>Zooming in 40×: why everyday forecasts cannot see a puting beliung</h2>
  <p class="chap-lead">
    Think of a weather model like a camera sensor: when one pixel is 1,000 meters wide, a 150-meter whirlwind funnel is blurred into the background.
    Click through the six grid sizes below to watch the rotating core come into focus.
  </p>
  <div class="blk">
    <div>${createZoomMicroscopeLab(timelines.resolution_cascade)}</div>
    <div class="blk-side">
      <h3>Like a spinning skater pulling their arms inward</h3>
      <p>When a grid cell shrinks from <strong>1,000 m down to 25 m</strong>, the fluid equations do not change. The model simply stops averaging the swirling wind across a full square kilometer.</p>
      <div class="reading-box">
        <strong>Watch the blueprint on the left:</strong> At 1,000 m and 333 m, the entire funnel sits inside a single blurry pixel. Once the grid reaches <strong>111 m, 37 m, and 25 m</strong>, six pixels span the eye. Resolved rotation jumps <strong>730×</strong> and peak wind climbs from 42 km/h to <strong>136 km/h</strong>.
      </div>
      <div class="verdict-pill blue">
        <strong>What this means for warnings:</strong> Standard operational weather models (5 to 10 km) can flag a stormy afternoon, but only sub-100 m physics models can resolve the funnel itself.
      </div>
    </div>
  </div>
</section>

<!-- CHAPTER 5 -->
<section id="sec-lab">
  <div class="chap-num">Section 5 · Cause and Effect</div>
  <h2>Volcanoes vs. Factories: which one drove the storm?</h2>
  <p class="chap-lead">
    Inside the 25 m vortex-core model, I ran the same thunderstorm under three setups: <strong>Real World (Volcanoes + Hot Factories)</strong>, <strong>No Factories (Cool Flooded Rice Paddies)</strong>, and <strong>No Volcanoes (Flat Control)</strong>.
  </p>
  <div class="blk">
    <div>${createCounterfactualLab(cm1CubeData, (st) => explorer.jumpToState(st))}</div>
    <div class="blk-side">
      <h3>The match and the fuel</h3>
      <div class="verdict-pill">
        <strong>1. Volcanoes were the match (required):</strong> Without the low-level wind boundary channeled by the volcanic bowl (grey dashed line), spin drops by <strong>−99.9%</strong> and winds never pass 18 km/h. No whirlwind forms.
      </div>
      <div class="verdict-pill blue">
        <strong>2. Hot factory roofs were the fuel:</strong> Keeping the volcanoes but replacing warm factory air with cool rice-paddy air (−2.5 °C) cuts peak spin by <strong>−55%</strong>, lowers peak winds from <strong>136 to 112 km/h</strong>, and eliminates all <strong>20 severe wind squares</strong> in the waffle grid.
      </div>
      <div class="caution">
        <strong>Method note:</strong> In the 111 m real-terrain WRF model, turning off the urban canopy changes how 10 m winds are diagnosed by formula. To avoid artifacts, I verified wind strength directly on lowest-model-level winds and ground-relative 25 m CM1 winds.
      </div>
    </div>
  </div>

  <div style="margin-top:1.25rem;">
    ${createWindImpactGauge()}
  </div>

  <div class="blk" style="margin-top:1.35rem;">
    <div>${createDiurnalNoFactoryChart(timelines)}</div>
    <div class="blk-side">
      <h3>What changes across a full 6.5-hour day?</h3>
      <p>An earlier 70-minute urban-removal test left pre-heated afternoon air already sitting in the valley. To capture the complete morning-to-afternoon heating cycle, I re-ran the full real-terrain cascade (<strong>1 km → 333 m → 111 m LES</strong>) from <strong>10:00 to 16:30 WIB</strong> with East Bandung's built-up urban and industrial footprint converted back to flooded rice paddies.</p>
      <div class="reading-box">
        <strong>Evaporation replaces dry roof heat (1 km):</strong> Wet rice paddies channel morning sunlight into evaporation (573 vs. 54 W/m²) rather than dry thermals (−66% HFX), keeping Rancaekek <strong>3.9 °C cooler</strong> at 15:00 WIB, trimming 1 km peak updraft by <strong>−17%</strong> and basin rain by <strong>−35%</strong>.
      </div>
      <div class="verdict-pill blue">
        <strong>Full-day 111 m LES verdict:</strong> Carrying that cooler air all the way down to 111 m cuts peak 10 m gusts by <strong>−54%</strong> (75 → 35 km/h), slashes strong cyclonic vortex cells by <strong>−83%</strong> (316 → 55), and removes <strong>100%</strong> of extreme rotating-updraft cores (4 → 0), while leaving a weak mountain-slope vortex intact.
      </div>
    </div>
  </div>

  <div style="margin-top:1.5rem;">
    <h3 style="margin:0 0 0.35rem;font-size:1.12rem;font-weight:700;color:#191918;">All-Scenario Storm-Core Tracks &amp; Valley Vortex Footprints (111 m WRF-LES vs. ITB Swath)</h3>
    <p class="chap-lead" style="margin-bottom:0.8rem;">
      Compare where every 111 m WRF experiment actually moved between <strong>15:20 and 16:00 WIB</strong> alongside the observed ITB ground damage corridor. Solid lines show full-domain storm-core trajectories (<code>CMAX ≥ 40 dBZ</code>); dashed lines mark counterfactual runs; translucent dots mark every simulated valley-floor clockwise vortex (<code>ζ ≤ −0.035 s⁻¹</code>, <code>h &lt; 800 m</code>).
    </p>
    <div class="blk">
      <div>${createPublicScenarioTrackMap(terrainData, adminData, wrfCubeInput, (scen, tMin) => {
        explorer.jumpToState({ mode: "wrf", scenario: scen, tMin, preset: "overview" });
        const target = document.getElementById("sec-cube");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      })}</div>
      <div class="blk-side">
        <h3>Two clear lessons on one map</h3>
        <div class="reading-box">
          <strong>1. Synoptic steering splits the runs:</strong> Free-running ERA5 (blue), Rice Paddies (olive dashed), and Flattened Volcanoes (purple dashed) all drift <strong>E/SE → W/NW</strong> under ERA5's 700 hPa SSE winds. Correcting steering in <strong>Obs-Guided</strong> (brown) brings the storm core parallel to ITB's <strong>NW → SE</strong> corridor with valley vortices clustering directly beside PT. Kahatex (<strong>0.62 km</strong>).
        </div>
        <div class="reading-box">
          <strong>2. Counterfactuals break corridor spin:</strong> Removing East Bandung's built-up urban heat (Rice Paddies) or halving the volcanic rim (Flattened Volcanoes) prevents intense clockwise vortices from locking onto Rancaekek's industrial belt.
        </div>
        <div class="verdict-pill blue">
          <strong>Interactive map:</strong> Hover any legend pill or track to isolate it, click <b>Focus PT. Kahatex (3.5×)</b> to inspect the industrial corridor up close, or click any simulated dot to jump the 3D Explorer directly to that minute.
        </div>
      </div>
    </div>
  </div>

  <div style="margin-top:1.35rem;">
    ${createPublicScenarioTimelineChart(wrfCubeInput, (scen, tMin) => {
      explorer.jumpToState({ mode: "wrf", scenario: scen, tMin, preset: "overview" });
      const target = document.getElementById("sec-cube");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    })}
  </div>

  <div style="margin-top:1.5rem;" id="sec-condition-lab">
    <h3 style="margin:0 0 0.35rem;font-size:1.12rem;font-weight:700;color:#191918;">Interactive Condition Lab: What Combination Triggers a <em>Puting Beliung</em>?</h3>
    <p class="chap-lead" style="margin-bottom:0.8rem;">
      Drag the four physical levers below (or snap directly to any completed WRF / CM1 experiment) to see how <strong>volcanic shear (the match)</strong>, <strong>urban roof heat (the fuel)</strong>, and <strong>pre-storm clear skies (the CAPE battery)</strong> multiply together to decide whether East Bandung gets an ordinary shower, a brief eddy, or an EF0 to EF1 funnel.
    </p>
    ${(() => {
      const lab = createConditionLab((st) => {
        explorer.jumpToState(st);
        const target = document.getElementById("sec-cube");
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      invalidation.then(() => lab.dispose && lab.dispose());
      return lab;
    })()}
  </div>
</section>

<!-- CHAPTER 6 -->
<section id="sec-proof">
  <div class="chap-num">Section 6 · Verification From Space</div>
  <h2>Checking the model against satellites and radar</h2>
  <p class="chap-lead">
    A simulation is only useful if it matches real observations. Step through the eight plates below (from 10-meter European space radar and Himawari-9 cloud tops to 37 m and 25 m funnel slices) to see how independent measurements line up with this reconstruction.
  </p>
  ${createForensicAtlas(plateUrls)}
</section>

<!-- CHAPTER 7: BMKG / BRIN / IPB / ITB PERSPECTIVES -->
<section id="sec-voices">
  <div class="chap-num">Section 7 · Comparing Scientific Perspectives</div>
  <h2>What BMKG, BRIN, IPB, and ITB observed vs. what my model shows</h2>
  <p class="chap-lead">
    Following the 21 February 2024 storm, researchers from BMKG, BRIN, IPB, and ITB each examined the event through different instruments: ground weather stations, geostationary satellites, Doppler radar, field building surveys, and 111 m WRF modeling.
    Rather than contradicting one another, most differences come down to observation scale and naming conventions. Filter by institution below to see where my weekend simulations align and where scale adds helpful nuance.
  </p>
  ${createInstitutionComparison()}
</section>

<!-- CHAPTER 7: TAKEAWAYS, GLOSSARY & TECHNICAL TABLE -->
<section id="sec-takeaways">
  <div class="chap-num">Summary · Lessons for Growing Tropical Cities</div>
  <h2>Three practical takeaways for Bandung and West Java</h2>
  <div class="takeaway-grid">
    <div class="takeaway-card">
      <h3>1. Urban heat islands do more than raise daily temperatures</h3>
      <p>Replacing cool, irrigated rice paddies (<em>sawah</em>) with dark asphalt and corrugated metal roofs inside a mountain basin adds shallow afternoon buoyancy. On the right day, that extra heat can upgrade an ordinary <em>puting beliung</em> into a roof-stripping windstorm.</p>
    </div>
    <div class="takeaway-card">
      <h3>2. AI forecasts and high-resolution physics complement each other</h3>
      <p>Google DeepMind's WeatherNext 3 (0.05°) predicted Rancaekek's afternoon heat pocket within 0.14 °C, while sub-100 m fluid models translated that heat into an explicit rotating funnel. Combining both points toward sharper local hazard planning.</p>
    </div>
    <div class="takeaway-card">
      <h3>3. Space radar maps wind damage through clouds</h3>
      <p>Even under wet-season cloud cover, 10 m Sentinel-1 radar pinpointed Rancaekek's disrupted industrial roofs 26 hours later, providing fast, objective ground truth where weather stations are sparse.</p>
    </div>
  </div>

  <details>
    <summary>Plain-English Glossary (20 key weather &amp; modeling terms · click to expand)</summary>
    <div class="glossary-grid">
      <div class="gloss-item"><strong>Puting Beliung</strong>The Indonesian term used by BMKG for a localized, fast-spinning convective whirlwind. Most last a few minutes; the 21 February 2024 Rancaekek event was unusually wide and intense.</div>
      <div class="gloss-item"><strong>Vortex &amp; Vortex Core</strong>A swirling column of air rotating around a low-pressure center, like water circling a drain. The narrow innermost ring (~150 m wide here) where winds peak is the vortex core.</div>
      <div class="gloss-item"><strong>Vorticity (ζ, in s⁻¹)</strong>How fast air spins like a pinwheel. In the Southern Hemisphere, cyclonic whirlwinds spin clockwise (negative ζ). Values above 0.05 s⁻¹ mark severe funnel-scale spin; the 25 m core reached 4.46 s⁻¹.</div>
      <div class="gloss-item"><strong>Updraft (W, in m/s)</strong>A fast rising column of warm, humid air inside a thunderstorm (up to 34 to 38 m/s here). Strong upward lift stretches spinning air near the ground like a figure skater pulling their arms in, accelerating rotation.</div>
      <div class="gloss-item"><strong>Updraft Helicity (UH, in m²/s²)</strong>A combined measure of how strongly air is both rising and spinning inside a storm column. High magnitudes (≥ 100 m²/s²) flag rotating updraft cores capable of spawning a ground funnel.</div>
      <div class="gloss-item"><strong>Cold Pool &amp; Gust Front (ΔT)</strong>A dense cushion of rain-cooled air (typically 2 to 6 °C cooler than surrounding air) that splashes down under heavy rain and spreads across the valley floor. Its leading edge is the gust front; when it undercuts warm inflow, the whirlwind dissipates.</div>
      <div class="gloss-item"><strong>Core Pressure Suction (Δp, in hPa)</strong>The sharp air-pressure drop inside a spinning funnel center. The 25 m core fell by −15.2 hPa (roughly like rising 135 m in an elevator in one second), pulling upward on corrugated roofs.</div>
      <div class="gloss-item"><strong>CAPE &amp; CIN (J/kg)</strong>CAPE is stored buoyancy energy waiting to lift warm, humid surface air skyward like a hot-air balloon (3,022 J/kg in Rancaekek). CIN is the invisible "lid" holding that air down; zero CIN meant storms could erupt easily.</div>
      <div class="gloss-item"><strong>Wind Shear (0 to 6 km)</strong>How much wind speed and direction change with altitude. Mid-latitude supercells rely on strong shear aloft (&gt; 20 m/s), whereas Rancaekek had almost none aloft (1.5 to 2.2 m/s) and relied on local mountain wind boundaries instead.</div>
      <div class="gloss-item"><strong>Coriolis Force (f)</strong>The gentle twist created by Earth's rotation. It is strong at mid-latitudes but roughly six times weaker near the Equator (6.95°S), and turns Southern Hemisphere low-pressure whirlwinds clockwise.</div>
      <div class="gloss-item"><strong>Heat Flux (HFX) &amp; Evaporation (LH)</strong>How afternoon sunlight splits at the ground (in W/m²). Dry roofs and roads turn sunlight into rising hot air (HFX, 303 W/m²), whereas flooded rice paddies spend that energy evaporating water (LH, 573 W/m²), keeping air cooler.</div>
      <div class="gloss-item"><strong>Cloud-Top Temp (Tb, in °C)</strong>The temperature at the very top of a storm cloud seen by infrared satellites like Himawari-9. Because air cools with height, a drop to −76.2 °C means the storm tower reached roughly 15 km altitude.</div>
      <div class="gloss-item"><strong>Radar Reflectivity (dBZ) &amp; Hook Echo</strong>How strongly weather radar echoes off raindrops and ice pellets. Readings above 50 to 60 dBZ mark intense precipitation cores; a curved "hook" pattern signals air curling into a rotating updraft.</div>
      <div class="gloss-item"><strong>Graupel</strong>Soft, rimed ice pellets formed inside strong freezing updrafts. Abundant graupel indicates vigorous vertical lift and fuels heavy downdrafts and rain-cooled cold pools.</div>
      <div class="gloss-item"><strong>Wall Cloud &amp; Rope-Out</strong>A lowered dark cloud collar beneath the main storm base where a funnel first develops and descends. As cool outflow cuts off warm air, the funnel thins into a leaning pale "rope" before lifting and fading away.</div>
      <div class="gloss-item"><strong>Large Eddy Simulation (LES)</strong>An ultra-fine 3D fluid model (111 m down to 25 m) that calculates swirling turbulent eddies directly instead of approximating them with coarse averages.</div>
      <div class="gloss-item"><strong>Counterfactual ("What-If") Run</strong>A controlled digital experiment where one surface feature (such as replacing built-up roofs with rice paddies or halving volcano height) is altered while keeping the background weather identical to test cause and effect.</div>
      <div class="gloss-item"><strong>Reanalysis (ERA5) &amp; Obs-Guided Run</strong>Reanalysis blends global observations with a physics model to rebuild past weather on a grid (ERA5 at 25 km). An Obs-Guided run adjusts known pre-storm model biases (like steering wind or premature cooling) using field observations.</div>
      <div class="gloss-item"><strong>EF0 / EF1 Wind-Damage Yardstick</strong>An international wind-engineering scale used here purely to translate wind speed into roof impact: EF0 (105 to 137 km/h) peels sheet metal; EF1 (138+ km/h) strips factory roofs and breaks frames.</div>
      <div class="gloss-item"><strong>SAR Backscatter (|ΔVV|) &amp; NDVI</strong>Sentinel-1 space radar (SAR) detects disrupted metal roofs through clouds via microwave echo shifts (|ΔVV|), while Sentinel-2 NDVI measures vegetation greenness to separate flooded rice paddies from built-up areas.</div>
    </div>
  </details>

  <details>
    <summary>Full Technical Simulation Table &amp; Open Code (WRF v4.8.1 &amp; CM1 cm1r22.0)</summary>
    <div class="ed-card" style="margin-top:0.6rem;">
      <table class="ev">
        <thead>
          <tr>
            <th>Model / Experiment</th>
            <th>Grid Size</th>
            <th>Peak Spin |ζ| (s⁻¹)</th>
            <th>Peak Wind (km/h · m/s)</th>
            <th>Suction Δp (hPa)</th>
            <th>Peak Updraft (m/s)</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>WRF d03 (City-Scale NWP)</td><td>1,000 m</td><td>0.0061</td><td>42 km/h (11.8)</td><td>−0.15</td><td>30.8</td></tr>
          <tr><td>WRF d04 (Sub-km + 30 m DEM)</td><td>333 m</td><td>0.0255</td><td>68 km/h (18.8)</td><td>−0.30</td><td>29.2</td></tr>
          <tr><td>WRF d05 (Bandung Basin 3D LES)</td><td>111 m</td><td>0.1344</td><td>75 km/h (20.8)</td><td>−0.50</td><td>34.2</td></tr>
          <tr><td>WRF d05 Obs-Guided (NW → SE Kahatex)</td><td>111 m</td><td>0.0879 (cyc)</td><td>60 km/h (16.8)</td><td>−0.46</td><td>37.8</td></tr>
          <tr><td>WRF d05 Full-Day NO-FACTORY (6.5 h)</td><td>111 m</td><td>0.0942 (−30%)</td><td>35 km/h (9.6 · −54%)</td><td>−0.22</td><td>21.2 (−38%)</td></tr>
          <tr><td>WRF d06 (6th-Nest Real Terrain)</td><td>37 m</td><td>0.1912</td><td>62 km/h (17.2)</td><td>−0.88</td><td>19.9</td></tr>
          <tr><td>CM1 50 m (Core Microscope)</td><td>50 m</td><td>0.2689</td><td>60 km/h (16.7)</td><td>−3.03</td><td>23.1</td></tr>
          <tr class="hl"><td>CM1 25 m CTRL (Real Urban + Volcanoes)</td><td>25 m</td><td>4.4579</td><td>136 km/h (37.8 · EF0/EF1)</td><td>−15.23</td><td>34.8</td></tr>
          <tr><td>CM1 25 m Translating (15 km/h NW → SE)</td><td>25 m</td><td>3.7436</td><td>125 km/h (NE +31 km/h)</td><td>−11.35</td><td>33.5</td></tr>
          <tr><td>CM1 25 m COOL-SAWAH (No Urban Heat)</td><td>25 m</td><td>2.0138 (−55%)</td><td>112 km/h (31.1 · EF0)</td><td>−11.69</td><td>27.0</td></tr>
          <tr><td>CM1 NO-BOUNDARY (No Volcanoes)</td><td>100 m</td><td>0.0028 (Null)</td><td>18 km/h (5.1)</td><td>−1.39</td><td>18.7</td></tr>
        </tbody>
      </table>
      <p class="fine" style="margin-top:0.7rem;">Every open dataset fetch script, WPS/WRF/CM1 namelist, executed notebook (01 to 09), the end-to-end <a href="https://github.com/bennyistanto/ai2les-rancaekek/blob/main/docs/simulation-workflow-and-wrf-guide.md" target="_blank" rel="noopener">Simulation Workflow &amp; WRF Guide</a>, and the full technical report (<a href="https://github.com/bennyistanto/ai2les-rancaekek/blob/main/docs/rancaekek-puting-beliung-report.md" target="_blank" rel="noopener"><code>docs/rancaekek-puting-beliung-report.md</code></a>) are archived in <a href="https://github.com/bennyistanto/ai2les-rancaekek" target="_blank" rel="noopener">github.com/bennyistanto/ai2les-rancaekek</a>.</p>
    </div>
  </details>

  <details class="faq-drawer">
    <summary>Frequently Asked Questions (FAQ)</summary>
    <div class="faq-list">
      <details class="faq-item">
        <summary>Why call this a <em>puting beliung</em> instead of a tornado?</summary>
        <p>In Indonesia, <em>puting beliung</em> is the standard term used by BMKG and local residents for compact, short-lived, non-supercell rotating windstorms. I keep <em>puting beliung</em> as the primary term here and use <b>EF0 to EF1</b> strictly as an international wind-damage yardstick (~105 to 138 km/h corrugated-roof failure), rather than claiming a mid-latitude Great Plains supercell.</p>
      </details>
      <details class="faq-item">
        <summary>Why does the free-running simulation drift west of PT. Kahatex, and what is the Obs-Guided scenario?</summary>
        <p>Both global 2024 datasets (ERA5 and NOAA GFS 0.25°) had SE → NW mid-level steering winds over Bandung at 16:00 WIB, and the unassisted WRF run also triggered an early shower that cooled PT. Kahatex before 15:30 WIB. As a result, the free-running baseline drifts ESE → WNW roughly 2 to 4 km west of the factory. The <b>Obs-Guided (NW → SE)</b> scenario transparently corrects those two biases (adjusting 1.5 to 5.5 km steering to match ITB's observed NW → SE track and restoring clear-sky pre-15:30 valley warmth), locking the vortex core within <b>0.88 km</b> of PT. Kahatex along the observed swath.</p>
      </details>
      <details class="faq-item">
        <summary>Why drive WRF with 25 km ERA5 instead of 5.5 km WeatherNext 3 or 10 km UKMO?</summary>
        <p>WRF's 3D physics engine needs full multi-level atmospheric fields plus 3D soil moisture and soil temperature to initialize cleanly. WeatherNext 3 (0.05°) and UKMO historical archives provide surface and selected upper fields (great for benchmarking heat, clouds, and forecast spread), while ARCO-ERA5 is the only open 2024 archive with the complete 3D atmosphere and soil state required to launch WRF.</p>
      </details>
      <details class="faq-item">
        <summary>Is the 3D funnel drawn to exact real-world size?</summary>
        <p>No. Across a 20 km valley view, a real ~150 m ground funnel would be only a couple of screen pixels wide. Its visual diameter in the 3D cube is scaled up so you can inspect its rotation, tilt, and path clearly. Every number in the summary cards, inspector panel, and charts comes directly from the raw WRF and CM1 grids.</p>
      </details>
      <details class="faq-item">
        <summary>Why did BMKG's Jatinangor weather station only record 36.8 km/h if factory roofs failed?</summary>
        <p>The destructive wind core was only ~150 m wide. Just as a 1 km weather model averages peak gusts down to 42 km/h while a 25 m grid resolves 125 to 136 km/h inside the funnel wall, a ground weather station sitting outside that narrow swath naturally measures much gentler inflow winds.</p>
      </details>
      <details class="faq-item">
        <summary>Why do two top summary cards stay fixed when I switch the Active Scenario?</summary>
        <p>The four cards tagged <b>Live · Sim</b> update dynamically to match whichever experiment you pick (Real World, Obs-Guided, No Factories, or Flatter Volcanoes). The two cards tagged <b>Observed · Fixed</b> (Himawari-9 −76.2 °C cloud top and Sentinel-1 21.6% roof disruption) are real measurements taken from orbit on 21 to 22 February 2024, so they remain unchanged across hypothetical "what-if" runs.</p>
      </details>
      <details class="faq-item">
        <summary>Is this an official weather report, and can I reproduce the runs?</summary>
        <p>This is an experimental personal weekend project built for open scientific exploration, not an official BMKG advisory or structural engineering assessment. Every data fetcher, tuned WRF v4.8.1 and CM1 configuration, 9 executed notebooks, and the <a href="https://github.com/bennyistanto/ai2les-rancaekek/blob/main/docs/simulation-workflow-and-wrf-guide.md" target="_blank" rel="noopener">Simulation Workflow &amp; WRF Guide</a> are openly archived in the GitHub repository.</p>
      </details>
    </div>
  </details>
</section>

</div>
