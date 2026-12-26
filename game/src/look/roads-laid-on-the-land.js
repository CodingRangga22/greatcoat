// Roads as real strips of ground. The Tape Measure Road is printed with its own true metres; lanes are pale
// tailor's chalk. Where a zip has opened under a road, that part of the road is gone.
import * as THREE from 'three';
import { nearestZip } from '../zips/12-zips.js';
import { ROADS, piecesOf, roadSwallowedAt } from '../routes/roads-cut-by-open-zips.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { NOISE_GLSL } from './haze-between-planes.js';
import { PAINT, paint } from './palette.js';

const TAPE_REPEAT = 100;
const STEP = 5;
/** Half the width of a lane, in metres. */
const LANE_HALF = 3.4;
/** Flat stones of many sizes, fitted together. Gives how far inside a stone this is, its shade, and its number. */
const STONES_GLSL = /* glsl */ `
vec3 wornStones(vec2 p) {
  p = p / vec2(0.74, 0.56);
  vec2 cell = floor(p);
  float first = 9.0; float second = 9.0; float which = 0.0;
  for (int j = -1; j <= 1; j += 1) for (int i = -1; i <= 1; i += 1) {
    vec2 c = cell + vec2(float(i), float(j));
    vec2 heart = c + 0.5 + 0.7 * (vec2(hash21(c), hash21(c + 37.7)) - 0.5);
    float d = distance(p, heart);
    if (d < first) { second = first; first = d; which = hash21(c + 5.1); } else if (d < second) second = d;
  }
  return vec3(smoothstep(0.03, 0.17, second - first), which, first);
}`;

