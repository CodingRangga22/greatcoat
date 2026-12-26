// The tour: 12 fixed places across all 8 regions, seen at eye level through the camera that the game itself uses,
// at four hours of the day, 480 x 300 each, laid out as one grid. It shows the country as a player meets it.
// node tools/tour.mjs [tmp/tour.jpg] [places, as numbers from 1] [hours]
import { openGame } from './drive-the-browser.mjs';
import { tile } from './tile-pictures.mjs';

/** Where she stands, and where she is looking. The rows of the grid run in this order. */
const PLACES = [
  { name: 'the first morning', x: -44, z: 1343, to: [40, 900] },
  { name: 'Hem: Last Lane', x: 300, z: 1300, to: [560, 1280] },
  { name: 'Skirts: Skirt Lane', x: -200, z: 836, to: [-560, 830], by: 'cart' },
  { name: 'Skirts: stubble by Lapel Pond', x: -150, z: 900, to: [-330, -905] },
  { name: 'Hip: above the market', x: 292, z: 540, to: [440, 440] },
  { name: 'Belt: Belt Road', x: -190, z: 96, to: [0, 60] },
  { name: 'Chest: the lip of the Long Zip', x: -90, z: -300, to: [0, -1960], by: 'cart' },
  { name: 'Chest: ploughland', x: -240, z: -390, to: [-120, -900] },
  { name: 'Collar: Collar Walk', x: -250, z: -985, to: [-190, -1090] },
  { name: 'Left Sleeve: orchards', x: -1290, z: 110, to: [-1500, 360] },
  { name: 'Right Sleeve: the moor', x: 1330, z: 150, to: [1420, 60] },
  { name: 'Right Sleeve: the harbour', x: 1430, z: 602, to: [1475, 690] },
];
const HOURS = [8.5, 13, 17.4, 21.6];

const [to = 'tmp/tour.jpg', some = '', hours = ''] = process.argv.slice(2);
const places = some ? some.split(',').map((n) => PLACES[n - 1]) : PLACES;
const times = hours ? hours.split(',').map(Number) : HOURS;

async function visit(list) {
  const page = await openGame({ query: '?shot=night&seed=1', width: 960, height: 600 });
  const pictures = [];
  try {
    await page.waitFor('window.__shot && window.__shot.ready', 60);
    for (const place of list) {
      for (const hour of times) {
        await page.evaluate(`(async () => {
          const { game } = window.greatcoat;
          const { state } = game;
          const { goTo } = await import('./src/shots/four-real-moments.js');
          const { showTheWorld } = await import('./src/play/show-the-world-as-it-is.js');
          const { standingHeight } = await import('./src/play/solid-things.js');
          const { NO_WISH } = await import('./src/play/keys-and-mouse.js');
          const at = ${JSON.stringify(place)};
          document.getElementById('hud').style.visibility = 'hidden';
          game.camera.tripod = null;
          Object.assign(state, { hour: ${hour}, warmth: 80, day: 2, shutRoads: [], closing: null });
          const facing = Math.atan2(at.to[0] - at.x, at.to[1] - at.z);
          goTo(game, at.x, at.z, facing);
          if (at.by === 'cart') {
            Object.assign(state.cart, { x: at.x, z: at.z, facing, speed: 0 });
            Object.assign(game.reel, { y: standingHeight(state.coat, at.x, at.z, 1000), vx: 0, vz: 0, vy: 0, grounded: true });
            state.mender.mode = 'cart';
          } else Object.assign(state.cart, { x: at.x - 300, z: at.z });
          for (let n = 0; n < 40; n += 1) game.step({ ...NO_WISH, ahead: 1, taps: [] }, 1 / 60);
          state.hour = ${hour};
          for (let n = 0; n < 3; n += 1) { showTheWorld(game, n ? 0 : 0.016); await new Promise((done) => requestAnimationFrame(done)); }
        })()`);
        pictures.push(await page.screenshot({ format: 'jpeg', quality: 88 }));
      }
    }
  } finally {
    const said = [...new Set(page.errors)].filter((e) => !e.includes('X4122'));
    if (said.length) console.log('ERRORS', said.slice(0, 5).join('\n').slice(0, 1500));
    await page.close();
  }
  return pictures;
}

const share = Math.ceil(places.length / 3);
const pictures = (await Promise.all([0, 1, 2].map((n) => places.slice(n * share, (n + 1) * share)).filter((p) => p.length).map(visit))).flat();
await tile(pictures, times.length * (places.length > 6 ? 2 : 1), 480, to, 80);
console.log(`${places.length} places at ${times.join(', ')} o'clock in ${to}`);
