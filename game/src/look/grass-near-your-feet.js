// Blades of grass, only where you are close enough to see them. The same few thousand blades are carried
// round in a ring, so the country is never without grass and never pays for more than it shows.
import * as THREE from 'three';
import { metresInsideTheCoat, regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { nearestZip } from '../zips/12-zips.js';
import { howOpen } from '../zips/unzip-the-land-to-get-through.js';
import { roadUnder } from '../travel/what-is-underfoot.js';
import { closedLandHeight, lakeAt } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { fieldAt } from './fields-and-hedges.js';
import { air } from './haze-between-planes.js';
import { paint } from './palette.js';

const REACH = 58;
const PATCH = 1.45;
const SIDE = Math.floor((REACH * 2) / PATCH);

function tuftGeometry() {
  const position = [];
  const colour = [];
  for (let n = 0; n < 5; n += 1) {
    const a = n * 1.26 + 0.4;
    const lean = 0.2 + (n % 3) * 0.11;
    const w = 0.055;
    const h = 0.42 + (n % 2) * 0.2;
    const [cx, cz] = [Math.cos(a) * 0.17, Math.sin(a) * 0.17];
    const [sx, sz] = [-Math.sin(a) * w, Math.cos(a) * w];
    position.push(cx - sx, 0, cz - sz, cx + sx, 0, cz + sz, cx + Math.cos(a) * lean, h, cz + Math.sin(a) * lean);
    colour.push(0.86, 0.86, 0.8, 0.86, 0.86, 0.8, 1.5, 1.45, 1.1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

export class GrassNearYourFeet {
  constructor(scene) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.4 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.airTime = air.time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float airTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
        float sway = sin(airTime * 2.3 + instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23);
        transformed.xz += vec2(0.13, 0.08) * sway * transformed.y;`)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
      // A blade is lit like the ground it grows from, whichever side of it you see.
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    this.mesh = new THREE.InstancedMesh(tuftGeometry(), material, SIDE * SIDE);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.setColorAt(0, new THREE.Color());
    this.held = new Map();
    this.spot = new THREE.Object3D();
    this.colours = { grass: paint('grass'), deepGrass: paint('deepGrass'), paleGrass: paint('paleGrass'), stubble: paint('stubble'), heather: paint('#a386a8'), dune: paint('#c9c07f') };
    this.last = null;
    scene.add(this.mesh);
  }

  growsHere(coat, x, z) {
    if (metresInsideTheCoat(x, z) < 15 || lakeAt(x, z)) return null;
    const region = regionOfTheCoatAt(x, z);
    if (region === 'collar' && closedLandHeight(x, z) > 48) return null;
    if (region === 'belt' && Math.abs(z - 80) < 48) return null;
    const road = roadUnder(x, z);
    if (road && road.away < (road.road.kind === 'tape' ? 5.9 : 3.5)) return null;
    const zip = nearestZip(x, z);
    if (zip && Math.abs(zip.across) < 26 && zip.s > 0 && zip.s < zip.zip.length) {
      if (Math.abs(zip.across) < 22 * howOpen(coat.openMetres[zip.zip.id], zip.s) + 2.6) return null;
    }
    const field = fieldAt(x, z, region);
    if (field) return field.crop === 'plough' || field.crop === 'tweed' ? null : field.crop;
    if (region === 'right-sleeve') return hashOf(x * 3, z * 3) > 0.5 ? 'heather' : 'paleGrass';
    return region === 'hem' ? 'dune' : 'grass';
  }

  /** Moves the ring of grass to sit round a place. */
  follow(coat, x, z, stirred) {
    const i0 = Math.floor(x / PATCH);
    const j0 = Math.floor(z / PATCH);
    const key = `${i0 >> 2},${j0 >> 2}`;
    if (key === this.last && !stirred) return;
    this.last = key;
    let n = 0;
    for (let a = -SIDE / 2; a < SIDE / 2; a += 1) {
      for (let b = -SIDE / 2; b < SIDE / 2; b += 1) {
        const i = i0 + Math.floor(a);
        const j = j0 + Math.floor(b);
        const away = Math.hypot(a, b) * PATCH;
        const h = hashOf(i, j);
        if (away > REACH || h < (away / REACH) * 0.75) continue;
        const gx = (i + hashOf(i + 91, j)) * PATCH;
        const gz = (j + hashOf(i, j + 57)) * PATCH;
        const crop = this.growsHere(coat, gx, gz);
        if (!crop) continue;
        this.spot.position.set(gx, closedLandHeight(gx, gz) - 0.04, gz);
        this.spot.rotation.y = h * 40;
        this.spot.scale.setScalar(0.8 + hashOf(j, i) * 0.8);
        this.spot.updateMatrix();
        this.mesh.setMatrixAt(n, this.spot.matrix);
        this.mesh.setColorAt(n, this.colours[crop] ?? this.colours.grass);
        n += 1;
      }
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
}
