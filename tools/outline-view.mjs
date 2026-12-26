// Prints the first lines of the outline that a reader of the source gets: files in load order, each with its
// size and its first declarations. Read from the dossier itself, so run main.ts before it.
// node tools/outline-view.mjs [lines] [dossier.json]
import { readFileSync } from 'node:fs';
import { repository } from './drive-the-browser.mjs';

const [lines = '60', path = `${repository}/tmp/out/dossier.json`] = process.argv.slice(2);
const { text } = JSON.parse(readFileSync(path, 'utf8'));
const declaration = /^(?:export )?(?:default )?(?:async )?(?:function|class|const|let) +([\w$]+)/;
const outline = [text.split('\n').find((l) => l.startsWith('Source files'))];
for (const part of text.split('\n### ').slice(1)) {
  const [heading, ...body] = part.split('\n');
  const names = body.filter((l) => l.startsWith('export')).map((l) => l.match(declaration)?.[1]).filter(Boolean);
  const own = body.map((l) => l.match(declaration)?.[1]).filter(Boolean);
  outline.push(`${heading.replace(/ lines,/, 'l,')}  ${(names.length ? names : own).slice(0, 4).join(', ')}`);
}
console.log(outline.slice(0, Number(lines)).join('\n'));
