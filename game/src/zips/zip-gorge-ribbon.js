// The drawn gorge. Each zip is a ribbon of cross-sections, one every 4 m and 24 points wide. As the Pull
// passes, only the sections in the fold are reshaped, using the very function that you walk on.
import * as THREE from 'three';
import { SECTION, ZIPS } from './12-zips.js';
import { GORGE, dropIntoTheLining, howOpen } from './unzip-the-land-to-get-through.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';

const HALF = 12;
const POINTS = HALF * 2;

/** Distances from the seam for one half of a cross-section, from the meadow's edge to the middle. */
function halfSection(open) {
  const lip = GORGE.halfWidth * open;
  const wall = GORGE.wall * open;
  const floor = Math.max(0, lip - wall);
  const turf = (t) => lip + (30.4 - lip) * t;
  return [turf(1), turf(0.62), Math.min(turf(0.4), lip + 4.2), lip + 2.2, lip + 1.1, lip, lip - wall * 0.22, lip - wall * 0.45, lip - wall * 0.62, lip - wall * 0.86, floor, floor * 0.42];
}

class ZipRibbon {
  constructor(zip, material) {
    this.zip = zip;
    this.shownOpen = -1;
    const rows = zip.stations.length;
    this.position = new Float32Array(rows * POINTS * 3);
    this.normal = new Float32Array(rows * POINTS * 3);
    this.cut = new Float32Array(rows * POINTS);
    this.seam = new Float32Array(rows * POINTS * 2);
    const index = [];
    for (let r = 0; r < rows - 1; r += 1) {
      for (let k = 0; k < POINTS - 1; k += 1) {
        const a = r * POINTS + k;
        index.push(a, a + 1, a + POINTS, a + 1, a + POINTS + 1, a + POINTS);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.position, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('normal', new THREE.BufferAttribute(this.normal, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('cut', new THREE.BufferAttribute(this.cut, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('seam', new THREE.BufferAttribute(this.seam, 2).setUsage(THREE.DynamicDrawUsage));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = true;
    this.mesh.name = zip.name;
    this.reshape(0, rows - 1, 0);
    geometry.computeBoundingSphere();
    geometry.boundingSphere.radius += 40;
  }

  reshape(from, to, openMetres) {
    const { position, normal, cut, seam, zip } = this;
    for (let r = from; r <= to; r += 1) {
      const p = zip.stations[r];
      const s = r * SECTION;
      const open = howOpen(openMetres, s);
      const half = halfSection(open);
      for (let k = 0; k < POINTS; k += 1) {
        const side = k < HALF ? -1 : 1;
        const across = side * half[k < HALF ? k : POINTS - 1 - k];
        const x = p.x - p.tz * across;
        const z = p.z + p.tx * across;
        const at = r * POINTS + k;
        const drop = dropIntoTheLining(across, open);
        // The outermost points tuck under the land they join, so no light shows through the seam.
        const tuck = k === 0 || k === POINTS - 1 ? 0.12 : 0;
        position[at * 3] = x;
        position[at * 3 + 1] = closedLandHeight(x, z) - drop - tuck;
        position[at * 3 + 2] = z;
        // Below nought is the cloth tape that the teeth are sewn to, just outside each lip.
        const fromLip = Math.abs(across) - GORGE.halfWidth * open;
        const tape = fromLip > 0.9 && fromLip < 2.4 ? -1 : 0;
        cut[at] = open < 0.02 || drop <= 0 ? tape : Math.min(1, drop / (GORGE.depth * open));
        seam[at * 2] = across;
        seam[at * 2 + 1] = s;
      }
    }
    this.lightUp(Math.max(0, from - 1), Math.min(zip.stations.length - 1, to + 1));
  }

  lightUp(from, to) {
    const { position: p, normal, zip } = this;
    const last = zip.stations.length - 1;
    const e = new THREE.Vector3();
    const f = new THREE.Vector3();
    for (let r = from; r <= to; r += 1) {
      const before = Math.max(0, r - 1) * POINTS;
      const after = Math.min(last, r + 1) * POINTS;
      for (let k = 0; k < POINTS; k += 1) {
        const l = (r * POINTS + Math.max(0, k - 1)) * 3;
        const m = (r * POINTS + Math.min(POINTS - 1, k + 1)) * 3;
        const b = (before + k) * 3;
        const a = (after + k) * 3;
        e.set(p[m] - p[l], p[m + 1] - p[l + 1], p[m + 2] - p[l + 2]);
        f.set(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]);
        e.cross(f);
        if (e.lengthSq() < 1e-6) e.set(0, 1, 0);
        if (e.y < 0) e.negate();
        e.normalize().toArray(normal, (r * POINTS + k) * 3);
      }
    }
  }

  /** Redraws the sections that changed since last time. Returns true when anything moved. */
  show(openMetres) {
    if (openMetres === this.shownOpen) return false;
    const was = Math.max(0, this.shownOpen);
    const low = Math.max(0, Math.floor((Math.min(was, openMetres) - GORGE.foldBehindPull) / SECTION) - 1);
    const high = Math.min(this.zip.stations.length - 1, Math.ceil(Math.max(was, openMetres) / SECTION) + 1);
    this.reshape(low, high, openMetres);
    this.shownOpen = openMetres;
    for (const [name, size] of [['position', 3], ['normal', 3], ['cut', 1], ['seam', 2]]) {
      const attribute = this.mesh.geometry.attributes[name];
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(Math.max(0, low - 1) * POINTS * size, (high - low + 3) * POINTS * size);
      attribute.needsUpdate = true;
    }
    return true;
  }
}

export function buildZipRibbons(material) {
  const group = new THREE.Group();
  const ribbons = ZIPS.map((zip) => new ZipRibbon(zip, material));
  ribbons.forEach((r) => group.add(r.mesh));
  return {
    group,
    show(coat) {
      let moved = false;
      for (const r of ribbons) if (r.show(coat.openMetres[r.zip.id])) moved = true;
      return moved;
    },
  };
}
