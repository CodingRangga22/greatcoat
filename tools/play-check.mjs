// Plays the game with real key presses and real mouse events, the way a person would, and says what worked.
// node tools/play-check.mjs     two plays, one after the other: one with the keyboard alone, one with mouse and keyboard
import { openGame } from './drive-the-browser.mjs';

const CODES = { Space: [32, ' '], Enter: [13, 'Enter'], Escape: [27, 'Escape'], ArrowDown: [40, 'ArrowDown'], ArrowUp: [38, 'ArrowUp'], ShiftLeft: [16, 'Shift'] };
const results = [];
const said = (who, what, passed, more = '') => results.push({ who, what, passed: Boolean(passed), more });

async function player(who) {
  const page = await openGame({ query: '' });
  const held = new Set();
  const event = (type, code) => {
    const [number, key] = CODES[code] ?? [code.slice(-1).charCodeAt(0), code.slice(-1).toLowerCase()];
    return page.send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: number });
  };
  const down = async (code) => { if (!held.has(code)) { held.add(code); await event('keyDown', code); } };
  const up = async (code) => { if (held.delete(code)) await event('keyUp', code); };
  const p = {
    who, page, down, up,
    async tap(code) { await event('keyDown', code); await page.sleep(60); await event('keyUp', code); await page.sleep(120); },
    async letGo() { for (const code of [...held]) await up(code); },
    async hold(code, seconds) { await down(code); await page.sleep(seconds * 1000); await up(code); },
    mouse: (type, x, y, more = {}) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more }),
    async click(x, y) { await p.mouse('mouseMoved', x, y, { button: 'none' }); await p.mouse('mousePressed', x, y); await page.sleep(50); await p.mouse('mouseReleased', x, y); await page.sleep(200); },
    see: () => page.evaluate(`(() => { const { game } = greatcoat; const s = game.state; const long = s.coat.openMetres; return { mode: s.mender.mode, x: s.mender.x, y: s.mender.y, z: s.mender.z, facing: s.mender.facing, heading: game.camera.heading, speed: game.speed, warmth: s.warmth, errand: s.errand && s.errand.id, done: s.errandsDone, open: { ...long }, page: game.pages.current, way: s.chosenWay, pinned: s.pinned, ways: game.plan.ways.map((w) => w.way), reach: game.reach && game.reach.deed, hour: s.hour, goal: s.goal, pins: s.pins, cart: { ...s.cart }, travelled: { ...s.metresTravelled } }; })()`),
    /** Holds forward and steers with A and D until the place is near. */
    async goTo(x, z, near, seconds) {
      const end = Date.now() + seconds * 1000;
      while (Date.now() < end) {
        const s = await p.see();
        const away = Math.hypot(x - s.x, z - s.z);
        if (away < near) { await p.letGo(); return true; }
        const off = Math.atan2(Math.sin(Math.atan2(x - s.x, z - s.z) - s.facing), Math.cos(Math.atan2(x - s.x, z - s.z) - s.facing));
        if (off > 0.12) { await up('KeyD'); await down('KeyA'); } else if (off < -0.12) { await up('KeyA'); await down('KeyD'); } else { await up('KeyA'); await up('KeyD'); }
        // Ease off to turn sharply, and to arrive.
        if ((Math.abs(off) > 1.1 && s.speed > 7) || (away < 40 && s.speed > 12)) { await up('KeyW'); await down('KeyS'); } else { await up('KeyS'); await down('KeyW'); }
        await page.sleep(70);
      }
      await p.letGo();
      return false;
    },
    async stop() { for (let n = 0; n < 40 && (await p.see()).speed > 3; n += 1) { await down('KeyS'); await page.sleep(80); } await p.letGo(); },
    async until(test, seconds) { const end = Date.now() + seconds * 1000; while (Date.now() < end) { const s = await p.see(); if (test(s)) return s; await page.sleep(60); } return null; },
  };
  await page.waitFor("window.greatcoat && document.querySelector('.start')", 50);
  return p;
}

async function finish(p) {
  const errors = [...new Set(p.page.errors)].filter((e) => !e.includes('X4122'));
  said(p.who, 'console errors', !errors.length, errors.join(' | ').slice(0, 600) || 'none');
  said(p.who, 'requests to anywhere else', !p.page.outside.length, p.page.outside.join(' ') || 'none');
  await p.page.close();
}

