// Plays whole weeks quickly inside the real page: every errand from start to finish, every landmark visited,
// nights with a zip left open, all three endings, and a save read back.
// node tools/week-check.mjs
import { openGame } from './drive-the-browser.mjs';

const page = await openGame({ query: '' });
const results = [];
const check = (what, passed, more = '') => results.push([passed, what, more]);
try {
  await page.waitFor("window.greatcoat && document.querySelector('.start')", 50);
  const found = JSON.parse(await page.evaluate(`(async () => {
    const [{ doErrand, goTo, rideOpen }, { ERRANDS }, { LANDMARKS }, { newGame }, { ENDINGS, endTheWeek }, { NO_WISH }, { BUTTONS }, { writeItDown, whereWeLeftOff, forgetIt }, { THINGS_TO_NOTICE }] = await Promise.all(
      ['shots/four-real-moments', 'errands/36-errands', 'landmarks/24-landmarks', 'play/state-of-the-game', 'story/three-endings', 'play/keys-and-mouse', 'zips/buttons-bridge-the-gap', 'play/save-and-carry-on', 'notice/72-things-to-notice'].map((f) => import('./src/' + f + '.js')));
    const { game } = greatcoat;
    game.saving = false;
    const out = {};
    const settle = () => new Promise((r) => setTimeout(r, 0));

    game.takeUp(newGame(3));
    out.errands = [];
    for (const e of ERRANDS) {
      try { doErrand(game, e.id); } catch (err) { out.errands.push(e.id + ': ' + err.message); }
      if (!game.state.errandsDone.includes(e.id)) out.errands.push(e.id + ' not finished');
      await settle();
    }
    out.pins = game.state.pins;
    for (const l of LANDMARKS) { goTo(game, l.stop[0], l.stop[1]); game.step(NO_WISH, 1 / 60); }
    out.visited = game.state.visited.length;

    game.takeUp(newGame(4));
    rideOpen(game, 'long', 1200);
    const seen = { shut: 0, holes: 0, dilemma: 0, coldest: 100, days: 1 };
    goTo(game, 200, 0);
    for (let n = 0; n < 60 * 1200 && game.state.day < 4; n += 1) {
      game.step(NO_WISH, 1 / 40);
      seen.shut = Math.max(seen.shut, game.state.shutRoads.length);
      seen.holes = Math.max(seen.holes, game.state.holes.length);
      seen.dilemma += game.dilemma ? 1 : 0;
      seen.coldest = Math.min(seen.coldest, game.state.warmth);
      seen.days = game.state.day;
      if (n % 4000 === 0) await settle();
    }
    out.nights = seen;

    writeItDown(game.state);
    const back = whereWeLeftOff();
    out.saved = JSON.stringify(back) === JSON.stringify(JSON.parse(JSON.stringify(game.state)));
    forgetIt();

    const s = game.state;
    out.tooSoon = endTheWeek({ ...newGame(5) }, 'wake-him');
    for (const b of BUTTONS) s.coat.buttons[b.id] = true;
    for (const z of Object.keys(s.coat.openMetres)) s.coat.openMetres[z] = 0;
    s.noticed = THINGS_TO_NOTICE.slice(0, 24).map((t) => t.id);
    s.errandsDone = ERRANDS.slice(0, 12).map((e) => e.id);
    out.endings = ENDINGS.map((e) => { s.ending = null; const done = Boolean(endTheWeek(s, e.id)); game.pages.open('ending'); const shown = document.querySelector('.page').textContent.includes(e.title); game.pages.close(); return done && shown; });
    return JSON.stringify(out);
  })()`));
  check('all 36 errands can be finished', !found.errands.length, found.errands.join('; ') || `${found.pins} pins earned`);
  check('all 24 landmarks can be visited', found.visited === 24, `${found.visited}`);
  const n = found.nights;
  check('a zip left open brings the cold', n.coldest < 60, `down to ${n.coldest.toFixed(0)}, ${n.shut} road(s) shut at once`);
  check('moths eat roads', n.holes > 0, `${n.holes} hole(s) by day ${n.days}`);
  check('the night asks its question', n.dilemma > 0);
  check('a save reads back the same', found.saved);
  check('an ending must be earned', found.tooSoon === null);
  check('all 3 endings can be reached', found.endings.every(Boolean), found.endings.join());
  const errors = page.errors.filter((e) => !e.includes('X4122'));
  check('no console errors', !errors.length, errors.slice(0, 3).join(' | ').slice(0, 700));
} finally { await page.close(); }
for (const [passed, what, more] of results) console.log(`${passed ? 'PASS' : 'FAIL'}  ${what.padEnd(36)} ${more}`);
const failed = results.filter((r) => !r[0]).length;
console.log(failed ? `${failed} FAILED` : `ALL ${results.length} PASS`);
process.exitCode = failed ? 1 : 0;
