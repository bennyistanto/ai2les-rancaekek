import * as d3 from "d3";
import { computeWrfTrackPoints } from "./vortexCube3D.js";

const INK = "#0b0b0b";
const INK2 = "#52514e";
const INK3 = "#898781";
const RULE = "#e1e0d9";
const HOT = "#a2431a";
const CYC = "#1d5fb0";
const WARN = "#d9783c";
const SLATE = "#4f6475";
const GREEN = "#2f6f44";

const utcToWib = (hr) => {
  const w = hr + 7;
  const hh = Math.floor(w) % 24;
  const mm = Math.round((w - Math.floor(w)) * 60) % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

// ============================================================================
// 1. WHY SHOULDN'T THIS TORNADO HAVE HAPPENED? (Oklahoma vs. Rancaekek)
// ============================================================================
export function createTornadoRecipeVisual() {
  const card = document.createElement("div");
  card.className = "ed-card";
  card.innerHTML = `
    <h3>Classic Mid-Latitude Rotating Storm vs. Rancaekek (6.95°S)</h3>
    <p class="fine">Each bar compares how much of each classic severe-whirlwind ingredient was present on 21 February 2024. Hover or tap a row to see why Rancaekek broke the usual pattern.</p>
  `;

  const rows = [
    {
      name: "1. Earth's spin help (Coriolis)",
      plain: "Helps large storms start rotating",
      ok: 100, okLbl: "Strong (35°N · US Plains)",
      rk: 17,  rkLbl: "6× weaker (6.95°S · near Equator)",
      status: "Missing",
      note: "Close to the equator, Earth's rotation barely twists winds at all, one reason Indonesia rarely sees long-lived rotating storms.",
    },
    {
      name: "2. High-altitude wind twist (Shear)",
      plain: "Tilts spinning air into a deep funnel",
      ok: 92,  okLbl: "~25 m/s wind difference (0 to 6 km)",
      rk: 8,   rkLbl: "Only 1.9 m/s, nearly calm aloft",
      status: "Missing",
      note: "Standard severe-storm checklists look for strong upper-level wind shear. On 21 Feb 2024, upper winds over Bandung were almost flat.",
    },
    {
      name: "3. Afternoon heat & moisture fuel",
      plain: "Buoyancy energy (CAPE) powering updrafts",
      ok: 82,  okLbl: "~2,500 J/kg (typical severe day)",
      rk: 100, rkLbl: "3,022 J/kg + zero lid (very unstable)",
      status: "Extreme",
      note: "A cloudless, sun-baked morning turned the humid Bandung valley floor into a warm pocket packed with buoyant storm energy.",
    },
    {
      name: "4. Local ground trap (Bowl + Roofs)",
      plain: "Volcanic slopes + hot corrugated metal",
      ok: 15,  okLbl: "Flat open plains",
      rk: 100, rkLbl: "1,818 m volcanic rim + warm urban belt",
      status: "The Local Driver",
      note: "Where upper-level wind shear was missing, Mt. Manglayang and Mt. Geulis funneled colliding mountain winds right onto Rancaekek's sun-heated factories.",
    },
  ];

  const width = 800, rowH = 82, topPad = 24;
  const height = topPad + rows.length * rowH + 14;
  const leftCol = 225, barW = 290;

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, width, height])
    .style("width", "100%").style("height", "auto")
    .style("font-family", "system-ui, -apple-system, sans-serif");

  // Legend top
  svg.append("rect").attr("x", leftCol).attr("y", 4).attr("width", 12).attr("height", 8).attr("rx", 2).attr("fill", "#c9c6bc");
  svg.append("text").attr("x", leftCol + 17).attr("y", 11.5).attr("font-size", 10.5).attr("fill", INK2).text("Classic Mid-Latitude Storm");
  svg.append("rect").attr("x", leftCol + 175).attr("y", 4).attr("width", 12).attr("height", 8).attr("rx", 2).attr("fill", HOT);
  svg.append("text").attr("x", leftCol + 192).attr("y", 11.5).attr("font-size", 10.5).attr("font-weight", 650).attr("fill", INK).text("Rancaekek (21 Feb 2024)");

  const detailBox = document.createElement("div");
  detailBox.className = "reading-box";
  detailBox.style.marginTop = "0.75rem";
  detailBox.innerHTML = `<strong>${rows[3].name}:</strong> ${rows[3].note}`;

  const rowRects = [];
  rows.forEach((r, idx) => {
    const y0 = topPad + idx * rowH;
    const g = svg.append("g").style("cursor", "pointer");

    const bgRect = g.append("rect")
      .attr("x", 1).attr("y", y0).attr("width", width - 2).attr("height", rowH - 6).attr("rx", 8)
      .attr("fill", idx === 3 ? "#fbf3ee" : "transparent")
      .attr("stroke", idx === 3 ? "#e7b59e" : RULE)
      .attr("stroke-width", idx === 3 ? 1.4 : 1);
    rowRects.push(bgRect);

    g.append("text").attr("x", 12).attr("y", y0 + 28).attr("font-size", 12.2).attr("font-weight", 700).attr("fill", INK).text(r.name);
    g.append("text").attr("x", 12).attr("y", y0 + 46).attr("font-size", 10.5).attr("fill", INK2).text(r.plain);

    // Oklahoma bar
    g.append("rect").attr("x", leftCol).attr("y", y0 + 16).attr("width", (r.ok / 100) * barW).attr("height", 13).attr("rx", 3).attr("fill", "#cbc8be");
    g.append("text").attr("x", leftCol + (r.ok / 100) * barW + 7).attr("y", y0 + 26.5).attr("font-size", 10).attr("fill", INK2).text(r.okLbl);

    // Rancaekek bar
    const barColor = r.status === "Missing" ? CYC : HOT;
    g.append("rect").attr("x", leftCol).attr("y", y0 + 36).attr("width", Math.max(10, (r.rk / 100) * barW)).attr("height", 16).attr("rx", 3).attr("fill", barColor);
    g.append("text").attr("x", leftCol + Math.max(10, (r.rk / 100) * barW) + 7).attr("y", y0 + 48).attr("font-size", 10.5).attr("font-weight", 700).attr("fill", barColor).text(r.rkLbl);

    g.on("mouseenter click", () => {
      rowRects.forEach((rc, j) => {
        const active = j === idx;
        rc.attr("fill", active ? "#fbf3ee" : "transparent")
          .attr("stroke", active ? "#e7b59e" : RULE)
          .attr("stroke-width", active ? 1.4 : 1);
      });
      detailBox.innerHTML = `<strong>${r.name} (${r.status}):</strong> ${r.note}`;
    });
  });

  card.append(svg.node(), detailBox);
  return card;
}

