// Plays from a cleared save to each of the three endings and earns every one of them, at two window sizes: the last
// walk, the key at the Chin and the choice are real key presses. Only the long roads between places are skipped.
// node tools/play-the-endings.mjs [width] [height]
import { openGame } from './drive-the-browser.mjs';

const sizes = process.argv[2] ? [process.argv.slice(2, 4).map(Number)] : [[1280, 800], [1920, 1080]];
const ENDINGS = [['sleep-on', 'Digit1'], ['wake-him', 'Digit2'], ['take-it-in', 'Digit3']];
const KEY = { KeyW: 87, KeyE: 69, Enter: 13, Digit1: 49, Digit2: 50, Digit3: 51 };

/** Runs in the page: does what the ending asks for, a day at a time, and waits for the morning of First Frost. */
const earnIt = (id) => `(async () => {
  const files = ['shots/four-real-moments', 'errands/36-errands', 'errands/doing-an-errand', 'landmarks/24-landmarks', 'play/keys-and-mouse', 'play/doing-the-deed', 'zips/buttons-bridge-the-gap', 'zips/12-zips', 'zips/ride-the-pull', 'notice/72-things-to-notice', 'zips/unzip-the-land-to-get-through', 'routes/travel-graph'];
  const { doErrand, goTo, ERRANDS, NO_WISH, doTheDeed, BUTTONS, ZIPS, THINGS_TO_NOTICE, furthestPull, besideThePull, landmarkById } = Object.assign({}, ...await Promise.all(files.map((f) => import('./src/' + f + '.js'))));
  const { game } = greatcoat;
  const s = game.state;
  const trouble = [];
  const run = (seconds, wish = {}) => { for (let k = 0; k < seconds * 30; k += 1) game.step({ ...NO_WISH, ...wish, taps: [] }, 1 / 30); };
  const until = async (test, most) => { for (let k = 0; k < most * 30 && !test(); k += 1) { game.step(NO_WISH, 1 / 30); if (k % 3000 === 0) await new Promise((r) => setTimeout(r, 0)); } };
  const press = (deed) => { if (game.reach?.deed !== deed) { trouble.push('wanted ' + deed + ', in reach ' + game.reach?.deed); return; } game.step({ ...NO_WISH, taps: ['use'] }, 1 / 30); };
  const shutTheCoat = () => { for (const zip of ZIPS) { if (s.coat.openMetres[zip.id] < 1) continue; const at = besideThePull(zip, s.coat.openMetres[zip.id]); goTo(game, at.x, at.z); run(0.2); press('ride'); for (let k = 0; k < 9000 && s.coat.openMetres[zip.id] > 0; k += 1) game.step({ ...NO_WISH, ahead: -1, taps: [] }, 1 / 30); press('step off'); run(0.2); if (s.coat.openMetres[zip.id] > 0) trouble.push(zip.id + ' would not shut'); } };
  if (s.day !== 1 || s.errandsDone.length || s.noticed.length) trouble.push('the save was not clear');
  if (${JSON.stringify(id)} === 'take-it-in') for (const e of ERRANDS.slice(0, 12)) { doErrand(game, e.id); await new Promise((r) => setTimeout(r, 0)); }
  if (${JSON.stringify(id)} === 'wake-him') for (const t of THINGS_TO_NOTICE.slice(0, 24)) { goTo(game, t.x, t.z + 7, Math.PI); run(4); if (!s.noticed.includes(t.id)) trouble.push(t.id + ' was not noticed'); }
  if (${JSON.stringify(id)} === 'sleep-on') for (const b of BUTTONS) { if (s.coat.buttons[b.id]) continue; for (const side of [30, -30, 38, -38]) { goTo(game, b.x + side, b.z); run(1.2); if (['button up', 'fasten'].includes(game.reach?.deed)) break; } press(game.reach?.deed === 'fasten' ? 'fasten' : 'button up'); run(1.2); }
  goTo(game, 200, 0);
  await until(() => s.day >= 5 && s.hour > 7 && s.hour < 20, 3400);
  shutTheCoat();
  game.news.queue.length = 0;
  const [x, z] = landmarkById('chin').stop;
  goTo(game, x, z + 40, Math.PI);
  game.camera.heading = Math.PI;
  run(0.2);
  return { trouble, day: s.day, noticed: s.noticed.length, errands: s.errandsDone.length, buttons: BUTTONS.filter((b) => s.coat.buttons[b.id]).length };
})()`;

