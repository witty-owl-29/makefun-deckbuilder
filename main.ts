// main.ts — Lantern River hand-in program. Copies game/ and screenshots/ from
// this repository to the output directory and writes dossier.json with the
// kit's buildDossier. Runs on Node 22 with the standard library only.
// The output directory itself is never deleted: the grader mounts an empty
// directory there, so this program only creates directories and copies files.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(name) {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function main() {
  mkdirSync(outputDir, { recursive: true });
  copyEntryTree('game');
  copyEntryTree('screenshots');
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

main();