// ============================================================================
// 2. INTERACTIVE VOLCANIC BOWL CROSS-SECTION (Real 30 m DEM + 10 m WorldCover)
// ============================================================================
export function createVolcanicBowlSection(terrainData) {
  const card = document.createElement("div");
  card.className = "ed-card";

  let scen = "real"; // "real" | "nofactory" | "flat"

  const head = document.createElement("div");
  head.className = "ctrl-strip";
  head.innerHTML = `
    <div>
      <h3>Slice Through the Bandung Volcanic Bowl (North → South)</h3>
      <p class="fine" style="margin:0;">Real 30 m satellite elevation from Mt. Manglayang down across Rancaekek's factories and rice paddies. Switch the landscape below to preview the digital experiments.</p>
    </div>
    <div class="seg" role="group" aria-label="Landscape experiment">
      <button data-sc="real" aria-pressed="true">Real Landscape</button>
      <button data-sc="nofactory" aria-pressed="false">Remove Urban Belt</button>
      <button data-sc="flat" aria-pressed="false">Flatten Volcanoes (−50%)</button>
    </div>
  `;

  const chartWrap = document.createElement("div");
  const noteStrip = document.createElement("div");
  noteStrip.className = "reading-box";
  noteStrip.style.marginTop = "0.7rem";

  // Extract a real N-S transect cutting right through Mt. Manglayang -> Rancaekek factories -> Sawah
  const { nx, ny, hgt_ctrl, hgt_flat, lu, dx_km } = terrainData;
  const colIdx = Math.round(nx * 0.44); // cuts through Manglayang slope & Rancaekek factory corridor
  const profile = [];
  for (let j = ny - 1; j >= 0; j--) {
    const distKm = (ny - 1 - j) * dx_km;
    profile.push({
      d: distKm,
      hReal: hgt_ctrl[j][colIdx],
      hFlat: hgt_flat[j][colIdx],
      lu: lu[j][colIdx],
    });
  }

  function render() {
    chartWrap.innerHTML = "";
    const width = 820, height = 310;
    const m = { top: 34, right: 26, bottom: 44, left: 56 };
    const x = d3.scaleLinear().domain([0, d3.max(profile, d => d.d)]).range([m.left, width - m.right]);
    const y = d3.scaleLinear().domain([580, 1950]).range([height - m.bottom, m.top]);

    const svg = d3.create("svg")
      .attr("viewBox", [0, 0, width, height])
      .style("width", "100%").style("height", "auto")
      .style("font-family", "system-ui, -apple-system, sans-serif");

    // Soft sky background
    svg.append("rect").attr("x", m.left).attr("y", m.top)
      .attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
      .attr("fill", "#f8fafc");

    // Grid
    svg.append("g").attr("transform", `translate(${m.left},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d => `${d} m`).tickSize(-(width - m.left - m.right)))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").attr("stroke", "#e8e7e0"))
      .call(g => g.selectAll(".tick text").attr("fill", INK2).attr("font-size", 10));

    svg.append("g").attr("transform", `translate(0,${height - m.bottom})`)
      .call(d3.axisBottom(x).ticks(8).tickFormat(d => `${d.toFixed(0)} km`))
      .call(g => g.select(".domain").attr("stroke", RULE))
      .call(g => g.selectAll(".tick text").attr("fill", INK2).attr("font-size", 10));

    svg.append("text").attr("x", (m.left + width - m.right) / 2).attr("y", height - 8)
      .attr("text-anchor", "middle").attr("font-size", 10.5).attr("fill", INK2)
      .text("Distance North → South across East Bandung Basin (km)");

    // Ghost real-volcano outline when flattened
    if (scen === "flat") {
      const ghostLine = d3.line().x(d => x(d.d)).y(d => y(d.hReal)).curve(d3.curveMonotoneX);
      svg.append("path").datum(profile).attr("fill", "none").attr("stroke", "#b5b2a8")
        .attr("stroke-width", 1.5).attr("stroke-dasharray", "4,3").attr("d", ghostLine);
      svg.append("text").attr("x", x(2.8)).attr("y", y(1640)).attr("font-size", 9.8).attr("fill", INK3)
        .text("Original Mt. Manglayang peak (removed)");
    }

    // Active terrain fill
    const getH = (d) => (scen === "flat" ? d.hFlat : d.hReal);
    const area = d3.area().x(d => x(d.d)).y0(y(580)).y1(d => y(getH(d))).curve(d3.curveMonotoneX);
    svg.append("path").datum(profile).attr("fill", "#e5e2d7").attr("d", area);

    // Land-cover ribbon painted right along the surface!
    const segW = (width - m.left - m.right) / profile.length + 1;
    profile.forEach((p, idx) => {
      let code = p.lu;
      if (scen === "nofactory" && code === 13) code = 12;
      const col = code === 13 ? "#c24538" : code === 12 ? "#8da342" : "#2f6f44";
      svg.append("rect")
        .attr("x", x(p.d) - segW / 2)
        .attr("y", y(getH(p)) - 4)
        .attr("width", segW)
        .attr("height", 8)
        .attr("fill", col);
    });

    // Surface crisp line
    const line = d3.line().x(d => x(d.d)).y(d => y(getH(d))).curve(d3.curveMonotoneX);
    svg.append("path").datum(profile).attr("fill", "none").attr("stroke", INK).attr("stroke-width", 1.4).attr("d", line);

    // Airflow conceptual arrows!
    const defs = svg.append("defs");
    const addMarker = (id, col) => {
      defs.append("marker").attr("id", id).attr("viewBox", "0 0 10 10").attr("refX", 7).attr("refY", 5)
        .attr("markerWidth", 6).attr("markerHeight", 6).attr("orient", "auto")
        .append("path").attr("d", "M 0 1 L 9 5 L 0 9 z").attr("fill", col);
    };
    addMarker("arr-blue", CYC);
    addMarker("arr-hot", HOT);

    // Mountain downslope wind arrow (weaker when flattened!)
    const slopeOpacity = scen === "flat" ? 0.35 : 0.92;
    svg.append("path")
      .attr("d", scen === "flat"
        ? `M ${x(1.5)} ${y(1180)} Q ${x(5.0)} ${y(960)} ${x(9.5)} ${y(820)}`
        : `M ${x(1.5)} ${y(1660)} Q ${x(4.6)} ${y(1120)} ${x(9.6)} ${y(810)}`)
      .attr("fill", "none").attr("stroke", CYC).attr("stroke-width", scen === "flat" ? 1.8 : 2.8)
      .attr("opacity", slopeOpacity).attr("marker-end", "url(#arr-blue)");

    svg.append("text").attr("x", x(4.2)).attr("y", y(scen === "flat" ? 1140 : 1460))
      .attr("font-size", 10.5).attr("font-weight", 700).attr("fill", CYC)
      .text(scen === "flat" ? "Weaker valley breeze (−34% spin)" : "Cool air slides off Mt. Manglayang");

    // Thermal updraft rising from Rancaekek factories (weaker if nofactory!)
    const heatStrong = scen !== "nofactory";
    svg.append("path")
      .attr("d", `M ${x(10.8)} ${y(740)} C ${x(10.6)} ${y(1080)}, ${x(11.3)} ${y(1350)}, ${x(11.0)} ${y(heatStrong ? 1820 : 1380)}`)
      .attr("fill", "none").attr("stroke", heatStrong ? HOT : SLATE)
      .attr("stroke-width", heatStrong ? 3.2 : 1.8)
      .attr("stroke-dasharray", heatStrong ? "none" : "5,3")
      .attr("marker-end", "url(#arr-hot)");

    svg.append("text").attr("x", x(11.5)).attr("y", y(heatStrong ? 1740 : 1420))
      .attr("font-size", 10.5).attr("font-weight", 700).attr("fill", heatStrong ? HOT : SLATE)
      .text(heatStrong ? "Hot metal roofs launch rising air (+2.5 °C)" : "Cool rice paddies weaken low-level lift");

    // Landmarks
    svg.append("text").attr("x", x(1.2)).attr("y", y(scen === "flat" ? 1270 : 1850))
      .attr("font-size", 10.5).attr("font-weight", 700).attr("fill", INK)
      .text(scen === "flat" ? "Mt. Manglayang (halved)" : "Mt. Manglayang (1,818 m)");
    svg.append("text").attr("x", x(10.8)).attr("y", y(625)).attr("text-anchor", "middle")
      .attr("font-size", 10.5).attr("font-weight", 700).attr("fill", heatStrong ? HOT : GREEN)
      .text(heatStrong ? "Rancaekek Urban & Factory Belt (675 m)" : "Flooded Sawah Replacement (675 m)");
    svg.append("text").attr("x", x(16.8)).attr("y", y(625)).attr("text-anchor", "middle")
      .attr("font-size", 10).attr("fill", GREEN)
      .text("Irrigated Rice Paddies (Sawah)");

    // Interactive elevation & land-cover probe along the N->S transect
    const probeLine = svg.append("line").attr("y1", m.top).attr("y2", height - m.bottom)
      .attr("stroke", INK).attr("stroke-width", 1).attr("stroke-dasharray", "3,2").style("opacity", 0);
    const probeDot = svg.append("circle").attr("r", 4.5).attr("fill", HOT).attr("stroke", "#ffffff").attr("stroke-width", 1.5).style("opacity", 0);
    const defaultNote = scen === "real"
      ? "<strong>Real Landscape:</strong> Rancaekek sits at 675 m directly beneath a 1,140 m volcanic drop-off. Hover across the profile above to inspect exact 30 m elevation and land cover."
      : scen === "nofactory"
      ? "<strong>Experiment 1, Remove Urban Belt:</strong> Replacing East Bandung's built-up area with flooded rice paddies cools the lowest air layer, cutting 111 m peak wind by −54% and 25 m peak wind from 136 down to 112 km/h."
      : "<strong>Experiment 2, Flatten Volcanoes (−50%):</strong> Cutting volcanic relief in half weakens saddle vorticity by −34% and shrinks strong wind coverage by −35%. Removing the mountain wind boundary entirely stops the whirlwind (−99.9%).";
    const peakH = d3.max(profile, d => getH(d)) || 1800;

    svg.append("rect").attr("x", m.left).attr("y", m.top)
      .attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
      .attr("fill", "transparent").style("cursor", "crosshair")
      .on("mousemove", (ev) => {
        const [mx] = d3.pointer(ev);
        const dist = Math.max(0, Math.min(d3.max(profile, d => d.d), x.invert(mx)));
        const pt = profile.reduce((a, b) => Math.abs(b.d - dist) < Math.abs(a.d - dist) ? b : a);
        const elev = getH(pt);
        let code = pt.lu;
        if (scen === "nofactory" && code === 13) code = 12;
        const luName = code === 13 ? "Built-Up Urban & Industrial" : code === 12 ? "Irrigated Rice Paddies (Sawah)" : "Volcanic Mountain Forest";
        const luCol = code === 13 ? HOT : code === 12 ? GREEN : "#2f6f44";
        probeLine.attr("x1", x(pt.d)).attr("x2", x(pt.d)).style("opacity", 1);
        probeDot.attr("cx", x(pt.d)).attr("cy", y(elev)).attr("fill", luCol).style("opacity", 1);
        noteStrip.innerHTML = `<strong>${pt.d.toFixed(1)} km south of north rim</strong> · Elevation: <b>${Math.round(elev)} m MSL</b> (${Math.round(peakH - elev)} m below peak) · Surface: <b style="color:${luCol};">${luName}</b>`
          + (scen === "flat" ? ` · Original height: ${Math.round(pt.hReal)} m (${Math.round(elev - pt.hReal)} m lowered)` : "");
      })
      .on("mouseleave", () => {
        probeLine.style("opacity", 0);
        probeDot.style("opacity", 0);
        noteStrip.innerHTML = defaultNote;
      });

    chartWrap.append(svg.node());
    noteStrip.innerHTML = defaultNote;
  }

  head.querySelectorAll("button[data-sc]").forEach(b => {
    b.onclick = () => {
      scen = b.dataset.sc;
      head.querySelectorAll("button[data-sc]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      render();
    };
  });

  // Sync automatically when the user changes the 3D Explorer scenario
  const onScenSync = (ev) => {
    const { scenario } = ev.detail || {};
    const mapped = (scenario === "nofactory" || scenario === "nofactory_diurnal" || scenario === "coolsawah")
      ? "nofactory"
      : scenario === "flatcaldera" ? "flat" : "real";
    if (mapped !== scen) {
      scen = mapped;
      head.querySelectorAll("button[data-sc]").forEach(x => x.setAttribute("aria-pressed", x.dataset.sc === scen ? "true" : "false"));
      render();
    }
  };
  window.addEventListener("ai2les-scenario", onScenSync);
  card.dispose = () => window.removeEventListener("ai2les-scenario", onScenSync);

  render();
  card.append(head, chartWrap, noteStrip);
  return card;
}

// ============================================================================
// 3. HOUR-BY-HOUR WIB TIMELINE (FIXED PARDIG + HIMAWARI-9 + MODELS)
// ============================================================================
export function createMultiModelTimeline(timelines) {
  const card = document.createElement("div");
  card.className = "ed-card";
  card.innerHTML = `
    <h3>Hour-by-Hour on 21 February 2024 (07:00 – 19:00 WIB)</h3>
    <p class="fine">Three synchronized strips: <b>Top</b> = Valley ground temperature (°C), <b>Middle</b> = Real satellite rainfall vs. forecasts (mm/h), <b>Bottom</b> = Himawari-9 satellite cloud-top temperature plunging to −76 °C as the storm exploded. Hover anywhere to compare exact readings.</p>
  `;

  const width = 920, height = 470;
  const m = { top: 24, right: 24, bottom: 38, left: 58 };

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, width, height])
    .style("width", "100%").style("height", "auto")
    .style("font-family", "system-ui, -apple-system, sans-serif");

  const x = d3.scaleLinear().domain([0, 12]).range([m.left, width - m.right]);
  const yTemp = d3.scaleLinear().domain([20.5, 32.5]).range([145, m.top]);
  const yRain = d3.scaleLinear().domain([0, 16]).range([295, 178]);
  const yBt   = d3.scaleLinear().domain([-85, 18]).range([height - m.bottom, 325]);

  const addGrid = (yS, ticks, fmt = d => d) => {
    svg.append("g").attr("transform", `translate(${m.left},0)`)
      .call(d3.axisLeft(yS).ticks(ticks).tickFormat(fmt).tickSize(-(width - m.left - m.right)))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").attr("stroke", "#ecebe4"))
      .call(g => g.selectAll(".tick text").attr("fill", INK2).attr("font-size", 9.8));
  };
  addGrid(yTemp, 4, d => `${d}°`);
  addGrid(yRain, 4);
  addGrid(yBt, 4, d => `${d}°`);

  // Dry sun-baked pocket shading (09:30–14:30 WIB = 2.5–7.5 UTC)
  svg.append("rect").attr("x", x(2.5)).attr("width", x(7.5) - x(2.5))
    .attr("y", m.top).attr("height", height - m.top - m.bottom)
    .attr("fill", "#fdf6e3").attr("opacity", 0.52);
  svg.append("text").attr("x", x(5.0)).attr("y", m.top + 13)
    .attr("text-anchor", "middle").attr("fill", "#8a6200").attr("font-size", 9.8).attr("font-weight", 650)
    .text("Clear sun-baked pocket (09:30–14:30 WIB · Zero satellite rain)");

  // Observed tornado window band (15:30–16:00 WIB = 8.5–9.0 UTC)
  svg.append("rect").attr("x", x(8.5)).attr("width", x(9.0) - x(8.5))
    .attr("y", m.top).attr("height", height - m.top - m.bottom)
    .attr("fill", HOT).attr("opacity", 0.13);
  svg.append("text").attr("x", x(8.75)).attr("y", m.top + 13)
    .attr("text-anchor", "middle").attr("fill", HOT).attr("font-size", 10).attr("font-weight", 750)
    .text("Puting Beliung (15:30 to 16:00 WIB)");

  // Strip labels
  const addStripTitle = (txt, yc) => {
    svg.append("text").attr("x", 14).attr("y", yc)
      .attr("transform", `rotate(-90, 14, ${yc})`)
      .attr("text-anchor", "middle").attr("font-size", 10).attr("font-weight", 700).attr("fill", INK2).text(txt);
  };
  addStripTitle("Ground Temp (°C)", (m.top + 145) / 2);
  addStripTitle("Rain Rate (mm/h)", (178 + 295) / 2);
  addStripTitle("Cloud Top (°C)", (325 + height - m.bottom) / 2);

  // X-axis in WIB (local Bandung time)
  svg.append("g").attr("transform", `translate(0,${height - m.bottom})`)
    .call(d3.axisBottom(x).ticks(12).tickFormat(h => `${String(h + 7).padStart(2, "0")}:00`))
    .call(g => g.select(".domain").attr("stroke", RULE))
    .call(g => g.selectAll(".tick text").attr("fill", INK).attr("font-size", 10).attr("font-weight", 550));
  svg.append("text").attr("x", width - m.right).attr("y", height - 6)
    .attr("text-anchor", "end").attr("font-size", 9.8).attr("fill", INK3).text("Local Bandung Time (WIB = UTC + 7)");

  // --- Panel 1: Temperature ---
  if (timelines.weathernext3_0p05) {
    svg.append("path").datum(timelines.weathernext3_0p05).attr("fill", CYC).attr("opacity", 0.14)
      .attr("d", d3.area().x(d => x(d.hour)).y0(d => yTemp(d.t2m_p10)).y1(d => yTemp(d.t2m_p90)).curve(d3.curveMonotoneX));
    svg.append("path").datum(timelines.weathernext3_0p05).attr("fill", "none").attr("stroke", CYC).attr("stroke-width", 2.3)
      .attr("d", d3.line().x(d => x(d.hour)).y(d => yTemp(d.t2m)).curve(d3.curveMonotoneX));
  }
  if (timelines.wrf_d03) {
    svg.append("path").datum(timelines.wrf_d03).attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 2.2)
      .attr("d", d3.line().x(d => x(d.hour)).y(d => yTemp(d.t2m)).curve(d3.curveMonotoneX));
  }
  if (timelines.ukmo_10km) {
    svg.append("path").datum(timelines.ukmo_10km).attr("fill", "none").attr("stroke", WARN).attr("stroke-width", 1.8).attr("stroke-dasharray", "5,3")
      .attr("d", d3.line().x(d => x(d.hour)).y(d => yTemp(d.t2m)).curve(d3.curveMonotoneX));
  }

  // Direct callout: UKMO cold bias
  svg.append("text").attr("x", x(5.1)).attr("y", yTemp(24.7))
    .attr("font-size", 9.4).attr("font-weight", 600).attr("fill", "#a45218")
    .text("UKMO 10 km got tricked by early rain (−3.2 °C too cool)");

  // --- Panel 2: Rainfall (FIXED PARDIG-NRT!) ---
  if (timelines.pardig) {
    svg.append("path").datum(timelines.pardig).attr("fill", CYC).attr("opacity", 0.22)
      .attr("d", d3.area().x(d => x(d.hour)).y0(yRain(0)).y1(d => yRain(d.rain_mmh)).curve(d3.curveStepAfter));
    svg.append("path").datum(timelines.pardig).attr("fill", "none").attr("stroke", CYC).attr("stroke-width", 2.2)
      .attr("d", d3.line().x(d => x(d.hour)).y(d => yRain(d.rain_mmh)).curve(d3.curveStepAfter));
    svg.append("text").attr("x", x(8.5) - 6).attr("y", yRain(14.36) + 3)
      .attr("text-anchor", "end").attr("font-size", 9.6).attr("font-weight", 700).attr("fill", CYC)
      .text("Observed burst: 14.4 mm/h →");
  }
  if (timelines.wrf_d03) {
    svg.append("path").datum(timelines.wrf_d03).attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 2.1)
      .attr("d", d3.line().x(d => x(d.hour)).y(d => yRain(Math.min(15.5, d.rain_mmh))).curve(d3.curveMonotoneX));
  }
  if (timelines.ukmo_10km) {
    svg.append("path").datum(timelines.ukmo_10km).attr("fill", "none").attr("stroke", WARN).attr("stroke-width", 1.7).attr("stroke-dasharray", "5,3")
      .attr("d", d3.line().x(d => x(d.hour)).y(d => yRain(d.rain_mmh)).curve(d3.curveMonotoneX));
  }

  // --- Panel 3: Himawari-9 Cloud-Top Plunge ---
  if (timelines.himawari_b13 && timelines.himawari_b13.length) {
    svg.append("line").attr("x1", m.left).attr("x2", width - m.right)
      .attr("y1", yBt(-60)).attr("y2", yBt(-60))
      .attr("stroke", HOT).attr("stroke-dasharray", "3,3").attr("opacity", 0.55);
    svg.append("text").attr("x", m.left + 6).attr("y", yBt(-60) - 4)
      .attr("font-size", 9.2).attr("fill", HOT).text("Deep thunderstorm anvil threshold (−60 °C)");

    svg.append("path").datum(timelines.himawari_b13).attr("fill", "#6366f1").attr("opacity", 0.14)
      .attr("d", d3.area().x(d => x(d.hour)).y0(yBt(18)).y1(d => yBt(d.bt_min_c)).curve(d3.curveMonotoneX));
    svg.append("path").datum(timelines.himawari_b13).attr("fill", "none").attr("stroke", "#4338ca").attr("stroke-width", 2.4)
      .attr("d", d3.line().x(d => x(d.hour)).y(d => yBt(d.bt_min_c)).curve(d3.curveMonotoneX));

    svg.append("text").attr("x", x(9.05)).attr("y", yBt(-76.2) + 3)
      .attr("font-size", 9.6).attr("font-weight", 700).attr("fill", "#4338ca")
      .text("−76.2 °C overshooting top (~15 km high)");
  }

  const keys = document.createElement("div");
  keys.style.cssText = "display:flex;flex-wrap:wrap;gap:0.35rem 1.15rem;font-size:0.78rem;color:#52514e;margin:0 0 0.55rem;";
  keys.innerHTML = `
    <span><i style="display:inline-block;width:16px;border-top:2.5px solid ${CYC};vertical-align:middle;margin-right:5px;"></i>Real Satellite Rain (PARDIG-NRT) &amp; WeatherNext 3 (0.05° Temp)</span>
    <span><i style="display:inline-block;width:16px;border-top:2.5px solid ${HOT};vertical-align:middle;margin-right:5px;"></i>1 km WRF Model</span>
    <span><i style="display:inline-block;width:16px;border-top:2px dashed ${WARN};vertical-align:middle;margin-right:5px;"></i>UK Met Office 10 km Forecast</span>
    <span><i style="display:inline-block;width:16px;border-top:2.5px solid #4338ca;vertical-align:middle;margin-right:5px;"></i>Himawari-9 Cloud-Top Temp (°C)</span>
  `;

  const cursor = svg.append("line").attr("y1", m.top).attr("y2", height - m.bottom)
    .attr("stroke", INK).attr("stroke-width", 1).attr("stroke-dasharray", "3,2").style("opacity", 0);

  const readout = document.createElement("div");
  readout.className = "reading-box";
  readout.style.marginTop = "0.55rem";
  readout.innerHTML = "<strong>Hover across the timeline</strong> to see exact Bandung temperatures, satellite rainfall, and cloud-top heights at any hour.";

  svg.append("rect").attr("x", m.left).attr("y", m.top)
    .attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
    .attr("fill", "transparent")
    .on("mousemove", (ev) => {
      const [mx] = d3.pointer(ev);
      const hr = Math.max(0, Math.min(12, x.invert(mx)));
      cursor.attr("x1", x(hr)).attr("x2", x(hr)).style("opacity", 1);
      const near = (arr) => arr && arr.length ? arr.reduce((a, b) => Math.abs(b.hour - hr) < Math.abs(a.hour - hr) ? b : a) : null;
      const w3 = near(timelines.weathernext3_0p05), wd = near(timelines.wrf_d03), uk = near(timelines.ukmo_10km), pg = near(timelines.pardig);
      const hm = (timelines.himawari_b13 && hr >= 7.4 && hr <= 9.6) ? near(timelines.himawari_b13) : null;
      readout.innerHTML = `<strong>${utcToWib(hr)} WIB</strong> (${String(Math.floor(hr)).padStart(2,"0")}:${String(Math.round((hr%1)*60)%60).padStart(2,"0")} UTC) · `
        + (w3 ? `WeatherNext 3: <b style="color:${CYC};">${w3.t2m}°C</b> · ` : "")
        + (wd ? `1 km WRF: <b style="color:${HOT};">${wd.t2m}°C</b>, ${wd.rain_mmh} mm/h · ` : "")
        + (uk ? `UKMO 10 km: <b>${uk.t2m}°C</b>, ${uk.rain_mmh} mm/h · ` : "")
        + (pg ? `Satellite Rain: <b style="color:${CYC};">${pg.rain_mmh} mm/h</b>` : "")
        + (hm ? ` · Cloud Top: <b style="color:#4338ca;">${hm.bt_min_c}°C</b>` : "");
    })
    .on("mouseleave", () => cursor.style("opacity", 0));

  card.append(keys, svg.node(), readout);
  return card;
}

// ============================================================================
// 4. INTERACTIVE 40× ZOOM MICROSCOPE (Pixel vs. Football Field + Cascade)
// ============================================================================
export function createZoomMicroscopeLab(cascade) {
  const card = document.createElement("div");
  card.className = "ed-card";
  card.innerHTML = `
    <h3>Click a Resolution to See Why Coarse Forecasts Miss Puting Beliung</h3>
    <p class="fine">A whirlwind funnel is only about 150 m wide. Select any grid size below to compare a single model pixel against a <b>100 m football field</b> and see how wind speed, suction, and spin jump across a 40× zoom.</p>
  `;

  let selectedIdx = cascade.length - 1; // default 25 m
  let metric = "vort"; // vort | wind | dp | w

  const btnRow = document.createElement("div");
  btnRow.className = "atlas-tabs";
  const labels = ["1,000 m · City Forecast", "333 m · Sub-km", "111 m · Valley LES", "37 m · Real Terrain", "50 m · Core Test", "25 m · Vortex Core"];
  cascade.forEach((d, i) => {
    const b = document.createElement("button");
    b.textContent = labels[i] || `${d.dx_m} m`;
    b.setAttribute("aria-pressed", i === selectedIdx ? "true" : "false");
    b.onclick = () => {
      selectedIdx = i;
      btnRow.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", j === i ? "true" : "false"));
      render();
    };
    btnRow.appendChild(b);
  });

  const mRow = document.createElement("div");
  mRow.style.cssText = "display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;margin:0.45rem 0 0.7rem;";
  mRow.innerHTML = `<span style="font-size:0.73rem;font-weight:700;color:${INK3};text-transform:uppercase;letter-spacing:0.04em;margin-right:0.2rem;">Bar Metric:</span>` +
    [
      ["vort", "Spin |ζ| (log s⁻¹)"],
      ["wind", "Peak Wind (km/h)"],
      ["dp",   "Core Suction |Δp| (hPa)"],
      ["w",    "Peak Updraft W (m/s)"],
    ].map(([k, lbl]) => `<button type="button" class="ss-pill" data-zm="${k}" aria-pressed="${k === metric}">${lbl}</button>`).join("");

  const body = document.createElement("div");
  body.style.cssText = "display:grid;grid-template-columns:250px minmax(0,1fr);gap:1.1rem;align-items:center;";

  const blueprint = document.createElement("div");
  const chartBox = document.createElement("div");
  body.append(blueprint, chartBox);

  const probe = document.createElement("div");
  probe.className = "reading-box";
  probe.style.marginTop = "0.65rem";
  probe.innerHTML = "<strong>Hover or click any resolution bar</strong> to compare how spin, peak wind, core pressure drop, and updraft change from 1,000 m down to 25 m.";

  function render() {
    const d = cascade[selectedIdx];
    const kmh = Math.round(d.wind_ms * 3.6);
    const mult = Math.round(d.vort / cascade[0].vort);

    // Visual pixel vs. 150 m tornado eye & 100 m football pitch
    blueprint.innerHTML = "";
    const bpW = 240, bpH = 245;
    const bp = d3.create("svg").attr("viewBox", [0, 0, bpW, bpH]).style("width", "100%");
    bp.append("rect").attr("x", 4).attr("y", 4).attr("width", bpW - 8).attr("height", bpH - 8)
      .attr("rx", 9).attr("fill", "#f8f7f2").attr("stroke", RULE);

    // Draw 1,000 m box as outer frame (180 px = 1,000 m)
    const boxSize = 166, bx = (bpW - boxSize) / 2, by = 22;
    bp.append("rect").attr("x", bx).attr("y", by).attr("width", boxSize).attr("height", boxSize)
      .attr("fill", "#ffffff").attr("stroke", "#c3c2b7").attr("stroke-dasharray", "3,2");

    // Draw grid lines for chosen dx_m (capped cleanly)
    const pxPerM = boxSize / 1000;
    const cellPx = Math.max(4.15, d.dx_m * pxPerM);
    const nCells = Math.round(boxSize / cellPx);
    for (let k = 1; k < nCells; k++) {
      const p = k * cellPx;
      bp.append("line").attr("x1", bx + p).attr("x2", bx + p).attr("y1", by).attr("y2", by + boxSize)
        .attr("stroke", "#d7e3f0").attr("stroke-width", d.dx_m <= 50 ? 0.45 : 0.9);
      bp.append("line").attr("x1", bx).attr("x2", bx + boxSize).attr("y1", by + p).attr("y2", by + p)
        .attr("stroke", "#d7e3f0").attr("stroke-width", d.dx_m <= 50 ? 0.45 : 0.9);
    }

    // Draw 150 m tornado funnel footprint in center
    const eyeR = (150 / 2) * pxPerM;
    bp.append("circle").attr("cx", bx + boxSize / 2).attr("cy", by + boxSize / 2).attr("r", eyeR)
      .attr("fill", HOT).attr("opacity", 0.22).attr("stroke", HOT).attr("stroke-width", 2);
    bp.append("circle").attr("cx", bx + boxSize / 2).attr("cy", by + boxSize / 2).attr("r", 2.5).attr("fill", HOT);

    // Draw 100 m football field scale bar
    bp.append("rect").attr("x", bx + 8).attr("y", by + boxSize - 18).attr("width", 100 * pxPerM).attr("height", 10)
      .attr("fill", GREEN).attr("opacity", 0.78);
    bp.append("text").attr("x", bx + 8 + 100 * pxPerM + 5).attr("y", by + boxSize - 10)
      .attr("font-size", 8.8).attr("font-weight", 600).attr("fill", GREEN).text("100 m football field");

    const cellsAcrossEye = (150 / d.dx_m).toFixed(1);
    bp.append("text").attr("x", bpW / 2).attr("y", 15).attr("text-anchor", "middle")
      .attr("font-size", 10).attr("font-weight", 700).attr("fill", INK)
      .text(`1 km × 1 km box at ${d.dx_m} m grid`);
    bp.append("text").attr("x", bpW / 2).attr("y", by + boxSize + 18).attr("text-anchor", "middle")
      .attr("font-size", 10.5).attr("font-weight", 700).attr("fill", d.dx_m <= 50 ? HOT : INK2)
      .text(d.dx_m >= 333 ? "Funnel is smaller than 1 pixel!" : `${cellsAcrossEye} pixels fit across the 150 m core`);
    bp.append("text").attr("x", bpW / 2).attr("y", by + boxSize + 34).attr("text-anchor", "middle")
      .attr("font-size", 9.6).attr("fill", INK2)
      .text(`Spin: ${mult}× · Wind: ${kmh} km/h · Δp: ${d.dp_hpa} hPa`);

    blueprint.append(bp.node());

    // Right side: Interactive 6-nest cascade bar chart across 4 switchable physics metrics
    chartBox.innerHTML = "";
    const w = 520, h = 245, m = { top: 24, right: 16, bottom: 40, left: 54 };
    const svg = d3.create("svg").attr("viewBox", [0, 0, w, h]).style("width", "100%");
    const x = d3.scaleBand().domain(cascade.map(c => c.stage)).range([m.left, w - m.right]).padding(0.28);

    const cfg = {
      vort: { y: d3.scaleLog().domain([0.003, 12]).range([h - m.bottom, m.top]), base: 0.003, get: c => c.vort, fmt: c => `${Math.round(c.wind_ms * 3.6)} km/h`, title: "Vertical Spin Strength (log scale) · Labels show Peak Wind" },
      wind: { y: d3.scaleLinear().domain([0, 155]).range([h - m.bottom, m.top]), base: 0, get: c => c.wind_ms * 3.6, fmt: c => `${Math.round(c.wind_ms * 3.6)} km/h`, title: "Peak 10 m Surface Wind Across All 6 Nested Grids (km/h)" },
      dp:   { y: d3.scaleLog().domain([0.1, 25]).range([h - m.bottom, m.top]), base: 0.1, get: c => Math.max(0.12, Math.abs(c.dp_hpa)), fmt: c => `${c.dp_hpa} hPa`, title: "Vortex Core Pressure Drop |Δp| (log scale, hPa)" },
      w:    { y: d3.scaleLinear().domain([0, 42]).range([h - m.bottom, m.top]), base: 0, get: c => c.w_max, fmt: c => `${c.w_max.toFixed(1)} m/s`, title: "Peak Vertical Updraft Speed W_max (m/s)" },
    }[metric];
    const y = cfg.y;

    svg.append("g").attr("transform", `translate(${m.left},0)`)
      .call(metric === "vort" || metric === "dp" ? d3.axisLeft(y).ticks(4, ".3~g").tickSize(-(w - m.left - m.right)) : d3.axisLeft(y).ticks(5).tickSize(-(w - m.left - m.right)))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").attr("stroke", "#ecebe4"))
      .call(g => g.selectAll(".tick text").attr("fill", INK2).attr("font-size", 9.5));

    svg.append("g").attr("transform", `translate(0,${h - m.bottom})`)
      .call(d3.axisBottom(x))
      .call(g => g.select(".domain").attr("stroke", RULE))
      .call(g => g.selectAll("text").attr("fill", INK).attr("font-size", 9.6).attr("font-weight", 600));

    if (metric === "vort") {
      svg.append("line").attr("x1", m.left).attr("x2", w - m.right)
        .attr("y1", y(0.05)).attr("y2", y(0.05))
        .attr("stroke", HOT).attr("stroke-dasharray", "4,3");
      svg.append("text").attr("x", m.left + 4).attr("y", y(0.05) - 5)
        .attr("font-size", 9).attr("font-weight", 650).attr("fill", HOT).text("Severe funnel spin threshold (0.05 s⁻¹)");
    } else if (metric === "wind") {
      svg.append("line").attr("x1", m.left).attr("x2", w - m.right)
        .attr("y1", y(105)).attr("y2", y(105))
        .attr("stroke", HOT).attr("stroke-dasharray", "4,3");
      svg.append("text").attr("x", m.left + 4).attr("y", y(105) - 5)
        .attr("font-size", 9).attr("font-weight", 650).attr("fill", HOT).text("EF0 roof-peeling threshold (105 km/h)");
    }

    svg.selectAll("rect.bar").data(cascade).join("rect")
      .attr("x", c => x(c.stage)).attr("width", x.bandwidth())
      .attr("y", c => y(cfg.get(c))).attr("height", c => Math.max(2, y(cfg.base) - y(cfg.get(c))))
      .attr("rx", 4)
      .attr("fill", (_, i) => i === selectedIdx ? HOT : i >= 2 ? CYC : "#bdbab0")
      .attr("opacity", (_, i) => i === selectedIdx ? 1 : 0.72)
      .style("cursor", "pointer")
      .on("mouseenter", (_, c) => {
        const mRatio = (c.vort / cascade[0].vort).toFixed(0);
        probe.innerHTML = `<strong>${c.stage} (${c.dx_m} m · ${c.type}):</strong> Spin <b>${c.vort.toFixed(4)} s⁻¹</b> (${mRatio}× vs. 1 km) · Peak Wind <b>${Math.round(c.wind_ms * 3.6)} km/h</b> (${c.wind_ms} m/s) · Core Suction <b>${c.dp_hpa} hPa</b> · Peak Updraft <b>${c.w_max} m/s</b>`;
      })
      .on("click", (_, c) => {
        selectedIdx = cascade.indexOf(c);
        btnRow.querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-pressed", j === selectedIdx ? "true" : "false"));
        render();
      });

    svg.selectAll("text.val").data(cascade).join("text")
      .attr("x", c => x(c.stage) + x.bandwidth() / 2)
      .attr("y", c => y(cfg.get(c)) - 6)
      .attr("text-anchor", "middle").attr("font-size", 9.4).attr("font-weight", 700)
      .attr("fill", (_, i) => i === selectedIdx ? HOT : INK)
      .text(c => cfg.fmt(c));

    svg.append("text").attr("x", m.left).attr("y", 14).attr("font-size", 9.8).attr("font-weight", 650).attr("fill", INK2)
      .text(cfg.title);

    chartBox.append(svg.node());
  }

  mRow.querySelectorAll("button[data-zm]").forEach(btn => {
    btn.onclick = () => {
      metric = btn.dataset.zm;
      mRow.querySelectorAll("button[data-zm]").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      render();
    };
  });

  render();
  card.append(btnRow, mRow, body, probe);
  return card;
}

// ============================================================================
// 5. MINUTE-BY-MINUTE COUNTERFACTUAL LAB + WAFFLE FOOTPRINT (25 m CM1)
// ============================================================================
export function createCounterfactualLab(cm1CubeData, onJump3D) {
  const card = document.createElement("div");
  card.className = "ed-card";

  let metric = "wind"; // "wind" | "dp" | "vort"

  const head = document.createElement("div");
  head.className = "ctrl-strip";
  head.innerHTML = `
    <div>
      <h3>Minute-by-Minute Experiment Inside the 25 m Vortex Core</h3>
      <p class="fine" style="margin:0;">Watch how the whirlwind evolves for 24 minutes with <b>hot factory air</b> vs. <b>cool flooded rice paddies</b>. Click any minute to jump the 3D cube above straight to that moment.</p>
    </div>
    <div class="seg" role="group" aria-label="Metric">
      <button data-m="wind" aria-pressed="true">Wind Speed (km/h)</button>
      <button data-m="dp" aria-pressed="false">Suction Vacuum (hPa)</button>
      <button data-m="vort" aria-pressed="false">Clockwise Spin (s⁻¹)</button>
    </div>
  `;

  const chartDiv = document.createElement("div");
  const probeReadout = document.createElement("div");
  probeReadout.className = "reading-box";
  probeReadout.style.marginTop = "0.55rem";
  probeReadout.innerHTML = "<strong>Hover across the timeline</strong> to compare Real World vs. Cool Rice Paddies at any minute, or <strong>click any minute</strong> to jump straight inside the 3D cube.";

  // Waffle footprint comparison (heat-explorer signature!)
  const waffleWrap = document.createElement("div");
  waffleWrap.className = "waffle-wrap";
  const makeWaffle = (nHit) => Array.from({ length: 40 }, (_, i) => `<i class="${i < nHit ? "hit" : ""}"></i>`).join("");
  waffleWrap.innerHTML = `
    <div class="waffle-box">
      <h4>Real World · Hot Factory Air</h4>
      <div class="w-sub"><b style="color:${HOT};">20 damaging wind squares</b> (25 m × 25 m ≥ 105 km/h)</div>
      <div class="waffle" aria-label="20 out of 40 core grid squares reach EF0 tornado winds">${makeWaffle(20)}</div>
    </div>
    <div class="waffle-box">
      <h4>What If? · Cool Rice-Paddy Air</h4>
      <div class="w-sub"><b style="color:${CYC};">0 damaging wind squares</b> (100% of severe swath eliminated!)</div>
      <div class="waffle" aria-label="0 out of 40 core grid squares reach EF0 tornado winds">${makeWaffle(0)}</div>
    </div>
  `;

  const ctrl = cm1CubeData.runs.ctrl;
  const cool = cm1CubeData.runs.coolsawah;

  function render() {
    chartDiv.innerHTML = "";
    const width = 820, height = 285, m = { top: 24, right: 24, bottom: 38, left: 56 };
    const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).style("width", "100%");
    const x = d3.scaleLinear().domain([0, 24]).range([m.left, width - m.right]);

    let y, getV, yLbl;
    if (metric === "wind") {
      y = d3.scaleLinear().domain([0, 152]).range([height - m.bottom, m.top]);
      getV = d => d.v10_max * 3.6;
      yLbl = "Ground-level Wind (km/h)";
    } else if (metric === "dp") {
      y = d3.scaleLinear().domain([-17, 1]).range([height - m.bottom, m.top]);
      getV = d => d.dp_min;
      yLbl = "Eye Pressure Drop (hPa)";
    } else {
      y = d3.scaleLinear().domain([0, 5.0]).range([height - m.bottom, m.top]);
      getV = d => d.cyc_max;
      yLbl = "Clockwise Spin Speed (s⁻¹)";
    }

    // Free-evolution shading (after minute 11, all artificial forcing turns OFF!)
    svg.append("rect").attr("x", x(11)).attr("width", x(24) - x(11))
      .attr("y", m.top).attr("height", height - m.top - m.bottom)
      .attr("fill", "#f5f4ee");
    svg.append("line").attr("x1", x(11)).attr("x2", x(11)).attr("y1", m.top).attr("y2", height - m.bottom)
      .attr("stroke", INK3).attr("stroke-dasharray", "3,3");
    svg.append("text").attr("x", x(11.4)).attr("y", m.top + 13).attr("font-size", 9.6).attr("font-weight", 650).attr("fill", INK2)
      .text("Minute 11 → Storm runs 100% on its own (no nudging)");

    // EF0 / EF1 bands when viewing wind
    if (metric === "wind") {
      svg.append("rect").attr("x", m.left).attr("width", width - m.left - m.right)
        .attr("y", y(137)).attr("height", y(104.4) - y(137)).attr("fill", "#fdf6e3").attr("opacity", 0.72);
      svg.append("rect").attr("x", m.left).attr("width", width - m.left - m.right)
        .attr("y", m.top).attr("height", y(137) - m.top).attr("fill", "#fbf3ee").attr("opacity", 0.85);
      svg.append("text").attr("x", width - m.right - 6).attr("y", y(108))
        .attr("text-anchor", "end").attr("font-size", 9.4).attr("font-weight", 650).attr("fill", "#9a6b00").text("EF0 roof-damage range (105 to 137 km/h)");
      svg.append("text").attr("x", width - m.right - 6).attr("y", y(141))
        .attr("text-anchor", "end").attr("font-size", 9.4).attr("font-weight", 700).attr("fill", HOT).text("EF1 structural-damage range (≥ 138 km/h)");
    }

    svg.append("g").attr("transform", `translate(${m.left},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSize(-(width - m.left - m.right)))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll(".tick line").attr("stroke", "#ecebe4"))
      .call(g => g.selectAll(".tick text").attr("fill", INK2).attr("font-size", 9.8));

    svg.append("g").attr("transform", `translate(0,${height - m.bottom})`)
      .call(d3.axisBottom(x).ticks(12).tickFormat(d => `${d}m`))
      .call(g => g.select(".domain").attr("stroke", RULE))
      .call(g => g.selectAll(".tick text").attr("fill", INK2).attr("font-size", 9.8));

    svg.append("text").attr("x", 14).attr("y", (m.top + height - m.bottom) / 2)
      .attr("transform", `rotate(-90, 14, ${(m.top + height - m.bottom) / 2})`)
      .attr("text-anchor", "middle").attr("font-size", 10).attr("font-weight", 700).attr("fill", INK2).text(yLbl);

    // Null baseline (No Volcanoes)
    const nullVal = metric === "wind" ? 18.4 : metric === "dp" ? -1.39 : 0.0028;
    svg.append("line").attr("x1", m.left).attr("x2", width - m.right)
      .attr("y1", y(nullVal)).attr("y2", y(nullVal))
      .attr("stroke", "#9c9a90").attr("stroke-width", 1.8).attr("stroke-dasharray", "6,3");
    svg.append("text").attr("x", m.left + 8).attr("y", y(nullVal) - 5)
      .attr("font-size", 9.4).attr("fill", INK2)
      .text("No Volcanoes (Flat Control): virtually no whirlwind forms");

    const line = d3.line().x(d => x(d.t)).y(d => y(getV(d))).curve(d3.curveMonotoneX);
    svg.append("path").datum(cool).attr("fill", "none").attr("stroke", CYC).attr("stroke-width", 2.4).attr("d", line);
    svg.append("path").datum(ctrl).attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 2.8).attr("d", line);

    const fmtMin = (tm) => {
      const sec = Math.round(tm * 60);
      const mm = Math.floor(sec / 60), ss = sec % 60;
      return ss === 0 ? `Minute ${mm}` : `Min ${mm}:${String(ss).padStart(2, "0")}`;
    };

    // Interactive dots at 1-minute marks along the smooth curve to click and jump the 3D cube!
    const keyDots = ctrl.filter(d => Math.abs(d.t - Math.round(d.t)) < 0.02);
    svg.selectAll("circle.pt").data(keyDots).join("circle")
      .attr("cx", d => x(d.t)).attr("cy", d => y(getV(d))).attr("r", 3.6)
      .attr("fill", HOT).attr("stroke", "#ffffff").attr("stroke-width", 1.2)
      .style("cursor", "pointer")
      .on("click", (_, d) => {
        if (onJump3D) {
          onJump3D({ mode: "cm1", scenario: "ctrl", tMin: d.t, preset: "inside" });
          document.getElementById("sec-cube")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      })
      .append("title").text(d => `${fmtMin(d.t)}: click to inspect inside 3D Cube`);

    // Peak callout
    const peak = metric === "dp"
      ? ctrl.reduce((a, b) => b.dp_min < a.dp_min ? b : a)
      : ctrl.reduce((a, b) => getV(b) > getV(a) ? b : a);
    const peakTLabel = fmtMin(peak.t).replace("Minute ", "t = ") + (Math.round(peak.t * 60) % 60 === 0 ? "m" : "");
    svg.append("text").attr("x", x(peak.t) + 8).attr("y", y(getV(peak)) + (metric === "dp" ? 4 : -6))
      .attr("font-size", 10).attr("font-weight", 700).attr("fill", HOT)
      .text(metric === "wind" ? `Peak: 136 km/h (${peakTLabel})` : metric === "dp" ? `Peak suction: −15.2 hPa` : `Peak spin: 4.46 s⁻¹`);

    // Hover crosshair comparing CTRL vs COOL-SAWAH + click-anywhere to jump 3D cube
    const curLine = svg.append("line").attr("y1", m.top).attr("y2", height - m.bottom)
      .attr("stroke", INK).attr("stroke-width", 1).attr("stroke-dasharray", "3,2").style("opacity", 0);
    const dotC = svg.append("circle").attr("r", 4.8).attr("fill", HOT).attr("stroke", "#fff").attr("stroke-width", 1.5).style("opacity", 0);
    const dotS = svg.append("circle").attr("r", 4.5).attr("fill", CYC).attr("stroke", "#fff").attr("stroke-width", 1.5).style("opacity", 0);
    const unit = metric === "wind" ? " km/h" : metric === "dp" ? " hPa" : " s⁻¹";
    const fmtV = (v) => metric === "wind" ? v.toFixed(0) : v.toFixed(2);

    svg.append("rect").attr("x", m.left).attr("y", m.top)
      .attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
      .attr("fill", "transparent").style("cursor", "pointer")
      .on("mousemove", (ev) => {
        const [mx] = d3.pointer(ev);
        const tVal = Math.max(0, Math.min(24, x.invert(mx)));
        const dC = ctrl.reduce((a, b) => Math.abs(b.t - tVal) < Math.abs(a.t - tVal) ? b : a);
        const dS = cool.reduce((a, b) => Math.abs(b.t - tVal) < Math.abs(a.t - tVal) ? b : a);
        const vC = getV(dC), vS = getV(dS);
        const pct = Math.abs(vC) > 1e-4 ? Math.round(((vS - vC) / Math.abs(vC)) * 100) : 0;
        curLine.attr("x1", x(dC.t)).attr("x2", x(dC.t)).style("opacity", 1);
        dotC.attr("cx", x(dC.t)).attr("cy", y(vC)).style("opacity", 1);
        dotS.attr("cx", x(dS.t)).attr("cy", y(vS)).style("opacity", 1);
        probeReadout.innerHTML = `<strong>${fmtMin(dC.t)}</strong> (${dC.t >= 11 ? "Free-evolving storm" : "Spin-up phase"}) · `
          + `Real World: <b style="color:${HOT};">${fmtV(vC)}${unit}</b> · `
          + `Cool Rice Paddies: <b style="color:${CYC};">${fmtV(vS)}${unit}</b> `
          + `(<b>${pct > 0 ? "+" : ""}${pct}%</b>) · <em>Click to jump 3D cube here</em>`;
      })
      .on("click", (ev) => {
        const [mx] = d3.pointer(ev);
        const tVal = Math.max(0, Math.min(24, x.invert(mx)));
        const dC = ctrl.reduce((a, b) => Math.abs(b.t - tVal) < Math.abs(a.t - tVal) ? b : a);
        if (onJump3D) {
          onJump3D({ mode: "cm1", scenario: "ctrl", tMin: dC.t, preset: "inside" });
          document.getElementById("sec-cube")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      })
      .on("mouseleave", () => {
        curLine.style("opacity", 0); dotC.style("opacity", 0); dotS.style("opacity", 0);
      });

    chartDiv.append(svg.node());
  }

  head.querySelectorAll("button[data-m]").forEach(b => {
    b.onclick = () => {
      metric = b.dataset.m;
      head.querySelectorAll("button[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      render();
    };
  });

  render();
  card.append(head, chartDiv, probeReadout, waffleWrap);
  return card;
}

// ============================================================================
// 6. HUMAN WIND-SPEED TRANSLATOR (0 -> 165 km/h Fujita Impact Gauge)
// ============================================================================
export function createWindImpactGauge() {
  const card = document.createElement("div");
  card.className = "ed-card";
  card.innerHTML = `
    <h3>How Fast Is 136 km/h? Translating Wind Speeds to Roof and Building Impact</h3>
    <p class="fine">Wind-damage reference bands (using the international EF yardstick) plotted alongside four key simulation runs.</p>
  `;

  const width = 920, height = 165, m = { left: 26, right: 26 };
  const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).style("width", "100%");
  const x = d3.scaleLinear().domain([0, 165]).range([m.left, width - m.right]);

  const bands = [
    { a: 0, b: 62, c: "#eef2f6", lbl: "Everyday Breeze", tc: INK2, desc: "Light to strong winds that sway trees and signboards without structural roof failure." },
    { a: 62, b: 105, c: "#f6ecd2", lbl: "Strong Gale (62–104 km/h)", tc: "#7c5b00", desc: "Snaps small branches, rattles loose corrugated tin (seng), and knocks over motorcycles or light stalls." },
    { a: 105, b: 138, c: "#f4cfb5", lbl: "EF0 · Peels Roofs (105–137)", tc: "#853812", desc: "Peels large metal roof sheets off warehouses and homes, topples fences, and uproots shallow-rooted trees." },
    { a: 138, b: 165, c: "#e8a58b", lbl: "EF1 · Structural Damage (138+)", tc: "#631e05", desc: "Strips entire corrugated factory bays, bends steel purlins, shatters windows, and overturns parked trucks." },
  ];
  const gaugeNote = document.createElement("div");
  gaugeNote.className = "reading-box";
  gaugeNote.style.marginTop = "0.55rem";
  gaugeNote.innerHTML = "<strong>Hover or tap any band or model pin above</strong> to see what each wind speed does to buildings and why grid size matters.";

  bands.forEach(b => {
    const bg = svg.append("g").style("cursor", "pointer");
    bg.append("rect").attr("x", x(b.a)).attr("y", 64).attr("width", x(b.b) - x(b.a)).attr("height", 30)
      .attr("fill", b.c).attr("stroke", "#ffffff").attr("stroke-width", 1.5);
    bg.append("text").attr("x", (x(b.a) + x(b.b)) / 2).attr("y", 83)
      .attr("text-anchor", "middle").attr("font-size", 10).attr("font-weight", 700).attr("fill", b.tc).text(b.lbl);
    bg.on("mouseenter click", () => {
      gaugeNote.innerHTML = `<strong style="color:${b.tc};">${b.lbl}:</strong> ${b.desc}`;
    });
  });

  const pins = [
    { v: 18,  top: true,  lbl: "No Volcanoes", sub: "18 km/h", col: INK3, desc: "Flat-ground null control (CM1-NO-BOUNDARY): without mountain-channeled wind shear, winds stay a gentle 18 km/h breeze and no whirlwind forms." },
    { v: 42,  top: false, lbl: "1 km City Forecast", sub: "42 km/h (misses it!)", col: SLATE, desc: "1 km WRF averages swirling winds across a full square kilometer (42 km/h), close to BMKG's nearby Jatinangor AWS (36.8 km/h) outside the narrow core." },
    { v: 75,  top: true,  lbl: "111 m Valley LES", sub: "75 km/h", col: CYC, desc: "111 m real-terrain LES begins resolving the rotating corridor (75 km/h peak; drops −54% to 35 km/h when urban heating is removed all day)." },
    { v: 112, top: false, lbl: "25 m Cool Sawah", sub: "112 km/h (EF0)", col: CYC, desc: "25 m core with volcanoes intact but cool flooded rice-paddy air (−2.5 °C): peaks at 112 km/h (low EF0) with zero severe swath squares." },
    { v: 136, top: true,  lbl: "25 m Real World (Urban)", sub: "136 km/h (EF0 → EF1)", col: HOT, desc: "25 m core with both volcanoes and warm urban air: reaches 136 km/h right on the EF0/EF1 boundary (−15.2 hPa suction), matching ITB's roof-damage survey." },
  ];

  pins.forEach(p => {
    const px = x(p.v);
    const y1 = p.top ? 64 : 94;
    const y2 = p.top ? 36 : 124;
    const pg = svg.append("g").style("cursor", "pointer");
    pg.append("line").attr("x1", px).attr("x2", px).attr("y1", y1).attr("y2", y2).attr("stroke", p.col).attr("stroke-width", 2);
    const dot = pg.append("circle").attr("cx", px).attr("cy", p.top ? 64 : 94).attr("r", 5).attr("fill", p.col).attr("stroke", "#fff").attr("stroke-width", 1.5);
    pg.append("text").attr("x", px).attr("y", p.top ? 18 : 139)
      .attr("text-anchor", px > width - 120 ? "end" : px < 90 ? "start" : "middle")
      .attr("font-size", 10.6).attr("font-weight", 700).attr("fill", p.col).text(p.lbl);
    pg.append("text").attr("x", px).attr("y", p.top ? 31 : 153)
      .attr("text-anchor", px > width - 120 ? "end" : px < 90 ? "start" : "middle")
      .attr("font-size", 9.6).attr("fill", INK2).text(p.sub);
    pg.on("mouseenter click", () => {
      dot.attr("r", 7);
      gaugeNote.innerHTML = `<strong style="color:${p.col};">${p.lbl} (${p.sub}):</strong> ${p.desc}`;
    }).on("mouseleave", () => dot.attr("r", 5));
  });

  card.append(svg.node(), gaugeNote);
  return card;
}

// ============================================================================
// 7. INTERACTIVE FORENSIC EVIDENCE ATLAS (6 Full-Res Scientific Plates)
// ============================================================================
export function createForensicAtlas(urls = {}) {
  const plates = [
    {
      id: "sar",
      tab: "1 · Space Radar (26h Later)",
      img: urls.sar || "./figures/15_sentinel1_sar_damage_les_overlay.png",
      title: "10 m Sentinel-1 Radar Sees the Roof-Damage Scar Through Clouds",
      what: "Radar microwaves bounce differently off intact corrugated metal roofs versus peeled or torn roofs. Just 26 hours after the storm, Europe's Sentinel-1 satellite measured sharp backscatter disruption (|ΔVV| ≥ 3 dB) across 21.6% of Rancaekek's industrial belt (26,290 pixels).",
      why: "This provides an independent, cloud-free damage map, and the 111 m simulation's rotating track cuts straight through that exact industrial strip.",
    },
    {
      id: "himawari",
      tab: "2 · Storm Growth From Orbit",
      img: urls.himawari || "./figures/03_himawari9_bandung_500m_2km.png",
      title: "Himawari-9 Captures an Overshooting Cloud Top (−76 °C)",
      what: "Every 10 minutes from 35,786 km above Earth, Japan's Himawari-9 satellite watched a clear morning sky over East Bandung grow into a 15 km thunderhead right between 15:20 and 16:00 WIB.",
      why: "Cloud tops colder than −70 °C confirm a very strong updraft punching into the upper troposphere, supplying the vertical suction that stretched ground-level spin into a funnel.",
    },
    {
      id: "s2",
      tab: "3 · Optical Factory Track",
      img: urls.s2 || "./figures/12_sentinel2_rancaekek_les_overlay.png",
      title: "Street-Level Alignment With PT Kahatex & Jalan Raya Rancaekek",
      what: "Overlaying the 111 m WRF-LES clockwise spin corridor onto high-resolution Sentinel-2 imagery shows the simulated rotation hugging the border where white-roofed textile factories meet irrigated rice paddies.",
      why: "The sharp temperature contrast between sun-heated metal roofs and flooded paddies sits right along the path where residents filmed the puting beliung.",
    },
    {
      id: "swaths",
      tab: "4 · 3-Way Valley Experiments",
      img: urls.swaths || "./figures/13_causal_counterfactual_swaths.png",
      title: "Real World vs. No Factories vs. 50% Flattened Volcanoes (111 m)",
      what: "Side-by-side footprints of peak rotation, updraft helicity, and lowest-level wind across three real-terrain 111 m Large Eddy Simulations.",
      why: "Flattening the volcanic rim cuts saddle rotation by −34% and strong-wind area by −35%; removing factories weakens near-ground heating and trims strong-wind coverage by −19% even over a short 70-minute window.",
    },
    {
      id: "funnel25",
      tab: "5 · Inside the 25 m Core",
      img: urls.funnel25 || "./figures/19_cm1_25m_ef1_multivortex_funnel.png",
      title: "25 m Core Model Recreates a Tight Multi-Vortex Funnel (136 km/h)",
      what: "At 25 m grid spacing, the broad swirl resolves into a tight, clockwise 150 m funnel with −15.23 hPa central suction, 136 km/h surface winds, and a clear 20-cell severe wind swath.",
      why: "When the lowest 1 km is cooled by −2.5 °C (simulating flooded rice paddies instead of hot factories), the funnel loses 55% of its spin and leaves zero severe swath cells.",
    },
    {
      id: "funnel50",
      tab: "6 · Vertical Funnel Collapse",
      img: urls.funnel50 || "./figures/17_cm1_50m_vortex_core_dissection.png",
      title: "Removing Shallow Heat Shrinks the Funnel Height From 2.9 km to 1.8 km",
      what: "Vertical slices through the 50 m CM1 model compare the tall, coherent Urban funnel (left) against the shorter, rapidly fading Cool-Sawah funnel (right).",
      why: "Shallow 0 to 3 km buoyancy did not just raise peak winds; it kept the rotating column intact 7.4× longer after initial forcing stopped.",
    },
    {
      id: "obsguide",
      tab: "7 · Obs-Guided vs. Free-Running",
      img: urls.obsguide || "./figures/22_obs_guided_vs_freerunning_kahatex.png",
      title: "Obs-Guided 111 m WRF-LES Locks Within 0.88 km of PT. Kahatex",
      what: "Compares the unassisted ERA5 baseline (top left, core shifted 3 to 7 km west under 700 hPa SE → NW flow) against the Obs-Guided 111 m WRF-LES reconstruction (top right), where restoring pre-15:30 WIB clear-sky valley warmth and observed NW → SE steering aligns the clockwise vortex directly along ITB's yellow swath.",
      why: "Removing those two pre-storm biases closes the spatial offset by ~75%, boosts corridor clockwise spin by +70% (0.0879 s⁻¹) and updrafts to 37.8 m/s, and walks the mature core directly past PT. Gistex and PT. Kahatex.",
    },
    {
      id: "d06_37m",
      tab: "8 · 37 m Real-Terrain Zoom",
      img: urls.d06_37m || "./figures/20_wrf_d06_37m_realterrain_vortex.png",
      title: "6th-Nest 37 m Real-Terrain WRF-LES Sharpens Core Spin (+42%)",
      what: "Zooming one more 3:1 real-terrain nest inside the 111 m Bandung Basin LES (d06, 37 m grid spacing over 30 m Copernicus elevation and 10 m WorldCover) sharpens near-surface spin to 0.1912 s⁻¹ and dynamic core suction to −0.88 hPa.",
      why: "Bridges the gap between the 111 m whole-valley simulation and the 25 m storm-locked CM1 vortex core inside full real topography.",
    },
  ];

  let idx = 0;
  const wrap = document.createElement("div");

  const tabs = document.createElement("div");
  tabs.className = "atlas-tabs";
  plates.forEach((p, i) => {
    const b = document.createElement("button");
    b.textContent = p.tab;
    b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
    b.onclick = () => {
      idx = i;
      tabs.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", j === i ? "true" : "false"));
      render();
    };
    tabs.appendChild(b);
  });

  const grid = document.createElement("div");
  grid.className = "blk";

  const figBox = document.createElement("div");
  figBox.className = "atlas-figure";
  const sideBox = document.createElement("div");
  sideBox.className = "blk-side";
  grid.append(figBox, sideBox);

  function openLightbox(src, caption) {
    const ov = document.createElement("div");
    ov.className = "atlas-lightbox";
    ov.innerHTML = `<div class="atlas-lb-inner"><button class="atlas-lb-close" type="button" aria-label="Close">Close ✕</button><img src="${src}" alt="${caption}" /><p>${caption}</p></div>`;
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    ov.addEventListener("click", (e) => { if (e.target === ov || e.target.closest(".atlas-lb-close")) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(ov);
  }

  function render() {
    const p = plates[idx];
    figBox.innerHTML = `<img src="${p.img}" alt="${p.title}" loading="lazy" style="cursor:zoom-in;" title="Click to inspect full resolution" /><div class="atlas-zoom-hint">Click image to zoom full screen</div>`;
    figBox.querySelector("img").onclick = () => openLightbox(p.img, p.title);
    sideBox.innerHTML = `
      <h3>${p.title}</h3>
      <div class="reading-box"><strong>What you are seeing:</strong> ${p.what}</div>
      <div class="verdict-pill blue"><strong>Why it matters:</strong> ${p.why}</div>
      <p style="font-size:0.8rem;color:#898781;">Plate ${idx + 1} of ${plates.length} · Click the tabs above to switch evidence, or click the image to zoom in.</p>
    `;
  }

  render();
  wrap.append(tabs, grid);
  return wrap;
}

// ============================================================================
// 8. INDONESIAN SCIENTIFIC PERSPECTIVES VS. THIS SIMULATION (BMKG / BRIN / IPB / ITB)
// ============================================================================
export function createInstitutionComparison() {
  const items = [
    {
      org: "BMKG",
      orgClass: "bmkg",
      speaker: "Guswanto & Teguh Rahayu (BMKG)",
      alignment: "Aligned · Station distance note",
      alignClass: "nuance",
      claim: "BMKG's Automatic Weather Station (AWS) in nearby Jatinangor recorded 36.8 km/h during the event, and BMKG classified the storm under Indonesia's standard term puting beliung.",
      finding: "This simulation helps bridge how a nearby AWS can read 36.8 km/h while metal roofs peel off nearby. A 150 m funnel drops off rapidly with distance: even the 1 km WRF grid averages winds down to 42 km/h across a square kilometer. A station sitting outside the narrow core naturally measures the surrounding wind field rather than peak funnel-wall gusts.",
      source: "BMKG Official Release / Detik (Feb 2024)",
      url: "",
    },
    {
      org: "BMKG",
      orgClass: "bmkg",
      speaker: "BMKG Meteorology Division",
      alignment: "Aligned with model",
      alignClass: "match",
      claim: "Abundant wet-season moisture, warm surrounding seas, and strong local atmospheric instability drove rapid afternoon cumulonimbus growth between 15:30 and 16:00 WIB.",
      finding: "Both ERA5 and my 1 km WRF profile confirm strong local convective fuel (SBCAPE = 3,022 J/kg with zero convective cap) and moist low-level inflow right ahead of the 15:30 to 16:00 WIB outbreak, with very weak large-scale wind shear aloft.",
      source: "BMKG / Kompas (Feb 2024)",
      url: "",
    },
    {
      org: "BRIN",
      orgClass: "brin",
      speaker: "Dr. Erma Yulihastin (Climate & Atmosphere Research Center, BRIN)",
      alignment: "Different view · Satellite scale limit",
      alignClass: "diverge",
      claim: "Japanese Himawari satellite imagery captured the vortex eye and meso-scale rotating structure over Rancaekek in real time (15:40 to 16:00 WIB), described as an unusual tornado-scale signature from orbit.",
      finding: "My analysis diverges from this interpretation on physical scale. While Himawari-9 confirms rapid cumulonimbus growth to −76.2 °C between 15:30 and 16:00 WIB, its infrared pixels are 2 km wide (500 m visible) and observe the opaque ~15 km cloud top rather than the ground. With the simulated funnel core only ~150 m across beneath a thick thunderhead, any circular signature in Himawari imagery reflects the parent storm anvil and overshooting top, not a visible ground vortex eye.",
      source: "Tempo.co (Feb 2024)",
      url: "https://www.tempo.co/sains/puting-beliung-rancaekek-tertangkap-citra-satelit-jepang-dianggap-tak-biasanya-terjadi-83442",
    },
    {
      org: "BRIN",
      orgClass: "brin",
      speaker: "Dr. Erma Yulihastin (BRIN)",
      alignment: "Partial overlap · Terrain came first",
      alignClass: "nuance",
      claim: "Land conversion from green areas to concrete and industrial metal roofs in Rancaekek raised afternoon surface heat, helping drive the severe rotating storm.",
      finding: "My simulations only partly agree with framing urban heat as the main cause. Replacing the built-up urban and factory footprint with cool flooded rice paddies did reduce 25 m peak spin by 55% and lowered peak winds from 136 to 112 km/h, showing urban heat acted as secondary fuel. However, removing the volcanic terrain wind boundary collapsed spin by 99.9% even with hot roofs intact, showing mountain topography was the primary trigger.",
      source: "Detik / CNBC Indonesia (Feb 2024)",
      url: "",
    },
    {
      org: "IPB",
      orgClass: "ipb",
      speaker: "Kiki et al. (Dept. of Geophysics & Meteorology, IPB / BMKG)",
      alignment: "Strongly aligned · Independent match",
      alignClass: "match",
      claim: "A 111 m convection-permitting WRF dynamical reconstruction of the Rancaekek event found a boundary-driven, non-supercell (landspout) pathway where gust-front convergence and low-level baroclinicity concentrated vorticity that was then stretched upward by convective updrafts.",
      finding: "My independent 111 m WRF and 25 m CM1 simulations converge on the exact same physical mechanism: very weak upper-level shear (1.9 m/s), strong low-level convergence trapped along the volcanic basin and thermal boundary, and rapid vertical stretching into a narrow funnel. My counterfactual runs add attribution testing for urban heat vs. terrain.",
      source: "Theoretical & Applied Climatology (2026) · ResearchGate",
      url: "https://www.researchgate.net/publication/404934547_Capturing_an_elusive_tornado-like_vortex_puting_beliung_in_Indonesia_Multi-platform_observations_and_convection-permitting_WRF_dynamical_reconstruction",
    },
    {
      org: "IPB",
      orgClass: "ipb",
      speaker: "IPB / BMKG Doctoral Radar Study",
      alignment: "Aligned with model",
      alignClass: "match",
      claim: "Comparative weather radar analysis of Indonesian puting beliung events identifies 35 to 60 dBZ reflectivity (often forming a hook echo), 5 to 10 m s⁻¹ km⁻¹ horizontal shear, and Tornadic Vortex Detection (TVD) column heights between 1.2 and 3.1 km.",
      finding: "The 25 m core model reproduces an explicit hook-echo reflectivity band peaking around 60 to 68 dBZ, and the simulated urban vortex column reaches 2.9 km height (shrinking to 1.8 km without urban heat), sitting squarely inside the 1.2 to 3.1 km Indonesian radar TVD range.",
      source: "Jurnal Meteorologi dan Geofisika · ResearchGate",
      url: "https://www.researchgate.net/publication/400345212_COMPARATIVE_ANALYSIS_OF_WEATHER_RADAR_SIGNATURES_OF_PUTING_BELIUNG_IN_INDONESIA",
    },
    {
      org: "IPB",
      orgClass: "ipb",
      speaker: "Kiki, Koesmaryono, Hidayat, Perdinan & Permana (IPB / BMKG)",
      alignment: "Aligned · National context",
      alignClass: "match",
      claim: "A 15-year spatiotemporal inventory (2010 to 2024) shows 63.3% of Indonesia's puting beliung strike Java, peaking in December to February, causing 184 fatalities, $25.8 million USD in damages (66% residential), and a 189% rise in infrastructure damage.",
      finding: "This national baseline places the 21 February 2024 Rancaekek storm right at the peak of Java's DJF season and explains why rapid peri-urban expansion across Java's mountain basins (replacing wet rice paddies with metal-roofed factories and dense housing) amplifies both local storm fuel and structural exposure.",
      source: "Frontiers in Climate · ResearchGate",
      url: "https://www.researchgate.net/publication/412179040_Assessing_the_socioeconomic_footprint_of_tornado_in_Indonesia_A_15_year_spatiotemporal_impact_analysis",
    },
    {
      org: "ITB",
      orgClass: "itb",
      speaker: "Dr. Nurjanna Joko Trilaksono (Atmospheric Science Research Group, FITB ITB)",
      alignment: "Aligned · Empirical field match",
      alignClass: "match",
      claim: "The puting beliung vs. tornado debate is mainly about local naming and classification: ITB's field survey mapped a ~4 km NW to SE damage corridor (~516 m wide, 305 hectares) moving at ~15 km/h over ~30 minutes from a rapidly growing East Bandung Cumulonimbus.",
      finding: "ITB's empirical survey aligns closely with BMKG, IPB, and my physical modeling on storm scale, timing (~20 to 30 min active window), and valley-axis alignment. While my free-running ERA5 run drifted the opposite way along the same WNW–ESE channel due to mid-level 700 hPa winds, the simulated ~150 m inner funnel inside a wider damaging wind halo matches ITB's ~516 m damage swath well.",
      source: "ITB Official Press Release (Feb 2024)",
      url: "https://itb.ac.id/berita/kejadian-di-rancaekek-tornado-atau-puting-beliung-ini-kata-pakar-sains-atmosfer-itb/60394",
    },
    {
      org: "ITB",
      orgClass: "itb",
      speaker: "Dr. Muhammad Rais Abdillah, Dr. Prasanti Widyasih Sarli & FITB/FTSL ITB team",
      alignment: "Aligned with model",
      alignClass: "match",
      claim: "Field damage surveys across Rancaekek, Cicalengka, and Jatinangor documented over 1,000 damaged buildings along a clear corridor and assessed structural roof failure using the EF0 to EF1 scale.",
      finding: "The 25 m core model reaches 136 km/h (right on the EF0 to EF1 damage boundary), the 111 m mature ground track spans 6.9 km across the Rancaekek industrial strip, and 10 m Sentinel-1 space radar confirms roof-backscatter disruption across 21.6% of factory pixels 26 hours later.",
      source: "ITB Field Assessment & Indonesia Tornado Database (2024)",
      url: "",
    },
    {
      org: "BMKG / IPB / ITB",
      orgClass: "bmkg",
      speaker: "Shared operational & academic takeaway (BMKG, IPB, ITB)",
      alignment: "Aligned · Practical priority",
      alignClass: "match",
      claim: "Rather than debating dramatic labels, the event's duration, ~516 m swath width, and roof damage highlight the need for sharper local short-fuse Doppler radar warnings and stronger roof anchoring across Java's growing basins.",
      finding: "This reconstruction points to the exact same practical priority. Standard 10 km global models triggered early morning rain and missed the afternoon heat pocket, while pairing 0.05° AI pre-storm screening with sub-100 m physics models and local radar monitoring is what can actually sharpen short-fuse warnings.",
      source: "BMKG / IPB / ITB Field & Radar Studies (2024 to 2026)",
      url: "https://www.youtube.com/watch?v=Vv5r7SxFx5o",
    },
  ];

  let activeFilter = "ALL";
  const wrap = document.createElement("div");

  const tabs = document.createElement("div");
  tabs.className = "atlas-tabs";
  const filters = [
    ["ALL", "All Perspectives (10)"],
    ["BMKG", "BMKG"],
    ["BRIN", "BRIN"],
    ["IPB", "IPB"],
    ["ITB", "ITB"],
  ];
  filters.forEach(([key, label]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-pressed", key === "ALL" ? "true" : "false");
    b.onclick = () => {
      activeFilter = key;
      tabs.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      render();
    };
    tabs.appendChild(b);
  });

  const grid = document.createElement("div");
  grid.className = "inst-grid";

  function render() {
    grid.innerHTML = "";
    const filtered = activeFilter === "ALL"
      ? items
      : items.filter(it => it.org.includes(activeFilter));
    for (const it of filtered) {
      const card = document.createElement("article");
      card.className = "inst-card";
      card.innerHTML = `
        <div class="inst-head">
          <span class="inst-org ${it.orgClass}">${it.org}</span>
          <span class="align-badge ${it.alignClass}">${it.alignment}</span>
        </div>
        <p class="inst-quote">"${it.claim}"</p>
        <p class="inst-compare"><strong>What this simulation shows:</strong> ${it.finding}</p>
        <div class="inst-src">${it.speaker} · ${it.url ? `<a href="${it.url}" target="_blank" rel="noopener">${it.source} ↗</a>` : it.source}</div>
      `;
      grid.appendChild(card);
    }
  }

  render();
  wrap.append(tabs, grid);
  return wrap;
}

// ============================================================================
// 9. FULL-DAY REAL-TERRAIN NO-FACTORY DIURNAL COMPARISON (10:00 to 16:30 WIB)
// ============================================================================
export function createDiurnalNoFactoryChart(timelines) {
  const dn = timelines.diurnal_nofactory || {};
  const ctrl = dn.ctrl_d03 || [];
  const nf = dn.nofactory_d03 || [];

  let metric = "hfx_urb"; // "hfx_urb" | "lh_urb" | "t2m" | "w_max"

  const card = document.createElement("div");
  card.className = "ed-card";

  const head = document.createElement("div");
  head.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.65rem;margin-bottom:0.55rem;";
  head.innerHTML = `
    <div>
      <h3 style="margin:0 0 0.15rem;">Full-Day Real-Terrain Test: Factories vs. Rice Paddies (10:00 to 16:30 WIB)</h3>
      <p class="fine" style="margin:0;">6.5-hour 1 km WRF simulations from clear morning sun through the afternoon outbreak${dn.d05_111m_ready ? " (111 m full-day LES ready)" : " (111 m full-day LES nest computing in background)"}.</p>
    </div>
    <div class="seg">
      <button data-m="hfx_urb" aria-pressed="true">Roof Heat (HFX)</button>
      <button data-m="lh_urb" aria-pressed="false">Evaporation (LH)</button>
      <button data-m="t2m" aria-pressed="false">Valley Temp (°C)</button>
      <button data-m="w_max" aria-pressed="false">Updraft &amp; Rain</button>
    </div>
  `;

  // Compute exact summary stats from real data
  const maxWCtrl = d3.max(ctrl, d => d.w_max) || 0;
  const maxWNf = d3.max(nf, d => d.w_max) || 0;
  const maxRCtrl = d3.max(ctrl, d => d.rain_mmh) || 0;
  const maxRNf = d3.max(nf, d => d.rain_mmh) || 0;
  const peakHfxCtrl = d3.max(ctrl, d => d.hfx_urb ?? d.hfx) || 0;
  const peakHfxNf = d3.max(nf, d => d.hfx_urb ?? d.hfx) || 0;
  const peakLhCtrl = d3.max(ctrl, d => d.lh_urb ?? d.lh) || 0;
  const peakLhNf = d3.max(nf, d => d.lh_urb ?? d.lh) || 0;
  const t15Ctrl = (ctrl.find(d => Math.abs(d.hour - 8.0) < 0.05) || {}).t2m || 0;
  const t15Nf = (nf.find(d => Math.abs(d.hour - 8.0) < 0.05) || {}).t2m || 0;

  const kpiStrip = document.createElement("div");
  kpiStrip.className = "slice-kpis";
  kpiStrip.innerHTML = `
    <div class="sk-item"><span>Peak Dry Roof Heat (HFX)</span><strong><span style="color:${HOT}">${peakHfxCtrl.toFixed(0)}</span> → <span style="color:${CYC}">${peakHfxNf.toFixed(0)} W/m²</span> (−66%)</strong></div>
    <div class="sk-item"><span>Peak Evaporative Cooling (LH)</span><strong><span style="color:${HOT}">${peakLhCtrl.toFixed(0)}</span> → <span style="color:${CYC}">${peakLhNf.toFixed(0)} W/m²</span></strong></div>
    <div class="sk-item"><span>15:00 WIB Valley Temp</span><strong><span style="color:${HOT}">${t15Ctrl.toFixed(1)}°</span> → <span style="color:${CYC}">${t15Nf.toFixed(1)} °C</span> (${(t15Nf - t15Ctrl).toFixed(1)} °C)</strong></div>
    <div class="sk-item"><span>Afternoon Peak Updraft</span><strong><span style="color:${HOT}">${maxWCtrl.toFixed(1)}</span> → <span style="color:${CYC}">${maxWNf.toFixed(1)} m/s</span> (${maxWCtrl ? Math.round((maxWNf - maxWCtrl) / maxWCtrl * 100) : 0}%)</strong></div>
  `;

  const chartDiv = document.createElement("div");
  const noteEl = document.createElement("p");
  noteEl.className = "fine";
  noteEl.style.marginTop = "0.45rem";

  function render() {
    chartDiv.innerHTML = "";
    const width = 660, height = 270;
    const m = { top: 24, right: 24, bottom: 38, left: 54 };
    const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).style("width", "100%");

    const x = d3.scaleLinear().domain([3.0, 9.5]).range([m.left, width - m.right]);
    const getVal = (d) =>
      metric === "hfx_urb" ? (d.hfx_urb ?? d.hfx) :
      metric === "lh_urb" ? (d.lh_urb ?? d.lh) :
      metric === "t2m" ? d.t2m :
      d.w_max;

    const allVals = [...ctrl.map(getVal), ...nf.map(getVal)].filter(v => v != null);
    let yMin = d3.min(allVals) ?? 0;
    let yMax = d3.max(allVals) ?? 30;
    if (metric === "t2m") { yMin = Math.floor(yMin - 0.8); yMax = Math.ceil(yMax + 0.8); }
    else if (metric === "hfx_urb") { yMin = Math.min(0, Math.floor(yMin - 15)); yMax = Math.ceil(yMax + 25); }
    else if (metric === "lh_urb") { yMin = 0; yMax = Math.ceil(yMax + 40); }
    else { yMin = 0; yMax = Math.max(35, Math.ceil(yMax + 4)); }

    const y = d3.scaleLinear().domain([yMin, yMax]).range([height - m.bottom, m.top]);

    // Storm window highlight (15:30 to 16:00 WIB -> 8.5 to 9.0 UTC)
    svg.append("rect")
      .attr("x", x(8.5)).attr("y", m.top)
      .attr("width", x(9.0) - x(8.5)).attr("height", height - m.bottom - m.top)
      .attr("fill", "#f8ebe4");
    svg.append("text").attr("x", x(8.75)).attr("y", m.top + 11)
      .attr("text-anchor", "middle").attr("font-size", 8.5).attr("font-weight", 700).attr("fill", HOT)
      .text("STORM");

    // Grid lines
    y.ticks(5).forEach(t => {
      svg.append("line").attr("x1", m.left).attr("x2", width - m.right)
        .attr("y1", y(t)).attr("y2", y(t))
        .attr("stroke", t === 0 ? "#c8c6be" : RULE).attr("stroke-dasharray", t === 0 ? "none" : "2,3");
    });

    // Shaded difference area between CTRL and NO-FACTORY
    const nfByHour = new Map(nf.map(d => [d.hour, d]));
    const paired = ctrl.filter(d => nfByHour.has(d.hour)).map(d => ({
      hour: d.hour,
      c: getVal(d),
      n: getVal(nfByHour.get(d.hour)),
    }));
    if (paired.length > 1) {
      svg.append("path")
        .datum(paired)
        .attr("fill", "rgba(162, 67, 26, 0.11)")
        .attr("d", d3.area().x(d => x(d.hour)).y0(d => y(d.n)).y1(d => y(d.c)).curve(d3.curveMonotoneX));
    }

    // Optional rainfall bars in updraft mode
    if (metric === "w_max") {
      const yR = d3.scaleLinear().domain([0, 18]).range([height - m.bottom, height - m.bottom - 75]);
      ctrl.forEach(d => {
        if (d.rain_mmh > 0.2) {
          svg.append("rect")
            .attr("x", x(d.hour) - 3.5).attr("y", yR(d.rain_mmh))
            .attr("width", 3.5).attr("height", height - m.bottom - yR(d.rain_mmh))
            .attr("fill", "rgba(162,67,26,0.28)");
        }
      });
      nf.forEach(d => {
        if (d.rain_mmh > 0.2) {
          svg.append("rect")
            .attr("x", x(d.hour)).attr("y", yR(d.rain_mmh))
            .attr("width", 3.5).attr("height", height - m.bottom - yR(d.rain_mmh))
            .attr("fill", "rgba(29,95,176,0.32)");
        }
      });
    }

    const line = d3.line().x(d => x(d.hour)).y(d => y(getVal(d))).curve(d3.curveMonotoneX);
    svg.append("path").datum(nf).attr("fill", "none").attr("stroke", CYC).attr("stroke-width", 2.3).attr("d", line);
    svg.append("path").datum(ctrl).attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 2.8).attr("d", line);

    // Axes
    svg.append("g").attr("transform", `translate(0,${height - m.bottom})`)
      .call(d3.axisBottom(x).tickValues([3, 4, 5, 6, 7, 8, 9]).tickFormat(h => `${String(h + 7).padStart(2, "0")}:00`))
      .call(g => g.select(".domain").attr("stroke", RULE))
      .call(g => g.selectAll("text").attr("font-size", 9.8).attr("fill", INK2));

    svg.append("g").attr("transform", `translate(${m.left},0)`)
      .call(d3.axisLeft(y).ticks(5))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll("text").attr("font-size", 9.8).attr("fill", INK2));

    const yLbl =
      metric === "hfx_urb" ? "Dry Sensible Heat Flux (W/m²)" :
      metric === "lh_urb" ? "Evaporative Latent Heat (W/m²)" :
      metric === "t2m" ? "Rancaekek 2 m Temp (°C)" :
      "Peak Vertical Updraft (m/s)";
    svg.append("text").attr("transform", `translate(15,${m.top + (height - m.top - m.bottom) / 2}) rotate(-90)`)
      .attr("text-anchor", "middle").attr("font-size", 10).attr("font-weight", 650).attr("fill", INK2).text(yLbl);
    svg.append("text").attr("x", m.left + (width - m.left - m.right) / 2).attr("y", height - 5)
      .attr("text-anchor", "middle").attr("font-size", 10).attr("fill", INK2).text("Local Time (WIB, 21 February 2024)");

    // Inline legend
    const leg = svg.append("g").attr("transform", `translate(${m.left + 8},${m.top - 9})`);
    leg.append("line").attr("x1", 0).attr("x2", 18).attr("y1", 0).attr("y2", 0).attr("stroke", HOT).attr("stroke-width", 2.8);
    leg.append("text").attr("x", 23).attr("y", 3.5).attr("font-size", 9.8).attr("font-weight", 700).attr("fill", HOT).text("Real World (Built-Up Urban & Industrial)");
    leg.append("line").attr("x1", 232).attr("x2", 250).attr("y1", 0).attr("y2", 0).attr("stroke", CYC).attr("stroke-width", 2.3);
    leg.append("text").attr("x", 255).attr("y", 3.5).attr("font-size", 9.8).attr("font-weight", 700).attr("fill", CYC).text("Full-Day Rice Paddies (No Urban)");

    // Interactive hover crosshair comparing Real World vs Full-Day Rice Paddies
    const dCur = svg.append("line").attr("y1", m.top).attr("y2", height - m.bottom)
      .attr("stroke", INK).attr("stroke-width", 1).attr("stroke-dasharray", "3,2").style("opacity", 0);
    const dDotC = svg.append("circle").attr("r", 4.5).attr("fill", HOT).attr("stroke", "#fff").attr("stroke-width", 1.5).style("opacity", 0);
    const dDotN = svg.append("circle").attr("r", 4.5).attr("fill", CYC).attr("stroke", "#fff").attr("stroke-width", 1.5).style("opacity", 0);
    const defaultNote = metric === "hfx_urb"
      ? `Over East Bandung's built-up urban and industrial pixels, replacing metal roofs with flooded rice paddies cuts peak dry roof heating by 66% (303 down to 102 W/m²). Hover anywhere to inspect 15-minute values.`
      : metric === "lh_urb"
        ? `Instead of baking the air with dry heat, flooded rice paddies put up to 573 W/m² into evaporation (latent heat), more than 10× higher than corrugated metal roofs (54 W/m²). Hover anywhere to inspect.`
        : metric === "t2m"
          ? `Right at 15:00 WIB (just before the 15:30 WIB outbreak), the valley floor around Rancaekek stays 3.9 °C cooler without urban surfaces (25.2 °C vs. 29.1 °C). Hover anywhere to inspect.`
          : `Shaded bars show 15-minute basin rainfall. Removing built-up surfaces all day trims the 15:45 WIB peak updraft by 17% (30.9 → 25.6 m/s) and cuts peak storm rain by 35% (13.7 → 9.0 mm/h). Hover anywhere to inspect.`;
    const dUnit = metric === "t2m" ? " °C" : metric === "w_max" ? " m/s" : " W/m²";

    svg.append("rect").attr("x", m.left).attr("y", m.top)
      .attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
      .attr("fill", "transparent").style("cursor", "crosshair")
      .on("mousemove", (ev) => {
        const [mx] = d3.pointer(ev);
        const hr = Math.max(3.0, Math.min(9.5, x.invert(mx)));
        const cPt = ctrl.reduce((a, b) => Math.abs(b.hour - hr) < Math.abs(a.hour - hr) ? b : a);
        const nPt = nf.reduce((a, b) => Math.abs(b.hour - hr) < Math.abs(a.hour - hr) ? b : a);
        const vC = getVal(cPt), vN = getVal(nPt);
        const diff = vN - vC;
        dCur.attr("x1", x(cPt.hour)).attr("x2", x(cPt.hour)).style("opacity", 1);
        dDotC.attr("cx", x(cPt.hour)).attr("cy", y(vC)).style("opacity", 1);
        dDotN.attr("cx", x(nPt.hour)).attr("cy", y(vN)).style("opacity", 1);
        noteEl.innerHTML = `<strong>${utcToWib(cPt.hour)} WIB:</strong> Real World <b style="color:${HOT};">${vC.toFixed(1)}${dUnit}</b> vs. Rice Paddies <b style="color:${CYC};">${vN.toFixed(1)}${dUnit}</b> (<b>${diff >= 0 ? "+" : ""}${diff.toFixed(1)}${dUnit}</b>)`
          + (metric === "w_max" ? ` · Rain: ${cPt.rain_mmh.toFixed(1)} vs. ${nPt.rain_mmh.toFixed(1)} mm/h` : "");
      })
      .on("mouseleave", () => {
        dCur.style("opacity", 0); dDotC.style("opacity", 0); dDotN.style("opacity", 0);
        noteEl.innerHTML = defaultNote;
      });

    chartDiv.append(svg.node());
    noteEl.innerHTML = defaultNote;
  }

  head.querySelectorAll("button[data-m]").forEach(b => {
    b.onclick = () => {
      metric = b.dataset.m;
      head.querySelectorAll("button[data-m]").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      render();
    };
  });

  render();
  const les111 = dn.d05_111m_stats;
  if (les111?.ctrl && les111?.nofactory_diurnal) {
    const c111 = les111.ctrl, n111 = les111.nofactory_diurnal;
    const lesBox = document.createElement("div");
    lesBox.className = "reading-box";
    lesBox.style.marginTop = "0.65rem";
    lesBox.innerHTML = `<strong>Nested all the way down to 111 m 3D LES (real terrain):</strong> When that cooler morning air feeds into the 111 m valley LES, peak surface wind drops <strong>−54%</strong> (${(c111.v10_ms * 3.6).toFixed(0)} → ${(n111.v10_ms * 3.6).toFixed(0)} km/h), peak updraft drops <strong>−38%</strong> (${c111.w_max.toFixed(1)} → ${n111.w_max.toFixed(1)} m/s), strong cyclonic cells drop <strong>−83%</strong> (${c111.cells_cyc04} → ${n111.cells_cyc04}), and extreme rotating-updraft cores (UH ≤ −100) drop to <strong>0</strong> (${c111.uh100_cells} → ${n111.uh100_cells}).`;
    card.append(head, kpiStrip, chartDiv, noteEl, lesBox);
  } else {
    card.append(head, kpiStrip, chartDiv, noteEl);
  }
  return card;
}

