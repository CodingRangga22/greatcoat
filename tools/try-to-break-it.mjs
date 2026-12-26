// Tries hard to spoil the game, by script: walks over and into every zip, shuts zips on the cart, looks for lost
// Pulls, goes to sea on foot, by cart and through the air, and presses keys at random.
// node tools/try-to-break-it.mjs [width] [height]
import { openGame } from './drive-the-browser.mjs';

const [width = 1280, height = 800] = process.argv.slice(2).map(Number);

const TRIALS = {
  async zips() {
    const bad = [];
    let walks = 0;
    for (const zip of ZIPS) {
      for (const share of [0, 0.35, 0.7, 1]) {
        fresh();
        const s = game.state;
        s.coat.openMetres[zip.id] = furthestPull(zip) * share;
        for (const [n, along] of [0.04, 0.2, 0.36, 0.5, 0.68, 0.72, 0.9, 0.985].entries()) {
          const p = placeAlongZip(zip, zip.length * along);
          const side = n % 2 ? 1 : -1;
          // From the lip, straight at the other side, with the camera looking the way she goes.
          goTo(game, p.x - p.tz * 33 * side, p.z + p.tx * 33 * side);
          const heading = Math.atan2(p.tz * side, -p.tx * side);
          const from = nearestZip(s.mender.x, s.mender.z);
          let lowest = 0;
          let across = false;
          for (let k = 0; k < 60 * 50 && !across; k += 1) {
            game.camera.heading = heading;
            game.step({ ...NO_WISH, ahead: 1, hurry: true, taps: [] }, 1 / 60);
            const m = s.mender;
            lowest = Math.min(lowest, m.y - groundHeight(s.coat, m.x, m.z, m.y + 0.75));
            across = (m.x - p.x) * p.tz * side - (m.z - p.z) * p.tx * side > 26;
          }
          walks += 1;
          const m = s.mender;
          if (!Number.isFinite(m.y) || lowest < -0.6) bad.push(zip.id + ' ' + share + ' at ' + along + ' went ' + lowest.toFixed(1) + ' m under the ground');
          // Something solid may stand in the way of a straight line. That is not a trap unless she cannot turn back.
          if (!across) {
            const held = [m.x, m.z];
            for (let k = 0; k < 60 * 6; k += 1) { game.camera.heading = heading + 2.4; game.step({ ...NO_WISH, ahead: 1, taps: [] }, 1 / 60); }
            if (Math.hypot(m.x - held[0], m.z - held[1]) < 3) bad.push(zip.id + ' ' + share + ' at ' + along + ' is stuck at ' + held.map(Math.round));
          }
        }
        await breathe();
      }
    }
    return { bad, said: walks + ' crossings on foot of 12 zips, shut, part open and open' };
  },

  async pulls() {
    const bad = [];
    for (const zip of ZIPS) {
      fresh();
      const s = game.state;
      // The cart is left on the floor of the open zip, out of reach of the tow, and the zip is shut over it.
      s.coat.openMetres[zip.id] = furthestPull(zip);
      const low = placeAlongZip(zip, zip.length * 0.45);
      Object.assign(s.cart, { x: low.x, z: low.z, facing: 1, speed: 0 });
      Object.assign(game.reel, { y: groundHeight(s.coat, low.x, low.z, -100), vx: 0, vz: 0, vy: 0, grounded: true });
      const inside = closedLandHeight(low.x, low.z) - game.reel.y;
      if (inside < 15) bad.push('the cart never got into ' + zip.id);
      const pull = pullStands(s, zip);
      goTo(game, pull.x + pull.tz * 9, pull.z - pull.tx * 9);
      game.step(NO_WISH, 1 / 60);
      if (!pullInReach(s, s.mender.x, s.mender.z)) bad.push('no Pull in reach at the far end of ' + zip.id);
      doTheDeed(game, { deed: 'ride', zip });
      game.ride.towsCart = false;
      for (let k = 0; k < 60 * 200 && s.coat.openMetres[zip.id] > 0; k += 1) game.step({ ...NO_WISH, ahead: -1, taps: [] }, 1 / 60);
      if (s.coat.openMetres[zip.id] > 0) bad.push(zip.id + ' will not shut');
      doTheDeed(game, { deed: 'step off' });
      for (let k = 0; k < 90; k += 1) game.step(NO_WISH, 1 / 60);
      const buried = groundHeight(s.coat, s.cart.x, s.cart.z) - game.reel.y;
      if (Math.abs(buried) > 1.5) bad.push('the cart is ' + buried.toFixed(1) + ' m under ' + zip.id);
      const [cx, cz] = [s.cart.x, s.cart.z];
      goTo(game, cx + 3, cz);
      doTheDeed(game, { deed: 'climb aboard' });
      for (let k = 0; k < 60 * 6; k += 1) game.step({ ...NO_WISH, ahead: 1, taps: [] }, 1 / 60);
      if (Math.hypot(s.cart.x - cx, s.cart.z - cz) < 6) bad.push('the cart will not drive off ' + zip.id);
      doTheDeed(game, { deed: 'get down' });
      // Wherever a Pull has been left, somebody walking up to it can take hold of it again.
      for (const share of [0, 0.3, 0.62, 1]) {
        s.coat.openMetres[zip.id] = furthestPull(zip) * share;
        const at = besideThePull(zip, s.coat.openMetres[zip.id]);
        goTo(game, at.x, at.z);
        for (let k = 0; k < 30; k += 1) game.step(NO_WISH, 1 / 60);
        if (!pullInReach(s, s.mender.x, s.mender.z)) bad.push('the Pull of ' + zip.id + ' is lost at ' + share);
      }
      await breathe();
    }
    return { bad, said: '12 zips shut over the cart, 48 places to leave a Pull' };
  },

  async sea() {
    const bad = [];
    const dry = () => metresInsideTheCoat(game.state.mender.x, game.state.mender.z) > -6 && waterOver(game.state, game.state.mender.x, game.state.mender.z, game.state.mender.y) < 1.9;
    let trips = 0;
    for (let n = 0; n < 24; n += 1) {
      const l = LANDMARKS[n];
      for (const mode of ['foot', 'cart', 'glide', 'closed in the air']) {
        fresh();
        const s = game.state;
        s.breathClock = (n * 7) % 40;
        // Downhill to the nearest coast, or for some into the nearest lake.
        let [x, z] = l.stop;
        const lake = n % 4 === 0 && LAKES[(n / 4) % LAKES.length];
        const out = (px, pz) => { const e = 6; return Math.atan2(metresInsideTheCoat(px - e, pz) - metresInsideTheCoat(px + e, pz), metresInsideTheCoat(px, pz - e) - metresInsideTheCoat(px, pz + e)); };
        if (lake) { x = lake.x + lake.radius + 24; z = lake.z; } else while (metresInsideTheCoat(x, z) > 45) { const a = out(x, z); x += Math.sin(a) * 6; z += Math.cos(a) * 6; }
        const heading = lake ? -Math.PI / 2 : out(x, z);
        goTo(game, x, z, heading);
        if (mode === 'cart') { Object.assign(s.cart, { x, z, facing: heading, speed: 0 }); Object.assign(game.reel, { y: 0, vx: 0, vz: 0, vy: 0, grounded: true }); s.mender.mode = 'cart'; }
        if (mode === 'glide' || mode === 'closed in the air') { s.mender.y += mode === 'glide' ? 45 : 90; game.walker.grounded = false; openHandkerchief(s, game.walker, game.glider); }
        for (let k = 0; k < 60 * 34; k += 1) {
          game.camera.heading = heading;
          game.step({ ...NO_WISH, ahead: 1, taps: [] }, 1 / 60);
          if (mode === 'closed in the air' && k === 60 * 11) { const kept = JSON.parse(JSON.stringify(s)); game.lastDry = null; game.takeUp(kept); game.saving = false; }
        }
        const back = game.state;
        for (let k = 0; k < 60 * 8; k += 1) game.step(NO_WISH, 1 / 60);
        const m = back.mender;
        if (back.mender.mode !== 'glide' && !dry()) bad.push(mode + ' from ' + l.id + ' ended in deep water at ' + [m.x, m.z].map(Math.round));
        const held = [m.x, m.z];
        for (let k = 0; k < 60 * 7; k += 1) { game.camera.heading = heading + Math.PI; game.step({ ...NO_WISH, ahead: mode === 'cart' ? -1 : 1, taps: [] }, 1 / 60); }
        if (Math.hypot(m.x - held[0], m.z - held[1]) < 3) bad.push(mode + ' from ' + l.id + ' cannot come back from ' + held.map(Math.round));
        trips += 1;
      }
      await breathe();
    }
    return { bad, said: trips + ' trips to sea and into lakes' };
  },

  async keys() {
    const bad = [];
    const taps = ['use', 'use', 'jump', 'jump', 'jump', 'way1', 'way2', 'way3', 'whistle', 'map', 'errands', 'help', 'pause'];
    for (let seed = 1; seed <= 8; seed += 1) {
      fresh(seed);
      let r = seed * 7919;
      const dice = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
      let wish = NO_WISH;
      let still = 0;
      let was = [0, 0];
      const s = game.state;
      for (let k = 0; k < 60 * 240; k += 1) {
        if (k % 45 === 0) {
          wish = { ...NO_WISH, ahead: dice() < 0.75 ? 1 : dice() < 0.5 ? -1 : 0, side: dice() < 0.6 ? 0 : dice() < 0.5 ? 1 : -1, hurry: dice() < 0.5, jumping: dice() < 0.1 };
          if (dice() < 0.3) game.camera.heading += (dice() - 0.5) * 3;
        }
        const tap = dice() < 0.02 ? [taps[Math.floor(dice() * taps.length)]] : [];
        game.step({ ...wish, taps: tap }, 1 / 60);
        if (game.pages.current && k % 50 === 0) game.pages.close();
        const m = s.mender;
        if (![m.x, m.y, m.z, m.facing, s.cart.x, s.cart.z, s.warmth, game.reel.y].every(Number.isFinite)) { bad.push('seed ' + seed + ' lost its numbers'); break; }
        if (m.mode === 'foot' && m.y < groundHeight(s.coat, m.x, m.z, m.y + 0.75) - 0.8) { bad.push('seed ' + seed + ' fell through at ' + [m.x, m.z].map(Math.round)); break; }
        if (k % 600 === 0) {
          still = Math.hypot(m.x - was[0], m.z - was[1]) < 0.5 ? still + 1 : 0;
          was = [m.x, m.z];
          if (still > 5) { bad.push('seed ' + seed + ' has not moved for a minute, ' + m.mode + ' at ' + was.map(Math.round)); break; }
        }
      }
      await breathe();
    }
    return { bad, said: '8 times 4 minutes of keys at random' };
  },
};

