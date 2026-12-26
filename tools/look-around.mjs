// Tries many cameras on one frozen moment and lays the pictures out in a single grid, so that candidates can
// be compared at a glance. Each view is a small JSON object, or a file of them:
// node tools/look-around.mjs tmp/grid.jpg 4 384 cover '[{"at":[0,60,-400],"to":[0,120,-1900],"fov":50}]'
//   at, to   world places; a height given as "+12" is measured from the ground
//   run      JavaScript run in the page first, with `game` in hand
//   hud      true keeps the labels on
//   keep     true keeps the view slid over beside the open map
import { existsSync, readFileSync } from 'node:fs';
import { openGame } from './drive-the-browser.mjs';
import { tile } from './tile-pictures.mjs';

const [to = 'tmp/grid.jpg', columns = '4', wide = '384', moment = 'cover', list = '[{}]'] = process.argv.slice(2);
const views = JSON.parse(existsSync(list) ? readFileSync(list, 'utf8') : list);

async function takeViews(some) {
  const page = await openGame({ query: `?shot=${moment}&seed=1` });
  const pictures = [];
  try {
    await page.waitFor('window.__shot && window.__shot.ready', 55);
    for (const view of some) {
      const said = await page.evaluate(`(async () => {
        const view = ${JSON.stringify(view)};
        const { game, screen } = window.greatcoat;
        const { showTheWorld } = await import('./src/play/show-the-world-as-it-is.js');
        const { groundHeight } = await import('./src/zips/unzip-the-land-to-get-through.js');
        const lens = game.camera.lens;
        let said;
        if (view.run) said = await new (Object.getPrototypeOf(async function () {}).constructor)('game', view.run)(game);
        const spot = ([x, y, z]) => [x, typeof y === 'string' ? groundHeight(game.state.coat, x, z) + Number(y) : y, z];
        if (view.at) { if (!view.keep) lens.clearViewOffset(); lens.fov = view.fov ?? 50; lens.position.set(...spot(view.at)); lens.lookAt(...spot(view.to)); lens.updateProjectionMatrix(); lens.updateMatrixWorld(true); }
        document.getElementById('hud').style.visibility = view.hud ? '' : 'hidden';
        for (let n = 0; n < 2; n += 1) { showTheWorld(game, 0); screen.update(game, 0); await new Promise((done) => requestAnimationFrame(done)); }
        return said ?? null;
      })()`);
      if (said) console.log(JSON.stringify(said));
      pictures.push(await page.screenshot({ format: 'jpeg', quality: 90 }));
    }
  } finally {
    const said = [...new Set(page.errors)].filter((e) => !e.includes('X4122'));
    if (said.length) console.log('ERRORS', said.slice(0, 5).join('\n').slice(0, 2000));
    await page.close();
  }
  return pictures;
}

// Two pages share the work when there is plenty of it.
const half = views.length > 5 ? Math.ceil(views.length / 2) : views.length;
const pictures = (await Promise.all([views.slice(0, half), views.slice(half)].filter((v) => v.length).map(takeViews))).flat();
await tile(pictures, Number(columns), Number(wide), to, 86);
console.log(`${pictures.length} views in ${to}`);
