// main.ts — the hand-in program for the Black Friday deal finder entry.
//
// It gathers the finished site and hands it to the grader: app/ (the static
// deal finder) and screenshots/ (real renders of it) are copied from beside
// this file into the output directory, and dossier.json is written there
// with buildDossier from the kit's vendor/makefun-frontend.ts, so the judge
// can read the site's text and pictures from one file.
//
// Run it locally with `MAKEFUN_OUTPUT_DIR=out node main.ts`; outside the
// grader that variable stands in for /output. serve.ts is the local preview
// server and is not part of the hand-in. Node 22 standard library only.

import { cp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

await mkdir(OUT, { recursive: true });
await cp(join(HERE, "app"), join(OUT, "app"), { recursive: true });
await cp(join(HERE, "screenshots"), join(OUT, "screenshots"), { recursive: true });

const dossier = buildDossier(OUT, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
await writeFile(join(OUT, "dossier.json"), dossier);
console.log(`Wrote ${OUT}/dossier.json (${dossier.length} bytes)`);
