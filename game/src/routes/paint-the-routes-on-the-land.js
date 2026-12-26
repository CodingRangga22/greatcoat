// The three ways, painted on the country in the colours that the map and the route card use: chalk, lining
// red and tape yellow. Each carries a pin with its number, stuck in where the ways first part.
import * as THREE from 'three';
import { nearestZip, placeAlongZip } from '../zips/12-zips.js';
import { GORGE, groundHeight, howOpen } from '../zips/unzip-the-land-to-get-through.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { BOLD } from '../look/painted-signs.js';
import { settle } from '../coat/smooth-maths.js';

const LANE_APART = 3.5;
const TAPE_HALF_WIDTH = 6.8;
const PIN_AFTER = 40;
const PINS_APART = 14;
const LONGEST = 1500;
const STEEPEST = 5;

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
function walkTheLegs(way, step, coat, laneNumber) {
  const points = [];
  let gone = 0;
  const lane = laneNumber * LANE_APART;
  /** On the grass beside an open zip the paint keeps to the lip, as any sensible person would. */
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
    const n = Math.max(1, Math.round(length / step));
    const nx = -(leg.bz - leg.az) / length;
    const nz = (leg.bx - leg.ax) / length;
    for (let k = 0; k < n; k += 1) {
      const t = k / n;
      const tape = leg.kind === 'tape';
      const beside = tape ? 0 : lane;
      const point = { x: leg.ax + (leg.bx - leg.ax) * t + nx * beside, z: leg.az + (leg.bz - leg.az) * t + nz * beside, gone: gone + length * t, down: leg.kind === 'lining', tape };
      points.push(leg.kind === 'grass' ? keepToTheLip(point) : point);
    }
    gone += length;
    if (gone > LONGEST) break;
  }
  // Round the corners off, twice.
  for (let pass = 0; pass < 5; pass += 1) {
    for (let i = 1; i < points.length - 1; i += 1) {
      points[i].x = (points[i - 1].x + points[i].x * 2 + points[i + 1].x) / 4;
      points[i].z = (points[i - 1].z + points[i].z * 2 + points[i + 1].z) / 4;
    }
  }
  return points;
}

