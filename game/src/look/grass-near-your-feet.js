// Grass, only where you are close enough to see it: fine blades in clumps round your feet and longer, looser
// ones out to the next hedge. Every blade takes its colour from the ground that it stands on, the wind goes
// through all of them in the same waves, and they lie down where somebody treads.
import * as THREE from 'three';
import { EDGES } from '../coat/the-country-is-a-coat.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { hashOf, valueNoise } from '../coat/the-grain-of-the-cloth.js';
import { FlowersAndStones } from './flowers-and-stones.js';
import { air } from './haze-between-planes.js';
import { paint } from './palette.js';
import { TilesThatFollowYou } from './tiles-that-follow-you.js';
import { ontoTheRow, whatGrowsAt } from './what-grows-underfoot.js';

const NEAR = { size: 12, reach: 25, apart: 0.43, blades: 6, wide: 0.5, tall: 1 };
const FAR = { size: 32, reach: 84, apart: 1.05, blades: 6, wide: 1.05, tall: 1.12 };

/** A clump of blades, each a bent sliver. `across` says which way a blade is widened by the shader. */
function clump(blades, spread, bent) {
  const position = [];
  const across = [];
  const index = [];
  for (let n = 0; n < blades; n += 1) {
    const a = n * 2.4 + 0.4;
    const out = spread * Math.sqrt((n + 0.5) / blades);
    const lean = 0.18 + hashOf(n, 3) * 0.42;
    const tall = 0.62 + hashOf(n, 9) * 0.5;
    const facing = a + (hashOf(n, 5) - 0.5) * 2.4;
    const [cx, cz] = [Math.cos(a) * out, Math.sin(a) * out];
    const [dx, dz] = [Math.cos(facing), Math.sin(facing)];
    const first = position.length / 3;
    const at = (t, side) => {
      position.push(cx + dx * lean * t * t, tall * t * (1 - 0.18 * t * lean), cz + dz * lean * t * t);
      across.push(-dz * side, 0, dx * side);
    };
    if (bent) {
      at(0, -1); at(0, 1); at(0.55, -0.72); at(0.55, 0.72); at(1, 0);
      index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2, first + 2, first + 3, first + 4);
    } else {
      at(0, -1); at(0, 1); at(1, 0);
      index.push(first, first + 1, first + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('across', new THREE.Float32BufferAttribute(across, 3));
  g.setIndex(index);
  return g;
}

function bladeMaterial(painting, feet, eyeAt, { reach, from }) {
  const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.4 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      airTime: air.time, sunColour: air.sunColour, nightAmount: air.night, frostAmount: air.frost, feet, eyeAt,
      paintedCountry: { value: painting.texture }, furrowMask: { value: painting.furrowMask },
      countryEdges: { value: new THREE.Vector4(EDGES.minX, EDGES.minZ, EDGES.maxX, EDGES.maxZ) },
      strawColour: { value: paint('#ecd48a') }, mauveColour: { value: paint('#a884b4') },
    });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 across; attribute vec4 root; attribute vec4 habit;
      uniform float airTime, frostAmount; uniform vec3 feet, eyeAt, strawColour, mauveColour; uniform vec4 countryEdges;
      uniform sampler2D paintedCountry, furrowMask;
      varying vec3 vTone;`)
      .replace('#include <begin_vertex>', `
        // habit: which way it is turned, how stiff it stands, whose colour its tips take, and a little luck.
        float away = distance(root.xz, eyeAt.xz);
        float grown = (1.0 - smoothstep(${(reach * 0.72).toFixed(1)}, ${reach.toFixed(1)}, away)) * ${from ? `smoothstep(${(from * 0.6).toFixed(1)}, ${from.toFixed(1)}, away)` : 'smoothstep(1.6, 4.0, distance(root.xyz, eyeAt))'};
        grown *= step(0.001, root.w); // Folded away over an open zip.
        float trodden = smoothstep(0.5, 1.5, distance(root.xyz, feet));
        float tall = root.w * grown * (0.2 + 0.8 * trodden);
        float c = cos(habit.x); float s = sin(habit.x);
        vec3 lie = vec3(position.x * c - position.z * s, position.y, position.x * s + position.z * c);
        vec3 wide = vec3(across.x * c - across.z * s, 0.0, across.x * s + across.z * c);
        float up = position.y;
        vec3 transformed = vec3(root.xyz) + lie * vec3(mix(0.5, tall * 1.6, 0.6), tall, mix(0.5, tall * 1.6, 0.6));
        transformed += wide * max(0.011 + 0.006 * habit.w, away * 0.00085) * step(0.02, grown);
        float wave = sin(airTime * 1.7 - dot(root.xz, vec2(0.11, 0.07)) + sin(root.z * 0.05) * 1.5);
        float shiver = sin(airTime * 5.3 + root.x * 1.9 + root.z * 2.3 + up * 2.0);
        transformed.xz += vec2(0.86, 0.5) * up * up * tall * (0.24 + 0.34 * wave + 0.07 * shiver) * (1.0 - habit.y);
        vec2 where = (root.xz - countryEdges.xy) / (countryEdges.zw - countryEdges.xy);
        vec3 ground = texture2D(paintedCountry, where).rgb;
        // The same herringbone that is woven into the land under it.
        float bones = abs(fract(root.z / 64.0) - 0.5) * 64.0;
        ground *= 1.0 + 0.44 * texture2D(furrowMask, where).r * (smoothstep(-0.35, 0.35, sin((root.x + bones) * 0.4833)) * 2.0 - 1.0);
        vec3 tip = habit.z > 1.5 ? mauveColour : habit.z > 0.5 ? mix(ground * 1.3, strawColour, 0.5) : ground * vec3(1.38, 1.3, 1.05);
        vTone = mix(ground * 0.66, tip, smoothstep(0.0, 1.0, up)) * (0.82 + 0.36 * habit.w);
        vTone = mix(vTone, vec3(0.8, 0.87, 1.0), frostAmount * 0.5 * up);`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTone;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTone;')
      // A blade is lit like the ground it grows from, whichever side of it you see.
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  material.customProgramCacheKey = () => `blades ${reach}`;
  return material;
}

/** Sows one tile: evenly jittered, thinner between clumps, and in straight rows where corn has been cut. */
const sowGrass = ({ apart, tall }) => (x0, z0, size, put) => {
  const n = Math.round(size / apart);
  for (let a = 0; a < n; a += 1) {
    for (let b = 0; b < n; b += 1) {
      const [i, j] = [Math.round(x0 / apart) + a, Math.round(z0 / apart) + b];
      const luck = hashOf(i, j);
      let x = x0 + (a + hashOf(i + 91, j)) * apart;
      let z = z0 + (b + hashOf(i, j + 57)) * apart;
      const clumped = valueNoise(x / 1.9, z / 1.9);
      if (luck > 0.42 + clumped * 0.75) continue;
      const g = whatGrowsAt(x, z);
      if (!g || g.bare || luck > g.thick * 1.05) continue;
      if (g.rows) [x, z] = ontoTheRow(x, z, g.turn, g.rows);
      const long = g.tall * tall * (g.rows ? 0.85 + luck * 0.35 : (0.55 + clumped * 0.6 + luck * 0.3) * g.worn);
      put([x, closedLandHeight(x, z) - 0.03, z, long], [luck * 40, g.stiff, g.tip, hashOf(j, i)]);
    }
  }
};

export class GrassNearYourFeet {
  constructor(scene, painting) {
    this.feet = { value: new THREE.Vector3() };
    this.eyeAt = { value: new THREE.Vector3() };
    this.front = new THREE.Vector3();
    this.turn = 0;
    const attributes = [['root', 4], ['habit', 4]];
    this.layers = [[NEAR, 0], [FAR, NEAR.reach * 0.8]].map(([how, from]) => new TilesThatFollowYou(scene, {
      ...how, attributes, most: Math.ceil((how.size / how.apart) ** 2), sow: sowGrass(how),
      geometry: clump(how.blades, how.wide * 0.5, how === NEAR), material: bladeMaterial(painting, this.feet, this.eyeAt, { reach: how.reach, from }),
    }));
    this.small = new FlowersAndStones(scene, this.eyeAt);
    this.layers.push(...this.small.layers);
  }

  /** Lays the tiles round a spot a little ahead of the lens, since nobody looks at the grass behind it. */
  follow(coat, lens, mender, { stirred, hidden, frozen }) {
    for (const layer of this.layers) layer.group.visible = !hidden;
    if (hidden) return;
    lens.getWorldDirection(this.front);
    const flat = Math.hypot(this.front.x, this.front.z) || 1;
    this.feet.value.set(mender.x, mender.y, mender.z);
    this.eyeAt.value.copy(lens.position);
    // One kind of thing is sown in a frame, each in its turn, so that no frame has to wait for four.
    this.turn = (this.turn + 1) % this.layers.length;
    let sown = false;
    for (let n = 0; n < this.layers.length; n += 1) {
      const layer = this.layers[(this.turn + n) % this.layers.length];
      const ahead = layer.reach * 0.45;
      const [x, z] = [lens.position.x + (this.front.x / flat) * ahead, lens.position.z + (this.front.z / flat) * ahead];
      if (layer.follow(x, z, coat, { stirred, atOnce: frozen, wait: sown })) sown = true;
    }
  }
}
