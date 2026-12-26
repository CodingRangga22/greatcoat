// Puts the country together, one layer at a time, and says which layer it is on. Everything here is made from
// the same few data files; nothing is loaded.
import * as THREE from 'three';
import { HeGetsUp } from '../story/he-gets-up.js';
import { Bodkin } from '../story/bodkin-opens-zips.js';
import { DustAndTracks } from '../travel/dust-and-tracks.js';
import { buildTheHandkerchief } from '../travel/handkerchief-model.js';
import { buildTheReel } from '../travel/the-reel-model.js';
import { HolesInTheRoad } from '../night/a-moth-eats-the-road.js';
import { MothsDrawnToTheLining } from '../night/moths-drawn-to-the-lining.js';
import { RedLightFromTheLining } from '../night/red-light-from-the-lining.js';
import { PeopleOfTheCountry } from '../errands/people-of-the-country.js';
import { NeighboursOutWalking } from '../errands/shepherds-and-neighbours-out-walking.js';
import { ThingsCarried } from '../errands/things-carried-and-animals-that-follow.js';
import { printThePattern } from '../map/map-drawn-from-the-same-coat.js';
import { sculptTheSleeper } from '../landmarks/sleeping-face-on-the-horizon.js';
import { buildDorrie } from '../mender/dorrie-darn.js';
import { putMoonlightOnHerEdge } from '../mender/moonlight-on-her-edge.js';
import { paperInHerHands } from '../mender/paper-pattern-in-her-hands.js';
import { MenderAnimation } from '../mender/walk-run-climb-animation.js';
import { raiseAll24 } from '../landmarks/raise-all-24.js';
import { breatheOutACloud } from '../coat/his-breath-as-a-cloud.js';
import { buildTheFarms } from '../look/farms-along-the-lanes.js';
import { buildTheVillages } from '../look/villages-in-the-skirts.js';
import { GrassNearYourFeet } from '../look/grass-near-your-feet.js';
import { hangTheLights } from '../look/light-of-the-hour.js';
import { layTheRoads } from '../look/roads-laid-on-the-land.js';
import { plantTheCrops } from '../look/crops-in-herringbone-rows.js';
import { fillTheSea } from '../look/sea-with-foam-from-the-coat.js';
import { SheepThatGraze } from '../look/sheep-that-graze-and-scatter.js';
import { paintTheSky } from '../look/sky-with-painted-clouds.js';
import { StonesOnShutRoads } from '../look/stones-on-shut-roads.js';
import { buildTheLand } from '../look/terrain-from-the-height-grid.js';
import { landMaterial } from '../look/tweed-on-the-land.js';
import { growTheCountry } from '../look/woods-orchards-and-hedges.js';
import { paintTheCountry } from '../look/world-painted-from-its-data.js';
import { putOutTheSigns } from '../notice/signs-of-something-odd.js';
import { BuntingAndBridges } from '../towns/bunting-carts-and-plank-bridges.js';
import { CartersOnTheRoads } from '../towns/carters-on-the-roads.js';
import { PeopleOfTheTowns } from '../towns/people-wave-from-the-edge.js';
import { sewRedStitches } from '../zips/red-stitches-hold-it-for-good.js';
import { TheLandTearsOpen } from '../zips/the-land-tears-open.js';
import { RoutesPaintedOnTheLand } from '../routes/paint-the-routes-on-the-land.js';
import { buildStrapsAndButtons } from '../zips/strap-and-button-models.js';
import { standTwelvePulls } from '../zips/twelve-pulls-on-their-zips.js';
import { buildZipRibbons } from '../zips/zip-gorge-ribbon.js';
import { buildZipTeeth } from '../zips/zip-teeth.js';
import { hangTheHaze } from '../look/haze-between-planes.js';

const FIRST_MORNING = { hour: 9 };

export async function buildTheWorld(renderer, finish, camera, say) {
  const scene = new THREE.Scene();
  const w = { scene, thicken: hangTheHaze(scene), lights: hangTheLights(scene), sky: paintTheSky(scene, renderer) };

  // The lights and the sky come first, because every shader is compiled to suit them.
  const { hour } = FIRST_MORNING;
  w.sky.setHour(hour, w.lights.setHour(hour, { x: 0, y: 0, z: 0 }));
  w.nightLight = new RedLightFromTheLining(scene);
  const progress = async (line) => {
    finish.startCompiling(scene, camera);
    await say(line);
  };

  await progress('Dyeing the tweed');
  w.painting = paintTheCountry();
  w.pattern = printThePattern(w.painting.canvas);
  w.water = fillTheSea(w.sky);
  scene.add(w.water.sea, w.water.lakes, buildTheLand(landMaterial(w.painting)));

  await progress('Fitting 12 zips');
  w.ribbons = buildZipRibbons(landMaterial(w.painting, { ribbon: true }));
  w.teeth = buildZipTeeth();
  w.pulls = standTwelvePulls();
  w.straps = buildStrapsAndButtons();
  w.roads = layTheRoads();
  w.stitches = sewRedStitches();
  w.tearing = new TheLandTearsOpen(scene);
  scene.add(w.stitches.group, w.ribbons.group, w.teeth.group, w.pulls.group, w.straps.group, w.roads.group);

  await progress('Waking nobody');
  w.sleeper = sculptTheSleeper();
  w.breath = breatheOutACloud();
  scene.add(w.sleeper, w.breath.cloud);
  w.waking = new HeGetsUp(scene, w.sleeper);

  await progress('Raising 24 landmarks');
  w.landmarks = raiseAll24();
  scene.add(w.landmarks.group);

  await progress('Planting the pockets');
  w.woods = growTheCountry();
  w.farms = buildTheFarms();
  w.crops = plantTheCrops();
  scene.add(w.crops.group);
  w.villages = buildTheVillages();
  w.towns = new BuntingAndBridges(scene);
  w.carters = new CartersOnTheRoads(scene);
  w.townspeople = new PeopleOfTheTowns(scene);
  w.signs = putOutTheSigns();
  scene.add(w.woods.group, w.farms.group, w.villages.group, w.signs.group);
  w.grass = new GrassNearYourFeet(scene, w.painting);
  w.sheep = new SheepThatGraze(scene);

  await progress('Threading the needle');
  const { figure, scarf, joints } = buildDorrie();
  putMoonlightOnHerEdge(figure);
  w.dorrie = figure;
  w.scarf = scarf;
  w.animation = new MenderAnimation(joints);
  w.reelModel = buildTheReel();
  w.paper = paperInHerHands(w.pattern);
  joints.spine.add(w.paper);
  w.handkerchief = buildTheHandkerchief();
  w.handkerchief.group.visible = false;
  scene.add(figure, w.reelModel.cart, w.handkerchief.group);
  for (const thing of [figure, w.reelModel.cart]) thing.traverse((o) => { o.frustumCulled = false; });
  w.people = new PeopleOfTheCountry(scene);
  w.neighbours = new NeighboursOutWalking(scene);
  w.bodkin = new Bodkin(scene);
  w.carried = new ThingsCarried(scene, w.reelModel.body);
  w.dust = new DustAndTracks(scene);
  w.stones = new StonesOnShutRoads(scene);
  w.holes = new HolesInTheRoad(scene);
  w.moths = new MothsDrawnToTheLining(scene);
  w.routes = new RoutesPaintedOnTheLand(scene);
  await progress('Pressing the seams');
  await finish.waitUntilCompiled(scene, camera);
  return w;
}
