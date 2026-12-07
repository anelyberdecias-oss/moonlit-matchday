// Moonlit Matchday — hand-in program (Node 22, standard library only).
//
// The game itself lives in game/ as plain static files a desktop browser
// opens offline. This program copies game/ and screenshots/ into the output
// directory and writes dossier.json there with the vendored make.fun
// library, byte for byte as the gate will rebuild it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for a game entry: at most 4 screenshots of 256 KiB each,
// at most 993 entries and 48 MiB under game/, paths of at most 1000 bytes,
// and the dossier's source text capped at 160 KiB.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageFiles(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoDir, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): boolean {
  try {
    const dossier = buildDossier(outputDir, gateCaps);
    const target = join(outputDir, 'dossier.json');
    writeFileSync(target, dossier);
    console.log(`main.ts: Moonlit Matchday staged; dossier.json is ${statSync(target).size} bytes.`);
    return true;
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      return false;
    }
    throw err;
  }
}

stageFiles();
if (!writeDossier()) {
  process.exitCode = 1;
}
