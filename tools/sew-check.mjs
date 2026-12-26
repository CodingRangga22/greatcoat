// Sews all twelve zips open, and then in another week all twelve shut, with real key presses at each Pull; waits for
// the morning; closes the game, opens it again and looks whether the coat, the bridges and the towns are the same.
// node tools/sew-check.mjs
import { openGame } from './drive-the-browser.mjs';

const results = [];
const report = (fate) => (what, passed, more = '') => { results.push(Boolean(passed)); console.log(`${passed ? 'PASS' : 'FAIL'}  ${fate}: ${what}${more ? `: ${more}` : ''}`); };

async function sewAWholeCoat(fate) {
  const said = report(fate);
  const page = await openGame({ query: '' });
  const tap = async (code, key) => {
    for (const type of ['keyDown', 'keyUp']) { await page.send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: key.toUpperCase().charCodeAt(0) }); await page.sleep(60); }
  };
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
    for (const id of ids) {
      // She is carried to each Pull, to save an hour of walking. Everything after that is done with the keys.
      await page.evaluate(`import('./src/zips/ride-the-pull.js').then(async (m) => { const { zipById } = await import('./src/zips/12-zips.js'); const s = greatcoat.game.state; const p = m.pullStands(s, zipById('${id}')); s.mender.mode = 'foot'; s.warmth = Math.max(s.warmth, 70); s.jammedZips = []; Object.assign(s.mender, { x: p.x - p.tz * 9, z: p.z + p.tx * 9, y: 400 }); s.mender.y = p.y; greatcoat.game.busy = null; })`);
      await page.sleep(250);
      await tap('KeyF', 'f');
      await page.waitFor('greatcoat.game.ifSewn', 6);
      const asked = await look();
      if (asked.page !== 'sew') { said(`${id}: the choice opens`, false, String(asked.page)); continue; }
      foretold = await page.evaluate(`greatcoat.game.ifSewn['${fate}']`);
      await tap(fate === 'open' ? 'Digit1' : 'Digit2', fate === 'open' ? '1' : '2');
      await page.sleep(250);
      const s = await look();
      if (s.sewn[id] !== fate) said(`${id}: sewn ${fate}`, false, JSON.stringify(s.sewn));
    }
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

await Promise.all([sewAWholeCoat('open'), sewAWholeCoat('shut')]);
console.log(`${results.filter(Boolean).length} of ${results.length} passed`);
if (results.includes(false)) process.exitCode = 1;
