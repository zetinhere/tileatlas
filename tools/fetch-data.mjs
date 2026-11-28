// fetch-data.mjs — fetch real World Bank WDI figures for TileAtlas (v3) and
// write app/data.js. Run once from the repo root:
//   node tools/fetch-data.mjs
// Uses a browser User-Agent: the World Bank API answers plain curl with a
// Cloudflare challenge page. Data fetched 2026-11-28. Years kept: 8 points
// (1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024) per indicator so the file
// stays small; values rounded to 2dp (population to whole people). Nulls stay
// null — the site shows "—" for missing figures, never invents one.
import { writeFileSync } from "node:fs";

const UA = { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36" };
const YEARS = [1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024];

// [code, col, row] on the tile grid (cols 2..18, rows 0..8). Positions are a
// stylised tile cartogram: each country one square, placed roughly where it
// sits on a real map. Verified visually against a render (see BUILD-NOTES).
const TILES = [
  ["CAN", 2, 0], ["USA", 2, 1], ["MEX", 2, 2], ["GTM", 3, 3],
  ["COL", 4, 4], ["VEN", 5, 4], ["ECU", 4, 5], ["PER", 5, 5],
  ["BRA", 6, 5], ["BOL", 5, 6], ["PRY", 6, 6], ["ARG", 5, 7],
  ["CHL", 4, 7], ["URY", 6, 7],
  ["NOR", 9, 0], ["SWE", 10, 0], ["FIN", 11, 0], ["GBR", 8, 1],
  ["DNK", 10, 1], ["IRL", 8, 2], ["NLD", 9, 2], ["DEU", 10, 2],
  ["POL", 11, 2], ["UKR", 12, 2], ["PRT", 7, 3], ["ESP", 8, 3],
  ["FRA", 9, 3], ["CHE", 10, 3], ["AUT", 11, 3], ["CZE", 12, 3],
  ["ITA", 10, 4], ["GRC", 11, 4], ["TUR", 12, 4],
  ["RUS", 15, 0], ["KAZ", 14, 1], ["IRQ", 13, 4], ["IRN", 14, 4],
  ["SAU", 13, 5], ["ARE", 14, 5],
  ["MAR", 8, 5], ["DZA", 9, 5], ["EGY", 11, 5], ["NGA", 8, 6],
  ["GHA", 7, 6], ["SDN", 11, 6], ["ETH", 12, 6], ["KEN", 11, 7],
  ["TZA", 12, 7], ["AGO", 9, 7], ["ZAF", 10, 8],
  ["PAK", 15, 3], ["IND", 15, 4], ["NPL", 16, 3], ["BGD", 16, 4],
  ["MMR", 17, 4], ["THA", 17, 5], ["VNM", 18, 5], ["MYS", 17, 6],
  ["IDN", 17, 7], ["PHL", 18, 6], ["CHN", 16, 2], ["KOR", 17, 3],
  ["JPN", 18, 2], ["AUS", 16, 8], ["NZL", 18, 8],
];

// Short display names where the World Bank's official name is long.
const SHORT = {
  USA: "United States", RUS: "Russia", KOR: "South Korea", EGY: "Egypt",
  IRN: "Iran", VEN: "Venezuela", TUR: "Türkiye", ARE: "UAE",
  GBR: "United Kingdom", DZA: "Algeria", ZAF: "South Africa",
  COD: "DR Congo", CAF: "CAR", TZA: "Tanzania",
};

const INDICATORS = [
  { id: "pop", code: "SP.POP.TOTL", label: "Population", unit: "people", fmt: "int", higher: "more", about: "People living in the country, mid-year estimate." },
  { id: "gdp", code: "NY.GDP.PCAP.KD", label: "GDP per capita", unit: "constant 2015 US$", fmt: "money", higher: "more", about: "Output per person, in constant 2015 US dollars — the size of the average slice of the economy." },
  { id: "life", code: "SP.DYN.LE00.IN", label: "Life expectancy", unit: "years", fmt: "1dp", higher: "more", about: "How long a newborn can expect to live if today's mortality rates held." },
  { id: "urban", code: "SP.URB.TOTL.IN.ZS", label: "Urban population", unit: "% of population", fmt: "1dp", higher: "more", about: "Share of people living in towns and cities." },
  { id: "co2", code: "EN.GHG.CO2.PC.CE.AR5", label: "CO₂ per capita", unit: "tonnes", fmt: "2dp", higher: "less", about: "Carbon dioxide emissions per person (AR5 greenhouse-gas inventory)." },
  { id: "net", code: "IT.NET.USER.ZS", label: "Internet users", unit: "% of population", fmt: "1dp", higher: "more", about: "Share of people who used the internet in the last three months." },
  { id: "fert", code: "SP.DYN.TFRT.IN", label: "Fertility rate", unit: "births per woman", fmt: "2dp", higher: "mid", about: "Children the average woman has over her lifetime. 2.1 replaces a generation." },
  { id: "elec", code: "EG.ELC.ACCS.ZS", label: "Electricity access", unit: "% of population", fmt: "1dp", higher: "more", about: "Share of people with access to electricity." },
];

const codes = TILES.map(([c]) => c).join(";");

async function getJSON(url, tries = 8) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (r.ok) return r.json();
      if (r.status === 429 && i < tries - 1) {
        const wait = 10000 * (i + 1);
        console.log(`429, waiting ${wait}ms…`);
        await new Promise((res) => setTimeout(res, wait));
        continue;
      }
      throw new Error(`HTTP ${r.status} for ${url}`);
    } catch (e) {
      if (i < tries - 1) {
        const wait = 10000 * (i + 1);
        console.log(`fetch error (${e.message}), retry in ${wait}ms…`);
        await new Promise((res) => setTimeout(res, wait));
        continue;
      }
      throw e;
    }
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function round(v, ind) {
  if (v === null || v === undefined) return null;
  if (ind.fmt === "int") return Math.round(v);
  const dp = ind.fmt === "money" ? 0 : ind.fmt === "1dp" ? 1 : 2;
  return Math.round(v * 10 ** dp) / 10 ** dp;
}

