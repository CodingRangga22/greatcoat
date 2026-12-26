// Hands GREATCOAT in: copies game/ and screenshots/ to the output folder and writes the dossier
// that the judge's view is made from. Node standard library only. Two runs write the same bytes.
import { cpSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repository = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The limits the scorer applies; only the text limit changes what the dossier says.
const limits = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyFolder(name: string): void {
  const target = join(destination, name);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(repository, name), target, { recursive: true });
}

mkdirSync(destination, { recursive: true });
copyFolder('game');
copyFolder('screenshots');

const dossierPath = join(destination, 'dossier.json');
writeFileSync(dossierPath, buildDossier(destination, limits));
console.log(`GREATCOAT handed in: dossier.json is ${statSync(dossierPath).size} bytes`);
