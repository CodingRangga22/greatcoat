// The three ways, chalked on the country in the colours that the map uses: white, lining red and tape yellow.
// Each carries a flag on a dressmaker's pin, with its number, its time and its price, where the ways part.
import * as THREE from 'three';
import { nearestZip, placeAlongZip } from '../zips/12-zips.js';
import { GORGE, groundHeight, howOpen } from '../zips/unzip-the-land-to-get-through.js';
import { nothingInTheWay } from '../camera/nothing-in-the-way.js';
import { HEAD } from '../landmarks/sleeping-face-on-the-horizon.js';
import { settle } from '../coat/smooth-maths.js';
import { FlagOnAPin } from './flag-with-time-and-price.js';

const LANE_APART = 3.6;
const BESIDE_THE_TAPE = 6.7;
const STEP = 4;
const LONGEST = 1500;
const STEEPEST = 4;
const spot = new THREE.Vector3();
/** Flags stand between these distances along their way, and at least so far from the other ways. */
const FLAG = { nearest: 26, furthest: 150, apart: 10 };
/** How much of the height of the picture a flag takes, pin and all, where 2 is the whole of it. */
const FLAG_AND_PIN = 0.24;
/** Seen from further off than this, all three would stand on one spot. */
const TOO_FAR = 420;

/** Where a way has got to after so many metres. */
function placeAfter(way, metres) {
  let left = metres;
  for (const l of way.legs) {
    const length = Math.hypot(l.bx - l.ax, l.bz - l.az);
    if (left <= length) return [l.ax + ((l.bx - l.ax) * left) / (length || 1), l.az + ((l.bz - l.az) * left) / (length || 1)];
    left -= length;
  }
  const last = way.legs.at(-1);
  return [last.bx, last.bz];
}

/** Side by side, with THROUGH on whichever side it is going to leave by, so that no two need to cross. */
function chooseLanes(ways) {
  const over = ways.find((w) => w.way === 'over');
  const through = ways.find((w) => w.way === 'through');
  if (!over || !through) return { over: -0.5, through: 0.5, round: 0.5 };
  const [x, z] = placeAfter(over, 0);
  const [ox, oz] = placeAfter(over, 60);
  const [tx, tz] = placeAfter(through, 60);
  const side = -(oz - z) * (tx - x) + (ox - x) * (tz - z) >= 0 ? 1 : -1;
  return { over: -side, round: 0, through: side };
}

/** The legs of a way as one walk of evenly spaced points, set a little to one side of the others. */
function walkTheLegs(way, coat, laneNumber) {
  const points = [];
  let gone = 0;
  const lane = laneNumber * LANE_APART;
  /** On the grass beside an open zip the chalk keeps to the lip, as any sensible person would. */
  const keepToTheLip = (p) => {
    const near = nearestZip(p.x, p.z);
    const edge = near ? GORGE.halfWidth * howOpen(coat.openMetres[near.zip.id], near.s) + 5 : 0;
    if (!near || edge < 6 || Math.abs(near.across) > edge) return p;
    const out = (near.across < 0 ? -edge : edge) - near.across;
    const at = placeAlongZip(near.zip, near.s);
    return { ...p, x: p.x - at.tz * out, z: p.z + at.tx * out };
  };
  for (const leg of way.legs) {
    const length = Math.hypot(leg.bx - leg.ax, leg.bz - leg.az);
    if (length < 0.5) continue;
    const n = Math.max(1, Math.round(length / STEP));
    const nx = -(leg.bz - leg.az) / length;
    const nz = (leg.bx - leg.ax) / length;
    // Beside the Tape Measure Road, never on it, so that the numbers can still be read.
    const beside = leg.kind === 'tape' ? (Math.sign(lane) || 1) * BESIDE_THE_TAPE + lane * 0.25 : lane;
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      const point = { x: leg.ax + (leg.bx - leg.ax) * t + nx * beside, z: leg.az + (leg.bz - leg.az) * t + nz * beside, gone: gone + length * t, down: leg.kind === 'lining' };
      points.push(leg.kind === 'grass' ? keepToTheLip(point) : point);
    }
    gone += length;
    if (gone > LONGEST) break;
  }
  for (let pass = 0; pass < 9; pass += 1) {
    for (let i = 1; i < points.length - 1; i += 1) {
      points[i].x = (points[i - 1].x + points[i].x * 2 + points[i + 1].x) / 4;
      points[i].z = (points[i - 1].z + points[i].z * 2 + points[i + 1].z) / 4;
    }
  }
  return points;
}