function layPaint(points, coat, halfWidth) {
  const position = [];
  const along = [];
  const onTape = [];
  const index = [];
  let wide = halfWidth;
  points.forEach((p, n) => {
    const a = points[Math.max(0, n - 1)];
    const b = points[Math.min(points.length - 1, n + 1)];
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    // On the Tape Measure Road the paint runs down both edges, so that the numbers can still be read.
    wide += ((p.tape ? TAPE_HALF_WIDTH : halfWidth) - wide) * 0.5;
    for (const side of [-1, 0, 1]) {
      const x = p.x - ((b.z - a.z) / length) * side * wide;
      const z = p.z + ((b.x - a.x) / length) * side * wide;
      position.push(x, groundHeight(coat, x, z, p.down ? -30 : Infinity) + 0.42, z);
      along.push(p.gone, side);
      onTape.push(p.tape ? 1 : 0);
    }
    // No paint on a cliff: where the way drops over a lip, the paint stops and begins again below.
    const heights = position.slice(-18).filter((_, k) => k % 3 === 1);
    if (n && Math.max(...heights) - Math.min(...heights) < STEEPEST) {
      const i = (n - 1) * 3;
      for (const k of [0, 1]) index.push(i + k, i + k + 1, i + k + 3, i + k + 1, i + k + 4, i + k + 3);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 2));
  geometry.setAttribute('onTape', new THREE.Float32BufferAttribute(onTape, 1));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function wetPaint(colour, layer) {
  const paintColour = new THREE.Color(colour);
  const material = new THREE.MeshStandardMaterial({ color: paintColour, emissive: paintColour, emissiveIntensity: 0.34, roughness: 0.7, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5 - layer * 2, polygonOffsetUnits: -5 - layer * 2 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 along; attribute float onTape; varying vec2 vAlong; varying float vTape;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = along; vTape = onTape;');
    // Tailor's running stitch: long dashes, with the edge left a little rough.
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAlong; varying float vTape;').replace('#include <map_fragment>', `
      float dash = fract(vAlong.x / 15.0);
      if (vAlong.x < 7.0 || dash > 0.74) discard;
      float side = abs(vAlong.y);
      float inside = smoothstep(0.4, 0.6, vTape);
      if (inside > 0.5 && side < 0.8) discard;
      // A dark edge lifts the paint off grass, soil and satin alike.
      float edge = mix(smoothstep(0.66, 0.76, side), step(side, 0.84), inside);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.02, 0.015), edge * 0.85);`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1.0 - edge;');
  };
  return material;
}

/** A dressmaker's pin with a numbered head. */
function numberedPin(way) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const b = canvas.getContext('2d');
  b.fillStyle = '#e9ecee';
  b.fillRect(60, 110, 8, 146);
  b.fillStyle = '#2c211a';
  b.beginPath();
  b.arc(64, 62, 61, 0, Math.PI * 2);
  b.fill();
  b.fillStyle = way.colour;
  b.beginPath();
  b.arc(64, 62, 53, 0, Math.PI * 2);
  b.fill();
  b.fillStyle = way.number === 2 ? '#fff7e6' : '#2c211a';
  b.font = BOLD(84);
  b.textAlign = 'center';
  b.textBaseline = 'middle';
  b.fillText(String(way.number), 64, 68);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const pin = new THREE.Sprite(new THREE.SpriteMaterial({ map, fog: false, depthTest: true, transparent: true, alphaTest: 0.3 }));
  pin.center.set(0.5, 0);
  pin.renderOrder = 6;
  return pin;
}

export class RoutesPaintedOnTheLand {
  constructor(scene) {
    this.group = new THREE.Group();
    this.painted = new Map();
    scene.add(this.group);
  }

  /** Repaints all three. */
  paint(ways, coat) {
    const lanes = chooseLanes(ways);
    const walks = ways.map((w) => walkTheLegs(w, 6, coat, lanes[w.way]));
    ways.forEach((way, n) => {
      let one = this.painted.get(way.way);
      if (!one) {
        one = { mesh: new THREE.Mesh(new THREE.BufferGeometry(), wetPaint(way.colour, way.number)), pin: numberedPin(way) };
        one.mesh.renderOrder = 3 + way.number * 0.1;
        one.mesh.receiveShadow = true;
        one.mesh.frustumCulled = false;
        this.painted.set(way.way, one);
        this.group.add(one.mesh, one.pin);
      }
      one.mesh.geometry.dispose();
      one.mesh.geometry = layPaint(walks[n], coat, 1.7);
      // The pin goes where this way first stands clear of the other two.
      const others = walks.filter((_, k) => k !== n);
      const clear = walks[n].find((p) => p.gone > PIN_AFTER && others.every((o) => o.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > PINS_APART))) ?? walks[n][Math.min(walks[n].length - 1, 12)];
      if (clear) one.pin.position.set(clear.x, closedLandHeight(clear.x, clear.z) + 0.3, clear.z);
      one.there = Boolean(clear);
    });
    for (const [name, one] of this.painted) {
      const live = ways.some((w) => w.way === name);
      one.mesh.visible = live;
      one.pin.visible = live && one.there;
      one.live = live;
    }
  }

  /** The chosen way stands out; pins hold their size as you come and go. */
  update(chosenWay, camera, dt) {
    for (const [name, one] of this.painted) {
      if (!one.live) continue;
      const chosen = name === chosenWay;
      one.mesh.material.opacity = settle(one.mesh.material.opacity, chosen ? 1 : 0.9, 5, dt);
      const away = camera.position.distanceTo(one.pin.position);
      const tall = Math.min(26, Math.max(3.4, away * (chosen ? 0.12 : 0.105)));
      one.pin.scale.set(tall / 2, tall, 1);
    }
  }
}