async function keyboardAlone() {
  const p = await player('keyboard');
  try {
    await p.tap('Enter');
    const s0 = await p.see();
    said(p.who, 'starts with Enter', s0.mode === 'foot' && s0.errand === 'last-button', `errand in hand: ${s0.errand}`);
    await p.goTo(s0.cart.x, s0.cart.z, 4.2, 14);
    const s1 = await p.see();
    said(p.who, 'walks', s1.travelled.foot > 8, `${s1.travelled.foot.toFixed(0)} m on foot`);
    await p.until((s) => s.reach === 'climb aboard', 3);
    await p.tap('KeyE');
    said(p.who, 'takes the Reel', (await p.see()).mode === 'cart');
    const goal = (await p.see()).goal;
    // It must cover the ground between where the cart stood and the 20 m round the goal where we let go.
    const toGo = Math.hypot(goal.x - s0.cart.x, goal.z - s0.cart.z) - 20;
    await p.goTo(goal.x, goal.z, 20, 32);
    await p.stop();
    const s2 = await p.see();
    said(p.who, 'drives', s2.travelled.cart > toGo * 0.85, `${s2.travelled.cart.toFixed(0)} m by cart, ${toGo.toFixed(0)} m to go`);
    await p.until((s) => s.reach === 'fasten', 3);
    await p.tap('KeyE');
    const s3 = await p.see();
    said(p.who, 'finishes an errand', s3.done.includes('last-button'), s3.done.length ? `${s3.done.join()} for ${s3.pins} pins` : `stopped ${Math.hypot(goal.x - s3.x, goal.z - s3.z).toFixed(0)} m short in ${s3.mode}, in reach: ${s3.reach}`);

    const pull = await p.page.evaluate("import('./src/zips/ride-the-pull.js').then(({ pullStands }) => import('./src/zips/12-zips.js').then(({ zipById }) => { const q = pullStands(greatcoat.game.state, zipById('long')); return { x: q.x, z: q.z }; }))");
    await p.goTo(pull.x - 12, pull.z - 4, 9, 32);
    await p.stop();
    await p.until((s) => s.reach === 'ride', 2);
    await p.tap('KeyE');
    const s4 = await p.see();
    said(p.who, 'climbs on a Pull', s4.mode === 'pull', `${Math.hypot(pull.x - s4.x, pull.z - s4.z).toFixed(0)} m from it, in reach: ${s4.reach}`);
    await p.down('KeyW');
    const wide = await p.until((s) => s.open.long > s3.open.long + 60, 16);
    await p.letGo();
    said(p.who, 'rides a zip open', wide, `${(await p.see()).open.long.toFixed(0)} m open`);
    await p.down('KeyS');
    const shut = await p.until((s) => s.open.long < 1, 26);
    await p.letGo();
    said(p.who, 'rides it shut again', shut, `${(await p.see()).open.long.toFixed(0)} m open`);
    await p.page.sleep(300);
    await p.tap('KeyE');
    said(p.who, 'steps off', (await p.see()).mode === 'foot');
    let flew = null;
    for (let n = 0; n < 34 && !flew; n += 1) {
      await p.tap('Space');
      await p.page.sleep(130);
      await p.tap('Space');
      flew = await p.until((s) => s.mode === 'glide', 0.3);
      if (!flew) await p.page.sleep(500);
    }
    if (flew) await p.hold('KeyS', 2.2);
    const s5 = await p.see();
    said(p.who, 'glides', flew && s5.travelled.glide > 8, `${s5.travelled.glide.toFixed(0)} m in the air`);
  } finally { await finish(p); }
}

