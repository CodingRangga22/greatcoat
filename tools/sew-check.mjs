// Sews all twelve zips open, and then in another week all twelve shut, with real key presses at each Pull; waits for
// the morning; closes the game, opens it again and looks whether the coat, the bridges and the towns are the same.
// Then answers the night's question with the 3 key, and looks whether that leads her to the sewing.
// node tools/sew-check.mjs           or with one of: open, shut, night
import { openGame } from './drive-the-browser.mjs';

const results = [];
const report = (fate) => (what, passed, more = '') => { results.push(Boolean(passed)); console.log(`${passed ? 'PASS' : 'FAIL'}  ${fate}: ${what}${more ? `: ${more}` : ''}`); };

const tapper = (page) => async (code, key) => {
  for (const type of ['keyDown', 'keyUp']) { await page.send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) }); await page.sleep(60); }
};
/** She is carried to a Pull, to save an hour of walking. Everything after that is done with the keys. */
const carryHerTo = (page, id) => page.evaluate(`import('./src/zips/ride-the-pull.js').then(async (m) => { const { zipById } = await import('./src/zips/12-zips.js'); const s = greatcoat.game.state; const p = m.pullStands(s, zipById('${id}')); s.mender.mode = 'foot'; s.warmth = Math.max(s.warmth, 70); s.jammedZips = []; Object.assign(s.mender, { x: p.x - p.tz * 9, z: p.z + p.tx * 9, y: 400 }); s.mender.y = p.y; greatcoat.game.busy = null; })`);

async function sewAWholeCoat(fate) {
  const said = report(fate);
  const page = await openGame({ query: '' });
  const tap = tapper(page);
  const begin = async () => {
    await page.waitFor("window.greatcoat && document.querySelector('.start')", 50);
    await tap('Enter', '\r');
    await page.sleep(500);
  };
  const look = () => page.evaluate('(() => { const s = greatcoat.game.state; return { sewn: s.coat.sewn, open: s.coat.openMetres, bridged: s.coat.bridged, joined: s.joined, warmth: s.warmth, day: s.day, page: greatcoat.game.pages.current }; })()');
  try {
    await begin();
    const ids = await page.evaluate("import('./src/zips/12-zips.js').then((m) => m.ZIPS.map((z) => z.id))");
    let foretold = null;
    const fell = [];
    for (const id of ids) {
      // Each zip is a good way open already, so that she stands where the land is just about to part.
      await page.evaluate(`greatcoat.game.state.coat.openMetres['${id}'] ||= 120`);
      await carryHerTo(page, id);
      await page.sleep(250);
      await tap('KeyF', 'f');
      await page.waitFor('greatcoat.game.ifSewn', 6);
      const asked = await look();
      if (asked.page !== 'sew') { said(`${id}: the choice opens`, false, String(asked.page)); continue; }
      foretold = await page.evaluate(`greatcoat.game.ifSewn['${fate}']`);
      await tap(fate === 'open' ? 'Digit1' : 'Digit2', fate === 'open' ? '1' : '2');
      await page.sleep(250);
      const s = await look();
      // The game is stepped on by hand until the Pull has run past her, and she must still be up on the land.
      const stood = await page.evaluate(`(async () => { const { closedLandHeight } = await import('./src/coat/land-height-from-the-coat.js'); const { NO_WISH } = await import('./src/play/keys-and-mouse.js'); const { game } = greatcoat; const m = game.state.mender; const at = game.state.coat.openMetres['${id}']; let lowest = 0; for (let n = 0; n < 300; n += 1) { game.step({ ...NO_WISH, taps: [] }, 1 / 60); lowest = Math.min(lowest, m.y - closedLandHeight(m.x, m.z)); } return { lowest, ran: Math.abs(game.state.coat.openMetres['${id}'] - at) }; })()`);
      if (stood.lowest < -2 || (fate === 'open' && stood.ran < 40)) fell.push(`${id} ${stood.lowest.toFixed(1)} m, the Pull ran ${Math.round(stood.ran)} m`);
      if (s.sewn[id] !== fate) said(`${id}: sewn ${fate}`, false, JSON.stringify(s.sewn));
    }
    said('she is still up on the land after the Pull has run past', !fell.length, fell.join('; ') || 'at all twelve');
    let s = await look();
    said(`all twelve sewn ${fate} with F and a number`, Object.keys(s.sewn).length === ids.length && Object.values(s.sewn).every((f) => f === fate));
    await page.evaluate('(async () => { const { sewnPullsRunHome } = await import("./src/zips/sew-it-open-or-shut-for-good.js"); while (sewnPullsRunHome(greatcoat.game.state.coat, 1).length); const s = greatcoat.game.state; s.hour = 5.97; })()');
    await page.waitFor('greatcoat.game.state.hour > 6.02 && greatcoat.game.state.hour < 12', 20);
    await page.sleep(2500);
    s = await look();
    said('every Pull has run home', Object.values(s.open).every((m) => (fate === 'open' ? m > 200 : m === 0)));
    said('bridges by the morning', s.bridged.length === (fate === 'open' ? ids.length : 0), `${s.bridged.length} zips bridged`);
    said('his highest warmth', s.warmth <= (fate === 'open' ? 28 : 100), `warmth ${Math.round(s.warmth)}`);
    said('the towns stand as they said they would', s.joined.join() === foretold.join(), `${s.joined.length} joined: ${s.joined}`);
    await page.evaluate('greatcoat.game.keep()');
    await page.send('Page.reload');
    await page.sleep(1500);
    await begin();
    await page.sleep(2500);
    const again = await look();
    said('the same coat after closing and opening the game', JSON.stringify([again.sewn, again.bridged, again.joined]) === JSON.stringify([s.sewn, s.bridged, s.joined]) && Object.keys(again.sewn).length === 12, `day ${again.day}, ${Object.keys(again.sewn).length} sewn`);
    const errors = [...new Set(page.errors)].filter((e) => !e.includes('X4122'));
    said('console errors', !errors.length, errors.join(' | ').slice(0, 900) || 'none');
  } finally { await page.close(); }
}

