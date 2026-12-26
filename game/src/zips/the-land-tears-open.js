// The moment itself. Where the Pull goes by, the land is torn: turf and cloth fly up on both sides, red threads snap
// and whip over, and dust hangs behind. Everything in the air is worked out from how far the Pull has come and how
// fast it is going, so a picture of it is always a picture of something that really happened there.
import * as THREE from 'three';
import { placeAlongZip, zipById } from './12-zips.js';
import { GORGE, howOpen } from './unzip-the-land-to-get-through.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { paint } from '../look/palette.js';
import { FINISHES, Workbench } from '../look/build-shapes.js';

const CLODS = 220;
const THREADS = 56;
/** One clod for every so many metres of tearing, on each side in turn, and one thread. */
const CLOD_EVERY = 0.36;
const THREAD_EVERY = 1.3;
const FALLS = 15;
const TOO_SLOW = 5;

/** A lump of turf: grass on top, earth beneath, and a rag of tweed hanging off it. */
function clodShape() {
  const b = new Workbench();
  // Torn off square, as cloth is, with the pile on top and the weave hanging out beneath.
  b.box(1.5, 0.16, 1.15, '#7da343', { at: [0, 0.14, 0], turned: [0.05, 0, 0.1] });
  b.box(1.32, 0.3, 0.98, '#6b4a2e', { at: [0.03, -0.06, 0], turned: [0, 0.08, 0.06] });
  b.box(0.7, 0.34, 0.6, '#5a3c24', { at: [-0.2, -0.28, 0.1], turned: [0.2, 0.4, 0] });
  for (let k = 0; k < 5; k += 1) b.box(0.05, 0.5, 0.05, '#d9c08a', { at: [-0.6 + k * 0.3, -0.3, 0.5], turned: [0.5, 0, (k - 2) * 0.16] });
  return b.finish().children[0].geometry;
}

const threadShape = () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1.7, 0, 0], [-0.8, 0.9, 0.3], [0.2, 0.3, -0.3], [1, 1, 0.1], [1.7, 0.2, 0]].map((p) => new THREE.Vector3(...p))), 18, 0.11, 5);

export class TheLandTearsOpen {
  constructor(scene) {
    this.clods = new THREE.InstancedMesh(clodShape(), FINISHES.matt, CLODS);
    this.threads = new THREE.InstancedMesh(threadShape(), new THREE.MeshStandardMaterial({ color: paint('satin'), emissive: paint('satin'), emissiveIntensity: 0.25, roughness: 0.5 }), THREADS);
    for (const mesh of [this.clods, this.threads]) {
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.visible = false;
      scene.add(mesh);
    }
    this.seat = new THREE.Object3D();
  }

  /** Puts one thing that was thrown up when the Pull went by `s` where it has got to by now. False once it has landed. */
  throwUp(mesh, n, zip, s, age, seed, big) {
    const side = seed % 2 ? 1 : -1;
    const [a, b, c] = [hashOf(seed, 3), hashOf(seed, 17), hashOf(5, seed)];
    const up = 5 + a * 8;
    const p = placeAlongZip(zip, s);
    const across = side * (1.5 + b * 4 + (5 + c * 9) * age);
    const forward = (b - 0.35) * 7 * age;
    const x = p.x - p.tz * across + p.tx * forward;
    const z = p.z + p.tx * across + p.tz * forward;
    const y = closedLandHeight(x, z) + 0.6 + up * age - (FALLS * age * age) / 2;
    if (y < closedLandHeight(x, z) - 0.3 || s < 4) return false;
    // Nothing flies into your face.
    if (this.eye && Math.hypot(x - this.eye.x, y - this.eye.y, z - this.eye.z) < 17) return false;
    this.seat.position.set(x, y, z);
    this.seat.rotation.set(age * (3 + a * 6), seed, age * (2 + b * 5));
    this.seat.scale.setScalar(big * (0.5 + c * c * 1.7));
    this.seat.updateMatrix();
    mesh.setMatrixAt(n, this.seat.matrix);
    return true;
  }

  show(state, ride, running = [], eye = null) {
    this.eye = eye;
    let clods = 0;
    let threads = 0;
    // The Pull that she rides, and any that is running home by itself after she has sewn it open.
    const tearing = running.filter((zip) => state.coat.sewn[zip.id] === 'open').map((zip) => ({ zip, speed: 60 }));
    if (ride.zip && ride.speed > TOO_SLOW) tearing.push({ zip: zipById(ride.zip), speed: ride.speed });
    for (const { zip, speed } of tearing) {
      const at = state.coat.openMetres[zip.id];
      const furthest = speed * 2.1;
      for (let j = Math.floor(at / CLOD_EVERY); j * CLOD_EVERY > at - furthest && clods < CLODS; j -= 1) {
        if (this.throwUp(this.clods, clods, zip, j * CLOD_EVERY, (at - j * CLOD_EVERY) / speed, j, 1.05)) clods += 1;
      }
      for (let j = Math.floor(at / THREAD_EVERY); j * THREAD_EVERY > at - furthest && threads < THREADS; j -= 1) {
        if (this.throwUp(this.threads, threads, zip, j * THREAD_EVERY, (at - j * THREAD_EVERY) / speed, j + 1, 1.1)) threads += 1;
      }
    }
    for (const [mesh, n] of [[this.clods, clods], [this.threads, threads]]) {
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** The dust that hangs over the fold behind a Pull at speed. */
  raiseDust(dust, state, ride, dt) {
    if (!ride.zip || ride.speed < TOO_SLOW) return;
    this.owed = Math.min(4, (this.owed ?? 0) + ride.speed * dt * 0.7);
    const zip = zipById(ride.zip);
    while (this.owed > 1) {
      this.owed -= 1;
      this.raised = (this.raised ?? 0) + 1;
      const [a, b] = [hashOf(this.raised, 2), hashOf(9, this.raised)];
      const s = Math.max(1, state.coat.openMetres[zip.id] - 4 - a * GORGE.foldBehindPull);
      const p = placeAlongZip(zip, s);
      const side = this.raised % 2 ? 1 : -1;
      const across = side * (GORGE.halfWidth * howOpen(state.coat.openMetres[zip.id], s) + 2 + b * 4);
      const x = p.x - p.tz * across;
      const z = p.z + p.tx * across;
      dust.puff(x, closedLandHeight(x, z) + 1, z, b > 0.72 ? 'lining' : 'grass', { size: 3 + b * 4, vx: -p.tz * side * (3 + a * 3), vz: p.tx * side * (3 + a * 3), vy: 2 + b * 3, life: 2.4 + a * 1.4 });
    }
  }
}
