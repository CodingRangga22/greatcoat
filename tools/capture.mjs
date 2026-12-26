// Takes the four screenshots from the real game, measures each one, and lays them out as the judge sees them.
// node tools/capture.mjs cover      only that one, with no contact sheet
// node tools/capture.mjs            writes screenshots/*.jpg and tmp/contact-sheet.png, and prints a table
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { openGame, repository } from './drive-the-browser.mjs';
import { measureInThePage, seenInThePage } from './measure-the-picture.mjs';

const only = process.argv.slice(2);
const LARGEST = 235 * 1024;
const SHOTS = [['cover', '1-cover'], ['map', '2-map'], ['glide', '3-glide'], ['night', '4-night']].filter(([moment]) => !only.length || only.includes(moment));
/** What must be in plain sight in each picture, and where the world keeps it. */
const LOOK_FOR = {
  cover: [['face', 'game.world.sleeper'], ['dorrie', 'game.world.dorrie'], ['cart', 'game.world.reelModel.cart'], ['mill', "game.world.landmarks.raised.find((r) => r.id === 'mill').group"], ['pull', 'game.world.pulls.group.children[0]'], ['handle', 'game.world.pulls.group.children[0].userData.tab'], ['shepherd', 'game.world.neighbours.meshes[0]'], ['neighbour in green', 'game.world.neighbours.meshes[1]'], ['neighbour in plum', 'game.world.neighbours.meshes[2]'], ['sheep', 'game.world.sheep.mesh']],
  night: [['eye', 'game.world.sleeper.userData.eye'], ['dorrie', 'game.world.dorrie']],
};
const folder = `${repository}/screenshots`;
mkdirSync(folder, { recursive: true });

/** The edges on the screen of all the land there is, hills included. */
const whereTheCoatIs = `(async () => {
  const { EDGES, metresInsideTheCoat } = await import('./src/coat/the-country-is-a-coat.js');
  const { closedLandHeight } = await import('./src/coat/land-height-from-the-coat.js');
  const { lens } = greatcoat.game.camera;
  const spot = lens.position.clone();
  const box = { left: 1e9, right: -1e9, top: 1e9, bottom: -1e9 };
  for (let x = EDGES.minX; x <= EDGES.maxX; x += 10) for (let z = EDGES.minZ; z <= EDGES.maxZ; z += 10) {
    if (metresInsideTheCoat(x, z) < 0) continue;
    spot.set(x, closedLandHeight(x, z), z).project(lens);
    const [across, down] = [Math.round((spot.x + 1) * innerWidth / 2), Math.round((1 - spot.y) * innerHeight / 2)];
    Object.assign(box, { left: Math.min(box.left, across), right: Math.max(box.right, across), top: Math.min(box.top, down), bottom: Math.max(box.bottom, down) });
  }
  return box;
})()`;