async function play([id, digit], [width, height]) {
  const page = await openGame({ query: '', width, height });
  const bad = [];
  let more = '';
  try {
    const key = (type, code) => page.send('Input.dispatchKeyEvent', { type, code, key: code, windowsVirtualKeyCode: KEY[code] });
    const tap = async (code) => { await key('keyDown', code); await page.sleep(80); await key('keyUp', code); await page.sleep(250); };
    await page.waitFor("window.greatcoat && document.querySelector('.start')", 50);
    if (await page.evaluate('localStorage.length')) bad.push('something was saved already');
    await tap('Enter');
    const earned = await page.evaluate(earnIt(id));
    bad.push(...earned.trouble);
    await key('keyDown', 'KeyW');
    await page.waitFor("greatcoat.game.reach && greatcoat.game.reach.deed === 'decide'", 25).catch(() => bad.push('the Chin offers no decision'));
    await key('keyUp', 'KeyW');
    await tap('KeyE');
    const fits = await page.evaluate("(() => { const r = document.querySelector('.page').getBoundingClientRect(); return greatcoat.game.pages.current === 'ending' && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })()");
    if (!fits) bad.push('the page of endings is not open, or does not fit');
    await tap(digit);
    const ended = await page.evaluate("({ ending: greatcoat.game.state.ending, kept: Object.values(localStorage).some((v) => v.includes('\"ending\":\"')), title: document.querySelector('.page').textContent.slice(0, 40) })");
    if (ended.ending !== id) bad.push(`pressed ${digit} and got ${ended.ending}`);
    if (!ended.kept) bad.push('the ending was not saved');
    await tap('Enter');
    if (await page.evaluate('greatcoat.game.pages.current')) bad.push('cannot walk on afterwards');
    if (id === 'wake-him') {
      // He gets up in front of her, and any key lets her walk on; he stays up, with both eyes open.
      await page.waitFor('greatcoat.game.state.awakeFor > 2.2', 12).catch(() => bad.push('he does not get up'));
      const scene = await page.evaluate("({ line: document.querySelector('.banner').textContent, rising: Boolean(greatcoat.game.camera.tripod), hour: greatcoat.game.state.hour })");
      if (!/HE GETS UP.*ENDING 2 OF 3/.test(scene.line) || !scene.rising || scene.hour > 8) bad.push(`the scene is wrong: ${JSON.stringify(scene)}`);
      await tap('KeyE');
      const after = await page.evaluate('({ camera: greatcoat.game.camera.tripod, eyes: greatcoat.game.world.waking.eyes.visible, up: Math.round(greatcoat.game.world.sleeper.position.y) })');
      if (after.camera || !after.eyes || after.up < 400) bad.push(`he is not up afterwards: ${JSON.stringify(after)}`);
    }
    more = `day ${earned.day}, ${earned.errands} errands, ${earned.noticed} noticed, ${earned.buttons} buttons: ${ended.title}`;
    const errors = [...new Set(page.errors)].filter((e) => !e.includes('X4122'));
    bad.push(...errors.map((e) => `console: ${e.slice(0, 300)}`), ...page.outside);
  } catch (e) { bad.push(String(e.stack).slice(0, 500)); } finally { await page.close(); }
  console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${id.padEnd(11)} ${`${width}x${height}`.padEnd(10)} ${more}`);
  for (const line of bad.slice(0, 8)) console.log(`        ${line}`);
  return bad.length;
}

let failed = 0;
for (const size of sizes) failed += (await Promise.all(ENDINGS.map((e) => play(e, size)))).reduce((a, b) => a + b, 0);
process.exitCode = failed ? 1 : 0;
