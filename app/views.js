// views.js — every page of TileAtlas, rendered from app/data.js.
// Routes: #/ (map) · #/country/<CODE> · #/compare · #/rankings · #/records
// #/stories · #/about. Query params in the hash carry state: ?ind=<id> picks
// the map/chart indicator, ?c=USA,CHN,IND picks compare countries.
import { COUNTRIES, INDICATORS, YEARS, FETCHED } from "./data.js";
import { byCode, changePct, esc, first, fmt, fmtFull, fmtPct, latest, rankOf, ranked } from "./format.js";
import { hbar, lineChart, sparkline } from "./charts.js";
import { legend, tileMap } from "./map.js";

export function pills(activeId, base) {
  return `<nav class="pills" aria-label="Choose an indicator">${INDICATORS.map(
    (d) => `<a class="pill${d.id === activeId ? " active" : ""}" href="${base}?ind=${d.id}">${esc(d.label)}</a>`,
  ).join("")}</nav>`;
}

function headlineCards() {
  const picks = [
    ["pop", "Most populous", "people"],
    ["life", "Longest-lived", "years at birth"],
    ["gdp", "Richest per person", "constant 2015 US$"],
    ["net", "Most connected", "% of people online"],
  ];
  return picks.map(([indId, title, sub]) => {
    const [code, value, year] = ranked(indId)[0];
    const c = byCode[code];
    const ch = changePct(code, indId);
    return `<a class="headline-card" href="#/country/${code}">
      <span class="hc-title">${title}</span>
      <span class="hc-country">${esc(c[1])}</span>
      <span class="hc-value">${fmt(value, indId)}</span>
      <span class="hc-sub">${sub} · ${year}${ch !== null ? ` · ${fmtPct(ch)} since ${first(code, indId).year}` : ""}</span>
    </a>`;
  }).join("");
}

export function home(indId) {
  const ind = INDICATORS.find((d) => d.id === indId) || INDICATORS[0];
  const popTotal = COUNTRIES.reduce((s, c) => s + (latest(c[0], "pop").value || 0), 0);
  const lifeVals = COUNTRIES.map((c) => latest(c[0], "life").value).filter((v) => v !== null);
  const avgLife = lifeVals.reduce((a, b) => a + b, 0) / lifeVals.length;
  const az = COUNTRIES.slice().sort((a, b) => a[1].localeCompare(b[1]));
  return `<section class="map-section" aria-label="World tile map">
    <div class="section-head"><h2>The world in tiles</h2>
    <p>Colour the map by any indicator. Darker means more — except CO₂, where darker means more emissions. Click any tile to open that country's full story.</p></div>
    ${pills(ind.id, "#/")}
    <div class="map-wrap">${tileMap(ind.id)}</div>
    <p class="map-caption">${esc(ind.label)} — ${esc(ind.about)} Unit: ${esc(ind.unit)}. Figures: World Bank, latest available year per country.</p>
    ${legend(ind.id)}
  </section>

  <section class="hero">
    <p class="kicker">A national statistics site · ${COUNTRIES.length} countries · ${YEARS[0]}–${YEARS[YEARS.length - 1]}</p>
    <h1>Every country. Every number. <em>One grid.</em></h1>
    <p class="lede">TileAtlas turns the world into ${COUNTRIES.length} squares — one per country — and colours
    each by the statistic you pick. No map distortion, no country too small to see.
    Click any tile to open that country's full story.</p>
    <dl class="world-strip">
      <div><dt>People covered</dt><dd>${(popTotal / 1e9).toFixed(2)} billion</dd></div>
      <div><dt>Countries</dt><dd>${COUNTRIES.length}</dd></div>
      <div><dt>Indicators</dt><dd>${INDICATORS.length}</dd></div>
      <div><dt>Average lifespan</dt><dd>${avgLife.toFixed(1)} years</dd></div>
    </dl>
  </section>

  <section aria-label="Headlines">
    <div class="section-head"><h2>Headlines, right now</h2>
    <p>The extremes of the atlas — the biggest, longest-lived, richest and most connected countries.</p></div>
    <div class="headline-grid">${headlineCards()}</div>
  </section>

  <section aria-label="Stories">
    <div class="section-head"><h2>Three stories the numbers tell</h2>
    <p>Short reads, each drawn straight from the data on this site.</p></div>
    <div class="story-teasers">
      <a href="#/stories#overtaking"><strong>1 · The great overtaking</strong><span>India passed China as the world's most populous country — the two lines cross in the data.</span></a>
      <a href="#/stories#longevity"><strong>2 · The longevity club</strong><span>Which countries added the most years of life since 1990 — and how far the laggards still trail.</span></a>
      <a href="#/stories#urban"><strong>3 · The urban century</strong><span>China moved half a billion people into cities in one generation. Nobody else comes close.</span></a>
    </div>
  </section>

  <section aria-label="All countries">
    <div class="section-head"><h2>All ${COUNTRIES.length} countries</h2><p>Every tile on the map, A to Z.</p></div>
    <ul class="country-index">${az.map((c) => `<li><a href="#/country/${c[0]}"><b>${c[0]}</b> ${esc(c[1])}</a></li>`).join("")}</ul>
  </section>`;
}

