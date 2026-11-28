// format.js — shared helpers for TileAtlas: latest values, ranks, formatting.
// All figures come from app/data.js (World Bank WDI, fetched 2026-11-28).
import { COUNTRIES, INDICATORS, YEARS } from "./data.js";

export const byCode = Object.fromEntries(COUNTRIES.map((c) => [c[0], c]));
export const indById = Object.fromEntries(INDICATORS.map((d) => [d.id, d]));

// Latest non-null value of a series and the year it belongs to.
export function latest(code, indId) {
  const s = byCode[code][6][indId];
  for (let i = s.length - 1; i >= 0; i--) {
    if (s[i] !== null) return { value: s[i], year: YEARS[i] };
  }
  return { value: null, year: null };
}

// First non-null value (earliest year with a figure).
export function first(code, indId) {
  const s = byCode[code][6][indId];
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== null) return { value: s[i], year: YEARS[i] };
  }
  return { value: null, year: null };
}

// Change between the first and latest figure, in percent (null if unknowable).
export function changePct(code, indId) {
  const a = first(code, indId);
  const b = latest(code, indId);
  if (a.value === null || b.value === null || a.value === 0 || a.year === b.year) return null;
  return ((b.value - a.value) / Math.abs(a.value)) * 100;
}

// Rank of a country on an indicator's latest value (1 = highest). Null if no figure.
export function rankOf(code, indId) {
  const mine = latest(code, indId).value;
  if (mine === null) return null;
  let rank = 1;
  for (const c of COUNTRIES) {
    const v = latest(c[0], indId).value;
    if (v !== null && v > mine) rank++;
  }
  return rank;
}

// Sorted list of [code, value, year] for an indicator, highest first.
export function ranked(indId) {
  return COUNTRIES.map((c) => {
    const l = latest(c[0], indId);
    return [c[0], l.value, l.year];
  })
    .filter(([, v]) => v !== null)
    .sort((a, b) => b[1] - a[1]);
}

const COMPACT = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 2 });
const FULL = new Intl.NumberFormat("en-US");

export function fmt(v, indId) {
  if (v === null || v === undefined) return "—";
  const ind = indById[indId];
  if (ind.fmt === "int") return COMPACT.format(v);
  if (ind.fmt === "money") return "$" + FULL.format(Math.round(v));
  if (ind.fmt === "1dp") return v.toFixed(1);
  return v.toFixed(2);
}

export function fmtFull(v, indId) {
  if (v === null || v === undefined) return "—";
  const ind = indById[indId];
  if (ind.fmt === "int") return FULL.format(Math.round(v));
  if (ind.fmt === "money") return "$" + FULL.format(Math.round(v));
  if (ind.fmt === "1dp") return v.toFixed(1);
  return v.toFixed(2);
}

export function fmtPct(p) {
  if (p === null) return "—";
  const sign = p > 0 ? "+" : "";
  return `${sign}${p.toFixed(1)}%`;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// Quantile breaks for a 5-step colour scale on an indicator's latest values.
export function breaks(indId) {
  const vals = ranked(indId).map(([, v]) => v).sort((a, b) => a - b);
  if (vals.length < 5) return vals;
  const q = (p) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))];
  return [q(0.2), q(0.4), q(0.6), q(0.8)];
}
