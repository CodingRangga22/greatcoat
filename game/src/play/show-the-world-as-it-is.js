// Draws the state. Nothing here decides anything: it moves the models to where the game says they are, sets
// the light for the hour, and passes the picture on to be finished.
import * as THREE from 'three';
import { landRise, outBreath } from '../coat/he-breathes-and-the-land-rises.js';
import { SHIVER_BELOW } from '../coat/he-shivers-and-a-road-shuts.js';
import { poseTheReel } from '../travel/the-reel-model.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { clamp, settle } from '../coat/smooth-maths.js';
import { air } from '../look/haze-between-planes.js';
import { heIsAwake, heIsGettingUp } from '../story/he-gets-up.js';
import { lightTheWindows } from '../look/build-shapes.js';

const HAZE_ON_THE_GROUND = 0.00036;
const seat = new THREE.Vector3();

function poseTheMender(game, dt, clock) {
  const { state, world, walker, reel, glider, ride } = game;
  const m = state.mender;
  const d = world.dorrie;
  let doing = 'idle';
  let about = { stride: walker.stride, speed: walker.speed ?? 0, land: walker.landedHard };
  d.position.set(m.x, m.y, m.z);
  d.rotation.set(0, m.facing, 0);
  if (m.mode === 'cart') {
    doing = game.pointing > 0 ? 'point' : 'drive';
    world.reelModel.body.localToWorld(seat.copy(world.reelModel.seat));
    d.position.copy(seat);
    d.quaternion.copy(world.reelModel.cart.quaternion);
    d.rotateZ(-reel.roll * 0.5);
    // Driving along the lip of an open zip, she cannot help looking down into it.
    game.looksAside = settle(game.looksAside ?? 0, game.camera.lipSide * 0.62, 3, dt);
    d.rotateY(-game.looksAside);
    about = { turn: reel.steer };
  } else if (m.mode === 'pull') {
    doing = 'ride';
    d.rotateX(clamp(ride.speed * 0.006, -0.16, 0.16));
  } else if (m.mode === 'glide') {
    doing = 'glide';
    d.rotation.set(glider.pitch * 0.3, m.facing, -glider.bank * 0.75, 'YXZ');
  } else if (game.busy) doing = game.busy.doing;
  else if (game.pages.current === 'map') doing = 'map';
  else if (heIsGettingUp(state)) doing = 'cheer';
  else if (walker.climbing) doing = 'climb';
  else if (!walker.grounded) doing = 'jump';
  else if (walker.speed > 0.4) doing = 'stride';
  d.rotation.order = 'YXZ';
  world.animation.update(doing, about, clock, dt);
  world.scarf.blow(game.speed ?? 0, clock);

  world.paper.visible = doing === 'map';
  const h = world.handkerchief;
  h.group.visible = m.mode === 'glide';
  if (h.group.visible) {
    h.group.position.copy(d.position);
    h.group.quaternion.copy(d.quaternion);
    h.group.translateY(4.05);
    h.group.translateZ(0.35);
    h.billow(glider.open, clock, glider.lift);
  }
}