async function mouseAndKeyboard() {
  const p = await player('mouse');
  try {
    const button = await p.page.evaluate("(() => { const r = document.querySelector('.start').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()");
    await p.click(button.x, button.y);
    const s0 = await p.see();
    await p.page.sleep(900);
    await p.mouse('mouseMoved', 640, 400, { button: 'none' });
    await p.mouse('mousePressed', 640, 400);
    for (let n = 1; n <= 12; n += 1) await p.mouse('mouseMoved', 640 + n * 22, 400, { buttons: 1 });
    await p.mouse('mouseReleased', 904, 400);
    await p.page.sleep(150);
    const s1 = await p.see();
    said(p.who, 'drags to look', Math.abs(s1.heading - s0.heading) > 0.4, `turned ${((Math.abs(s1.heading - s0.heading) * 180) / Math.PI).toFixed(0)} degrees`);
    const ways = await p.until((s) => s.ways.length >= 2, 6);
    const middle = (selector) => p.page.evaluate(`(() => { const n = [...document.querySelectorAll('${selector}')].filter((e) => e.offsetWidth).at(-1); const r = n.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    const card = await middle('.way');
    await p.click(card.x, card.y);
    const s2 = await p.see();
    said(p.who, 'chooses a way with a click', ways && s2.way === s2.ways.at(-1), `${s2.ways.join(', ')}; chose ${s2.way}`);
    const mini = await middle('.button-map');
    await p.click(mini.x, mini.y);
    said(p.who, 'opens the map with a click', (await p.see()).page === 'map');
    const spot = await p.page.evaluate("import('./src/landmarks/24-landmarks.js').then(({ landmarkById }) => { const l = landmarkById('mill'); const c = document.querySelector('.pattern'); const r = c.getBoundingClientRect(); const k = Math.min(r.width / 3620, r.height / 3480); return { x: r.x + r.width / 2 + (l.x + 45) * k, y: r.y + r.height / 2 + (l.z - 95) * k }; })");
    await p.click(spot.x, spot.y);
    said(p.who, 'pins a landmark on the map', (await p.see()).pinned === 'mill', `pinned ${(await p.see()).pinned}`);
    await p.tap('Escape');
    const s3 = await p.see();
    said(p.who, 'folds the map', !s3.page);
    const planned = await p.until((s) => s.goal && s.goal.id === 'pin-mill' && s.ways.length === 3, 6);
    said(p.who, 'three ways lead to the pin', planned, planned ? planned.ways.join(', ') : 'no');
    for (const [key, page] of [['KeyH', 'help'], ['KeyJ', 'errands'], ['KeyP', 'pause']]) {
      await p.tap(key);
      const open = (await p.see()).page;
      await p.tap('Escape');
      said(p.who, `${page} page opens and closes`, open === page && !(await p.see()).page);
    }
    await p.goTo(s3.cart.x, s3.cart.z, 4, 14);
    await p.until((s) => s.reach === 'climb aboard', 2);
    await p.click(560, 470);
    const s4 = await p.see();
    said(p.who, 'takes the Reel with a click', s4.mode === 'cart');
    await p.hold('KeyW', 2.5);
    said(p.who, 'drives', (await p.see()).travelled.cart > 12, `${(await p.see()).travelled.cart.toFixed(0)} m`);
    await p.page.evaluate('greatcoat.game.keep()');
    const before = await p.see();
    await p.page.goto('');
    await p.page.sleep(1500);
    await p.page.waitFor("window.greatcoat && document.querySelector('.start.second')", 40);
    await p.tap('Enter');
    const after = await p.see();
    said(p.who, 'carries on after closing', Math.hypot(after.x - before.x, after.z - before.z) < 6 && after.pinned === 'mill', `${Math.hypot(after.x - before.x, after.z - before.z).toFixed(1)} m from where it was left`);
  } finally { await finish(p); }
}

const plays = { keyboard: keyboardAlone, mouse: mouseAndKeyboard };
const wanted = process.argv[2] ? [plays[process.argv[2]]] : Object.values(plays);
await Promise.all(wanted.map((play) => play().catch((e) => said('play', 'stopped early', false, String(e.stack).slice(0, 600)))));
for (const r of results.sort((a, b) => a.who.localeCompare(b.who))) console.log(`${r.passed ? 'PASS' : 'FAIL'}  ${r.who.padEnd(9)} ${r.what.padEnd(34)} ${r.more}`);
const failed = results.filter((r) => !r.passed).length;
console.log(failed ? `${failed} FAILED` : `ALL ${results.length} PASS`);
process.exitCode = failed ? 1 : 0;
