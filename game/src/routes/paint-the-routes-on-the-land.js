// The three ways, chalked on the country in the colours that the map uses: white, lining red and tape yellow.
// Each carries a flag on a dressmaker's pin, with its number, its time and what it does to people, where the ways part, and never in front of his face.
import * as THREE from 'three';
import { ZIPS, nearestZip, placeAlongZip } from '../zips/12-zips.js';
import { GORGE, groundHeight, howOpen } from '../zips/unzip-the-land-to-get-through.js';
import { nothingInTheWay } from '../camera/nothing-in-the-way.js';
import { metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { HEAD } from '../landmarks/sleeping-face-on-the-horizon.js';
import { settle } from '../coat/smooth-maths.js';
import { FlagOnAPin, LARGER, SUNK, clothIn } from './flag-with-time-and-price.js';

const LANE_APART = 3.6;
const BESIDE_THE_TAPE = 6.7;
const STEP = 4;
const BESIDE_THE_PULL = 8;
const LONGEST = 1500;
/** Far enough to see whether two ways are going to cross. */
const LOOK_AHEAD = 260;
/** The one point that they all leave from is this far ahead of her, and by the second distance they have fanned out. */
const SETS_OUT = 12;
const FANNED = 36;
const STEEPEST = 4;
const spot = new THREE.Vector3();
/** Flags stand between these distances along their way, and at least so far from the other ways. */
const FLAG = { nearest: 6, furthest: 150, apart: 1.2 };
/** Points of clear air between one flag and the next, and how far apart, across half the picture, is far enough. */
const ROOM = 34;
const WIDEST_USE = 0.6;
/** How much of the height of the picture a flag takes, pin and all, where 2 is the whole of it. */
const FLAG_AND_PIN = 0.24;
/** Points of clear air that large flags need before they grow, and those they may shrink to before they give way: a
 *  little more than makes a flag ask for a longer pin. */
const ROOM_TO_GROW = 16;
const ROOM_TO_STAY = 6;
/** Seconds that they wait after giving way before they grow again, so that they never flutter. */
const REST = 1;
/** After this many tries the best set so far will do, so that nobody has to wait for a flag. */
const MOST_TRIES = 12000;
/** Seen from further off than this, all three would stand on one spot. */
const TOO_FAR = 420;

/** How wide and how high a Pull stands, handle and all, in metres. */
const PULL = { halfWidth: 9, tall: 22 };

/** The strips that his face is cut into; how wide, how far down and how far up it goes, in his own size; how many
 *  looks are taken at each strip; and how far it bulges. */
const FACE = { strips: 12, halfWidth: 1.12, down: 0.4, up: 0.5, looks: 12, front: 0.5 };
/** How wide and tall Dorrie stands, and the Reel under her, in metres. */
const HER = { halfWidth: 0.9, tall: 2.1, inTheReel: 3.45 };
/** Longer pins to try, in points, and metres to either side of a Pull's foot, where a flag would hide what it leads to. */
const LIFTS = [0, 45, 60, 75, 90, 105, 120, 135];
/** Anywhere else a pin may be pushed a little further into the ground, to bring the cloth down below his chin. */
const PUSHED_IN = [0, -2, -4, -6, -8];
const BESIDE_THE_FOOT = [0, 1.5, 3, 5, 7, 9, -1.5, -3, -5, -7];
/** The room that the name of the place you are bound for needs over its roof, in points: half its width, and its height. */
const ITS_NAME = { halfWidth: 100, tall: 62 };

/** The tab that stands up from the middle of a Pull, by which anybody knows it for one. */
const handleOf = ({ left, right, top, bottom }) => ({ left: left + (right - left) * 0.32, right: right - (right - left) * 0.32, top, bottom: top + (bottom - top) * 0.57 });

/** Do two parts of the screen come nearer to one another than this? */
const meet = (a, b, room) => a.left < b.right + room && b.left < a.right + room && a.top < b.bottom + room && b.top < a.bottom + room;

/** Every order in which three ways can lie side by side, from left to right. */
const ORDERS = [[-1, 0, 1], [-1, 1, 0], [0, -1, 1], [0, 1, -1], [1, -1, 0], [1, 0, -1]];

const halfWay = (a, b) => ({ ...b, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, gone: (a.gone + b.gone) / 2, foot: false });

/** Where the lines of two walks cross, the nearer the worse, as one number. */
function crossingsBetween(a, b) {
  let bad = 0;
  for (let i = 1; i < a.length; i += 1) {
    const [p, q] = [a[i - 1], a[i]];
    if (p.gone < 1 || q.riding) continue;
    for (let j = 1; j < b.length; j += 1) {
      const [r, t] = [b[j - 1], b[j]];
      if (r.gone < 1 || t.riding || Math.abs(r.x - p.x) > 12 || Math.abs(r.z - p.z) > 12) continue;
      const side = (u, v, w) => (v.x - u.x) * (w.z - u.z) - (v.z - u.z) * (w.x - u.x);
      if (side(p, q, r) * side(p, q, t) < 0 && side(r, t, p) * side(r, t, q) < 0) bad += 1 / (1 + p.gone / 60);
    }
  }
  return bad;
}

/** Side by side in whichever order keeps them from crossing for longest. */
function chooseLanes(ways, coat, from) {
  let best = null;
  for (const order of ORDERS) {
    const walks = ways.map((w, n) => walkTheLegs(w, coat, order[n], from, LOOK_AHEAD));
    let bad = 0;
    walks.forEach((a, n) => walks.slice(n + 1).forEach((b) => { bad += crossingsBetween(a, b); }));
    if (!best || bad < best.bad - 1e-6) best = { order, bad };
    if (!bad) break;
  }
  return best.order;
}

/** The legs of a way as one walk of evenly spaced points, set a little to one side of the others. All the walks
 *  set out from one point just ahead of her, and fan out from there. */
function walkTheLegs(way, coat, laneNumber, from, longest = LONGEST) {
  let points = [];
  let gone = 0;
  const lane = laneNumber * LANE_APART;
  const rides = way.legs.findIndex((l) => l.kind === 'ride');
  const first = nearestZip(from.x, from.z);
  /** Beside an open zip the chalk keeps to the lip, as any sensible person would, and on her own side of it. */
  const keepToTheLip = (p, onHerSide) => {
    const near = nearestZip(p.x, p.z);
    if (!near) return p;
    const lip = GORGE.halfWidth * howOpen(coat.openMetres[near.zip.id], near.s) + 5;
    // The foot of a Pull is beside its shoe, not under it.
    const edge = onHerSide ? Math.max(BESIDE_THE_PULL, lip) : lip;
    const side = onHerSide && first?.zip === near.zip ? Math.sign(first.across) || 1 : Math.sign(near.across) || 1;
    if ((edge < 6 && !onHerSide) || near.across * side > edge) return p;
    const out = side * edge - near.across;
    const at = placeAlongZip(near.zip, near.s);
    return { ...p, x: p.x - at.tz * out, z: p.z + at.tx * out };
  };
  way.legs.forEach((leg, which) => {
    const length = Math.hypot(leg.bx - leg.ax, leg.bz - leg.az);
    if (length < 0.5 || gone > longest) return;
    const n = Math.max(1, Math.round(length / STEP));
    const nx = -(leg.bz - leg.az) / length;
    const nz = (leg.bx - leg.ax) / length;
    const boarding = which < rides;
    // Beside the Tape Measure Road, never on it, so that the numbers can still be read. Along a zip, on its seam.
    const beside = leg.kind === 'ride' ? 0 : leg.kind === 'tape' ? (Math.sign(lane) || 1) * BESIDE_THE_TAPE + lane * 0.25 : lane;
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      const point = { x: leg.ax + (leg.bx - leg.ax) * t + nx * beside, z: leg.az + (leg.bz - leg.az) * t + nz * beside, gone: gone + length * t, down: leg.kind === 'lining', riding: leg.kind === 'ride' };
      points.push(leg.kind === 'grass' ? keepToTheLip(point, boarding) : point);
    }
    gone += length;
    if (which === rides - 1) points.at(-1).foot = true;
  });
  const turned = [from.x + Math.sin(from.facing) * SETS_OUT, from.z + Math.cos(from.facing) * SETS_OUT];
  const kept = points.findIndex((p) => p.gone > FANNED);
  if (kept > 0) {
    const to = points[kept];
    const ahead = (to.x - from.x) * Math.sin(from.facing) + (to.z - from.z) * Math.cos(from.facing) > 4;
    const [ox, oz] = ahead ? turned : [from.x, from.z];
    const n = Math.max(2, Math.round(Math.hypot(to.x - ox, to.z - oz) / STEP));
    points = [...Array.from({ length: n }, (_, k) => ({ x: ox + ((to.x - ox) * k) / n, z: oz + ((to.z - oz) * k) / n })), ...points.slice(kept)];
  }
  for (let pass = 0; pass < 9; pass += 1) {
    for (let i = 1; i < points.length - 1; i += 1) {
      points[i].x = (points[i - 1].x + points[i].x * 2 + points[i + 1].x) / 4;
      points[i].z = (points[i - 1].z + points[i].z * 2 + points[i + 1].z) / 4;
    }
  }
  points.forEach((p, i) => { p.gone = i ? points[i - 1].gone + Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z) : 0; });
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
    // No chalk on a cliff: where the way drops over a lip, the line stops and begins again below. Nor is there any
    // along a zip that you are to ride: it leads to the foot of the Pull, and goes on from where you will step off.
    if (n && !p.riding && metresInsideTheCoat(p.x, p.z) > 0 && Math.abs(y - points[n - 1].y) < STEEPEST) index.push(n * 2 - 2, n * 2 - 1, n * 2, n * 2 - 1, n * 2 + 1, n * 2);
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
        // Where it runs across the view the ground is seen almost edge on, and the line must be broader to be seen at all.
        vec2 look = normalize(cameraPosition.xz - position.xz);
        halfWidth *= 1.0 + 1.6 * pow(abs(dot(normalize(sideways.xz), look)), 2.0) * smoothstep(30.0, 80.0, distance(cameraPosition, position));
        transformed += sideways * halfWidth;
        vAlong = along; vRub = transformed.xz;`)
      // Blades of grass bend away from chalk, rather than hiding it.
      .replace('#include <project_vertex>', '#include <project_vertex>\n vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1.0 - clamp(-mvPosition.z * 0.14 - 1.6, 1.0, 15.0) / max(5.0, -mvPosition.z)), 1.0);\n gl_Position.z = nearer.z / nearer.w * gl_Position.w;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAlong; varying vec2 vRub;').replace('#include <map_fragment>', `
      float each = vAlong.x / 9.0;
      float blurred = clamp(fwidth(each) * 2.2, 0.0, 1.0);
      float dash = smoothstep(0.0, 0.04, fract(each)) * (1.0 - smoothstep(0.7, 0.74, fract(each)));
      float grain = fract(sin(dot(floor(vRub * 9.0), vec2(12.9898, 78.233))) * 43758.5453);
      diffuseColor.a *= mix(dash, 0.72, blurred) * (1.0 - smoothstep(0.72, 1.0, abs(vAlong.y) + grain * 0.16)) * (0.86 + 0.14 * grain) * smoothstep(0.0, 1.5, vAlong.x) * smoothstep(7.0, 15.0, length(vViewPosition));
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
    /** How much larger than usual the flags are drawn just now. */
    this.scale = 1;
    this.rest = 0;
    this.face = [];
    this.strip = 0;
    this.mender = null;
    scene.add(this.group);
  }

  /** Chalks all three, and plants their flags where they can best be told apart from where you are. */
  paint(ways, coat, lens, from, chosenWay) {
    const lanes = ways.length ? chooseLanes(ways, coat, from) : [];
    const walks = ways.map((w, n) => walkTheLegs(w, coat, lanes[n], from));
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
      one.flag.chosen = way.way === chosenWay;
      one.flag.write(way);
    });
    this.plantTheFlags(ways, walks, lens, from);
    for (const [name, one] of this.painted) {
      one.live = ways.some((w) => w.way === name);
      one.mesh.visible = one.live;
      one.flag.sprite.visible = one.live && Boolean(one.place);
    }
    this.sinceLooked = 9;
  }

  /** Where the Pulls that are near enough to matter stand on the screen, in points of an 800-point-high picture. */
  pullsOnTheScreen(lens) {
    return ZIPS.map((zip) => {
      const at = placeAlongZip(zip, this.coat.openMetres[zip.id] + 4);
      return this.onTheScreen(lens, at.x, at.z, PULL.halfWidth, PULL.tall, 20, 260);
    }).filter(Boolean);
  }

  /** The part of the screen taken by something that stands on the land, if it is no nearer and no further than this. */
  onTheScreen(lens, x, z, halfWidth, tall, nearest, furthest) {
    const away = Math.hypot(x - lens.position.x, z - lens.position.z);
    if (away > furthest || away < nearest) return null;
    spot.set(x, groundHeight(this.coat, x, z), z).project(lens);
    if (spot.z > 1) return null;
    const metre = 400 / Math.tan((lens.fov * Math.PI) / 360) / away;
    const [across, foot] = [spot.x * 400 * lens.aspect, spot.y * -400];
    return { left: across - halfWidth * metre, right: across + halfWidth * metre, top: foot - tall * metre, bottom: foot };
  }

  /** Cuts his face into upright strips, and finds how much of each the hills and trees before it leave to be seen. */
  lookAtHisFace(eye) {
    this.face = Array.from({ length: FACE.strips }, (_, which) => this.lookAtOneStrip(eye, which));
  }

  /** What can be seen of one strip, or null if that is nothing. */
  lookAtOneStrip(eye, which) {
    const wide = (HEAD.scale * FACE.halfWidth * 2) / FACE.strips;
    const x = HEAD.x + (which + 0.5 - FACE.strips / 2) * wide;
    const z = HEAD.z + HEAD.scale * FACE.front * Math.sqrt(Math.max(0, 1 - ((x - HEAD.x) / HEAD.scale) ** 2));
    const heights = Array.from({ length: FACE.looks }, (__, k) => HEAD.y + HEAD.scale * (-FACE.down + (k * (FACE.down + FACE.up)) / (FACE.looks - 1)));
    const seen = heights.map((y) => nothingInTheWay(this.coat, eye, x, y, z));
    // What shows for a moment between two leaves is not yet his face.
    const k = seen.findIndex((yes, i) => yes && (seen[i + 1] ?? true));
    if (k < 0) return null;
    // Between the last look that met something and the first that did not, three more find where he begins.
    let [low, y] = [heights[k - 1] ?? heights[0], heights[k]];
    for (let n = 0; n < 3; n += 1) { const middle = (low + y) / 2; if (nothingInTheWay(this.coat, eye, x, middle, z)) y = middle; else low = middle; }
    return { left: x - wide / 2, right: x + wide / 2, z, y };
  }

  /** The parts of the screen that belong to his face and the sky over it, in points of an 800-point-high picture. */
  hisFace(lens) {
    if (spot.set(HEAD.x, HEAD.y, HEAD.z).project(lens).z >= 1) return [];
    const half = 400 * lens.aspect;
    return this.face.filter(Boolean).map(({ left, right, y, z }) => {
      const from = spot.set(left, y, z).project(lens).x * half;
      const to = spot.set(right, y, z).project(lens).x * half;
      return { left: from, right: to, top: -400, bottom: spot.y * -400 };
    }).filter((strip) => strip.right > strip.left);
  }

  /** The part of the screen that Dorrie takes, and the Reel with her when she drives it, in the same points. */
  herself(lens, { x, y, z, mode }) {
    const away = Math.hypot(x - lens.position.x, z - lens.position.z);
    const metre = 400 / Math.tan((lens.fov * Math.PI) / 360) / Math.max(1, away);
    spot.set(x, y, z).project(lens);
    if (spot.z > 1) return null;
    const [across, foot] = [spot.x * 400 * lens.aspect, spot.y * -400];
    return { left: across - HER.halfWidth * metre, right: across + HER.halfWidth * metre, top: foot - (mode === 'cart' ? HER.inTheReel : HER.tall) * metre, bottom: foot };
  }

  /** Looks for places where the large flags stand clear of each other and of his face, and if there are none, or if
   *  more of them could be seen at the usual size, for the best places for flags of that size. */
  plantTheFlags(ways, walks, lens, from) {
    lens.updateMatrixWorld(true);
    this.lookAtHisFace(lens.position);
    this.mender = from;
    this.looks = new Map();
    this.spots = this.spotsAlong(walks, lens);
    const inSight = (places) => places?.filter((p) => p.seen).length ?? -1;
    let best = this.placesFor(ways, walks, lens, LARGER);
    if (inSight(best) < ways.length) {
      const usual = this.placesFor(ways, walks, lens, 1);
      if (inSight(usual) > inSight(best)) best = usual;
    }
    ways.forEach((way, n) => { this.painted.get(way.way).place = best?.[n] ?? null; });
  }

  /** Can this much over a place be seen? It is asked again for every pin and both sizes, but only looked at once. */
  canBeSeen(eye, { x, y, z }, look) {
    const which = `${x} ${z} ${look.toFixed(1)}`;
    if (!this.looks.has(which)) this.looks.set(which, nothingInTheWay(this.coat, eye, x, y + look, z));
    return this.looks.get(which);
  }

  /** The foot of a Pull, a step or two to either side of it, and all of those again on longer pins. */
  besideTheFoot(foot, lens) {
    const [rx, , rz] = lens.matrixWorld.elements;
    return BESIDE_THE_FOOT.flatMap((beside) => {
      const [x, z] = [foot.x + rx * beside, foot.z + rz * beside];
      const y = beside ? groundHeight(this.coat, x, z) : foot.y;
      return Math.abs(y - foot.y) > 2 ? [] : LIFTS.map((lift) => ({ ...foot, x, y, z, beside, lift }));
    });
  }

  /** Where along each way a flag could stand at all, whatever its size. */
  spotsAlong(walks, lens) {
    return walks.map((walk, n) => {
      const others = walks.filter((_, k) => k !== n).map((w) => w.filter((q) => q.gone < FLAG.furthest * 1.6));
      // Every two metres of it, since three flags side by side are a close fit.
      const places = walk.flatMap((p, k) => (k ? [halfWay(walk[k - 1], p), p] : [p]));
      const clear = places.filter((p) => p.gone > FLAG.nearest && p.gone < FLAG.furthest && !p.down && others.every((o) => o.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > FLAG.apart)));
      // A way through is a way up on to a Pull: its flag stands at the foot of that, or a little short of it, and
      // may fly either way, so that the Pull itself stays in plain sight.
      const foot = walk.find((p) => p.foot && p.gone > FLAG.nearest && p.gone < FLAG.furthest);
      const list = foot ? [...this.besideTheFoot(foot, lens), ...clear.filter((p) => !p.riding && p.gone < foot.gone && foot.gone - p.gone < 72)] : clear.length ? clear : [walk[Math.min(walk.length - 1, 14)]].filter(Boolean);
      return { foot, list };
    });
  }

  /** Of all the places where each way stands clear, the three that lie furthest apart on the screen. Large flags
   *  get none at all unless every one that is in sight can be read. */
  placesFor(ways, walks, lens, scale) {
    // Nor may a flag stand in front of the place that it leads to.
    const end = ways[0]?.legs.at(-1);
    const goal = end ? new THREE.Vector3(end.bx, groundHeight(this.coat, end.bx, end.bz) + 12, end.bz).project(lens) : null;
    // The name of that place hangs over its roof, so a flag keeps out of there too.
    const bound = end && LANDMARKS.find((l) => Math.hypot(end.bx - l.stop[0], end.bz - l.stop[1]) < 30);
    const roof = bound && this.onTheScreen(lens, bound.x, bound.z, bound.tall * 0.4, bound.tall, 80, 1900);
    const named = roof && { left: (roof.left + roof.right) / 2 - ITS_NAME.halfWidth, right: (roof.left + roof.right) / 2 + ITS_NAME.halfWidth, top: roof.top - ITS_NAME.tall, bottom: roof.bottom };
    const herself = this.herself(lens, this.mender);
    const pulls = this.pullsOnTheScreen(lens);
    const sights = LANDMARKS.map((l) => this.onTheScreen(lens, l.x, l.z, l.tall * 0.4, l.tall, 80, 800)).filter(Boolean);
    const choices = walks.map((walk, n) => {
      const { foot, list } = this.spots[n];
      const onTheirPins = list.flatMap((p, spotNumber) => (p.lift === undefined ? PUSHED_IN.map((lift) => ({ ...p, lift, spotNumber })) : [p]));
      return onTheirPins.flatMap((p) => [1, -1].map((flies) => {
        spot.set(p.x, p.y - SUNK, p.z).project(lens);
        const seen = spot.z < 1 && Math.abs(spot.x) < 0.84 && Math.abs(spot.y) < 0.9;
        // On a long pin it is the cloth that has to be seen, high over whatever its foot stands behind.
        const look = p.lift > 0 ? (this.painted.get(ways[n].way).flag.pinFor(p) * scale * Math.hypot(p.x - lens.position.x, p.z - lens.position.z) * Math.tan((lens.fov * Math.PI) / 360)) / 400 : 4;
        return { ...p, flies, look, short: foot ? foot.gone - p.gone : 0, across: spot.z < 1 ? spot.x : 9, up: spot.y, overTheGoal: Boolean(goal) && goal.z < 1 && Math.abs(spot.x + 0.13 * scale * flies - goal.x) < 0.2 * scale && goal.y > spot.y && goal.y < spot.y + FLAG_AND_PIN * scale + 0.05, seen: seen && this.canBeSeen(lens.position, p, look) };
      }));
    });
    // Nobody wants a flag up his nose, or in his moustache: keep them to either side of his face, or below it.
    const his = this.hisFace(lens);
    const shares = (c, n) => (herself && meet(c.cloth, herself, 0) ? 30 : 0) + (his.some((strip) => meet(clothIn(c.cloth, flags[n].sizeAt(scale)), strip, 0)) ? 30 : 0);
    let best = null;
    const flags = ways.map((w) => this.painted.get(w.way).flag);
    /** The part of the screen that the cloth of a flag would take, in points of an 800-point-high picture. */
    const clothOf = (a, n) => {
      const size = flags[n].sizeAt(scale);
      const pin = a.across * 400 * lens.aspect;
      const top = a.up * -400 - (flags[n].cloth + flags[n].pinFor(a) + 12) * size;
      const wide = flags[n].wide * size;
      const left = a.flies > 0 ? pin - 7 * size : pin + 7 * size - wide;
      return { left, right: left + wide, top, bottom: top + (flags[n].cloth + 9) * size };
    };
    choices.forEach((list, n) => { for (const c of list) { c.cloth = clothOf(c, n); c.onSomebody = shares(c, n); c.hidesTheName = Boolean(named) && meet(c.cloth, named, 2); c.hidesAPull = pulls.some((p) => meet(c.cloth, p, 4)); c.hidesAHandle = pulls.some((p) => meet(c.cloth, handleOf(p), 1)); c.crossesAHandle = c.lift > 0 && pulls.some((p) => Math.abs(c.across * 400 * lens.aspect - (p.left + p.right) / 2) < (handleOf(p).right - handleOf(p).left) / 2 + 6); c.hidesALandmark = sights.some((p) => meet(c.cloth, { ...p, bottom: p.top + (p.bottom - p.top) * 0.8 }, 0)); } });
    for (const list of choices) {
      for (const c of list) c.worth = (c.seen ? 10 : 0) - c.gone * 0.012 - c.onSomebody - (c.hidesTheName ? 12 : 0) - (c.lift > 0 ? 3 : 0) - Math.abs(c.lift) * 0.01 - Math.abs(c.beside ?? 0) * 0.2 - (c.overTheGoal && !c.foot ? 9 : 0) - (c.hidesAPull ? 6 : 0) - (c.hidesAHandle ? 24 : 0) - (c.crossesAHandle ? 5 : 0) - (c.hidesALandmark ? 10 : 0) - c.short * 0.05 - (c.flies < 0 ? 0.4 : 0);
      list.sort((a, b) => b.worth - a.worth);
    }
    // On each spot only the best length of pin goes any further: every length of every flag against every other would
    // be a hundred times as many sets to try, and the game would stand still while it tried them.
    choices.forEach((list, n) => {
      const taken = new Set();
      choices[n] = list.filter((c) => { const spotAndSide = `${c.spotNumber ?? `beside ${c.beside}`} ${c.flies}`; return !taken.has(spotAndSide) && taken.add(spotAndSide); });
    });
    const chosen = [];
    let tries = 0;
    /** Tries one set of places after another, the most promising first, and gives up on one as soon as it cannot
     *  beat the best so far. */
    const pick = (worth, closest) => {
      const n = chosen.length;
      if (n === choices.length) {
        const score = worth + closest * 20;
        if (!best || score > best.score) best = { score, chosen: [...chosen] };
        return;
      }
      for (const c of choices[n]) {
        if (best && (tries += 1) > MOST_TRIES) return;
        // They stand in order of worth, so once one of them could not win even alone, nor could any after it.
        if (best && worth + c.worth + closest * 20 + mostToCome[n + 1] <= best.score) break;
        let next = worth + c.worth;
        let gap = closest;
        for (const o of chosen) {
          gap = Math.min(gap, Math.abs(o.across - c.across));
          if (meet(o.cloth, c.cloth, ROOM)) next -= meet(o.cloth, c.cloth, 2) ? 40 : 2;
        }
        if (best && next + gap * 20 + mostToCome[n + 1] <= best.score) continue;
        chosen.push(c);
        pick(next, gap);
        chosen.pop();
      }
    };
    const mostToCome = choices.map((_, n) => choices.slice(n).reduce((sum, list) => sum + (list[0]?.worth ?? 0), 0)).concat(0);
    if (choices.length) pick(0, WIDEST_USE);
    const { chosen: places = [] } = best ?? {};
    const inTheWay = places.filter((p) => p.seen).some((a, n, seen) => a.onSomebody || seen.slice(n + 1).some((b) => meet(a.cloth, b.cloth, ROOM_TO_GROW)));
    return scale > 1 && (inTheWay || !places.length) ? null : places;
  }

  /** The large flags are for when there is room for them. They grow gently, and give way before they touch. */
  growOrGiveWay(standing, camera, dt) {
    if (!standing.length) { this.scale = 1; return; }
    const point = innerHeight / 800;
    const onThePage = (b) => ({ left: innerWidth / 2 + b.left * point, right: innerWidth / 2 + b.right * point, top: innerHeight / 2 + b.top * point, bottom: innerHeight / 2 + b.bottom * point });
    const his = this.hisFace(camera).map(onThePage);
    const she = this.herself(camera, this.mender);
    const hers = she && onThePage(she);
    const whole = (b) => b.left > 0 && b.right < innerWidth && b.top > 0 && b.bottom < innerHeight;
    const inView = (b) => b && b.right > 0 && b.left < innerWidth && b.bottom > 0 && b.top < innerHeight;
    // A flag that is leaving the picture anyway holds nobody back; one that would fit at the usual size must still fit.
    const usual = new Map(standing.map(({ flag, place }) => [flag, flag.boxAt(place, camera, 1)]));
    const clearAt = (scale, room) => {
      const boxes = standing.map(({ flag, place }) => ({ was: usual.get(flag), now: flag.boxAt(place, camera, scale) })).filter(({ now }) => inView(now));
      return boxes.every(({ was, now }, n) => (whole(now) || !whole(was)) && !his.some((b) => meet(now.cloth, b, 0)) && !(hers && meet(now.cloth, hers, 0) && !meet(was.cloth, hers, 0)) && boxes.slice(n + 1).every((o) => !meet(now, o.now, room * point)));
    };
    const grown = this.scale > 1;
    this.rest = Math.max(0, this.rest - dt);
    const larger = clearAt(LARGER, grown ? ROOM_TO_STAY : ROOM_TO_GROW) && (grown || !this.rest);
    let scale = settle(this.scale, larger ? LARGER : 1, 6, dt);
    if (Math.abs(scale - LARGER) < 0.004) scale = LARGER;
    if (scale < 1.004 || !clearAt(scale, ROOM_TO_STAY)) scale = 1;
    if (grown && scale === 1) this.rest = REST;
    this.scale = scale;
    for (const { flag } of standing) flag.scale = scale;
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
      one.flag.chosen = chosen;
      if (one.flag.sprite.visible) flags.push(one);
    }
    this.sinceLooked += dt;
    const lookAgain = this.sinceLooked > 0.3 || dt === 1;
    // One strip of his face in each frame, and all of them for a picture that stands still.
    if (flags.length && dt === 1) this.lookAtHisFace(camera.position);
    else if (flags.length) { this.strip = (this.strip + 1) % FACE.strips; this.face[this.strip] = this.lookAtOneStrip(camera.position, this.strip); }
    this.growOrGiveWay(flags, camera, dt);
    for (const { flag, place } of flags) flag.stand(place, camera, flag.chosen);
    flags.sort((a, b) => b.place.gone - a.place.gone);
    flags.forEach((one, n) => one.flag.raiseAbove(flags.slice(0, n).map((f) => f.flag), camera, one.place));
    if (lookAgain) {
      this.sinceLooked = 0;
      for (const { flag, place } of flags) flag.clear = nothingInTheWay(this.coat, camera.position, place.x, place.y + (place.look ?? 4), place.z);
    }
    this.flags = flags.map((f) => f.flag);
    this.allInView = !hidden && flags.length > 1 && flags.length === [...this.painted.values()].filter((o) => o.live).length && this.flags.every((f) => f.clear && f.onScreen);
  }
}