/** Moves everything to match the state. `dt` is 0 in a frozen picture. */
export function showTheWorld(game, dt) {
  const { state, world, camera, reel } = game;
  const m = state.mender;
  const clock = state.seconds;
  air.time.value = clock;

  // Zips first: everything else stands on them.
  const moved = world.ribbons.show(state.coat);
  world.teeth.show(state.coat);
  world.straps.show(state.coat, dt || 1);
  world.tearing.show(state, game.ride, game.runningHome, camera.lens.position);
  world.pulls.show(state, game.ride, dt || 1, clock);
  if (moved || !game.roadsShown) world.roads.show(state.coat);
  game.roadsShown = true;

  const look = world.lights.setHour(state.hour, m, m.mode === 'glide' && m.y > 120 ? 330 : 210);
  world.sky.setHour(state.hour, look);
  const eye = camera.lens.position;
  const high = Math.max(0, eye.y - Math.max(0, closedLandHeight(eye.x, eye.z)) - 30);
  world.stitches.show(state.coat, high, eye);
  world.towns.show(state, eye);
  world.thicken(look.haze, HAZE_ON_THE_GROUND / (1 + high / 60));
  lightTheWindows(look.night);
  world.sky.dome.position.copy(eye);
  // From high up the sheep are smaller than a stitch, and so are the shadows of the teeth.
  world.sheep.mesh.visible = high < 220;
  world.villages.group.visible = high < 420;
  world.signs.group.visible = high < 220;
  world.signs.nearTo(eye);
  world.teeth.cut(eye);
  for (const pull of world.pulls.group.children) pull.visible = high < 420 || pull.position.distanceTo(eye) < 1500;
  world.crops.show(eye);
  world.woods.thin(eye, high > 220);
  world.woods.closer.look(camera.lens);
  world.reelModel.cart.visible = high < 220;
  for (const layer of [world.teeth.group, world.ribbons.group]) for (const mesh of layer.children) mesh.castShadow = high < 220;
  if (world.shadowsOfSmallThings !== high < 420) {
    world.shadowsOfSmallThings = high < 420;
    for (const layer of [world.pulls.group, world.straps.group, world.farms.group]) layer.traverse((mesh) => { if (mesh.isMesh) mesh.castShadow = high < 420; });
  }

  // He breathes: the country is the fixed thing here, so it is the sea and his head that rise and fall.
  const rise = landRise(state.breathClock);
  world.water.sea.position.y = -rise;
  world.water.sea.position.x = Math.round(eye.x / 400) * 400;
  world.water.sea.position.z = Math.round(eye.z / 400) * 400;
  world.sleeper.position.y = world.sleeper.userData.rest ??= world.sleeper.position.y;
  world.sleeper.position.y -= rise * 1.6;
  world.breath.show(state.breathClock);
  world.breath.cloud.visible = !heIsAwake(state);
  world.waking.show(game, clock);
  air.frost.value = settle(air.frost.value, state.warmth < SHIVER_BELOW ? 0.9 * look.night : 0, 0.6, dt || 9);
  world.sleeper.userData.eye.visible = !heIsAwake(state) && look.night > 0.3 && state.warmth < SHIVER_BELOW;

  poseTheReel(world.reelModel, state.cart, reel);
  world.reelModel.cart.updateMatrixWorld(true);
  poseTheMender(game, dt || 0.016, clock);
  world.landmarks.move({ hour: state.hour, seconds: clock, night: look.night, wind: 0.35 + 0.65 * outBreath(state.breathClock) });
  world.people.update(state, clock, dt);
  world.neighbours.update(clock, look.night, high > 220, m);
  world.bodkin.update(state, clock, dt);
  world.carters.update(game, clock, eye, look.night);
  world.townspeople.update(state, clock, eye);
  world.carried.update(state, clock, dt);
  world.sheep.update(dt, clock, { x: m.x, z: m.z, speed: game.speed });
  world.signs.show(state.noticed);
  world.stones.show(state.shutRoads);
  world.holes.show(state.holes);
  world.moths.update(state, look.night, clock, dt || 4);
  world.nightLight.update(state, look.night, dt || 0.4);
  world.dust.update(dt, air.sunColour.value, look.night);
  world.routes.update(state.chosenWay, camera.lens, dt || 1, Boolean(game.dilemma) || camera.opening > 0.05 || camera.mapOpen > 0.5 || heIsGettingUp(state));
  world.grass.follow(state.coat, camera.lens, m, { stirred: moved, hidden: high > 90, frozen: !dt });
  game.finish.uniforms.cold.value = settle(game.finish.uniforms.cold.value, look.night * 0.5 + (state.warmth < 60 ? 0.35 : 0), 2, dt || 1);
  game.finish.uniforms.exposure.value = 1.3 + look.night * 0.12;
  game.drawn = game.finish.render(world.scene, camera.lens, camera.mapOpen > 0.985 ? 0.42 : 1);
}
