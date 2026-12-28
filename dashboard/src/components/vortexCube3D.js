import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as d3 from "d3";

const LU_COLORS = {
  13: [0.68, 0.28, 0.23], // Terracotta red: corrugated metal factories along Jalan Raya Rancaekek
  12: [0.54, 0.62, 0.32], // Olive green: irrigated rice paddies (sawah)
  2:  [0.17, 0.36, 0.22], // Deep tropical pine: volcanic slopes
  7:  [0.31, 0.45, 0.30], // Shrubland
  10: [0.45, 0.56, 0.34], // Grassland
  21: [0.20, 0.43, 0.62], // Water
};

const STORY_STEPS = [
  {
    id: "forming",
    num: "1",
    label: "15:12 WIB · Forming (Clear to Clouds)",
    mode: "wrf",
    scenario: "ctrl",
    tMin: 6,
    preset: "overview",
    note: "<b>Stage 1, Forming (15:12 WIB):</b> Bright afternoon sunlight heats East Bandung. Early cumulus clouds bud over Mt. Manglayang, while the valley floor stays clear with <em>no funnel yet</em>.",
  },
  {
    id: "touchdown",
    num: "2",
    label: "15:44 WIB · Mature Touchdown",
    mode: "wrf",
    scenario: "ctrl",
    tMin: 38,
    preset: "eye",
    note: "<b>Stage 3, Mature puting beliung over Rancaekek (15:44 WIB):</b> Just like the eyewitness footage, a low slate-grey cloud deck veils the hills in rain mist while a swaying charcoal-grey column touches down along the red factory corridor with orbiting roofing debris and an expanding blue cold pool.",
  },
  {
    id: "eye",
    num: "3",
    label: "25 m Core · Peak Gusts (Min 13)",
    mode: "cm1",
    scenario: "ctrl",
    tMin: 13,
    preset: "inside",
    note: "<b>Stage 3, Inside the 25 m vortex core (Minute 13):</b> A lowered dark wall cloud feeds a broad, ragged charcoal-grey funnel reaching <b>136 km/h (EF0 to EF1 damage range)</b> and <b>−15.2 hPa</b> suction, ringed by a pale ground mist skirt and tumbling roofing sheets.",
  },
  {
    id: "dissipate",
    num: "4",
    label: "Min 20 · Rope-Out & Dissipating",
    mode: "cm1",
    scenario: "ctrl",
    tMin: 20,
    preset: "eye",
    note: "<b>Stage 4, Roping out and dissipating (Minute 20):</b> Rain-cooled outflow (−5.4 °C cold pool painted blue on the floor) undercuts the warm inflow. The dark column thins into a pale leaning rope, lifts off the ground, and fades into misty rain.",
  },
];

function formatCm1Time(tMin) {
  const totalSec = Math.round(tMin * 60);
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return ss === 0 ? `Minute ${mm}` : `Min ${mm}:${String(ss).padStart(2, "0")}`;
}

function formatWrfClock(tStr) {
  const parts = tStr.split(":").map(Number);
  const hh = parts[0] || 0, mm = parts[1] || 0, ss = parts[2];
  const wibH = String((hh + 7) % 24).padStart(2, "0");
  const mStr = String(mm).padStart(2, "0");
  if (typeof ss === "number" && !Number.isNaN(ss)) {
    const sStr = String(ss).padStart(2, "0");
    return { wib: `${wibH}:${mStr}:${sStr} WIB`, utc: `${tStr} UTC` };
  }
  return { wib: `${wibH}:${mStr} WIB`, utc: `${tStr} UTC` };
}

function sampleGrid(grid, uNorm, vNorm) {
  if (!grid || !grid.length) return 0;
  const ny = grid.length, nx = grid[0].length;
  const gx = Math.max(0, Math.min(nx - 1.001, uNorm * (nx - 1)));
  const gy = Math.max(0, Math.min(ny - 1.001, vNorm * (ny - 1)));
  const i0 = Math.floor(gx), j0 = Math.floor(gy);
  const fx = gx - i0, fy = gy - j0;
  const a = grid[j0][i0] * (1 - fx) + grid[j0][i0 + 1] * fx;
  const b = grid[j0 + 1][i0] * (1 - fx) + grid[j0 + 1][i0 + 1] * fx;
  return a * (1 - fy) + b * fy;
}

// Shared, 100% scenario-agnostic, full-hour continuous 3D storm-core tracker.
// Reads true full-domain 2D WRF composite reflectivity CMAX (>= 40 dBZ) centroids (`core_xy`) when present
// (free of 40-particle rendering truncation), falling back to `rain_3d` only if absent. Single source of truth for 3D & 2D.
export function computeWrfTrackPoints(frames, wrfDtMin = 0.25) {
  const n = frames.length;
  if (!n) return [];

  const hasCoreXY = frames.some(f => Array.isArray(f.core_xy) && f.core_xy.length === 2);
  let pts = new Array(n).fill(null);

  if (hasCoreXY) {
    for (let i = 0; i < n; i++) {
      const c = frames[i].core_xy;
      if (Array.isArray(c) && c.length === 2 && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
        pts[i] = { x: c[0], y: c[1], strength: Math.max(0.015, frames[i].max_cyc || 0) };
      }
    }
  } else {
    const minToIdx = (m) => Math.max(0, Math.min(n - 1, Math.round(m / wrfDtMin)));
    const cellCentroid = (f, cx, cy, maxR) => {
      const r = (f.rain_3d || []).filter(p => p[3] >= 1.2 && (cx === null || Math.hypot(p[0] - cx, p[1] - cy) <= maxR));
      if (!r.length) return null;
      const sorted = [...r].sort((a, b) => b[3] - a[3]);
      const top = sorted[0];
      const cl = sorted.filter(p => Math.hypot(p[0] - top[0], p[1] - top[1]) <= 4.5);
      let sx = 0, sy = 0, sw = 0, mass = 0;
      for (const p of cl) { const w = p[3] * p[3]; sx += p[0] * w; sy += p[1] * w; sw += w; mass += p[3]; }
      return { x: sx / sw, y: sy / sw, mass, strength: Math.max(0.02, f.max_cyc || 0) };
    };
    const iStart = minToIdx(19), iEnd = minToIdx(44);
    let pIdx = minToIdx(28), bestM = -1;
    for (let i = iStart; i <= iEnd; i++) {
      const c = cellCentroid(frames[i], null, null, 99);
      if (c && c.mass > bestM) { bestM = c.mass; pIdx = i; }
    }
    pts[pIdx] = cellCentroid(frames[pIdx], null, null, 99) || { x: 0, y: 0, mass: 0, strength: frames[pIdx]?.max_cyc || 0.02 };
    const stepR = 2.5 * Math.sqrt(wrfDtMin / 0.25);
    let last = pts[pIdx];
    for (let i = pIdx - 1; i >= 0; i--) { const h = cellCentroid(frames[i], last.x, last.y, stepR); if (h) { pts[i] = h; last = h; } }
    last = pts[pIdx];
    for (let i = pIdx + 1; i < n; i++) { const h = cellCentroid(frames[i], last.x, last.y, stepR); if (h) { pts[i] = h; last = h; } }
  }

  const validIdx = [];
  for (let i = 0; i < n; i++) if (pts[i]) validIdx.push(i);
  const firstIdx = validIdx[0] ?? 0;
  const lastIdx = validIdx[validIdx.length - 1] ?? (n - 1);

  const xs = new Array(n), ys = new Array(n);
  for (let i = 0; i < n; i++) {
    if (pts[i]) {
      xs[i] = pts[i].x; ys[i] = pts[i].y;
    } else if (i < firstIdx) {
      xs[i] = pts[firstIdx].x; ys[i] = pts[firstIdx].y;
    } else if (i > lastIdx) {
      xs[i] = pts[lastIdx].x; ys[i] = pts[lastIdx].y;
    } else {
      let a = firstIdx, b = lastIdx;
      for (const k of validIdx) { if (k < i) a = k; else { b = k; break; } }
      const t = (i - a) / (b - a);
      xs[i] = pts[a].x * (1 - t) + pts[b].x * t;
      ys[i] = pts[a].y * (1 - t) + pts[b].y * t;
    }
  }

  // Gentle smoothing (24 passes at 15 s for full-domain CMAX, 64 for fallback)
  const smoothPasses = hasCoreXY
    ? Math.max(2, Math.round(24 * (0.25 / wrfDtMin)))
    : Math.max(6, Math.round(64 * (0.25 / wrfDtMin)));
  let sxs = [...xs], sys = [...ys];
  for (let pass = 0; pass < smoothPasses; pass++) {
    const nxs = [...sxs], nys = [...sys];
    for (let i = 1; i < n - 1; i++) {
      nxs[i] = 0.25 * sxs[i - 1] + 0.5 * sxs[i] + 0.25 * sxs[i + 1];
      nys[i] = 0.25 * sys[i - 1] + 0.5 * sys[i] + 0.25 * sys[i + 1];
    }
    sxs = nxs; sys = nys;
  }

  return frames.map((f, i) => ({
    idx: i,
    tMin: i * wrfDtMin,
    x: sxs[i],
    y: sys[i],
    active: i >= firstIdx && i <= lastIdx,
    firstIdx,
    lastIdx,
    strength: Math.max(0.015, f.max_cyc || 0),
  }));
}

