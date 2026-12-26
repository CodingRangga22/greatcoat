// Measures how long a frame really takes while the game is played: driving through the Skirts, gliding over the hem,
// beside an open zip at night, tearing one open, over a country all sewn open, and while he gets up. Two figures for each: what one whole frame costs when nothing
// waits for the screen, and how steadily frames come round in ordinary play. A cheap frame is not enough: a game that
// stands still for a second between them is not steady either.
// node tools/frame-rate.mjs [width] [height]
import { openGame } from './drive-the-browser.mjs';

const [width = 1280, height = 800] = process.argv.slice(2).map(Number);

/** Frames a second in play, first seconds in a new place and all. */
const FEWEST_IN_PLAY = 50;

const PLAYS = {
  'driving through the Skirts': "goTo(game, -300, 842, 1.5); Object.assign(state.cart, { x: -300, z: 842, facing: 1.75 }); state.mender.mode = 'cart'; state.hour = 15; wish = { ahead: 1 };",
  'gliding over the hem': "goTo(game, 120, 1330, Math.PI); state.hour = 16; state.mender.y = 260; game.walker.grounded = false; openHandkerchief(state, game.walker, game.glider); wish = {};",
  'at night beside the Long Zip': "rideOpen(game, 'long', 1640); goTo(game, 95, 330, Math.PI); state.hour = 22; state.warmth = 58; wish = { ahead: 1 };",
  'tearing the Long Zip open': "rideOpen(game, 'long', 900); state.hour = 15; climbOntoThePull(state, game.ride, ZIPS[0]); wish = { ahead: 1 };",
  'over a country all sewn open': "for (const z of ZIPS) { state.coat.sewn[z.id] = 'open'; state.coat.openMetres[z.id] = furthestPull(z); } state.coat.bridged = ZIPS.map((z) => z.id); goTo(game, 120, 1330, Math.PI); state.hour = 18; state.mender.y = 420; game.walker.grounded = false; openHandkerchief(state, game.walker, game.glider); wish = {};",
  'while he gets up': "goTo(game, 0, -1398, Math.PI); state.day = 5; state.hour = 19; state.ending = 'wake-him'; state.awakeFor = 0; wish = {};",
};

const page = await openGame({ query: '', width, height });
let slowest = 0;
let fewest = Infinity;
try {
  await page.waitFor("window.greatcoat && document.querySelector('.start')", 60);
  console.log(await page.evaluate("(() => { const gl = document.createElement('canvas').getContext('webgl2'); return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); })()"));
  await page.evaluate("document.querySelector('.start').click()");
  await page.sleep(1200);
  for (const [name, setUp] of Object.entries(PLAYS)) {
    const found = await page.evaluate(`(async () => {
      const { game, screen, quality } = greatcoat;
      const { goTo, rideOpen } = await import('./src/shots/four-real-moments.js');
      const { openHandkerchief } = await import('./src/travel/glide-on-his-breath.js');
      const { showTheWorld } = await import('./src/play/show-the-world-as-it-is.js');
      const { climbOntoThePull } = await import('./src/zips/ride-the-pull.js');
      const { furthestPull } = await import('./src/zips/unzip-the-land-to-get-through.js');
      const { ZIPS } = await import('./src/zips/12-zips.js');
      const { NO_WISH } = await import('./src/play/keys-and-mouse.js');
      const { state } = game;
      let wish = {};
      game.saving = false;
      game.pages.close?.();
      ${setUp}
      const held = { ...NO_WISH, ...wish };
      const gl = document.getElementById('country').getContext('webgl2');
      const pixel = new Uint8Array(4);
      const costs = [];
      const frame = () => {
        const from = performance.now();
        game.step({ ...held, taps: [] }, 1 / 60);
        showTheWorld(game, 1 / 60);
        screen.update(game, 1 / 60);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        return performance.now() - from;
      };
      for (let n = 0; n < 60; n++) frame();
      for (let n = 0; n < 240; n++) { costs.push(frame()); if (n % 60 === 59) await new Promise((d) => setTimeout(d, 0)); }
      costs.sort((a, b) => a - b);
      const drawn = game.drawn;
      // Now let the game run itself and watch how often a frame comes round.
      const gaps = [];
      let last = await new Promise(requestAnimationFrame);
      while (gaps.length < 180) { const now = await new Promise(requestAnimationFrame); gaps.push(now - last); last = now; }
      return { middle: costs[120], slow: costs[228], usual: gaps.reduce((a, b) => a + b) / gaps.length, late: gaps.filter((g) => g > 20).length, longest: Math.max(...gaps), drawn, level: quality.level };
    })()`);
    slowest = Math.max(slowest, found.slow);
    fewest = Math.min(fewest, 1000 / found.usual);
    console.log(`${name.padEnd(30)} frame costs ${found.middle.toFixed(1)} ms, 1 in 20 over ${found.slow.toFixed(1)} ms; in play ${(1000 / found.usual).toFixed(1)} a second, ${found.late} of 180 late, longest wait ${found.longest.toFixed(0)} ms; ${found.drawn.calls} calls, ${found.drawn.triangles.toLocaleString('en-GB')} triangles, quality ${found.level}`);
  }
} finally { await page.close(); }
const steady = slowest < 16.6 && fewest >= FEWEST_IN_PLAY;
console.log(steady ? 'STEADY 60' : 'NOT A STEADY 60');
process.exitCode = steady ? 0 : 1;
