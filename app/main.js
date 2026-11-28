// main.js — TileAtlas router and search. Hash routes:
//   #/                     world tile map (?ind=<id> colours it)
//   #/country/<CODE>       one country's profile (?ind=<id> picks its chart)
//   #/compare?c=USA,CHN   up to three countries side by side
//   #/rankings?ind=<id>    league table on one indicator
//   #/records              the record book
//   #/stories              three data stories
//   #/about                sources and method
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.
import { COUNTRIES } from "./data.js";
import { byCode, esc } from "./format.js";
import { about, compare, country, home, missing, rankings, records, stories } from "./views.js";

const app = document.getElementById("app");

function parseHash() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [pathPart, queryPart] = raw.split("?");
  const query = new URLSearchParams(queryPart || "");
  return { path: pathPart, query };
}

function render() {
  window.__shotReady = false;
  const { path, query } = parseHash();
  const ind = query.get("ind") || undefined;
  let html;
  let title = "TileAtlas — the world in tiles";
  const m = path.match(/^\/country\/([A-Za-z]{3})$/);
  if (path === "/" || path === "") {
    html = home(ind || "pop");
  } else if (m) {
    const code = m[1].toUpperCase();
    html = country(code, ind);
    if (byCode[code]) title = `${byCode[code][1]} — TileAtlas`;
  } else if (path === "/compare") {
    const codes = (query.get("c") || "USA,CHN,IND").split(",").map((s) => s.trim().toUpperCase());
    html = compare(codes);
    title = "Compare countries — TileAtlas";
  } else if (path === "/rankings") {
    html = rankings(ind || "pop");
    title = "Rankings — TileAtlas";
  } else if (path === "/records") {
    html = records();
    title = "World records — TileAtlas";
  } else if (path === "/stories") {
    html = stories();
    title = "Data stories — TileAtlas";
  } else if (path === "/about") {
    html = about();
    title = "About — TileAtlas";
  } else {
    html = missing();
  }
  document.title = title;
  app.innerHTML = html;
  // Mark the current nav link.
  document.querySelectorAll(".site-nav a").forEach((a) => {
    const href = a.getAttribute("href");
    a.classList.toggle("current", href === `#${path}` || (path === "/" && href === "#/"));
  });
  // Compare selects re-render the page with new picks.
  document.querySelectorAll("#compare-form select").forEach((sel) => {
    sel.addEventListener("change", () => {
      const picks = [...document.querySelectorAll("#compare-form select")]
        .map((s) => s.value).filter(Boolean);
      location.hash = `#/compare?c=${picks.join(",")}`;
    });
  });
  window.scrollTo(0, 0);
  // Screenshot aid: ?shot=map scrolls the tile map into view so a cover shot
  // shows the whole world at once; ?shot=<selector> scrolls to any section.
  const shot = query.get("shot");
  if (shot === "map") {
    const el = document.querySelector(".map-section");
    if (el) el.scrollIntoView();
  } else if (shot) {
    const el = document.querySelector(shot);
    if (el) el.scrollIntoView();
  }
  window.__shotReady = true;
}

// Header search: type a country name, pick from the matches.
const searchInput = document.getElementById("search");
const searchResults = document.getElementById("search-results");
function runSearch() {
  const q = searchInput.value.trim().toLowerCase();
  if (q.length < 2) { searchResults.innerHTML = ""; searchResults.hidden = true; return; }
  const hits = COUNTRIES.filter(
    (c) => c[1].toLowerCase().includes(q) || c[0].toLowerCase().startsWith(q),
  ).slice(0, 8);
  searchResults.innerHTML = hits.length
    ? hits.map((c) => `<li><a href="#/country/${c[0]}"><b>${c[0]}</b> ${esc(c[1])}</a></li>`).join("")
    : `<li class="no-hit">No country matches "${esc(searchInput.value.trim())}".</li>`;
  searchResults.hidden = false;
}
searchInput.addEventListener("input", runSearch);
searchInput.addEventListener("focus", runSearch);
document.addEventListener("click", (e) => {
  if (!e.target.closest(".search-box")) { searchResults.hidden = true; }
});
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const firstHit = searchResults.querySelector("a");
    if (firstHit) location.hash = firstHit.getAttribute("href");
  }
  if (e.key === "Escape") { searchResults.hidden = true; searchInput.blur(); }
});

window.addEventListener("hashchange", render);
render();
