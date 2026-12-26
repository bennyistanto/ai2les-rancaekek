import * as d3 from "d3";

const HOT = "#a2431a";
const CYC = "#1d5fb0";
const INK = "#191918";
const INK2 = "#54534e";
const INK3 = "#898781";
const RULE = "#e1e0d9";

function utcToWib(ts) {
  const [h, m] = ts.split(":").map(Number);
  return `${String((h + 7) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function lerpRgb(c1, c2, t) {
  const f = clamp(t, 0, 1);
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * f),
    Math.round(c1[1] + (c2[1] - c1[1]) * f),
    Math.round(c1[2] + (c2[2] - c1[2]) * f),
  ];
}

// Diverging editorial blue <-> warm paper <-> terracotta
function colorDiverging(val, vmin, vmax) {
  const neg = [25, 86, 166];     // deep cool blue
  const negMid = [134, 184, 224];
  const mid = [250, 249, 245];   // warm paper neutral
  const posMid = [235, 164, 118];
  const pos = [162, 67, 26];     // terracotta hot
  if (val < 0) {
    const t = clamp(-val / Math.abs(vmin), 0, 1);
    return t < 0.5 ? lerpRgb(mid, negMid, t * 2) : lerpRgb(negMid, neg, (t - 0.5) * 2);
  }
  const t = clamp(val / vmax, 0, 1);
  return t < 0.5 ? lerpRgb(mid, posMid, t * 2) : lerpRgb(posMid, pos, (t - 0.5) * 2);
}

// Pressure suction (0 down to -15 hPa)
function colorSuction(val) {
  const t = clamp(-val / 14.0, 0, 1);
  const c0 = [250, 249, 245];
  const c1 = [216, 174, 206];
  const c2 = [138, 43, 98];
  return t < 0.45 ? lerpRgb(c0, c1, t / 0.45) : lerpRgb(c1, c2, (t - 0.45) / 0.55);
}

// Cloud + rain composite (clean sky -> slate cloud -> cobalt rain curtain)
function colorCloudRain(qc, qr) {
  const sky = [243, 247, 250];
  const cld = [148, 161, 174];
  const darkCld = [76, 88, 102];
  const rain = [33, 96, 172];
  let rgb = sky;
  if (qc > 0.08) {
    const tc = clamp((qc - 0.08) / 1.8, 0, 1);
    rgb = tc < 0.55 ? lerpRgb(sky, cld, tc / 0.55) : lerpRgb(cld, darkCld, (tc - 0.55) / 0.45);
  }
  if (qr > 0.25) {
    const tr = clamp((qr - 0.25) / 3.8, 0, 1);
    rgb = lerpRgb(rgb, rain, tr * 0.82);
  }
  return rgb;
}

// Bilinear sampler for smooth Canvas painting
function sampleGrid(grid, fx, fz) {
  const nz = grid.length;
  const nx = grid[0].length;
  const x0 = clamp(Math.floor(fx), 0, nx - 1);
  const x1 = clamp(x0 + 1, 0, nx - 1);
  const z0 = clamp(Math.floor(fz), 0, nz - 1);
  const z1 = clamp(z0 + 1, 0, nz - 1);
  const tx = clamp(fx - x0, 0, 1);
  const tz = clamp(fz - z0, 0, 1);
  const v00 = grid[z0][x0], v10 = grid[z0][x1], v01 = grid[z1][x0], v11 = grid[z1][x1];
  if (v00 == null || v10 == null || v01 == null || v11 == null) {
    const valid = [v00, v10, v01, v11].filter(v => v != null);
    return valid.length >= 2 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  }
  const a = v00 * (1 - tx) + v10 * tx;
  const b = v01 * (1 - tx) + v11 * tx;
  return a * (1 - tz) + b * tz;
}

export function createVerticalCrossSection(sliceData) {
  const valley = sliceData.valley_111m;
  const core = sliceData.core_25m;

  let mode = "valley";      // "valley" | "core"
  let scenario = "ctrl";    // valley: "ctrl"|"nofactory"|"nofactory_diurnal"; core: "ctrl"|"coolsawah"
  let field = "thermal";    // "thermal" | "updraft" | "clouds"
  let showVecs = true;
  let showVort = true;
  let frameIdx = 12;        // ~15:44 WIB peak in valley mode
  let playing = false;
  let playTimer = null;

  const root = document.createElement("div");
  root.className = "ed-card";
  root.style.padding = "1.05rem 1.15rem";

  // Top controls bar
  const topBar = document.createElement("div");
  topBar.className = "slice-controls";
  topBar.innerHTML = `
    <div class="ctl-group">
      <div class="ctl-label">Cross-Section Zoom</div>
      <div class="seg" id="sl-mode">
        <button data-v="valley" aria-pressed="true">Whole Valley (111 m · N → S)</button>
        <button data-v="core" aria-pressed="false">Funnel Core (25 m · W → E)</button>
      </div>
    </div>
    <div class="ctl-group">
      <div class="ctl-label">Scenario</div>
      <div class="seg" id="sl-scen"></div>
    </div>
    <div class="ctl-group">
      <div class="ctl-label">Atmospheric Layer</div>
      <div class="seg" id="sl-field">
        <button data-f="thermal" aria-pressed="true">Warm Air &amp; Cold Pool</button>
        <button data-f="updraft" aria-pressed="false">Updrafts &amp; Downdrafts</button>
        <button data-f="clouds" aria-pressed="false">Clouds, Rain &amp; Funnel</button>
      </div>
    </div>
    <div class="ctl-group">
      <div class="ctl-label">Overlays</div>
      <div class="layer-checks" style="padding-bottom:0;">
        <label><input type="checkbox" id="sl-vec" checked> Airflow arrows</label>
        <label><input type="checkbox" id="sl-vort" checked> Funnel spin core</label>
      </div>
    </div>
  `;

  // KPI summary strip inside the slicer
  const kpiRow = document.createElement("div");
  kpiRow.className = "slice-kpis";

  // Canvas + SVG layered stage
  const stageWrap = document.createElement("div");
  stageWrap.className = "slice-stage";

  const W = 880, H = 370;
  const M = { top: 20, right: 24, bottom: 52, left: 56 };
  const PW = W - M.left - M.right;
  const PH = H - M.top - M.bottom;

  const canvas = document.createElement("canvas");
  canvas.width = PW;
  canvas.height = PH;
  canvas.className = "slice-canvas";
  canvas.style.left = `${(M.left / W) * 100}%`;
  canvas.style.top = `${(M.top / H) * 100}%`;
  canvas.style.width = `${(PW / W) * 100}%`;
  canvas.style.height = `${(PH / H) * 100}%`;

  const svgEl = d3.create("svg")
    .attr("viewBox", [0, 0, W, H])
    .attr("class", "slice-svg");

  const tooltip = document.createElement("div");
  tooltip.className = "slice-tip";
  tooltip.style.display = "none";

  stageWrap.append(canvas, svgEl.node(), tooltip);

  // Legend + Colorbar row
  const legendBar = document.createElement("div");
  legendBar.className = "slice-legend";

  // Bottom playback timeline bar
  const timeBar = document.createElement("div");
  timeBar.className = "slice-timebar";
  timeBar.innerHTML = `
    <button type="button" class="play-btn" id="sl-play" style="height:30px;padding:0 0.75rem;font-size:0.8rem;">▶ Play</button>
    <input type="range" id="sl-scrub" min="0" max="18" value="12" style="flex:1;accent-color:#191918;cursor:pointer;" />
    <span id="sl-clock" style="font-variant-numeric:tabular-nums;font-weight:700;font-size:0.88rem;min-width:115px;text-align:right;color:#191918;">15:44 WIB</span>
  `;

  root.append(topBar, kpiRow, stageWrap, legendBar, timeBar);

  const ctx = canvas.getContext("2d");
  const scenSeg = topBar.querySelector("#sl-scen");
  const scrub = timeBar.querySelector("#sl-scrub");
  const clockEl = timeBar.querySelector("#sl-clock");
  const playBtn = timeBar.querySelector("#sl-play");

  function rebuildScenarioButtons() {
    scenSeg.innerHTML = "";
    const opts = mode === "valley"
      ? [
          ["ctrl", "Real World (Urban & Factories)"],
          ["nofactory", "No Urban Belt (Rice Paddies)"],
          ...(valley.scenarios.nofactory_diurnal ? [["nofactory_diurnal", "Full-Day Rice Paddies"]] : []),
        ]
      : [
          ["ctrl", "Real World (Urban Heat)"],
          ["coolsawah", "Cool Rice Paddies (−2.5 °C)"],
        ];
    if (!opts.some(([k]) => k === scenario)) scenario = opts[0][0];
    for (const [k, lbl] of opts) {
      const b = document.createElement("button");
      b.textContent = lbl;
      b.dataset.s = k;
      b.setAttribute("aria-pressed", k === scenario ? "true" : "false");
      b.onclick = () => {
        scenario = k;
        scenSeg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
        render();
      };
      scenSeg.appendChild(b);
    }
  }

  function currentFrames() {
    return mode === "valley" ? valley.scenarios[scenario] : core.runs[scenario];
  }

  function getCoords() {
    return mode === "valley"
      ? { xs: valley.dist_km, zs: valley.z_km, xUnit: "km", zLabel: "Altitude (km above sea level)" }
      : { xs: core.x_km, zs: core.z_km, xUnit: "km from eye", zLabel: "Height above ground (km)" };
  }

  function render() {
    const frames = currentFrames();
    frameIdx = clamp(frameIdx, 0, frames.length - 1);
    scrub.max = String(frames.length - 1);
    scrub.value = String(frameIdx);

    const fr = frames[frameIdx];
    const { xs, zs, zLabel } = getCoords();
    const xMin = xs[0], xMax = xs[xs.length - 1];
    const zMin = zs[0], zMax = zs[zs.length - 1];
    const nx = xs.length, nz = zs.length;

    clockEl.textContent = mode === "valley"
      ? `${utcToWib(fr.t)} WIB`
      : `Storm minute t = ${fr.t}m`;

    // Update KPI strip
    if (mode === "valley") {
      kpiRow.innerHTML = `
        <div class="sk-item"><span>Peak Updraft</span><strong>+${fr.w_max.toFixed(1)} m/s</strong></div>
        <div class="sk-item"><span>Cold Outflow</span><strong style="color:${CYC}">${fr.dth_min.toFixed(1)} °C</strong></div>
        <div class="sk-item"><span>Low-Level Spin |ζ|</span><strong style="color:${HOT}">${fr.cyc_max.toFixed(3)} s⁻¹</strong></div>
        <div class="sk-item"><span>Slice Corridor</span><strong>Mt. Manglayang → Rancaekek (17 km)</strong></div>
      `;
    } else {
      kpiRow.innerHTML = `
        <div class="sk-item"><span>Core Suction Δp</span><strong style="color:${HOT}">${fr.dp_min.toFixed(1)} hPa</strong></div>
        <div class="sk-item"><span>Peak Spin |ζ|</span><strong style="color:${HOT}">${fr.cyc_max.toFixed(2)} s⁻¹</strong></div>
        <div class="sk-item"><span>Peak Updraft</span><strong>+${fr.w_max.toFixed(1)} m/s</strong></div>
        <div class="sk-item"><span>Cold Pool Near Ground</span><strong style="color:${CYC}">${fr.thp_min.toFixed(1)} °C</strong></div>
      `;
    }

    // 1. Paint smooth heatmap onto Canvas
    const img = ctx.createImageData(PW, PH);
    const data = img.data;
    const gridA = field === "thermal"
      ? (mode === "valley" ? fr.dth : fr.thp)
      : field === "updraft"
        ? fr.w
        : fr.qc;
    const gridB = field === "clouds" ? fr.qr : null;

    for (let py = 0; py < PH; py++) {
      // py = 0 is top (zMax), py = PH - 1 is bottom (zMin)
      const fz = ((PH - 1 - py) / (PH - 1)) * (nz - 1);
      for (let px = 0; px < PW; px++) {
        const fx = (px / (PW - 1)) * (nx - 1);
        const idx4 = (py * PW + px) * 4;
        const val = sampleGrid(gridA, fx, fz);
        if (val == null) {
          // Underground terrain fill
          data[idx4] = 229; data[idx4 + 1] = 225; data[idx4 + 2] = 214; data[idx4 + 3] = 255;
          continue;
        }
        let rgb;
        if (field === "thermal") {
          rgb = colorDiverging(val, mode === "valley" ? -4.5 : -5.5, mode === "valley" ? 3.5 : 3.5);
        } else if (field === "updraft") {
          rgb = colorDiverging(val, -12, mode === "valley" ? 20 : 25);
        } else {
          const valR = sampleGrid(gridB, fx, fz) ?? 0;
          rgb = colorCloudRain(val, valR);
          // Also lightly tint strong suction core in 25m mode
          if (mode === "core") {
            const dpv = sampleGrid(fr.dp, fx, fz) ?? 0;
            if (dpv < -3.0) {
              rgb = lerpRgb(rgb, colorSuction(dpv), clamp((-dpv - 3) / 10, 0, 0.55));
            }
          }
        }
        data[idx4] = rgb[0];
        data[idx4 + 1] = rgb[1];
        data[idx4 + 2] = rgb[2];
        data[idx4 + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // 2. Render SVG axes, terrain profile, land-use bar, funnel spin contour, and airflow arrows
    svgEl.selectAll("*").remove();
    const xSc = d3.scaleLinear().domain([xMin, xMax]).range([M.left, W - M.right]);
    const ySc = d3.scaleLinear().domain([zMin, zMax]).range([H - M.bottom, M.top]);

    // Subtle horizontal altitude guides
    ySc.ticks(5).forEach(t => {
      svgEl.append("line")
        .attr("x1", M.left).attr("x2", W - M.right)
        .attr("y1", ySc(t)).attr("y2", ySc(t))
        .attr("stroke", "rgba(25,25,24,0.12)").attr("stroke-dasharray", "3,3");
    });

    // Funnel spin core highlight (|zeta| markers / contour band)
    if (showVort) {
      const cycThr = mode === "valley" ? 0.028 : 0.25;
      const cycStrong = mode === "valley" ? 0.055 : 0.90;
      const gVort = svgEl.append("g").attr("opacity", 0.92);
      const cellW = PW / (nx - 1);
      const cellH = PH / (nz - 1);
      for (let ki = 0; ki < nz; ki++) {
        for (let ix = 0; ix < nx; ix++) {
          const c = fr.cyc[ki][ix];
          if (c != null && c >= cycThr) {
            const strong = c >= cycStrong;
            gVort.append("rect")
              .attr("x", xSc(xs[ix]) - cellW * 0.52)
              .attr("y", ySc(zs[ki]) - cellH * 0.52)
              .attr("width", cellW * 1.04)
              .attr("height", cellH * 1.04)
              .attr("rx", 2)
              .attr("fill", strong ? "rgba(162, 67, 26, 0.36)" : "rgba(25, 25, 24, 0.14)")
              .attr("stroke", strong ? HOT : INK)
              .attr("stroke-width", strong ? 1.4 : 0.8)
              .attr("stroke-dasharray", strong ? "none" : "2,2");
          }
        }
      }
      // Label core when present
      if (mode === "core" && fr.cyc_max >= 0.4) {
        svgEl.append("text")
          .attr("x", xSc(0)).attr("y", ySc(Math.min(zMax - 0.25, 2.55)))
          .attr("text-anchor", "middle").attr("font-size", 10.5).attr("font-weight", 700).attr("fill", HOT)
          .text(scenario === "ctrl" ? "Spinning Funnel Eye (150 m wide)" : "Weaker, Shorter Funnel");
      }
    }

    // 2D Airflow vectors (along-slice wind + vertical updraft/downdraft)
    if (showVecs && fr.vecs) {
      const defs = svgEl.append("defs");
      defs.append("marker")
        .attr("id", "sl-arr")
        .attr("viewBox", "0 -3 6 6").attr("refX", 5).attr("refY", 0)
        .attr("markerWidth", 4.5).attr("markerHeight", 4.5).attr("orient", "auto")
        .append("path").attr("d", "M0,-3L6,0L0,3").attr("fill", "rgba(25,25,24,0.72)");

      const gArr = svgEl.append("g");
      const scaleU = mode === "valley" ? 1.45 : 1.05;
      const scaleW = mode === "valley" ? 2.1 : 1.55;
      for (const [ix, ki, uVal, wVal] of fr.vecs) {
        const mag = Math.hypot(uVal, wVal);
        if (mag < 1.2) continue;
        const x1 = xSc(xs[ix]);
        const y1 = ySc(zs[ki]);
        let dxp = uVal * scaleU;
        let dyp = -wVal * scaleW; // upward is negative y in SVG
        const len = Math.hypot(dxp, dyp);
        const maxLen = 28;
        if (len > maxLen) {
          dxp = (dxp / len) * maxLen;
          dyp = (dyp / len) * maxLen;
        }
        gArr.append("line")
          .attr("x1", x1 - dxp * 0.35).attr("y1", y1 - dyp * 0.35)
          .attr("x2", x1 + dxp * 0.65).attr("y2", y1 + dyp * 0.65)
          .attr("stroke", "rgba(25,25,24,0.68)").attr("stroke-width", 1.25)
          .attr("marker-end", "url(#sl-arr)");
      }
    }

    // Mountain terrain silhouette + land-use ribbon (Valley mode)
    if (mode === "valley") {
      const terrPts = valley.terrain_m.map((hm, i) => [xs[i], hm / 1000.0]);
      const area = d3.area()
        .x(d => xSc(d[0]))
        .y0(H - M.bottom)
        .y1(d => ySc(d[1]));
      svgEl.append("path")
        .datum(terrPts)
        .attr("d", area)
        .attr("fill", "#d8d3c5")
        .attr("stroke", "#6d685c")
        .attr("stroke-width", 1.6);

      // Paint surface land-use ribbon directly atop terrain (red = factories, olive = rice paddies, green = mountain forest)
      for (let i = 0; i < terrPts.length - 1; i++) {
        const lu = valley.lu[i];
        const isFact = lu === 13 && scenario === "ctrl";
        const isCrop = lu === 12 || lu === 14 || (lu === 13 && scenario !== "ctrl");
        const col = isFact ? HOT : isCrop ? "#7b914c" : "#4b7252";
        svgEl.append("line")
          .attr("x1", xSc(terrPts[i][0])).attr("y1", ySc(terrPts[i][1]) + 1)
          .attr("x2", xSc(terrPts[i + 1][0])).attr("y2", ySc(terrPts[i + 1][1]) + 1)
          .attr("stroke", col)
          .attr("stroke-width", isFact ? 5.5 : 3.5);
      }

      // Landmark annotations along terrain
      valley.landmarks.forEach((lm, idx) => {
        const lx = xSc(lm.x_km);
        const ly = ySc(lm.h_m / 1000.0);
        const label = (idx === 1 && scenario !== "ctrl") ? "Former Urban & Factory Belt (Rice Paddies)" : lm.name;
        const anchor = idx === 0 ? "start" : idx === 2 ? "end" : "middle";
        const yOff = idx === 0 ? -10 : 14;
        svgEl.append("circle").attr("cx", lx).attr("cy", ly).attr("r", 3.2)
          .attr("fill", idx === 1 && scenario === "ctrl" ? HOT : INK).attr("stroke", "#fff").attr("stroke-width", 1.2);
        svgEl.append("text")
          .attr("x", lx + (idx === 0 ? 5 : idx === 2 ? -5 : 0))
          .attr("y", Math.min(H - M.bottom - 5, ly + yOff))
          .attr("text-anchor", anchor)
          .attr("font-size", 9.8).attr("font-weight", 700)
          .attr("fill", idx === 1 && scenario === "ctrl" ? HOT : INK)
          .text(label);
      });
    } else {
      // Ground line for 25 m core mode
      svgEl.append("line")
        .attr("x1", M.left).attr("x2", W - M.right)
        .attr("y1", H - M.bottom).attr("y2", H - M.bottom)
        .attr("stroke", scenario === "ctrl" ? HOT : "#7b914c")
        .attr("stroke-width", 4);
      svgEl.append("text")
        .attr("x", xSc(0)).attr("y", H - M.bottom - 7)
        .attr("text-anchor", "middle").attr("font-size", 9.8).attr("font-weight", 700)
        .attr("fill", scenario === "ctrl" ? HOT : "#4b6430")
        .text(scenario === "ctrl" ? "Hot Corrugated Factory Floor (0 m)" : "Cool Flooded Rice Paddies (0 m)");
    }

    // Frame border
    svgEl.append("rect")
      .attr("x", M.left).attr("y", M.top).attr("width", PW).attr("height", PH)
      .attr("fill", "none").attr("stroke", "#c9c7bd").attr("stroke-width", 1);

    // Axes
    svgEl.append("g")
      .attr("transform", `translate(0,${H - M.bottom})`)
      .call(d3.axisBottom(xSc).ticks(7).tickFormat(d => mode === "valley" ? `${d} km` : `${d > 0 ? "+" : ""}${d.toFixed(1)} km`))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll("text").attr("font-size", 10).attr("fill", INK2));

    svgEl.append("g")
      .attr("transform", `translate(${M.left},0)`)
      .call(d3.axisLeft(ySc).ticks(6).tickFormat(d => `${d.toFixed(1)} km`))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll("text").attr("font-size", 10).attr("fill", INK2));

    svgEl.append("text")
      .attr("x", M.left + PW / 2).attr("y", H - 10)
      .attr("text-anchor", "middle").attr("font-size", 10.5).attr("font-weight", 650).attr("fill", INK2)
      .text(mode === "valley"
        ? "North → South Distance Across East Bandung (Mt. Manglayang to Rancaekek Valley)"
        : "West → East Distance Through Rotating Eye (km)");

    svgEl.append("text")
      .attr("transform", `translate(15,${M.top + PH / 2}) rotate(-90)`)
      .attr("text-anchor", "middle").attr("font-size", 10.5).attr("font-weight", 650).attr("fill", INK2)
      .text(zLabel);

    // Interactive hover overlay for exact physical readout at any (x, z)
    const hoverDot = svgEl.append("circle").attr("r", 4.5).attr("fill", INK).attr("stroke", "#fff").attr("stroke-width", 1.5).style("display", "none");
    svgEl.append("rect")
      .attr("x", M.left).attr("y", M.top).attr("width", PW).attr("height", PH)
      .attr("fill", "transparent").style("cursor", "crosshair")
      .on("mousemove", (ev) => {
        const [mx, my] = d3.pointer(ev);
        const xVal = xSc.invert(mx);
        const zVal = ySc.invert(my);
        const fx = ((xVal - xMin) / (xMax - xMin)) * (nx - 1);
        const fz = ((zVal - zMin) / (zMax - zMin)) * (nz - 1);
        const thv = sampleGrid(mode === "valley" ? fr.dth : fr.thp, fx, fz);
        if (thv == null) {
          hoverDot.style("display", "none");
          tooltip.style.display = "none";
          return;
        }
        const wv = sampleGrid(fr.w, fx, fz) ?? 0;
        const cv = sampleGrid(fr.cyc, fx, fz) ?? 0;
        const qcv = sampleGrid(fr.qc, fx, fz) ?? 0;
        const qrv = sampleGrid(fr.qr, fx, fz) ?? 0;
        const dpv = mode === "core" ? (sampleGrid(fr.dp, fx, fz) ?? 0) : null;
        hoverDot.attr("cx", mx).attr("cy", my).style("display", null);
        tooltip.style.display = "block";
        const pctX = (mx / W) * 100;
        const pctY = (my / H) * 100;
        tooltip.style.left = pctX > 66 ? `${pctX - 27}%` : `${pctX + 2.2}%`;
        tooltip.style.top = pctY < 24 ? `${pctY + 4}%` : `${pctY - 18}%`;
        tooltip.innerHTML = `
          <div style="font-weight:700;margin-bottom:2px;">x = ${xVal.toFixed(2)} km · z = ${zVal.toFixed(2)} km</div>
          <div>Temp anomaly: <b>${thv >= 0 ? "+" : ""}${thv.toFixed(1)} °C</b></div>
          <div>Vertical air: <b>${wv >= 0 ? "+" : ""}${wv.toFixed(1)} m/s</b></div>
          <div>Spin |ζ|: <b>${cv.toFixed(mode === "valley" ? 3 : 2)} s⁻¹</b></div>
          ${dpv != null ? `<div>Suction Δp: <b>${dpv.toFixed(1)} hPa</b></div>` : ""}
          <div>Cloud / Rain: <b>${qcv.toFixed(2)} / ${qrv.toFixed(2)} g/kg</b></div>
        `;
      })
      .on("mouseleave", () => {
        hoverDot.style("display", "none");
        tooltip.style.display = "none";
      });

    // Update Legend bar
    if (field === "thermal") {
      legendBar.innerHTML = `
        <span class="sl-leg-title">Air Temperature vs. Baseline:</span>
        <span class="sl-grad" style="background:linear-gradient(90deg,#1956a6,#86b8e0,#faf9f5,#eba476,#a2431a);"></span>
        <span class="sl-leg-lbl">Cold rain outflow (−4.5 °C) ↔ Neutral ↔ Warm rising air (+3.5 °C)</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:${HOT}">Red boxes:</b> Funnel spin core</span>
      `;
    } else if (field === "updraft") {
      legendBar.innerHTML = `
        <span class="sl-leg-title">Vertical Airflow (W):</span>
        <span class="sl-grad" style="background:linear-gradient(90deg,#1956a6,#86b8e0,#faf9f5,#eba476,#a2431a);"></span>
        <span class="sl-leg-lbl">Sinking downdraft (−12 m/s) ↔ Calm ↔ Strong updraft (+25 m/s)</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl">Arrows show 2D wind direction</span>
      `;
    } else {
      legendBar.innerHTML = `
        <span class="sl-leg-title">Storm Structure:</span>
        <span class="sl-grad" style="background:linear-gradient(90deg,#f3f7fa,#94a1ae,#4c5866,#2160ac);"></span>
        <span class="sl-leg-lbl">Clear air → Cloud deck → Falling rain curtain</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:${HOT}">Red boxes:</b> Spinning funnel column</span>
      `;
    }
  }

  // Wire controls
  topBar.querySelectorAll("#sl-mode button").forEach(b => {
    b.onclick = () => {
      mode = b.dataset.v;
      topBar.querySelectorAll("#sl-mode button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      rebuildScenarioButtons();
      frameIdx = mode === "valley" ? 12 : 9;
      render();
    };
  });

  topBar.querySelectorAll("#sl-field button").forEach(b => {
    b.onclick = () => {
      field = b.dataset.f;
      topBar.querySelectorAll("#sl-field button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      render();
    };
  });

  topBar.querySelector("#sl-vec").onchange = (e) => { showVecs = e.target.checked; render(); };
  topBar.querySelector("#sl-vort").onchange = (e) => { showVort = e.target.checked; render(); };
  scrub.oninput = () => { frameIdx = +scrub.value; render(); };

  function stopPlay() {
    playing = false;
    if (playTimer) { clearInterval(playTimer); playTimer = null; }
    playBtn.textContent = "▶ Play";
  }

  playBtn.onclick = () => {
    if (playing) {
      stopPlay();
    } else {
      playing = true;
      playBtn.textContent = "⏸ Pause";
      playTimer = setInterval(() => {
        const n = currentFrames().length;
        frameIdx = (frameIdx + 1) % n;
        render();
      }, 650);
    }
  };

  // Sync automatically with 3D Explorer scenario selection
  const onSliceSync = (ev) => {
    const { mode: m, scenario: sc } = ev.detail || {};
    const targetMode = m === "cm1" ? "core" : "valley";
    const targetScen = targetMode === "core"
      ? (sc === "coolsawah" ? "coolsawah" : "ctrl")
      : (sc === "nofactory" || sc === "nofactory_diurnal" ? "nofactory" : "ctrl");
    if (targetMode !== mode || targetScen !== scenario) {
      stopPlay();
      mode = targetMode;
      scenario = targetScen;
      topBar.querySelectorAll("#sl-mode button").forEach(x => x.setAttribute("aria-pressed", x.dataset.m === mode ? "true" : "false"));
      rebuildScenarioButtons();
      frameIdx = Math.min(frameIdx, currentFrames().length - 1);
      render();
    }
  };
  window.addEventListener("ai2les-scenario", onSliceSync);

  rebuildScenarioButtons();
  render();
  root.dispose = () => { stopPlay(); window.removeEventListener("ai2les-scenario", onSliceSync); };
  return root;
}
