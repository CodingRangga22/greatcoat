// Takes the four screenshots from the real game, measures each one, and lays them out as the judge sees them.
// node tools/capture.mjs cover      only that one, with no contact sheet
// node tools/capture.mjs            writes screenshots/*.jpg and tmp/contact-sheet.png, and prints a table
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { openGame, repository } from './drive-the-browser.mjs';
import { measureInThePage, seenInThePage } from './measure-the-picture.mjs';

const only = process.argv.slice(2);
const LARGEST = 235 * 1024;
const SHOTS = [['cover', '1-cover'], ['map', '2-map'], ['glide', '3-glide'], ['ending', '4-ending']].filter(([moment]) => !only.length || only.includes(moment));
/** What must be in plain sight in each picture, and where the world keeps it. */
const LOOK_FOR = {
  cover: [['pull', 'game.world.pulls.group.children[0]'], ['dorrie', 'game.world.dorrie'], ['turf in the air', 'game.world.tearing.clods'], ['carter', 'game.world.carters.waiting'], ['people waving', 'game.world.townspeople.meshes[0][1]'], ['sheep', 'game.world.sheep.mesh']],
  glide: [['carts', 'game.world.carters.trotting'], ['stitches', 'game.world.stitches.group'], ['dorrie', 'game.world.dorrie']],
  ending: [['eyes', 'game.world.waking.eyes'], ['snow', 'game.world.waking.snow'], ['people cheering', 'game.world.waking.crowd.group'], ['dorrie', 'game.world.dorrie']],
};
const folder = `${repository}/screenshots`;
mkdirSync(folder, { recursive: true });

async function take([moment, file]) {
  const game = await openGame({ query: `?shot=${moment}&seed=1`, width: 1280, height: 800 });
  try {
    await game.waitFor('window.__shot && window.__shot.ready', 55);
    const measured = await game.evaluate(measureInThePage);
    const seen = {};
    measured.flags = await game.evaluate('(greatcoat.game.world.routes.flags ?? []).map((f) => f.box)');
    measured.sewn = await game.evaluate('[Object.keys(greatcoat.game.state.coat.sewn).length, greatcoat.game.state.joined.length]');
    for (const [what, where] of LOOK_FOR[moment] ?? []) seen[what] = await game.evaluate(seenInThePage(where));
    let picture;
    let quality = 94;
    do {
      picture = await game.screenshot({ format: 'jpeg', quality });
      quality -= 3;
    } while (picture.length > LARGEST && quality > 40);
    writeFileSync(`${folder}/${file}.jpg`, picture);
    return { moment, file, picture, quality: quality + 3, measured, seen, errors: game.errors.filter((e) => !e.includes('X4122')), outside: game.outside };
  } finally {
    await game.close();
  }
}

/** Has the browser lay the pictures out: the cover at 768 x 480 and the other three below it. */
async function layOut(taken) {
  const page = await openGame({ query: 'style.css', width: 768, height: 640 });
  const img = (p, w, h) => `<img style="width:${w}px;height:${h}px;display:block" src="data:image/jpeg;base64,${p.toString('base64')}">`;
  const body = `<body style="margin:0;background:#111">${img(taken[0].picture, 768, 480)}<div style="display:flex;gap:9px;margin-top:2px">${taken.slice(1).map((t) => img(t.picture, 250, 156)).join('')}</div></body>`;
  await page.evaluate(`document.documentElement.innerHTML = ${JSON.stringify(body)}`);
  await page.sleep(400);
  writeFileSync(`${repository}/tmp/contact-sheet.png`, await page.screenshot({ format: 'png' }));
  const means = await page.evaluate(`[...document.images].map((i) => { const c = document.createElement('canvas'); c.width = c.height = 8; const b = c.getContext('2d'); b.drawImage(i, 0, 0, 8, 8); const d = b.getImageData(0, 0, 8, 8).data; const m = [0, 0, 0]; for (let k = 0; k < 256; k++) if (k % 4 < 3) m[k % 4] += d[k] / 64; return m.map(Math.round); })`);
  await page.close();
  return means;
}

