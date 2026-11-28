// map.js — the TileAtlas tile-grid cartogram. One square per country, placed
// roughly where it sits on a real map (positions live in app/data.js). The
// map is a single inline SVG: each tile is a link to its country page, shows
// the country code and its value for the chosen indicator, and is coloured by
// a 5-step sequential scale built from that indicator's latest values.
import { COUNTRIES, INDICATORS } from "./data.js";
import { breaks, fmt, latest } from "./format.js";

export const TILE = 46;
export const GAP = 5;
const COLS = 19; // grid columns 0..18
const ROWS = 9; // grid rows 0..8

// Teal scale (higher = more). Coral scale for CO₂, where higher is worse.
const TEAL = ["#dcebe6", "#a8d0c6", "#5da89e", "#238174", "#0b4f49"];
const CORAL = ["#fbe3d8", "#f6b89e", "#e8855f", "#cf4f24", "#8f2c0e"];
const NODATA = "#ddd6c4";

export function scaleFor(indId) {
  const steps = indId === "co2" ? CORAL : TEAL;
  const b = breaks(indId);
  return { steps, breaks: b };
}

export function colorFor(value, indId) {
  if (value === null) return NODATA;
  const { steps, breaks: b } = scaleFor(indId);
  let i = 0;
  while (i < b.length && value > b[i]) i++;
  return steps[Math.min(i, steps.length - 1)];
}

// Legend swatch labels: "up to X" for each step boundary.
export function legend(indId) {
  const { steps, breaks: b } = scaleFor(indId);
  const ind = INDICATORS.find((d) => d.id === indId);
  const labels = [
    `≤ ${fmt(b[0], indId)}`,
    `≤ ${fmt(b[1], indId)}`,
    `≤ ${fmt(b[2], indId)}`,
    `≤ ${fmt(b[3], indId)}`,
    `> ${fmt(b[3], indId)}`,
  ];
  return `<div class="legend" role="list" aria-label="Colour scale, ${ind.label}">${steps
    .map((c, i) => `<span class="legend-item" role="listitem"><span class="legend-swatch" style="background:${c}"></span>${labels[i]}</span>`)
    .join("")}<span class="legend-item"><span class="legend-swatch" style="background:${NODATA}"></span>no data</span></div>`;
}

export function tileMap(indId, { selected = null } = {}) {
  const w = COLS * (TILE + GAP) + GAP;
  const h = ROWS * (TILE + GAP) + GAP;
  const tiles = COUNTRIES.map((c) => {
    const [code, name, , , col, row] = c;
    const { value } = latest(code, indId);
    const fill = colorFor(value, indId);
    const x = GAP + col * (TILE + GAP);
    const y = GAP + row * (TILE + GAP);
    const sel = selected === code ? ' stroke="#e4572e" stroke-width="3"' : ' stroke="#faf6ef" stroke-width="1.5"';
    return `<a href="#/country/${code}" class="tile-link"><title>${name}: ${value === null ? "no data" : fmt(value, indId)}</title><rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="8" fill="${fill}"${sel}/><text x="${x + TILE / 2}" y="${y + 20}" text-anchor="middle" font-size="12" font-weight="700" fill="${fill === NODATA || fill === TEAL[0] || fill === CORAL[0] ? "#1c2b33" : "#faf6ef"}">${code}</text><text x="${x + TILE / 2}" y="${y + 35}" text-anchor="middle" font-size="9.5" fill="${fill === NODATA || fill === TEAL[0] || fill === CORAL[0] ? "#43545c" : "#eaf3f0"}">${value === null ? "—" : fmt(value, indId)}</text></a>`;
  }).join("");
  return `<svg class="tilemap" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tile map of the world, one square per country, coloured by the chosen indicator">${tiles}</svg>`;
}
