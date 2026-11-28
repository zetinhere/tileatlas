// shoot.mjs — take TileAtlas screenshots in headless Chromium and convert to
// JPEG q82 (each <= 256 KiB). Run from the repo root with the dev server up:
//   node serve.ts --port 8123 &  node tools/shoot.mjs
// Shots (see shots.json): home map cover, country page, compare page, phone.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const BASE = "http://localhost:8123";
const OUT = new URL("../screenshots", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const SHOTS = [
  { file: "1-home.jpg", path: "#/?ind=pop", w: 1280, h: 800 },
  { file: "2-country.jpg", path: "#/country/CHN?ind=gdp", w: 1280, h: 800 },
  { file: "3-compare.jpg", path: "#/compare?c=USA,CHN,IND", w: 1280, h: 800 },
  { file: "4-country-phone.jpg", path: "#/country/JPN?ind=life", w: 390, h: 844 },
];

for (const s of SHOTS) {
  const png = `/tmp/tileatlas-${s.file}.png`;
  execFileSync(CHROME, [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
    `--window-size=${s.w},${s.h}`, "--virtual-time-budget=9000",
    `--screenshot=${png}`, `${BASE}/${s.path}`,
  ], { stdio: "ignore" });
  // Convert to JPEG q82 and check the size cap.
  execFileSync("python3", ["-c",
    `from PIL import Image; im=Image.open(${JSON.stringify(png)}).convert("RGB"); im.save(${JSON.stringify(`${OUT}/${s.file}`)}, quality=82)`,
  ], { stdio: "ignore" });
  const bytes = statSync(`${OUT}/${s.file}`).size;
  console.log(`${s.file}: ${s.w}x${s.h} ${bytes} bytes ${bytes <= 262144 ? "OK" : "OVER 256 KiB!"}`);
}
console.log("shots:", readdirSync(OUT).filter((f) => statSync(`${OUT}/${f}`).isFile()));
