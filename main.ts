// Senja Grand Prix — make.fun entry program (Node 22, standard library only).
//
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with buildDossier from
// vendor/makefun-game.ts. Runs twice in the grader; both runs must write
// the same bytes, so every step below is deterministic: fixed copy order,
// no timestamps, no randomness.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

function copyTreeSorted(source, target) {
  mkdirSync(target, { recursive: true });
  const entries = readdirSync(source).sort();
  for (const name of entries) {
    const from = join(source, name);
    const to = join(target, name);
    const info = statSync(from);
    if (info.isDirectory()) {
      copyTreeSorted(from, to);
    } else if (info.isFile()) {
      cpSync(from, to);
    }
  }
}

function clearDirContents(dir) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  // Never remove the output directory itself: in the grader it is a
  // root-owned mount point (/output) that this process cannot recreate.
  // Remove only the entries inside it, one by one.
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function main() {
  clearDirContents(outputDir);
  copyTreeSorted(join(repoRoot, "game"), join(outputDir, "game"));
  copyTreeSorted(join(repoRoot, "screenshots"), join(outputDir, "screenshots"));
  const dossier = buildDossier(outputDir, { text_max_bytes: 163840 });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`Senja Grand Prix: wrote ${outputDir} (${dossier.length} byte dossier)`);
}

main();