/** A line that lies on the ground. Its middle is fixed here; how wide it is drawn is left to the shader. */
function layChalk(points, coat) {
  const position = [];
  const sideways = [];
  const along = [];
  const index = [];
  const height = (p, x, z) => groundHeight(coat, x, z, p.down ? -30 : Infinity);
  points.forEach((p, n) => {
    const a = points[Math.max(0, n - 1)];
    const b = points[Math.min(points.length - 1, n + 1)];
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const sx = -(b.z - a.z) / length;
    const sz = (b.x - a.x) / length;
    const y = height(p, p.x, p.z);
    const tilt = Math.max(-1, Math.min(1, (height(p, p.x + sx * 1.5, p.z + sz * 1.5) - height(p, p.x - sx * 1.5, p.z - sz * 1.5)) / 3));
    p.y = y;
    for (const side of [-1, 1]) {
      position.push(p.x, y + 0.14, p.z);
      sideways.push(sx * side, tilt * side, sz * side);
      along.push(p.gone, side);
    }
    // No chalk on a cliff: where the way drops over a lip, the line stops and begins again below.
    if (n && Math.abs(y - points[n - 1].y) < STEEPEST) index.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2 - 1, n * 2 + 1, n * 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('sideways', new THREE.Float32BufferAttribute(sideways, 3));
  geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Tailor's chalk: an even dashed line, no wider on the screen beside your boots than on the next hill. */
function tailorsChalk(colour, layer) {
  const chalk = new THREE.Color(colour);
  const material = new THREE.MeshStandardMaterial({ color: chalk, emissive: chalk, emissiveIntensity: 0.3, roughness: 0.95, transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 - layer * 2, polygonOffsetUnits: -8 - layer * 2 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sideways; attribute vec2 along; varying vec2 vAlong; varying vec2 vRub;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float halfWidth = clamp(distance(cameraPosition, position) * 0.0135, 0.18, 2.1);
        transformed += sideways * halfWidth;
        vAlong = along; vRub = transformed.xz;`)
      // Blades of grass bend away from chalk, rather than hiding it.
      .replace('#include <project_vertex>', '#include <project_vertex>\n vec4 nearer = projectionMatrix * (mvPosition * (1.0 - 1.2 / max(5.0, -mvPosition.z)));\n gl_Position.z = nearer.z / nearer.w * gl_Position.w;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAlong; varying vec2 vRub;').replace('#include <map_fragment>', `
      float each = vAlong.x / 9.0;
      float blurred = clamp(fwidth(each) * 2.2, 0.0, 1.0);
      float dash = smoothstep(0.0, 0.04, fract(each)) * (1.0 - smoothstep(0.7, 0.74, fract(each)));
      float grain = fract(sin(dot(floor(vRub * 9.0), vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor.a *= mix(dash, 0.72, blurred) * (1.0 - smoothstep(0.72, 1.0, abs(vAlong.y) + grain * 0.16)) * (0.86 + 0.14 * grain) * smoothstep(9.0, 13.0, vAlong.x);
      if (diffuseColor.a < 0.02) discard;`);
  };
  return material;
}

export class RoutesPaintedOnTheLand {
  constructor(scene) {
    this.group = new THREE.Group();
    this.painted = new Map();
    /** True while all three flags can be seen, so that nothing else need say what they say. */
    this.allInView = false;
    this.sinceLooked = 9;
    scene.add(this.group);
  }

  /** Chalks all three, and plants their flags where they can best be told apart from where you are. */
  paint(ways, coat, lens) {
    const lanes = chooseLanes(ways);
    const walks = ways.map((w) => walkTheLegs(w, coat, lanes[w.way]));
    this.coat = coat;
    ways.forEach((way, n) => {
      let one = this.painted.get(way.way);
      if (!one) {
        one = { mesh: new THREE.Mesh(new THREE.BufferGeometry(), tailorsChalk(way.colour, way.number)), flag: new FlagOnAPin(way) };
        one.mesh.renderOrder = 3 + way.number * 0.1;
        one.mesh.receiveShadow = true;
        one.mesh.frustumCulled = false;
        this.painted.set(way.way, one);
        this.group.add(one.mesh, one.flag.sprite);
      }
      one.mesh.geometry.dispose();
      one.mesh.geometry = layChalk(walks[n], coat);
      one.flag.write(way);
    });
    this.plantTheFlags(ways, walks, lens);
    for (const [name, one] of this.painted) {
      one.live = ways.some((w) => w.way === name);
      one.mesh.visible = one.live;
      one.flag.sprite.visible = one.live && Boolean(one.place);
    }
    this.sinceLooked = 9;
  }

  /** Of all the places where each way stands clear, the three that lie furthest apart on the screen. */
  plantTheFlags(ways, walks, lens) {
    lens.updateMatrixWorld(true);
    // Nobody wants a flag up his nose: keep them to either side of his face.
    const face = new THREE.Vector3(HEAD.x, HEAD.y, HEAD.z).project(lens);
    const cheek = face.z < 1 ? (HEAD.scale * 1.05) / (Math.hypot(HEAD.x - lens.position.x, HEAD.z - lens.position.z) * Math.tan((lens.fov * Math.PI) / 360) * lens.aspect) : 0;
    const chin = face.y - cheek * lens.aspect * 0.92;
    const choices = walks.map((walk, n) => {
      const others = walks.filter((_, k) => k !== n).map((w) => w.filter((q) => q.gone < FLAG.furthest * 1.6));
      const clear = walk.filter((p, k) => k % 3 === 0 && p.gone > FLAG.nearest && p.gone < FLAG.furthest && !p.down && others.every((o) => o.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > FLAG.apart)));
      const list = clear.length ? clear : [walk[Math.min(walk.length - 1, 14)]].filter(Boolean);
      return list.map((p) => {
        spot.set(p.x, p.y, p.z).project(lens);
        const seen = spot.z < 1 && Math.abs(spot.x) < 0.84 && Math.abs(spot.y) < 0.9;
        return { ...p, across: spot.z < 1 ? spot.x : 9, onHisFace: spot.y + FLAG_AND_PIN > chin && Math.abs(spot.x + 0.06 - face.x) < cheek + 0.07, seen: seen && nothingInTheWay(this.coat, lens.position, p.x, p.y + 4, p.z) };
      });
    });
    let best = null;
    const pick = (chosen) => {
      if (chosen.length < choices.length) { for (const c of choices[chosen.length]) pick([...chosen, c]); return; }
      const across = chosen.map((c) => c.across).sort((a, b) => a - b);
      const gap = Math.min(0.42, ...across.slice(1).map((a, k) => a - across[k]));
      const score = chosen.filter((c) => c.seen).length * 10 + gap * 20 - chosen.reduce((sum, c) => sum + c.gone * 0.012 + (c.onHisFace ? 6 : 0), 0);
      if (!best || score > best.score) best = { score, chosen };
    };
    if (choices.length) pick([]);
    ways.forEach((way, n) => { this.painted.get(way.way).place = best?.chosen[n] ?? null; });
  }

  /** The chosen way stands out; flags keep their size as you come and go, and never hide one another. */
  update(chosenWay, camera, dt, hidden) {
    this.group.visible = !hidden;
    const flags = [];
    for (const [name, one] of this.painted) {
      if (!one.live) continue;
      const chosen = name === chosenWay;
      one.mesh.material.opacity = settle(one.mesh.material.opacity, chosen ? 1 : 0.86, 5, dt);
      one.flag.sprite.visible = Boolean(one.place) && camera.position.distanceTo(spot.set(one.place.x, one.place.y, one.place.z)) < TOO_FAR;
      if (one.flag.sprite.visible) { one.flag.stand(one.place, camera, chosen); flags.push(one); }
    }
    flags.sort((a, b) => b.place.gone - a.place.gone);
    flags.forEach((one, n) => one.flag.raiseAbove(flags.slice(0, n).map((f) => f.flag), camera));
    this.sinceLooked += dt;
    if (this.sinceLooked > 0.3 || dt === 1) {
      this.sinceLooked = 0;
      for (const { flag, place } of flags) flag.clear = nothingInTheWay(this.coat, camera.position, place.x, place.y + 4, place.z);
    }
    this.flags = flags.map((f) => f.flag);
    this.allInView = !hidden && flags.length > 1 && flags.length === [...this.painted.values()].filter((o) => o.live).length && this.flags.every((f) => f.clear && f.onScreen);
  }
}
