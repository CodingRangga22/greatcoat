// Loose Thread Falls: the land breaks off in a cliff that shows what it is made of, turf over wool over canvas.
// A stream goes over the lip, and beside it hangs a red thread as thick as an oak that must not be pulled.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { LAKES } from '../coat/land-height-from-the-coat.js';
import { valueNoise } from '../coat/the-grain-of-the-cloth.js';
import { between, clamp, lerp } from '../coat/smooth-maths.js';
import { air } from '../look/haze-between-planes.js';
import { paint } from '../look/palette.js';

const POOL = LAKES.find((l) => l.name === 'The Falls Pool');
const FOOT = 41;
const BACK = 78;
const HALF_TURN = 1.75;
const STEPS = 96;

function movingWater(slow) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { airTime: air.time, nightAmount: air.night },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float airTime, nightAmount; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float strand(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float s = 0.6 * strand(vec2(vUv.x * 22.0, vUv.y * 3.0 + airTime * ${slow ? '0.5' : '1.5'})) + 0.4 * strand(vec2(vUv.x * 54.0, vUv.y * 7.0 + airTime * ${slow ? '0.9' : '2.6'}));
        float edge = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        vec3 c = mix(vec3(0.22, 0.6, 0.66), vec3(0.97, 0.99, 0.97), smoothstep(${slow ? '0.62, 0.95' : '0.26, 0.66'}, s + (1.0 - vUv.y) * ${slow ? '0.0' : '0.2'}));
        gl_FragColor = vec4(c * (1.0 - 0.6 * nightAmount), edge * (0.86 + 0.14 * s));
      }`,
  });
}

export const letTheLooseThreadHang = () => setOnTheLand('falls', { dx: POOL.x - 330, dz: POOL.z - 1010, y: POOL.level }, (b, solid, group) => {
  // The pool is at 0, 0. Angles are measured from the middle of the cliff, which is north of it.
  const spot = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
  const rough = (a, k) => valueNoise(a * 9 + 40, k * 1.7) - 0.5;
  /** Height of the turf at the edge: that of the land behind it, so that the cliff belongs to its hill. */
  const lip = (a) => {
    const behind = Math.min(solid.ground(...spot(a, BACK)), solid.ground(...spot(a, BACK + 6)));
    const stream = 1.2 * Math.exp(-((a / 0.16) ** 2));
    return lerp(1, behind + 0.7 + rough(a, 3) * 1.6, between(HALF_TURN, HALF_TURN - 0.35, Math.abs(a))) - stream;
  };
  const face = (a, t) => FOOT + 9 * t + rough(a, 1) * 5 + rough(a * 2.3, 2 + Math.floor(t * 6)) * 2.6 - 2.2 * Math.exp(-((a / 0.2) ** 2)) * (1 - t);

  // Rows go up the face and then back over the turf.
  const rows = [];
  for (let k = 0; k <= 26; k += 1) rows.push({ t: k / 26 });
  rows.push({ over: 0.02 }, { over: 0.08 }, { over: 0.4 }, { over: 0.75 }, { over: 1 });
  const layers = [[0.34, paint('#a98a5c')], [0.4, paint('#c8a873')], [0.62, paint('#efe3c8')], [0.68, paint('#d9c9a4')], [0.9, paint('#6d4d35')], [2, paint('#543a2a')]];
  const turf = [paint('#7f9f47'), paint('#8fae4f')];
  const position = [];
  const colours = [];
  const index = [];
  const c = new THREE.Color();
  rows.forEach((row, k) => {
    for (let n = 0; n <= STEPS; n += 1) {
      const a = lerp(-HALF_TURN, HALF_TURN, n / STEPS);
      const top = lip(a);
      let r;
      let y;
      if (row.t !== undefined) {
        r = face(a, row.t);
        y = lerp(-3, top - 0.8, row.t);
        const cut = row.t + rough(a, 5) * 0.07;
        c.copy(layers.find(([upTo]) => cut < upTo)[1]).multiplyScalar(0.82 + 0.3 * valueNoise(a * 34, row.t * 9) + 0.12 * Math.sin(row.t * 70));
      } else {
        r = lerp(face(a, 1) - 1.8, BACK + 5, row.over);
        const [x, z] = spot(a, r);
        y = row.over < 0.05 ? top - 0.5 : lerp(top + 0.35, solid.ground(x, z) - 0.25, between(0.35, 1, row.over));
        c.copy(turf[0]).lerp(turf[1], clamp(row.over * 1.6, 0, 1)).multiplyScalar(0.94 + 0.12 * valueNoise(a * 20, row.over * 5));
      }
      const [x, z] = spot(a, r);
      position.push(x, y, z);
      colours.push(c.r, c.g, c.b);
      if (k && n < STEPS) {
        const i = k * (STEPS + 1) + n;
        const below = i - STEPS - 1;
        index.push(below, below + 1, i, below + 1, i + 1, i);
      }
    }
  });
  const cliff = new THREE.BufferGeometry();
  cliff.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  cliff.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  cliff.setIndex(index);
  cliff.computeVertexNormals();
  b.add(cliff, null);
  for (let n = 0; n < 24; n += 1) {
    const a = lerp(-HALF_TURN, HALF_TURN, (n + 0.5) / 24);
    const deep = (BACK - FOOT - 9) / 2;
    solid.block(...spot(a, FOOT + 8 + deep), 4.6, deep, -6, lip(a) + 0.35, -a);
  }
  // Two rows of red thread hold the layers together, as they do in the wall of a zip.
  for (const t of [0.37, 0.65]) {
    for (let n = 0; n < 62; n += 1) {
      const a = lerp(-HALF_TURN + 0.45, HALF_TURN - 0.45, n / 61);
      if (Math.abs(a) < 0.24) continue;
      const [x, z] = spot(a, face(a, t) - 0.25);
      b.box(1.7, 0.32, 0.4, 'satin', { at: [x, lerp(-3, lip(a) - 0.8, t), z], turned: [0, -a, 0] });
    }
  }
  // Fallen blocks round the foot of the water.
  for (let n = 0; n < 15; n += 1) {
    const a = -0.62 + n * 0.09;
    const [x, z] = spot(a, 37 - (n % 3) * 1.8 - 3 * Math.cos(a * 3));
    b.ball(1.3 + (n % 4) * 0.55, ['#a98a5c', '#c8a873', '#8a7250'][n % 3], { at: [x, 0.1, z], size: [1.3, 0.75, 1], turned: [0, n, 0], sides: 9 });
  }

  // The stream comes over the turf, bends at the lip and falls clear of the face.
  const edge = face(0, 1) - 2;
  const top = lip(0);
  const strip = (wide, points, slow) => {
    const sheet = new THREE.PlaneGeometry(wide, 1, 8, points.length - 1);
    const p = sheet.attributes.position;
    for (let i = 0; i < p.count; i += 1) {
      const [y, r, w = 1] = points[Math.floor(i / 9)];
      p.setXYZ(i, p.getX(i) * w, y, -r);
    }
    sheet.computeVertexNormals();
    group.add(new THREE.Mesh(sheet, movingWater(slow)));
  };
  strip(9, Array.from({ length: 16 }, (_, n) => {
    const r = lerp(BACK + 34, edge + 0.6, n / 15);
    const land = solid.ground(0, -r);
    return [r > BACK + 4 ? land + 0.45 : lerp(land + 0.45, top + 0.75, clamp((BACK + 4 - r) / 12, 0, 1)), r, 0.6 + 0.6 * (n / 15)];
  }), true);
  strip(11, Array.from({ length: 22 }, (_, n) => { const t = n / 21; return [top + 0.75 - (top + 0.9) * t * t, edge + 0.6 - 6.5 * Math.sqrt(t), 1 + t * 0.35]; }), false);
  // Spray where it lands.
  const spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshStandardMaterial({ color: '#f4fbfa', transparent: true, opacity: 0.55, roughness: 1, depthWrite: false }), 16);
  group.add(spray);

  // The Loose Thread: red, three-ply, frayed at the end, from somewhere up the hill.
  const side = 0.33;
  const over = face(side, 1) - 3.2;
  const tall = lip(side);
  for (let ply = 0; ply < 3; ply += 1) {
    const line = [];
    for (let n = 0; n <= 34; n += 1) {
      const t = n / 34;
      const twist = n * 0.85 + ply * 2.094;
      const r = t < 0.5 ? lerp(BACK + 26, over, t / 0.5) : over - 1.5 * Math.sin((t - 0.5) * 5);
      const [x, z] = spot(side * (t < 0.5 ? 0.6 + 0.8 * t : 1), r);
      const land = t < 0.5 ? Math.max(solid.ground(x, z), r < BACK ? tall : -9) + 1.5 : lerp(tall + 1.5, 1.2, (t - 0.5) / 0.5);
      line.push([x + Math.cos(twist) * 0.95, land + Math.sin(twist) * 0.8, z + Math.sin(twist) * 0.6]);
    }
    b.rope(line, 1.05, 'satin', { sides: 8, steps: 120 });
  }
  const [fx, fz] = spot(side, over - 1.5 * Math.sin(2.5));
  for (let n = 0; n < 9; n += 1) b.rope([[fx, 2, fz], [fx + Math.cos(n * 0.7) * 1.8, 0.4, fz + Math.sin(n * 0.7) * 1.8], [fx + Math.cos(n * 0.7) * 4, -0.6, fz + Math.sin(n * 0.7) * 4]], 0.24, 'satin', { sides: 5, steps: 6 });
  solid.post(fx, fz, 2, -4, tall);
  // A small notice, for all the good that it does.
  const [nx, nz] = [-60, -46];
  b.post(0.2, 0.2, 3.4, '#8a6238', { at: [nx, solid.ground(nx, nz) + 1.4, nz], sides: 6 });
  b.box(5, 2.2, 0.25, '#f1e8d6', { at: [nx, solid.ground(nx, nz) + 3.4, nz], turned: [0, 0.8, 0] });

  const seat = new THREE.Object3D();
  return ({ seconds }) => {
    for (let n = 0; n < spray.count; n += 1) {
      const t = (seconds * 0.45 + n * 0.618) % 1;
      seat.position.set(((n * 0.37) % 1 - 0.5) * 15, 0.3 + t * 3.2, -edge + 6.6 + ((n * 0.73) % 1) * 5);
      seat.scale.setScalar((0.8 + (n % 3) * 0.5) * Math.sin(t * Math.PI) + 0.01);
      seat.updateMatrix();
      spray.setMatrixAt(n, seat.matrix);
    }
    spray.instanceMatrix.needsUpdate = true;
  };
});