/** A strip of tape 100 m long: a mark every metre, a longer one every five, a number every ten. */
function printTheTape() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 128;
  const b = canvas.getContext('2d');
  b.fillStyle = PAINT.tape;
  b.fillRect(0, 0, 2048, 128);
  b.fillStyle = '#d9a50f';
  b.fillRect(0, 0, 2048, 5);
  b.fillRect(0, 123, 2048, 5);
  b.fillStyle = PAINT.ink;
  const metre = 2048 / TAPE_REPEAT;
  for (let m = 0; m < TAPE_REPEAT; m += 1) {
    const tall = m % 10 === 0 ? 46 : m % 5 === 0 ? 34 : 18;
    b.fillRect(m * metre - 1.5, 8, m % 10 === 0 ? 4 : 3, tall);
    b.fillRect(m * metre - 1.5, 120 - tall * 0.5, 3, tall * 0.5);
  }
  b.font = "800 50px 'Bricolage'";
  b.textAlign = 'center';
  b.textBaseline = 'middle';
  for (let m = 10; m <= TAPE_REPEAT; m += 10) {
    b.save();
    b.translate((m - 4.2) * metre, 74);
    b.rotate(-Math.PI / 2);
    b.scale(0.8, 1);
    b.fillText(String(m), 0, 0);
    b.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

/** A line of [x, z] points walked in even steps. */
export function evenSteps(line, step = STEP) {
  return piecesOf({ line }, step).map((p) => ({ x: p.ax, z: p.az })).concat({ x: line[line.length - 1][0], z: line[line.length - 1][1] });
}

/** A flat ribbon draped over the closed land. */
export function drape(points, halfWidth, lift, across = 3) {
  const position = [];
  const uv = [];
  const index = [];
  let along = 0;
  points.forEach((p, n) => {
    const a = points[Math.max(0, n - 1)];
    const b = points[Math.min(points.length - 1, n + 1)];
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = -(b.z - a.z) / length;
    const nz = (b.x - a.x) / length;
    if (n) along += Math.hypot(p.x - points[n - 1].x, p.z - points[n - 1].z);
    for (let k = 0; k <= across; k += 1) {
      const side = (k / across) * 2 - 1;
      const x = p.x + nx * side * halfWidth;
      const z = p.z + nz * side * halfWidth;
      position.push(x, closedLandHeight(x, z) + lift, z);
      uv.push(along / TAPE_REPEAT, 1 - k / across);
      if (n < points.length - 1 && k < across) {
        const i = n * (across + 1) + k;
        index.push(i, i + 1, i + across + 1, i + 1, i + across + 2, i + across + 1);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Many strips made into one, with the same attributes. */
function joinPieces(pieces) {
  const joined = new THREE.BufferGeometry();
  for (const [name, { itemSize }] of Object.entries(pieces[0].attributes)) {
    const all = new Float32Array(pieces.reduce((sum, g) => sum + g.attributes[name].array.length, 0));
    let at = 0;
    for (const g of pieces) { all.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    joined.setAttribute(name, new THREE.BufferAttribute(all, itemSize));
  }
  const index = [];
  let first = 0;
  for (const g of pieces) {
    for (const i of g.index.array) index.push(i + first);
    first += g.attributes.position.count;
  }
  return joined.setIndex(index);
}

export function layTheRoads() {
  const group = new THREE.Group();
  const offset = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const tape = new THREE.MeshStandardMaterial({ map: printTheTape(), roughness: 0.62, ...offset });
  const chalk = new THREE.MeshStandardMaterial({ color: PAINT.chalk, roughness: 0.95, ...offset });
  // The tape is scuffed along both edges, where everybody pulls over.
  tape.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGround;\n${NOISE_GLSL}`).replace('#include <map_fragment>', `#include <map_fragment>
      float side = abs(vMapUv.y - 0.5) * 2.0;
      float ragged = noise2(vGround * 0.6) * 0.55 + noise2(vGround * 2.9) * 0.45;
      if (side > 0.955 + ragged * 0.08) discard;
      diffuseColor.rgb *= 0.9 + 0.16 * noise2(vGround * 1.7) - 0.26 * smoothstep(0.5, 1.0, side) * ragged;`);
  };
  // Lanes are old stone, worn smooth, with two wheel ruts pressed into them and turf creeping in from the edges.
  chalk.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { earth: { value: paint('#8d7048') }, stone: { value: paint('#d6cbb2') }, turf: { value: paint('#86a040') } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLane; varying vec2 vGround; attribute vec2 uv1;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane = uv1; vGround = position.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 earth, stone, turf; varying vec2 vLane; varying vec2 vGround;\n${NOISE_GLSL}\n${STONES_GLSL}\nfloat laneRelief = 0.0;`).replace('#include <map_fragment>', `
      float metres = length(vViewPosition);
      // Metres from the middle of the lane, and metres along it. The ruts wander a little, as carts do.
      float over = (vLane.y - 0.5) * ${(LANE_HALF * 2).toFixed(1)};
      float along = vLane.x * ${TAPE_REPEAT.toFixed(1)};
      over += 0.34 * (noise2(vec2(along / 9.0, 3.0)) - 0.5);
      float wide = abs(over);
      float drift = noise2(vGround * 0.5);
      float fine = noise2(vGround * 5.5) * 0.6 + noise2(vGround * 13.0) * 0.4;
      float tuft = noise2(vGround * 1.7) * 0.5 + noise2(vGround * 6.0) * 0.5;
      // The edge is made of tufts, not of a line.
      float grassy = wide - (2.3 + 0.9 * (drift - 0.5)) + 1.1 * (tuft - 0.5);
      if (grassy > 0.75) discard;
      float seen = 1.0 - smoothstep(38.0, 95.0, metres);
      vec3 slab = seen > 0.0 ? wornStones(vec2(over, along)) : vec3(0.5, 0.5, 1.0);
      float rut = smoothstep(0.42, 0.14, abs(wide - 1.12 - 0.12 * (drift - 0.5)));
      float laid = smoothstep(0.26, 0.44, drift + 0.25 * (slab.y - 0.5));
      vec3 packed = mix(earth, stone, 0.42) * (0.78 + 0.4 * fine);
      vec3 paved = mix(earth * 0.78, stone * (0.74 + 0.42 * slab.y) * (0.9 + 0.2 * fine), mix(0.8, slab.x, seen));
      vec3 lane = mix(packed, paved, laid);
      float streak = noise2(vec2(over * 9.0, along * 0.6));
      lane = mix(lane, earth * (0.62 + 0.34 * streak), rut * 0.74);
      float mane = smoothstep(0.52, 0.2, wide + 0.5 * (tuft - 0.5)) * smoothstep(0.34, 0.5, noise2(vGround * 0.8 + 11.0));
      float creeping = max(mane * 0.85, smoothstep(-0.35, 0.25, grassy));
      lane = mix(lane, turf * (0.6 + 0.75 * tuft), creeping);
      laneRelief = seen * (laid * slab.x * (1.0 - rut) * 0.05 - rut * 0.12 + creeping * tuft * 0.12);
      diffuseColor.rgb = lane;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (seen > 0.0) {
        vec3 alongX = dFdx(-vViewPosition); vec3 alongY = dFdy(-vViewPosition);
        vec3 r1 = cross(alongY, normal); vec3 r2 = cross(normal, alongX);
        float det = dot(alongX, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(laneRelief) * r1 + dFdy(laneRelief) * r2));
      }`);
  };
  const crossings = [];
  const lasting = new Map([[tape, []], [chalk, []]]);
  const lay = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  for (const road of ROADS) {
    const points = evenSteps(road.walk);
    const halfWidth = road.kind === 'tape' ? 5.2 : LANE_HALF;
    // Split wherever the road enters or leaves a zip's corridor, so the crossing can be taken away.
    let from = 0;
    const zipAt = (p) => {
      const near = nearestZip(p.x, p.z);
      return near && Math.abs(near.across) < 31 && near.s > 0 && near.s < near.zip.length ? near : null;
    };
    for (let n = 1; n <= points.length; n += 1) {
      const last = n === points.length;
      if (!last && Boolean(zipAt(points[n])) === Boolean(zipAt(points[from]))) continue;
      const part = points.slice(from, Math.min(points.length, n + 1));
      if (part.length > 1) {
        const geometry = drape(part, halfWidth, road.kind === 'tape' ? 0.16 : 0.1);
        if (road.kind !== 'tape') geometry.setAttribute('uv1', geometry.attributes.uv);
        const material = road.kind === 'tape' ? tape : chalk;
        if (zipAt(part[0])) crossings.push({ mesh: lay(geometry, material), places: part.filter((_, i) => i % 2 === 0) });
        else lasting.get(material).push(geometry);
      }
      from = n;
    }
  }
  // The stretches that no zip can take away are laid as one piece.
  for (const [material, pieces] of lasting) lay(joinPieces(pieces), material);
  return {
    group,
    /** Hides the crossings that an open zip has swallowed. */
    show(coat) {
      for (const c of crossings) c.mesh.visible = !c.places.some((p) => roadSwallowedAt(coat, p.x, p.z));
    },
  };
}