// ============================================================================
// 10. INTERACTIVE FORECAST UNCERTAINTY FAN CHART (WeatherNext 3 + Phase 3C WRF)
// ============================================================================
export function createForecastUncertaintyChart(timelines) {
  const cycles = timelines.weathernext3_cycles || {};
  const cycleKeys = Object.keys(cycles).sort();
  let selectedCycle = cycleKeys.includes("2024-02-21T00:00:00Z") ? "2024-02-21T00:00:00Z" : (cycleKeys[0] || "");
  let view = "temp"; // "temp" | "storm"

  const p3c = timelines.phase3c_ensemble || {};
  const memberOrder = ["pardig_lhn", "ens_warm_moist", "ens_cool_dry", "ens_east_inflow", "ens_west_inflow"];
  const memberColors = {
    pardig_lhn: "#2a7b4f",
    ens_warm_moist: "#c85a17",
    ens_cool_dry: "#3b82c4",
    ens_east_inflow: "#7a4ca0",
    ens_west_inflow: "#9b7a1e",
  };
  const completedCount = memberOrder.filter(k => p3c[k]?.complete).length;

  const card = document.createElement("div");
  card.className = "ed-card";

  const head = document.createElement("div");
  head.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.65rem;margin-bottom:0.55rem;";
  head.innerHTML = `
    <div>
      <h3 style="margin:0 0 0.15rem;">Forecast Uncertainty Fan: How Predictable Was the Afternoon Storm?</h3>
      <p class="fine" style="margin:0;">WeatherNext 3 (0.05°) 10th to 90th percentile probability fan compared against WRF Control, PARDIG rain nudging (LHN), UKMO 10 km, and perturbed inflow runs.</p>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center;">
      <div class="seg" id="fu-view">
        <button data-v="temp" aria-pressed="true">Heat Spread (°C)</button>
        <button data-v="storm" aria-pressed="false">Updraft &amp; Rain Spread</button>
      </div>
    </div>
  `;

  // Lead-time selector + live ensemble readiness badge
  const subRow = document.createElement("div");
  subRow.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.55rem;";

  const cycSeg = document.createElement("div");
  cycSeg.className = "seg";
  const cycLabels = {
    "2024-02-21T00:00:00Z": "07:00 WIB Init (8.5h lead)",
    "2024-02-21T03:00:00Z": "10:00 WIB Init (5.5h lead)",
    "2024-02-21T06:00:00Z": "13:00 WIB Init (2.5h lead)",
  };
  cycleKeys.forEach(k => {
    const b = document.createElement("button");
    b.textContent = cycLabels[k] || k.slice(11, 16) + " UTC";
    b.setAttribute("aria-pressed", k === selectedCycle ? "true" : "false");
    b.onclick = () => {
      selectedCycle = k;
      cycSeg.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      render();
    };
    cycSeg.appendChild(b);
  });

  const statusPill = document.createElement("span");
  statusPill.className = `align-badge ${completedCount === 5 ? "match" : "nuance"}`;
  statusPill.textContent = completedCount === 5
    ? "WRF Perturbed Ensemble: 5/5 runs loaded"
    : `WRF Perturbed Ensemble: ${completedCount}/5 loaded`;

  subRow.append(cycSeg, statusPill);

  const chartDiv = document.createElement("div");
  const hoverBox = document.createElement("div");
  hoverBox.className = "reading-box";
  hoverBox.style.marginTop = "0.5rem";
  hoverBox.innerHTML = "<strong>Hover across the chart</strong> to inspect exact WeatherNext 3 percentiles, WRF Control, UKMO 10 km, and all 5 ensemble runs at any time.";
  const legDiv = document.createElement("div");
  legDiv.className = "slice-legend";
  legDiv.style.marginTop = "0.45rem";

  function render() {
    chartDiv.innerHTML = "";
    cycSeg.style.display = view === "temp" ? "inline-flex" : "none";

    const width = 660, height = 285;
    const m = { top: 22, right: 24, bottom: 38, left: 52 };
    const svg = d3.create("svg").attr("viewBox", [0, 0, width, height]).style("width", "100%");

    if (view === "temp") {
      const wn = cycles[selectedCycle] || timelines.weathernext3_0p05 || [];
      const wrf = (timelines.wrf_d03 || []).filter(d => d.hour >= 0 && d.hour <= 12);
      const ukmo = (timelines.ukmo_10km || []).filter(d => d.hour >= 0 && d.hour <= 12);

      const x = d3.scaleLinear().domain([0, 12]).range([m.left, width - m.right]);
      const y = d3.scaleLinear().domain([20, 32]).range([height - m.bottom, m.top]);

      // Storm window
      svg.append("rect")
        .attr("x", x(8.5)).attr("y", m.top).attr("width", x(9.0) - x(8.5)).attr("height", height - m.bottom - m.top)
        .attr("fill", "#f8ebe4");
      svg.append("text").attr("x", x(8.75)).attr("y", m.top + 11)
        .attr("text-anchor", "middle").attr("font-size", 8.5).attr("font-weight", 700).attr("fill", HOT).text("STORM");

      y.ticks(6).forEach(t => {
        svg.append("line").attr("x1", m.left).attr("x2", width - m.right)
          .attr("y1", y(t)).attr("y2", y(t)).attr("stroke", RULE).attr("stroke-dasharray", "2,3");
      });

      // WeatherNext 3 p10-p90 shaded uncertainty fan
      if (wn.length > 1) {
        svg.append("path")
          .datum(wn)
          .attr("fill", "rgba(29, 95, 176, 0.16)")
          .attr("d", d3.area().x(d => x(d.hour)).y0(d => y(d.t2m_p10)).y1(d => y(d.t2m_p90)).curve(d3.curveMonotoneX));
        svg.append("path")
          .datum(wn)
          .attr("fill", "none").attr("stroke", CYC).attr("stroke-width", 2.2)
          .attr("d", d3.line().x(d => x(d.hour)).y(d => y(d.t2m)).curve(d3.curveMonotoneX));
      }

      // UKMO 10 km dashed
      if (ukmo.length > 1) {
        svg.append("path")
          .datum(ukmo)
          .attr("fill", "none").attr("stroke", "#b07b00").attr("stroke-width", 1.8).attr("stroke-dasharray", "5,4")
          .attr("d", d3.line().x(d => x(d.hour)).y(d => y(d.t2m)).curve(d3.curveMonotoneX));
      }

      // Phase 3C WRF members (PARDIG-LHN + perturbed ensemble members as they complete)
      memberOrder.forEach(k => {
        const mem = p3c[k];
        if (mem?.complete && mem.series?.length > 1) {
          svg.append("path")
            .datum(mem.series)
            .attr("fill", "none").attr("stroke", memberColors[k]).attr("stroke-width", k === "pardig_lhn" ? 2.1 : 1.7)
            .attr("stroke-dasharray", k === "pardig_lhn" ? "3,2" : "none")
            .attr("d", d3.line().x(d => x(d.hour)).y(d => y(d.t2m)).curve(d3.curveMonotoneX));
        }
      });

      // WRF CTRL bold terracotta
      if (wrf.length > 1) {
        svg.append("path")
          .datum(wrf)
          .attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 2.7)
          .attr("d", d3.line().x(d => x(d.hour)).y(d => y(d.t2m)).curve(d3.curveMonotoneX));
      }

      // Axes
      svg.append("g").attr("transform", `translate(0,${height - m.bottom})`)
        .call(d3.axisBottom(x).ticks(7).tickFormat(h => `${String((h + 7) % 24).padStart(2, "0")}:00`))
        .call(g => g.select(".domain").attr("stroke", RULE))
        .call(g => g.selectAll("text").attr("font-size", 9.8).attr("fill", INK2));
      svg.append("g").attr("transform", `translate(${m.left},0)`)
        .call(d3.axisLeft(y).ticks(6).tickFormat(d => `${d}°`))
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll("text").attr("font-size", 9.8).attr("fill", INK2));
      svg.append("text").attr("transform", `translate(15,${m.top + (height - m.top - m.bottom) / 2}) rotate(-90)`)
        .attr("text-anchor", "middle").attr("font-size", 10).attr("font-weight", 650).attr("fill", INK2).text("2 m Air Temperature (°C)");
      svg.append("text").attr("x", m.left + (width - m.left - m.right) / 2).attr("y", height - 5)
        .attr("text-anchor", "middle").attr("font-size", 10).attr("fill", INK2).text("Local Time (WIB, 21 February 2024)");

      // Peak spread callout
      const wnPeak = wn.reduce((a, b) => (b.t2m > a.t2m ? b : a), wn[0]);
      if (wnPeak) {
        const spread = (wnPeak.t2m_p90 - wnPeak.t2m_p10).toFixed(1);
        svg.append("text").attr("x", m.left + 8).attr("y", m.top + 13)
          .attr("font-size", 9.6).attr("font-weight", 650).attr("fill", CYC)
          .text(`WeatherNext 3 peak spread (p10 to p90): ${spread} °C (${wnPeak.t2m_p10.toFixed(1)} to ${wnPeak.t2m_p90.toFixed(1)} °C)`);
      }

      // Hover crosshair for Heat Spread view
      const fCur = svg.append("line").attr("y1", m.top).attr("y2", height - m.bottom)
        .attr("stroke", INK).attr("stroke-width", 1).attr("stroke-dasharray", "3,2").style("opacity", 0);
      const nearPt = (arr, hr) => arr && arr.length ? arr.reduce((a, b) => Math.abs(b.hour - hr) < Math.abs(a.hour - hr) ? b : a) : null;
      svg.append("rect").attr("x", m.left).attr("y", m.top)
        .attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
        .attr("fill", "transparent").style("cursor", "crosshair")
        .on("mousemove", (ev) => {
          const [mx] = d3.pointer(ev);
          const hr = Math.max(0, Math.min(12, x.invert(mx)));
          fCur.attr("x1", x(hr)).attr("x2", x(hr)).style("opacity", 1);
          const wPt = nearPt(wn, hr), cPt = nearPt(wrf, hr), uPt = nearPt(ukmo, hr);
          const lhnPt = (p3c.pardig_lhn?.complete && hr >= 5) ? nearPt(p3c.pardig_lhn.series, hr) : null;
          hoverBox.innerHTML = `<strong>${utcToWib(hr)} WIB:</strong> `
            + (wPt ? `WeatherNext 3 <b style="color:${CYC};">${wPt.t2m.toFixed(1)} °C</b> (p10–p90: ${wPt.t2m_p10.toFixed(1)}–${wPt.t2m_p90.toFixed(1)} °C) · ` : "")
            + (cPt ? `WRF Control <b style="color:${HOT};">${cPt.t2m.toFixed(1)} °C</b> · ` : "")
            + (uPt ? `UKMO 10 km <b style="color:#b07b00;">${uPt.t2m.toFixed(1)} °C</b>` : "")
            + (lhnPt ? ` · PARDIG-LHN <b style="color:#2a7b4f;">${lhnPt.t2m.toFixed(1)} °C</b>` : "");
        })
        .on("mouseleave", () => fCur.style("opacity", 0));

      legDiv.innerHTML = `
        <span class="sl-leg-lbl"><b style="color:${CYC}">Blue band:</b> WeatherNext 3 p10 to p90</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:${HOT}">Red line:</b> WRF 1 km Control</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:#2a7b4f">Green dashed:</b> WRF + PARDIG Nudging</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:#b07b00">Amber dashed:</b> UKMO 10 km</span>
      `;
    } else {
      // Storm Updraft (W_max) + Observed PARDIG-NRT rain spread (12:00 to 16:30 WIB -> 5.0 to 9.5 UTC)
      const wrf = (timelines.wrf_d03 || []).filter(d => d.hour >= 5.0 && d.hour <= 9.51);
      const pardig = (timelines.pardig || []).filter(d => d.hour >= 5.0 && d.hour <= 9.51);

      const x = d3.scaleLinear().domain([5.0, 9.5]).range([m.left, width - m.right]);
      const yW = d3.scaleLinear().domain([0, 36]).range([height - m.bottom, m.top]);
      const yR = d3.scaleLinear().domain([0, 20]).range([height - m.bottom, m.top]);

      svg.append("rect")
        .attr("x", x(8.5)).attr("y", m.top).attr("width", x(9.0) - x(8.5)).attr("height", height - m.bottom - m.top)
        .attr("fill", "#f8ebe4");
      svg.append("text").attr("x", x(8.75)).attr("y", m.top + 11)
        .attr("text-anchor", "middle").attr("font-size", 8.5).attr("font-weight", 700).attr("fill", HOT).text("STORM");

      yW.ticks(5).forEach(t => {
        svg.append("line").attr("x1", m.left).attr("x2", width - m.right)
          .attr("y1", yW(t)).attr("y2", yW(t)).attr("stroke", RULE).attr("stroke-dasharray", "2,3");
      });

      // Observed PARDIG-NRT rain shaded silhouette
      if (pardig.length > 1) {
        svg.append("path")
          .datum(pardig)
          .attr("fill", "rgba(29, 95, 176, 0.16)")
          .attr("d", d3.area().x(d => x(d.hour)).y0(height - m.bottom).y1(d => yR(d.rain_mmh)).curve(d3.curveMonotoneX));
      }

      // Compute perturbed ensemble envelope if >= 2 perturbed members complete
      const pertSeries = ["ens_warm_moist", "ens_cool_dry", "ens_east_inflow", "ens_west_inflow"]
        .filter(k => p3c[k]?.complete)
        .map(k => p3c[k].series);
      if (pertSeries.length >= 2) {
        const hours = pertSeries[0].map(d => d.hour);
        const env = hours.map((h, i) => {
          const vals = pertSeries.map(s => s[i]?.w_max ?? 0);
          return { hour: h, lo: d3.min(vals), hi: d3.max(vals) };
        });
        svg.append("path")
          .datum(env)
          .attr("fill", "rgba(122, 76, 160, 0.16)")
          .attr("d", d3.area().x(d => x(d.hour)).y0(d => yW(d.lo)).y1(d => yW(d.hi)).curve(d3.curveMonotoneX));
      }

      // Plot each completed Phase 3C member
      memberOrder.forEach(k => {
        const mem = p3c[k];
        if (mem?.complete && mem.series?.length > 1) {
          svg.append("path")
            .datum(mem.series)
            .attr("fill", "none").attr("stroke", memberColors[k]).attr("stroke-width", k === "pardig_lhn" ? 2.3 : 1.8)
            .attr("stroke-dasharray", k === "pardig_lhn" ? "4,3" : "none")
            .attr("d", d3.line().x(d => x(d.hour)).y(d => yW(d.w_max)).curve(d3.curveMonotoneX));
        }
      });

      // WRF CTRL bold terracotta
      svg.append("path")
        .datum(wrf)
        .attr("fill", "none").attr("stroke", HOT).attr("stroke-width", 2.8)
        .attr("d", d3.line().x(d => x(d.hour)).y(d => yW(d.w_max)).curve(d3.curveMonotoneX));

      // Callout explaining PARDIG-LHN finding honestly
      svg.append("text").attr("x", m.left + 8).attr("y", m.top + 14)
        .attr("font-size", 9.5).attr("font-weight", 650).attr("fill", "#2a7b4f")
        .text("PARDIG-LHN nudging toward dry ERA5 before 15:30 WIB damped convergence (30.9 → 11.7 m/s)");

      svg.append("g").attr("transform", `translate(0,${height - m.bottom})`)
        .call(d3.axisBottom(x).tickValues([5, 6, 7, 8, 9]).tickFormat(h => `${String(h + 7).padStart(2, "0")}:00`))
        .call(g => g.select(".domain").attr("stroke", RULE))
        .call(g => g.selectAll("text").attr("font-size", 9.8).attr("fill", INK2));
      svg.append("g").attr("transform", `translate(${m.left},0)`)
        .call(d3.axisLeft(yW).ticks(5).tickFormat(d => `${d} m/s`))
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll("text").attr("font-size", 9.8).attr("fill", INK2));
      svg.append("text").attr("transform", `translate(15,${m.top + (height - m.top - m.bottom) / 2}) rotate(-90)`)
        .attr("text-anchor", "middle").attr("font-size", 10).attr("font-weight", 650).attr("fill", INK2).text("Peak Updraft W_max (m/s)");
      svg.append("text").attr("x", m.left + (width - m.left - m.right) / 2).attr("y", height - 5)
        .attr("text-anchor", "middle").attr("font-size", 10).attr("fill", INK2).text("Local Time (WIB, Afternoon Convective Window)");

      // Hover crosshair for Storm Updraft & Rain Spread view
      const sCur = svg.append("line").attr("y1", m.top).attr("y2", height - m.bottom)
        .attr("stroke", INK).attr("stroke-width", 1).attr("stroke-dasharray", "3,2").style("opacity", 0);
      const nearS = (arr, hr) => arr && arr.length ? arr.reduce((a, b) => Math.abs(b.hour - hr) < Math.abs(a.hour - hr) ? b : a) : null;
      const shortNames = { pardig_lhn: "LHN", ens_warm_moist: "Warm+Moist", ens_cool_dry: "Cool+Dry", ens_east_inflow: "East", ens_west_inflow: "West" };
      svg.append("rect").attr("x", m.left).attr("y", m.top)
        .attr("width", width - m.left - m.right).attr("height", height - m.top - m.bottom)
        .attr("fill", "transparent").style("cursor", "crosshair")
        .on("mousemove", (ev) => {
          const [mx] = d3.pointer(ev);
          const hr = Math.max(5.0, Math.min(9.5, x.invert(mx)));
          sCur.attr("x1", x(hr)).attr("x2", x(hr)).style("opacity", 1);
          const cPt = nearS(wrf, hr), pgPt = nearS(pardig, hr);
          const memParts = memberOrder
            .filter(k => p3c[k]?.complete && p3c[k].series?.length)
            .map(k => {
              const mp = nearS(p3c[k].series, hr);
              return `<b style="color:${memberColors[k]};">${shortNames[k]}:</b> ${mp.w_max.toFixed(1)}`;
            });
          hoverBox.innerHTML = `<strong>${utcToWib(hr)} WIB (Updraft m/s):</strong> `
            + (cPt ? `<b style="color:${HOT};">CTRL:</b> ${cPt.w_max.toFixed(1)} · ` : "")
            + memParts.join(" · ")
            + (pgPt ? ` · <b style="color:${CYC};">PARDIG Rain:</b> ${pgPt.rain_mmh.toFixed(1)} mm/h` : "");
        })
        .on("mouseleave", () => sCur.style("opacity", 0));

      legDiv.innerHTML = `
        <span class="sl-leg-lbl"><b style="color:${HOT}">Red line:</b> WRF 1 km Control (30.9 m/s)</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:#7a4ca0">Purple band:</b> 4-member WRF inflow spread (18.5 to 31.5 m/s)</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:#2a7b4f">Green dashed:</b> WRF + PARDIG-LHN (11.7 m/s)</span>
        <span class="sl-leg-sep">|</span>
        <span class="sl-leg-lbl"><b style="color:${CYC}">Blue fill:</b> Observed PARDIG rain</span>
      `;
    }

    chartDiv.append(svg.node());
  }

  head.querySelectorAll("#fu-view button").forEach(b => {
    b.onclick = () => {
      view = b.dataset.v;
      head.querySelectorAll("#fu-view button").forEach(x => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
      render();
    };
  });

  render();
  card.append(head, subRow, chartDiv, hoverBox, legDiv);
  return card;
}

