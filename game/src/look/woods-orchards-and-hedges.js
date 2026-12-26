// Everything that grows: round woolly trees, dark collar pines, orchard rows, and hedges with gaps and gates.
import * as THREE from 'three';
import { EDGES, metresInsideTheCoat, regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { nearestZip } from '../zips/12-zips.js';
import { roadUnder } from '../travel/what-is-underfoot.js';
import { LAKES, closedLandHeight, slopeOfTheLand } from '../coat/land-height-from-the-coat.js';
import { hashOf, valueNoise } from '../coat/the-grain-of-the-cloth.js';
import { fieldAt, hedgeStitches } from './fields-and-hedges.js';
import { seededDice } from '../coat/smooth-maths.js';
import { CloserMeansLeafier, placeOf } from './closer-means-leafier.js';
import { collarPine, gateInTheHedge, hedgerow, woollyTree } from './crowns-pines-and-hedges.js';
import { leafMaterial } from './leaves-that-let-light-through.js';
import { paint } from './palette.js';
import { FINISHES } from './build-shapes.js';
import { rememberCrown } from '../camera/nothing-in-the-way.js';
import { addPost } from '../play/solid-things.js';

const WHITE = new THREE.Color(1, 1, 1);
const HEDGE_LONG = 20;
const CLEAR = { watch: 62, tower: 70, buckle: 74, mill: 62, town: 105, market: 88, sweet: 60, label: 62, 'moth-lake': 134, sunflowers: 82, thimble: 46, pincushion: 95, harbour: 60, orchard: 40, elbow: 150, falls: 74, chin: 60 };

/** Is this open ground: away from roads, zips, water and landmarks? */
export function openGround(x, z, margin = 0) {
  if (metresInsideTheCoat(x, z) < 20 + margin) return false;
  const zip = nearestZip(x, z);
  if (zip && Math.abs(zip.across) < 40 + margin && zip.s > -30 && zip.s < zip.zip.length + 30) return false;
  const road = roadUnder(x, z);
  if (road && road.away < 9 + margin) return false;
  for (const l of LAKES) if (Math.hypot(x - l.x, z - l.z) < l.radius * 1.14 + margin) return false;
  for (const l of LANDMARKS) {
    if (Math.hypot(x - l.x, z - l.z) < (CLEAR[l.id] ?? 44) + margin) return false;
    if (Math.hypot(x - l.stop[0], z - l.stop[1]) < 14 + margin) return false;
  }
  return Math.abs(z - 80) > 52 || regionOfTheCoatAt(x, z) !== 'belt';
}

/** One kind of plant, sorted into square patches so that whole woods can be skipped when out of view. */
function plant(group, geometry, material, plants, patch = 520) {
  const patches = new Map();
  for (const t of plants) {
    const k = `${Math.floor(t.x / patch)},${Math.floor(t.z / patch)}`;
    if (!patches.has(k)) patches.set(k, []);
    patches.get(k).push(t);
  }
  for (const list of patches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((t, n) => {
      mesh.setMatrixAt(n, placeOf(t));
      mesh.setColorAt(n, t.colour ?? WHITE);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
}

export function growTheCountry() {
  const group = new THREE.Group();
  group.name = 'what grows';
  const dice = seededDice(77);
  const round = [];
  const pines = [];
  const greens = ['#6f9440', '#86a64a', '#57803f', '#9aa84c'].map(paint);
  const autumn = [paint('autumn'), paint('#dba63c'), paint('russet')];
  for (let n = 0; n < 15000 && round.length < 2500; n += 1) {
    const x = EDGES.minX + dice() * (EDGES.maxX - EDGES.minX);
    const z = -1540 + dice() * 3060;
    if (!openGround(x, z)) continue;
    const region = regionOfTheCoatAt(x, z);
    if (region === 'collar') continue;
    const field = fieldAt(x, z, region);
    const copse = valueNoise(x / 95 + 9, z / 95 - 4);
    const likes = region === 'right-sleeve' ? 0.8 : field && field.toEdge < 7 ? 0.5 : region === 'skirts' ? 0.64 : 0.72;
    if (copse < likes || slopeOfTheLand(x, z) > 0.7) continue;
    const roll = dice();
    round.push({ x, z, size: 3.1 + dice() * 2.9, tall: 0.95 + dice() * 0.4, turn: dice() * 6.28, colour: (roll > 0.8 ? autumn[Math.floor(dice() * 3)] : greens[Math.floor(dice() * 4)]).clone().multiplyScalar(0.9 + dice() * 0.22) });
  }
  // Orchard rows round the left cuff and up the sleeve.
  for (let row = -14; row < 15; row += 1) {
    for (let k = -46; k < 34; k += 1) {
      const u = k * 15;
      const v = row * 15;
      const x = -1330 + u * -0.6 - v * 0.8;
      const z = 110 + u * 0.8 - v * 0.6;
      if (regionOfTheCoatAt(x, z) !== 'left-sleeve' || !openGround(x, z, 1) || hashOf(row, Math.floor(k / 7)) < 0.36) continue;
      round.push({ x, z, size: 2.3 + dice() * 0.5, turn: dice() * 6, colour: greens[Math.floor(dice() * 3)] });
    }
  }
  for (let n = 0; n < 9000 && pines.length < 1500; n += 1) {
    const x = -640 + dice() * 1280;
    const z = -1500 + dice() * 560;
    if (!openGround(x, z)) continue;
    const thick = Math.hypot(x + 430, z + 1290) < 190 ? 1 : 0;
    const high = closedLandHeight(x, z);
    if (!thick && (valueNoise(x / 80, z / 80) < 0.56 || (high > 105 && dice() > 0.2))) continue;
    if (slopeOfTheLand(x, z) > 1.1) continue;
    const snowy = high > 62;
    pines.push({ x, z, size: 4 + dice() * 4.2, turn: dice() * 6.28, colour: (snowy ? paint('#a9bfb6') : paint('pine')).multiplyScalar(0.85 + dice() * 0.35) });
  }
  const plain = leafMaterial({ plain: true });
  plant(group, woollyTree(0), plain, round);
  plant(group, collarPine(0), plain, pines);
  for (const t of [...round, ...pines]) {
    const foot = closedLandHeight(t.x, t.z);
    addPost(t.x, t.z, t.size * 0.17, -50, foot + t.size * 1.4);
    rememberCrown(t.x, t.z, t.size * 0.85, foot, foot + t.size * 2.2);
  }

  const hedgeGreen = ['#4d7236', '#587d3c', '#66853f', '#74803c'].map(paint);
  const hedges = [];
  const gates = [];
  hedgeStitches((x, z) => openGround(x, z, 2) && slopeOfTheLand(x, z) < 0.6).forEach((s, n) => {
    const [ex, ez] = [Math.cos(s.angle) * HEDGE_LONG * 0.5, Math.sin(s.angle) * HEDGE_LONG * 0.5];
    const tip = Math.atan((closedLandHeight(s.x + ex, s.z + ez) - closedLandHeight(s.x - ex, s.z - ez)) / HEDGE_LONG);
    const roll = hashOf(n, 11);
    const at = { x: s.x, z: s.z, turn: -s.angle, tip, size: 1 };
    // One length in eight is missing, and half of those have a gate in them.
    if (roll < 0.06) gates.push(at);
    else if (roll > 0.13) hedges.push({ ...at, tall: 0.62 + hashOf(n, 23) * 0.62, thick: 0.8 + hashOf(n, 37) * 0.45, colour: hedgeGreen[Math.floor(hashOf(n, 5) * 4)].clone().multiplyScalar(0.88 + hashOf(n, 6) * 0.26) });
  });
  plant(group, hedgerow(0), plain, hedges, 700);
  plant(group, gateInTheHedge(), FINISHES.matt, gates, 9999);
  const fences = group.children.at(-1);
  const closer = new CloserMeansLeafier(group, leafMaterial(), [
    { plants: round, clumps: woollyTree(1), leaves: woollyTree(2) },
    { plants: pines, clumps: collarPine(1), leaves: collarPine(2) },
    { plants: hedges, clumps: hedgerow(1), leaves: hedgerow(2) },
  ]);
  const leafy = new Set(closer.kinds.flatMap((k) => k.drawn));
  /** From high up, or through a kilometre of haze, some of the trees in a far wood look the same as all of them. */
  const thin = (eye, high) => {
    for (const mesh of group.children) {
      if (mesh === fences) { mesh.visible = !high; continue; }
      if (!mesh.isInstancedMesh || leafy.has(mesh)) continue;
      mesh.userData.all ??= mesh.count;
      const away = mesh.boundingSphere.center.distanceTo(eye);
      // Nor can you tell, from up there, whether each of them has a shadow.
      mesh.castShadow = !high;
      const share = high && away > 600 ? 0.18 : away > 1150 ? 0.5 : 1;
      mesh.count = Math.ceil(mesh.userData.all * share);
    }
  };
  return { group, thin, closer, trees: round.length + pines.length, hedges: hedges.length, gates: gates.length };
}