async function take([moment, file]) {
  const game = await openGame({ query: `?shot=${moment}&seed=1`, width: 1280, height: 800 });
  try {
    await game.waitFor('window.__shot && window.__shot.ready', 55);
    const measured = await game.evaluate(measureInThePage);
    const seen = {};
    measured.flags = await game.evaluate('(greatcoat.game.world.routes.flags ?? []).map((f) => ({ ...f.box, number: f.number, scale: f.scale, bare: f.bare, says: [f.time, ...f.does] }))');
    measured.pullLabel = await game.evaluate("(() => { const r = document.querySelector('.pull-label')?.getBoundingClientRect(); return r?.width ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null; })()");
    measured.sewn = await game.evaluate('[Object.keys(greatcoat.game.state.coat.sewn).length, greatcoat.game.state.joined.length]');
    if (moment === 'night') measured.wouldJoin = await game.evaluate("greatcoat.game.plan.askTheTowns(greatcoat.game.state, 'long').then((then) => then.open.filter((id) => !greatcoat.game.state.joined.includes(id)).length)");
    if (moment === 'glide') measured.coat = await game.evaluate(whereTheCoatIs);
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
  // The brightest small patch of the upper half of the night, inside the eye and anywhere else but on a label.
  const night = taken.find((t) => t.moment === 'night');
  const { whole } = night.seen.eye;
  const glare = await page.evaluate(`(() => { const c = document.createElement('canvas'); c.width = 1280; c.height = 800; const b = c.getContext('2d'); b.drawImage(document.images[3], 0, 0); const d = b.getImageData(0, 0, 1280, 400).data; const best = { eye: 0, elsewhere: 0 };
    for (let y = 0; y < 400; y += 10) for (let x = 0; x < 1280; x += 10) { if (${JSON.stringify(night.measured.boxes)}.some((r) => x + 10 > r.left && x < r.right && y + 10 > r.top && y < r.bottom)) continue; let sum = 0; for (let j = y; j < y + 10; j++) for (let i = x; i < x + 10; i++) { const k = (j * 1280 + i) * 4; sum += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; } const where = x + 10 > ${whole.left} && x < ${whole.right} && y + 10 > ${whole.top} && y < ${whole.bottom} ? 'eye' : 'elsewhere'; best[where] = Math.max(best[where], Math.round(sum / 100)); } return best; })()`);
  await page.close();
  return { means, glare };
}

// One browser at a time, so that a small machine is never asked for more than one picture at once.
const taken = [];
for (const shot of SHOTS) taken.push(await take(shot));
const { means, glare } = only.length ? {} : await layOut(taken);
const rows = [];
const check = (what, value, passes) => rows.push([passes ? 'PASS' : 'FAIL', what, value]);
const inside = (v, low, high) => v >= low && v <= high;
for (const t of taken) {
  const m = t.measured;
  check(`${t.file} file size`, `${Math.round(statSync(`${folder}/${t.file}.jpg`).size / 1024)} KB at quality ${t.quality}`, statSync(`${folder}/${t.file}.jpg`).size <= LARGEST);
  if (t.moment !== 'map') check(`${t.file} labels cover`, `${m.covered} %`, m.covered <= 21);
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
if (of('map')) checkTheMap(of('map').measured);
if (of('glide')) checkTheGlide(of('glide').measured);
if (of('night')) checkTheNight(of('night'));
if (!only.length) checkTheFourTogether();

/** Do two boxes on the screen come within this many points of each other? */
function met(a, b, room = 2) {
  return a.left < b.right + room && a.right > b.left - room && a.top < b.bottom + room && a.bottom > b.top - room;
}

function checkTheCover({ measured: cover, seen }) {
  check('cover: Dorrie and the Reel', `${cover.menderTall} % of the height`, inside(cover.menderTall, 25, 45));
  const { left, right, top, bottom } = cover.mender;
  check('cover: nothing of them cut off', `${left} to ${right} % across, ${top} to ${bottom} % down`, left > 1 && right < 99 && top > 1 && bottom < 99);
  check('cover: the face', `${cover.faceWide} % of the width`, inside(cover.faceWide, 26, 36));
  check('cover: horizon', `${cover.horizon} % from the top`, inside(cover.horizon, 34, 48));
  check('cover: the handle of the Pull in plain sight', `${seen.handle.share} %`, seen.handle.share >= 85);
  check('cover: three flags', cover.flags.map((f) => ['left', 'top', 'right', 'bottom'].map((k) => Math.round(f[k])).join(',')).join('  '), cover.flags.length === 3);
  const across = [...cover.flags].sort((a, b) => a.left - b.left);
  check('cover: flags in the order 3, 1, 2', across.map((f) => f.number).join(', '), across.map((f) => f.number).join() === '3,1,2');
  check('cover: flags at their larger size', cover.flags.map((f) => `${f.number}: ${f.scale}`).join('  '), cover.flags.every((f) => f.scale === 1.35));
  check('cover: no flag cut off', `${Math.round(across[0].left)} to ${Math.round(Math.max(...across.map((f) => f.right)))} across`, across.every((f) => f.left > 8 && f.right < 1272 && f.top > 8 && f.bottom < 792));
  const hidden = ['face', 'dorrie', 'cart', 'mill'].map((what) => [what, seen[what].behindFlags, seen[what].seen.n]);
  // Here and there a point of his skin shows between two leaves; one in a thousand is allowed for those.
  check('cover: points hidden by the flags', hidden.map(([what, n, all]) => `${what} ${n} of ${n + all}`).join(', '), hidden.every(([, n, all]) => n <= all / 1000));
  const written = cover.boxes.filter((b) => !cover.flags.some((f) => Math.abs(f.left - b.left) < 1 && Math.abs(f.top - b.top) < 1));
  check('cover: flags and everything else written', `${cover.flags.flatMap((f) => written.filter((b) => met(f, b))).length} meetings`, !cover.flags.some((f) => written.some((b) => met(f, b))));
  check('cover: each flag says three things', cover.flags.map((f) => f.says.join(' / ')).join('  '), cover.flags.every((f) => f.says.length >= 2 && f.bare >= 4));
  const inTheWay = [...cover.flags, cover.pullLabel].flatMap((a, n, all) => all.slice(n + 1).filter((b) => met(a, b)));
  check('cover: flags and the label of the Pull stand clear', `${inTheWay.length} meetings`, inTheWay.length === 0);
  const goal = cover.names.find((name) => name.startsWith('Cotton Reel Mill'));
  check('cover: the goal is named, with its distance', `${goal}, ${seen.mill.share} % of it seen`, /\d m$/.test(goal ?? '') && seen.mill.share >= 60);
  check('cover: sheep', `${seen.sheep.share} % seen, ${seen.sheep.seen.n} points`, seen.sheep.seen.n >= 250);
  const people = ['shepherd', 'neighbour in green', 'neighbour in plum'].map((who) => seen[who].seen.n);
  check('cover: three people in the fields', `${people.join(', ')} points`, people[0] >= 500 && people.every((n) => n >= 100));
}

function checkTheMap(map) {
  check('map: what each way does to people', map.key.slice(2).join(', ').replaceAll('\n', ' '), map.key.length >= 7 && map.sewn[0] >= 3);
}

function checkTheGlide(glide) {
  check('glide: landmarks named', glide.names.join(', '), glide.names.length >= 3);
  check('glide: headline', glide.key[0], glide.key[0].startsWith('6 KM²'));
  const { left, right, top, bottom } = glide.coat;
  check('glide: the whole coat, from cuff to cuff', `${left} to ${right} across, ${top} to ${bottom} down`, left >= 0 && right <= 1280 && top >= 0 && bottom <= 800);
}

function checkTheNight({ seen, measured }) {
  check('night: Dorrie', `${seen.dorrie.tall} % of the height, ${seen.dorrie.share} % seen`, seen.dorrie.tall >= 18 && seen.dorrie.share > 95 && measured.mender.bottom < 97 && measured.mender.right < 97);
  const answers = measured.key.filter((words) => /^(CLOSE|LEAVE IT|SEW IT)/.test(words));
  check('night: three answers, the third as the towns say', `${answers[2]}, and they say ${measured.wouldJoin}`, answers.length === 3 && answers[2] === `SEW IT: ${measured.wouldJoin} TOWNS JOINED FOR GOOD`);
  if (glare) check('night: brightest patch above the middle', `eye ${glare.eye}, elsewhere ${glare.elsewhere}`, glare.eye > glare.elsewhere);
}

function checkTheFourTogether() {
  const gaps = means.flatMap((a, i) => means.slice(i + 1).map((b) => Math.hypot(...a.map((v, k) => v - b[k]))));
  check('the four differ in colour', `${means.map((m) => `rgb(${m})`).join(' ')}, closest pair ${Math.round(Math.min(...gaps))} apart`, Math.min(...gaps) >= 18);
}

for (const [result, what, value] of rows) console.log(`${result}  ${what.padEnd(40)} ${value}`);
const failed = rows.filter((r) => r[0] === 'FAIL').length;
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exitCode = failed ? 1 : 0;