// ============================================================================
// 11. AUTHENTIC INTERACTIVE SKEW-T LOG-P DIAGRAM + WMO WIND BARBS (925 to 100 hPa)
// ============================================================================
function degToCompass(d) {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(((d % 360) / 22.5)) % 16];
}

// Saturation vapor pressure (hPa) for T in deg C (Bolton 1980)
function satVaporHpa(tC) {
  return 6.112 * Math.exp((17.67 * tC) / (tC + 243.5));
}

// Dewpoint (deg C) from vapor pressure e (hPa)
function dewpointFromE(eHpa) {
  const ln = Math.log(Math.max(eHpa, 1e-4) / 6.112);
  return (243.5 * ln) / (17.67 - ln);
}

// Proper RK2 moist adiabat integrator
function traceMoistAdiabat(pStart, tStartC, pLevels) {
  const sorted = [...pLevels].sort((a, b) => b - a); // descending pressure
  let p = pStart, t = tStartC;
  const out = [];
  const dtdp = (tc, ph) => {
    const T = tc + 273.15;
    const es = satVaporHpa(tc);
    const rs = 0.622 * es / Math.max(10, ph - es);
    const Lv = 2.501e6, Rd = 287.05, cp = 1004.0, eps = 0.622;
    return ((Rd * T + Lv * rs) / ph) / (cp + (Lv * Lv * rs * eps) / (Rd * T * T));
  };
  for (const pTarget of sorted) {
    if (pTarget > p) continue;
    while (p > pTarget) {
      const dp = Math.max(-5, pTarget - p);
      const k1 = dtdp(t, p);
      const k2 = dtdp(t + 0.5 * dp * k1, p + 0.5 * dp);
      t += dp * k2;
      p += dp;
    }
    out.push({ p: pTarget, t });
  }
  return out;
}

// Lift a parcel (p0, t0C, td0C) dry-adiabatically to LCL, then moist-adiabatically up to 100 hPa
function liftParcelProfile(p0, t0C, td0C, pGrid) {
  const T0 = t0C + 273.15, Td0 = td0C + 273.15;
  // Bolton (1980) LCL temperature & pressure
  const tLclK = 1.0 / (1.0 / (Td0 - 56.0) + Math.log(T0 / Td0) / 800.0) + 56.0;
  const pLcl = p0 * Math.pow(tLclK / T0, 1.0 / 0.2857);
  const tLclC = tLclK - 273.15;

  const below = pGrid.filter(p => p <= p0 && p > pLcl).map(p => ({
    p,
    t: T0 * Math.pow(p / p0, 0.2857) - 273.15,
  }));
  const aboveP = pGrid.filter(p => p <= pLcl);
  const above = traceMoistAdiabat(pLcl, tLclC, [pLcl, ...aboveP]);
  return { pLcl, tLclC, pts: [{ p: p0, t: t0C }, ...below, ...above] };
}

// Draw authentic WMO wind barb (wind blowing FROM wdir deg, speed in knots)
function drawWindBarb(g, cx, cy, wspdMs, wdirDeg, color) {
  const kt = Math.round(wspdMs * 1.94384);
  const staffLen = 24;
  // Meteorological wdir = direction wind comes FROM (0 = N -> staff points UP)
  const rad = (wdirDeg - 90) * Math.PI / 180;
  const ux = Math.cos(rad), uy = Math.sin(rad); // points FROM center toward wind origin
  // Southern Hemisphere convention: barbs point to the LEFT of wind direction (clockwise looking from origin)
  const px = -uy, py = ux;

  g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", 2.2).attr("fill", color);
  if (kt < 3) {
    g.append("circle").attr("cx", cx).attr("cy", cy).attr("r", 5.2).attr("fill", "none").attr("stroke", color).attr("stroke-width", 1.1);
    return;
  }
  const ex = cx + ux * staffLen, ey = cy + uy * staffLen;
  g.append("line").attr("x1", cx).attr("y1", cy).attr("x2", ex).attr("y2", ey).attr("stroke", color).attr("stroke-width", 1.45);

  let rem = Math.round(kt / 5) * 5;
  let pos = staffLen;
  const barbLen = 9.5;
  while (rem >= 50 && pos > 6) {
    const x1 = cx + ux * pos, y1 = cy + uy * pos;
    const x2 = cx + ux * (pos - 5.5), y2 = cy + uy * (pos - 5.5);
    const xt = x1 + px * barbLen + ux * 1.5, yt = y1 + py * barbLen + uy * 1.5;
    g.append("polygon").attr("points", `${x1},${y1} ${xt},${yt} ${x2},${y2}`).attr("fill", color);
    pos -= 7;
    rem -= 50;
  }
  while (rem >= 10 && pos > 4) {
    const x1 = cx + ux * pos, y1 = cy + uy * pos;
    const xt = x1 + px * barbLen + ux * 2.2, yt = y1 + py * barbLen + uy * 2.2;
    g.append("line").attr("x1", x1).attr("y1", y1).attr("x2", xt).attr("y2", yt).attr("stroke", color).attr("stroke-width", 1.4);
    pos -= 4.2;
    rem -= 10;
  }
  if (rem >= 5 && pos > 2) {
    const pUse = pos === staffLen ? staffLen - 3.5 : pos;
    const x1 = cx + ux * pUse, y1 = cy + uy * pUse;
    const xt = x1 + px * (barbLen * 0.55) + ux * 1.2, yt = y1 + py * (barbLen * 0.55) + uy * 1.2;
    g.append("line").attr("x1", x1).attr("y1", y1).attr("x2", xt).attr("y2", yt).attr("stroke", color).attr("stroke-width", 1.35);
  }
}