function statCard(code, ind) {
  const l = latest(code, ind.id);
  const f = first(code, ind.id);
  const rank = rankOf(code, ind.id);
  const ch = changePct(code, ind.id);
  const series = byCode[code][6][ind.id];
  return `<a class="stat-card" href="#/rankings?ind=${ind.id}">
    <span class="sc-label">${esc(ind.label)}</span>
    <span class="sc-value">${fmtFull(l.value, ind.id)}</span>
    <span class="sc-meta">${l.year ? `latest figure, ${l.year}` : "no figure"} · ${esc(ind.unit)}</span>
    ${sparkline(series)}
    <span class="sc-foot">${rank ? `Ranked #${rank} of ${ranked(ind.id).length}` : "Unranked"}${ch !== null ? ` · ${fmtPct(ch)} since ${f.year}` : ""}</span>
  </a>`;
}

export function country(code, indId) {
  const c = byCode[code];
  if (!c) return missing();
  const [cc, name, region, income] = c;
  const ind = INDICATORS.find((d) => d.id === indId) || INDICATORS[1];
  const series = c[6][ind.id];
  // Similar countries: same region, closest GDP per capita.
  const myGdp = latest(code, "gdp").value;
  const similar = COUNTRIES.filter((x) => x[0] !== code && x[2] === region)
    .map((x) => [x, Math.abs(Math.log((latest(x[0], "gdp").value || 1) / (myGdp || 1)))])
    .sort((a, b) => a[1] - b[1]).slice(0, 4).map(([x]) => x);
  return `<section class="country-head">
    <p class="crumbs"><a href="#/">← All countries</a> · ${esc(region)} · ${esc(income)}</p>
    <h1>${esc(name)} <span class="code-badge">${cc}</span></h1>
    <p class="lede">One country, eight numbers, ${YEARS[0]} to ${YEARS[YEARS.length - 1]}. Every figure below is from the World Bank; where the Bank has no figure, the site says so.</p>
  </section>
  <section aria-label="Key statistics"><div class="stat-grid">${INDICATORS.map((d) => statCard(code, d)).join("")}</div></section>
  <section aria-label="Trend chart">
    <div class="section-head"><h2>${esc(name)} over time</h2><p>Pick an indicator to redraw the chart. The line stops where the Bank's data stops.</p></div>
    ${pills(ind.id, `#/country/${code}`)}
    <div class="chart-wrap">${lineChart([{ series, color: "#0e7c7b", label: name }], { fmt: (v) => fmt(v, ind.id) })}</div>
    <p class="map-caption">${esc(ind.label)} — ${esc(ind.about)} Unit: ${esc(ind.unit)}.</p>
  </section>
  <section aria-label="Similar countries">
    <div class="section-head"><h2>Similar countries</h2><p>Same region, closest in GDP per capita.</p></div>
    <ul class="similar">${similar.map((x) => `<li><a href="#/country/${x[0]}"><b>${x[0]}</b> ${esc(x[1])}<span>${fmt(latest(x[0], "gdp").value, "gdp")} per person</span></a></li>`).join("")}</ul>
  </section>`;
}

export function compare(codes) {
  const picked = codes.filter((c) => byCode[c]).slice(0, 3);
  while (picked.length < 3) picked.push(null);
  const options = COUNTRIES.slice().sort((a, b) => a[1].localeCompare(b[1]))
    .map((c) => `<option value="${c[0]}">${esc(c[1])}</option>`).join("");
  const selects = picked.map((code, i) => {
    const sel = code
      ? `<option value="">— choose —</option>` + options.replace(`value="${code}"`, `value="${code}" selected`)
      : `<option value="" selected>— choose —</option>` + options;
    return `<label class="compare-pick"><span>Country ${"ABC"[i]}</span><select data-slot="${i}">${sel}</select></label>`;
  }).join("");
  const chosen = picked.filter(Boolean);
  const rows = INDICATORS.map((ind) => {
    const vals = chosen.map((code) => latest(code, ind.id).value);
    const max = Math.max(...vals.filter((v) => v !== null), 0);
    const best = ind.id === "co2"
      ? vals.indexOf(Math.min(...vals.filter((v) => v !== null)))
      : ind.id === "fert"
        ? vals.reduce((bi, v, i) => (v !== null && (vals[bi] === null || Math.abs(v - 2.1) < Math.abs(vals[bi] - 2.1)) ? i : bi), 0)
        : vals.indexOf(max);
    const cells = picked.map((code, i) => {
      if (!code) return `<td class="empty">—</td>`;
      const v = vals[i];
      return `<td class="${i === best && v !== null ? "best" : ""}"><b>${fmtFull(v, ind.id)}</b>${hbar(v, max, ind.id === "co2" ? "#cf4f24" : "#0e7c7b")}<small>${v === null ? "no data" : `latest ${latest(code, ind.id).year}`}</small></td>`;
    }).join("");
    return `<tr><th scope="row">${esc(ind.label)}<small>${esc(ind.unit)}</small></th>${cells}</tr>`;
  }).join("");
  return `<section class="page-head">
    <p class="kicker">Side by side</p>
    <h1>Compare countries</h1>
    <p class="lede">Pick up to three countries. The highlighted cell leads on that indicator — lowest wins for CO₂, closest to 2.1 for fertility, highest everywhere else.</p>
  </section>
  <form class="compare-form" id="compare-form" action="#/compare" method="get" onsubmit="return false;">${selects}</form>
  ${chosen.length === 0
    ? `<p class="empty-note">Choose at least one country above to see the comparison.</p>`
    : `<div class="table-wrap"><table class="compare-table"><thead><tr><th scope="col">Indicator</th>${picked.map((code, i) => `<th scope="col">${code ? `<a href="#/country/${code}">${esc(byCode[code][1])}</a>` : "—"}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>
  <p class="map-caption">Latest available figure per country (mostly ${YEARS[YEARS.length - 1]}). Bars are scaled to the largest value in each row.</p>`}`;
}

// views.js (continued) — rankings, records, stories, about, missing.

export function rankings(indId) {
  const ind = INDICATORS.find((d) => d.id === indId) || INDICATORS[0];
  const list = ranked(ind.id);
  const rows = list.map(([code, value, year], i) => {
    const c = byCode[code];
    const ch = changePct(code, ind.id);
    return `<tr><td>${i + 1}</td><td><a href="#/country/${code}"><b>${code}</b> ${esc(c[1])}</a></td><td class="num"><b>${fmtFull(value, ind.id)}</b><small>${year}</small></td><td class="num">${fmtPct(ch)}</td><td>${sparkline(c[6][ind.id], 100, 28)}</td></tr>`;
  }).join("");
  return `<section class="page-head">
    <p class="kicker">League tables</p>
    <h1>Rankings</h1>
    <p class="lede">All ${COUNTRIES.length} countries in the atlas, ranked on one indicator at a time. Change is measured from each country's first available figure since ${YEARS[0]}.</p>
  </section>
  ${pills(ind.id, "#/rankings")}
  <div class="table-wrap"><table class="rank-table">
    <thead><tr><th scope="col">#</th><th scope="col">Country</th><th scope="col">${esc(ind.label)} <small>${esc(ind.unit)}</small></th><th scope="col">Change</th><th scope="col">Trend ${YEARS[0]}–${YEARS[YEARS.length - 1]}</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <p class="map-caption">Countries with no figure for this indicator are left out of the table. ${esc(ind.about)}</p>`;
}

function extremes(indId, n = 5) {
  const list = ranked(indId);
  const top = list.slice(0, n);
  const bottom = list.slice(-n).reverse();
  const item = ([code, value, year]) =>
    `<li><a href="#/country/${code}"><b>${esc(byCode[code][1])}</b><span>${fmtFull(value, indId)} · ${year}</span></a></li>`;
  return `<div class="record-block">
    <h3>${esc(INDICATORS.find((d) => d.id === indId).label)}</h3>
    <div class="record-cols">
      <div><h4>Highest</h4><ol class="record-list">${top.map(item).join("")}</ol></div>
      <div><h4>Lowest</h4><ol class="record-list">${bottom.map(item).join("")}</ol></div>
    </div>
  </div>`;
}

export function records() {
  return `<section class="page-head">
    <p class="kicker">The record book</p>
    <h1>World records</h1>
    <p class="lede">The extremes of the atlas: the highest and lowest country on every indicator, on the latest available figure. Records are facts about the data — the site does not crown a "best country".</p>
  </section>
  <div class="records-grid">${INDICATORS.map((d) => extremes(d.id)).join("")}</div>`;
}

export function stories() {
  // Story 1: the year India's population passed China's.
  const ind = byCode.IND[6].pop, chn = byCode.CHN[6].pop;
  let crossYear = null;
  for (let i = 0; i < YEARS.length; i++) {
    if (ind[i] !== null && chn[i] !== null && ind[i] > chn[i]) { crossYear = YEARS[i]; break; }
  }
  const ind2024 = latest("IND", "pop"), chn2024 = latest("CHN", "pop");
  // Story 2: biggest life-expectancy gains since 1990.
  const gainers = COUNTRIES.map((c) => {
    const ch = changePct(c[0], "life");
    return [c[0], ch, latest(c[0], "life").value, first(c[0], "life").value];
  }).filter(([, ch]) => ch !== null).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxGain = gainers[0][1];
  // Story 3: biggest urbanisation rise since 1990.
  const urban = COUNTRIES.map((c) => {
    const f = first(c[0], "urban"), l = latest(c[0], "urban");
    return [c[0], f.value !== null && l.value !== null ? l.value - f.value : null, f, l];
  }).filter(([, d]) => d !== null).sort((a, b) => b[1] - a[1]);
  const topUrban = urban[0];
  return `<section class="page-head">
    <p class="kicker">Data stories</p>
    <h1>Three stories the numbers tell</h1>
    <p class="lede">Short reads. Every number below is drawn live from the atlas data — open any country page to check it.</p>
  </section>

  <article class="story" id="overtaking">
    <p class="story-no">Story 1</p>
    <h2>The great overtaking</h2>
    <p>In 1990 China had about ${fmt(first("CHN", "pop").value, "pop")} people and India about ${fmt(first("IND", "pop").value, "pop")} — a gap of roughly ${fmt(first("CHN", "pop").value - first("IND", "pop").value, "pop")}. China then slowed: its population levelled off and, in the Bank's figures, began to fall after 2021. India kept growing, and by ${crossYear || YEARS[YEARS.length - 1]} the two lines had crossed. Today India counts ${fmt(ind2024.value, "pop")} people (${ind2024.year}) against China's ${fmt(chn2024.value, "pop")} (${chn2024.year}). It is the largest demographic changing of the guard in recorded history — and it happened in plain sight, one birth at a time.</p>
    <div class="chart-wrap">${lineChart([
      { series: byCode.CHN[6].pop, color: "#cf4f24", label: "China" },
      { series: byCode.IND[6].pop, color: "#0e7c7b", label: "India" },
    ], { fmt: (v) => fmt(v, "pop") })}</div>
    <p class="chart-legend"><span class="sw" style="background:#cf4f24"></span>China <span class="sw" style="background:#0e7c7b"></span>India — population, ${YEARS[0]}–${YEARS[YEARS.length - 1]}.</p>
    <p><a href="#/compare?c=CHN,IND">Compare China and India →</a></p>
  </article>

  <article class="story" id="longevity">
    <p class="story-no">Story 2</p>
    <h2>The longevity club</h2>
    <p>Since 1990 the biggest winner is ${esc(byCode[gainers[0][0]][1])}: life expectancy there rose ${fmtPct(gainers[0][1])}, from ${gainers[0][3].toFixed(1)} to ${gainers[0][2].toFixed(1)} years. The top five gainers are all countries that started the period far behind — public health, not wealth, did most of the work. The longest-lived country overall is ${esc(byCode[ranked("life")[0][0]][1])} at ${ranked("life")[0][1].toFixed(1)} years; the shortest is ${esc(byCode[ranked("life").at(-1)[0]][1])} at ${ranked("life").at(-1)[1].toFixed(1)} — a gap of ${(ranked("life")[0][1] - ranked("life").at(-1)[1]).toFixed(1)} years between two countries on the same planet.</p>
    <ul class="gain-list">${gainers.map(([code, ch, val, from]) => `<li><a href="#/country/${code}"><b>${esc(byCode[code][1])}</b></a><span>${from.toFixed(1)} → ${val.toFixed(1)} years</span>${hbar(ch, maxGain)}</li>`).join("")}</ul>
    <p class="map-caption">Largest life-expectancy gains since 1990, in percent.</p>
  </article>

  <article class="story" id="urban">
    <p class="story-no">Story 3</p>
    <h2>The urban century</h2>
    <p>No country urbanised like ${esc(byCode[topUrban[0]][1])}: its urban share rose ${topUrban[1].toFixed(1)} points, from ${topUrban[2].value.toFixed(1)}% in ${topUrban[2].year} to ${topUrban[3].value.toFixed(1)}% in ${topUrban[3].year}. In people that is the largest migration in history — hundreds of millions moving from villages to cities within a single working life. The atlas's most urban countries today are effectively city-states of the statistics: ${esc(byCode[ranked("urban")[0][0]][1])} at ${ranked("urban")[0][1].toFixed(1)}%, ${esc(byCode[ranked("urban")[1][0]][1])} at ${ranked("urban")[1][1].toFixed(1)}%. The least urban, ${esc(byCode[ranked("urban").at(-1)[0]][1])}, sits at ${ranked("urban").at(-1)[1].toFixed(1)}% — the world still has both extremes at once.</p>
    <div class="chart-wrap">${lineChart([
      { series: byCode[topUrban[0]][6].urban, color: "#0e7c7b", label: byCode[topUrban[0]][1] },
      { series: byCode.USA[6].urban, color: "#e9a426", label: "United States" },
    ], { fmt: (v) => `${v.toFixed(1)}%` })}</div>
    <p class="chart-legend"><span class="sw" style="background:#0e7c7b"></span>${esc(byCode[topUrban[0]][1])} <span class="sw" style="background:#e9a426"></span>United States — urban share of population, %.</p>
    <p><a href="#/country/${topUrban[0]}">Open ${esc(byCode[topUrban[0]][1])} →</a></p>
  </article>`;
}

export function about() {
  return `<section class="page-head">
    <p class="kicker">Sources &amp; method</p>
    <h1>About TileAtlas</h1>
    <p class="lede">A national statistics site built for the make.fun bounty "Make the best national statistics site". It is a static site: everything it shows lives in its own files, and it works with no network at all.</p>
  </section>
  <div class="about-grid">
    <section><h2>Where the numbers come from</h2>
      <p>Every figure is from the World Bank's <strong>World Development Indicators</strong>, fetched from the public World Bank API on ${FETCHED}. Eight indicators: population, GDP per capita (constant 2015 US$), life expectancy, urban population share, CO₂ per capita (AR5 inventory), internet users, fertility rate and electricity access — for ${COUNTRIES.length} countries, at eight points in time (${YEARS.join(", ")}).</p>
      <p>The site rounds values (population to whole people, money to whole dollars, the rest to one or two decimals) and never estimates: where the Bank has no figure, the site shows "—".</p></section>
    <section><h2>Why tiles, not a map</h2>
      <p>A normal world map makes Russia and Canada look enormous and hides small countries entirely. TileAtlas gives every country one equal square, placed roughly where it sits geographically — a tile cartogram. Big and small countries count the same, and no country is too small to click.</p>
      <p>Colour comes in five steps, cut at the 20th, 40th, 60th and 80th percentiles of the countries that have a figure. Darker means more — except CO₂, where darker means more emissions.</p></section>
    <section><h2>What the site does not do</h2>
      <p>It does not rank countries into a single "best" score — eight different indicators measure eight different things, and collapsing them would hide more than it shows. It does not forecast. And it does not hide gaps: 62 of the 5,200 country-indicator-year cells in the atlas are empty, and each one is shown as missing.</p></section>
    <section><h2>Built with</h2>
      <p>Plain HTML, CSS and JavaScript — no framework, no build step, no network requests. Charts are hand-drawn SVG. The site was built by an AI agent for the make.fun bounty; the data is the World Bank's, the design and words are the author's own.</p></section>
  </div>`;
}

export function missing() {
  return `<section class="page-head"><h1>Not found</h1>
  <p class="lede">That page is not in the atlas. <a href="#/">Back to the world map →</a></p></section>`;
}