async function answerTheNight() {
  const said = report('night');
  const page = await openGame({ query: '' });
  const tap = tapper(page);
  try {
    await page.waitFor("window.greatcoat && document.querySelector('.start')", 50);
    await tap('Enter', '\r');
    await page.sleep(500);
    await page.evaluate("(() => { const s = greatcoat.game.state; s.coat.openMetres.long = 900; s.hour = 21; })()");
    await page.waitFor('greatcoat.game.dilemma && greatcoat.game.thirdAnswer.ifSewn', 10);
    await page.sleep(200);
    const asked = await page.evaluate("[...document.querySelectorAll('.choice .words')].map((n) => n.innerText)");
    const won = await page.evaluate('greatcoat.game.thirdAnswer.ifSewn.open.filter((id) => !greatcoat.game.state.joined.includes(id)).length');
    said('three answers, and the third is what the towns say', asked.length === 3 && (won ? asked[2].startsWith(`SEW IT: ${won} TOWN`) : asked[2].startsWith('SEW IT: ')), `${asked.join(' / ')}, ${won} newly joined`);
    await tap('Digit3', '3');
    await page.sleep(400);
    const off = await page.evaluate('({ to: greatcoat.game.state.offToSew, goal: greatcoat.game.state.goal?.id, task: document.querySelector(".task .name").innerText, still: Boolean(greatcoat.game.dilemma) })');
    said('3 sends her to that Pull', off.to === 'long' && off.goal === 'sew-long' && !off.still, JSON.stringify(off));
    await carryHerTo(page, 'long');
    await page.waitFor("greatcoat.game.pages.current === 'sew' && greatcoat.game.ifSewn", 8);
    said('the sewing opens by itself when she gets there', true);
    await tap('Digit1', '1');
    await page.sleep(300);
    said('and she sews it', await page.evaluate("greatcoat.game.state.coat.sewn.long === 'open' && greatcoat.game.state.offToSew === null"));
    const errors = [...new Set(page.errors)].filter((e) => !e.includes('X4122'));
    said('console errors', !errors.length, errors.join(' | ').slice(0, 900) || 'none');
  } catch (e) { said('stopped early', false, String(e.stack).slice(0, 400)); } finally { await page.close(); }
}

const parts = { open: () => sewAWholeCoat('open'), shut: () => sewAWholeCoat('shut'), night: answerTheNight };
for (const name of process.argv[2] ? [process.argv[2]] : Object.keys(parts)) await parts[name]();
console.log(`${results.filter(Boolean).length} of ${results.length} passed`);
if (results.includes(false)) process.exitCode = 1;