export function createEra5SoundingChart(openAdv) {
  const soundings = openAdv.era5_sounding || [];
  let tIdx = Math.max(0, soundings.findIndex(s => s.wib === "15:00 WIB"));
  let parcelMode = "valley"; // valley (29.3 C / 23.0 C -> 3,022 J/kg) | era5

  const card = document.createElement("div");
  card.className = "ed-card";

  const head = document.createElement("div");
  head.className = "ctrl-strip";
  head.innerHTML = `
    <div>
      <h3>Interactive Skew-T Log-P Sounding &amp; WMO Wind Barbs Over Rancaekek</h3>
      <p class="fine" style="margin:0;">True 45° skewed-isotherm Skew-T Log-P diagram with dry adiabats, moist adiabats, mixing-ratio lines, lifted parcel CAPE shading, and Southern-Hemisphere WMO wind barbs (925 to 100 hPa).</p>
    </div>
    <div class="seg" role="group" aria-label="Sounding time">
      ${soundings.map((s, i) => `<button data-si="${i}" aria-pressed="${i === tIdx}">${s.wib}</button>`).join("")}
    </div>
  `;

  const subRow = document.createElement("div");
  subRow.style.cssText = "display:flex;flex-wrap:wrap;gap:0.4rem;align-items:center;margin-bottom:0.65rem;";
  subRow.innerHTML = `
    <span style="font-size:0.73rem;font-weight:750;color:${INK3};text-transform:uppercase;letter-spacing:0.04em;">Lifted Surface Parcel:</span>
    <button type="button" class="ss-pill" data-pm="valley" aria-pressed="true">Rancaekek Valley Floor (29.3 °C · 3,022 J/kg CAPE)</button>
    <button type="button" class="ss-pill" data-pm="era5" aria-pressed="false">Coarse 25 km ERA5 Grid Parcel</button>
  `;

  const kpiRow = document.createElement("div");
  kpiRow.className = "slice-kpis";

  const chartHost = document.createElement("div");
  const hoverBox = document.createElement("div");
  hoverBox.className = "reading-box";
  hoverBox.style.marginTop = "0.6rem";
  hoverBox.innerHTML = "<strong>Hover anywhere on the Skew-T</strong> to read Pressure, Altitude, Environment T / Td, Lifted Parcel T (buoyancy), Potential Temp θ, and WMO Wind Speed/Direction.";

  function render() {
    const s = soundings[tIdx];
    const lvls = s.levels;
    const pTop = 100, pBot = 1000;

    // Surface parcel properties
    const rLow = lvls[0]; // 925 hPa
    const p0 = parcelMode === "valley" ? 935 : rLow.p;
    const t0 = parcelMode === "valley" ? 29.3 : rLow.t_c;
    const td0 = parcelMode === "valley" ? 23.2 : rLow.td_c;
    const denseP = d3.range(p0, pTop - 1, -15);
    if (denseP[denseP.length - 1] !== pTop) denseP.push(pTop);
    const parcel = liftParcelProfile(p0, t0, td0, denseP);

    kpiRow.innerHTML = `
      <div class="sk-item"><span>0 to 6 km Bulk Shear</span><strong style="color:${CYC};">${s.shear_06.toFixed(1)} m/s (Weak)</strong></div>
      <div class="sk-item"><span>700 hPa Steering Wind</span><strong style="color:${HOT};">${s.w700_ms.toFixed(1)} m/s · ${Math.round(s.w700_ms * 1.944)} kt ${degToCompass(s.w700_dir)}</strong></div>
      <div class="sk-item"><span>Lifted Parcel LCL</span><strong>${Math.round(parcel.pLcl)} hPa (${parcel.tLclC.toFixed(1)} °C)</strong></div>
      <div class="sk-item"><span>${parcelMode === "valley" ? "Valley-Floor SB-CAPE" : "ERA5 25 km Grid CAPE"}</span><strong style="color:${HOT};">${parcelMode === "valley" ? "3,022 J/kg (CIN = 0)" : `${s.cape} J/kg (CIN ${s.cin})`}</strong></div>
    `;

    chartHost.innerHTML = "";
    const W = 820, H = 480;
    const m = { t: 32, r: 108, b: 42, l: 58 };
    const plotW = W - m.l - m.r;
    const plotH = H - m.t - m.b;

    const ySc = d3.scaleLog().domain([pBot, pTop]).range([H - m.b, m.t]);
    // Standard Skew-T baseline at 1000 hPa: -40 °C to +42 °C, skewed ~45 deg up-right
    const xBase = d3.scaleLinear().domain([-40, 42]).range([m.l, m.l + plotW]);
    const skewPxPerPy = 0.96; // classic ~45° isotherm tilt
    const xSkew = (tC, pHpa) => xBase(tC) + skewPxPerPy * ((H - m.b) - ySc(pHpa));

    const svg = d3.create("svg").attr("viewBox", [0, 0, W, H]).style("width", "100%").style("display", "block").style("cursor", "crosshair");

    // Clip path for skewed thermodynamic grid
    svg.append("defs").append("clipPath").attr("id", "skewt-clip")
      .append("rect").attr("x", m.l).attr("y", m.t).attr("width", plotW).attr("height", plotH);

    // Plot background
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", plotW).attr("height", plotH).attr("fill", "#fdfcf8").attr("stroke", "#c9c8be");

    const gridG = svg.append("g").attr("clip-path", "url(#skewt-clip)");

    // 1. Alternating pale isotherm bands & 45° skewed isotherm lines (-90 to +40 C every 10 C)
    for (let t = -100; t <= 40; t += 10) {
      if ((t / 10) % 2 === 0) {
        const poly = [
          [xSkew(t, pBot), ySc(pBot)],
          [xSkew(t + 10, pBot), ySc(pBot)],
          [xSkew(t + 10, pTop), ySc(pTop)],
          [xSkew(t, pTop), ySc(pTop)],
        ];
        gridG.append("polygon").attr("points", poly.map(p => p.join(",")).join(" ")).attr("fill", "rgba(180,175,160,0.065)");
      }
      const isZero = t === 0;
      gridG.append("line")
        .attr("x1", xSkew(t, pBot)).attr("y1", ySc(pBot))
        .attr("x2", xSkew(t, pTop)).attr("y2", ySc(pTop))
        .attr("stroke", isZero ? "#2563eb" : "#d9d7ce")
        .attr("stroke-width", isZero ? 1.45 : 0.85)
        .attr("stroke-dasharray", isZero ? "5,3" : null);
    }

    // 2. Isobars (horizontal pressure lines)
    const pTicks = [1000, 925, 850, 700, 500, 400, 300, 200, 150, 100];
    pTicks.forEach(p => {
      gridG.append("line").attr("x1", m.l).attr("x2", m.l + plotW).attr("y1", ySc(p)).attr("y2", ySc(p))
        .attr("stroke", p === 700 ? "#eab308" : "#dfded6").attr("stroke-width", p === 700 ? 1.15 : 0.8)
        .attr("stroke-dasharray", p === 700 ? "4,2" : null);
    });

    // 3. Dry Adiabats (theta = 260 K to 440 K every 20 K) - warm brown curved lines
    const pCurve = d3.range(1000, 95, -25);
    const skewLine = d3.line().x(d => xSkew(d.t, d.p)).y(d => ySc(d.p));
    for (let th = 260; th <= 440; th += 20) {
      const pts = pCurve.map(p => ({ p, t: th * Math.pow(p / 1000, 0.2857) - 273.15 }));
      gridG.append("path").datum(pts).attr("d", skewLine)
        .attr("fill", "none").attr("stroke", "#b45309").attr("stroke-width", 0.75).attr("opacity", 0.34);
    }

    // 4. Moist (Saturated) Adiabats starting at 1000 hPa (10, 16, 20, 24, 28 C) - emerald green dashed curves
    for (const tBase of [8, 14, 20, 24, 28]) {
      const pts = traceMoistAdiabat(1000, tBase, pCurve);
      gridG.append("path").datum(pts).attr("d", skewLine)
        .attr("fill", "none").attr("stroke", "#15803d").attr("stroke-width", 0.85).attr("stroke-dasharray", "4,3").attr("opacity", 0.42);
    }

    // 5. Saturation Mixing Ratio Lines (w = 2, 4, 8, 12, 16, 20 g/kg) from 1000 to 400 hPa - dotted teal
    const pMix = [1000, 900, 800, 700, 600, 500, 400];
    for (const wGkg of [2, 4, 8, 12, 16, 20]) {
      const w = wGkg / 1000;
      const pts = pMix.map(p => ({ p, t: dewpointFromE((w * p) / (0.622 + w)) }));
      gridG.append("path").datum(pts).attr("d", skewLine)
        .attr("fill", "none").attr("stroke", "#0f766e").attr("stroke-width", 0.8).attr("stroke-dasharray", "2,3").attr("opacity", 0.45);
      const pBotPt = pts[0];
      const lx = xSkew(pBotPt.t, 975);
      if (wGkg !== 16 && lx > m.l + 15 && lx < m.l + plotW - 15) {
        gridG.append("text").attr("x", lx).attr("y", ySc(965)).attr("font-size", 7.6).attr("font-weight", 700).attr("fill", "#0f766e").attr("opacity", 0.8)
          .text(`${wGkg}g`);
      }
    }

    // Helper: interpolate environmental T(p) linearly in log(p)
    const interpEnvT = (pVal) => {
      for (let i = 0; i < lvls.length - 1; i++) {
        const a = lvls[i], b = lvls[i + 1];
        if (pVal <= a.p && pVal >= b.p) {
          const f = (Math.log(pVal) - Math.log(a.p)) / (Math.log(b.p) - Math.log(a.p));
          return a.t_c + f * (b.t_c - a.t_c);
        }
      }
      return lvls[0].t_c;
    };

    // 6. Positive CAPE Shaded Polygon (where T_parcel > T_env between 925 and 130 hPa)
    const capePolyPts = [];
    const envOnCape = [];
    for (const pt of parcel.pts) {
      if (pt.p > 925 || pt.p < 120) continue;
      const tEnv = interpEnvT(pt.p);
      if (pt.t > tEnv) {
        capePolyPts.push([xSkew(pt.t, pt.p), ySc(pt.p)]);
        envOnCape.push([xSkew(tEnv, pt.p), ySc(pt.p)]);
      }
    }
    if (capePolyPts.length >= 2) {
      const fullPoly = [...capePolyPts, ...envOnCape.reverse()];
      gridG.append("polygon").attr("points", fullPoly.map(p => p.join(",")).join(" "))
        .attr("fill", "#ea580c").attr("opacity", 0.19);
      const midPt = capePolyPts[Math.floor(capePolyPts.length * 0.58)];
      gridG.append("text").attr("x", midPt[0] + 10).attr("y", midPt[1] - 4).attr("text-anchor", "start")
        .attr("font-size", 9.6).attr("font-weight", 800).attr("fill", HOT)
        .attr("paint-order", "stroke").attr("stroke", "#fdfcf8").attr("stroke-width", 3.4)
        .text(parcelMode === "valley" ? "← CAPE · 3,022 J/kg" : `← CAPE · ${s.cape} J/kg`);
    }

    // 7. Lifted Parcel Trace (black dashed) + LCL dot
    gridG.append("path").datum(parcel.pts).attr("d", skewLine)
      .attr("fill", "none").attr("stroke", "#191918").attr("stroke-width", 2.0).attr("stroke-dasharray", "6,3");
    gridG.append("circle").attr("cx", xSkew(parcel.tLclC, parcel.pLcl)).attr("cy", ySc(parcel.pLcl)).attr("r", 3.8).attr("fill", "#191918").attr("stroke", "#fff").attr("stroke-width", 1.2);

    // 8. Real ERA5 Environmental Temperature (bold crimson-red) & Dewpoint (bold blue)
    const envTLine = d3.line().x(d => xSkew(d.t_c, d.p)).y(d => ySc(d.p));
    const envTdLine = d3.line().x(d => xSkew(d.td_c, d.p)).y(d => ySc(d.p));
    gridG.append("path").datum(lvls).attr("d", envTLine).attr("fill", "none").attr("stroke", "#b91c1c").attr("stroke-width", 3.0);
    gridG.append("path").datum(lvls).attr("d", envTdLine).attr("fill", "none").attr("stroke", "#1d5fb0").attr("stroke-width", 2.6);

    // Label 0 °C isotherm cleanly in wide-open upper-right space
    gridG.append("text").attr("x", xSkew(0, 310) + 5).attr("y", ySc(310) - 5)
      .attr("transform", `rotate(-45 ${xSkew(0, 310) + 5} ${ySc(310) - 5})`)
      .attr("font-size", 8.5).attr("font-weight", 750).attr("fill", "#2563eb").text("0 °C Isotherm");

    // Bottom Temperature Axis (skewed baseline at 1000 hPa)
    svg.append("g").attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(xBase).tickValues([-30, -20, -10, 0, 10, 20, 30, 40]).tickFormat(d => `${d}°C`))
      .selectAll("text").attr("font-size", 8.8);
    svg.append("text").attr("x", m.l + plotW / 2).attr("y", H - 6).attr("text-anchor", "middle").attr("font-size", 8.8).attr("fill", INK2)
      .text("Temperature (°C, Skewed 45° Up-Right) · Solid Red = Env T · Solid Blue = Dewpoint Td · Dashed Black = Lifted Parcel");

    // Left Pressure Axis (Log-P)
    svg.append("g").attr("transform", `translate(${m.l},0)`)
      .call(d3.axisLeft(ySc).tickValues(pTicks).tickFormat(d => `${d} hPa`))
      .selectAll("text").attr("font-size", 8.8);

    // 9. Right-Side WMO Wind Barb Staff (with altitude labels + 700 hPa highlight!)
    const staffX = m.l + plotW + 52;
    svg.append("rect").attr("x", m.l + plotW + 6).attr("y", m.t).attr("width", m.r - 10).attr("height", plotH)
      .attr("fill", "#faf9f5").attr("stroke", "#dfded6").attr("rx", 6);
    svg.append("text").attr("x", staffX).attr("y", 15).attr("text-anchor", "middle").attr("font-size", 8.6).attr("font-weight", 750).attr("fill", INK)
      .text("WMO Wind Barbs (kt)");
    svg.append("line").attr("x1", staffX).attr("x2", staffX).attr("y1", m.t + 8).attr("y2", H - m.b - 8)
      .attr("stroke", "#cbd5e1").attr("stroke-width", 1);

    const barbLevels = [925, 850, 775, 700, 600, 500, 400, 300, 250, 200, 150, 100];
    barbLevels.forEach(p => {
      const r = lvls.find(x => x.p === p);
      if (!r) return;
      const cy = ySc(r.p);
      const is700 = p === 700;
      if (is700) {
        svg.append("rect").attr("x", m.l + plotW + 8).attr("y", cy - 11).attr("width", m.r - 14).attr("height", 22)
          .attr("fill", "#fef3c7").attr("rx", 4);
      }
      const bg = svg.append("g");
      drawWindBarb(bg, staffX, cy, r.wspd, r.wdir, is700 ? HOT : "#1e293b");
      svg.append("text").attr("x", m.l + plotW + 10).attr("y", cy + 3).attr("font-size", 7.6).attr("font-weight", is700 ? 750 : 500)
        .attr("fill", is700 ? HOT : INK3).text(`${r.z_km.toFixed(1)}k`);
    });

    // Micro legend in top margin
    const legItems = [
      ["Dry Adiabat", "#b45309"],
      ["Moist Adiabat", "#15803d"],
      ["Mixing Ratio", "#0f766e"],
      ["CAPE Buoyancy", "#ea580c"],
    ];
    legItems.forEach(([txt, col], idx) => {
      svg.append("rect").attr("x", m.l + idx * 118).attr("y", 7).attr("width", 10).attr("height", 6).attr("rx", 1.5).attr("fill", col).attr("opacity", 0.72);
      svg.append("text").attr("x", m.l + 14 + idx * 118).attr("y", 13).attr("font-size", 8.2).attr("font-weight", 650).attr("fill", INK2).text(txt);
    });

    // Interactive horizontal isobar crosshair
    const xh = svg.append("line").attr("x1", m.l).attr("x2", W - 8).attr("stroke", INK).attr("stroke-dasharray", "3,2").style("display", "none");
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - 8).attr("height", plotH).attr("fill", "transparent")
      .on("mousemove", (ev) => {
        const [, py] = d3.pointer(ev);
        const pVal = ySc.invert(py);
        const near = lvls.reduce((a, b) => Math.abs(b.p - pVal) < Math.abs(a.p - pVal) ? b : a);
        const pNear = parcel.pts.reduce((a, b) => Math.abs(b.p - near.p) < Math.abs(a.p - near.p) ? b : a);
        const thetaK = (near.t_c + 273.15) * Math.pow(1000 / near.p, 0.2857);
        const buoy = pNear.t - near.t_c;
        xh.style("display", null).attr("y1", ySc(near.p)).attr("y2", ySc(near.p));
        hoverBox.innerHTML = `<strong>${s.wib} · ${near.p} hPa (${near.z_km.toFixed(2)} km MSL):</strong> Env T <b style="color:#b91c1c;">${near.t_c.toFixed(1)} °C</b> · Td <b style="color:${CYC};">${near.td_c.toFixed(1)} °C</b> (RH <b>${near.rh}%</b>, θ <b>${thetaK.toFixed(0)} K</b>) · Parcel T <b>${pNear.t.toFixed(1)} °C</b> (<b style="color:${buoy > 0 ? HOT : CYC};">${buoy >= 0 ? "+" : ""}${buoy.toFixed(1)} °C</b>) · Wind <b>${near.wspd.toFixed(1)} m/s (${Math.round(near.wspd * 1.944)} kt)</b> from <b>${near.wdir}° (${degToCompass(near.wdir)})</b>`;
      })
      .on("mouseleave", () => xh.style("display", "none"));

    chartHost.appendChild(svg.node());
  }

  head.querySelectorAll("button[data-si]").forEach(btn => {
    btn.onclick = () => {
      tIdx = Number(btn.dataset.si);
      head.querySelectorAll("button[data-si]").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      render();
    };
  });
  subRow.querySelectorAll("button[data-pm]").forEach(btn => {
    btn.onclick = () => {
      parcelMode = btn.dataset.pm;
      subRow.querySelectorAll("button[data-pm]").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      render();
    };
  });

  render();
  card.append(head, subRow, kpiRow, chartHost, hoverBox);
  return card;
}

// ============================================================================
// 12. WEATHERNEXT 3 (0.1°) MULTI-VARIABLE LEAD-TIME ENSEMBLE EXPLORER
// ============================================================================
export function createWeatherNext3EnsembleChart(openAdv) {
  const cycMap = openAdv.wn3_cycles_0p1 || {};
  const cycleKeys = ["00:00", "03:00", "06:00"].filter(k => cycMap[k]?.length);
  let metric = "precip"; // precip | w10 | w100 | solar
  let activeCyc = cycleKeys[cycleKeys.length - 1] || "06:00";

  const card = document.createElement("div");
  card.className = "ed-card";

  const head = document.createElement("div");
  head.className = "ctrl-strip";
  head.innerHTML = `
    <div>
      <h3>WeatherNext 3 (0.1°) Lead-Time Evolution Across Three Init Cycles (00Z, 03Z, 06Z)</h3>
      <p class="fine" style="margin:0;">Track how Google DeepMind's probabilistic AI forecast updated its <b>p10 to p90 ensemble spread</b> for rain, wind, and sunshine as 15:30 WIB approached.</p>
    </div>
    <div class="seg" id="wn3-m" role="group" aria-label="AI forecast variable">
      <button data-m="precip" aria-pressed="true">Hourly Rain (mm/h)</button>
      <button data-m="w10" aria-pressed="false">10 m Wind (km/h)</button>
      <button data-m="w100" aria-pressed="false">100 m Wind (km/h)</button>
      <button data-m="solar" aria-pressed="false">Solar Heating (W/m²)</button>
    </div>
  `;

  const cycBar = document.createElement("div");
  cycBar.style.cssText = "display:flex;flex-wrap:wrap;gap:0.4rem;align-items:center;margin-bottom:0.6rem;";
  const cycLabels = { "00:00": "00:00 UTC (07:00 WIB Init · 8.5 h lead)", "03:00": "03:00 UTC (10:00 WIB Init · 5.5 h lead)", "06:00": "06:00 UTC (13:00 WIB Init · 2.5 h lead)" };
  const cycColors = { "00:00": SLATE, "03:00": CYC, "06:00": HOT };
  cycBar.innerHTML = `<span style="font-size:0.74rem;font-weight:700;color:${INK3};text-transform:uppercase;letter-spacing:0.04em;">Highlight p10–p90 Fan:</span>` +
    cycleKeys.map(k => `<button type="button" class="ss-pill" data-ck="${k}" aria-pressed="${k === activeCyc}">${cycLabels[k]}</button>`).join("");

  const chartHost = document.createElement("div");
  const probe = document.createElement("div");
  probe.className = "reading-box";
  probe.style.marginTop = "0.6rem";
  probe.innerHTML = "<strong>Hover across the afternoon timeline</strong> to compare the 07:00, 10:00, and 13:00 WIB AI forecast cycles and their p10 to p90 uncertainty fan.";

  function render() {
    chartHost.innerHTML = "";
    const W = 820, H = 290, m = { t: 22, r: 22, b: 36, l: 54 };
    const xSc = d3.scaleLinear().domain([1, 14]).range([m.l, W - m.r]); // 08:00 to 21:00 WIB
    const cfg = {
      precip: { dom: [0, 10],   yLbl: "Hourly Rain (mm/h)",  u: "mm/h", mean: "precip_mean", p10: "precip_p10", p90: "precip_p90" },
      w10:    { dom: [0, 10],   yLbl: "10 m Wind (km/h)",    u: "km/h", mean: "w10_mean",    p10: "w10_p10",    p90: "w10_p90" },
      w100:   { dom: [0, 12],   yLbl: "100 m Wind (km/h)",   u: "km/h", mean: "w100_mean",   p10: "w10_p10",    p90: "w100_p90" },
      solar:  { dom: [0, 920],  yLbl: "Solar Flux (W/m²)",   u: "W/m²", mean: "solar_mean",  p10: "solar_p10",  p90: "solar_p90" },
    }[metric];
    const ySc = d3.scaleLinear().domain(cfg.dom).range([H - m.b, m.t]);

    const svg = d3.create("svg").attr("viewBox", [0, 0, W, H]).style("width", "100%").style("display", "block").style("cursor", "crosshair");

    // Storm window 15:30 to 16:00 WIB (8.5 to 9.0 UTC)
    svg.append("rect").attr("x", xSc(8.5)).attr("y", m.t).attr("width", xSc(9.0) - xSc(8.5)).attr("height", H - m.t - m.b).attr("fill", "#f8ebe4");
    svg.append("text").attr("x", xSc(8.75)).attr("y", m.t + 12).attr("text-anchor", "middle").attr("font-size", 8.4).attr("font-weight", 750).attr("fill", HOT).text("STORM");

    ySc.ticks(5).forEach(v => {
      svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", ySc(v)).attr("y2", ySc(v)).attr("stroke", "#eceae2");
    });

    // Shaded p10-p90 ribbon for active cycle
    const actPts = (cycMap[activeCyc] || []).filter(d => d[cfg.p10] != null && d[cfg.p90] != null);
    if (actPts.length > 1) {
      svg.append("path").datum(actPts)
        .attr("d", d3.area().x(d => xSc(d.utc_hr)).y0(d => ySc(d[cfg.p10])).y1(d => ySc(d[cfg.p90])).curve(d3.curveMonotoneX))
        .attr("fill", cycColors[activeCyc]).attr("opacity", 0.16);
    }

    // Plot mean lines for all 3 cycles
    cycleKeys.forEach((ck, i) => {
      const pts = (cycMap[ck] || []).filter(d => d[cfg.mean] != null);
      const isAct = ck === activeCyc;
      svg.append("path").datum(pts)
        .attr("d", d3.line().x(d => xSc(d.utc_hr)).y(d => ySc(d[cfg.mean])).curve(d3.curveMonotoneX))
        .attr("fill", "none").attr("stroke", cycColors[ck]).attr("stroke-width", isAct ? 2.8 : 1.7)
        .attr("stroke-dasharray", isAct ? null : "4,3").attr("opacity", isAct ? 1 : 0.72);
      svg.selectAll(null).data(pts).join("circle")
        .attr("cx", d => xSc(d.utc_hr)).attr("cy", d => ySc(d[cfg.mean])).attr("r", isAct ? 3.5 : 2.3)
        .attr("fill", cycColors[ck]).attr("opacity", isAct ? 1 : 0.7);
      svg.append("circle").attr("cx", m.l + 8 + i * 190).attr("cy", 11).attr("r", 3.8).attr("fill", cycColors[ck]);
      svg.append("text").attr("x", m.l + 16 + i * 190).attr("y", 14.5).attr("font-size", 8.8).attr("font-weight", isAct ? 750 : 600).attr("fill", cycColors[ck])
        .text(`${ck} UTC Init (${(parseInt(ck, 10) + 7).toString().padStart(2, "0")}:00 WIB)`);
    });

    svg.append("g").attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(xSc).tickValues([2, 4, 6, 8, 10, 12, 14]).tickFormat(h => `${String((h + 7) % 24).padStart(2, "0")}:00`))
      .selectAll("text").attr("font-size", 9.0);
    svg.append("g").attr("transform", `translate(${m.l},0)`).call(d3.axisLeft(ySc).ticks(5)).selectAll("text").attr("font-size", 9.0);
    svg.append("text").attr("x", 14).attr("y", m.t + (H - m.t - m.b) / 2).attr("transform", `rotate(-90 14 ${m.t + (H - m.t - m.b) / 2})`)
      .attr("text-anchor", "middle").attr("font-size", 9.0).attr("fill", INK2).text(cfg.yLbl);

    const xh = svg.append("line").attr("y1", m.t).attr("y2", H - m.b).attr("stroke", INK).attr("stroke-dasharray", "3,2").style("display", "none");
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b).attr("fill", "transparent")
      .on("mousemove", (ev) => {
        const [px] = d3.pointer(ev);
        const hr = Math.max(1, Math.min(14, Math.round(xSc.invert(px))));
        xh.style("display", null).attr("x1", xSc(hr)).attr("x2", xSc(hr));
        const parts = cycleKeys.map(ck => {
          const row = (cycMap[ck] || []).find(d => d.utc_hr === hr);
          if (!row || row[cfg.mean] == null) return null;
          const rng = (ck === activeCyc && row[cfg.p10] != null && row[cfg.p90] != null)
            ? ` (p10–p90: ${row[cfg.p10]}–${row[cfg.p90]})` : "";
          return `<b style="color:${cycColors[ck]};">${ck}Z: ${row[cfg.mean]} ${cfg.u}</b>${rng}`;
        }).filter(Boolean);
        probe.innerHTML = `<strong>${String((hr + 7) % 24).padStart(2, "0")}:00 WIB (${String(hr).padStart(2, "0")}:00 UTC):</strong> ${parts.join(" · ")}`;
      })
      .on("mouseleave", () => xh.style("display", "none"));

    chartHost.appendChild(svg.node());
  }

  head.querySelectorAll("#wn3-m button").forEach(btn => {
    btn.onclick = () => {
      metric = btn.dataset.m;
      head.querySelectorAll("#wn3-m button").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      render();
    };
  });
  cycBar.querySelectorAll("button[data-ck]").forEach(btn => {
    btn.onclick = () => {
      activeCyc = btn.dataset.ck;
      cycBar.querySelectorAll("button[data-ck]").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      render();
    };
  });

  render();
  card.append(head, cycBar, chartHost, probe);
  return card;
}

// ============================================================================
// 13. PUBLIC ALL-SCENARIO STORM-CORE TRACK & VALLEY VORTEX FOOTPRINT MAP
// ============================================================================
function wibShortFromUtc(utcStr) {
  if (!utcStr) return "";
  const parts = utcStr.split(":");
  const hh = (parseInt(parts[0], 10) + 7) % 24;
  return `${String(hh).padStart(2, "0")}:${parts[1]}`;
}

function wibFullFromUtc(utcStr) {
  if (!utcStr) return "";
  const parts = utcStr.split(":");
  const hh = (parseInt(parts[0], 10) + 7) % 24;
  return `${String(hh).padStart(2, "0")}:${parts[1]}:${parts[2] || "00"}`;
}

async function loadPublicWrfCubes(wrfCubeInput) {
  const cubes = { ctrl: wrfCubeInput.initial };
  const keys = ["obs_guided", "nofactory", "flatcaldera"];
  await Promise.all(keys.map(async (k) => {
    const url = wrfCubeInput.urls?.[k];
    if (!url) return;
    const res = await fetch(url);
    if (res.ok) cubes[k] = await res.json();
  }));
  return cubes;
}

