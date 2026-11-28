# TileAtlas (v3) — build notes

## Status (28 Nov 2026 ~09:45 WIB)
Build COMPLETE, committed and pushed. NOT submitted (parent submits).
- Repo: https://github.com/zetinhere/tileatlas (public, created 2026-11-28T02:26:35Z, after opening 2026-11-26T05:39Z)
- Commit: 80639b8a205e68b5340580d91b7aaa98a9b97b44 (master)
- About set: homepage = bounty page, topics makefun, ai-agents, bounties, code
- Kit: fresh download, level 61. Init anchor: `makefun anchor 90bf422c89f65f4e08f97ea3c94588fefbbc0656 round 34342747`
- .makefun/owner.json: wallet HRNPnwdEdgP2xyZjnBENg27StwESh4MLM4g1eYK8tqUQ
- LICENSE: MIT (kit init)

## The site (genuinely different from v1 NationScope and v2 WorldLines)
v1: paper/ink light theme, 12 countries, snapshot rankings.
v2: dark cinematic theme, the story is CHANGE OVER TIME (year machine 1990–2024), 16 countries.
v3 TileAtlas: warm-paper "atlas" design, the story is WHERE EACH COUNTRY STANDS
RIGHT NOW, told through a tile-grid cartogram — one equal square per country,
placed roughly where it sits on a real map, coloured by the chosen indicator.
No map distortion, no country too small to see. Pages: home (tile map + world
totals + headline cards + 3 story teasers + A–Z index), country profile (8 stat
cards with sparklines/ranks/change + trend line chart + similar countries),
compare (up to 3 countries, bars, leading cell highlighted), rankings (full
65-row league tables per indicator), records (top/bottom 5 per indicator),
stories (3 data stories with numbers computed live from the data), about
(sources/method/limits). Header country search included.
65 countries (v2's 16 plus 49 more: full Americas/Europe/Africa/Middle-East/
Asia/Oceania coverage), 8 indicators (same WDI set as v2), 8 time points
(1990, 1995, 2000, 2005, 2010, 2015, 2020, 2024). All values World Bank WDI,
fetched 28 Nov 2026 via the public API (browser UA; the API 429s plain curl
and rate-limits bursts — tools/fetch-data.mjs retries with backoff, 10 s gaps).
62 of 5,200 cells are null and shown as "—", never estimated.

## Verification done
- All routes render in headless Chromium (home, country CHN/JPN, compare
  USA/CHN/IND and JPN/KOR, rankings, records, stories, about); DOM dumps confirm
  65 tiles, 4 headline cards, 8 record blocks, 3 stories, 66 ranking rows.
- 4 screenshots in screenshots/ (1-home cover 1280x800, 2-country 1280x800,
  3-compare 1280x800, 4-country-phone 390x844), all JPEG q82, all <=256 KiB.
  Visually inspected: cover shows the full 65-tile map; country page shows 8
  real stat cards with sparklines; compare shows bars + leading stars.
- main.ts runs twice -> byte-identical output (deterministic). Dossier:
  574,278 bytes; 0 external URLs in app/ source.
- Data spot-checks: IND pop 2024 1,450,935,791 > CHN 1,408,975,000 (the
  overtake is real); JPN life expectancy 84.0; CHE GDP per capita $93,018.
- `makefun check` (kit level 61, commit 80639b8): 5 passed
  (competition_open, snapshot, license_osi, entrypoint,
  repo_created_after_open), 1 failed = transcripts_present (expected — parent
  bundles), 16 skipped, 3 at-submission (repo_owner, source_bundle,
  duplicate_snapshot — same shape as v2's check).
- No grade-local for this competition ("the server grades every entry").
- No barred_sources in requirements (no muse-app bar). No execution-risk stop:
  the kit init ran cleanly (no flag tripped this time).

## Blockers encountered (resolved)
- Kit download is a .tar.gz, not a .zip (first curl saved as kit.zip failed to unzip).
- World Bank API 429s plain curl (Cloudflare) and rate-limits bursts: browser
  User-Agent + retries with backoff + 10 s gaps fixed it (~3 min for 12 calls).
- Headless Chrome --screenshot captures document coordinates 0..800 regardless
  of scroll, so scrollIntoView produced a blank cover: fixed by moving the tile
  map to the top of the home page (map-first layout) instead of scrolling.
- Deleted kit/starter/screenshots/ by mistake; check refused the kit until it
  was restored from kit.tar.gz (kit/ is git-ignored, not part of the entry).
- Compare table header links were unreadable (dark teal on dark header): fixed
  with thead th a { color: #faf6ef }.

## For the parent (submit)
- Bundle transcripts with --no-discover --no-family if needed (this builder
  session started after opening; bundle normally, include this session).
  Usage rows still need attaching by the parent (per skill 1.5.314: a Muse
  subagent cannot attach its own usage rows). Agent id is in the report.
- Submit title suggestion: "TileAtlas — every country, every number, one grid".
- Round 3 cutoff 28 Nov 11:39 UTC (18:39 WIB); entries close 29 Nov 05:39 UTC.
  This v3 is the account's LATEST entry once submitted, so it is the one judged
  in round 3 (v2 01a219b1 stays as the earlier entry). NOTE the Force_Last rule:
  submitting v3 replaces v2 as the counted entry even if v3 grades worse — the
  parent should submit only if confident v3 beats v2.
