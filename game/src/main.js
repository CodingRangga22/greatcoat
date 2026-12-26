// GREATCOAT. The country is a coat, and somebody is wearing it. Unzip a road, then sew it open or shut for good:
// that decides which towns are joined, and how warm he can ever be. The files are listed here in the order that they are best read.
import './coat/the-country-is-a-coat.js';
import './zips/12-zips.js';
import './zips/unzip-the-land-to-get-through.js';
import './zips/sew-it-open-or-shut-for-good.js';
import './towns/joined-or-cut-off.js';
import './towns/bunting-carts-and-plank-bridges.js';
import './routes/three-ways-with-real-times.js';
import './coat/leave-it-open-and-he-gets-cold.js';
import './landmarks/24-landmarks.js';
import './errands/36-errands.js';
import './towns/8-towns-one-in-each-region.js';
import './zips/plank-bridges-where-roads-were-cut.js';
import './routes/say-what-it-does-to-people.js';
import './zips/buttons-bridge-the-gap.js';
import './notice/noticing-opens-the-map.js';
import './notice/72-things-to-notice.js';
import './coat/he-breathes-and-the-land-rises.js';
import './coat/he-shivers-and-a-road-shuts.js';
import './zips/ride-the-pull.js';
import './travel/glide-on-his-breath.js';
import './travel/cart-has-weight-on-slopes.js';
import './travel/on-foot-with-weight.js';
import './map/map-drawn-from-the-same-coat.js';
import './camera/frames-the-distance.js';
import './errands/doing-an-errand.js';
import './story/five-days-to-first-frost.js';
import './night/close-it-or-leave-it.js';
import './landmarks/sleeping-face-on-the-horizon.js';
import './landmarks/raise-all-24.js';
import * as THREE from 'three';
import { takeErrand } from './errands/doing-an-errand.js';
import { BannerAndNews } from './hud/banner-and-news.js';
import { EverythingOnScreen } from './hud/everything-on-screen.js';
import { PagesThatOpen } from './hud/pages-that-open.js';
import { finishThePicture } from './look/picture-finish.js';
import { openTheCover } from './play/begin-or-carry-on.js';
import { buildTheWorld } from './play/build-the-world.js';
import { NO_WISH, listenToThePlayer } from './play/keys-and-mouse.js';
import { Game } from './play/one-moment-of-play.js';
import { PictureQuality } from './play/picture-quality-that-adjusts.js';
import { showTheWorld } from './play/show-the-world-as-it-is.js';
import { newGame } from './play/state-of-the-game.js';
import { playToTheMoment } from './shots/four-real-moments.js';
import { SoundsMadeByHand } from './sound/sounds-made-by-hand.js';

const FIRST_ERRAND = 'last-button';

/** Raises the whole country and finds the first three ways across it. */
async function raiseTheCountry() {
  await document.fonts.load("400 40px 'Young Serif'");
  await document.fonts.load("800 40px 'Bricolage'");
  game.world = await buildTheWorld(renderer, finish, game.camera.lens, tellHowFar);
  await tellHowFar('Finding three ways');
  await game.plan.ready;
  pages.join(game, game.world.pattern);
  game.waysChanged = (ways) => game.world.routes.paint(ways, game.state.coat, game.camera.lens, game.state.mender, game.state.chosenWay);
}

/** One picture of play: what the player wishes, what the country does about it, and how that looks and sounds. */
function playOneFrame(now) {
  const ms = now - last;
  last = now;
  const wish = playing ? player.read() : { ...NO_WISH, taps: [] };
  wish.taps.push(...pressed.splice(0));
  if (pages.tookTheKey()) wish.taps = [];
  let left = Math.min(0.1, ms / 1000);
  while (left > 0.0005) {
    const dt = Math.min(LONGEST_STEP, left);
    game.step(wish, dt);
    Object.assign(wish, { taps: [], lookX: 0, lookY: 0, zoom: 0 });
    left -= dt;
  }
  const dt = Math.min(0.1, ms / 1000);
  showTheWorld(game, dt);
  screen.update(game, dt);
  sound.listen(game, dt);
  quality.watch(ms);
  requestAnimationFrame(playOneFrame);
}

/** The first morning: Old Tuck's button is in hand, and play begins when the opening page is closed. */
function beginTheFirstMorning() {
  takeErrand(game.state, FIRST_ERRAND);
  hud.style.visibility = 'hidden';
  Object.assign(game.camera, { opening: 1, opened: false });
  openTheCover(opening, game, () => {
    playing = true;
    game.camera.opened = true;
    player.read();
    hud.style.visibility = '';
    sound.wake();
  });
  addEventListener('beforeunload', () => game.keep());
  requestAnimationFrame((now) => { last = now; playOneFrame(now); });
}

/** A picture: play to the moment, stop the clock, draw it, and say that it is ready. */
async function holdStillForAPicture(moment) {
  opening.remove();
  await playToTheMoment(game, moment);
  for (let n = 0; n < 3; n += 1) {
    showTheWorld(game, 0);
    screen.update(game, 0);
    await new Promise((done) => { requestAnimationFrame(done); });
  }
  window.__shot = { ready: true, metrics: { ...game.drawn, loadedIn: Math.round(performance.now()), warmth: game.state.warmth, hour: game.state.hour } };
}

const LONGEST_STEP = 1 / 40;
const query = new URLSearchParams(location.search);
const canvas = document.getElementById('country');
const hud = document.getElementById('hud');
const opening = document.getElementById('opening');

async function tellHowFar(line) {
  document.getElementById('progress').textContent = line;
  await new Promise((done) => { setTimeout(done, 0); });
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const finish = finishThePicture(renderer);

const sound = new SoundsMadeByHand();
const news = new BannerAndNews(hud);
const pages = new PagesThatOpen(hud);
const game = new Game(newGame(Number(query.get('seed') ?? 1)), { news, sound, pages, aspect: innerWidth / innerHeight });
game.finish = finish;
await raiseTheCountry();

const player = listenToThePlayer(canvas);
const pressed = [];
const screen = new EverythingOnScreen(hud, news, game.world.pattern, (tap) => pressed.push(tap));

const quality = new PictureQuality((pixels, shadow) => {
  const width = Math.round(innerWidth * pixels);
  const height = Math.round(innerHeight * pixels);
  renderer.setSize(width, height, false);
  finish.resize(width, height);
  const { key } = game.world.lights;
  if (key.shadow.mapSize.x !== shadow) {
    key.shadow.mapSize.set(shadow, shadow);
    key.shadow.map?.dispose();
    key.shadow.map = null;
  }
});
addEventListener('resize', () => {
  game.camera.resize(innerWidth / innerHeight);
  quality.use(quality.level);
});

let playing = false;
let last = performance.now();
if (query.get('shot')) await holdStillForAPicture(query.get('shot'));
else beginTheFirstMorning();
window.greatcoat = { game, renderer, quality, screen, loadedIn: Math.round(performance.now()) };