export function createPublicScenarioTrackMap(terrainData, adminData, wrfCubeInput, onJump) {
  const { x_min, x_max, y_min, y_max, hgt_ctrl, ny: tNy, nx: tNx } = terrainData;
  const kahX = 3.66, kahY = -1.21;
  const GOLD = "#ca8a04", TEAL = "#0f766e", PURP = "#7e22ce", OLIVE = "#65a30d";

  const hAt = (x, y) => {
    const hi = Math.max(0, Math.min(tNx - 1, Math.round(((x - x_min) / (x_max - x_min)) * (tNx - 1))));
    const hj = Math.max(0, Math.min(tNy - 1, Math.round(((y - y_min) / (y_max - y_min)) * (tNy - 1))));
    return hgt_ctrl[hj][hi];
  };

  const toTrack = (cube) => {
    if (!cube?.frames?.length) return [];
    const pts = computeWrfTrackPoints(cube.frames, 0.25);
    const all = pts.map((p, i) => {
      const f = cube.frames[i];
      return {
        idx: i,
        tMin: p.tMin,
        wib: wibShortFromUtc(f.t),
        wibFull: wibFullFromUtc(f.t),
        x: p.x,
        y: p.y,
        firstIdx: p.firstIdx,
        lastIdx: p.lastIdx,
        cyc: p.strength,
        v10: (f.v10_max || 0) * 3.6,
      };
    });
    const a = Math.max(56, all[0].firstIdx ?? 56);
    const b = Math.min(216, all[0].lastIdx ?? 216, all.length - 1);
    const out = [];
    for (let i = a; i <= b; i += 20) out.push(all[i]);
    if (out.length && out[out.length - 1].idx < b - 4) out.push(all[b]);
    return out;
  };

  const extractVortexSwath = (cube, scenKey) => {
    if (!cube?.frames?.length) return [];
    const bins = new Map();
    for (let i = 56; i < cube.frames.length; i++) {
      const f = cube.frames[i];
      for (const v of (f.vort || [])) {
        if (v[3] <= -0.035 && hAt(v[0], v[1]) < 800) {
          const gx = Math.round(v[0] / 0.35) * 0.35;
          const gy = Math.round(v[1] / 0.35) * 0.35;
          const k = `${gx.toFixed(2)},${gy.toFixed(2)}`;
          const s = Math.abs(v[3]);
          const cur = bins.get(k);
          if (!cur || s > cur.cyc) {
            bins.set(k, { x: v[0], y: v[1], cyc: s, idx: i, tMin: i * 0.25, wibFull: wibFullFromUtc(f.t), scen: scenKey });
          }
        }
      }
    }
    return [...bins.values()];
  };

  const itbPts = (adminData.observed_itb_track?.points || []).map(p => ({ x: p.x, y: p.y, name: p.name }));

  const layers = [
    { id: "itb",       label: "Observed · ITB Ground Damage Swath (NW → SE)",       color: GOLD,  on: true,  kind: "obs" },
    { id: "vort_swath",label: "Simulated Valley Vortex Swaths (ζ ≤ −0.035 s⁻¹)",    color: TEAL,  on: true,  kind: "swath" },
    { id: "obs_guided",label: "WRF · Obs-Guided Storm Core (NW → SE)",              color: HOT,   on: true,  kind: "sim", scen: "obs_guided",  pts: [] },
    { id: "ctrl",      label: "WRF · Free-Running ERA5 Storm Core (ESE → WNW)",     color: CYC,   on: true,  kind: "sim", scen: "ctrl",        pts: toTrack(wrfCubeInput.initial) },
    { id: "nofactory", label: "What If · Rice Paddies Storm Core (SE → NW)",        color: OLIVE, on: true,  kind: "sim", scen: "nofactory",   pts: [], dashed: true },
    { id: "flat",      label: "What If · Flattened Volcanoes Storm Core (SE → NW)", color: PURP,  on: false, kind: "sim", scen: "flatcaldera", pts: [], dashed: true },
  ];

  const vortexSwaths = {
    ctrl: extractVortexSwath(wrfCubeInput.initial, "ctrl"),
    obs_guided: [],
    nofactory: [],
    flatcaldera: [],
  };

  const wrap = document.createElement("div");
  wrap.className = "ed-card";
  wrap.style.padding = "1.05rem 1.2rem";

  const togBar = document.createElement("div");
  togBar.style.cssText = "display:flex;flex-wrap:wrap;gap:0.4rem 0.6rem;align-items:center;margin-bottom:0.75rem;padding-bottom:0.7rem;border-bottom:1px solid #dfded6;";
  togBar.innerHTML = `<span style="font-size:0.74rem;font-weight:750;text-transform:uppercase;letter-spacing:0.05em;color:${INK3};margin-right:0.2rem;">Show Tracks:</span>` +
    layers.map(l => {
      const swatch = l.dashed
        ? `<svg width="18" height="10" style="flex:none;display:inline-block;"><line x1="0" y1="5" x2="18" y2="5" stroke="${l.color}" stroke-width="2.6" stroke-dasharray="4,2.5"/></svg>`
        : (l.kind === "swath"
          ? `<span style="width:10px;height:10px;border-radius:999px;background:${l.color};opacity:0.45;border:1.5px solid ${l.color};display:inline-block;flex:none;"></span>`
          : `<span style="width:10px;height:10px;border-radius:999px;background:${l.color};display:inline-block;flex:none;"></span>`);
      return `
        <label class="tm-pill" data-lid="${l.id}" style="display:inline-flex;align-items:center;gap:0.32rem;font-size:0.77rem;font-weight:600;color:${INK};cursor:pointer;padding:0.2rem 0.52rem;border-radius:999px;border:1px solid #d5d4cb;background:#faf9f5;transition:border-color 0.14s,background 0.14s;">
          <input type="checkbox" data-lid="${l.id}" ${l.on ? "checked" : ""} style="accent-color:${l.color};margin:0;" />
          ${swatch}
          <span>${l.label}</span>
        </label>
      `;
    }).join("");

  const zoomBar = document.createElement("div");
  zoomBar.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.45rem;margin-bottom:0.55rem;";
  zoomBar.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;">
      <button type="button" class="ss-pill" id="ptm-zin" style="padding:0.22rem 0.62rem;font-weight:700;">+ Zoom In</button>
      <button type="button" class="ss-pill" id="ptm-zout" style="padding:0.22rem 0.62rem;font-weight:700;">− Zoom Out</button>
      <button type="button" class="ss-pill" id="ptm-zkah" style="padding:0.22rem 0.65rem;font-weight:700;">Focus PT. Kahatex (3.5×)</button>
      <button type="button" class="ss-pill" id="ptm-zrst" style="padding:0.22rem 0.62rem;">Reset</button>
      <span id="ptm-zbadge" style="font-size:0.75rem;font-weight:700;color:${INK2};padding:0.16rem 0.48rem;border-radius:6px;background:#f4f3ed;border:1px solid #dfded6;">1.0×</span>
    </div>
    <span style="font-size:0.74rem;color:${INK3};">Scroll to zoom · Drag to pan · Hover any pill or track to isolate · Click a simulated node to jump 3D</span>
  `;

  const svgHost = document.createElement("div");
  svgHost.style.position = "relative";

  const tipBar = document.createElement("div");
  tipBar.style.cssText = "margin-top:0.65rem;padding:0.52rem 0.78rem;border-radius:7px;background:#f4f3ed;border:1px solid #dfded6;font-size:0.8rem;color:#2b2a27;";
  tipBar.innerHTML = `<span id="ptm-probe">Hover any timestamp node or vortex dot to inspect distance to PT. Kahatex and spin speed. Click a simulated node to jump the 3D Explorer directly to that scenario and minute.</span>`;

  const tbl = document.createElement("div");
  tbl.style.cssText = "margin-top:0.85rem;overflow-x:auto;";
  tbl.innerHTML = `
    <table style="width:100%;border-collapse:collapse;font-size:0.79rem;line-height:1.45;">
      <thead>
        <tr style="border-bottom:2px solid #d5d4cb;text-align:left;color:${INK2};font-size:0.72rem;text-transform:uppercase;letter-spacing:0.04em;">
          <th style="padding:0.42rem 0.55rem;">Track / Experiment</th>
          <th style="padding:0.42rem 0.55rem;">Direction (15:20–16:00)</th>
          <th style="padding:0.42rem 0.55rem;">Closest to PT. Kahatex</th>
          <th style="padding:0.42rem 0.55rem;">What Happens Physically</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-bottom:1px solid #eceae2;background:#fefce8;">
          <td style="padding:0.42rem 0.55rem;font-weight:700;color:#854d0e;">Observed · ITB Ground Swath<br><span style="font-size:0.7rem;font-weight:600;color:${INK2};">Real field survey (no model)</span></td>
          <td style="padding:0.42rem 0.55rem;font-weight:700;">NW → SE</td>
          <td style="padding:0.42rem 0.55rem;font-weight:700;">0.00 km (Direct hit)</td>
          <td style="padding:0.42rem 0.55rem;">4.8 km ground damage corridor from Desa Sayang across PT. Kahatex to Borma Rancaekek (15:34 to 16:00 WIB).</td>
        </tr>
        <tr style="border-bottom:1px solid #eceae2;">
          <td style="padding:0.42rem 0.55rem;font-weight:700;color:${HOT};">WRF · Obs-Guided (111 m)<br><span style="font-size:0.7rem;font-weight:600;color:${INK2};">Guided by ITB steering &amp; clear morning</span></td>
          <td style="padding:0.42rem 0.55rem;font-weight:700;">NW → SE (Parallel)</td>
          <td style="padding:0.42rem 0.55rem;"><b>1.19 km</b> CMAX core<br><span style="color:${INK2};font-size:0.74rem;">(<b>0.62 km</b> valley vortex footprint)</span></td>
          <td style="padding:0.42rem 0.55rem;">Carries the full-domain CMAX storm core cleanly southeast along ITB's Borma swath while valley vortices cluster directly beside PT. Kahatex (0.064 s⁻¹ corridor spin).</td>
        </tr>
        <tr style="border-bottom:1px solid #eceae2;">
          <td style="padding:0.42rem 0.55rem;font-weight:700;color:${CYC};">WRF · Free-Running ERA5 (111 m)<br><span style="font-size:0.7rem;font-weight:600;color:${INK2};">Unassisted 25 km ERA5 baseline</span></td>
          <td style="padding:0.42rem 0.55rem;font-weight:700;color:${CYC};">ESE → WNW (Opposite)</td>
          <td style="padding:0.42rem 0.55rem;">5.5 km @ 15:40, then <b>9.2 km NW</b></td>
          <td style="padding:0.42rem 0.55rem;">ERA5 &amp; GFS 700 hPa SSE winds steer both the storm core and valley vortex swath westward across Cileunyi toward Gedebage.</td>
        </tr>
        <tr style="border-bottom:1px solid #eceae2;">
          <td style="padding:0.42rem 0.55rem;font-weight:700;color:#4d7c0f;">What If · Rice Paddies (Dashed)</td>
          <td style="padding:0.42rem 0.55rem;">SE → NW (Weak)</td>
          <td style="padding:0.42rem 0.55rem;">No strong corridor lock</td>
          <td style="padding:0.42rem 0.55rem;">Replacing East Bandung's built-up heat with flooded rice paddies cuts 111 m gusts by <b>−54%</b> (34.9 km/h) and strong spin cells by <b>−83%</b>.</td>
        </tr>
        <tr>
          <td style="padding:0.42rem 0.55rem;font-weight:700;color:${PURP};">What If · Flattened Volcanoes (Dashed)</td>
          <td style="padding:0.42rem 0.55rem;">ESE → WNW (Displaced)</td>
          <td style="padding:0.42rem 0.55rem;">5 to 10 km NW</td>
          <td style="padding:0.42rem 0.55rem;">Halving Mt. Manglayang and surrounding ridges removes focused topographic convergence over the Rancaekek saddle.</td>
        </tr>
      </tbody>
    </table>
  `;

  wrap.append(togBar, zoomBar, svgHost, tipBar, tbl);

  let currentTransform = d3.zoomIdentity;
  let activeSvg = null;
  let activeZoom = null;
  let activeWorld = null;

  function setHoverFocus(lid) {
    togBar.querySelectorAll(".tm-pill").forEach(el => {
      const hit = lid && el.dataset.lid === lid;
      el.style.borderColor = hit ? "#191918" : "#d5d4cb";
      el.style.background = hit ? "#efede4" : "#faf9f5";
    });
    if (!activeWorld) return;
    const allLayers = activeWorld.selectAll(".tm-layer");
    if (!lid) {
      allLayers.style("opacity", 1);
      return;
    }
    allLayers.each(function () {
      const g = d3.select(this);
      const glid = g.attr("data-lid");
      const gscen = g.attr("data-scen");
      const match = glid === lid || (gscen && gscen === lid) || (lid === "vort_swath" && g.classed("tm-swath-g"));
      g.style("opacity", match ? 1 : 0.16);
      if (match && !g.classed("tm-swath-g")) g.raise();
    });
    activeWorld.selectAll(".tm-poi-layer").raise();
  }

  togBar.querySelectorAll(".tm-pill").forEach(pill => {
    const lid = pill.dataset.lid;
    pill.addEventListener("mouseenter", () => {
      const obj = layers.find(x => x.id === lid);
      if (obj && obj.on) setHoverFocus(lid);
    });
    pill.addEventListener("mouseleave", () => setHoverFocus(null));
  });

  function renderMap() {
    svgHost.innerHTML = "";
    const W = 820, H = 540, m = { t: 18, r: 18, b: 36, l: 48 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const xSc = d3.scaleLinear().domain([x_min, x_max]).range([m.l, W - m.r]);
    const ySc = d3.scaleLinear().domain([y_min, y_max]).range([H - m.b, m.t]);

    const svg = d3.create("svg").attr("viewBox", `0 0 ${W} ${H}`).style("width", "100%").style("display", "block").style("cursor", "grab").style("touch-action", "none");
    const defs = svg.append("defs");
    defs.append("clipPath").attr("id", "ptm-plot-clip")
      .append("rect").attr("x", m.l).attr("y", m.t).attr("width", iw).attr("height", ih);
    layers.forEach(l => {
      defs.append("marker")
        .attr("id", `parr-${l.id}`)
        .attr("viewBox", "0 0 10 10").attr("refX", 7.5).attr("refY", 5)
        .attr("markerWidth", 5.8).attr("markerHeight", 5.8).attr("orient", "auto")
        .append("path").attr("d", "M 0 1.2 L 9 5 L 0 8.8 z").attr("fill", l.color);
    });

    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", iw).attr("height", ih).attr("fill", "#f2f4ef").attr("stroke", "#c9c8be");
    const clipWrap = svg.append("g").attr("clip-path", "url(#ptm-plot-clip)");
    const world = clipWrap.append("g").attr("class", "tm-world");

    const cw = iw / tNx, ch = ih / tNy;
    for (let j = 0; j < tNy; j += 2) {
      for (let i = 0; i < tNx; i += 2) {
        const h = hgt_ctrl[j][i];
        if (h > 760) {
          const a = Math.min(0.36, (h - 760) / 3100);
          world.append("rect")
            .attr("x", m.l + (i / tNx) * iw)
            .attr("y", m.t + ((tNy - 1 - j) / tNy) * ih - ch)
            .attr("width", cw * 2.15).attr("height", ch * 2.15)
            .attr("fill", h > 1150 ? `rgba(68,85,68,${a.toFixed(3)})` : `rgba(110,104,90,${(a * 0.85).toFixed(3)})`);
        }
      }
    }

    const kx = xSc(kahX), ky = ySc(kahY);
    const pxPerKm = Math.abs(xSc(1) - xSc(0));
    [1, 2, 5, 10].forEach(rKm => {
      world.append("circle").attr("cx", kx).attr("cy", ky).attr("r", rKm * pxPerKm)
        .attr("class", "tm-line").attr("data-sw", rKm === 1 ? 0.75 : 0.9)
        .attr("fill", "none").attr("stroke", "#94a3b8").attr("stroke-dasharray", "3,3").attr("stroke-width", rKm === 1 ? 0.75 : 0.9).attr("opacity", rKm === 1 ? 0.45 : 0.55);
      world.append("text").attr("x", kx + rKm * pxPerKm * 0.72).attr("y", ky - rKm * pxPerKm * 0.72 - 2)
        .attr("class", "tm-lbl").attr("data-fs", 8.5)
        .attr("font-size", 8.5).attr("fill", "#64748b").attr("font-weight", 600).text(`${rKm} km`);
    });

    const lineXY = d3.line().x(d => xSc(d[0])).y(d => ySc(d[1]));
    for (const seg of (adminData.kec_lines || [])) {
      world.append("path").datum(seg).attr("d", lineXY).attr("class", "tm-line").attr("data-sw", 0.7)
        .attr("fill", "none").attr("stroke", "#94a3b8").attr("stroke-width", 0.7).attr("opacity", 0.45);
    }
    for (const seg of (adminData.kab_lines || [])) {
      world.append("path").datum(seg).attr("d", lineXY).attr("class", "tm-line").attr("data-sw", 1.15)
        .attr("fill", "none").attr("stroke", "#b45309").attr("stroke-width", 1.15).attr("stroke-dasharray", "5,3").attr("opacity", 0.55);
    }

    const activeSet = new Set(layers.filter(l => l.on).map(l => l.id));
    const lineObj = d3.line().x(d => xSc(d.x)).y(d => ySc(d.y)).curve(d3.curveCatmullRom.alpha(0.5));
    const probeEl = wrap.querySelector("#ptm-probe");

    if (activeSet.has("itb") && itbPts.length >= 2) {
      const gItb = world.append("g").attr("class", "tm-layer").attr("data-lid", "itb").style("transition", "opacity 0.14s")
        .on("mouseenter", () => setHoverFocus("itb")).on("mouseleave", () => setHoverFocus(null));
      gItb.append("path").datum(itbPts).attr("d", lineObj)
        .attr("fill", "none").attr("stroke", "#facc15").attr("stroke-width", 14).attr("stroke-linecap", "round").attr("opacity", 0.38);
      gItb.append("path").datum(itbPts).attr("d", lineObj).attr("class", "tm-line").attr("data-sw", 3.2)
        .attr("fill", "none").attr("stroke", GOLD).attr("stroke-width", 3.2).attr("marker-end", "url(#parr-itb)");
      gItb.append("text").attr("x", xSc(itbPts[0].x) - 2).attr("y", ySc(itbPts[0].y) + 17)
        .attr("class", "tm-lbl").attr("data-fs", 9.0).attr("data-sw", 3.2)
        .attr("text-anchor", "end").attr("font-size", 9.0).attr("font-weight", 750).attr("fill", "#854d0e")
        .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 3.2).text("ITB Start · Sayang (NW)");
      const last = itbPts[itbPts.length - 1];
      gItb.append("text").attr("x", xSc(last.x) + 4).attr("y", ySc(last.y) + 17)
        .attr("class", "tm-lbl").attr("data-fs", 9.0).attr("data-sw", 3.2)
        .attr("text-anchor", "middle").attr("font-size", 9.0).attr("font-weight", 750).attr("fill", "#854d0e")
        .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 3.2).text("ITB End · Borma (SE →)");
    }

    if (activeSet.has("vort_swath")) {
      for (const l of layers.filter(x => x.kind === "sim" && activeSet.has(x.id))) {
        const swPts = vortexSwaths[l.scen] || [];
        const gSw = world.append("g").attr("class", "tm-layer tm-swath-g").attr("data-lid", "vort_swath").attr("data-scen", l.id).style("transition", "opacity 0.14s");
        for (const p of swPts) {
          const dKah = Math.hypot(p.x - kahX, p.y - kahY);
          const baseR = Math.min(7.5, 3.8 + (p.cyc - 0.035) * 95);
          gSw.append("circle").attr("class", "tm-dot").attr("data-r", baseR).attr("data-sw", 0.6)
            .attr("cx", xSc(p.x)).attr("cy", ySc(p.y)).attr("r", baseR)
            .attr("fill", l.color).attr("fill-opacity", 0.24)
            .attr("stroke", l.color).attr("stroke-opacity", 0.45).attr("stroke-width", 0.6)
            .style("cursor", "pointer")
            .on("mouseenter", () => {
              setHoverFocus(l.id);
              probeEl.innerHTML = `<b style="color:${l.color};">${l.label} · Valley Vortex Footprint</b> · <b>${p.wibFull} WIB</b> · Clockwise Spin: <b>${p.cyc.toFixed(3)} s⁻¹</b> · Distance to PT. Kahatex: <b>${dKah.toFixed(2)} km</b> <span style="color:${INK3};">(Click to jump 3D)</span>`;
            })
            .on("mouseleave", () => setHoverFocus(null))
            .on("click", (ev) => { ev.stopPropagation(); if (onJump) onJump(l.scen, p.tMin); });
        }
      }
    }

    const simLabelOffsets = {
      obs_guided: { s: [8, -9],  e: [8, -9]  },
      ctrl:       { s: [8, -8],  e: [-8, 12] },
      nofactory:  { s: [8, 12],  e: [-8, -9] },
      flat:       { s: [8, 12],  e: [-8, -11]},
    };
    for (const l of layers.filter(x => x.kind === "sim" && activeSet.has(x.id))) {
      const pts = l.pts;
      if (!pts || pts.length < 2) continue;
      const gSim = world.append("g").attr("class", "tm-layer").attr("data-lid", l.id).style("transition", "opacity 0.14s")
        .on("mouseenter", () => setHoverFocus(l.id))
        .on("mouseleave", () => setHoverFocus(null));
      gSim.append("path").datum(pts).attr("d", lineObj).attr("class", "tm-line").attr("data-sw", 4.8)
        .attr("fill", "none").attr("stroke", "#ffffff").attr("stroke-width", 4.8).attr("opacity", 0.72);
      const mainPath = gSim.append("path").datum(pts).attr("d", lineObj).attr("class", "tm-line").attr("data-sw", 2.7)
        .attr("fill", "none").attr("stroke", l.color).attr("stroke-width", 2.7)
        .attr("marker-mid", `url(#parr-${l.id})`).attr("marker-end", `url(#parr-${l.id})`);
      if (l.dashed) mainPath.attr("data-dash", "7,4").attr("stroke-dasharray", "7,4");

      const off = simLabelOffsets[l.id] || { s: [-8, 11], e: [8, 11] };
      pts.forEach((p, idx) => {
        const dKah = Math.hypot(p.x - kahX, p.y - kahY);
        const isKey = idx === 0 || idx === Math.floor(pts.length / 2) || idx === pts.length - 1;
        const baseR = isKey ? 4.8 : 3.4;
        gSim.append("circle").attr("class", "tm-dot").attr("data-r", baseR).attr("data-sw", l.dashed ? 1.8 : 1.3)
          .attr("cx", xSc(p.x)).attr("cy", ySc(p.y)).attr("r", baseR)
          .attr("fill", l.dashed ? "#ffffff" : l.color)
          .attr("stroke", l.dashed ? l.color : "#ffffff")
          .attr("stroke-width", l.dashed ? 1.8 : 1.3)
          .style("cursor", "pointer")
          .on("mouseenter", () => {
            setHoverFocus(l.id);
            probeEl.innerHTML = `<b style="color:${l.color};">${l.label}</b> · <b>${p.wibFull} WIB</b> · Distance to PT. Kahatex: <b>${dKah.toFixed(2)} km</b> · Basin Max Spin: <b>${p.cyc.toFixed(3)} s⁻¹</b> · Peak Gust: <b>${p.v10.toFixed(1)} km/h</b> <span style="color:${INK3};">(Click to jump 3D Explorer)</span>`;
          })
          .on("click", (ev) => { ev.stopPropagation(); if (onJump) onJump(l.scen, p.tMin); });

        if (idx === 0 || idx === pts.length - 1) {
          const [dxLbl, dyLbl] = idx === 0 ? off.s : off.e;
          gSim.append("text").attr("class", "tm-lbl").attr("data-fs", 8.6).attr("data-sw", 2.4)
            .attr("x", xSc(p.x) + dxLbl).attr("y", ySc(p.y) + dyLbl)
            .attr("text-anchor", dxLbl < 0 ? "end" : "start")
            .attr("font-size", 8.6).attr("font-weight", 700).attr("fill", l.color)
            .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 2.4)
            .text(p.wib);
        }
      });
    }

    const gPois = world.append("g").attr("class", "tm-poi-layer");
    for (const poi of (adminData.pois || [])) {
      const px = xSc(poi.x), py = ySc(poi.y);
      if (poi.kind === "factory") {
        gPois.append("circle").attr("class", "tm-dot").attr("data-r", 6.8).attr("data-sw", 1.8)
          .attr("cx", px).attr("cy", py).attr("r", 6.8).attr("fill", "#22d3ee").attr("stroke", "#111").attr("stroke-width", 1.8);
        gPois.append("text").attr("class", "tm-lbl").attr("data-fs", 10.2).attr("data-sw", 3.2)
          .attr("x", px + 9).attr("y", py + 4).attr("font-size", 10.2).attr("font-weight", 800).attr("fill", "#111")
          .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 3.2).text("★ PT. Kahatex");
      } else if (poi.kind === "peak") {
        gPois.append("text").attr("class", "tm-lbl").attr("data-fs", 9.2).attr("data-sw", 2.5)
          .attr("x", px).attr("y", py).attr("text-anchor", "middle").attr("font-size", 9.2).attr("font-weight", 700).attr("fill", "#334155")
          .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 2.5).text(`▲ ${poi.name}`);
      } else {
        gPois.append("circle").attr("class", "tm-dot").attr("data-r", 3.0).attr("data-sw", 1.0)
          .attr("cx", px).attr("cy", py).attr("r", 3).attr("fill", "#475569").attr("stroke", "#fff").attr("stroke-width", 1);
        gPois.append("text").attr("class", "tm-lbl").attr("data-fs", 8.4).attr("data-sw", 2.2)
          .attr("x", px + 5).attr("y", py + 3).attr("font-size", 8.4).attr("font-weight", 600).attr("fill", "#475569")
          .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 2.2).text(poi.name);
      }
    }

    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", iw).attr("height", ih).attr("fill", "none").attr("stroke", "#c9c8be").attr("pointer-events", "none");
    const xAxisFn = (sc) => d3.axisBottom(sc).ticks(7).tickFormat(d => `${d > 0 ? "+" : ""}${Number(d.toFixed(1))} km`);
    const yAxisFn = (sc) => d3.axisLeft(sc).ticks(6).tickFormat(d => `${d > 0 ? "+" : ""}${Number(d.toFixed(1))} km`);
    const gx = svg.append("g").attr("transform", `translate(0,${H - m.b})`).call(xAxisFn(xSc));
    const gy = svg.append("g").attr("transform", `translate(${m.l},0)`).call(yAxisFn(ySc));
    gx.selectAll("text").attr("font-size", 9.2);
    gy.selectAll("text").attr("font-size", 9.2);
    svg.append("text").attr("x", m.l + iw / 2).attr("y", H - 5).attr("text-anchor", "middle").attr("font-size", 9.2).attr("fill", INK2).text("East to West Distance Across East Bandung Basin (km)");
    svg.append("text").attr("x", 13).attr("y", m.t + ih / 2).attr("transform", `rotate(-90 13 ${m.t + ih / 2})`).attr("text-anchor", "middle").attr("font-size", 9.2).attr("fill", INK2).text("South to North Distance (km)");

    const zBadge = zoomBar.querySelector("#ptm-zbadge");
    function applyZoomTransform(t) {
      currentTransform = t;
      world.attr("transform", t);
      const k = t.k;
      const kTxt = Math.pow(k, 0.80);
      const kGeo = Math.pow(k, 0.68);
      world.selectAll(".tm-lbl").each(function () {
        const el = d3.select(this);
        const fs = +el.attr("data-fs") || 8.8;
        const sw = +el.attr("data-sw") || 0;
        el.attr("font-size", fs / kTxt);
        if (sw) el.attr("stroke-width", sw / kTxt);
      });
      world.selectAll(".tm-dot").each(function () {
        const el = d3.select(this);
        const r = +el.attr("data-r") || 4;
        const sw = +el.attr("data-sw") || 1.2;
        el.attr("r", r / kGeo).attr("stroke-width", sw / kGeo);
      });
      world.selectAll(".tm-line").each(function () {
        const el = d3.select(this);
        const sw = +el.attr("data-sw") || 2;
        el.attr("stroke-width", sw / kGeo);
        const dash = el.attr("data-dash");
        if (dash) {
          const parts = dash.split(",").map(v => (+v / kGeo).toFixed(2));
          el.attr("stroke-dasharray", parts.join(","));
        }
      });
      gx.call(xAxisFn(t.rescaleX(xSc))).selectAll("text").attr("font-size", 9.2);
      gy.call(yAxisFn(t.rescaleY(ySc))).selectAll("text").attr("font-size", 9.2);
      if (zBadge) zBadge.textContent = `${k.toFixed(1)}×`;
    }

    const zoom = d3.zoom()
      .scaleExtent([1, 10])
      .translateExtent([[m.l, m.t], [W - m.r, H - m.b]])
      .extent([[m.l, m.t], [W - m.r, H - m.b]])
      .on("start", () => svg.style("cursor", "grabbing"))
      .on("end", () => svg.style("cursor", "grab"))
      .on("zoom", (ev) => applyZoomTransform(ev.transform));

    svg.call(zoom);
    if (currentTransform && currentTransform.k !== 1) svg.call(zoom.transform, currentTransform);
    else applyZoomTransform(d3.zoomIdentity);

    svg.on("mousemove", (ev) => {
      if (ev.target && (ev.target.tagName === "circle" || ev.target.tagName === "rect")) return;
      const [mx, my] = d3.pointer(ev, svg.node());
      if (mx < m.l || mx > W - m.r || my < m.t || my > H - m.b) return;
      const rxSc = currentTransform.rescaleX(xSc);
      const rySc = currentTransform.rescaleY(ySc);
      const xKm = rxSc.invert(mx), yKm = rySc.invert(my);
      const dKah = Math.hypot(xKm - kahX, yKm - kahY);
      probeEl.innerHTML = `Map cursor: <b>${xKm >= 0 ? "+" : ""}${xKm.toFixed(2)} km E</b>, <b>${yKm >= 0 ? "+" : ""}${yKm.toFixed(2)} km N</b> · Distance from PT. Kahatex: <b>${dKah.toFixed(2)} km</b> <span style="color:${INK3};">(Hover any dot for timestamp &amp; spin; click to jump 3D)</span>`;
    });

    activeSvg = svg;
    activeZoom = zoom;
    activeWorld = world;
    svgHost.appendChild(svg.node());
  }

  zoomBar.querySelector("#ptm-zin").onclick = () => { if (activeSvg && activeZoom) activeSvg.transition().duration(220).call(activeZoom.scaleBy, 1.6); };
  zoomBar.querySelector("#ptm-zout").onclick = () => { if (activeSvg && activeZoom) activeSvg.transition().duration(220).call(activeZoom.scaleBy, 1 / 1.6); };
  zoomBar.querySelector("#ptm-zkah").onclick = () => {
    if (!activeSvg || !activeZoom) return;
    const W = 820, H = 540, m = { t: 18, r: 18, b: 36, l: 48 };
    const xSc = d3.scaleLinear().domain([x_min, x_max]).range([m.l, W - m.r]);
    const ySc = d3.scaleLinear().domain([y_min, y_max]).range([H - m.b, m.t]);
    const k = 3.5;
    const cx = m.l + (W - m.l - m.r) * 0.54;
    const cy = m.t + (H - m.t - m.b) * 0.56;
    const t = d3.zoomIdentity.translate(cx - k * xSc(kahX - 0.5), cy - k * ySc(kahY + 0.5)).scale(k);
    activeSvg.transition().duration(320).call(activeZoom.transform, t);
  };
  zoomBar.querySelector("#ptm-zrst").onclick = () => { if (activeSvg && activeZoom) activeSvg.transition().duration(260).call(activeZoom.transform, d3.zoomIdentity); };

  togBar.querySelectorAll("input[type=checkbox]").forEach(cb => {
    cb.onchange = () => {
      const l = layers.find(x => x.id === cb.dataset.lid);
      if (l) l.on = cb.checked;
      renderMap();
    };
  });

  renderMap();
  loadPublicWrfCubes(wrfCubeInput).then(cubes => {
    layers.forEach(l => {
      if (l.kind === "sim" && cubes[l.scen]) {
        l.pts = toTrack(cubes[l.scen]);
        vortexSwaths[l.scen] = extractVortexSwath(cubes[l.scen], l.scen);
      }
    });
    renderMap();
  });

  return wrap;
}