const taken = await Promise.all(SHOTS.map(take));
const means = only.length ? [] : await layOut(taken);
const rows = [];
const check = (what, value, passes) => rows.push([passes ? 'PASS' : 'FAIL', what, value]);
const inside = (v, low, high) => v >= low && v <= high;
for (const t of taken) {
  const m = t.measured;
  check(`${t.file} file size`, `${Math.round(statSync(`${folder}/${t.file}.jpg`).size / 1024)} KB at quality ${t.quality}`, statSync(`${folder}/${t.file}.jpg`).size <= LARGEST);
  if (t.moment !== 'map') check(`${t.file} labels cover`, `${m.covered} %`, m.covered <= (t.moment === 'cover' ? 13 : 20));
  check(`${t.file} smallest words`, `${m.smallest} px`, m.smallest >= 19.9);
  check(`${t.file} words of 40 px and over`, `${m.keyWords}: ${m.key.join(' | ')}`, m.keyWords <= 25);
  check(`${t.file} contrast`, `${m.contrast} (${m.faintest})`, m.contrast >= 3);
  check(`${t.file} overlaps`, m.overlaps.join('; ') || 'none', !m.overlaps.length);
  check(`${t.file} console and outside requests`, [...new Set(t.errors), ...t.outside].join(' ').slice(0, 300) || 'none', !t.errors.length && !t.outside.length);
  check(`${t.file} drawing`, `${m.drawn.calls} calls, ${m.drawn.triangles} triangles`, m.drawn.calls < 380 && m.drawn.triangles < 1.3e6);
  rows.push(['    ', `${t.file} layout`, JSON.stringify({ moths: m.moths, mender: m.mender, face: m.face, horizon: m.horizon, names: m.names, areas: m.areas, strip: m.strip })]);
}
const of = (moment) => taken.find((t) => t.moment === moment);
if (of('cover')) checkTheCover(of('cover'));
if (!only.length) checkTheRest();
function checkTheCover({ measured: cover, seen }) {
  check('cover: the face', `${cover.faceWide} % of the width`, inside(cover.faceWide, 26, 40));
  check('cover: horizon', `${cover.horizon} % from the top`, inside(cover.horizon, 26, 44));
  check('cover: the Pull in plain sight', `${seen.pull.share} %, ${seen.pull.tall} % of the height`, seen.pull.share >= 80 && seen.pull.tall >= 20);
  const pull = seen.pull.whole;
  check('cover: three flags, none behind the Pull', cover.flags.map((f) => `${Math.round(f.left)},${Math.round(f.top)}`).join('  '), cover.flags.length === 3 && cover.flags.every((f) => f.right < pull.left || f.left > pull.right || f.bottom < pull.top || f.top > pull.bottom));
  check('cover: Dorrie on it', `${seen.dorrie.share} % seen, ${seen.dorrie.tall} % of the height`, seen.dorrie.share >= 80);
  for (const [who, least] of [['turf in the air', 9000], ['carter', 500], ['people waving', 150], ['sheep', 250]]) check(`cover: ${who}`, `${seen[who].share} % seen, ${seen[who].seen.n} points`, seen[who].seen.n >= least);
}

function checkTheRest() {
  const [map, glide, ending] = [of('map'), of('glide'), of('ending')];
  check('map: what each way does to people', map.measured.key.slice(2).join(', ').replaceAll('\n', ' '), map.measured.key.length >= 7 && map.measured.sewn[0] >= 3);
  check('glide: headline is true', `${glide.measured.key[0]}, and the state says ${glide.measured.sewn}`, glide.measured.key[0] === `${glide.measured.sewn[0]} ZIPS SEWN, ${glide.measured.sewn[1]} OF 8 TOWNS JOINED`);
  check('glide: carts and stitches', `${glide.seen.carts.seen.n} and ${glide.seen.stitches.seen.n} points`, glide.seen.carts.seen.n > 700 && glide.seen.stitches.seen.n > 3000);
  check('ending: Dorrie', `${ending.seen.dorrie.tall} % of the height, ${ending.seen.dorrie.share} % seen`, ending.seen.dorrie.tall >= 17 && ending.seen.dorrie.share > 95);
  check('ending: both his eyes', `${ending.seen.eyes.share} % seen`, ending.seen.eyes.share > 55 && ending.seen.eyes.seen.right - ending.seen.eyes.seen.left > 250);
  check('ending: people and snow', `${ending.seen['people cheering'].seen.n} and ${ending.seen.snow.seen.n} points`, ending.seen['people cheering'].seen.n > 15000 && ending.seen.snow.seen.n > 9000);
  const gaps = means.flatMap((a, i) => means.slice(i + 1).map((b) => Math.hypot(...a.map((v, k) => v - b[k]))));
  check('the four differ in colour', `${means.map((m) => `rgb(${m})`).join(' ')}, closest pair ${Math.round(Math.min(...gaps))} apart`, Math.min(...gaps) >= 18);
}
for (const [result, what, value] of rows) console.log(`${result}  ${what.padEnd(40)} ${value}`);
const failed = rows.filter((r) => r[0] === 'FAIL').length;
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exitCode = failed ? 1 : 0;
