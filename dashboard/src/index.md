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
} from "./components/d3Charts.js";

const terrainData = await FileAttachment("data/basin_terrain.json").json();
const wrfCubeData = await FileAttachment("data/wrf_d05_cube.json").json();
const cm1CubeData = await FileAttachment("data/cm1_25m_cube.json").json();
const timelines   = await FileAttachment("data/timelines.json").json();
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
    <a href="#sec-proof">6 · Proof From Space</a>
    <a href="#sec-voices">7 · BMKG, BRIN, IPB &amp; ITB</a>
  </p>
</header>

<div class="caution disclaimer-banner">
  <strong>Experimental weekend project:</strong> This explorer was put together casually on weekends to study how local terrain, urban heat, and open weather models interact. Real weather is far more complex than any desktop simulation, so parts of this reconstruction are simplified and may not be 100% accurate. Please treat it as an open learning experiment rather than an official weather report or BMKG advisory.
</div>

<div class="answer-strip">
  <div class="tile">
    <div class="tile-kicker">Simulated Peak Wind</div>
    <div class="tile-val hot">136 km/h</div>
    <div class="tile-lbl">Reaches the <b>EF0 to EF1 damage boundary</b> in the 25 m core model, strong enough to peel metal factory roofs. Without urban heat, peak wind drops to 112 km/h.</div>
  </div>
  <div class="tile">
    <div class="tile-kicker">Simulated Ground Track</div>
    <div class="tile-val cyc">6.9 km</div>
    <div class="tile-lbl">Mature touchdown path across East Bandung from <b>15:30 to 15:50 WIB</b> in the 111 m model (11.9 km including early mountain-slope descent), with a ~150 m funnel core.</div>
  </div>
  <div class="tile">
    <div class="tile-kicker">Cloud-Top Plunge</div>
    <div class="tile-val">−76.2 °C</div>
    <div class="tile-lbl">Himawari-9 satellite watched cloud tops cool <b>78.8 °C in 90 minutes</b>, towering roughly 15 km high (higher than commercial jet cruising altitude).</div>
  </div>
  <div class="tile">
    <div class="tile-kicker">Core Suction Drop</div>
    <div class="tile-val hot">−15.2 hPa</div>
    <div class="tile-lbl">Air-pressure drop inside the 25 m core, roughly equal to shooting up <b>135 meters in an elevator in one second</b>, pulling roof panels upward.</div>
  </div>
  <div class="tile">
    <div class="tile-kicker">Two Local Drivers</div>
    <div class="tile-val">Match + Fuel</div>
    <div class="tile-lbl"><b>Volcanoes were the match</b> (required to start ground spin). <b>Hot factory roofs were the fuel</b> (boosting peak gusts and lasting 7.4× longer).</div>
  </div>
  <div class="tile">
    <div class="tile-kicker">Verified From Orbit</div>
    <div class="tile-val cyc">1 in 5 roofs</div>
    <div class="tile-lbl">Europe's 10 m Sentinel-1 radar passed 26 hours later and detected backscatter disruption across <b>21.6%</b> of Rancaekek's industrial pixels (26,290 cells).</div>
  </div>
</div>

<details class="track-note-banner">
  <summary>
    <span class="tn-title">Transparent model audit: Simulated track vs. Observed ITB swath</span>
    <span class="tn-cue">Click to show / hide</span>
  </summary>
  <div class="tn-body">
    Starting a 3D WRF simulation requires a complete vertical column (~37 pressure levels + 4 soil layers), making <b>25 km ERA5</b> the only complete open historical dataset for February 2024 (<b>WeatherNext 3 0.05°</b> and historical <b>UKMO 10 km</b> only expose surface or limited fields). On the 3D terrain below, the <b>yellow corridor</b> shows <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB's real field damage swath</a> (<b>NW → SE</b> from Sayang across PT. Kahatex to Borma Rancaekek), while the <b>red track</b> shows the free-running 111 m WRF core. Both align on the exact same WNW–ESE valley axis (within 4°), but because mid-level 700 hPa winds blew SE → NW in <b>both ECMWF ERA5 (5.9 m/s) and independent NOAA GFS 0.25° (2.9 m/s toward 326°)</b> while low-level 850 hPa valley inflow blew eastward, the free-running storm drifted <b>ESE → WNW</b> roughly 2 to 4 km west of PT. Kahatex (with weaker secondary vortices within 1 km). A follow-up <b>Thompson microphysics (mp_physics = 8)</b> sensitivity test also drifted westward with a milder cold pool (−5.0 vs. −6.3 °C) and passed farther south (8.1 km vs. Morrison's 3.0 km), confirming the Morrison baseline as the closer match. Read the 3D cube as an honest physical mechanism test rather than a street-corner GPS replay.
  </div>