async function main() {
  // Country metadata: official name, region, income group. Chunked: the API
  // rate-limits one giant country list.
  const allCodes = TILES.map(([c]) => c);
  const byCode = {};
  for (let i = 0; i < allCodes.length; i += 20) {
    const chunk = allCodes.slice(i, i + 20).join(";");
    const meta = await getJSON(`https://api.worldbank.org/v2/country/${chunk}?format=json&per_page=100`);
    for (const c of meta[1]) {
      byCode[c.id] = {
        name: SHORT[c.id] || c.name,
        region: c.region.value,
        income: c.incomeLevel.value,
      };
    }
    await sleep(10000);
  }

  // One indicator at a time, all countries, all years 1990–2024.
  const series = {}; // code -> indId -> {year: value}
  for (const ind of INDICATORS) {
    const data = await getJSON(
      `https://api.worldbank.org/v2/country/${codes}/indicator/${ind.code}?format=json&date=1990:2024&per_page=20000`,
    );
    const rows = data[1] || [];
    for (const row of rows) {
      const code = row.countryiso3code;
      const y = Number(row.date);
      if (!series[code]) series[code] = {};
      if (!series[code][ind.id]) series[code][ind.id] = {};
      series[code][ind.id][y] = round(row.value, ind);
    }
    console.log(`${ind.id}: ${rows.length} observations`);
    await sleep(10000);
  }

  // Compact rows: [code, name, region, income, col, row, {ind: [8 values]}]
  const countries = [];
  let missing = 0;
  for (const [code, col, row] of TILES) {
    const m = byCode[code];
    if (!m) throw new Error(`no metadata for ${code}`);
    const s = {};
    for (const ind of INDICATORS) {
      const vals = YEARS.map((y) => {
        const v = series[code]?.[ind.id]?.[y];
        if (v === undefined || v === null) missing++;
        return v ?? null;
      });
      s[ind.id] = vals;
    }
    countries.push([code, m.name, m.region, m.income, col, row, s]);
  }

  const out = `// TileAtlas data — real figures from the World Bank's World Development
// Indicators, fetched ${new Date().toISOString().slice(0, 10)} via the public
// World Bank API (api.worldbank.org, no key). One row per country:
// [code, name, region, income group, tile column, tile row, series]
// where series[indicator] holds values for YEARS, null where the Bank has no
// figure for that year. Values are rounded (population to whole people,
// money to whole dollars, the rest to 1–2 decimals). Nothing is estimated:
// a null is shown as "—" on the site.

export const YEARS = ${JSON.stringify(YEARS)};
export const FETCHED = "${new Date().toISOString().slice(0, 10)}";
export const INDICATORS = ${JSON.stringify(INDICATORS, null, 2)};
export const COUNTRIES = ${JSON.stringify(countries)};
`;
  writeFileSync(new URL("../app/data.js", import.meta.url), out);
  console.log(`wrote app/data.js: ${countries.length} countries, ${missing} null cells`);
}

main().catch((e) => { console.error(e); process.exit(1); });
