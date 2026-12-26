// Flowers in drifts and stones by ones and twos, different in every part of the coat, and turned clods where a
// field has just been ploughed.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { hashOf, valueNoise } from '../coat/the-grain-of-the-cloth.js';
import { air } from './haze-between-planes.js';
import { TilesThatFollowYou } from './tiles-that-follow-you.js';
import { ontoTheRow, whatGrowsAt } from './what-grows-underfoot.js';

const FLOWERS = { size: 20, reach: 40, apart: 0.85 };
const STONES = { size: 20, reach: 40, apart: 1.25 };

/** A stalk, five petals and a yolk. The third number of `part` is 1 for petal, 0.5 for yolk and 0 for stalk. */
function flowerShape() {
  const position = [];
  const part = [];
  const corner = (x, y, z, what) => { position.push(x, y, z); part.push(what); };
  corner(-0.02, 0, 0, 0); corner(0.02, 0, 0, 0); corner(0, 1, 0, 0);
  for (let n = 0; n < 6; n += 1) {
    const a = (n / 6) * Math.PI * 2;
    for (const [turn, out, up] of [[0, 0, 0.98], [-0.42, 0.2, 1.05], [0.42, 0.2, 1.05]]) corner(Math.cos(a + turn) * out, up, Math.sin(a + turn) * out, 1);
  }
  for (let n = 0; n < 3; n += 1) {
    const a = (n / 3) * Math.PI * 2;
    corner(0, 1.1, 0, 0.5);
    corner(Math.cos(a) * 0.075, 1.04, Math.sin(a) * 0.075, 0.5);
    corner(Math.cos(a + 2.1) * 0.075, 1.04, Math.sin(a + 2.1) * 0.075, 0.5);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
  return g;
}

function stoneShape() {
  const g = new THREE.SphereGeometry(1, 6, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const lump = 1 + 0.22 * Math.sin(p.getX(i) * 4 + 1) * Math.cos(p.getZ(i) * 3.4);
    p.setXYZ(i, p.getX(i) * lump, p.getY(i) * 0.62, p.getZ(i) * lump * 0.85);
  }
  g.computeVertexNormals();
  g.deleteAttribute('uv');
  g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(p.count).fill(1), 1));
  return g;
}

function smallMaterial(eyeAt, reach, blows) {
  const material = new THREE.MeshStandardMaterial({ side: blows ? THREE.DoubleSide : THREE.FrontSide, roughness: 0.95, envMapIntensity: 0.5 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { airTime: air.time, eyeAt });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 root; attribute vec4 dye; attribute float part; uniform float airTime; uniform vec3 eyeAt; varying vec3 vTone;')
      .replace('#include <begin_vertex>', `
        float away = distance(root.xz, eyeAt.xz);
        float shown = 1.0 - smoothstep(${(reach * 0.75).toFixed(1)}, ${reach.toFixed(1)}, away);
        float c = cos(dye.w); float s = sin(dye.w);
        vec3 lie = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c) * root.w * shown;
        ${blows ? 'lie.xz *= 1.0 + away * 0.03; lie.xz += vec2(0.86, 0.5) * position.y * position.y * root.w * (0.1 + 0.2 * sin(airTime * 1.7 - dot(root.xz, vec2(0.11, 0.07)) + sin(root.z * 0.05) * 1.5));' : ''}
        vec3 transformed = root.xyz + lie;
        vTone = part > 0.75 ? dye.rgb${blows ? '' : ' * (0.7 + 0.4 * smoothstep(-0.3, 0.6, position.y))'} : part > 0.25 ? vec3(0.85, 0.55, 0.06) : vec3(0.2, 0.32, 0.08);`);
    if (blows) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTone;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTone;');
    if (blows) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  material.customProgramCacheKey = () => (blows ? 'flowers' : 'stones');
  return material;
}

const scatter = (apart, choose) => (x0, z0, size, coat, put, nearZip) => {
  const n = Math.round(size / apart);
  for (let a = 0; a < n; a += 1) {
    for (let b = 0; b < n; b += 1) {
      const [i, j] = [Math.round(x0 / apart) + a, Math.round(z0 / apart) + b];
      const x = x0 + (a + hashOf(i + 7, j)) * apart;
      const z = z0 + (b + hashOf(i, j + 19)) * apart;
      choose(x, z, hashOf(i, j + 400), hashOf(i + 400, j), (at) => whatGrowsAt(coat, ...at, nearZip), put);
    }
  }
};

function chooseFlower(x, z, luck, roll, growsAt, put) {
  const drift = valueNoise(x / 6.5 + 40, z / 6.5);
  if (luck > (drift - 0.42) * 1.5 + 0.03) return;
  const g = growsAt([x, z]);
  if (!g?.flowers || g.bare || (g.rows && luck > 0.05)) return;
  // One kind to a drift, with a few strangers in it.
  const kind = Math.floor((valueNoise(x / 19, z / 19 + 60) * 0.999 + (roll > 0.85 ? roll : 0)) * g.flowers.length) % g.flowers.length;
  put([x, closedLandHeight(x, z), z, 0.36 + roll * 0.24], [...g.flowers[kind], roll * 20]);
}

function chooseStone(x, z, luck, roll, growsAt, put) {
  const g = growsAt([x, z]);
  if (!g?.stones || luck > (g.bare ? 0.75 : 0.075)) return;
  const [px, pz] = g.bare ? ontoTheRow(x, z, g.turn, 1.25) : [x, z];
  const size = g.bare ? 0.07 + roll * 0.13 : 0.09 + roll * roll * 0.34;
  put([px, closedLandHeight(px, pz) + size * 0.12, pz, size], [...g.stones[Math.floor(luck * 997) % g.stones.length], roll * 9]);
}

export class FlowersAndStones {
  constructor(scene, eyeAt) {
    const attributes = [['root', 4], ['dye', 4]];
    const layer = (how, geometry, blows, choose) => new TilesThatFollowYou(scene, { ...how, attributes, most: Math.ceil((how.size / how.apart) ** 2), geometry, material: smallMaterial(eyeAt, how.reach, blows), sow: scatter(how.apart, choose) });
    this.layers = [layer(FLOWERS, flowerShape(), true, chooseFlower), layer(STONES, stoneShape(), false, chooseStone)];
  }
}