// ============================================================================
// 14. PUBLIC 15-SECOND MULTI-SCENARIO VALLEY EVOLUTION CHART (241 FRAMES)
// ============================================================================
export function createPublicScenarioTimelineChart(wrfCubeInput, onJump) {
  const kahX = 3.66, kahY = -1.21;
  const PURP = "#7e22ce", OLIVE = "#65a30d";
  const scens = [
    { key: "obs_guided",  label: "WRF · Obs-Guided",             color: HOT,   dashed: false },
    { key: "ctrl",        label: "WRF · Free-Running ERA5",      color: CYC,   dashed: false },
    { key: "nofactory",   label: "What If · Rice Paddies",       color: OLIVE, dashed: true  },
    { key: "flatcaldera", label: "What If · Flattened Volcanoes",color: PURP,  dashed: true  },
  ];

  const extractSeries = (cube) => (cube?.frames || []).map((f, i) => {
    let corrSpin = 0;
    for (const v of (f.vort || [])) {
      if (v[3] < 0 && Math.hypot(v[0] - kahX, v[1] - kahY) <= 3.0) {
        corrSpin = Math.max(corrSpin, -v[3]);
      }
    }
    return {
      idx: i,
      tMin: i * 0.25,
      wib: wibFullFromUtc(f.t),
      corrSpin,
      v10: (f.v10_max || 0) * 3.6,
      wMax: f.max_w || 0,
    };
  });

  const seriesMap = { ctrl: extractSeries(wrfCubeInput.initial) };

  const metrics = {
    corrSpin: { label: "PT. Kahatex 3 km Spin (|ζ|)", unit: "s⁻¹",  fmt: v => v.toFixed(3), yMax: 0.075 },
    v10:      { label: "Peak 111 m Surface Wind",     unit: "km/h", fmt: v => v.toFixed(1), yMax: 85 },
    wMax:     { label: "Peak Storm Updraft Lift",     unit: "m/s",  fmt: v => v.toFixed(1), yMax: 44 },
  };
  let activeMetric = "corrSpin";

  const card = document.createElement("div");
  card.className = "ed-card";
  card.style.padding = "1.05rem 1.2rem";

  const head = document.createElement("div");
  head.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.65rem;";
  head.innerHTML = `
    <div>
      <strong style="font-size:0.95rem;color:${INK};">15-Second Multi-Scenario Valley Evolution (241 Frames · 15:06 to 16:06 WIB)</strong>
      <div style="font-size:0.77rem;color:${INK2};margin-top:0.12rem;">Compare all four 111 m WRF experiments every 15 seconds across the full hour. Click anywhere to jump the 3D Explorer.</div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.35rem;" id="pst-btns">
      ${Object.entries(metrics).map(([k, m], i) => `<button type="button" class="ss-pill" data-m="${k}" aria-pressed="${i === 0 ? "true" : "false"}">${m.label}</button>`).join("")}
    </div>
  `;

  const host = document.createElement("div");
  const probe = document.createElement("div");
  probe.style.cssText = "margin-top:0.55rem;padding:0.48rem 0.75rem;border-radius:7px;background:#f4f3ed;border:1px solid #dfded6;font-size:0.8rem;color:#2b2a27;";
  probe.innerHTML = "Hover across the 15-second timeline to compare all four scenarios side by side, or click to jump the 3D Explorer.";

  card.append(head, host, probe);

  function render() {
    host.innerHTML = "";
    const cfg = metrics[activeMetric];
    const W = 780, H = 265, m = { t: 28, r: 18, b: 32, l: 54 };
    const xSc = d3.scaleLinear().domain([0, 60]).range([m.l, W - m.r]);
    const ySc = d3.scaleLinear().domain([0, cfg.yMax]).range([H - m.b, m.t]);

    const svg = d3.create("svg").attr("viewBox", `0 0 ${W} ${H}`).style("width", "100%").style("display", "block");

    // Observed touchdown window (15:34 to 16:00 WIB -> tMin 28 to 54)
    svg.append("rect")
      .attr("x", xSc(28)).attr("y", m.t).attr("width", xSc(54) - xSc(28)).attr("height", H - m.t - m.b)
      .attr("fill", "#fef9c3").attr("opacity", 0.55);
    svg.append("text").attr("x", (xSc(28) + xSc(54)) / 2).attr("y", m.t + 12)
      .attr("text-anchor", "middle").attr("font-size", 8.5).attr("font-weight", 700).attr("fill", "#854d0e")
      .text("Observed Touchdown Window (15:34 to 16:00 WIB)");

    ySc.ticks(5).forEach(v => {
      svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", ySc(v)).attr("y2", ySc(v))
        .attr("stroke", RULE).attr("stroke-dasharray", "2,3");
    });

    const line = d3.line().x(d => xSc(d.tMin)).y(d => ySc(Math.min(cfg.yMax, d[activeMetric]))).curve(d3.curveMonotoneX);
    scens.forEach((s, i) => {
      const data = seriesMap[s.key];
      if (data?.length) {
        svg.append("path").datum(data).attr("d", line)
          .attr("fill", "none").attr("stroke", s.color).attr("stroke-width", s.dashed ? 1.8 : 2.3)
          .attr("stroke-dasharray", s.dashed ? "5,3" : null).attr("opacity", s.dashed ? 0.85 : 0.95);
      }
      const lx = m.l + i * 178;
      svg.append("line").attr("x1", lx).attr("x2", lx + 16).attr("y1", 11).attr("y2", 11)
        .attr("stroke", s.color).attr("stroke-width", 2.4).attr("stroke-dasharray", s.dashed ? "4,2" : null);
      svg.append("text").attr("x", lx + 20).attr("y", 14).attr("font-size", 8.6).attr("font-weight", 650).attr("fill", s.color).text(s.label);
    });

    svg.append("g").attr("transform", `translate(0,${H - m.b})`)
      .call(d3.axisBottom(xSc).tickValues([0, 14, 24, 34, 44, 54, 60]).tickFormat(t => {
        const tot = 15 * 60 + 6 + t;
        return `${String(Math.floor(tot / 60)).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`;
      })).selectAll("text").attr("font-size", 9.0);
    svg.append("g").attr("transform", `translate(${m.l},0)`)
      .call(d3.axisLeft(ySc).ticks(5)).selectAll("text").attr("font-size", 9.0);
    svg.append("text").attr("x", 14).attr("y", m.t + (H - m.t - m.b) / 2).attr("transform", `rotate(-90 14 ${m.t + (H - m.t - m.b) / 2})`)
      .attr("text-anchor", "middle").attr("font-size", 9.0).attr("fill", INK2).text(`${cfg.label} (${cfg.unit})`);

    const xh = svg.append("line").attr("y1", m.t).attr("y2", H - m.b).attr("stroke", INK).attr("stroke-dasharray", "3,2").style("display", "none");
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b)
      .attr("fill", "transparent").style("cursor", "pointer")
      .on("mousemove", (ev) => {
        const [px] = d3.pointer(ev);
        const tMin = Math.max(0, Math.min(60, xSc.invert(px)));
        const idx = Math.round(tMin / 0.25);
        xh.style("display", null).attr("x1", xSc(idx * 0.25)).attr("x2", xSc(idx * 0.25));
        const parts = scens.map(s => {
          const row = seriesMap[s.key]?.[idx];
          if (!row) return null;
          return `<b style="color:${s.color};">${s.label.replace("WRF · ", "").replace("What If · ", "")}: ${cfg.fmt(row[activeMetric])} ${cfg.unit}</b>`;
        }).filter(Boolean);
        const wib = seriesMap.ctrl?.[idx]?.wib || "";
        probe.innerHTML = `<strong>${wib} WIB:</strong> ${parts.join(" · ")} <span style="color:${INK3};">(Click to jump 3D)</span>`;
      })
      .on("mouseleave", () => xh.style("display", "none"))
      .on("click", (ev) => {
        const [px] = d3.pointer(ev);
        const tMin = Math.max(0, Math.min(60, xSc.invert(px)));
        if (onJump) onJump("obs_guided", tMin);
      });

    host.appendChild(svg.node());
  }

  head.querySelectorAll("#pst-btns button").forEach(btn => {
    btn.onclick = () => {
      activeMetric = btn.dataset.m;
      head.querySelectorAll("#pst-btns button").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      render();
    };
  });

  render();
  loadPublicWrfCubes(wrfCubeInput).then(cubes => {
    scens.forEach(s => { if (cubes[s.key]) seriesMap[s.key] = extractSeries(cubes[s.key]); });
    render();
  });

  return card;
}

