// charts.js — small dependency-free SVG charts for TileAtlas: sparklines,
// one line chart with labelled axes, and horizontal comparison bars. All
// charts are drawn from the series in app/data.js; missing points are gaps,
// never invented values.
import { YEARS } from "./data.js";

// A sparkline of one series: points joined, nulls break the line.
export function sparkline(series, width = 120, height = 36, color = "#0e7c7b") {
  const pts = series.map((v, i) => [i, v]).filter(([, v]) => v !== null);
  if (pts.length < 2) return `<span class="spark-none">no series</span>`;
  const vals = pts.map(([, v]) => v);
  let min = Math.min(...vals);
  let max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const x = (i) => 2 + (i / (series.length - 1)) * (width - 4);
  const y = (v) => 2 + (1 - (v - min) / (max - min)) * (height - 4);
  // One polyline per run of consecutive non-null points.
  let d = "";
  let run = [];
  const flush = () => {
    if (run.length > 1) d += `<polyline points="${run.map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    else if (run.length === 1) d += `<circle cx="${x(run[0][0])}" cy="${y(run[0][1])}" r="2.5" fill="${color}"/>`;
    run = [];
  };
  for (let i = 0; i < series.length; i++) {
    if (series[i] === null) flush();
    else run.push([i, series[i]]);
  }
  flush();
  const last = pts[pts.length - 1];
  d += `<circle cx="${x(last[0])}" cy="${y(last[1])}" r="3" fill="${color}"/>`;
  return `<svg class="spark" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="trend ${YEARS[0]}–${YEARS[YEARS.length - 1]}">${d}</svg>`;
}

// A full line chart with a y axis (3 ticks), x labels every other year, and
// an end label. `lines` is [{series, color, label}] — up to 3 countries.
export function lineChart(lines, { width = 720, height = 300, fmt = (v) => String(v) } = {}) {
  const padL = 64, padR = 14, padT = 14, padB = 30;
  const all = lines.flatMap((l) => l.series).filter((v) => v !== null);
  if (all.length < 2) return `<p class="chart-none">Not enough data to draw this chart.</p>`;
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (min === max) { min -= 1; max += 1; }
  const span = max - min;
  min -= span * 0.08; max += span * 0.08;
  const x = (i) => padL + (i / (YEARS.length - 1)) * (width - padL - padR);
  const y = (v) => padT + (1 - (v - min) / (max - min)) * (height - padT - padB);
  const ticks = [min + span * 0.08, (min + max) / 2, max - span * 0.08];
  let s = `<svg class="line-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="line chart ${YEARS[0]} to ${YEARS[YEARS.length - 1]}">`;
  for (const t of ticks) {
    s += `<line x1="${padL}" y1="${y(t)}" x2="${width - padR}" y2="${y(t)}" stroke="#e3ddd0" stroke-width="1"/><text x="${padL - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#6b7a80">${fmt(t)}</text>`;
  }
  for (let i = 0; i < YEARS.length; i += 2) {
    s += `<text x="${x(i)}" y="${height - 8}" text-anchor="middle" font-size="11" fill="#6b7a80">${YEARS[i]}</text>`;
  }
  for (const line of lines) {
    let d = "";
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        d += `<polyline points="${run.map(([i, v]) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" fill="none" stroke="${line.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      } else if (run.length === 1) {
        d += `<circle cx="${x(run[0][0])}" cy="${y(run[0][1])}" r="3" fill="${line.color}"/>`;
      }
      run = [];
    };
    for (let i = 0; i < line.series.length; i++) {
      if (line.series[i] === null) flush();
      else run.push([i, line.series[i]]);
    }
    flush();
    const lastIdx = [...line.series.keys()].reverse().find((i) => line.series[i] !== null);
    if (lastIdx !== undefined) {
      s += d + `<circle cx="${x(lastIdx)}" cy="${y(line.series[lastIdx])}" r="4" fill="${line.color}"/><text x="${Math.min(x(lastIdx) + 8, width - 90)}" y="${Math.max(y(line.series[lastIdx]) - 8, 12)}" font-size="12" font-weight="700" fill="${line.color}">${fmt(line.series[lastIdx])}</text>`;
    }
  }
  s += `</svg>`;
  return s;
}

// A horizontal bar scaled to the largest value in the set (0–100%).
export function hbar(value, max, color = "#0e7c7b") {
  const pct = max > 0 && value !== null ? Math.max(2, (value / max) * 100) : 0;
  return `<span class="hbar"><span class="hbar-fill" style="width:${pct.toFixed(1)}%;background:${color}"></span></span>`;
}
