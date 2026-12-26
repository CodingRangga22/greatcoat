// A small workshop for modelling: coloured parts, placed, turned and joined into a single mesh.
import * as THREE from 'three';
import { PAINT } from './palette.js';

/** Gives every point of a shape one colour, so that many parts can share one material. */
export function tint(geometry, colour) {
  const c = new THREE.Color(PAINT[colour] ?? colour);
  const n = geometry.attributes.position.count;
  const colours = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) c.toArray(colours, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}

/** Joins shapes that carry position, normal and colour. */
export function mergeParts(parts) {
  let points = 0;
  let corners = 0;
  for (const g of parts) {
    points += g.attributes.position.count;
    corners += g.index ? g.index.count : g.attributes.position.count;
  }
  const position = new Float32Array(points * 3);
  const normal = new Float32Array(points * 3);
  const color = new Float32Array(points * 3);
  const index = new Uint32Array(corners);
  let at = 0;
  let to = 0;
  for (const g of parts) {
    const n = g.attributes.position.count;
    position.set(g.attributes.position.array, at * 3);
    normal.set(g.attributes.normal.array, at * 3);
    color.set(g.attributes.color.array, at * 3);
    if (g.index) for (let i = 0; i < g.index.count; i += 1) index[to + i] = g.index.array[i] + at;
    else for (let i = 0; i < n; i += 1) index[to + i] = i + at;
    to += g.index ? g.index.count : n;
    at += n;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(color, 3));
  merged.setIndex(new THREE.BufferAttribute(index, 1));
  merged.computeBoundingSphere();
  return merged;
}

const turn = new THREE.Euler();
const spin = new THREE.Quaternion();
const spot = new THREE.Matrix4();
const one = new THREE.Vector3();

/** Collects parts, then turns them into one mesh per finish: matt, metal, or glowing at night. */
export class Workbench {
  constructor() {
    this.piles = { matt: [], brass: [], steel: [], glow: [], gloss: [] };
  }

  add(geometry, colour, { at = [0, 0, 0], turned = [0, 0, 0], size = 1, finish = 'matt' } = {}) {
    const scale = typeof size === 'number' ? one.set(size, size, size) : one.set(...size);
    spot.compose(new THREE.Vector3(...at), spin.setFromEuler(turn.set(turned[0], turned[1], turned[2], turned[3] ?? 'XYZ')), scale);
    geometry.applyMatrix4(spot);
    // A shape that brings its own colours keeps them.
    this.piles[finish].push(colour === null ? geometry : tint(geometry, colour));
    return this;
  }

  box(w, h, d, colour, options) { return this.add(new THREE.BoxGeometry(w, h, d), colour, options); }

  post(top, bottom, h, colour, options = {}) { return this.add(new THREE.CylinderGeometry(top, bottom, h, options.sides ?? 16), colour, options); }

  ball(r, colour, options = {}) { return this.add(new THREE.SphereGeometry(r, options.sides ?? 18, Math.ceil((options.sides ?? 18) * 0.6)), colour, options); }

  ring(r, thick, colour, options = {}) { return this.add(new THREE.TorusGeometry(r, thick, 10, options.sides ?? 36, options.arc ?? Math.PI * 2), colour, options); }

  /** A turned shape, like something off a lathe. Points are [radius, height]. */
  turned(points, colour, options = {}) {
    return this.add(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), options.sides ?? 32), colour, options);
  }

  /** A flat outline with thickness. The outline lies in x and y, the thickness runs along z. */
  slab(shape, depth, colour, options = {}) {
    const bevel = options.bevel ?? 0;
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: options.curve ?? 10 });
    geometry.translate(0, 0, -depth / 2);
    return this.add(geometry, colour, options);
  }

  /** A rope or pipe along a line of points. */
  rope(points, r, colour, options = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), options.closed ?? false);
    return this.add(new THREE.TubeGeometry(curve, options.steps ?? points.length * 6, r, options.sides ?? 7, options.closed ?? false), colour, options);
  }

  finish({ shadows = true, name = '' } = {}) {
    const group = new THREE.Group();
    group.name = name;
    for (const [finish, parts] of Object.entries(this.piles)) {
      if (!parts.length) continue;
      const mesh = new THREE.Mesh(mergeParts(parts), FINISHES[finish]);
      mesh.castShadow = shadows;
      mesh.receiveShadow = shadows;
      group.add(mesh);
    }
    return group;
  }
}

export const FINISHES = {
  matt: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.6 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, envMapIntensity: 1.1 }),
  brass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.62, envMapIntensity: 1.7 }),
  steel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.7, envMapIntensity: 1.3 }),
  glow: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0xffc070, emissiveIntensity: 0 }),
};

/** Lamps and windows come up as the light goes. */
export function lightTheWindows(night) {
  FINISHES.glow.emissiveIntensity = 0.12 + 2.1 * night;
}
