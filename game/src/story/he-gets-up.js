// The second ending, played out in the country itself: at dawn the Sleeper opens both eyes and stands, his head goes up
// through the clouds, and the snow slides off his hat. How far he has got follows from the seconds since he woke, so
// the scene can be stopped, or missed out with any key, and he is still awake afterwards.
import * as THREE from 'three';
import { clamp, lerp } from '../coat/smooth-maths.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { dawnPutsItRight } from '../coat/he-shivers-and-a-road-shuts.js';
import { HEAD, bothEyesOpen, mufflerRoundHisNeck } from '../landmarks/sleeping-face-on-the-horizon.js';
import { hairsHangingDown } from '../landmarks/lookout-under-the-chin.js';
import { landmarkById } from '../landmarks/24-landmarks.js';
import { cloudsRoundTheCoat } from '../look/clouds-far-below.js';
import { CheeringUnderHisChin } from './cheering-under-his-chin.js';
import { ENDINGS } from './three-endings.js';

const WAKES_AT = 7;
/** Seconds that he takes to stand, and that the scene lasts altogether; and the metres that his head goes up,
 *  and back from the collar as he straightens. */
const STANDING_UP = 12;
export const SCENE = 18;
const GOES_UP = 200;
const GOES_BACK = 330;
/** Nobody can miss the scene out before it has begun. */
const NOT_BEFORE = 1.5;
const SNOW = 260;
const SNOW_FALLS = 52;
/** Where she stands for it: on the planks, a little to one side. */
const ON_THE_LOOKOUT = { x: 2.6, z: -1419.5 };

export const heIsAwake = (state) => state.ending === 'wake-him';
const share = (state) => (heIsAwake(state) ? clamp((state.awakeFor ?? SCENE) / STANDING_UP, 0, 1) : 0);
/** Slow to begin with, and slow to finish: nobody spills their tea. */
export const howFarUp = (state) => { const t = share(state); return t * t * (3 - 2 * t); };
export const heIsGettingUp = (state) => heIsAwake(state) && state.awakeFor < SCENE;

export const headlineOfTheScene = () => ({ line: 'HE GETS UP, AND THE COUNTRY WALKS SOUTH', more: `ENDING ${ENDINGS.findIndex((e) => e.id === 'wake-him') + 1} OF ${ENDINGS.length}`, kind: 'wide ending' });

/** From behind her on the lookout, looking up under his chin; the camera's eye rises with his. */
export const fromTheLookout = (m, up) => ({ at: [m.x + 3.2, m.y + 1.1, m.z + 7.8], to: [HEAD.x + 10, m.y + 1.1 + lerp(150, 292, up), HEAD.z - GOES_BACK], fov: 76 });

/** Moves the scene on. Any key finishes it, and then the country is hers to walk about in again. */
export function letHimGetUp(game, wish, dt) {
  const { state, camera, walker } = game;
  if (!heIsAwake(state) || game.pages.current) return;
  if (state.awakeFor === 0) {
    if (state.hour > WAKES_AT) state.day += 1;
    state.hour = WAKES_AT;
    dawnPutsItRight(state);
    Object.assign(state.mender, { ...ON_THE_LOOKOUT, y: closedLandHeight(0, landmarkById('chin').z) + 6.1, facing: Math.PI, mode: 'foot' });
    Object.assign(walker, { vx: 0, vz: 0, vy: 0, grounded: true });
    game.news.queue.length = 0;
    game.news.now = null;
    game.sound.play('shiver');
  }
  if (state.awakeFor >= SCENE) return;
  state.awakeFor += dt;
  if (state.awakeFor > NOT_BEFORE && wish.taps.length) state.awakeFor = SCENE;
  camera.shake = Math.max(camera.shake, 0.12 * Math.sin(Math.PI * share(state)));
  camera.tripod = state.awakeFor < SCENE ? fromTheLookout(state.mender, howFarUp(state)) : null;
  if (!camera.tripod) { camera.settled = false; camera.jumpBehind(state.mender.facing); game.keep(); }
}

export class HeGetsUp {
  /** Everything that only he needs is built when he wakes, and not before. */
  constructor(scene, sleeper) {
    Object.assign(this, { scene, sleeper, built: false });
    // The hairs that hang down to the lookout go up with the moustache that they belong to.
    this.hairs = hairsHangingDown();
    const { x, z } = landmarkById('chin');
    this.hairs.position.set(x, closedLandHeight(x, z), z);
    this.foot = this.hairs.position.y;
    this.hangs = z;
    scene.add(this.hairs);
  }

  build() {
    this.built = true;
    this.eyes = bothEyesOpen();
    this.sleeper.add(this.eyes, mufflerRoundHisNeck());
    this.clouds = cloudsRoundTheCoat();
    this.crowd = new CheeringUnderHisChin(this.scene);
    const lump = new THREE.SphereGeometry(1, 9, 6);
    this.snow = new THREE.InstancedMesh(lump, new THREE.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.75, emissive: 0x8fa6cc, emissiveIntensity: 0.28 }), SNOW);
    this.snow.frustumCulled = false;
    this.scene.add(this.snow, this.clouds.mesh);
    this.seat = new THREE.Object3D();
  }

  show(game, clock) {
    const { state } = game;
    const awake = heIsAwake(state) && !(state.awakeFor === 0);
    if (awake && !this.built) this.build();
    if (!this.built) return;
    const up = howFarUp(state);
    for (const thing of [this.eyes, this.clouds.mesh, this.snow]) thing.visible = awake;
    this.crowd.show(awake && state.awakeFor < SCENE, clock);
    if (!awake) return;
    this.sleeper.position.y += GOES_UP * up;
    this.sleeper.position.z = HEAD.z - GOES_BACK * up;
    this.sleeper.rotation.x = -0.06 + 0.13 * up;
    this.hairs.position.y = this.foot + GOES_UP * up;
    this.hairs.position.z = this.hangs - GOES_BACK * up;
    this.eyes.userData.open(clamp(share(state) * 3.2, 0, 1));
    this.clouds.gather(share(state), clock);
    this.slideTheSnow(share(state) * STANDING_UP);
  }

  /** Snow lies along the brim and the brows until he moves, and then lets go a little at a time. */
  slideTheSnow(seconds) {
    const { scale } = HEAD;
    let n = 0;
    for (let k = 0; k < SNOW; k += 1) {
      const [a, b, c] = [hashOf(k, 3), hashOf(k, 11), hashOf(k, 29)];
      const round = Math.PI * (k / SNOW);
      const front = Math.sin(round);
      // It goes from over his eyes first, so that it does not fall in them.
      const lets = 0.8 + (1 - front * front) * 7 + a * 3;
      const age = Math.max(0, seconds - lets);
      const out = 1 + (age * (16 + b * 20)) / scale;
      const y = this.sleeper.position.y + (0.665 + c * 0.03) * scale - (SNOW_FALLS * age * age) / 2 + 9 * age;
      if (y < 20) continue;
      this.seat.position.set(HEAD.x - Math.cos(round) * scale * 1.02 * out, y, this.sleeper.position.z + front * scale * 0.9 * out);
      this.seat.rotation.set(age * a * 2, k, age * b);
      const big = 6 + c * 9;
      this.seat.scale.set(big * 1.5, big * (age ? 0.8 : 0.55), big);
      this.seat.updateMatrix();
      this.snow.setMatrixAt(n, this.seat.matrix);
      n += 1;
    }
    this.snow.count = n;
    this.snow.instanceMatrix.needsUpdate = true;
  }
}