</details>

<div id="sec-cube"></div>

```js
const explorer = createVortexCubeExplorer(terrainData, wrfCubeData, cm1CubeData, adminData, terrainTexUrls);
invalidation.then(() => explorer.dispose && explorer.dispose());
display(explorer);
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
    <div>${createVolcanicBowlSection(terrainData)}</div>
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
</section>

<!-- CHAPTER 6 -->
<section id="sec-proof">
  <div class="chap-num">Section 6 · Verification From Space</div>
  <h2>Checking the model against satellites and radar</h2>
  <p class="chap-lead">
    A simulation is only useful if it matches real observations. Step through the six plates below (from 10-meter European space radar to 3D funnel slices) to see how independent measurements line up with this reconstruction.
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
    <summary>Plain-English Glossary (click to expand key weather terms)</summary>
    <div class="glossary-grid">
      <div class="gloss-item"><strong>Puting Beliung</strong>The Indonesian term used by BMKG for a localized, fast-spinning convective whirlwind. Most last a few minutes; the 21 February 2024 Rancaekek event was unusually wide and intense.</div>
      <div class="gloss-item"><strong>Vorticity (ζ, in s⁻¹)</strong>How fast air spins like a pinwheel. In the Southern Hemisphere, cyclonic whirlwinds spin clockwise (negative ζ). Values above 0.05 s⁻¹ mark severe funnel-scale spin; the 25 m core reached 4.46 s⁻¹.</div>
      <div class="gloss-item"><strong>CAPE (J/kg)</strong>Stored buoyancy energy waiting to lift warm, humid surface air skyward like a hot-air balloon. Above 2,500 J/kg is very unstable; Rancaekek reached 3,022 J/kg.</div>
      <div class="gloss-item"><strong>Large Eddy Simulation (LES)</strong>An ultra-fine 3D fluid model (111 m down to 25 m) that calculates swirling turbulent eddies directly instead of approximating them with coarse averages.</div>
      <div class="gloss-item"><strong>EF0 / EF1 Wind-Damage Yardstick</strong>An international wind-engineering scale used here purely to translate wind speed into roof impact: EF0 (105 to 137 km/h) peels sheet metal; EF1 (138+ km/h) strips factory roofs and breaks frames.</div>
      <div class="gloss-item"><strong>SAR Backscatter (|ΔVV|)</strong>Space radar bounces microwaves off buildings. When strong winds peel open corrugated metal roofs, the radar echo shifts sharply even through solid clouds.</div>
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
          <tr><td>WRF d05 Full-Day NO-FACTORY (6.5 h)</td><td>111 m</td><td>0.0942 (−30%)</td><td>35 km/h (9.6 · −54%)</td><td>−0.22</td><td>21.2 (−38%)</td></tr>
          <tr><td>WRF d06 (6th-Nest Real Terrain)</td><td>37 m</td><td>0.1912</td><td>62 km/h (17.2)</td><td>−0.88</td><td>19.9</td></tr>
          <tr><td>CM1 50 m (Core Microscope)</td><td>50 m</td><td>0.2689</td><td>60 km/h (16.7)</td><td>−3.03</td><td>23.1</td></tr>
          <tr class="hl"><td>CM1 25 m CTRL (Real Urban + Volcanoes)</td><td>25 m</td><td>4.4579</td><td>136 km/h (37.8 · EF0/EF1)</td><td>−15.23</td><td>34.8</td></tr>
          <tr><td>CM1 25 m COOL-SAWAH (No Urban Heat)</td><td>25 m</td><td>2.0138 (−55%)</td><td>112 km/h (31.1 · EF0)</td><td>−11.69</td><td>27.0</td></tr>
          <tr><td>CM1 NO-BOUNDARY (No Volcanoes)</td><td>100 m</td><td>0.0028 (Null)</td><td>18 km/h (5.1)</td><td>−1.39</td><td>18.7</td></tr>
        </tbody>
      </table>
      <p class="fine" style="margin-top:0.7rem;">Every open dataset fetch script, WPS/WRF/CM1 namelist, executed notebook (01 to 09), and the full technical report (<code>docs/rancaekek-puting-beliung-report.md</code>) is archived in <a href="https://github.com/bennyistanto/ai2les-rancaekek" target="_blank" rel="noopener">github.com/bennyistanto/ai2les-rancaekek</a>.</p>
    </div>
  </details>
</section>

</div>
