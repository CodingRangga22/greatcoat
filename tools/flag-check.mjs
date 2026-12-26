// Drives and walks about for two minutes of the game's own time, and looks at the three flags in every frame: while they
// are drawn larger than usual, none may touch another or his face, or be cut off by the edge only because it is larger.
// node tools/flag-check.mjs
import { openGame } from './drive-the-browser.mjs';

const page = await openGame({ query: '?shot=cover&seed=1' });
let failed = 0;
try {
  await page.waitFor('window.__shot && window.__shot.ready', 55);
  const said = await page.evaluate(`(async () => {
    const { game } = greatcoat;
    const { goTo } = await import('./src/shots/four-real-moments.js');
    const { NO_WISH } = await import('./src/play/keys-and-mouse.js');
    const { LANDMARKS } = await import('./src/landmarks/24-landmarks.js');
    const { state, world, camera } = game;
    const routes = world.routes;
    camera.tripod = null;
    const DT = 1 / 30;
    const sum = { frames: 0, shown: 0, larger: 0, full: 0, touching: 0, onHisFace: 0, overTheEdge: 0, changes: 0, touchingAtTheUsualSize: 0, slowest: 0 };
    const meet = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const paint = routes.paint;
    let planting = 0;
    routes.paint = function (...all) { const from = performance.now(); paint.apply(this, all); planting = Math.max(planting, performance.now() - from); };
    let was = 1;
    const look = () => {
      const before = performance.now();
      routes.update(state.chosenWay, camera.lens, DT, false);
      sum.slowest = Math.max(sum.slowest, performance.now() - before);
      sum.frames += 1;
      const flags = routes.flags;
      if (!flags.length) return;
      sum.shown += 1;
      const touching = flags.some((a, n) => flags.slice(n + 1).some((b) => meet(a.box, b.box)));
      if ((routes.scale > 1) !== (was > 1)) sum.changes += 1;
      was = routes.scale;
      if (routes.scale === 1) { sum.touchingAtTheUsualSize += touching; return; }
      sum.larger += 1;
      sum.full += routes.scale === 1.35;
      sum.touching += touching;
      const strips = routes.hisFace(camera.lens).map((s) => ({ left: innerWidth / 2 + s.left, right: innerWidth / 2 + s.right, top: innerHeight / 2 + s.top, bottom: innerHeight / 2 + s.bottom }));
      sum.onHisFace += flags.some((f) => strips.some((s) => meet({ ...f.box, top: f.box.top + 10 * f.size }, s)));
      const cut = (b) => b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight;
      sum.overTheEdge += [...routes.painted.values()].some(({ live, flag, place }) => live && flags.includes(flag) && cut(flag.box) && !cut(flag.boxAt(place, camera.lens, 1) ?? { left: -1 }));
    };
    for (const [n, id] of ['cart', 'town', 'watch', 'pincushion', 'market', 'toll'].entries()) {
      const place = LANDMARKS.find((l) => l.id === id);
      if (place) goTo(game, place.stop[0], place.stop[1], n * 1.3);
      else state.mender.mode = 'cart';
      for (let k = 0; k < 600; k += 1) {
        game.step({ ...NO_WISH, ahead: 1, side: k % 200 > 150 ? (n % 2 ? 1 : -1) * 0.5 : 0, taps: [] }, DT);
        look();
        // The three ways are worked out by helpers in the background, which need a moment to answer.
        if (k % 10 === 0) await new Promise((done) => setTimeout(done, 8));
      }
    }
    return { ...sum, planting };
  })()`);
  const check = (what, value, passes) => { console.log(`${passes ? 'PASS' : 'FAIL'}  ${what.padEnd(44)} ${value}`); if (!passes) failed += 1; };
  check('frames looked at, with flags in them', `${said.frames}, ${said.shown}`, said.shown > 1000);
  check('larger flags are used in play', `${said.larger} frames, ${said.full} of them at full size`, said.full > 100);
  check('larger flags that touch each other', said.touching, said.touching === 0);
  check('larger flags on his face', said.onHisFace, said.onHisFace === 0);
  check('larger flags cut off only by being larger', said.overTheEdge, said.overTheEdge === 0);
  check('times that the size changed', `${said.changes} in ${Math.round(said.frames / 30)} seconds`, said.changes < said.frames / 45);
  console.log(`      flags of the usual size touching in ${said.touchingAtTheUsualSize} frames; slowest look ${said.slowest.toFixed(1)} ms`);
  check('longest wait while flags are planted', `${said.planting.toFixed(0)} ms`, said.planting < 100);
  const errors = [...new Set(page.errors)].filter((e) => !e.includes('X4122'));
  check('console', errors.join(' ').slice(0, 300) || 'no errors', !errors.length);
} finally { await page.close(); }
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exitCode = failed ? 1 : 0;