async function run(name) {
  const page = await openGame({ query: '', width, height });
  try {
    await page.waitFor("window.greatcoat && document.querySelector('.start')", 50);
    const found = await page.evaluate(`(async () => {
      const files = ['zips/12-zips', 'zips/unzip-the-land-to-get-through', 'zips/ride-the-pull', 'shots/four-real-moments', 'landmarks/24-landmarks', 'play/keys-and-mouse', 'play/doing-the-deed', 'play/state-of-the-game', 'coat/the-country-is-a-coat', 'coat/land-height-from-the-coat', 'travel/glide-on-his-breath', 'travel/what-is-underfoot', 'routes/travel-graph'];
      const parts = Object.assign({}, ...await Promise.all(files.map((f) => import('./src/' + f + '.js'))));
      const { game } = greatcoat;
      const fresh = (seed = 9) => { localStorage.clear(); game.pages.close?.(); game.takeUp(parts.newGame(seed)); game.saving = false; game.lastDry = null; };
      const breathe = () => new Promise((r) => setTimeout(r, 0));
      return await new Function('game', 'fresh', 'breathe', ...Object.keys(parts), 'return (async () => { const t = { ${''}' + ${JSON.stringify(`${TRIALS[name]}`)} + ' }; return t.${name}(); })()')(game, fresh, breathe, ...Object.values(parts));
    })()`);
    const errors = [...new Set(page.errors)].filter((e) => !e.includes('X4122'));
    return { name, ...found, bad: [...found.bad, ...errors.map((e) => `console: ${e.slice(0, 300)}`)] };
  } finally { await page.close(); }
}

const wanted = process.argv[4] ? [process.argv[4]] : Object.keys(TRIALS);
const all = await Promise.all(wanted.map((name) => run(name).catch((e) => ({ name, said: 'stopped early', bad: [String(e.stack).slice(0, 700)] }))));
for (const { name, said, bad } of all) {
  console.log(`${bad.length ? 'FAIL' : 'PASS'}  ${name.padEnd(8)} ${said}`);
  for (const line of bad.slice(0, 12)) console.log(`        ${line}`);
  if (bad.length > 12) console.log(`        and ${bad.length - 12} more`);
}
process.exitCode = all.some((a) => a.bad.length) ? 1 : 0;
