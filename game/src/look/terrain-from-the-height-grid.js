// Turns the 8 m height grid into the drawn land, split into tiles so that what is behind you costs nothing.
import * as THREE from 'three';
import { EDGES } from '../coat/the-country-is-a-coat.js';
import { nearestZip } from '../zips/12-zips.js';
import { CELL, COLUMNS, ROWS, landGrid } from '../coat/land-height-from-the-coat.js';

const TILE = 56;

function normalAt(i, j, out) {
  const read = (a, b) => landGrid[Math.min(ROWS - 1, Math.max(0, b)) * COLUMNS + Math.min(COLUMNS - 1, Math.max(0, a))];
  return out.set(read(i - 1, j) - read(i + 1, j), 2 * CELL, read(i, j - 1) - read(i, j + 1)).normalize();
}

/** The part of the land between two grid corners. Returns null where there is only deep sea. */
function tileGeometry(i0, j0) {
  const wide = Math.min(TILE, COLUMNS - 1 - i0);
  const deep = Math.min(TILE, ROWS - 1 - j0);
  const count = (wide + 1) * (deep + 1);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const seam = new Float32Array(count * 2);
  const index = [];
  const n = new THREE.Vector3();
  for (let j = 0; j <= deep; j += 1) {
    for (let i = 0; i <= wide; i += 1) {
      const k = j * (wide + 1) + i;
      const x = EDGES.minX + (i0 + i) * CELL;
      const z = EDGES.minZ + (j0 + j) * CELL;
      position.set([x, landGrid[(j0 + j) * COLUMNS + i0 + i], z], k * 3);
      normalAt(i0 + i, j0 + j, n).toArray(normal, k * 3);
      const near = nearestZip(x, z);
      // y is positive only between the two ends of the zip, so the cut has square ends.
      // Beyond 44 m the value jumps away, so two neighbouring zips never blend into a false cut.
      const close = near && Math.abs(near.across) < 44 && near.s >= 0 && near.s <= near.zip.length;
      seam.set(close ? [near.across, Math.min(near.s, near.zip.length - near.s)] : [near ? Math.sign(near.across) * 999 : 999, -999], k * 2);
      if (i < wide && j < deep) {
        const a = k;
        const c = k + wide + 1;
        const lowest = (p) => position[p * 3 + 1];
        const above = (j0 + j) * COLUMNS + i0 + i;
        if (Math.max(lowest(k), landGrid[above + 1], landGrid[above + COLUMNS], landGrid[above + COLUMNS + 1]) > -9) index.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
  }
  if (!index.length) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geometry.setAttribute('seam', new THREE.BufferAttribute(seam, 2));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return geometry;
}

export function buildTheLand(material) {
  const land = new THREE.Group();
  for (let j = 0; j < ROWS - 1; j += TILE) {
    for (let i = 0; i < COLUMNS - 1; i += TILE) {
      const geometry = tileGeometry(i, j);
      if (!geometry) continue;
      const tile = new THREE.Mesh(geometry, material);
      tile.receiveShadow = true;
      tile.castShadow = true;
      land.add(tile);
    }
  }
  return land;
}
