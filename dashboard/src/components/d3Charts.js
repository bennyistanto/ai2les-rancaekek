import * as d3 from "d3";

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
