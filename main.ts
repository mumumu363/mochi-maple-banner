// Hand-in program for "Mochi and the Maple Banner", a turn-based tactics
// game entered in make.fun's best-turn-based-tactics-game bounty.
// It copies game/ and screenshots/ beside this file into the output
// directory and writes dossier.json with the kit's vendored library,
// exactly the layout the sealed gate expects. Node 22, standard library
// only, no network: the same bytes come out on every run.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const GAME_NAME = 'Mochi and the Maple Banner';
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The entry is only the game, its four screenshots, and the dossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
}

copyEntry();
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('dossier written for ' + GAME_NAME);