export function createVortexCubeExplorer(terrainData, wrfInput, cm1CubeData, adminData = null, terrainTexUrls = null, options = {}) {
  const screen = document.createElement("div");
  screen.className = "screen";

  // Support both combined legacy wrfCubeData and per-scenario lazy-loaded 15 s files
  const wrfScenarioUrls = wrfInput?.urls || {};
  const wrfCustomLabels = { ...(wrfInput?.labels || {}), ...(options?.labels || {}) };
  const wrfCubeData = wrfInput?.scenarios
    ? wrfInput
    : {
        dt_sec: wrfInput?.initial?.dt_sec || 15,
        times: wrfInput?.initial?.times || [],
        scenarios: { [wrfInput?.initial?.scenario || "ctrl"]: wrfInput?.initial?.frames || [] },
      };
  const wrfScenarioOrder = wrfInput?.order || (Object.keys(wrfScenarioUrls).length ? Object.keys(wrfScenarioUrls) : Object.keys(wrfCubeData.scenarios));
  const guidedScenarios = new Set(["obs_guided", ...(options?.guidedScenarios || [])]);
  const trackConfigs = options?.trackConfigs || {};
  const wrfDtMin = (wrfCubeData.dt_sec || (wrfCubeData.times.length > 100 ? 15 : 120)) / 60.0;
  const cm1DtMin = (cm1CubeData.dt_sec || (cm1CubeData.times_min.length > 50 ? 15 : 60)) / 60.0;
  const wrfMinToIdx = (m) => Math.max(0, Math.min(wrfCubeData.times.length - 1, Math.round(m / wrfDtMin)));
  const cm1MinToIdx = (m) => Math.max(0, Math.min(cm1CubeData.times_min.length - 1, Math.round(m / cm1DtMin)));

  let mode = "wrf";
  let wrfScenario = options?.defaultScenario || Object.keys(wrfCubeData.scenarios)[0] || "ctrl";
  let cm1Scenario = "ctrl";
  let frameIdx = wrfMinToIdx(38); // 15:44:00 WIB
  let playing = false;
  let speed = 1.0;
  let showVort = true;
  let showClouds = true;
  let showEnv = true;
  let showParticles = true;
  let showAdmin = true;
  let showCubeFrame = true;
  let activeTour = "touchdown";
  const pendingLoads = new Map();
  let scenarioReqSeq = 0;

  // =========================================================================
  // 1. GUIDED 4-STAGE LIFECYCLE TOUR BAR
  // =========================================================================
  const tourBar = document.createElement("div");
  tourBar.className = "story-tour";
  tourBar.innerHTML = `
    <span class="story-tour-label">Lifecycle Tour:</span>
    ${STORY_STEPS.map(s => `
      <button class="tour-btn" data-tour="${s.id}" aria-pressed="${s.id === activeTour ? "true" : "false"}">
        <span class="num-dot">${s.num}</span>${s.label}
      </button>
    `).join("")}
  `;
  screen.appendChild(tourBar);

  // =========================================================================
  // 2. TOP MANUAL CONTROLS BAR
  // =========================================================================
  const topBar = document.createElement("div");
  topBar.className = "screen-top";
  topBar.innerHTML = `
    <div class="ctl-group">
      <span class="ctl-label">
        Zoom Level
        <button type="button" class="info-btn" popovertarget="info-scale" title="About zoom levels">i</button>
      </span>
      <div class="seg" role="group" aria-label="Zoom level">
        <button id="btn-mode-wrf" aria-pressed="true">Whole Valley · 111 m</button>
        <button id="btn-mode-cm1" aria-pressed="false">Vortex Core · 25 m</button>
      </div>
    </div>
    <div class="ctl-group">
      <label class="ctl-label" for="sel-scenario">
        What-If Experiment
        <button type="button" class="info-btn" popovertarget="info-scenario" title="About what-if experiments">i</button>
      </label>
      <select id="sel-scenario" class="ctl-select"></select>
    </div>
    <div class="ctl-group">
      <span class="ctl-label">
        Atmosphere Layers
        <button type="button" class="info-btn" popovertarget="info-layers" title="How to read 3D layers">i</button>
      </span>
      <div class="layer-checks">
        <label><input type="checkbox" id="chk-vort" checked /> Whirlwind &amp; Debris</label>
        <label><input type="checkbox" id="chk-cld" checked /> Clouds &amp; Rain</label>
        <label><input type="checkbox" id="chk-env" checked /> Cold Pool on Ground</label>
        <label><input type="checkbox" id="chk-part" checked /> Wind Flow</label>
        <label><input type="checkbox" id="chk-admin" checked /> Boundaries &amp; POIs</label>
        <label><input type="checkbox" id="chk-box" checked /> Cube Box</label>
      </div>
    </div>
  `;
  screen.appendChild(topBar);

  // =========================================================================
  // 3. TIMELINE SCRUBBER BAR
  // =========================================================================
  const whenBar = document.createElement("div");
  whenBar.className = "screen-when";
  whenBar.innerHTML = `
    <div id="lbl-time" class="time-readout">15:44 WIB <small>08:44 UTC</small></div>
    <div class="steps" role="group" aria-label="Timeline step controls">
      <button id="btn-prev" title="Previous step">‹</button>
      <button id="btn-play" title="Play / Pause full lifecycle" style="min-width:4.8rem;">▶ Play</button>
      <button id="btn-next" title="Next step">›</button>
    </div>
    <input id="rng-time" class="hairline" type="range" min="0" max="30" step="1" value="19" aria-label="Timeline scrubber" />
    <div class="seg" role="group" aria-label="Playback speed">
      <button data-spd="0.5" aria-pressed="false">0.5×</button>
      <button data-spd="1" aria-pressed="true">1×</button>
      <button data-spd="2" aria-pressed="false">2×</button>
    </div>
  `;
  screen.appendChild(whenBar);

  // =========================================================================
  // 4. SPLIT VIEWPORT + INSPECTOR ASIDE
  // =========================================================================
  const body = document.createElement("div");
  body.className = "screen-body";

  const stage = document.createElement("div");
  stage.className = "cube-stage";

  // Dynamic North Arrow Compass HUD (top-left, rotates live with camera azimuth; click to face North)
  const compassHud = document.createElement("button");
  compassHud.type = "button";
  compassHud.className = "compass-hud";
  compassHud.title = "Dynamic North Arrow (click to align camera facing North)";
  compassHud.innerHTML = `
    <svg class="compass-dial" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="#faf9f5" stroke="#c3c2b7" stroke-width="1.3"/>
      <g id="compass-rose" transform="rotate(0 32 32)">
        <line x1="32" y1="6" x2="32" y2="10" stroke="#a2431a" stroke-width="1.5"/>
        <line x1="32" y1="54" x2="32" y2="58" stroke="#898781" stroke-width="1.2"/>
        <line x1="6" y1="32" x2="10" y2="32" stroke="#898781" stroke-width="1.2"/>
        <line x1="54" y1="32" x2="58" y2="32" stroke="#898781" stroke-width="1.2"/>
        <text x="32" y="18.5" text-anchor="middle" font-size="9.5" font-weight="800" fill="#a2431a">N</text>
        <text x="50" y="35.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="#52514e">E</text>
        <text x="32" y="51.5" text-anchor="middle" font-size="7.5" font-weight="700" fill="#52514e">S</text>
        <text x="14" y="35.2" text-anchor="middle" font-size="7.5" font-weight="700" fill="#52514e">W</text>
        <polygon points="32,20 36.2,32 32,29.5 27.8,32" fill="#a2431a"/>
        <polygon points="32,44 36.2,32 32,34.5 27.8,32" fill="#334155"/>
        <circle cx="32" cy="32" r="2.2" fill="#ffffff" stroke="#191918" stroke-width="1.1"/>
      </g>
    </svg>
    <span id="compass-bearing" class="compass-bearing">N · 0°</span>
  `;

  const navBtns = document.createElement("div");
  navBtns.className = "cube-nav-btns";
  navBtns.innerHTML = `
    <div class="cube-btn-row">
      <button id="btn-zoom-in" title="Zoom In">＋ Zoom In</button>
      <button id="btn-zoom-out" title="Zoom Out">− Zoom Out</button>
      <button id="btn-cam-reset" title="Reset Camera & Axes">↺ Reset</button>
    </div>
    <div class="cube-btn-row">
      <button data-cam="inside" class="primary-cam" title="Fly inside the atmospheric cube">Enter Inside Cube</button>
      <button data-cam="eye" title="Close-up on active tornado">Follow Storm</button>
      <button data-cam="overview" title="Full 3/4 view">Overview</button>
      <button data-cam="top" title="Top-down view">Top</button>
      <button data-cam="side" title="Side vertical slice">Side</button>
    </div>
  `;

  const legendCard = document.createElement("div");
  legendCard.className = "cube-legend-card";
  legendCard.innerHTML = `
    <div class="hud-card-head">
      <span>Legend</span>
      <button type="button" id="btn-toggle-leg" title="Show or hide legend">Hide</button>
    </div>
    <div id="leg-body"></div>
  `;

  const axisCard = document.createElement("div");
  axisCard.className = "axis-card";
  axisCard.innerHTML = `
    <div class="axis-card-head">
      <span>Move X · Y · Z</span>
      <div class="hud-head-btns">
        <button type="button" id="btn-ax-center" title="Re-center camera target">Center</button>
        <button type="button" id="btn-toggle-ax" title="Show or hide X Y Z controls">Hide</button>
      </div>
    </div>
    <div class="axis-body">
      <div class="axis-row">
        <span class="ax-tag">X (E–W)</span>
        <button class="nudge" data-ax="x" data-dir="-1" title="Move West">◀</button>
        <input id="rng-x" class="hairline" type="range" min="-10" max="10" step="0.2" value="0" />
        <button class="nudge" data-ax="x" data-dir="1" title="Move East">▶</button>
        <span id="val-x" class="ax-val">0.0 km</span>
      </div>
      <div class="axis-row">
        <span class="ax-tag">Y (S–N)</span>
        <button class="nudge" data-ax="y" data-dir="-1" title="Move South">▼</button>
        <input id="rng-y" class="hairline" type="range" min="-9" max="9" step="0.2" value="0" />
        <button class="nudge" data-ax="y" data-dir="1" title="Move North">▲</button>
        <span id="val-y" class="ax-val">0.0 km</span>
      </div>
      <div class="axis-row">
        <span class="ax-tag">Z (Alt)</span>
        <button class="nudge" data-ax="z" data-dir="-1" title="Move Down">↓</button>
        <input id="rng-z" class="hairline" type="range" min="0.2" max="6.0" step="0.1" value="1.2" />
        <button class="nudge" data-ax="z" data-dir="1" title="Move Up">↑</button>
        <span id="val-z" class="ax-val">1.2 km</span>
      </div>
    </div>
  `;

  // Collapsible HUD controls (start collapsed automatically on narrow mobile screens for a clear 3D view)
  const btnToggleLeg = legendCard.querySelector("#btn-toggle-leg");
  const btnToggleAx = axisCard.querySelector("#btn-toggle-ax");
  const setLegendCollapsed = (collapsed) => {
    legendCard.classList.toggle("collapsed", collapsed);
    btnToggleLeg.textContent = collapsed ? "Show" : "Hide";
  };
  const setAxisCollapsed = (collapsed) => {
    axisCard.classList.toggle("collapsed", collapsed);
    btnToggleAx.textContent = collapsed ? "Show" : "Hide";
  };
  btnToggleLeg.onclick = () => setLegendCollapsed(!legendCard.classList.contains("collapsed"));
  btnToggleAx.onclick = () => setAxisCollapsed(!axisCard.classList.contains("collapsed"));
  if (typeof window !== "undefined" && window.innerWidth <= 768) {
    setLegendCollapsed(true);
    setAxisCollapsed(true);
  }

  stage.append(compassHud, navBtns, legendCard, axisCard);

  const aside = document.createElement("aside");
  aside.className = "screen-aside";
  aside.innerHTML = `
    <div>
      <div id="as-kicker" class="aside-kicker">WHOLE VALLEY · 111 m REAL TERRAIN</div>
      <h2 id="as-title" class="aside-title">East Bandung Basin</h2>
      <div id="as-sub" class="aside-sub">Real terrain + Rancaekek factory corridor</div>
    </div>
    <div id="as-lifecycle" class="lifecycle-bar">
      <button type="button" class="lc-step" data-lc="0">1. Forming</button>
      <button type="button" class="lc-step" data-lc="1">2. Descending</button>
      <button type="button" class="lc-step" data-lc="2">3. Touchdown</button>
      <button type="button" class="lc-step" data-lc="3">4. Dissipating</button>
    </div>
    <div id="as-ef" class="ef-status"><span class="ef-dot"></span><span></span></div>
    <div id="as-env" class="env-strip"></div>
    <div id="as-nums" class="nums"></div>
    <div class="spark-block">
      <h3 id="sp1-title">Wind Speed Over Time</h3>
      <div id="sp1"></div>
    </div>
    <div class="spark-block">
      <h3 id="sp2-title">Clockwise Spin Intensity</h3>
      <div id="sp2"></div>
    </div>
    <div id="as-notes" class="aside-notes"></div>
  `;

  body.append(stage, aside);
  screen.appendChild(body);

  const foot = document.createElement("div");
  foot.className = "screen-foot";
  foot.innerHTML = `
    <span><strong>Visual scale &amp; references:</strong> Funnel width (~3× in valley view) and terrain height (~1.8×) are visually enlarged for readability across 23 km (true core ~150 m) · Footage (<a href="https://www.youtube.com/watch?v=Vv5r7SxFx5o" target="_blank" rel="noopener">BBC</a> · <a href="https://www.youtube.com/watch?v=9_ZCK_kYwHY" target="_blank" rel="noopener">Kompas</a> · <a href="https://www.google.com/maps/place/PT.+KAHATEX/@-6.961347,107.7926873,17z" target="_blank" rel="noopener">PT Kahatex</a>) · Yellow swath: <a href="https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394" target="_blank" rel="noopener">ITB Survey</a>.</span>
    <span style="font-size:0.78rem;">Scroll down for 7 interactive chapters ↓</span>
  `;
  screen.appendChild(foot);

  // =========================================================================
  // 5. PRECOMPUTE DATA-DRIVEN TRACKS & LIFECYCLE
  // =========================================================================
  const { nx, ny, x_min, x_max, y_min, y_max, hgt_ctrl, hgt_flat, lu, landmarks } = terrainData;
  const WRF_Z_EXAG = 1.85;
  const WRF_Z0_KM = 0.65;
  const CM1_XY = 6.0, CM1_Z = 4.0;

  function sampleTerrainY(xKm, yKm, scenario) {
    const hArr = scenario === "flatcaldera" ? hgt_flat : hgt_ctrl;
    const fx = Math.max(0, Math.min(nx - 1, Math.round(((xKm - x_min) / (x_max - x_min)) * (nx - 1))));
    const fy = Math.max(0, Math.min(ny - 1, Math.round(((yKm - y_min) / (y_max - y_min)) * (ny - 1))));
    return Math.max(0.05, (hArr[fy][fx] / 1000.0 - WRF_Z0_KM) * WRF_Z_EXAG);
  }

  // Delegates to shared continuous full-hour storm-core tracker so 3D Explorer & 2D maps are bit-for-bit identical
  function computeWrfTrack(frames, scenario) {
    const pts = computeWrfTrackPoints(frames, wrfDtMin);
    return pts.map(p => ({
      x: p.x,
      y: p.y,
      yTerr: sampleTerrainY(p.x, p.y, scenario),
      firstIdx: p.firstIdx,
      lastIdx: p.lastIdx,
      strength: p.strength,
    }));
  }

  function computeCm1Track(frames) {
    const raw = frames.map(f => {
      const cyc = f.funnel.filter(v => v[3] < -0.22).sort((a, b) => a[3] - b[3]);
      if (!cyc.length) return { x: 0.42, y: 0.48, strength: f.cyc_max };
      const top0 = cyc[0];
      const near = cyc.filter(v => Math.hypot(v[0] - top0[0], v[1] - top0[1]) <= 0.35).slice(0, 24);
      let sx = 0, sy = 0, sw = 0;
      for (const v of near) { const w = v[3] * v[3]; sx += v[0] * w; sy += v[1] * w; sw += w; }
      return { x: sx / sw, y: sy / sw, strength: f.cyc_max };
    });
    const smoothPasses = Math.max(2, Math.round(2 / cm1DtMin));
    let xs = raw.map(p => p.x), ys = raw.map(p => p.y);
    for (let pass = 0; pass < smoothPasses; pass++) {
      const nxs = [...xs], nys = [...ys];
      for (let i = 1; i < xs.length - 1; i++) {
        nxs[i] = 0.25 * xs[i - 1] + 0.5 * xs[i] + 0.25 * xs[i + 1];
        nys[i] = 0.25 * ys[i - 1] + 0.5 * ys[i] + 0.25 * ys[i + 1];
      }
      xs = nxs; ys = nys;
    }
    return raw.map((p, i) => ({ x: xs[i], y: ys[i], strength: p.strength }));
  }

  const wrfTracks = {};
  const wrfAtmoFields = {};

  // Fixed organic 3-layer 3D cumulonimbus lattice strictly INSIDE the Cube Box (14 x 12 x 3 = 504 puffs)
  const CLD_NX = 14, CLD_NY = 12, CLD_NZ = 3;
  const N_CLD_CELLS = CLD_NX * CLD_NY * CLD_NZ;
  const CLD_INSET = 1.9;
  const cldLattice = [];
  const hashRng = (s) => { const x = Math.sin(s * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  for (let lz = 0; lz < CLD_NZ; lz++) {
    for (let ly = 0; ly < CLD_NY; ly++) {
      for (let lx = 0; lx < CLD_NX; lx++) {
        const idx = (lz * CLD_NY + ly) * CLD_NX + lx;
        const xSpan = (x_max - CLD_INSET) - (x_min + CLD_INSET);
        const ySpan = (y_max - CLD_INSET) - (y_min + CLD_INSET);
        const gx = (x_min + CLD_INSET) + ((lx + 0.5 + (hashRng(idx * 3 + 1) - 0.5) * 0.72) / CLD_NX) * xSpan;
        const gy = (y_min + CLD_INSET) + ((ly + 0.5 + (hashRng(idx * 3 + 2) - 0.5) * 0.72) / CLD_NY) * ySpan;
        // 3 overlapping continuous vertical layers anchored right at funnel top (2.4 -> 3.3 -> 4.3 km MSL)
        const baseZ = lz === 0 ? 2.45 : (lz === 1 ? 3.30 : 4.25);
        const czKm = baseZ + (hashRng(idx * 3 + 3) - 0.5) * 0.45;
        cldLattice.push({ x: gx, y: gy, zKm: czKm, lz });
      }
    }
  }
  const RN_NX = 9, RN_NY = 7;
  const N_RN_CELLS = RN_NX * RN_NY;
  const rnLattice = [];
  for (let ly = 0; ly < RN_NY; ly++) {
    for (let lx = 0; lx < RN_NX; lx++) {
      const idx = ly * RN_NX + lx;
      const xSpan = (x_max - 2.2) - (x_min + 2.2);
      const ySpan = (y_max - 2.2) - (y_min + 2.2);
      const gx = (x_min + 2.2) + ((lx + 0.5 + (hashRng(idx * 5 + 11) - 0.5) * 0.65) / RN_NX) * xSpan;
      const gy = (y_min + 2.2) + ((ly + 0.5 + (hashRng(idx * 5 + 12) - 0.5) * 0.65) / RN_NY) * ySpan;
      rnLattice.push({ x: gx, y: gy });
    }
  }

  function buildWrfAtmoFields(frames, track) {
    const nT = frames.length;
    const cldRaw = Array.from({ length: nT }, () => new Float32Array(N_CLD_CELLS));
    const rnRaw  = Array.from({ length: nT }, () => new Float32Array(N_RN_CELLS));
    const inv2SigC = 1.0 / (2 * 2.8 * 2.8);
    const inv2SigR = 1.0 / (2 * 2.6 * 2.6);

    for (let t = 0; t < nT; t++) {
      const f = frames[t];
      const cArr = cldRaw[t];
      const clds = f.clouds || [];
      for (let p = 0; p < clds.length; p++) {
        const [cx, cy, czKm, q] = clds[p];
        const targetLz = czKm < 2.9 ? 0 : (czKm < 4.1 ? 1 : 2);
        const wq = Math.min(1.1, 0.32 + q * 0.35);
        const startI = targetLz * CLD_NX * CLD_NY;
        const endI = startI + CLD_NX * CLD_NY;
        for (let k = startI; k < endI; k++) {
          const dx = cldLattice[k].x - cx;
          const dy = cldLattice[k].y - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 < 24.0) cArr[k] += wq * Math.exp(-d2 * inv2SigC);
        }
      }
      // Cohesive parent cumulonimbus cloud wall & anvil directly above the active funnel core so funnel NEVER detaches!
      const tr = track[t];
      const tFrac = Math.min(1.0, (t * wrfDtMin) / 18.0);
      const stormGain = Math.max(0.25 * tFrac, Math.min(1.0, ((f.max_w || 0) - 6) / 20)) * Math.min(1.0, 0.35 + (f.cld_frac || 0) * 1.25);
      if (tr && stormGain > 0.05) {
        for (let k = 0; k < N_CLD_CELLS; k++) {
          const cell = cldLattice[k];
          const dx = cell.x - tr.x;
          const dy = cell.y - tr.y;
          const d2 = dx * dx + dy * dy;
          const sig = cell.lz === 0 ? 3.2 : (cell.lz === 1 ? 4.1 : 5.0);
          if (d2 < sig * sig * 4.0) {
            const amp = cell.lz === 0 ? 1.15 : (cell.lz === 1 ? 0.95 : 0.82);
            cArr[k] += stormGain * amp * Math.exp(-d2 / (2 * sig * sig));
          }
        }
      }
      for (let k = 0; k < N_CLD_CELLS; k++) cArr[k] = Math.min(1.0, cArr[k] * 0.62);

      const rArr = rnRaw[t];
      const rns = f.rain_3d || [];
      for (let p = 0; p < rns.length; p++) {
        const [rx, ry, , q] = rns[p];
        const wq = Math.min(1.0, 0.30 + q * 0.22);
        for (let k = 0; k < N_RN_CELLS; k++) {
          const dx = rnLattice[k].x - rx;
          const dy = rnLattice[k].y - ry;
          const d2 = dx * dx + dy * dy;
          if (d2 < 20.0) rArr[k] += wq * Math.exp(-d2 * inv2SigR);
        }
      }
      // Keep gentle precipitation shaft trailing near the parent storm cell when heavy rain is active
      if (tr && (f.rain_max || 0) > 25) {
        const rBoost = Math.min(0.85, (f.rain_max - 25) / 140);
        for (let k = 0; k < N_RN_CELLS; k++) {
          const dx = rnLattice[k].x - (tr.x + 1.1);
          const dy = rnLattice[k].y - (tr.y + 0.6);
          const d2 = dx * dx + dy * dy;
          if (d2 < 18.0) rArr[k] += rBoost * Math.exp(-d2 / (2 * 2.5 * 2.5));
        }
      }
      for (let k = 0; k < N_RN_CELLS; k++) rArr[k] = Math.min(1.0, rArr[k] * 0.62);
    }

    // Smooth temporal filter (+-4 frames at 15 s = +-60 s window) for silky cloud-timelapse gliding!
    const halfWin = wrfDtMin <= 0.3 ? 4 : 1;
    const smoothSeq = (seq, len) => {
      const out = Array.from({ length: nT }, () => new Float32Array(len));
      for (let t = 0; t < nT; t++) {
        let wSum = 0;
        const dst = out[t];
        for (let dt = -halfWin; dt <= halfWin; dt++) {
          const tt = Math.max(0, Math.min(nT - 1, t + dt));
          const wt = halfWin + 1 - Math.abs(dt);
          wSum += wt;
          const src = seq[tt];
          for (let k = 0; k < len; k++) dst[k] += src[k] * wt;
        }
        const invW = 1.0 / wSum;
        for (let k = 0; k < len; k++) dst[k] *= invW;
      }
      return out;
    };
    return {
      cld: smoothSeq(cldRaw, N_CLD_CELLS),
      rn: smoothSeq(rnRaw, N_RN_CELLS),
    };
  }

  for (const [k, frames] of Object.entries(wrfCubeData.scenarios)) {
    wrfTracks[k] = computeWrfTrack(frames, k);
    wrfAtmoFields[k] = buildWrfAtmoFields(frames, wrfTracks[k]);
  }
  const cm1Tracks = {
    ctrl: computeCm1Track(cm1CubeData.runs.ctrl),
    coolsawah: computeCm1Track(cm1CubeData.runs.coolsawah),
  };

  async function ensureWrfScenarioLoaded(scenKey) {
    if (wrfCubeData.scenarios[scenKey]) return true;
    const url = wrfScenarioUrls[scenKey];
    if (!url) return false;
    if (pendingLoads.has(scenKey)) return pendingLoads.get(scenKey);
    const p = (async () => {
      const subEl = aside.querySelector("#as-sub");
      if (subEl) subEl.textContent = "Loading 15-second 3D frames…";
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Failed to fetch ${scenKey}`);
      const d = await resp.json();
      wrfCubeData.scenarios[scenKey] = d.frames;
      if (!wrfCubeData.times.length && d.times) wrfCubeData.times = d.times;
      wrfTracks[scenKey] = computeWrfTrack(d.frames, scenKey);
      wrfAtmoFields[scenKey] = buildWrfAtmoFields(d.frames, wrfTracks[scenKey]);
      return true;
    })().finally(() => pendingLoads.delete(scenKey));
    pendingLoads.set(scenKey, p);
    return p;
  }

  // Continuous, smooth 4-stage lifecycle expressed in physical minutes (0..60 min since 15:06 WIB)
  function computeWrfLifecycle(tFloat, track, frames) {
    const idx = Math.max(0, Math.min(frames.length - 1, Math.round(tFloat)));
    const tMin = tFloat * wrfDtMin;
    const localS = track[idx].strength;
    if (tMin <= 11.0) {
      return { stageIdx: 0, stageName: "Forming Aloft", descent: 0.0, opacity: 0.0, darkness: 0.2, widthMul: 0.9, bend: 0.08, touching: false };
    }
    if (tMin <= 23.0) {
      const prog = Math.max(0.05, Math.min(1.0, (tMin - 11.0) / 12.0));
      return {
        stageIdx: 1,
        stageName: "Funnel Descending",
        descent: prog,
        opacity: 0.22 + 0.44 * prog,
        darkness: 0.22 + 0.45 * prog,
        widthMul: 0.85 + 0.12 * prog,
        bend: 0.12 + 0.06 * prog,
        touching: prog > 0.90,
      };
    }
    if (tMin <= 45.0) {
      const intens = Math.max(0.55, Math.min(1.22, localS / 0.058));
      return {
        stageIdx: 2,
        stageName: "Mature Touchdown",
        descent: 1.0,
        opacity: 0.68 + 0.20 * Math.min(1, intens),
        darkness: 0.70 + 0.22 * Math.min(1, intens),
        widthMul: 0.88 + 0.34 * intens,
        bend: 0.18 + 0.04 * Math.sin(tMin * 0.2),
        touching: true,
      };
    }
    // Clear 15-minute dissipation window (15:51 to 16:06 WIB)
    const decay = Math.max(0, Math.min(1.0, (tMin - 45.0) / 14.0));
    const remain = 1.0 - decay;
    return {
      stageIdx: 3,
      stageName: remain > 0.22 ? "Roping Out" : "Dissipated",
      descent: Math.max(0, 1.0 - decay * 0.90),
      opacity: 0.72 * remain * remain,
      darkness: 0.45 * remain,
      widthMul: Math.max(0.24, 0.88 - decay * 0.64),
      bend: 0.22 + decay * 0.44,
      touching: false,
    };
  }

  function computeCm1Lifecycle(tFloat, frames) {
    const i0 = Math.max(0, Math.min(frames.length - 1, Math.floor(tFloat)));
    const i1 = Math.min(frames.length - 1, i0 + 1);
    const a = tFloat - i0;
    const tMin = tFloat * cm1DtMin;
    const v = frames[i0].v10_max * (1 - a) + frames[i1].v10_max * a;
    const isCool = cm1Scenario === "coolsawah";
    if (tMin <= 4.0) {
      return { stageIdx: 0, stageName: "Forming (Clear Inflow)", descent: 0.0, opacity: 0.0, darkness: 0.15, widthMul: 0.9, bend: 0.06, touching: false };
    }
    if (tMin <= 8.5) {
      const prog = Math.max(0.05, Math.min(1.0, (tMin - 4.0) / 4.5));
      return {
        stageIdx: 1,
        stageName: "Wall Cloud Descending",
        descent: prog,
        opacity: 0.24 + 0.42 * prog,
        darkness: 0.22 + 0.44 * prog,
        widthMul: 0.86 + 0.12 * prog,
        bend: 0.12 + 0.05 * prog,
        touching: prog > 0.90,
      };
    }
    if (tMin <= 15.5) {
      const intens = Math.max(0.45, Math.min(1.18, v / 34));
      return {
        stageIdx: 2,
        stageName: v >= 37 ? "Peak Touchdown (EF0/EF1)" : v >= 29 ? "Strong Touchdown (EF0)" : "Touchdown",
        descent: 1.0,
        opacity: (isCool ? 0.50 : 0.76) + 0.14 * Math.min(1, intens),
        darkness: (isCool ? 0.45 : 0.76) + 0.16 * Math.min(1, intens),
        widthMul: isCool ? 0.72 : (0.88 + 0.34 * intens),
        bend: 0.16 + Math.max(0, tMin - 13) * 0.035,
        touching: true,
      };
    }
    const decay = Math.min(1.0, Math.max(0, (tMin - 15.5) / 8.0));
    const remain = 1.0 - decay;
    return {
      stageIdx: 3,
      stageName: remain > 0.22 ? "Roping Out (Cold Pool Cut)" : "Dissipated",
      descent: Math.max(0, 1.0 - decay * 0.90),
      opacity: (isCool ? 0.44 : 0.68) * remain * remain,
      darkness: 0.36 * remain,
      widthMul: Math.max(0.24, 0.82 - decay * 0.58),
      bend: 0.24 + decay * 0.46,
      touching: false,
    };
  }

  // =========================================================================
  // 6. THREE.JS SCENE: REALISTIC TROPICAL WET-SEASON OVERCAST ATMOSPHERE!
  // =========================================================================
  const scene = new THREE.Scene();
  // Pale tropical sky with gentle haze so 10 m terrain, clouds, and dark funnel all pop cleanly
  const clearSky = new THREE.Color(0xb2cadf);
  const stormSky = new THREE.Color(0x9cb0c2);
  const skyColor = stormSky.clone();
  scene.background = skyColor.clone();
  scene.fog = new THREE.FogExp2(skyColor.getHex(), 0.0052);

  const camera = new THREE.PerspectiveCamera(46, 1.5, 0.05, 160);
  camera.position.set(16.5, 11.5, 17.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  stage.insertBefore(renderer.domElement, navBtns);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.3;
  controls.maxDistance = 52;
  controls.target.set(0, 1.2, 0);

  // Soft diffused overcast tropical daylight
  const hemiLight = new THREE.HemisphereLight(0xd8e2ec, 0x4b5563, 0.95);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xf8fafc, 1.05);
  sunLight.position.set(18, 28, 12);
  scene.add(sunLight);

  const wrfGroup = new THREE.Group();
  const cm1Group = new THREE.Group();
  scene.add(wrfGroup, cm1Group);

  // Procedural ragged, billowing vapor-puff texture (soft organic cloud edges, zero sharp geometry!)
  function makeRaggedPuffTexture(seed = 1) {
    const cvs = document.createElement("canvas");
    cvs.width = 160; cvs.height = 160;
    const ctx = cvs.getContext("2d");
    const blobs = [
      [80, 80, 56, 0.82],
      [62, 74, 42, 0.58],
      [98, 76, 40, 0.56],
      [78, 60, 38, 0.52],
      [82, 98, 40, 0.50],
      [54, 92, 30, 0.36],
      [104, 92, 32, 0.36],
    ];
    for (const [bx, by, br, ba] of blobs) {
      const ox = bx + Math.sin(seed * 7.3 + bx) * 5;
      const oy = by + Math.cos(seed * 5.1 + by) * 5;
      const g = ctx.createRadialGradient(ox, oy, br * 0.08, ox, oy, br);
      g.addColorStop(0.0, `rgba(255, 255, 255, ${ba})`);
      g.addColorStop(0.48, `rgba(240, 244, 248, ${ba * 0.55})`);
      g.addColorStop(0.82, `rgba(220, 226, 234, ${ba * 0.14})`);
      g.addColorStop(1.0, "rgba(220, 226, 234, 0.0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(ox, oy, br, 0, Math.PI * 2); ctx.fill();
    }
    return new THREE.CanvasTexture(cvs);
  }
  const puffTexA = makeRaggedPuffTexture(1);
  const puffTexB = makeRaggedPuffTexture(3);

  // Wispy slanted rain-curtain texture (soft vertical streaks that fade smoothly at top and bottom, zero hard cylinder bars!)
  function makeRainCurtainTexture() {
    const cvs = document.createElement("canvas");
    cvs.width = 128; cvs.height = 256;
    const ctx = cvs.getContext("2d");
    // Soft vertical-gradient veil so rain shafts look like real atmospheric virga/rain curtains
    const veil = ctx.createLinearGradient(0, 0, 0, 256);
    veil.addColorStop(0.0, "rgba(186, 206, 226, 0.0)");
    veil.addColorStop(0.22, "rgba(150, 178, 206, 0.22)");
    veil.addColorStop(0.76, "rgba(128, 160, 194, 0.28)");
    veil.addColorStop(1.0, "rgba(128, 160, 194, 0.0)");
    const hMask = ctx.createRadialGradient(64, 128, 8, 64, 128, 62);
    hMask.addColorStop(0, "rgba(255,255,255,1)");
    hMask.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = veil;
    ctx.fillRect(14, 0, 100, 256);
    // Fine wind-slanted rain streaks
    for (let i = 0; i < 24; i++) {
      const x0 = 18 + (i / 23) * 92 + (Math.sin(i * 5.7) * 4);
      const y0 = 10 + ((i * 37) % 60);
      const len = 110 + ((i * 29) % 115);
      const grad = ctx.createLinearGradient(x0, y0, x0 - 10, y0 + len);
      grad.addColorStop(0.0, "rgba(215, 232, 248, 0.0)");
      grad.addColorStop(0.35, "rgba(195, 218, 242, 0.55)");
      grad.addColorStop(0.85, "rgba(170, 200, 230, 0.35)");
      grad.addColorStop(1.0, "rgba(170, 200, 230, 0.0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.2 + (i % 2) * 0.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 - 11, y0 + len);
      ctx.stroke();
    }
    // Soften horizontal edges cleanly
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = hMask;
    ctx.fillRect(0, 0, 128, 256);
    ctx.globalCompositeOperation = "source-over";
    return new THREE.CanvasTexture(cvs);
  }
  const rainCurtainTex = makeRainCurtainTexture();

  function makeBadgeSprite(text, bg = "rgba(15,23,42,0.78)", border = "rgba(255,255,255,0.45)", fg = "#f8fafc", scaleX = 3.4, scaleY = 0.58) {
    const cvs = document.createElement("canvas");
    cvs.width = 380; cvs.height = 64;
    const ctx = cvs.getContext("2d");
    const draw = (txt) => {
      ctx.clearRect(0, 0, 380, 64);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(8, 8, 364, 48, 10); ctx.fill();
      ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = "650 20px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillStyle = fg; ctx.fillText(txt, 190, 33);
    };
    draw(text);
    const tex = new THREE.CanvasTexture(cvs);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    spr.scale.set(scaleX, scaleY, 1);
    spr.updateText = (txt) => { draw(txt); tex.needsUpdate = true; };
    return spr;
  }

  function buildCubeCage(wX, hY, dZ, xLbl, yLbl, zLbl) {
    const g = new THREE.Group();
    const boxGeo = new THREE.BoxGeometry(wX, hY, dZ);
    const wire = new THREE.LineSegments(
      new THREE.EdgesGeometry(boxGeo),
      new THREE.LineBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.36 })
    );
    wire.position.set(0, hY / 2, 0);
    g.add(wire);

    const grid = new THREE.GridHelper(Math.max(wX, dZ), 12, 0x64748b, 0x94a3b8);
    grid.material.transparent = true;
    grid.material.opacity = 0.25;
    grid.position.y = 0.01;
    g.add(grid);

    const sx = makeBadgeSprite(xLbl, "rgba(15,23,42,0.72)", "rgba(255,255,255,0.35)", "#f8fafc", 3.4, 0.58);
    sx.position.set(0, 0.45, dZ / 2 + 0.9);
    const sy = makeBadgeSprite(yLbl, "rgba(15,23,42,0.72)", "rgba(255,255,255,0.35)", "#f8fafc", 3.4, 0.58);
    sy.position.set(wX / 2 + 1.1, 0.45, 0);
    const sz = makeBadgeSprite(zLbl, "rgba(15,23,42,0.72)", "rgba(251,191,36,0.5)", "#fde68a", 3.5, 0.58);
    sz.position.set(-wX / 2 - 0.8, hY * 0.55, dZ / 2 + 0.4);
    g.add(sx, sy, sz);
    return g;
  }

  // =========================================================================
  // 7. TRUE RANCAEKEK VOLUMETRIC BILLOWING CHARCOAL-GREY TORNADO + SENG DEBRIS!
  //    (Built from soft overlapping billowy vapor puffs along a swaying S-curve:
  //     ZERO rigid geometry edges, matching Kompas & BBC eyewitness footage!)
  // =========================================================================
  function buildVolumetricTornado(rBot, rTop, maxH, nPuffs = 34, nDebris = 95) {
    const root = new THREE.Group();

    // 1. Stacked billowing vapor puffs forming the ragged, organic S-curved tornado column
    const columnPuffs = [];
    for (let i = 0; i < nPuffs; i++) {
      const u = i / (nPuffs - 1); // 0 = bottom tip, 1 = broad upper wall cloud collar
      const mat = new THREE.SpriteMaterial({
        map: i % 2 === 0 ? puffTexA : puffTexB,
        color: new THREE.Color(0x4b5563),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.userData = {
        u,
        phase: Math.random() * Math.PI * 2,
        wobbleR: (0.08 + Math.random() * 0.14) * (1 - u * 0.3),
        sizeJitter: 0.88 + Math.random() * 0.34,
        rotSpd: (Math.random() > 0.5 ? 1 : -1) * (0.015 + Math.random() * 0.02),
      };
      root.add(spr);
      columnPuffs.push(spr);
    }

    // 2. Wide pale-grey turbulent ground mist / spray skirt (Kompas 0:01 & BBC 1:31!)
    const skirtPuffs = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.SpriteMaterial({
        map: i % 2 === 0 ? puffTexB : puffTexA,
        color: new THREE.Color(0xb8c2cc),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const spr = new THREE.Sprite(mat);
      spr.userData = { ang: (i / 12) * Math.PI * 2, rMul: 0.85 + Math.random() * 1.15, hMul: 0.03 + Math.random() * 0.08, sMul: 1.4 + Math.random() * 0.9 };
      root.add(spr);
      skirtPuffs.push(spr);
    }

    // 3. Tumbling flat dark corrugated metal roofing sheets ("seng") & foliage debris halo!
    const sheetGeo = new THREE.BoxGeometry(rBot * 0.42, rBot * 0.04, rBot * 0.28);
    const sheetMat = new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.55, metalness: 0.35 });
    const debrisMesh = new THREE.InstancedMesh(sheetGeo, sheetMat, nDebris);
    debrisMesh.visible = false;
    const debrisMeta = Array.from({ length: nDebris }, () => ({
      u: Math.random() * 0.78,
      ang: Math.random() * Math.PI * 2,
      rHalo: 1.3 + Math.random() * 2.8, // wide outer halo just like Kompas 0:15 & BBC 1:31!
      rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
      sx: 0.6 + Math.random() * 0.9,
    }));
    root.add(debrisMesh);

    // Subtle ground track anchor ring
    const locRing = new THREE.Mesh(
      new THREE.RingGeometry(rBot * 1.8, rBot * 2.1, 48),
      new THREE.MeshBasicMaterial({ color: 0xa2431a, transparent: true, opacity: 0.68, side: THREE.DoubleSide })
    );
    locRing.rotation.x = -Math.PI / 2;
    locRing.position.y = 0.09;
    root.add(locRing);

    const badge = makeBadgeSprite("Forming aloft", "rgba(15,23,42,0.82)", "rgba(255,255,255,0.5)", "#ffffff", 4.4, 0.66);
    badge.position.set(0, maxH + 0.9, 0);
    root.add(badge);

    root.userData = { columnPuffs, skirtPuffs, debrisMesh, debrisMeta, locRing, badge, maxH, rBot, rTop, lc: null };
    return root;
  }

  // Continuously animate the billowing charcoal-grey S-curve column, pale ground mist skirt, and tumbling seng sheets!
  const tmpMat = new THREE.Object3D();
  function animateVolumetricTornado(tObj, nowSec, spinRate) {
    const u = tObj.userData;
    const lc = u.lc;
    if (!lc || lc.opacity <= 0.02 || lc.descent <= 0.04) {
      tObj.visible = false;
      return;
    }
    tObj.visible = true;

    const visHeight = u.maxH * lc.descent;
    const swayX = Math.sin(nowSec * 0.85) * 0.22;
    const swayZ = Math.cos(nowSec * 0.65) * 0.16;

    // Color interpolates from pale misty grey (Stage 2 descending) -> deep charcoal slate (Stage 3 mature)!
    const darkC = new THREE.Color(0x2f3742);
    const mistC = new THREE.Color(0xb4bec8);
    const colBase = mistC.clone().lerp(darkC, Math.min(1, lc.darkness));

    // 1. Update billowing column puffs along an organic S-curve hanging down from cloud base (y = maxH)
    for (const spr of u.columnPuffs) {
      const d = spr.userData;
      // u=1 is cloud base collar, u=0 is bottom tip of currently descended funnel
      const yPos = u.maxH - (1 - d.u) * visHeight;
      // Organic S-curve bend (10-18 deg like BBC clip 0:48-1:12, stronger during rope-out!)
      const sCurve = Math.sin((1 - d.u) * Math.PI * 1.15) * (lc.bend * u.maxH * 0.42) + (1 - d.u) * lc.bend * u.maxH * 0.35;
      const orbAng = d.phase + nowSec * (1.2 + spinRate * 1.5);
      const rCore = (u.rBot + (u.rTop - u.rBot) * Math.pow(d.u, 1.65)) * lc.widthMul;

      spr.position.set(
        sCurve + swayX * (1 - d.u) + Math.cos(orbAng) * rCore * d.wobbleR,
        yPos,
        sCurve * 0.35 + swayZ * (1 - d.u) + Math.sin(orbAng) * rCore * d.wobbleR
      );

      // Slender ragged diameter: wider at cloud collar, realistic stovepipe/column in middle
      const puffDia = rCore * (2.15 + 0.95 * Math.pow(d.u, 1.3)) * d.sizeJitter;
      spr.scale.set(puffDia, puffDia * 0.88, 1);
      spr.material.rotation += d.rotSpd * spinRate;

      // Darker core in middle/lower mature column, lighter misty grey near upper collar & edges
      const shade = colBase.clone().lerp(mistC, d.u * 0.38);
      spr.material.color.copy(shade);
      spr.material.opacity = lc.opacity * (0.55 + 0.35 * (1 - Math.abs(d.u - 0.45)));
    }

    // Bottom tip offset for ground skirt & debris anchor
    const tipX = lc.bend * u.maxH * 0.35 + swayX;
    const tipZ = lc.bend * u.maxH * 0.12 + swayZ;

    // 2. Pale-grey turbulent ground mist skirt (Kompas 0:01), ONLY when touching ground!
    for (const sk of u.skirtPuffs) {
      const sd = sk.userData;
      if (!lc.touching) {
        sk.material.opacity = 0;
        continue;
      }
      const a = sd.ang + nowSec * (1.4 * spinRate);
      const r = u.rBot * lc.widthMul * (1.4 + sd.rMul * 1.35);
      sk.position.set(tipX + Math.cos(a) * r, u.maxH * sd.hMul, tipZ + Math.sin(a) * r);
      const dia = u.rBot * lc.widthMul * 3.8 * sd.sMul;
      sk.scale.set(dia, dia * 0.58, 1);
      sk.material.rotation -= 0.025 * spinRate;
      sk.material.opacity = Math.min(0.62, lc.opacity * 0.72);
    }

    // 3. Tumbling flat dark roofing sheets ("seng") in wide halo (Kompas 0:15 & BBC 1:31), ONLY during touchdown!
    u.debrisMesh.visible = lc.touching;
    if (lc.touching) {
      for (let i = 0; i < u.debrisMeta.length; i++) {
        const dm = u.debrisMeta[i];
        dm.u += 0.0045 * spinRate;
        if (dm.u > 0.82) { dm.u = 0.01; dm.ang = Math.random() * Math.PI * 2; }
        dm.ang += (0.095 - 0.03 * dm.u) * spinRate; // Clockwise SH orbit!
        const r = (u.rBot + (u.rTop - u.rBot) * Math.pow(dm.u, 1.4)) * lc.widthMul * dm.rHalo;
        const sOff = Math.sin((1 - dm.u) * Math.PI) * (lc.bend * u.maxH * 0.38) + (1 - dm.u) * lc.bend * u.maxH * 0.32;
        tmpMat.position.set(sOff + Math.cos(dm.ang) * r, dm.u * u.maxH * 0.88 + 0.12, sOff * 0.35 + Math.sin(dm.ang) * r);
        dm.rx += 0.14; dm.ry += 0.18; dm.rz += 0.11;
        tmpMat.rotation.set(dm.rx, dm.ry, dm.rz);
        tmpMat.scale.setScalar(dm.sx);
        tmpMat.updateMatrix();
        u.debrisMesh.setMatrixAt(i, tmpMat.matrix);
      }
      u.debrisMesh.instanceMatrix.needsUpdate = true;
    }

    u.locRing.visible = lc.touching;
    u.locRing.position.set(tipX, 0.09, tipZ);
  }

  // --- WRF 111 m Cube ---
  const wrfCage = buildCubeCage(23.2, 12.6, 20.0, "X · West–East (23 km)", "Y · South–North (20 km)", "Z · Altitude (0.65–7.5 km)");
  wrfGroup.add(wrfCage);

  const terrGeo = new THREE.PlaneGeometry(x_max - x_min, y_max - y_min, nx - 1, ny - 1);
  terrGeo.rotateX(-Math.PI / 2);

  // High-resolution 10 m ESA WorldCover + 30 m GLO-30 directional hillshade textures!
  const texLoader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4;
  function loadHiResTex(url) {
    if (!url) return null;
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(16, maxAniso);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    return t;
  }
  const texTerrCtrl = loadHiResTex(terrainTexUrls?.ctrl);
  const texTerrNoFac = loadHiResTex(terrainTexUrls?.nofactory);
  const hasHiResTex = Boolean(texTerrCtrl);

  const terrMat = hasHiResTex
    ? new THREE.MeshStandardMaterial({ map: texTerrCtrl, roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.03, side: THREE.DoubleSide });
  const terrMesh = new THREE.Mesh(terrGeo, terrMat);
  wrfGroup.add(terrMesh);

  // Soft Gaussian-diffused Valley Cold Pool Overlay (no blocky cyan GIS rings, naturally pooled on the basin floor!)
  const cpRawCanvas = document.createElement("canvas");
  cpRawCanvas.width = 140; cpRawCanvas.height = 118;
  const cpRawCtx = cpRawCanvas.getContext("2d");
  const cpCanvas = document.createElement("canvas");
  cpCanvas.width = 280; cpCanvas.height = 236;
  const cpCtx = cpCanvas.getContext("2d");
  const cpTex = new THREE.CanvasTexture(cpCanvas);
  cpTex.minFilter = THREE.LinearFilter;
  cpTex.magFilter = THREE.LinearFilter;
  const coldPoolGeo = terrGeo.clone();
  const coldPoolMesh = new THREE.Mesh(
    coldPoolGeo,
    new THREE.MeshBasicMaterial({ map: cpTex, transparent: true, opacity: 1.0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  coldPoolMesh.position.y = 0.045;
  wrfGroup.add(coldPoolMesh);

  function updateColdPoolOverlay(f, fNext = null, alpha = 0) {
    if (!showEnv || !f || !f.dt2_s) {
      coldPoolMesh.visible = false;
      return;
    }
    const rw = cpRawCanvas.width, rh = cpRawCanvas.height;
    const img = cpRawCtx.createImageData(rw, rh);
    const d = img.data;
    const dt2A = f.dt2_s;
    const dt2B = (fNext && fNext.dt2_s) ? fNext.dt2_s : null;
    const hArr = wrfScenario === "flatcaldera" ? hgt_flat : hgt_ctrl;
    let hasCold = false;

    for (let py = 0; py < rh; py++) {
      const vNorm = 1.0 - py / (rh - 1);
      const hy = Math.max(0, Math.min(ny - 1, Math.round(vNorm * (ny - 1))));
      for (let px = 0; px < rw; px++) {
        const uNorm = px / (rw - 1);
        const hx = Math.max(0, Math.min(nx - 1, Math.round(uNorm * (nx - 1))));
        // Dense rain-cooled outflow naturally pools on the valley floor & lower foothills (< 1,180 m) rather than mountain peaks
        const elevM = hArr[hy][hx];
        const valleyWeight = Math.max(0, Math.min(1, (1240 - elevM) / 360));
        if (valleyWeight <= 0.02) continue;

        let dt2 = sampleGrid(dt2A, uNorm, vNorm);
        if (dt2B && alpha > 0) dt2 = dt2 * (1 - alpha) + sampleGrid(dt2B, uNorm, vNorm) * alpha;
        const idx4 = (py * rw + px) * 4;
        if (dt2 <= -1.2) {
          hasCold = true;
          const rawS = Math.max(0, Math.min(1, (-dt2 - 1.2) / 4.8));
          const s = rawS * rawS * (3 - 2 * rawS) * valleyWeight; // smoothstep organic wash
          d[idx4]     = Math.round(32 - 14 * s);
          d[idx4 + 1] = Math.round(138 - 42 * s);
          d[idx4 + 2] = Math.round(220 - 15 * s);
          d[idx4 + 3] = Math.round(115 * s);
        } else {
          d[idx4 + 3] = 0;
        }
      }
    }
    cpRawCtx.putImageData(img, 0, 0);
    cpCtx.clearRect(0, 0, cpCanvas.width, cpCanvas.height);
    cpCtx.filter = "blur(6px)";
    cpCtx.drawImage(cpRawCanvas, 0, 0, cpCanvas.width, cpCanvas.height);
    cpCtx.filter = "none";
    cpTex.needsUpdate = true;
    coldPoolMesh.visible = hasCold;
  }

  let lastTerrHgtMode = null;
  function updateWrfTerrainMesh(f = null) {
    const hgtMode = wrfScenario === "flatcaldera" ? "flatcaldera" : "ctrl";
    const isNoFac = wrfScenario === "nofactory" || wrfScenario === "nofactory_diurnal";

    if (hasHiResTex) {
      const targetMap = (isNoFac && texTerrNoFac) ? texTerrNoFac : texTerrCtrl;
      if (terrMat.map !== targetMap) {
        terrMat.map = targetMap;
        terrMat.needsUpdate = true;
      }
    }

    if (lastTerrHgtMode !== hgtMode || !hasHiResTex) {
      lastTerrHgtMode = hgtMode;
      const pos = terrGeo.attributes.position;
      const cpPos = coldPoolGeo.attributes.position;
      const hArr = hgtMode === "flatcaldera" ? hgt_flat : hgt_ctrl;
      const colors = hasHiResTex ? null : new Float32Array(pos.count * 3);

      for (let j = 0; j < ny; j++) {
        const row = ny - 1 - j;
        for (let i = 0; i < nx; i++) {
          const idx = j * nx + i;
          const elevKm = hArr[row][i] / 1000.0;
          const yVal = Math.max(0, (elevKm - WRF_Z0_KM) * WRF_Z_EXAG);
          pos.setY(idx, yVal);
          cpPos.setY(idx, yVal);
          if (colors) {
            let luCode = lu[row][i];
            if (isNoFac && luCode === 13) luCode = 12;
            const baseC = LU_COLORS[luCode] || [0.36, 0.44, 0.34];
            const shade = 0.80 + 0.30 * Math.min(1, (elevKm - 0.65) / 1.15);
            colors[idx * 3] = Math.min(1, baseC[0] * shade);
            colors[idx * 3 + 1] = Math.min(1, baseC[1] * shade);
            colors[idx * 3 + 2] = Math.min(1, baseC[2] * shade);
          }
        }
      }
      if (colors) terrGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      terrGeo.computeVertexNormals();
      pos.needsUpdate = true;
      cpPos.needsUpdate = true;
    }

    updateColdPoolOverlay(f);
  }

  // BIG Indonesia Admin Boundaries (Kecamatan & Kabupaten) + Curated POIs draped onto 3D terrain!
  const adminGroup = new THREE.Group();
  wrfGroup.add(adminGroup);
  let lastAdminTerrMode = null;

  function makeCompactLabel(text, bg, border, fg, scaleX = 2.45, scaleY = 0.42, fontSize = 18) {
    const cvs = document.createElement("canvas");
    cvs.width = 360; cvs.height = 60;
    const ctx = cvs.getContext("2d");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(6, 6, 348, 48, 10); ctx.fill();
    ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = fg; ctx.fillText(text, 180, 31);
    const tex = new THREE.CanvasTexture(cvs);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    spr.scale.set(scaleX, scaleY, 1);
    return spr;
  }

  function titleCaseKec(s) {
    return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  }

  function rebuildAdminLayer(scenKey) {
    const tMode = scenKey === "flatcaldera" ? "flatcaldera" : "ctrl";
    if (lastAdminTerrMode === tMode) return;
    lastAdminTerrMode = tMode;
    while (adminGroup.children.length) {
      const ch = adminGroup.children[0];
      adminGroup.remove(ch);
      if (ch.geometry) ch.geometry.dispose();
    }

    if (adminData) {
      // 1. Kecamatan borders (crisp pale ivory hairline draped onto terrain)
      const kecMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.58 });
      for (const poly of (adminData.kec_lines || [])) {
        const pts = poly.map(([px, py]) => new THREE.Vector3(px, sampleTerrainY(px, py, tMode) + 0.06, -py));
        if (pts.length >= 2) {
          adminGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), kecMat));
        }
      }

      // 2. Kabupaten / Kota borders (warm amber highlight separating Kab. Bandung, Kab. Sumedang, Kota Bandung)
      const kabMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.92 });
      for (const poly of (adminData.kab_lines || [])) {
        const pts = poly.map(([px, py]) => new THREE.Vector3(px, sampleTerrainY(px, py, tMode) + 0.11, -py));
        if (pts.length >= 2) {
          adminGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), kabMat));
        }
      }

      // 3. Key Kecamatan labels (selected clean coverage to avoid visual clutter)
      const keepKec = new Set([
        "RANCAEKEK", "JATINANGOR", "CILEUNYI", "CIMANGGUNG", "TANJUNGSARI",
        "CIKANCUNG", "SOLOKANJERUK", "GEDEBAGE", "CIBIRU", "SUKASARI", "CIMENYAN",
      ]);
      for (const kl of (adminData.kec_labels || [])) {
        if (!keepKec.has(kl.name)) continue;
        const yT = sampleTerrainY(kl.x, kl.y, tMode);
        const lbl = makeCompactLabel(
          `Kec. ${titleCaseKec(kl.name)}`,
          "rgba(255,255,255,0.82)",
          "rgba(51,65,85,0.45)",
          "#1e293b",
          2.05, 0.34, 17
        );
        lbl.position.set(kl.x, yT + 0.36, -kl.y);
        adminGroup.add(lbl);
      }

      // 4. Curated POIs (PT Kahatex, Stasiun Rancaekek, UNPAD/Jatinangor, Tol Cileunyi, Peaks, Cicalengka)
      for (const p of (adminData.pois || [])) {
        const isFact = p.kind === "factory";
        const isPeak = p.kind === "peak";
        const yT = sampleTerrainY(p.x, p.y, tMode);
        const pinH = isFact ? 0.56 : 0.38;
        const pin = new THREE.Mesh(
          new THREE.ConeGeometry(isFact ? 0.20 : 0.13, pinH, 8),
          new THREE.MeshBasicMaterial({ color: isFact ? 0xa2431a : isPeak ? 0x0f172a : 0x1d5fb0 })
        );
        pin.rotation.x = Math.PI;
        pin.position.set(p.x, yT + pinH * 0.5 + 0.05, -p.y);
        adminGroup.add(pin);

        const bg = isFact ? "rgba(162,67,26,0.92)" : isPeak ? "rgba(15,23,42,0.82)" : "rgba(29,95,176,0.86)";
        const lbl = makeCompactLabel(p.name, bg, "rgba(255,255,255,0.55)", "#ffffff", isFact ? 2.85 : 2.45, 0.42, 18);
        lbl.position.set(p.x, yT + pinH + 0.48, -p.y);
        adminGroup.add(lbl);
      }

      // 5. Observed ITB Field Survey Damage Corridor (25 Feb 2024: NW -> SE, ~4-5 km x 516 m wide)
      const obs = adminData.observed_itb_track;
      if (obs && obs.points && obs.points.length >= 2) {
        const pts2d = obs.points;
        const halfW = (obs.width_km || 0.52) * 0.5;
        // Build translucent golden-yellow ground swath ribbon draped on terrain
        const ribbonVerts = [];
        const ribbonIdx = [];
        const centerPts3d = [];
        for (let i = 0; i < pts2d.length; i++) {
          const p = pts2d[i];
          const prev = pts2d[Math.max(0, i - 1)];
          const next = pts2d[Math.min(pts2d.length - 1, i + 1)];
          let tx = next.x - prev.x, ty = next.y - prev.y;
          const tl = Math.hypot(tx, ty) || 1;
          tx /= tl; ty /= tl;
          const nxL = -ty * halfW, nyL = tx * halfW;
          const lx = p.x + nxL, ly = p.y + nyL;
          const rx = p.x - nxL, ry = p.y - nyL;
          const yL = sampleTerrainY(lx, ly, tMode) + 0.09;
          const yR = sampleTerrainY(rx, ry, tMode) + 0.09;
          const yC = sampleTerrainY(p.x, p.y, tMode) + 0.13;
          ribbonVerts.push(lx, yL, -ly, rx, yR, -ry);
          centerPts3d.push(new THREE.Vector3(p.x, yC, -p.y));
          if (i < pts2d.length - 1) {
            const b = i * 2;
            ribbonIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          }
        }
        const ribGeo = new THREE.BufferGeometry();
        ribGeo.setAttribute("position", new THREE.Float32BufferAttribute(ribbonVerts, 3));
        ribGeo.setIndex(ribbonIdx);
        ribGeo.computeVertexNormals();
        adminGroup.add(new THREE.Mesh(
          ribGeo,
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
        ));

        // Bold yellow-gold observed centerline + NW -> SE directional arrowhead at Borma end
        const obsCurve = new THREE.CatmullRomCurve3(centerPts3d);
        adminGroup.add(new THREE.Mesh(
          new THREE.TubeGeometry(obsCurve, 32, 0.065, 6, false),
          new THREE.MeshBasicMaterial({ color: 0xeab308, transparent: true, opacity: 0.96 })
        ));
        const pEnd = centerPts3d[centerPts3d.length - 1];
        const pPrev = centerPts3d[centerPts3d.length - 2];
        const dirV = new THREE.Vector3().subVectors(pEnd, pPrev).normalize();
        const arrowCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 0.65, 10),
          new THREE.MeshBasicMaterial({ color: 0xeab308 })
        );
        arrowCone.position.copy(pEnd).addScaledVector(dirV, 0.12);
        arrowCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirV);
        adminGroup.add(arrowCone);

        // Start (Desa Sayang), Blue-Dome Mosque, and End (Borma Rancaekek) reference labels
        const pStart = pts2d[0];
        const yS = sampleTerrainY(pStart.x, pStart.y, tMode);
        const startLbl = makeCompactLabel("Observed Start · Sayang (NW)", "rgba(133,77,14,0.92)", "rgba(254,240,138,0.85)", "#fef9c3", 2.9, 0.40, 16);
        startLbl.position.set(pStart.x, yS + 0.85, -pStart.y);
        adminGroup.add(startLbl);

        const pEnd2d = pts2d[pts2d.length - 1];
        const yE = sampleTerrainY(pEnd2d.x, pEnd2d.y, tMode);
        const endLbl = makeCompactLabel("Observed End · Borma (SE →)", "rgba(133,77,14,0.92)", "rgba(254,240,138,0.85)", "#fef9c3", 2.95, 0.40, 16);
        endLbl.position.set(pEnd2d.x + 0.5, yE + 0.85, -pEnd2d.y);
        adminGroup.add(endLbl);
      }
    } else {
      for (const [name, [lx, ly, lh]] of Object.entries(landmarks)) {
        const isRanc = name.includes("Rancaekek");
        const yTop = Math.max(0, (lh / 1000 - WRF_Z0_KM) * WRF_Z_EXAG) + (isRanc ? 0.55 : 0.36);
        const pin = new THREE.Mesh(
          new THREE.ConeGeometry(isRanc ? 0.22 : 0.14, isRanc ? 0.62 : 0.38, 8),
          new THREE.MeshBasicMaterial({ color: isRanc ? 0xd97706 : 0x1e293b })
        );
        pin.rotation.x = Math.PI;
        pin.position.set(lx, yTop, -ly);
        adminGroup.add(pin);
      }
    }
  }
  rebuildAdminLayer("ctrl");

  const wrfFunnel = buildVolumetricTornado(0.18, 0.90, 3.45, 32, 85);
  wrfGroup.add(wrfFunnel);

  let wrfPastTube = null;
  const wrfTrackFutureGeo = new THREE.BufferGeometry();
  const wrfTrackFutureLine = new THREE.Line(
    wrfTrackFutureGeo,
    new THREE.LineDashedMaterial({ color: 0x334155, dashSize: 0.35, gapSize: 0.28, transparent: true, opacity: 0.48 })
  );
  wrfGroup.add(wrfTrackFutureLine);

  // PAINTERLY SOFT VOLUMETRIC 3D STORM CLOUDS (3-layer slate-grey base -> silver body -> sunlit white anvil, zero black soot!)
  const MAX_CLD = 420, MAX_RN = 64;
  const wrfCldPos = new Float32Array(N_CLD_CELLS * 3);
  const wrfCldCol = new Float32Array(N_CLD_CELLS * 3);
  const wrfCldAlpha = new Float32Array(N_CLD_CELLS);
  const wrfCldSize = new Float32Array(N_CLD_CELLS);
  for (let k = 0; k < N_CLD_CELLS; k++) {
    const cell = cldLattice[k];
    wrfCldPos[k * 3]     = cell.x;
    wrfCldPos[k * 3 + 1] = Math.max(2.9, (cell.zKm - WRF_Z0_KM) * WRF_Z_EXAG);
    wrfCldPos[k * 3 + 2] = -cell.y;
    // Realistic tropical cumulonimbus palette: misty slate-blue belly -> overcast silver -> sunlit white anvil
    const rgb = cell.lz === 0 ? [0.64, 0.68, 0.74] : (cell.lz === 1 ? [0.79, 0.82, 0.87] : [0.94, 0.95, 0.97]);
    wrfCldCol[k * 3]     = rgb[0];
    wrfCldCol[k * 3 + 1] = rgb[1];
    wrfCldCol[k * 3 + 2] = rgb[2];
    wrfCldAlpha[k] = 0.0;
    wrfCldSize[k] = 8.0;
  }
  const wrfCldGeo = new THREE.BufferGeometry();
  wrfCldGeo.setAttribute("position", new THREE.BufferAttribute(wrfCldPos, 3));
  wrfCldGeo.setAttribute("color", new THREE.BufferAttribute(wrfCldCol, 3));
  wrfCldGeo.setAttribute("aAlpha", new THREE.BufferAttribute(wrfCldAlpha, 1));
  wrfCldGeo.setAttribute("aSize", new THREE.BufferAttribute(wrfCldSize, 1));
  const wrfCloudMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: puffTexA }, uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) } },
    vertexShader: `
      uniform float uPixelRatio;
      attribute vec3 color;
      attribute float aAlpha;
      attribute float aSize;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = color;
        vAlpha = aAlpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (270.0 / max(1.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha < 0.015) discard;
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float a = tex.a * vAlpha;
        if (a < 0.01) discard;
        // Blend cleanly using cloud tint directly (avoid darkening via double multiplication!)
        gl_FragColor = vec4(mix(vColor * 0.92, vColor, tex.r), a);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const wrfCloudPts = new THREE.Points(wrfCldGeo, wrfCloudMat);
  wrfGroup.add(wrfCloudPts);

  // Soft wispy falling rain-curtain sheets hanging seamlessly from cloud base down to terrain
  const wrfRainGroup = new THREE.Group();
  const wrfRainSprites = [];
  for (let i = 0; i < N_RN_CELLS; i++) {
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: rainCurtainTex, color: 0xcbd5e1, transparent: true, opacity: 0.0, depthWrite: false })
    );
    spr.visible = false;
    spr.userData = { baseY: 1.5, phase: Math.random() * Math.PI * 2 };
    wrfRainGroup.add(spr);
    wrfRainSprites.push(spr);
  }
  wrfGroup.add(wrfRainGroup);

  function updateWrfCloudsAndRainSmooth(i0, i1, a) {
    const fields = wrfAtmoFields[wrfScenario];
    if (!fields) return;
    const c0 = fields.cld[i0], c1 = fields.cld[i1];
    const r0 = fields.rn[i0],  r1 = fields.rn[i1];
    const alphaAttr = wrfCldGeo.attributes.aAlpha.array;
    const sizeAttr  = wrfCldGeo.attributes.aSize.array;
    for (let k = 0; k < N_CLD_CELLS; k++) {
      const d = c0[k] * (1 - a) + c1[k] * a;
      const lz = cldLattice[k].lz;
      const maxOp = lz === 0 ? 0.48 : (lz === 1 ? 0.40 : 0.36);
      alphaAttr[k] = d > 0.05 ? Math.min(maxOp, (d - 0.05) * maxOp * 1.45) : 0.0;
      const baseSz = lz === 0 ? 8.2 : (lz === 1 ? 9.4 : 10.6);
      sizeAttr[k]  = baseSz * (0.72 + 0.42 * d);
    }
    wrfCldGeo.attributes.aAlpha.needsUpdate = true;
    wrfCldGeo.attributes.aSize.needsUpdate = true;
    wrfCloudPts.visible = showClouds;

    for (let k = 0; k < N_RN_CELLS; k++) {
      const d = r0[k] * (1 - a) + r1[k] * a;
      const spr = wrfRainSprites[k];
      if (showClouds && d > 0.08) {
        const cell = rnLattice[k];
        const yTerr = sampleTerrainY(cell.x, cell.y, wrfScenario);
        const yCloudBase = 3.35; // anchored flush inside lower cloud base (no detached straight top edge!)
        const hShaft = Math.max(1.2, yCloudBase - yTerr + 0.25);
        const baseY = yTerr + hShaft * 0.48;
        spr.position.set(cell.x, baseY, -cell.y);
        spr.scale.set(2.5 + 1.4 * d, hShaft, 1);
        spr.material.opacity = Math.min(0.32, (d - 0.08) * 0.40);
        spr.userData.baseY = baseY;
        spr.visible = true;
      } else {
        spr.visible = false;
      }
    }
    wrfRainGroup.visible = showClouds;
  }

  // WRF ambient & inflow wind streaks
  const N_WRF_PART = 1400;
  const wrfPartPos = new Float32Array(N_WRF_PART * 3);
  const wrfPartCol = new Float32Array(N_WRF_PART * 3);
  const wrfPartMeta = Array.from({ length: N_WRF_PART }, (_, i) => ({
    isCone: i < 520,
    u: Math.random(),
    ang: Math.random() * Math.PI * 2,
    rOff: 0.78 + Math.random() * 0.85,
    x: (Math.random() - 0.5) * 21,
    y: (Math.random() - 0.5) * 18,
    z: 0.25 + Math.random() * 1.9,
    age: Math.random() * 140,
  }));
  const wrfPartGeo = new THREE.BufferGeometry();
  wrfPartGeo.setAttribute("position", new THREE.BufferAttribute(wrfPartPos, 3));
  wrfPartGeo.setAttribute("color", new THREE.BufferAttribute(wrfPartCol, 3));
  const wrfPartPts = new THREE.Points(wrfPartGeo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.65 }));
  wrfGroup.add(wrfPartPts);

  // --- CM1 25 m Cube ---
  const cm1Cage = buildCubeCage(2.3 * CM1_XY, 3.6 * CM1_Z, 2.3 * CM1_XY, "X · West–East (2.3 km)", "Y · South–North (2.3 km)", "Z · Altitude (0–3.6 km)");
  cm1Group.add(cm1Cage);

  const CM1_FL_N = 48;
  const cm1FloorGeo = new THREE.PlaneGeometry(2.3 * CM1_XY, 2.3 * CM1_XY, CM1_FL_N - 1, CM1_FL_N - 1);
  cm1FloorGeo.rotateX(-Math.PI / 2);
  const cm1Floor = new THREE.Mesh(
    cm1FloorGeo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.04, side: THREE.DoubleSide })
  );
  cm1Group.add(cm1Floor);

  function updateCm1Floor(f) {
    const pos = cm1FloorGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const thpG = (showEnv && f && f.thp_s) ? f.thp_s : null;
    const dbzG = (showEnv && f && f.dbz_s) ? f.dbz_s : null;

    for (let j = 0; j < CM1_FL_N; j++) {
      const vNorm = (CM1_FL_N - 1 - j) / (CM1_FL_N - 1);
      for (let i = 0; i < CM1_FL_N; i++) {
        const idx = j * CM1_FL_N + i;
        const uNorm = i / (CM1_FL_N - 1);
        // Subtle wet-pavement/rooftop slate (CTRL) vs olive-green sawah (COOL-SAWAH)
        let r = cm1Scenario === "ctrl" ? 0.36 : 0.34;
        let g = cm1Scenario === "ctrl" ? 0.34 : 0.42;
        let b = cm1Scenario === "ctrl" ? 0.33 : 0.28;

        if (thpG) {
          const thp = sampleGrid(thpG, uNorm, vNorm);
          if (thp < -0.5) {
            const cool = Math.min(0.76, (-thp - 0.5) / 4.5);
            r = r * (1 - cool) + 0.16 * cool;
            g = g * (1 - cool) + 0.41 * cool;
            b = b * (1 - cool) + 0.68 * cool;
          }
        }
        if (dbzG) {
          const dbz = sampleGrid(dbzG, uNorm, vNorm);
          if (dbz > 34) {
            const rInt = Math.min(0.50, (dbz - 34) / 36);
            r = r * (1 - rInt) + (dbz > 52 ? 0.72 : 0.28) * rInt;
            g = g * (1 - rInt) + (dbz > 52 ? 0.46 : 0.56) * rInt;
            b = b * (1 - rInt) + 0.26 * rInt;
          }
        }
        colors[idx * 3] = r; colors[idx * 3 + 1] = g; colors[idx * 3 + 2] = b;
      }
    }
    cm1FloorGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }

  for (const rKm of [0.25, 0.5, 1.0]) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(rKm * CM1_XY - 0.025, rKm * CM1_XY + 0.025, 64),
      new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    cm1Group.add(ring);
  }

  const cm1Funnel = buildVolumetricTornado(0.38, 1.75, 9.2, 36, 110);
  cm1Group.add(cm1Funnel);
  let cm1PastTube = null;

  const cm1CldPos = new Float32Array(MAX_CLD * 3);
  const cm1CldCol = new Float32Array(MAX_CLD * 3);
  const cm1CldGeo = new THREE.BufferGeometry();
  cm1CldGeo.setAttribute("position", new THREE.BufferAttribute(cm1CldPos, 3));
  cm1CldGeo.setAttribute("color", new THREE.BufferAttribute(cm1CldCol, 3));
  const cm1CloudPts = new THREE.Points(
    cm1CldGeo,
    new THREE.PointsMaterial({ map: puffTexB, size: 5.4, vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false })
  );
  cm1Group.add(cm1CloudPts);

  const cm1RainGroup = new THREE.Group();
  const cm1RainSprites = [];
  for (let i = 0; i < MAX_RN; i++) {
    const spr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: rainCurtainTex, color: 0xdbeafe, transparent: true, opacity: 0.42, depthWrite: false })
    );
    spr.visible = false;
    spr.userData = { baseY: 0, phase: Math.random() * Math.PI * 2 };
    cm1RainGroup.add(spr);
    cm1RainSprites.push(spr);
  }
  cm1Group.add(cm1RainGroup);

  const N_CM1_PART = 1500;
  const cm1PartPos = new Float32Array(N_CM1_PART * 3);
  const cm1PartCol = new Float32Array(N_CM1_PART * 3);
  const cm1PartMeta = Array.from({ length: N_CM1_PART }, (_, i) => ({
    isCone: i < 720,
    u: Math.random(),
    ang: Math.random() * Math.PI * 2,
    rOff: 0.72 + Math.random() * 0.90,
    x: (Math.random() - 0.5) * 2.1,
    y: (Math.random() - 0.5) * 2.1,
    z: Math.random() * 2.8,
    age: Math.random() * 110,
  }));
  const cm1PartGeo = new THREE.BufferGeometry();
  cm1PartGeo.setAttribute("position", new THREE.BufferAttribute(cm1PartPos, 3));
  cm1PartGeo.setAttribute("color", new THREE.BufferAttribute(cm1PartCol, 3));
  const cm1PartPts = new THREE.Points(cm1PartGeo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.70 }));
  cm1Group.add(cm1PartPts);

  const dummy = new THREE.Object3D();
  let activeCore = { x: -5.5, yBase: 0.2, z: -2.0, h: 5.2, rBot: 0.30, rTop: 1.45, spinRate: 1.0, descent: 1.0, bend: 0.18, touching: true, opacity: 0.75 };

  function updateTrackTube(group, oldTube, pts3D, radius = 0.08) {
    if (oldTube) { group.remove(oldTube); oldTube.geometry.dispose(); }
    if (pts3D.length < 2) return null;
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3D), Math.max(12, pts3D.length * 4), radius, 6, false),
      new THREE.MeshBasicMaterial({ color: 0xa2431a, transparent: true, opacity: 0.84 })
    );
    group.add(tube);
    return tube;
  }

  function updateAtmosphereLighting(stormOvercast) {
    const d = Math.max(0, Math.min(1, stormOvercast));
    skyColor.copy(clearSky).lerp(stormSky, d);
    scene.background.copy(skyColor);
    scene.fog.color.copy(skyColor);
    scene.fog.density = 0.0028 + 0.0038 * d; // Gentle atmospheric depth without washing out 10 m terrain or storm clouds
    sunLight.intensity = 1.55 - 0.35 * d;
    hemiLight.intensity = 1.12 - 0.14 * d;
  }

  // =========================================================================
  // 8. SPARKLINES, SLIDERS & CAMERA CONTROLS
  // =========================================================================
  function renderSparkline(container, series, curIdx, color, yMin, yMax, refVal = null, refLabel = "") {
    container.innerHTML = "";
    const w = 320, h = 64, m = { t: 8, r: 10, b: 14, l: 38 };
    const svg = d3.create("svg").attr("viewBox", [0, 0, w, h]);
    const x = d3.scaleLinear().domain([0, series.length - 1]).range([m.l, w - m.r]);
    const y = d3.scaleLinear().domain([yMin, yMax]).range([h - m.b, m.t]);

    svg.append("g").attr("transform", `translate(${m.l},0)`)
      .call(d3.axisLeft(y).ticks(3).tickSize(-(w - m.l - m.r)))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").attr("stroke", "#ecebe4"))
      .call(g => g.selectAll(".tick text").attr("fill", "#898781").attr("font-size", 9));

    if (refVal !== null) {
      svg.append("line").attr("x1", m.l).attr("x2", w - m.r).attr("y1", y(refVal)).attr("y2", y(refVal))
        .attr("stroke", "#a2431a").attr("stroke-dasharray", "3,2").attr("opacity", 0.7);
      if (refLabel) {
        svg.append("text").attr("x", m.l + 4).attr("y", y(refVal) - 3)
          .attr("text-anchor", "start").attr("font-size", 8.5).attr("font-weight", 650).attr("fill", "#a2431a").text(refLabel);
      }
    }

    const area = d3.area().x((_, i) => x(i)).y0(y(yMin)).y1(d => y(d)).curve(d3.curveMonotoneX);
    svg.append("path").datum(series).attr("fill", color).attr("opacity", 0.13).attr("d", area);
    const line = d3.line().x((_, i) => x(i)).y(d => y(d)).curve(d3.curveMonotoneX);
    svg.append("path").datum(series).attr("fill", "none").attr("stroke", color).attr("stroke-width", 2).attr("d", line);

    const cx = x(curIdx), cy = y(series[curIdx]);
    svg.append("line").attr("x1", cx).attr("x2", cx).attr("y1", m.t).attr("y2", h - m.b)
      .attr("stroke", "#0b0b0b").attr("stroke-width", 1.1).attr("stroke-dasharray", "2,2");
    svg.append("circle").attr("cx", cx).attr("cy", cy).attr("r", 4).attr("fill", color).attr("stroke", "#ffffff").attr("stroke-width", 1.5);
    container.appendChild(svg.node());
  }

  const rngX = axisCard.querySelector("#rng-x");
  const rngY = axisCard.querySelector("#rng-y");
  const rngZ = axisCard.querySelector("#rng-z");
  const valX = axisCard.querySelector("#val-x");
  const valY = axisCard.querySelector("#val-y");
  const valZ = axisCard.querySelector("#val-z");

  function configureAxisSlidersForMode() {
    if (mode === "wrf") {
      rngX.min = -10; rngX.max = 10; rngX.step = 0.2;
      rngY.min = -9;  rngY.max = 9;  rngY.step = 0.2;
      rngZ.min = 0.2; rngZ.max = 6.5; rngZ.step = 0.1;
    } else {
      rngX.min = -1.1; rngX.max = 1.1; rngX.step = 0.05;
      rngY.min = -1.1; rngY.max = 1.1; rngY.step = 0.05;
      rngZ.min = 0.1;  rngZ.max = 3.2; rngZ.step = 0.05;
    }
    syncSlidersFromTarget();
  }

  function syncSlidersFromTarget() {
    const t = controls.target;
    if (mode === "wrf") {
      const kx = Math.max(-10, Math.min(10, t.x));
      const ky = Math.max(-9, Math.min(9, -t.z));
      const kz = Math.max(0.2, Math.min(6.5, WRF_Z0_KM + t.y / WRF_Z_EXAG));
      rngX.value = kx.toFixed(1); valX.textContent = `${kx >= 0 ? "+" : ""}${kx.toFixed(1)} km`;
      rngY.value = ky.toFixed(1); valY.textContent = `${ky >= 0 ? "+" : ""}${ky.toFixed(1)} km`;
      rngZ.value = kz.toFixed(1); valZ.textContent = `${kz.toFixed(1)} km`;
    } else {
      const kx = Math.max(-1.1, Math.min(1.1, t.x / CM1_XY));
      const ky = Math.max(-1.1, Math.min(1.1, -t.z / CM1_XY));
      const kz = Math.max(0.1, Math.min(3.2, t.y / CM1_Z));
      rngX.value = kx.toFixed(2); valX.textContent = `${kx >= 0 ? "+" : ""}${kx.toFixed(2)} km`;
      rngY.value = ky.toFixed(2); valY.textContent = `${ky >= 0 ? "+" : ""}${ky.toFixed(2)} km`;
      rngZ.value = kz.toFixed(2); valZ.textContent = `${kz.toFixed(2)} km`;
    }
  }

  function applySlidersToCamera() {
    const kx = Number(rngX.value), ky = Number(rngY.value), kz = Number(rngZ.value);
    const newTarget = mode === "wrf"
      ? new THREE.Vector3(kx, Math.max(0, (kz - WRF_Z0_KM) * WRF_Z_EXAG), -ky)
      : new THREE.Vector3(kx * CM1_XY, kz * CM1_Z, -ky * CM1_XY);
    const delta = newTarget.clone().sub(controls.target);
    controls.target.copy(newTarget);
    camera.position.add(delta);
    syncSlidersFromTarget();
  }

  [rngX, rngY, rngZ].forEach(el => { el.oninput = applySlidersToCamera; });
  axisCard.querySelectorAll("button.nudge").forEach(btn => {
    btn.onclick = () => {
      const ax = btn.dataset.ax, dir = Number(btn.dataset.dir);
      const el = ax === "x" ? rngX : ax === "y" ? rngY : rngZ;
      const step = Number(el.step) * (mode === "wrf" ? 4 : 3);
      el.value = Math.max(Number(el.min), Math.min(Number(el.max), Number(el.value) + dir * step));
      applySlidersToCamera();
    };
  });

  function zoomBy(factor) {
    const offset = camera.position.clone().sub(controls.target);
    offset.setLength(Math.max(controls.minDistance, Math.min(controls.maxDistance, offset.length() * factor)));
    camera.position.copy(controls.target).add(offset);
  }
  navBtns.querySelector("#btn-zoom-in").onclick = () => zoomBy(0.74);
  navBtns.querySelector("#btn-zoom-out").onclick = () => zoomBy(1.35);

  let camAnim = null;
  function flyTo(posArr, tgtArr) {
    camAnim = { startPos: camera.position.clone(), endPos: new THREE.Vector3(...posArr), startTgt: controls.target.clone(), endTgt: new THREE.Vector3(...tgtArr), t: 0 };
  }

  function applyCameraPreset(preset) {
    const c = activeCore;
    if (mode === "wrf") {
      if (preset === "overview") flyTo([16.5, 11.5, 17.5], [0, 1.6, 0]);
      if (preset === "inside")   flyTo([c.x + 4.4, c.yBase + 1.5, c.z + 4.4], [c.x, c.yBase + 2.6, c.z]);
      if (preset === "eye")      flyTo([c.x + 6.4, c.yBase + 3.6, c.z + 6.4], [c.x, c.yBase + 2.2, c.z]);
      if (preset === "top")      flyTo([0, 29.5, 0.01], [0, 0, 0]);
      if (preset === "side")     flyTo([c.x, c.yBase + 3.0, c.z + 14.5], [c.x, c.yBase + 2.5, c.z]);
    } else {
      if (preset === "overview") flyTo([12.5, 9.5, 12.5], [c.x, 3.8, c.z]);
      if (preset === "inside")   flyTo([c.x - 3.2, 1.4, c.z + 4.2], [c.x, 4.2, c.z]);
      if (preset === "eye")      flyTo([c.x + 6.2, 3.6, c.z + 6.2], [c.x, 3.6, c.z]);
      if (preset === "top")      flyTo([c.x, 21.0, c.z + 0.01], [c.x, 0, c.z]);
      if (preset === "side")     flyTo([c.x, 4.6, c.z + 11.5], [c.x, 4.2, c.z]);
    }
  }

  navBtns.querySelector("#btn-cam-reset").onclick = () => applyCameraPreset("overview");
  axisCard.querySelector("#btn-ax-center").onclick = () => applyCameraPreset("overview");
  navBtns.querySelectorAll("button[data-cam]").forEach(b => { b.onclick = () => applyCameraPreset(b.dataset.cam); });

  // Clicking the compass smoothly swings the camera to face due North (keeping current radius & pitch)
  const compassRoseEl = compassHud.querySelector("#compass-rose");
  const compassBearingEl = compassHud.querySelector("#compass-bearing");
  compassHud.onclick = () => {
    const offset = camera.position.clone().sub(controls.target);
    const horizR = Math.hypot(offset.x, offset.z);
    const targetPos = [controls.target.x, camera.position.y, controls.target.z + Math.max(horizR, 0.5)];
    flyTo(targetPos, [controls.target.x, controls.target.y, controls.target.z]);
  };

  function updateCompassHUD() {
    const dx = camera.position.x - controls.target.x;
    const dz = camera.position.z - controls.target.z;
    const deg = Math.atan2(dx, dz) * (180 / Math.PI);
    compassRoseEl.setAttribute("transform", `rotate(${deg.toFixed(1)} 32 32)`);
    // Heading the camera is LOOKING toward (0° = North, 90° = East, 180° = South, 270° = West)
    const lookDeg = ((-deg % 360) + 360) % 360;
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const card = dirs[Math.round(lookDeg / 45) % 8];
    compassBearingEl.textContent = `Facing ${card} · ${Math.round(lookDeg)}°`;
  }

  // =========================================================================
  // 9. MODE, SEPARATED LEGEND & FRAME RENDERING
  // =========================================================================
  const selScenario = topBar.querySelector("#sel-scenario");
  const rngTime = whenBar.querySelector("#rng-time");
  const lblTime = whenBar.querySelector("#lbl-time");
  const btnPlay = whenBar.querySelector("#btn-play");

  function setTourHighlight(id) {
    activeTour = id;
    tourBar.querySelectorAll(".tour-btn").forEach(b => b.setAttribute("aria-pressed", b.dataset.tour === id ? "true" : "false"));
  }

  function updateLifecycleBar(stageIdx) {
    aside.querySelectorAll("#as-lifecycle .lc-step").forEach((el, i) => {
      el.classList.toggle("active", i === stageIdx);
      el.classList.toggle("mature", i === 2 && stageIdx === 2);
      el.classList.toggle("dissip", i === 3 && stageIdx === 3);
    });
    // Also keep the top tour pill visually synced with the active lifecycle stage!
    const autoTour = stageIdx === 0 ? "forming" : stageIdx === 3 ? "dissipate" : (mode === "cm1" ? "eye" : "touchdown");
    setTourHighlight(autoTour);
  }

  function syncModeUI() {
    wrfGroup.visible = mode === "wrf";
    cm1Group.visible = mode === "cm1";
    topBar.querySelector("#btn-mode-wrf").setAttribute("aria-pressed", mode === "wrf" ? "true" : "false");
    topBar.querySelector("#btn-mode-cm1").setAttribute("aria-pressed", mode === "cm1" ? "true" : "false");

    selScenario.innerHTML = "";
    if (mode === "wrf") {
      const names = {
        ctrl: "Real World · Free-Running ERA5",
        obs_guided: "Obs-Guided · PT. Kahatex Corridor (0.9 km)",
        nofactory: "What If? Full-Day Rice Paddies (No Urban Belt)",
        nofactory_diurnal: "What If? Full-Day Rice Paddies (No Urban Belt)",
        flatcaldera: "What If? Volcanoes Flattened by 50%",
        ...wrfCustomLabels,
      };
      for (const k of wrfScenarioOrder) {
        const opt = document.createElement("option");
        opt.value = k; opt.textContent = names[k] || k;
        if (k === wrfScenario) opt.selected = true;
        selScenario.appendChild(opt);
      }
      rngTime.max = wrfCubeData.times.length - 1;
      frameIdx = Math.min(frameIdx, wrfCubeData.times.length - 1);
      rngTime.value = frameIdx;

      legendCard.querySelector("#leg-body").innerHTML = `
        <h4>Evolving Storm &amp; Atmosphere</h4>
        <div class="leg-row"><span class="sw cone-sw" style="border-top-color:#3d4754;"></span>Billowing Funnel (Pale Mist → Charcoal)</div>
        <div class="leg-row"><span class="sw" style="background:#26292e;"></span>Airborne Roofing Debris (Seng) &amp; Mist Skirt</div>
        <div class="leg-row"><span class="sw" style="background:#cbd5e1;border:1px solid #64748b;"></span>3D Storm Clouds &amp; Wispy Rain Curtains</div>
        <div class="leg-row"><span class="sw" style="background:rgba(14,165,233,0.45);border:1.5px solid #0284c7;"></span>Rain-Cooled Cold Pool &amp; Gust Front (ΔT &le; −1.5 °C)</div>
        <div class="leg-row"><span class="sw ring-sw" style="border-color:#a2431a;"></span>Simulated WRF Core &amp; Ground Path</div>
        <div class="leg-row"><span class="sw" style="background:rgba(250,204,21,0.65);border:1.5px solid #ca8a04;"></span>Observed ITB Damage Swath (NW → SE · 4 km)</div>
        <hr class="leg-divider" />
        <h4>Ground, Land Cover &amp; BIG Borders</h4>
        <div class="leg-row"><span class="sw" style="background:#ad473b;"></span>Built-Up Urban &amp; Industrial Area</div>
        <div class="leg-row"><span class="sw" style="background:#8a9e52;"></span>Cool Flooded Rice Paddies (Sawah)</div>
        <div class="leg-row"><span class="sw" style="background:#2b5c38;"></span>Volcanic Mountain Forest</div>
        <div class="leg-row"><span class="sw" style="background:#f59e0b;height:3px;"></span>Kabupaten / Kota Border (BIG)</div>
        <div class="leg-row"><span class="sw" style="background:#e2e8f0;height:2px;border:1px solid #94a3b8;"></span>Kecamatan Border &amp; Labels (BIG)</div>
        <div style="margin-top:0.35rem;padding-top:0.32rem;border-top:1px dashed #d6d3c8;font-size:0.68rem;line-height:1.35;color:#52514e;"><strong>Note:</strong> Funnel width (~3×) &amp; vertical height (~1.8×) are enlarged for visibility across the 23 km valley (actual core ~150 m).</div>
      `;
    } else {
      const opts = [
        ["ctrl", "Real World · Warm Urban Air (Factories)"],
        ["coolsawah", "What If? Cool Rice-Paddy Air (−2.5 °C)"],
      ];
      for (const [k, label] of opts) {
        const opt = document.createElement("option");
        opt.value = k; opt.textContent = label;
        if (k === cm1Scenario) opt.selected = true;
        selScenario.appendChild(opt);
      }
      rngTime.max = cm1CubeData.times_min.length - 1;
      frameIdx = Math.min(frameIdx, cm1CubeData.times_min.length - 1);
      rngTime.value = frameIdx;

      legendCard.querySelector("#leg-body").innerHTML = `
        <h4>25 m Vortex Core Environment</h4>
        <div class="leg-row"><span class="sw cone-sw" style="border-top-color:#3d4754;"></span>Ragged Charcoal Funnel &amp; Mist Skirt</div>
        <div class="leg-row"><span class="sw" style="background:#26292e;"></span>Orbiting Roofing Debris Halo</div>
        <div class="leg-row"><span class="sw" style="background:#cbd5e1;"></span>Lowering Wall Cloud &amp; Rain Curtain</div>
        <div class="leg-row"><span class="sw" style="background:#2968ad;"></span>Cold-Pool Outflow on Floor (−5.4 °C)</div>
        <div class="leg-row"><span class="sw" style="background:#b87542;"></span>Radar Hook Echo (&ge; 50 dBZ)</div>
        <hr class="leg-divider" />
        <h4>Ground Scale</h4>
        <div class="leg-row"><span class="sw" style="background:#475569;"></span>250 m · 500 m · 1 km Distance Rings</div>
        <div style="margin-top:0.35rem;padding-top:0.32rem;border-top:1px dashed #d6d3c8;font-size:0.68rem;line-height:1.35;color:#52514e;"><strong>Note:</strong> Volumetric funnel cloud is stylized for 3D clarity; distance rings mark true horizontal scale (~150 m core).</div>
      `;
    }
    configureAxisSlidersForMode();
    renderFrame();
    window.dispatchEvent(new CustomEvent("ai2les-scenario", { detail: { mode, scenario: mode === "wrf" ? wrfScenario : cm1Scenario } }));
  }

  function renderFrame() {
    const efEl = aside.querySelector("#as-ef");
    const envEl = aside.querySelector("#as-env");

    if (mode === "wrf") {
      const frames = wrfCubeData.scenarios[wrfScenario];
      const track = wrfTracks[wrfScenario];
      if (!frames || !track) return;
      const idx = Math.min(frameIdx, frames.length - 1);
      const f = frames[idx];
      const tr = track[idx];
      const lc = computeWrfLifecycle(idx, track, frames);
      const clk = formatWrfClock(f.t);
      const wib = clk.wib;
      const stepNote = wrfDtMin <= 0.3 ? " · 15 s step" : "";
      lblTime.innerHTML = `${clk.wib} <small>${clk.utc}${stepNote}</small>`;

      const cldFrac = f.cld_frac ?? Math.min(1, (idx * wrfDtMin) / 40);
      updateAtmosphereLighting(0.10 + 0.90 * Math.min(1, cldFrac * 1.15));
      updateWrfTerrainMesh(f);

      const kmh = Math.round(f.vk0_max * 3.6);
      wrfFunnel.position.set(tr.x, tr.yTerr, -tr.y);
      wrfFunnel.userData.lc = showVort ? lc : null;
      wrfFunnel.userData.badge.updateText(`${lc.stageName} · ${kmh} km/h`);

      activeCore = {
        x: tr.x, yBase: tr.yTerr, z: -tr.y,
        h: wrfFunnel.userData.maxH,
        rBot: wrfFunnel.userData.rBot * lc.widthMul,
        rTop: wrfFunnel.userData.rTop * lc.widthMul,
        spinRate: 0.4 + Math.min(1.4, f.max_cyc / 0.055),
        descent: lc.descent, bend: lc.bend, touching: lc.touching, opacity: lc.opacity,
      };

      const startTrack = Math.max(wrfMinToIdx(14), tr.firstIdx ?? wrfMinToIdx(14));
      const endTrack = Math.min(track.length - 1, tr.lastIdx ?? (track.length - 1));
      const pastEnd = Math.min(idx, endTrack);
      const pastPts = pastEnd >= startTrack ? track.slice(startTrack, pastEnd + 1).map(p => new THREE.Vector3(p.x, p.yTerr + 0.14, -p.y)) : [];
      wrfPastTube = updateTrackTube(wrfGroup, wrfPastTube, pastPts, 0.085);
      if (wrfPastTube) wrfPastTube.visible = showVort;

      const futStart = Math.max(startTrack, idx);
      const futPts = futStart < endTrack ? track.slice(futStart, endTrack + 1).map(p => new THREE.Vector3(p.x, p.yTerr + 0.12, -p.y)) : [];
      if (showVort && futPts.length >= 2 && idx >= startTrack) {
        wrfTrackFutureLine.geometry.dispose();
        wrfTrackFutureLine.geometry = new THREE.BufferGeometry().setFromPoints(futPts);
        wrfTrackFutureLine.computeLineDistances();
        wrfTrackFutureLine.visible = true;
      } else {
        wrfTrackFutureLine.visible = false;
      }

      // Smooth 60-fps interpolated cloud canopy & falling rain curtains (zero frame-to-frame popping!)
      updateWrfCloudsAndRainSmooth(idx, idx, 0);

      wrfPartPts.visible = showParticles;
      rebuildAdminLayer(wrfScenario);
      adminGroup.visible = showAdmin;
      wrfCage.visible = showCubeFrame;

      updateLifecycleBar(lc.stageIdx);
      aside.querySelector("#as-kicker").textContent = "WHOLE VALLEY · 111 m REAL TERRAIN";
      aside.querySelector("#as-title").textContent = "East Bandung Basin";
      aside.querySelector("#as-sub").textContent = selScenario.options[selScenario.selectedIndex]?.textContent || wrfScenario;
      efEl.className = `ef-status ${lc.stageIdx === 2 ? "ef1" : lc.stageIdx === 1 ? "ef0" : ""}`;
      efEl.innerHTML = `<span class="ef-dot"></span><span>${lc.stageName}</span>`;
      let cpMinVal = f.dt2_min ?? 0;
      if (f.dt2_s) {
        const flat = f.dt2_s.flat().sort((a, b) => a - b);
        cpMinVal = flat[Math.min(flat.length - 1, Math.floor(flat.length * 0.05))];
      }
      envEl.innerHTML = `<span>Clouds: <b>${Math.round(cldFrac * 100)}%</b></span><span>Rain: <b>${(f.rain_max ?? 0).toFixed(0)} mm/h</b></span><span>Cold Pool (p5): <b>${cpMinVal.toFixed(1)} °C</b></span>`;

      aside.querySelector("#as-nums").innerHTML = `
        <div class="num"><div class="v hot">${kmh}<small>km/h</small></div><div class="k">Fastest low-level wind (${f.vk0_max.toFixed(1)} m/s)</div></div>
        <div class="num"><div class="v cyc">${f.max_cyc.toFixed(3)}<small>s⁻¹</small></div><div class="k">Clockwise spin speed (−ζ)</div></div>
        <div class="num"><div class="v">${f.max_w.toFixed(1)}<small>m/s</small></div><div class="k">Storm updraft lift</div></div>
        <div class="num"><div class="v">${f.dp_min.toFixed(2)}<small>hPa</small></div><div class="k">Vortex pressure drop</div></div>
      `;
      aside.querySelector("#sp1-title").textContent = "Clockwise Spin Across the Hour (15:06–16:06 WIB)";
      aside.querySelector("#sp2-title").textContent = "Storm Updraft Lift Speed (m/s)";
      renderSparkline(aside.querySelector("#sp1"), frames.map(d => d.max_cyc), idx, "#1d5fb0", 0, 0.095, 0.05, "Severe funnel spin");
      renderSparkline(aside.querySelector("#sp2"), frames.map(d => d.max_w), idx, "#a2431a", 0, 42);

      const tourObj = STORY_STEPS.find(s => s.id === activeTour);
      if (tourObj && tourObj.mode === "wrf" && wrfMinToIdx(tourObj.tMin) === idx && tourObj.scenario === wrfScenario) {
        aside.querySelector("#as-notes").innerHTML = tourObj.note;
      } else {
        aside.querySelector("#as-notes").innerHTML = lc.stageIdx === 0
          ? `<b>Stage 1, Forming (${wib}):</b> Bright afternoon sky (${Math.round(cldFrac * 100)}% cloud). Cumulus towers build over Mt. Manglayang before any funnel descends.`
          : lc.stageIdx === 1
          ? `<b>Stage 2, Funnel descending (${wib}):</b> A pale misty-grey funnel stretches downward from the darkening cloud deck as rain curtains start (${(f.rain_max ?? 0).toFixed(0)} mm/h).`
          : lc.stageIdx === 2
          ? `<b>Stage 3, Mature touchdown (${wib}):</b> The column thickens into dark charcoal grey with a misty ground skirt and tumbling roofing debris while a <b>${(f.dt2_min ?? 0).toFixed(1)} °C</b> cold pool spreads across the floor.`
          : `<b>Stage 4, Roping out and dissipating (${wib}):</b> Cool outflow air cuts off inflow beneath the storm, bending the funnel into a thin pale rope that lifts and vanishes.`;
      }
    } else {
      const frames = cm1CubeData.runs[cm1Scenario];
      const track = cm1Tracks[cm1Scenario];
      const idx = Math.min(frameIdx, frames.length - 1);
      const f = frames[idx];
      const tr = track[idx];
      const lc = computeCm1Lifecycle(idx, frames);
      const kmh = Math.round(f.v10_max * 3.6);
      const cm1StepNote = cm1DtMin <= 0.3 ? " · 15 s step" : "";
      lblTime.innerHTML = `${formatCm1Time(f.t)} <small>${lc.stageName}${cm1StepNote}</small>`;

      const stormDark = Math.min(1, 0.18 + (f.dbz_max ?? 0) / 85 + (f.clouds?.length ?? 0) / 380);
      updateAtmosphereLighting(stormDark);
      updateCm1Floor(f);

      cm1Funnel.position.set(tr.x * CM1_XY, 0.04, -tr.y * CM1_XY);
      cm1Funnel.userData.lc = showVort ? lc : null;
      cm1Funnel.userData.badge.updateText(`${lc.stageName} · ${kmh} km/h`);

      activeCore = {
        x: tr.x * CM1_XY, yBase: 0.04, z: -tr.y * CM1_XY,
        h: cm1Funnel.userData.maxH,
        rBot: cm1Funnel.userData.rBot * lc.widthMul,
        rTop: cm1Funnel.userData.rTop * lc.widthMul,
        spinRate: 0.35 + Math.min(2.2, f.v10_max / 18),
        descent: lc.descent, bend: lc.bend, touching: lc.touching, opacity: lc.opacity,
      };

      const startT = cm1MinToIdx(8);
      const pastPts = idx >= startT ? track.slice(startT, idx + 1).map(p => new THREE.Vector3(p.x * CM1_XY, 0.07, -p.y * CM1_XY)) : [];
      cm1PastTube = updateTrackTube(cm1Group, cm1PastTube, pastPts, 0.055);
      if (cm1PastTube) cm1PastTube.visible = showVort;

      const clds = f.clouds || [];
      const nC = Math.min(clds.length, MAX_CLD);
      for (let i = 0; i < MAX_CLD; i++) {
        if (i < nC) {
          const [cx, cy, cz] = clds[i];
          cm1CldPos[i * 3]     = cx * CM1_XY;
          cm1CldPos[i * 3 + 1] = cz * CM1_Z;
          cm1CldPos[i * 3 + 2] = -cy * CM1_XY;
          const tone = 0.26 + 0.54 * Math.min(1, cz / 3.0);
          cm1CldCol[i * 3] = tone * 0.94; cm1CldCol[i * 3 + 1] = tone * 0.96; cm1CldCol[i * 3 + 2] = tone;
        } else {
          cm1CldPos[i * 3 + 1] = -999;
        }
      }
      cm1CldGeo.attributes.position.needsUpdate = true;
      cm1CldGeo.attributes.color.needsUpdate = true;
      cm1CloudPts.visible = showClouds;

      const rns = f.rain_3d || [];
      const stepR = Math.max(1, Math.ceil(rns.length / MAX_RN));
      let rCount = 0;
      for (let i = 0; i < rns.length && rCount < MAX_RN; i += stepR) {
        const [rx, ry, rz, qrv] = rns[i];
        const spr = cm1RainSprites[rCount++];
        const baseY = Math.max(1.0, rz * CM1_Z * 0.72);
        spr.position.set(rx * CM1_XY, baseY, -ry * CM1_XY);
        spr.scale.set(1.1 + Math.min(1.4, qrv * 0.25), Math.max(1.8, rz * CM1_Z * 0.9), 1);
        spr.material.opacity = Math.min(0.55, 0.22 + qrv * 0.08);
        spr.userData.baseY = baseY;
        spr.visible = showClouds;
      }
      for (let i = rCount; i < MAX_RN; i++) cm1RainSprites[i].visible = false;
      cm1RainGroup.visible = showClouds;

      cm1PartPts.visible = showParticles;
      cm1Cage.visible = showCubeFrame;

      updateLifecycleBar(lc.stageIdx);
      aside.querySelector("#as-kicker").textContent = "VORTEX CORE MICROSCOPE · 25 m GRID";
      aside.querySelector("#as-title").textContent = cm1Scenario === "ctrl" ? "Real World (Hot Factory Air)" : "What If? Cool Rice-Paddy Air";
      aside.querySelector("#as-sub").textContent = cm1Scenario === "ctrl" ? "Warm urban boundary layer + caldera shear" : "Same mountain wind, −2.5 °C cooler near ground";

      const efCls = f.v10_max >= 37.5 ? "ef1" : f.v10_max >= 29 ? "ef0" : "";
      efEl.className = `ef-status ${efCls}`;
      efEl.innerHTML = `<span class="ef-dot"></span><span>${lc.stageName} · ${kmh} km/h</span>`;
      envEl.innerHTML = `<span>Radar Peak: <b>${(f.dbz_max ?? 0).toFixed(0)} dBZ</b></span><span>Cold Pool: <b>${(f.thp_min ?? 0).toFixed(1)} °C</b></span><span>Cloud Base: <b>${clds.length ? "Lowered" : "Clear"}</b></span>`;

      aside.querySelector("#as-nums").innerHTML = `
        <div class="num"><div class="v hot">${kmh}<small>km/h</small></div><div class="k">Ground wind (${f.v10_max.toFixed(1)} m/s)</div></div>
        <div class="num"><div class="v cyc">${f.cyc_max.toFixed(2)}<small>s⁻¹</small></div><div class="k">Core clockwise spin (−ζ)</div></div>
        <div class="num"><div class="v">${f.dp_min.toFixed(1)}<small>hPa</small></div><div class="k">Suction vacuum in core</div></div>
        <div class="num"><div class="v">${f.w_max.toFixed(1)}<small>m/s</small></div><div class="k">Funnel wall updraft</div></div>
      `;
      aside.querySelector("#sp1-title").textContent = "Ground-Level Wind Speed (km/h)";
      aside.querySelector("#sp2-title").textContent = "Clockwise Core Spin Speed (s⁻¹)";
      renderSparkline(aside.querySelector("#sp1"), frames.map(d => d.v10_max * 3.6), idx, "#a2431a", 0, 148, 104.4, "EF0 (105 km/h)");
      renderSparkline(aside.querySelector("#sp2"), frames.map(d => d.cyc_max), idx, "#1d5fb0", 0, 4.8);

      const tourObj = STORY_STEPS.find(s => s.id === activeTour);
      if (tourObj && tourObj.mode === "cm1" && cm1MinToIdx(tourObj.tMin) === idx && tourObj.scenario === cm1Scenario) {
        aside.querySelector("#as-notes").innerHTML = tourObj.note;
      } else {
        const cmT = formatCm1Time(f.t);
        aside.querySelector("#as-notes").innerHTML = lc.stageIdx === 0
          ? `<b>Stage 1, Clear inflow (${cmT}):</b> Warm air converges along the shear boundary before cloud condensation begins. No funnel exists yet.`
          : lc.stageIdx === 1
          ? `<b>Stage 2, Wall cloud lowering (${cmT}):</b> Real cloud water condenses overhead and a translucent pale-grey funnel descends toward the surface.`
          : lc.stageIdx === 2
          ? `<b>Stage 3, Mature touchdown (${cmT}):</b> A dark charcoal-grey column spins at <b>${kmh} km/h</b> with <b>${f.dp_min.toFixed(1)} hPa</b> suction, kicking up a wide pale mist skirt and tumbling roofing debris.`
          : `<b>Stage 4, Cold-pool undercut and rope-out (${cmT}):</b> The blue <b>${(f.thp_min ?? 0).toFixed(1)} °C</b> cold pool spreads across the floor, severing inflow so the funnel thins into a pale rope, lifts, and dissolves.`;
      }
    }
  }

  async function jumpToState({ mode: m, scenario, frameIdx: idx, tMin, preset = "overview", tourId = null }) {
    const reqId = ++scenarioReqSeq;
    const nextMode = m || mode;
    if (nextMode === "wrf" && scenario) {
      await ensureWrfScenarioLoaded(scenario);
      if (reqId !== scenarioReqSeq) return;
    }
    mode = nextMode;
    if (scenario) {
      if (mode === "wrf") wrfScenario = scenario;
      else cm1Scenario = scenario;
    }
    if (typeof tMin === "number") {
      frameIdx = mode === "wrf" ? wrfMinToIdx(tMin) : cm1MinToIdx(tMin);
      smoothT = frameIdx;
    } else if (typeof idx === "number") {
      frameIdx = idx;
      smoothT = idx;
    }
    setTourHighlight(tourId);
    syncModeUI();
    if (preset) applyCameraPreset(preset);
  }
  screen.jumpToState = jumpToState;

  tourBar.querySelectorAll(".tour-btn").forEach(btn => {
    btn.onclick = () => {
      const s = STORY_STEPS.find(x => x.id === btn.dataset.tour);
      if (s) jumpToState({ mode: s.mode, scenario: s.scenario, tMin: s.tMin, preset: s.preset, tourId: s.id });
    };
  });

  topBar.querySelector("#btn-mode-wrf").onclick = () => jumpToState({ mode: "wrf", tMin: 38, preset: "overview" });
  topBar.querySelector("#btn-mode-cm1").onclick = () => jumpToState({ mode: "cm1", tMin: 13, preset: "overview" });
  selScenario.onchange = async () => {
    const reqId = ++scenarioReqSeq;
    setTourHighlight(null);
    const chosen = selScenario.value;
    if (mode === "wrf") {
      await ensureWrfScenarioLoaded(chosen);
      if (reqId !== scenarioReqSeq) return;
      wrfScenario = chosen;
    } else {
      cm1Scenario = chosen;
    }
    renderFrame();
    window.dispatchEvent(new CustomEvent("ai2les-scenario", { detail: { mode, scenario: mode === "wrf" ? wrfScenario : cm1Scenario } }));
  };
  topBar.querySelector("#chk-vort").onchange = e => { showVort = e.target.checked; renderFrame(); };
  topBar.querySelector("#chk-cld").onchange  = e => { showClouds = e.target.checked; renderFrame(); };
  topBar.querySelector("#chk-env").onchange  = e => { showEnv = e.target.checked; renderFrame(); };
  topBar.querySelector("#chk-part").onchange = e => { showParticles = e.target.checked; renderFrame(); };
  topBar.querySelector("#chk-admin").onchange = e => { showAdmin = e.target.checked; renderFrame(); };
  topBar.querySelector("#chk-box").onchange  = e => { showCubeFrame = e.target.checked; renderFrame(); };

  aside.querySelectorAll("#as-lifecycle .lc-step").forEach(btn => {
    btn.onclick = () => {
      const st = Number(btn.dataset.lc);
      const targetIdx = mode === "wrf" ? wrfMinToIdx([6, 18, 38, 52][st]) : cm1MinToIdx([2, 6, 13, 20][st]);
      frameIdx = targetIdx;
      smoothT = targetIdx;
      rngTime.value = frameIdx;
      renderFrame();
    };
  });

  const onSliderChange = () => {
    frameIdx = Number(rngTime.value);
    smoothT = frameIdx;
    renderFrame();
  };
  rngTime.addEventListener("input", onSliderChange);
  rngTime.addEventListener("change", onSliderChange);
  whenBar.querySelector("#btn-prev").onclick = () => {
    setTourHighlight(null);
    const n = mode === "wrf" ? wrfCubeData.times.length : cm1CubeData.times_min.length;
    frameIdx = (frameIdx - 1 + n) % n; smoothT = frameIdx; rngTime.value = frameIdx; renderFrame();
  };
  whenBar.querySelector("#btn-next").onclick = () => {
    setTourHighlight(null);
    const n = mode === "wrf" ? wrfCubeData.times.length : cm1CubeData.times_min.length;
    frameIdx = (frameIdx + 1) % n; smoothT = frameIdx; rngTime.value = frameIdx; renderFrame();
  };
  btnPlay.onclick = () => {
    playing = !playing;
    btnPlay.textContent = playing ? "⏸ Pause" : "▶ Play";
    btnPlay.classList.toggle("playing", playing);
  };
  whenBar.querySelectorAll("button[data-spd]").forEach(b => {
    b.onclick = () => {
      speed = Number(b.dataset.spd);
      whenBar.querySelectorAll("button[data-spd]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
    };
  });

  controls.addEventListener("change", () => { if (!camAnim) syncSlidersFromTarget(); });

  // =========================================================================
  // 10. ANIMATION LOOP (Volumetric Funnel + Swirling Wind Particles)
  // =========================================================================
  function stepParticles(nowSec) {
    const c = activeCore;
    if (mode === "wrf") animateVolumetricTornado(wrfFunnel, nowSec, c.spinRate);
    else animateVolumetricTornado(cm1Funnel, nowSec, c.spinRate);

    if (mode === "wrf" && showParticles) {
      const scFrames = wrfCubeData.scenarios[wrfScenario];
      if (!scFrames || !scFrames.length) return;
      const f = scFrames[Math.min(frameIdx, scFrames.length - 1)];
      const uG = f.u_s, vG = f.v_s;
      const nyG = uG.length, nxG = uG[0].length;
      const pos = wrfPartGeo.attributes.position.array;
      const col = wrfPartGeo.attributes.color.array;

      for (let i = 0; i < N_WRF_PART; i++) {
        const m = wrfPartMeta[i];
        if (m.isCone && c.opacity > 0.05 && c.descent > 0.1) {
          m.u += 0.007 * c.spinRate;
          if (m.u > 1.0) { m.u = 0; m.ang = Math.random() * Math.PI * 2; m.rOff = 0.78 + Math.random() * 0.9; }
          const rBase = (c.rBot + (c.rTop - c.rBot) * Math.pow(m.u, 1.65)) * m.rOff * 1.45;
          m.ang += (0.11 - 0.04 * m.u) * c.spinRate;
          const yFromTop = (1 - m.u) * (c.h * c.descent);
          const sOff = Math.sin((1 - m.u) * Math.PI) * (c.bend * c.h * 0.38) + (1 - m.u) * c.bend * c.h * 0.32;
          pos[i * 3]     = c.x + sOff + Math.cos(m.ang) * rBase;
          pos[i * 3 + 1] = c.yBase + c.h - yFromTop;
          pos[i * 3 + 2] = c.z + sOff * 0.35 + Math.sin(m.ang) * rBase;
          const dark = c.touching && m.u < 0.32;
          col[i * 3] = dark ? 0.24 : 0.72; col[i * 3 + 1] = dark ? 0.27 : 0.76; col[i * 3 + 2] = dark ? 0.30 : 0.80;
        } else {
          m.age += 1;
          const fi = Math.max(0, Math.min(nxG - 1, Math.floor(((m.x - x_min) / (x_max - x_min)) * nxG)));
          const fj = Math.max(0, Math.min(nyG - 1, Math.floor(((m.y - y_min) / (y_max - y_min)) * nyG)));
          m.x += uG[fj][fi] * 0.009;
          m.y += vG[fj][fi] * 0.009;
          if (m.age > 130 || Math.abs(m.x) > 11.2 || Math.abs(m.y) > 9.6) {
            m.x = (Math.random() - 0.5) * 21; m.y = (Math.random() - 0.5) * 18; m.z = 0.35 + Math.random() * 1.8; m.age = 0;
          }
          pos[i * 3] = m.x; pos[i * 3 + 1] = m.z; pos[i * 3 + 2] = -m.y;
          col[i * 3] = 0.22; col[i * 3 + 1] = 0.28; col[i * 3 + 2] = 0.35;
        }
      }
      wrfPartGeo.attributes.position.needsUpdate = true;
      wrfPartGeo.attributes.color.needsUpdate = true;
    } else if (mode === "cm1" && showParticles) {
      const f = cm1CubeData.runs[cm1Scenario][Math.min(frameIdx, cm1CubeData.times_min.length - 1)];
      const uG = f.u10, vG = f.v10;
      const nyG = uG.length, nxG = uG[0].length;
      const pos = cm1PartGeo.attributes.position.array;
      const col = cm1PartGeo.attributes.color.array;

      for (let i = 0; i < N_CM1_PART; i++) {
        const m = cm1PartMeta[i];
        if (m.isCone && c.opacity > 0.05 && c.descent > 0.1) {
          m.u += 0.0075 * c.spinRate;
          if (m.u > 1.0) { m.u = 0; m.ang = Math.random() * Math.PI * 2; m.rOff = 0.72 + Math.random() * 0.95; }
          const rBase = (c.rBot + (c.rTop - c.rBot) * Math.pow(m.u, 1.65)) * m.rOff * 1.45;
          m.ang += (0.14 - 0.05 * m.u) * c.spinRate;
          const yFromTop = (1 - m.u) * (c.h * c.descent);
          const sOff = Math.sin((1 - m.u) * Math.PI) * (c.bend * c.h * 0.38) + (1 - m.u) * c.bend * c.h * 0.32;
          pos[i * 3]     = c.x + sOff + Math.cos(m.ang) * rBase;
          pos[i * 3 + 1] = c.yBase + c.h - yFromTop;
          pos[i * 3 + 2] = c.z + sOff * 0.35 + Math.sin(m.ang) * rBase;
          const dark = c.touching && m.u < 0.35;
          col[i * 3] = dark ? 0.22 : 0.68; col[i * 3 + 1] = dark ? 0.25 : 0.72; col[i * 3 + 2] = dark ? 0.29 : 0.76;
        } else {
          m.age += 1;
          const fi = Math.max(0, Math.min(nxG - 1, Math.floor(((m.x + 1.15) / 2.3) * nxG)));
          const fj = Math.max(0, Math.min(nyG - 1, Math.floor(((m.y + 1.15) / 2.3) * nyG)));
          const u = uG[fj][fi], v = vG[fj][fi];
          m.x += u * 0.0012; m.y += v * 0.0012;
          if (m.age > 105 || Math.abs(m.x) > 1.12 || Math.abs(m.y) > 1.12) {
            const ang = Math.random() * Math.PI * 2, r = 0.20 + Math.random() * 0.92;
            m.x = c.x / CM1_XY + Math.cos(ang) * r; m.y = -c.z / CM1_XY + Math.sin(ang) * r; m.z = 0.05 + Math.random() * 0.35; m.age = 0;
          }
          pos[i * 3] = m.x * CM1_XY; pos[i * 3 + 1] = m.z * CM1_Z + 0.05; pos[i * 3 + 2] = -m.y * CM1_XY;
          col[i * 3] = 0.24; col[i * 3 + 1] = 0.29; col[i * 3 + 2] = 0.35;
        }
      }
      cm1PartGeo.attributes.position.needsUpdate = true;
      cm1PartGeo.attributes.color.needsUpdate = true;
    }
  }

  let lastAnimMs = performance.now(), animId = null;
  let smoothT = frameIdx;
  let lastRenderedStage = -1;

  function resize() {
    const w = stage.clientWidth || 860, h = stage.clientHeight || 580;
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  function updateSmoothGliding(dtSec) {
    const n = mode === "wrf" ? wrfCubeData.times.length : cm1CubeData.times_min.length;
    const framesPerSec = mode === "wrf" ? (3.6 / wrfDtMin) : (1.8 / cm1DtMin);
    if (playing) {
      // Constant physical playback speed (~3.6 sim-min/s in WRF, ~1.8 sim-min/s in CM1 at 1x)
      smoothT += dtSec * framesPerSec * speed;
      if (smoothT >= n - 0.05) smoothT = 0;
      const newIdx = Math.min(n - 1, Math.floor(smoothT + 0.001));
      if (newIdx !== frameIdx) {
        frameIdx = newIdx;
        rngTime.value = frameIdx;
        renderFrame();
      }
    } else {
      if (Math.abs(smoothT - frameIdx) > (4.0 / (mode === "wrf" ? wrfDtMin : cm1DtMin))) smoothT = frameIdx;
      else smoothT += (frameIdx - smoothT) * Math.min(1, dtSec * 12.0);
    }

    const i0 = Math.max(0, Math.min(n - 1, Math.floor(smoothT)));
    const i1 = Math.min(n - 1, i0 + 1);
    const a = smoothT - i0;

    if (mode === "wrf") {
      const frames = wrfCubeData.scenarios[wrfScenario];
      const track = wrfTracks[wrfScenario];
      if (!frames || !track) return;
      updateWrfCloudsAndRainSmooth(i0, i1, a);
      const gx = track[i0].x * (1 - a) + track[i1].x * a;
      const gy = track[i0].y * (1 - a) + track[i1].y * a;
      const yT = sampleTerrainY(gx, gy, wrfScenario);
      const lc = computeWrfLifecycle(smoothT, track, frames);
      wrfFunnel.position.set(gx, yT, -gy);
      wrfFunnel.userData.lc = showVort ? lc : null;
      if (lc.stageIdx !== lastRenderedStage) {
        lastRenderedStage = lc.stageIdx;
        updateLifecycleBar(lc.stageIdx);
      }
      activeCore.x = gx; activeCore.yBase = yT; activeCore.z = -gy;
      activeCore.descent = lc.descent; activeCore.bend = lc.bend;
      activeCore.touching = lc.touching; activeCore.opacity = lc.opacity;
      activeCore.rBot = wrfFunnel.userData.rBot * lc.widthMul;
      activeCore.rTop = wrfFunnel.userData.rTop * lc.widthMul;
    } else {
      const frames = cm1CubeData.runs[cm1Scenario];
      const track = cm1Tracks[cm1Scenario];
      const gx = (track[i0].x * (1 - a) + track[i1].x * a) * CM1_XY;
      const gy = (track[i0].y * (1 - a) + track[i1].y * a) * CM1_XY;
      const lc = computeCm1Lifecycle(smoothT, frames);
      cm1Funnel.position.set(gx, 0.04, -gy);
      cm1Funnel.userData.lc = showVort ? lc : null;
      if (lc.stageIdx !== lastRenderedStage) {
        lastRenderedStage = lc.stageIdx;
        updateLifecycleBar(lc.stageIdx);
      }
      activeCore.x = gx; activeCore.yBase = 0.04; activeCore.z = -gy;
      activeCore.descent = lc.descent; activeCore.bend = lc.bend;
      activeCore.touching = lc.touching; activeCore.opacity = lc.opacity;
      activeCore.rBot = cm1Funnel.userData.rBot * lc.widthMul;
      activeCore.rTop = cm1Funnel.userData.rTop * lc.widthMul;
    }
  }

  function animate(now) {
    animId = requestAnimationFrame(animate);
    const dtSec = Math.min(0.08, (now - lastAnimMs) * 0.001);
    lastAnimMs = now;
    updateSmoothGliding(dtSec);
    if (camAnim) {
      camAnim.t = Math.min(1, camAnim.t + 0.05);
      const ease = 1 - Math.pow(1 - camAnim.t, 3);
      camera.position.lerpVectors(camAnim.startPos, camAnim.endPos, ease);
      controls.target.lerpVectors(camAnim.startTgt, camAnim.endTgt, ease);
      syncSlidersFromTarget();
      if (camAnim.t >= 1) camAnim = null;
    }
    stepParticles(now * 0.001);
    controls.update();
    updateCompassHUD();
    renderer.render(scene, camera);
  }

  syncModeUI();
  resize();
  animate(performance.now());

  screen.dispose = () => {
    cancelAnimationFrame(animId);
    ro.disconnect();
    renderer.dispose();
  };

  return screen;
}
