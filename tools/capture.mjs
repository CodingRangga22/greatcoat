// Takes the four screenshots from the real game, measures each one, and lays them out as the judge sees them.
// node tools/capture.mjs            writes screenshots/*.jpg and tmp/contact-sheet.png, and prints a table
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { openGame, repository } from './drive-the-browser.mjs';
import { measureInThePage } from './measure-the-picture.mjs';

const LARGEST = 235 * 1024;
const SHOTS = [['cover', '1-cover'], ['map', '2-map'], ['glide', '3-glide'], ['night', '4-night']];
const folder = `${repository}/screenshots`;
mkdirSync(folder, { recursive: true });

async function take([moment, file]) {
  const game = await openGame({ query: `?shot=${moment}&seed=1`, width: 1280, height: 800 });
  try {
    await game.waitFor('window.__shot && window.__shot.ready', 55);
    const measured = await game.evaluate(measureInThePage);
    let picture;
    let quality = 94;
    do {
      picture = await game.screenshot({ format: 'jpeg', quality });
      quality -= 3;
    } while (picture.length > LARGEST && quality > 40);
    writeFileSync(`${folder}/${file}.jpg`, picture);
    return { moment, file, picture, quality: quality + 3, measured, errors: game.errors.filter((e) => !e.includes('X4122')), outside: game.outside };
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
const means = await layOut(taken);
const rows = [];
const check = (what, value, passes) => rows.push([passes ? 'PASS' : 'FAIL', what, value]);
const inside = (v, low, high) => v >= low && v <= high;
for (const t of taken) {
  const m = t.measured;
  check(`${t.file} file size`, `${Math.round(statSync(`${folder}/${t.file}.jpg`).size / 1024)} KB at quality ${t.quality}`, statSync(`${folder}/${t.file}.jpg`).size <= LARGEST);
  if (t.moment !== 'map') check(`${t.file} labels cover`, `${m.covered} %`, m.covered <= (t.moment === 'cover' ? 14 : 20));
  check(`${t.file} smallest words`, `${m.smallest} px`, m.smallest >= 19.9);
  check(`${t.file} words of 40 px and over`, `${m.keyWords}: ${m.key.join(' | ')}`, m.keyWords <= 25);
  check(`${t.file} contrast`, `${m.contrast} (${m.faintest})`, m.contrast >= 3);
  check(`${t.file} overlaps`, m.overlaps.join('; ') || 'none', !m.overlaps.length);
  check(`${t.file} console and outside requests`, [...new Set(t.errors), ...t.outside].join(' ').slice(0, 300) || 'none', !t.errors.length && !t.outside.length);
  check(`${t.file} drawing`, `${m.drawn.calls} calls, ${m.drawn.triangles} triangles`, m.drawn.calls < 350 && m.drawn.triangles < 1.2e6);
  rows.push(['    ', `${t.file} layout`, JSON.stringify({ moths: m.moths, mender: m.mender, face: m.face, horizon: m.horizon, names: m.names, areas: m.areas, strip: m.strip })]);
}
const cover = taken[0].measured;
check('cover: Dorrie and the Reel', `${cover.menderTall} % of the height`, inside(cover.menderTall, 18, 24));
check('cover: the face', `${cover.faceWide} % of the width`, inside(cover.faceWide, 26, 36));
check('cover: horizon', `${cover.horizon} % from the top`, inside(cover.horizon, 34, 44));
const gaps = means.flatMap((a, i) => means.slice(i + 1).map((b) => Math.hypot(...a.map((v, k) => v - b[k]))));
check('the four differ in colour', `${means.map((m) => `rgb(${m})`).join(' ')}, closest pair ${Math.round(Math.min(...gaps))} apart`, Math.min(...gaps) >= 18);
for (const [result, what, value] of rows) console.log(`${result}  ${what.padEnd(40)} ${value}`);
const failed = rows.filter((r) => r[0] === 'FAIL').length;
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exitCode = failed ? 1 : 0;
