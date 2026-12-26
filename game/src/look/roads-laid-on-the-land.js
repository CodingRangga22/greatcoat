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
  // Lanes wear thin at the edges: a broken chalk line rather than a painted one.
  chalk.onBeforeCompile = (shader) => {
    shader.uniforms.earth = { value: paint('#b79a6a') };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLane; varying vec2 vGround; attribute vec2 uv1;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane = uv1; vGround = position.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 earth; varying vec2 vLane; varying vec2 vGround;\n${NOISE_GLSL}`).replace('#include <map_fragment>', `
      float side = abs(vLane.y - 0.5) * 2.0;
      float ragged = noise2(vGround * 0.55) * 0.5 + noise2(vGround * 2.3) * 0.32 + noise2(vGround * 7.0) * 0.18;
      if (side > 0.62 + ragged * 0.5) discard;
      // Two wheel ruts, a mane of trodden grass between them, pebbles, and earth showing at the edge.
      float rut = smoothstep(0.2, 0.02, abs(side - 0.44 - 0.08 * (ragged - 0.5)));
      float mane = smoothstep(0.17, 0.02, side) * smoothstep(0.42, 0.6, noise2(vGround * 1.6));
      float pebble = smoothstep(0.8, 0.9, noise2(vGround * 6.5));
      diffuseColor.rgb *= 0.84 + 0.22 * noise2(vGround * 3.1) - 0.17 * rut + 0.14 * pebble;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.42, 0.13), mane * 0.55);
      diffuseColor.rgb = mix(diffuseColor.rgb, earth, 0.6 * smoothstep(-0.2, 0.02, side - 0.62 - ragged * 0.5));`);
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
    const halfWidth = road.kind === 'tape' ? 5.2 : 3.4;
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
