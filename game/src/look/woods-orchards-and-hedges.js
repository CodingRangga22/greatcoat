// Everything that grows: round woolly trees, dark collar pines, orchard rows, and hedges like great stitches.
import * as THREE from 'three';
import { EDGES, metresInsideTheCoat, regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { LAKES, closedLandHeight, slopeOfTheLand } from '../coat/land-height-from-the-coat.js';
import { hashOf, seededDice, valueNoise } from '../coat/smooth-maths.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { nearestZip } from '../zips/12-zips.js';
import { roadUnder } from '../travel/what-is-underfoot.js';
import { addPost } from '../play/solid-things.js';
import { fieldAt, hedgeStitches } from './fields-and-hedges.js';
import { mergeParts, tint } from './build-shapes.js';
import { paint } from './palette.js';
import { air } from './haze-between-planes.js';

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

/** A crown like a ball of wool: lumpy, darker underneath, on a short trunk. */
function woollyTree(detail) {
  const crown = new THREE.IcosahedronGeometry(1, detail);
  const p = crown.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const puff = 1 + 0.13 * Math.sin(x * 5.1 + 1) * Math.sin(y * 4.7) + 0.1 * Math.sin(z * 6.3 + y * 3);
    p.setXYZ(i, x * puff, y * puff * 0.92 + 1.25, z * puff);
  }
  crown.computeVertexNormals();
  // Smooth the facets by taking most of the light direction from the ball itself.
  const n = crown.attributes.normal;
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 1) {
    v.set(p.getX(i), p.getY(i) - 1.25, p.getZ(i)).normalize();
    w.fromBufferAttribute(n, i).lerp(v, 0.72).normalize();
    n.setXYZ(i, w.x, w.y, w.z);
  }
  tint(crown, '#ffffff');
  const c = crown.attributes.color;
  for (let i = 0; i < p.count; i += 1) {
    const shade = 0.62 + 0.4 * Math.min(1, Math.max(0, (p.getY(i) - 0.4) / 1.6));
    c.setXYZ(i, shade, shade, shade);
  }
  crown.deleteAttribute('uv');
  const trunk = new THREE.CylinderGeometry(0.11, 0.17, 0.7, 6, 1, true).translate(0, 0.25, 0);
  trunk.deleteAttribute('uv');
  return mergeParts([crown, tint(trunk, '#6b4c35')]);
}

function collarPine() {
  const parts = [];
  for (let n = 0; n < 4; n += 1) {
    const r = 1 - n * 0.22;
    const cone = new THREE.ConeGeometry(r * 0.72, 1.15, 9, 1, true).translate(0, 0.95 + n * 0.62, 0);
    cone.deleteAttribute('uv');
    tint(cone, '#ffffff');
    const c = cone.attributes.color;
    const p = cone.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const tip = (p.getY(i) - (0.375 + n * 0.62)) / 1.15;
      const shade = 0.55 + 0.55 * tip;
      c.setXYZ(i, shade, shade, shade);
    }
    parts.push(cone);
  }
  const trunk = new THREE.CylinderGeometry(0.09, 0.13, 0.7, 6, 1, true).translate(0, 0.25, 0);
  trunk.deleteAttribute('uv');
  parts.push(tint(trunk, '#5c4231'));
  return mergeParts(parts);
}

function hedgeStitch() {
  const shape = new THREE.CapsuleGeometry(1.25, 11.5, 3, 8).rotateZ(Math.PI / 2);
  const p = shape.attributes.position;
  for (let i = 0; i < p.count; i += 1) p.setY(i, p.getY(i) * (1 + 0.16 * Math.sin(p.getX(i) * 1.9)) + 0.75);
  shape.computeVertexNormals();
  shape.deleteAttribute('uv');
  return tint(shape, '#ffffff');
}

/** One kind of plant, sorted into square patches so that whole woods can be skipped when out of view. */
function plant(group, geometry, material, plants, patch = 520) {
  const patches = new Map();
  for (const t of plants) {
    const k = `${Math.floor(t.x / patch)},${Math.floor(t.z / patch)}`;
    if (!patches.has(k)) patches.set(k, []);
    patches.get(k).push(t);
  }
  const spot = new THREE.Object3D();
  for (const list of patches.values()) {
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    list.forEach((t, n) => {
      spot.position.set(t.x, closedLandHeight(t.x, t.z) - 0.25, t.z);
      spot.rotation.set(0, t.turn, t.tip ?? 0);
      spot.scale.set(t.size, t.size * (t.tall ?? 1), t.size);
      spot.updateMatrix();
      mesh.setMatrixAt(n, spot.matrix);
      mesh.setColorAt(n, t.colour);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
}

function swayingMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.5 });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.airTime = air.time;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float airTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float gust = sin(airTime * 1.1 + instanceMatrix[3].x * 0.05 + instanceMatrix[3].z * 0.04);
        transformed.x += gust * 0.035 * transformed.y * transformed.y * 0.35;
      #endif`);
  };
  return material;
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
  const leaf = swayingMaterial();
  plant(group, woollyTree(1), leaf, round);
  plant(group, collarPine(), leaf, pines);
  for (const t of [...round, ...pines]) addPost(t.x, t.z, t.size * 0.17, -50, closedLandHeight(t.x, t.z) + t.size * 1.4);

  const hedgeGreen = [paint('#4f7239'), paint('#5f8040'), paint('#6e8a45')];
  const stitches = hedgeStitches((x, z) => openGround(x, z, 2) && slopeOfTheLand(x, z) < 0.6).map((s, n) => ({ x: s.x, z: s.z, turn: -s.angle, size: 1, colour: hedgeGreen[n % 3] }));
  plant(group, hedgeStitch(), leaf, stitches, 700);
  /** From high up, half of the trees in a far wood look the same as all of them. */
  const thin = (eye, high) => {
    for (const mesh of group.children) {
      if (!mesh.isInstancedMesh) continue;
      mesh.userData.all ??= mesh.count;
      const far = high && mesh.boundingSphere.center.distanceTo(eye) > 750;
      mesh.count = far ? Math.ceil(mesh.userData.all * 0.5) : mesh.userData.all;
    }
  };
  return { group, thin, trees: round.length + pines.length, hedges: stitches.length };
}
