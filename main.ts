// main.ts — TileAtlas hand-in program (Node 22+, standard library only).
//
// The site is plain static files under app/: index.html, style.css, main.js,
// views.js, charts.js, map.js, format.js and data.js, with no build step and
// no network at run time. This program copies app/ and screenshots/ from
// beside this file into the grader's output directory and writes
// /output/dossier.json, the summary the judge reads (screenshots, first-load
// files and bytes, and the site's source), using the vendored make.fun
// library, which must stay byte-for-byte as the kit shipped it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run must be deterministic: two runs write the same bytes. Nothing here
// reads the clock, the network, or anything outside this repository, so the
// two runs differ only if the files do.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Copy the site, then the screenshots, then build the dossier. The dossier
// is written last because buildDossier reads the copied files back from the
// output directory itself.
mkdirSync(out, { recursive: true });
cpSync(join(here, "app"), join(out, "app"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse — more than 4
// screenshots or one over 256 KiB; more than 993 files and directories in
// app/ or 16 MiB of app files. app/ counts beside /output's own 1000-entry
// cap, its screenshots/ and dossier.json.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(out, "dossier.json"), dossier);

// A short human-readable summary of what was handed in, for the run log.
const appFiles = readdirSync(join(out, "app"));
const shots = readdirSync(join(out, "screenshots")).filter((f) => statSync(join(out, "screenshots", f)).isFile());
console.log(`TileAtlas: ${appFiles.length} files in app/, ${shots.length} screenshots, dossier ${dossier.length} bytes`);