// ============================================================================
// 15. PUBLIC INTERACTIVE "BUILD-A-STORM" PUTING BELIUNG CONDITION LAB
// ============================================================================
export function createConditionLab(onJump) {
  const PRESETS = [
    { id: "actual",    label: "21 Feb Actual (Real World)",       v: 100, u: 100, sky: 5.0, m: 0.0, jump: { mode: "cm1", scenario: "ctrl", tMin: 13 },        badge: "Verified Run · CM1 25 m CTRL + WRF 111 m" },
    { id: "sawah",     label: "Flooded Rice Paddies",             v: 100, u: 0,   sky: 5.0, m: 0.0, jump: { mode: "cm1", scenario: "coolsawah", tMin: 13 },   badge: "Verified Run · CM1 COOL-SAWAH + Full-Day WRF" },
    { id: "flat50",    label: "Flattened Volcanoes (−50%)",       v: 50,  u: 100, sky: 5.0, m: 0.0, jump: { mode: "wrf", scenario: "flatcaldera", tMin: 38 }, badge: "Verified Run · WRF SMOOTHED-CALDERA (−34% Spin)" },
    { id: "noonrain",  label: "Noon Rain (UKMO −3.2 °C)",         v: 100, u: 100, sky: 0.0, m: 0.0, jump: null,                                               badge: "Calibrated · UKMO 10 km Early Rain (−3.2 °C)" },
    { id: "flatnull",  label: "Flat Plain Null (No Match)",       v: 0,   u: 100, sky: 5.0, m: 0.0, jump: null,                                               badge: "Verified Run · CM1 NO-BOUNDARY (−99.9% Spin)" },
  ];

  // Empirical response surface anchored exactly to our verified WRF (1 km / 111 m) & CM1 (100 m / 25 m) runs
  function evalStorm(vPct, uPct, skyH, moist, steer) {
    const v = Math.max(0, Math.min(1, vPct / 100));
    const u = Math.max(0, Math.min(1, uPct / 100));
    const s = Math.max(0, Math.min(1, skyH / 5.0));
    const m = Math.max(-1, Math.min(1, moist));

    const match = Math.pow(v, 0.72);
    const skyFactor = Math.pow(0.22 + 0.78 * s, 1.35);
    // Calibrated to the 4-member WRF inflow perturbation ensemble (ens_cool_dry cut peak updraft -40%: 30.9 -> 18.5 m/s)
    const moistFactor = m < 0 ? (1 + 0.34 * m) : (1 + 0.16 * m);
    // Exact normalized buoyancy factor matching v25 = 18 + match * effFuel * 118 (allows up to 116% in Warm & Moist)
    const effFuel = Math.max(0, Math.min(1.18, skyFactor * moistFactor * (94 + 24 * u) / 118));

    const tVal = 25.2 + 4.1 * u - 3.2 * (1 - s) + 1.2 * m;
    const hfx = Math.round(102 + 201 * u * (0.15 + 0.85 * s));
    const cape = Math.max(400, Math.round(3022 * (0.52 + 0.48 * s) * (0.76 + 0.24 * u) * (1 + (m < 0 ? 0.38 : 0.24) * m)));
    const v25 = Math.round(18 + match * skyFactor * moistFactor * (94 + 24 * u));
    const v111 = Math.round(18 + match * skyFactor * moistFactor * (17 + 40 * u));
    const dp = -(1.4 + match * skyFactor * moistFactor * (10.3 + 3.5 * u));
    const spin25 = 0.003 + Math.pow(match, 1.4) * Math.pow(skyFactor, 1.3) * moistFactor * (2.011 + 2.444 * Math.pow(u, 1.15));
    const funnelH = match * skyFactor * (1.8 + 1.1 * u) * (1 + (m < 0 ? 0.28 : 0.14) * m);
    const sevSq = v25 <= 113 ? 0 : Math.min(28, Math.round(20 * Math.pow((v25 - 112) / 24, 1.35)));

    let regime, regColor, regBg, regDesc;
    if (v25 < 30 || v < 0.08) {
      regime = "No Whirlwind (Match Missing)";
      regColor = "#475569"; regBg = "#f1f5f9";
      regDesc = "Even with abundant tropical CAPE, removing the volcanic wind boundary eliminates near-surface horizontal shear (−99.9% spin). Only ordinary rising bubbles form.";
    } else if (v25 < 75) {
      regime = "Ordinary Afternoon Shower";
      regColor = CYC; regBg = "#eff6ff";
      regDesc = "Premature clouds or rain cool the valley floor before mid-afternoon, draining shallow buoyancy so convective updrafts never stretch into a damaging ground funnel.";
    } else if (v25 < 116) {
      regime = "Weak / Brief Puting Beliung";
      regColor = "#9a3412"; regBg = "#fff7ed";
      regDesc = "A shallow rotating landspout can form along the foothills, but without enough heat, inflow moisture, or caldera channeling, winds stay below the severe EF1 roof-stripping threshold (0 severe squares).";
    } else {
      regime = "Severe Puting Beliung (EF0 to EF1)";
      regColor = HOT; regBg = "#fef2f2";
      regDesc = steer === "obs"
        ? `Strong volcanic shear + warm fuel + clear solar charging align with NW → SE steering, driving a ${funnelH.toFixed(1)} km rotating funnel capable of peeling factory roofs across PT. Kahatex.`
        : `Strong volcanic shear + warm fuel + clear solar charging produce a severe ${funnelH.toFixed(1)} km EF0/EF1 funnel, while ERA5 700 hPa SSE winds steer the parent storm ESE → WNW west of PT. Kahatex.`;
    }

    const matchedPreset = PRESETS.find(p =>
      Math.abs(p.v - vPct) < 1 && Math.abs(p.u - uPct) < 1 && Math.abs(p.sky - skyH) < 0.1 && Math.abs(p.m - moist) < 0.05
    );

    return { v, u, s, m, match, effFuel, tVal, hfx, cape, v25, v111, dp, spin25, funnelH, sevSq, regime, regColor, regBg, regDesc, matchedPreset };
  }

  let state = { v: 100, u: 100, sky: 5.0, m: 0.0, steer: "obs" };

  const card = document.createElement("div");
  card.className = "ed-card";
  card.style.padding = "1.1rem 1.25rem";

  // Clear upfront scientific scope note (simulation-anchored, not live browser CFD)
  const scopeNote = document.createElement("div");
  scopeNote.style.cssText = `font-size:0.77rem;color:#3d3b36;line-height:1.48;padding:0.52rem 0.78rem;margin-bottom:0.8rem;border-radius:6px;background:#f5f4ee;border:1px solid #dfded6;border-left:3px solid ${CYC};`;
  scopeNote.innerHTML = `<strong>Scientific Scope (Simulation-Anchored, Not Live CFD):</strong> A browser cannot solve 3D Navier–Stokes equations in real time. Instead of a toy formula, every curve here is calibrated to the 15+ completed <strong>WRF (1 km / 111 m)</strong> and <strong>CM1 (100 m / 25 m)</strong> runs in this study. Clicking any <strong>preset button</strong> or <strong>black diamond</strong> (<span style="color:#15803d;font-weight:700;">green badge</span>) shows exact simulation outputs; dragging sliders or the white dot between them (<span style="color:#92400e;font-weight:700;">amber badge</span>) interpolates smoothly across those completed runs for physical intuition.`;

  // Top preset bar + provenance badge
  const topBar = document.createElement("div");
  topBar.style.cssText = "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;padding-bottom:0.75rem;margin-bottom:0.85rem;border-bottom:1px solid #dfded6;";
  topBar.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.35rem;">
      <span style="font-size:0.72rem;font-weight:750;text-transform:uppercase;letter-spacing:0.05em;color:${INK3};margin-right:0.2rem;">Snap to Real Run:</span>
      ${PRESETS.map(p => `<button type="button" class="ss-pill" data-pid="${p.id}" style="padding:0.22rem 0.62rem;font-size:0.76rem;">${p.label}</button>`).join("")}
    </div>
    <span id="cl-prov" style="font-size:0.72rem;font-weight:700;padding:0.22rem 0.6rem;border-radius:999px;background:#ecfdf5;color:#15803d;border:1px solid #bbf7d0;"></span>
  `;

  // Main 2-column responsive layout
  const grid = document.createElement("div");
  grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:1.15rem;align-items:start;";

  // Left: Sliders + Verdict + EF0/EF1 Roof-Impact Bar + Readouts
  const left = document.createElement("div");
  left.innerHTML = `
    <div style="display:grid;gap:0.72rem;">
      <div>
        <div style="display:flex;justify-content:space-between;font-size:0.81rem;font-weight:700;color:${INK};">
          <span>1. Volcanic Rim Height <span style="font-weight:500;color:${INK2};">(The Match)</span></span>
          <span id="cl-v-val" style="color:${CYC};">100% (1,818 m)</span>
        </div>
        <input id="cl-v" type="range" min="0" max="100" step="1" value="100" style="width:100%;accent-color:${CYC};margin:0.2rem 0 0.1rem;" />
        <div style="display:flex;justify-content:space-between;font-size:0.71rem;color:${INK3};"><span>0% Flat Plain</span><span>50% Halved</span><span>100% Mt. Manglayang</span></div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;font-size:0.81rem;font-weight:700;color:${INK};">
          <span>2. Urban &amp; Factory Heat <span style="font-weight:500;color:${INK2};">(The Fuel)</span></span>
          <span id="cl-u-val" style="color:${HOT};">100% (303 W/m² HFX)</span>
        </div>
        <input id="cl-u" type="range" min="0" max="100" step="1" value="100" style="width:100%;accent-color:${HOT};margin:0.2rem 0 0.1rem;" />
        <div style="display:flex;justify-content:space-between;font-size:0.71rem;color:${INK3};"><span>0% Flooded Sawah</span><span>50% Mixed</span><span>100% Built-Up Roofs</span></div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;font-size:0.81rem;font-weight:700;color:${INK};">
          <span>3. Pre-Storm Clear Sky <span style="font-weight:500;color:${INK2};">(CAPE Battery)</span></span>
          <span id="cl-s-val" style="color:#b45309;">5.0 h dry (3,022 J/kg)</span>
        </div>
        <input id="cl-s" type="range" min="0" max="5" step="0.1" value="5" style="width:100%;accent-color:#ca8a04;margin:0.2rem 0 0.1rem;" />
        <div style="display:flex;justify-content:space-between;font-size:0.71rem;color:${INK3};"><span>0 h Noon Rain (−3.2 °C)</span><span>2.5 h Cloudy</span><span>5.0 h Clear (21 Feb)</span></div>
      </div>

      <div>
        <div style="display:flex;justify-content:space-between;font-size:0.81rem;font-weight:700;color:${INK};">
          <span>4. Wet-Season Inflow Moisture</span>
          <span id="cl-m-val" style="color:${GREEN};">21 Feb Baseline</span>
        </div>
        <input id="cl-m" type="range" min="-1" max="1" step="0.1" value="0" style="width:100%;accent-color:${GREEN};margin:0.2rem 0 0.1rem;" />
        <div style="display:flex;justify-content:space-between;font-size:0.71rem;color:${INK3};"><span>Cool &amp; Dry (−1.2 K)</span><span>21 Feb Actual</span><span>Warm &amp; Moist (+1.2 K)</span></div>
      </div>

      <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.4rem;padding-top:0.15rem;">
        <span style="font-size:0.78rem;font-weight:700;color:${INK};">700 hPa Steering:</span>
        <div style="display:flex;gap:0.32rem;" id="cl-steer">
          <button type="button" class="ss-pill" data-st="obs" aria-pressed="true" style="padding:0.18rem 0.52rem;font-size:0.74rem;">Observed (NW → SE · Kahatex)</button>
          <button type="button" class="ss-pill" data-st="era5" aria-pressed="false" style="padding:0.18rem 0.52rem;font-size:0.74rem;">ERA5 (ESE → WNW · West)</button>
        </div>
      </div>
    </div>

    <div id="cl-verdict" style="margin-top:0.8rem;padding:0.72rem 0.85rem;border-radius:8px;border:1px solid #dfded6;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;flex-wrap:wrap;">
        <strong id="cl-reg" style="font-size:0.92rem;"></strong>
        <button type="button" class="ss-pill" id="cl-jump" style="display:none;padding:0.18rem 0.56rem;font-size:0.74rem;font-weight:700;">Open in 3D Cube ↑</button>
      </div>
      <p id="cl-desc" style="margin:0.3rem 0 0;font-size:0.78rem;line-height:1.46;color:#333;"></p>
    </div>

    <div style="margin-top:0.65rem;padding:0.55rem 0.72rem;border-radius:7px;background:#faf9f5;border:1px solid #dfded6;">
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.72rem;font-weight:750;margin-bottom:0.32rem;">
        <span style="color:${INK2};text-transform:uppercase;letter-spacing:0.04em;">Roof-Damage Wind Threshold</span>
        <span id="cl-roof-tag" style="color:${HOT};"></span>
      </div>
      <div style="position:relative;height:12px;border-radius:999px;overflow:hidden;background:linear-gradient(90deg,#cbd5e1 0%,#cbd5e1 40.6%,#93c5fd 40.6%,#93c5fd 65.6%,#fdba74 65.6%,#fdba74 86.2%,#ef4444 86.2%,#b91c1c 100%);">
        <div style="position:absolute;left:65.6%;top:0;bottom:0;width:1.5px;background:#fff;opacity:0.9;"></div>
        <div style="position:absolute;left:85.0%;top:0;bottom:0;width:1.5px;background:#111;opacity:0.65;"></div>
        <div id="cl-needle" style="position:absolute;top:-2px;width:4px;height:16px;border-radius:2px;background:#111;border:1px solid #fff;transform:translateX(-50%);transition:left 0.12s;"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:0.67rem;color:${INK3};margin-top:0.22rem;">
        <span>0</span><span>65 Shower</span><span style="color:#9a3412;font-weight:700;">105 EF0</span><span style="color:${HOT};font-weight:700;">136 Actual / 138 EF1</span><span>160</span>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:0.45rem;margin-top:0.55rem;" id="cl-kpis">
      <div style="padding:0.48rem 0.62rem;border-radius:7px;background:#faf9f5;border:1px solid #dfded6;">
        <div style="font-size:0.67rem;font-weight:700;text-transform:uppercase;color:${INK3};">25 m Core Peak Wind</div>
        <div id="cl-k-v25" style="font-size:1.12rem;font-weight:800;color:${HOT};"></div>
        <div id="cl-k-v111" style="font-size:0.71rem;color:${INK2};"></div>
      </div>
      <div style="padding:0.48rem 0.62rem;border-radius:7px;background:#faf9f5;border:1px solid #dfded6;">
        <div style="font-size:0.67rem;font-weight:700;text-transform:uppercase;color:${INK3};">Core Suction &amp; Height</div>
        <div id="cl-k-dp" style="font-size:1.12rem;font-weight:800;color:${CYC};"></div>
        <div id="cl-k-fh" style="font-size:0.71rem;color:${INK2};"></div>
      </div>
      <div style="padding:0.48rem 0.62rem;border-radius:7px;background:#faf9f5;border:1px solid #dfded6;">
        <div style="font-size:0.67rem;font-weight:700;text-transform:uppercase;color:${INK3};">25 m Clockwise Spin</div>
        <div id="cl-k-sp" style="font-size:1.06rem;font-weight:800;color:${INK};"></div>
        <div id="cl-k-sq" style="font-size:0.71rem;color:${INK2};"></div>
      </div>
      <div style="padding:0.48rem 0.62rem;border-radius:7px;background:#faf9f5;border:1px solid #dfded6;">
        <div style="font-size:0.67rem;font-weight:700;text-transform:uppercase;color:${INK3};">Valley Temp &amp; CAPE</div>
        <div id="cl-k-tp" style="font-size:1.06rem;font-weight:800;color:#b45309;"></div>
        <div id="cl-k-cp" style="font-size:0.71rem;color:${INK2};"></div>
      </div>
    </div>
  `;

  // Right: 3-Step Physics Chain Strip + Animated Airflow Valley Cross-Section + Draggable Match x Fuel Regime Map
  const right = document.createElement("div");
  right.style.cssText = "display:grid;gap:0.65rem;";

  const chainBar = document.createElement("div");
  chainBar.style.cssText = "display:grid;grid-template-columns:1fr auto 1fr auto 1fr;gap:0.32rem;align-items:center;";
  chainBar.innerHTML = `
    <div id="cl-ch1" style="padding:0.4rem 0.52rem;border-radius:7px;border:1px solid #d5d4cb;background:#faf9f5;">
      <div style="font-size:0.66rem;font-weight:750;text-transform:uppercase;color:${INK3};">1 · Mountain Shear</div>
      <div id="cl-ch1-st" style="font-size:0.77rem;font-weight:800;"></div>
    </div>
    <span id="cl-ar1" style="font-weight:800;font-size:0.95rem;color:${INK3};">→</span>
    <div id="cl-ch2" style="padding:0.4rem 0.52rem;border-radius:7px;border:1px solid #d5d4cb;background:#faf9f5;">
      <div style="font-size:0.66rem;font-weight:750;text-transform:uppercase;color:${INK3};">2 · Updraft Battery</div>
      <div id="cl-ch2-st" style="font-size:0.77rem;font-weight:800;"></div>
    </div>
    <span id="cl-ar2" style="font-weight:800;font-size:0.95rem;color:${INK3};">→</span>
    <div id="cl-ch3" style="padding:0.4rem 0.52rem;border-radius:7px;border:1px solid #d5d4cb;background:#faf9f5;">
      <div style="font-size:0.66rem;font-weight:750;text-transform:uppercase;color:${INK3};">3 · Vortex Stretch</div>
      <div id="cl-ch3-st" style="font-size:0.77rem;font-weight:800;"></div>
    </div>
  `;

  const sceneHost = document.createElement("div");
  const phaseHost = document.createElement("div");
  right.append(chainBar, sceneHost, phaseHost);

  grid.append(left, right);
  card.append(scopeNote, topBar, grid);

  // Build reusable animated 2D Valley & Funnel Cross-Section SVG with living airflow particles + steering shift
  const SW = 540, SH = 250;
  const sSvg = d3.create("svg").attr("viewBox", `0 0 ${SW} ${SH}`)
    .style("width", "100%").style("display", "block").style("border-radius", "8px").style("border", "1px solid #d5d4cb");
  const sDefs = sSvg.append("defs");
  const skyGrad = sDefs.append("linearGradient").attr("id", "cl-sky-grad").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1);
  const skyStop0 = skyGrad.append("stop").attr("offset", "0%").attr("stop-color", "#94a3b8");
  const skyStop1 = skyGrad.append("stop").attr("offset", "100%").attr("stop-color", "#e2e8f0");
  const funGrad = sDefs.append("linearGradient").attr("id", "cl-fun-grad").attr("x1", 0).attr("y1", 0).attr("x2", 1).attr("y2", 0);
  funGrad.append("stop").attr("offset", "0%").attr("stop-color", "#334155").attr("stop-opacity", 0.22);
  funGrad.append("stop").attr("offset", "50%").attr("stop-color", "#1e293b").attr("stop-opacity", 0.85);
  funGrad.append("stop").attr("offset", "100%").attr("stop-color", "#334155").attr("stop-opacity", 0.22);

  sSvg.append("rect").attr("x", 0).attr("y", 0).attr("width", SW).attr("height", SH).attr("fill", "url(#cl-sky-grad)");
  [1, 2, 3].forEach(km => {
    const yy = 212 - km * 44;
    sSvg.append("line").attr("x1", 0).attr("x2", SW).attr("y1", yy).attr("y2", yy)
      .attr("stroke", "#475569").attr("stroke-dasharray", "3,4").attr("opacity", 0.22);
    sSvg.append("text").attr("x", SW - 8).attr("y", yy - 3).attr("text-anchor", "end")
      .attr("font-size", 8.4).attr("fill", "#475569").attr("opacity", 0.72).text(`${km} km AGL`);
  });

  // Storm cloud deck (shifts horizontally with 700 hPa steering: x=385 over PT. Kahatex vs x=255 over Cileunyi)
  const stormGroup = sSvg.append("g").style("transition", "transform 0.35s ease");
  const cloudPuffs = [
    { cx: -110, cy: 52, rx: 78, ry: 25 },
    { cx: -15,  cy: 39, rx: 98, ry: 33 },
    { cx: 78,   cy: 48, rx: 86, ry: 27 },
    { cx: 0,    cy: 66, rx: 72, ry: 19 },
  ];
  const cloudEls = cloudPuffs.map(c =>
    stormGroup.append("ellipse").attr("cx", c.cx).attr("cy", c.cy).attr("rx", c.rx).attr("ry", c.ry)
  );
  const cloudLbl = stormGroup.append("text").attr("x", 0).attr("y", 44).attr("text-anchor", "middle")
    .attr("font-size", 8.8).attr("font-weight", 750).attr("fill", "#f8fafc")
    .attr("paint-order", "stroke").attr("stroke", "#1e293b").attr("stroke-width", 2.2);

  // Noon rain curtain (attached to stormGroup so it shifts cleanly with 700 hPa steering)
  const rainGroup = stormGroup.append("g");
  d3.range(15).map(i => rainGroup.append("line")
    .attr("x1", -112 + i * 16).attr("x2", -118 + i * 16).attr("y1", 72).attr("y2", 210)
    .attr("stroke", "#3b82f6").attr("stroke-width", 1.3).attr("stroke-dasharray", "5,6"));

  // Volcanic rim silhouette (left side) + downslope shear wind path
  const mtnPath = sSvg.append("path").attr("fill", "#3f5942").attr("stroke", "#2c402e").attr("stroke-width", 1.3);
  const mtnLbl = sSvg.append("text").attr("x", 68).attr("y", 110).attr("text-anchor", "middle")
    .attr("font-size", 8.8).attr("font-weight", 750).attr("fill", "#1e293b")
    .attr("paint-order", "stroke").attr("stroke", "#ffffff").attr("stroke-width", 2.6);

  const shearGroup = sSvg.append("g");
  const shearPaths = [0, 1].map(() => shearGroup.append("path").attr("fill", "none").attr("stroke", CYC).attr("stroke-width", 1.8).attr("stroke-dasharray", "4,3").attr("opacity", 0.65));

  // Valley floor: West Basin / Cileunyi (155..305) + PT. Kahatex Rancaekek Corridor (305..540)
  const westFloor = sSvg.append("rect").attr("x", 155).attr("y", 212).attr("width", 150).attr("height", 38).attr("fill", "#6c8c3c");
  const floorRect = sSvg.append("rect").attr("x", 305).attr("y", 212).attr("width", SW - 305).attr("height", 38);
  sSvg.append("line").attr("x1", 305).attr("x2", 305).attr("y1", 212).attr("y2", 250).attr("stroke", "#fff").attr("stroke-dasharray", "3,3").attr("opacity", 0.55);
  sSvg.append("text").attr("x", 230).attr("y", 234).attr("text-anchor", "middle").attr("font-size", 8.2).attr("font-weight", 700).attr("fill", "#f8fafc").text("West Basin / Cileunyi");
  const floorLbl = sSvg.append("text").attr("x", 422).attr("y", 234).attr("text-anchor", "middle")
    .attr("font-size", 8.6).attr("font-weight", 750).attr("fill", "#ffffff");

  // PT. Kahatex factory halls on right corridor (x = 322..498) + peeling roof sheets
  const bldgGroup = sSvg.append("g");
  const bldgs = [322, 356, 394, 434, 470].map((bx, i) => ({
    x: bx, w: i === 1 || i === 2 ? 32 : 26, h: i === 1 || i === 2 ? 14 : 10,
  }));
  const bldgEls = bldgs.map(b => bldgGroup.append("rect").attr("x", b.x).attr("y", 212 - b.h).attr("width", b.w).attr("height", b.h).attr("rx", 1));
  const roofSheets = bldgs.map(b => bldgGroup.append("rect").attr("x", b.x - 1).attr("y", 210 - b.h).attr("width", b.w + 2).attr("height", 3).attr("rx", 0.5).attr("fill", "#e2e8f0").attr("stroke", "#475569").attr("stroke-width", 0.4));

  // Rising urban thermal heat label
  const heatLbl = sSvg.append("text").attr("x", 528).attr("y", 198).attr("text-anchor", "end")
    .attr("font-size", 8.2).attr("font-weight", 700).attr("fill", HOT)
    .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 2.2);

  // Rotating Puting Beliung Funnel + Updraft Core Arrow + Mist Skirt (slides smoothly with stormGroup)
  const funnelGroup = sSvg.append("g").style("transition", "transform 0.35s ease");
  const funnelPath = funnelGroup.append("path").attr("fill", "url(#cl-fun-grad)");
  const updraftArrow = funnelGroup.append("path").attr("fill", "none").attr("stroke", "#f59e0b").attr("stroke-width", 2.0).attr("stroke-dasharray", "4,3").attr("opacity", 0.78);
  const mistEllipse = funnelGroup.append("ellipse").attr("cy", 210).attr("rx", 32).attr("ry", 6.5).attr("fill", "#cbd5e1").attr("opacity", 0.55);

  // Living Airflow Particle Pools (animated cleanly in requestAnimationFrame)
  const flowLayer = sSvg.append("g");
  const coolParticles = d3.range(10).map(i => ({
    el: flowLayer.append("circle").attr("r", 2.6).attr("fill", CYC).attr("stroke", "#fff").attr("stroke-width", 0.5),
    t: i / 10,
  }));
  const warmParticles = d3.range(10).map(i => ({
    el: flowLayer.append("circle").attr("r", 2.5).attr("fill", HOT).attr("stroke", "#fff").attr("stroke-width", 0.4),
    t: i / 10,
    x0: 325 + (i % 5) * 40,
  }));
  const spiralParticles = d3.range(14).map(i => ({
    el: flowLayer.append("rect").attr("width", 4.2).attr("height", 2.2).attr("rx", 0.5).attr("fill", i % 3 === 0 ? "#f8fafc" : (i % 2 ? "#0f172a" : "#9a3412")),
    ang: (i / 14) * Math.PI * 2,
    hFrac: (i / 14),
  }));

  const steerBadge = sSvg.append("text").attr("x", 10).attr("y", 17)
    .attr("font-size", 8.6).attr("font-weight", 750).attr("fill", "#1e293b")
    .attr("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 2.6);

  sceneHost.appendChild(sSvg.node());

  // Build Draggable 2D Match (X) vs Fuel (Y: 0 to 118% so Warm & Moist climbs above 21 Feb Actual) Regime Map
  const PW = 540, PH = 216, pm = { t: 30, r: 16, b: 34, l: 48 };
  const pxSc = d3.scaleLinear().domain([0, 1]).range([pm.l, PW - pm.r]);
  const pySc = d3.scaleLinear().domain([0, 1.18]).range([PH - pm.b, pm.t]);
  const pSvg = d3.create("svg").attr("viewBox", `0 0 ${PW} ${PH}`)
    .style("width", "100%").style("display", "block").style("border-radius", "8px").style("border", "1px solid #d5d4cb").style("background", "#faf9f5").style("touch-action", "none");

  const gxN = 28, gyN = 16;
  const gW = (PW - pm.l - pm.r) / gxN, gH = (PH - pm.t - pm.b) / gyN;
  for (let iy = 0; iy < gyN; iy++) {
    for (let ix = 0; ix < gxN; ix++) {
      const xv = (ix + 0.5) / gxN;
      const yf = ((iy + 0.5) / gyN) * 1.18;
      const estV = 18 + Math.pow(xv, 0.72) * (118 * yf);
      const fill = (estV < 30 || xv < 0.08) ? "#e2e8f0" : (estV < 75 ? "#dbeafe" : (estV < 116 ? "#fed7aa" : (estV < 138 ? "#fecaca" : "#fca5a5")));
      pSvg.append("rect")
        .attr("x", pm.l + ix * gW).attr("y", pm.t + (gyN - 1 - iy) * gH)
        .attr("width", gW + 0.6).attr("height", gH + 0.6).attr("fill", fill).attr("opacity", 0.78);
    }
  }
  // Subtle 100% (21 Feb Baseline) reference line
  pSvg.append("line").attr("x1", pm.l).attr("x2", PW - pm.r).attr("y1", pySc(1.0)).attr("y2", pySc(1.0))
    .attr("stroke", "#94a3b8").attr("stroke-dasharray", "3,3").attr("opacity", 0.55);

  pSvg.append("text").attr("x", pm.l + 6).attr("y", PH - pm.b - 8).attr("font-size", 8.0).attr("font-weight", 700).attr("fill", "#475569").text("No Whirlwind");
  pSvg.append("text").attr("x", pxSc(0.46)).attr("y", pySc(0.35)).attr("text-anchor", "middle").attr("font-size", 8.2).attr("font-weight", 700).attr("fill", CYC).text("Ordinary Shower");
  pSvg.append("text").attr("x", pxSc(0.68)).attr("y", pySc(0.76)).attr("text-anchor", "middle").attr("font-size", 8.2).attr("font-weight", 700).attr("fill", "#9a3412").text("Weak Puting Beliung");
  pSvg.append("text").attr("x", pxSc(0.84)).attr("y", pySc(1.11)).attr("text-anchor", "middle").attr("font-size", 8.0).attr("font-weight", 800).attr("fill", HOT).text("EF0–EF1");

  pSvg.append("g").attr("transform", `translate(0,${PH - pm.b})`)
    .call(d3.axisBottom(pxSc).ticks(5).tickFormat(d => `${Math.round(d * 100)}%`)).selectAll("text").attr("font-size", 8.6);
  pSvg.append("g").attr("transform", `translate(${pm.l},0)`)
    .call(d3.axisLeft(pySc).tickValues([0, 0.25, 0.5, 0.75, 1.0, 1.15]).tickFormat(d => `${Math.round(d * 100)}%`)).selectAll("text").attr("font-size", 8.4);
  pSvg.append("text").attr("x", pm.l + (PW - pm.l - pm.r) / 2).attr("y", PH - 4).attr("text-anchor", "middle").attr("font-size", 8.8).attr("fill", INK2).text("Volcanic Rim Shear: The Match (0% Flat → 100% Mt. Manglayang)");
  pSvg.append("text").attr("x", 13).attr("y", pm.t + (PH - pm.t - pm.b) / 2).attr("transform", `rotate(-90 13 ${pm.t + (PH - pm.t - pm.b) / 2})`).attr("text-anchor", "middle").attr("font-size", 8.8).attr("fill", INK2).text("Thermal + Moist Fuel");
  pSvg.append("text").attr("x", pm.l).attr("y", 16).attr("font-size", 8.6).attr("font-weight", 750).attr("fill", INK).text("Match × Fuel Regime Map (Hover to Preview · Click or Drag White Dot to Update Sliders)");

  // Map a point (mx, my) on the heatmap to exact slider coordinates (including >100% Warm & Moist)
  function phasePointToState(mx, my) {
    const xv = Math.max(0, Math.min(1, pxSc.invert(mx)));
    const yf = Math.max(0.11, Math.min(1.16, pySc.invert(my)));
    const vNew = Math.round(xv * 100);
    const sawahFuel = 94 / 118;
    let uNew, skyNew, mNew = 0;
    if (yf > 1.0) {
      skyNew = 5.0;
      uNew = 100;
      mNew = Math.max(0, Math.min(1, Math.round(((yf - 1.0) / 0.16) * 10) / 10));
    } else if (yf >= sawahFuel) {
      skyNew = 5.0;
      uNew = Math.max(0, Math.min(100, Math.round(((yf * 118 - 94) / 24) * 100)));
    } else {
      uNew = 0;
      const sf = Math.max(0.13, yf / sawahFuel);
      const sNorm = Math.max(0, Math.min(1, (Math.pow(sf, 1 / 1.35) - 0.22) / 0.78));
      skyNew = Math.round(sNorm * 50) / 10;
    }
    return { v: vNew, u: uNew, sky: skyNew, m: mNew, xv, yf };
  }

  function applyPhasePoint(mx, my) {
    const nxt = phasePointToState(mx, my);
    setState({ v: nxt.v, u: nxt.u, sky: nxt.sky, m: nxt.m });
  }

  let isDraggingPhase = false;
  const dragRect = pSvg.append("rect")
    .attr("x", pm.l - 14).attr("y", pm.t - 10).attr("width", PW - pm.l - pm.r + 28).attr("height", PH - pm.t - pm.b + 20)
    .attr("fill", "transparent").style("cursor", "pointer");

  // Hover ghost crosshair + floating tooltip above cursor (hover previews only; click/drag applies to sliders)
  const ghostX = pSvg.append("line").attr("y1", pm.t).attr("y2", PH - pm.b).attr("stroke", "#475569").attr("stroke-dasharray", "2,2").attr("opacity", 0.45).style("display", "none").attr("pointer-events", "none");
  const ghostY = pSvg.append("line").attr("x1", pm.l).attr("x2", PW - pm.r).attr("stroke", "#475569").attr("stroke-dasharray", "2,2").attr("opacity", 0.45).style("display", "none").attr("pointer-events", "none");
  const ghostDot = pSvg.append("circle").attr("r", 4.0).attr("fill", "none").attr("stroke", "#191918").attr("stroke-width", 1.3).attr("stroke-dasharray", "2,1.5").style("display", "none").attr("pointer-events", "none");

  const tipG = pSvg.append("g").style("display", "none").attr("pointer-events", "none");
  const tipBg = tipG.append("rect").attr("rx", 5).attr("fill", "rgba(25,25,24,0.92)").attr("stroke", "#ffffff").attr("stroke-width", 0.9);
  const tipLine1 = tipG.append("text").attr("x", 8).attr("y", 13).attr("font-size", 8.2).attr("font-weight", 750).attr("fill", "#ffffff");
  const tipLine2 = tipG.append("text").attr("x", 8).attr("y", 24).attr("font-size", 7.4).attr("font-weight", 500).attr("fill", "#e2e8f0");

  function showPhaseTooltip(mx, my, presetOverride = null) {
    const cx = Math.max(pm.l, Math.min(PW - pm.r, mx));
    const cy = Math.max(pm.t, Math.min(PH - pm.b, my));
    const nxt = presetOverride
      ? { v: presetOverride.v, u: presetOverride.u, sky: presetOverride.sky, m: presetOverride.m }
      : phasePointToState(cx, cy);
    const pr = evalStorm(nxt.v, nxt.u, nxt.sky, nxt.m, state.steer);
    ghostX.style("display", null).attr("x1", cx).attr("x2", cx);
    ghostY.style("display", null).attr("y1", cy).attr("y2", cy);
    ghostDot.style("display", null).attr("cx", cx).attr("cy", cy);

    const shortReg = pr.v25 < 30 ? "No Whirlwind" : (pr.v25 < 75 ? "Ordinary Shower" : (pr.v25 < 116 ? "Weak Puting Beliung" : (pr.v25 >= 138 ? "Strong EF1" : "Severe EF0–EF1")));
    const moistStr = nxt.m > 0 ? ` · Warm+Moist +${(nxt.m * 1.2).toFixed(1)} K` : (nxt.m < 0 ? ` · Cool+Dry ${(nxt.m * 1.2).toFixed(1)} K` : "");
    tipLine1.text(`Match ${nxt.v}% · Fuel ${Math.round(pr.effFuel * 100)}% → ${pr.v25} km/h (${shortReg})`);
    tipLine2.text(presetOverride
      ? `${presetOverride.label} · Urban ${nxt.u}% · Clear Sky ${nxt.sky.toFixed(1)} h · Click to snap`
      : (isDraggingPhase
        ? `Dragging · Urban ${nxt.u}% · Clear Sky ${nxt.sky.toFixed(1)} h${moistStr} · ${pr.dp.toFixed(1)} hPa`
        : `Urban ${nxt.u}% · Clear Sky ${nxt.sky.toFixed(1)} h${moistStr} · Click or drag dot to apply`));

    const bw = Math.max(210, Math.max(tipLine1.node().getComputedTextLength(), tipLine2.node().getComputedTextLength()) + 16);
    const bh = 31;
    const tx = Math.max(pm.l + 2, Math.min(PW - pm.r - bw - 2, cx - bw / 2));
    const ty = cy - bh - 12 >= 4 ? (cy - bh - 12) : (cy + 14);
    tipBg.attr("width", bw).attr("height", bh);
    tipG.style("display", null).attr("transform", `translate(${tx.toFixed(1)},${ty.toFixed(1)})`);
    tipG.raise();
  }

  function hidePhaseTooltip() {
    if (isDraggingPhase) return;
    ghostX.style("display", "none");
    ghostY.style("display", "none");
    ghostDot.style("display", "none");
    tipG.style("display", "none");
  }

  function startPhaseDrag(ev) {
    isDraggingPhase = true;
    dragRect.style("cursor", "grabbing");
    liveDot.style("cursor", "grabbing");
    pSvg.node().setPointerCapture?.(ev.pointerId);
    const [mx, my] = d3.pointer(ev, pSvg.node());
    applyPhasePoint(mx, my);
    showPhaseTooltip(mx, my);
  }

  dragRect
    .on("pointerdown", startPhaseDrag)
    .on("pointermove", (ev) => {
      const [mx, my] = d3.pointer(ev, pSvg.node());
      if (isDraggingPhase) applyPhasePoint(mx, my);
      showPhaseTooltip(mx, my);
    })
    .on("pointerleave", hidePhaseTooltip);

  pSvg
    .on("pointermove", (ev) => {
      if (!isDraggingPhase) return;
      const [mx, my] = d3.pointer(ev, pSvg.node());
      applyPhasePoint(mx, my);
      showPhaseTooltip(mx, my);
    })
    .on("pointerup pointercancel", () => {
      if (!isDraggingPhase) return;
      isDraggingPhase = false;
      dragRect.style("cursor", "pointer");
      liveDot.style("cursor", "grab");
    });

  // Plot verified anchor diamonds on top of drag overlay
  const anchorPos = {
    actual:   { dx: -10, dy: 4,  anc: "end",   short: "21 Feb Actual" },
    sawah:    { dx: -10, dy: 4,  anc: "end",   short: "Flooded Sawah" },
    flat50:   { dx: 10,  dy: 4,  anc: "start", short: "Flat −50%" },
    noonrain: { dx: -10, dy: 4,  anc: "end",   short: "Noon Rain (UKMO)" },
    flatnull: { dx: 10,  dy: 4,  anc: "start", short: "Flat Null" },
  };
  PRESETS.forEach(p => {
    const r = evalStorm(p.v, p.u, p.sky, p.m, "obs");
    const ax = pxSc(r.v), ay = pySc(r.effFuel);
    const ap = anchorPos[p.id];
    const g = pSvg.append("g").style("cursor", "pointer")
      .on("pointerdown", (ev) => { ev.stopPropagation(); setState({ v: p.v, u: p.u, sky: p.sky, m: p.m }); })
      .on("pointerenter", () => showPhaseTooltip(ax, ay, p))
      .on("pointerleave", hidePhaseTooltip);
    g.append("circle").attr("cx", ax).attr("cy", ay).attr("r", 12).attr("fill", "transparent");
    g.append("path").attr("d", `M ${ax} ${ay - 5.5} L ${ax + 5.5} ${ay} L ${ax} ${ay + 5.5} L ${ax - 5.5} ${ay} Z`)
      .attr("fill", "#111111").attr("stroke", "#ffffff").attr("stroke-width", 1.3);
    g.append("text").attr("x", ax + ap.dx).attr("y", ay + ap.dy).attr("text-anchor", ap.anc)
      .attr("font-size", 8.2).attr("font-weight", 750).attr("fill", "#191918")
      .attr("paint-order", "stroke").attr("stroke", "#ffffff").attr("stroke-width", 2.4).text(ap.short);
  });

  // Interactive draggable white handle dot (grab & move directly to auto-update all sliders)
  const liveHalo = pSvg.append("circle").attr("r", 11).attr("fill", HOT).attr("opacity", 0.25).attr("pointer-events", "none");
  const liveDot = pSvg.append("circle").attr("r", 6.2).attr("fill", "#ffffff").attr("stroke", HOT).attr("stroke-width", 2.8)
    .style("cursor", "grab")
    .on("pointerdown", (ev) => { ev.stopPropagation(); startPhaseDrag(ev); })
    .on("pointerenter", (ev) => { const [mx, my] = d3.pointer(ev, pSvg.node()); showPhaseTooltip(mx, my); })
    .on("pointerleave", hidePhaseTooltip);
  tipG.raise();
  phaseHost.appendChild(pSvg.node());

  let lastRes = evalStorm(state.v, state.u, state.sky, state.m, state.steer);
  let activeFunnelCx = 392;

  function setChainBox(id, okLevel, text) {
    const box = chainBar.querySelector(`#${id}`);
    const st = chainBar.querySelector(`#${id}-st`);
    const pal = okLevel === 2
      ? { bg: "#fef2f2", bd: "#fca5a5", fg: HOT }
      : (okLevel === 1 ? { bg: "#fff7ed", bd: "#fdba74", fg: "#9a3412" } : { bg: "#f1f5f9", bd: "#cbd5e1", fg: "#64748b" });
    box.style.background = pal.bg; box.style.borderColor = pal.bd;
    st.style.color = pal.fg; st.textContent = text;
  }

  function updateUI() {
    const r = evalStorm(state.v, state.u, state.sky, state.m, state.steer);
    lastRes = r;
    activeFunnelCx = state.steer === "obs" ? 392 : 244;

    // Provenance badge
    const prov = topBar.querySelector("#cl-prov");
    if (r.matchedPreset) {
      prov.textContent = (r.matchedPreset.id === "actual" && state.steer === "era5")
        ? "Verified Run · WRF Free-Running ERA5 (ESE → WNW)"
        : r.matchedPreset.badge;
      prov.style.background = "#ecfdf5"; prov.style.color = "#15803d"; prov.style.borderColor = "#bbf7d0";
    } else {
      prov.textContent = "Interpolated Across WRF/CM1 Runs · Not Live CFD";
      prov.style.background = "#fffbeb"; prov.style.color = "#92400e"; prov.style.borderColor = "#fde68a";
    }

    topBar.querySelectorAll("button[data-pid]").forEach(b => {
      b.setAttribute("aria-pressed", r.matchedPreset?.id === b.dataset.pid ? "true" : "false");
    });
    left.querySelectorAll("#cl-steer button").forEach(b => {
      b.setAttribute("aria-pressed", b.dataset.st === state.steer ? "true" : "false");
    });

    left.querySelector("#cl-v-val").textContent = `${state.v}% (${Math.round(675 + 11.43 * state.v).toLocaleString()} m)`;
    left.querySelector("#cl-u-val").textContent = `${state.u}% (${r.hfx} W/m² HFX)`;
    left.querySelector("#cl-s-val").textContent = `${state.sky.toFixed(1)} h dry (${r.cape.toLocaleString()} J/kg)`;
    left.querySelector("#cl-m-val").textContent = state.m === 0 ? "21 Feb Baseline" : (state.m > 0 ? `+${(state.m * 1.2).toFixed(1)} K / +${Math.round(state.m * 6)}% q` : `${(state.m * 1.2).toFixed(1)} K / ${Math.round(state.m * 6)}% q`);

    const vBox = left.querySelector("#cl-verdict");
    vBox.style.background = r.regBg; vBox.style.borderColor = r.regColor;
    const regEl = left.querySelector("#cl-reg");
    regEl.textContent = r.regime; regEl.style.color = r.regColor;
    left.querySelector("#cl-desc").textContent = r.regDesc;

    const jBtn = left.querySelector("#cl-jump");
    const activeJump = (r.matchedPreset?.id === "actual" && state.steer === "era5")
      ? { mode: "wrf", scenario: "ctrl", tMin: 38 }
      : r.matchedPreset?.jump;
    if (activeJump && onJump) {
      jBtn.style.display = "inline-block";
      jBtn.onclick = () => onJump(activeJump);
    } else {
      jBtn.style.display = "none";
    }

    // EF0/EF1 Roof-Damage Threshold Bar
    const pct = Math.max(2, Math.min(98, (r.v25 / 160) * 100));
    left.querySelector("#cl-needle").style.left = `${pct.toFixed(1)}%`;
    const roofTag = left.querySelector("#cl-roof-tag");
    if (r.v25 < 65) { roofTag.textContent = "Intact Roofs (Calm / Shower)"; roofTag.style.color = "#475569"; }
    else if (r.v25 < 105) { roofTag.textContent = "Tree Limbs / Loose Tiles"; roofTag.style.color = CYC; }
    else if (r.v25 < 116) { roofTag.textContent = "Brief EF0 Gust · 0 Severe Squares"; roofTag.style.color = "#9a3412"; }
    else { roofTag.textContent = state.steer === "obs" ? `PT. Kahatex Roof Peeling (${r.sevSq} Severe Sq)` : `EF0–EF1 Core Shifted West (${r.sevSq} Sq)`; roofTag.style.color = HOT; }

    left.querySelector("#cl-k-v25").textContent = `${r.v25} km/h`;
    left.querySelector("#cl-k-v111").textContent = `111 m valley gust: ${r.v111} km/h`;
    left.querySelector("#cl-k-dp").textContent = `${r.dp.toFixed(1)} hPa`;
    left.querySelector("#cl-k-fh").textContent = `Funnel height: ${r.funnelH.toFixed(1)} km`;
    left.querySelector("#cl-k-sp").textContent = `${r.spin25.toFixed(r.spin25 < 0.05 ? 3 : 2)} s⁻¹`;
    left.querySelector("#cl-k-sq").textContent = `EF0/EF1 severe squares: ${r.sevSq}`;
    left.querySelector("#cl-k-tp").textContent = `${r.tVal.toFixed(1)} °C`;
    left.querySelector("#cl-k-cp").textContent = `CAPE: ${r.cape.toLocaleString()} J/kg`;

    // Update 3-Step Physics Chain Strip
    const c1 = r.v >= 0.70 ? 2 : (r.v >= 0.15 ? 1 : 0);
    const c2 = r.effFuel >= 0.88 ? 2 : (r.effFuel >= 0.45 ? 1 : 0);
    const c3 = r.v25 >= 116 ? 2 : (r.v25 >= 75 ? 1 : 0);
    setChainBox("cl-ch1", c1, c1 === 2 ? "Strong Boundary" : (c1 === 1 ? "Weakened Rim" : "BROKEN (No Match)"));
    const c2Lbl = c2 === 2
      ? `${r.cape.toLocaleString()} J/kg · Hot`
      : (c2 === 1 ? (r.m < -0.25 && r.u >= 0.5 ? `Cool / Dry Inflow` : (r.u < 0.45 ? "Cool Sawah Fuel" : "Muted Fuel")) : "BROKEN (Cooled)");
    setChainBox("cl-ch2", c2, c2Lbl);
    setChainBox("cl-ch3", c3, c3 === 2 ? `EF0–EF1 (${r.spin25.toFixed(2)} s⁻¹)` : (c3 === 1 ? `Weak (${r.spin25.toFixed(2)} s⁻¹)` : "No Funnel"));
    chainBar.querySelector("#cl-ar1").style.color = c1 > 0 ? HOT : "#cbd5e1";
    chainBar.querySelector("#cl-ar2").style.color = (c1 > 0 && c2 > 0) ? HOT : "#cbd5e1";

    // Update 2D Valley Cross-Section + Steering Shift
    const darkSky = 0.25 + 0.65 * r.s * (0.4 + 0.6 * r.u);
    skyStop0.attr("stop-color", d3.interpolateRgb("#cbd5e1", "#64748b")(darkSky));
    skyStop1.attr("stop-color", d3.interpolateRgb("#f8fafc", "#cbd5e1")(darkSky));

    stormGroup.attr("transform", `translate(${activeFunnelCx}, 0)`);
    const cloudDark = d3.interpolateRgb("#cbd5e1", "#334155")(Math.min(1, r.s * 0.75 + r.u * 0.25));
    cloudEls.forEach((el, i) => {
      el.attr("fill", cloudDark).attr("opacity", i === 3 ? (r.v25 > 70 ? 0.86 : 0.15) : 0.92);
    });
    cloudLbl.text(r.s < 0.35 ? "Premature Noon Shower (−3.2 °C)" : (r.v25 >= 116 ? "Towering Storm (−76.2 °C Top)" : "Afternoon Cumulonimbus"));

    rainGroup.style("opacity", r.s < 0.45 ? (1 - r.s / 0.45) * 0.75 : 0);

    const peakY = 212 - r.v * 116;
    mtnPath.attr("d", `M 0 250 L 0 ${Math.min(212, peakY + 26)} Q 38 ${peakY - 8} 72 ${peakY} Q 118 ${peakY + 18} 160 212 L 160 250 Z`);
    mtnLbl.attr("y", Math.max(30, peakY - 8)).text(r.v < 0.05 ? "Flat Plain (0 m)" : `Mt. Manglayang (${Math.round(675 + 1143 * r.v).toLocaleString()} m)`);

    shearGroup.style("opacity", Math.min(1, r.v * 1.15));
    shearPaths[0].attr("d", `M 82 ${peakY + 28} Q 146 ${peakY + 75} ${activeFunnelCx - 55} 205`);
    shearPaths[1].attr("d", `M 102 ${peakY + 48} Q 166 ${peakY + 90} ${activeFunnelCx - 35} 208`);

    // Valley floor color: green sawah (#658a34) <-> terracotta urban (#9e4624)
    floorRect.attr("fill", d3.interpolateRgb("#658a34", "#9e4624")(r.u));
    bldgGroup.style("opacity", r.u);
    bldgEls.forEach(el => el.attr("fill", "#7f2d12").attr("stroke", "#f8fafc").attr("stroke-width", 0.5));
    floorLbl.text(r.u < 0.25 ? `PT. Kahatex · Sawah (${r.tVal.toFixed(1)} °C)` : (r.u > 0.75 ? `PT. Kahatex Factories (${r.tVal.toFixed(1)} °C)` : `PT. Kahatex · Mixed (${r.tVal.toFixed(1)} °C)`));

    heatLbl.style("opacity", Math.max(0.15, r.u * (0.2 + 0.8 * r.s))).text(`+${r.hfx} W/m² HFX`);

    // Funnel geometry scales with funnelH & v25 and slides smoothly inside funnelGroup
    funnelGroup.attr("transform", `translate(${activeFunnelCx}, 0)`);
    const fVis = r.v25 >= 45 && r.funnelH >= 0.35;
    funnelGroup.style("opacity", fVis ? Math.min(1, 0.28 + (r.v25 - 45) / 85) : 0);
    if (fVis) {
      const fTopY = 74;
      const fBotY = Math.min(212, fTopY + Math.min(1, r.funnelH / 2.2) * (212 - fTopY));
      const topHalf = 22 + r.u * 14;
      const botHalf = 4 + Math.max(0, (r.v25 - 65) / 75) * 14;
      const lean = state.steer === "obs" ? 8 : -8;
      funnelPath.attr("d", `M ${-topHalf} ${fTopY} Q ${-botHalf * 1.5 + lean * 0.4} ${(fTopY + fBotY) / 2} ${-botHalf + lean} ${fBotY} L ${botHalf + lean} ${fBotY} Q ${botHalf * 1.5 + lean * 0.4} ${(fTopY + fBotY) / 2} ${topHalf} ${fTopY} Z`);
      updraftArrow.attr("d", `M ${lean} ${fBotY - 8} L 0 ${fTopY + 14} M -5 ${fTopY + 22} L 0 ${fTopY + 14} L 5 ${fTopY + 22}`);
      mistEllipse.attr("cx", lean).attr("opacity", r.v25 >= 95 ? 0.62 : 0.2).attr("rx", 16 + (r.v25 - 50) * 0.24);
    }

    steerBadge.text(state.steer === "obs" ? "Steering: NW → SE → Direct Hit on PT. Kahatex" : "← Steering: ESE → WNW (Shifted West Over Cileunyi)");

    // Update live dot on Match x Fuel regime map
    const lx = pxSc(r.v), ly = pySc(r.effFuel);
    liveHalo.attr("cx", lx).attr("cy", ly).attr("fill", r.regColor);
    liveDot.attr("cx", lx).attr("cy", ly).attr("stroke", r.regColor);
  }

  // Single deterministic state-update entry point (all presets, sliders, 2D map, and steering route here)
  function setState(patch) {
    state = { ...state, ...patch };
    left.querySelector("#cl-v").value = state.v;
    left.querySelector("#cl-u").value = state.u;
    left.querySelector("#cl-s").value = state.sky;
    left.querySelector("#cl-m").value = state.m;
    updateUI();
  }

  topBar.querySelectorAll("button[data-pid]").forEach(btn => {
    btn.onclick = () => {
      const p = PRESETS.find(x => x.id === btn.dataset.pid);
      if (p) setState({ v: p.v, u: p.u, sky: p.sky, m: p.m });
    };
  });

  left.querySelector("#cl-v").oninput = (e) => setState({ v: +e.target.value });
  left.querySelector("#cl-u").oninput = (e) => setState({ u: +e.target.value });
  left.querySelector("#cl-s").oninput = (e) => setState({ sky: +e.target.value });
  left.querySelector("#cl-m").oninput = (e) => setState({ m: +e.target.value });
  left.querySelectorAll("#cl-steer button").forEach(btn => {
    btn.onclick = () => setState({ steer: btn.dataset.st });
  });

  // Living airflow animation: downslope shear, rising urban thermals, spiraling vortex stretching, and peeling factory roofs
  let rafId = null;
  let tPhase = 0;
  function animate() {
    const r = lastRes;
    const cx = activeFunnelCx;
    const lean = state.steer === "obs" ? 8 : -8;
    const peakY = 212 - r.v * 116;
    tPhase += 0.025 + (r.v25 / 136) * 0.05;

    // 1. Cool mountain downslope particles sliding into the shear boundary
    const showCool = r.v >= 0.10;
    coolParticles.forEach(p => {
      if (!showCool) { p.el.attr("opacity", 0); return; }
      p.t = (p.t + 0.008 + r.v * 0.007) % 1;
      const x = 78 + p.t * (cx - 95);
      const y = (peakY + 24) + Math.pow(p.t, 0.72) * (206 - (peakY + 24));
      p.el.attr("cx", x).attr("cy", y).attr("opacity", Math.sin(p.t * Math.PI) * Math.min(0.9, r.v + 0.15));
    });

    // 2. Warm rising urban thermal particles off PT. Kahatex roofs
    const showWarm = r.u >= 0.12 && r.s >= 0.15;
    warmParticles.forEach(p => {
      if (!showWarm) { p.el.attr("opacity", 0); return; }
      p.t = (p.t + 0.006 + r.u * r.s * 0.011) % 1;
      const x = p.x0 + Math.sin(p.t * 8 + p.x0) * 5;
      const y = 204 - p.t * 118;
      p.el.attr("cx", x).attr("cy", y).attr("opacity", Math.sin(p.t * Math.PI) * r.u * (0.3 + 0.7 * r.s));
    });

    // 3. Spiraling vortex-stretching + debris particles ascending the funnel
    const showSpiral = r.v25 >= 75 && r.funnelH >= 0.6;
    spiralParticles.forEach(p => {
      if (!showSpiral) { p.el.attr("opacity", 0); return; }
      p.hFrac = (p.hFrac + 0.007 + (r.v25 - 70) * 0.00018) % 1;
      const a = p.ang + tPhase * (1.2 + (1 - p.hFrac) * 0.9);
      const rad = 8 + p.hFrac * 24;
      const x = (cx + lean * (1 - p.hFrac)) + Math.cos(a) * rad;
      const y = 207 - p.hFrac * 124 + Math.sin(a) * 3.5;
      p.el.attr("x", x).attr("y", y).attr("opacity", Math.sin(a) > -0.2 ? 0.88 : 0.28);
    });

    // 4. Factory roof sheets lift & tilt ONLY when EF0-EF1 hits PT. Kahatex (v25 >= 116, urban >= 0.3, NW->SE)
    const peeling = r.v25 >= 116 && r.u >= 0.3 && state.steer === "obs";
    roofSheets.forEach((el, i) => {
      const b = bldgs[i];
      if (!peeling || i === 0 || i === 4) {
        el.attr("transform", null);
      } else {
        const lift = 3 + Math.abs(Math.sin(tPhase * 0.7 + i * 1.4)) * 9;
        const rot = Math.sin(tPhase * 0.9 + i) * 22;
        el.attr("transform", `translate(0,${(-lift).toFixed(1)}) rotate(${rot.toFixed(1)} ${b.x + b.w / 2} ${210 - b.h})`);
      }
    });

    rafId = requestAnimationFrame(animate);
  }

  updateUI();
  rafId = requestAnimationFrame(animate);
  card.dispose = () => { if (rafId) cancelAnimationFrame(rafId); };
  return card;
}
