// Counts what is really in the game, checks that every placed thing stands on dry land in its own region,
// and checks that file names, README and the counter strip quote the same numbers as the data.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { repository } from './drive-the-browser.mjs';
import { REGIONS, metresInsideTheCoat, regionOfTheCoatAt, squareKilometresOfCoat } from '../game/src/coat/the-country-is-a-coat.js';
import { closedLandHeight, lakeAt } from '../game/src/coat/land-height-from-the-coat.js';
import { LANDMARKS } from '../game/src/landmarks/24-landmarks.js';
import { ZIPS, metresOfZip, nearestZip } from '../game/src/zips/12-zips.js';
import { BUTTONS } from '../game/src/zips/buttons-bridge-the-gap.js';
import { ERRANDS } from '../game/src/errands/36-errands.js';
import { ERRAND_KINDS, stepsOf } from '../game/src/errands/errand-kinds.js';
import { UPGRADES } from '../game/src/errands/rewards-and-upgrades.js';
import { THINGS_TO_NOTICE } from '../game/src/notice/72-things-to-notice.js';
import { TOWNS } from '../game/src/towns/8-towns-one-in-each-region.js';
import { COATS_THAT_CAN_BE_MADE } from '../game/src/zips/sew-it-open-or-shut-for-good.js';
import { ROADS, piecesOf } from '../game/src/routes/roads-cut-by-open-zips.js';

const problems = [];
const expect = (ok, words) => { if (!ok) problems.push(words); };

const standsWell = (name, x, z, margin = 8) => {
  expect(metresInsideTheCoat(x, z) > margin, `${name} is ${Math.round(metresInsideTheCoat(x, z))} m inside the coat`);
  const lake = lakeAt(x, z);
  expect(!lake || closedLandHeight(x, z) >= lake.level, `${name} is in ${lake?.name}`);
};
for (const l of LANDMARKS) standsWell(`the stop at ${l.name}`, ...l.stop);
for (const t of THINGS_TO_NOTICE) {
  standsWell(t.id, t.x, t.z);
  expect(regionOfTheCoatAt(t.x, t.z) === t.region, `${t.id} stands in ${regionOfTheCoatAt(t.x, t.z)}`);
  const zip = nearestZip(t.x, t.z);
  expect(!zip || Math.abs(zip.across) > 25 || zip.s < 0 || zip.s > zip.zip.length, `${t.id} stands on ${zip?.zip.name}`);
}
for (const e of ERRANDS) for (const s of stepsOf(e)) standsWell(`${e.id}, ${s.deed}`, s.x, s.z);
for (const road of ROADS) for (const p of piecesOf({ line: road.walk }, 12)) standsWell(`${road.name} at ${Math.round(p.ax)}, ${Math.round(p.az)}`, p.ax, p.az, 2);
for (const t of TOWNS) for (const [what, [x, z]] of [['green', t.green], ['edge', t.edge]]) standsWell(`the ${what} of ${t.name}`, x, z, 2);
for (const region of REGIONS) expect(TOWNS.filter((t) => t.region === region.id).length === 1, `${region.name} does not have one town`);
for (const region of REGIONS) expect(THINGS_TO_NOTICE.filter((t) => t.region === region.id).length === 9, `${region.name} does not have 9 things to notice`);
for (const [kind, { count }] of Object.entries(ERRAND_KINDS)) expect(ERRANDS.filter((e) => e.kind === kind).length === count, `${kind} errands are not ${count}`);

export const counts = {
  regions: REGIONS.length, landmarks: LANDMARKS.length, zips: ZIPS.length, buttons: BUTTONS.length, errands: ERRANDS.length,
  notice: THINGS_TO_NOTICE.length, upgrades: UPGRADES.length, roads: ROADS.length,
  crossings: ((LANDMARKS.length * (LANDMARKS.length - 1)) / 2) * 5,
  towns: TOWNS.length, coats: COATS_THAT_CAN_BE_MADE,
};
console.log(counts, `${squareKilometresOfCoat().toFixed(2)} km2 of coat, ${(metresOfZip / 1000).toFixed(1)} km of zip`);

const source = join(repository, 'game', 'src');
const files = readdirSync(source, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.js'));
for (const [file, n] of [['zips/12-zips.js', counts.zips], ['landmarks/24-landmarks.js', counts.landmarks], ['errands/36-errands.js', counts.errands], ['notice/72-things-to-notice.js', counts.notice]]) {
  expect(files.includes(file), `${file} is missing`);
  expect(Number(file.match(/\/(\d+)-/)[1]) === n, `${file} should say ${n}`);
}
const sizes = files.map((f) => statSync(join(source, f)).size);
console.log(`${files.length} source files, ${Math.round(sizes.reduce((a, b) => a + b, 0) / 1024)} KB, largest ${Math.round(Math.max(...sizes) / 1024)} KB, smallest ${Math.min(...sizes)} bytes`);

for (const name of ['README.md', 'SUBMIT.md']) {
  const path = join(repository, name);
  if (!existsSync(path)) continue;
  const text = readFileSync(path, 'utf8');
  for (const [words, n] of [['landmarks', counts.landmarks], ['zips', counts.zips], ['buttons', counts.buttons], ['errands', counts.errands], ['things to notice', counts.notice], ['proven crossings', counts.crossings], ['towns', counts.towns], ['different coats', counts.coats]]) {
    for (const [, said] of text.matchAll(new RegExp(`(\\d[\\d,]*) ${words}`, 'g'))) expect(Number(said.replaceAll(',', '')) === n, `${name} says ${said} ${words}, the data says ${n}`);
  }
}
for (const p of problems) console.log('FAIL', p);
console.log(problems.length ? `${problems.length} problems` : 'PASS: every count and every place agrees with the data');
if (problems.length) process.exitCode = 1;
