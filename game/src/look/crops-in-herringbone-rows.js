// What stands in the fields: cabbages and beans in rows that turn like the weave of a herringbone tweed, and sheaves
// set up in the cut corn. They are planted once from the same fields that the land is painted with, so that every
// crop stands in its own field, and are drawn only near by.
import * as THREE from 'three';
import { EDGES } from '../coat/the-country-is-a-coat.js';
import { closedLandHeight, slopeOfTheLand } from '../coat/land-height-from-the-coat.js';
import { hashOf } from '../coat/the-grain-of-the-cloth.js';
import { nearestZip } from '../zips/12-zips.js';
import { fieldAt } from './fields-and-hedges.js';
import { openGround } from './woods-orchards-and-hedges.js';
import { FINISHES, Workbench } from './build-shapes.js';

const TILE = 160;
const SEEN_FROM = 230;
/** Metres along a row and from row to row, and how far the row runs before it turns. */
const ROWS = { cabbage: { along: 4.2, apart: 6.4 }, sheaf: { along: 9.5, apart: 13 } };
const TURNS_EVERY = 26;
/** One green field in so many is under cabbages. The others are for the sheep. */
const FIELDS_OF_CABBAGE = 0.5;

function cabbageShape() {
  const b = new Workbench();
  b.add(new THREE.IcosahedronGeometry(0.78, 0), '#4f8a45', { at: [0, 0.3, 0], size: [1.25, 0.62, 1.25] });
  b.add(new THREE.IcosahedronGeometry(0.5, 0), '#b9d67a', { at: [0, 0.62, 0] });
  return b.finish().children[0].geometry;
}

function sheafShape() {
  const b = new Workbench();
  b.post(0.95, 0.42, 1.0, '#f0c254', { at: [0, 1.75, 0], sides: 7 });
  b.post(0.42, 1.0, 1.35, '#d9a53c', { at: [0, 0.65, 0], sides: 7 });
  b.post(0.47, 0.47, 0.2, '#c8232c', { at: [0, 1.3, 0], sides: 7 });
  return b.finish().children[0].geometry;
}

const cropOf = (field) => {
  if (!field) return null;
  if (field.crop === 'stubble') return 'sheaf';
  // The shade of a field is its own number, so all of one field gets the same answer.
  return /rass/.test(field.crop) && hashOf(Math.round(field.shade * 1e5), 19) < FIELDS_OF_CABBAGE ? 'cabbage' : null;
};

export function plantTheCrops() {
  const group = new THREE.Group();
  const shapes = { cabbage: cabbageShape(), sheaf: sheafShape() };
  const seat = new THREE.Object3D();
  const tiles = [];
  for (let i = Math.floor(EDGES.minX / TILE); i * TILE < EDGES.maxX; i += 1) {
    for (let j = Math.floor(EDGES.minZ / TILE); j * TILE < EDGES.maxZ; j += 1) {
      for (const [kind, { along, apart }] of Object.entries(ROWS)) {
        const places = [];
        for (let a = 0; a < TILE; a += apart) {
          for (let c = 0; c < TILE; c += along) {
            const [u, v] = [i * TILE + a, j * TILE + c];
            const zigzag = Math.abs((((v / TURNS_EVERY) % 2) + 2) % 2 - 1) * TURNS_EVERY * 0.6;
            const [x, z] = [u + zigzag, v];
            const field = fieldAt(x, z);
            if (cropOf(field) !== kind || field.toEdge < 7) continue;
            const near = nearestZip(x, z);
            if ((near && Math.abs(near.across) < 34) || !openGround(x, z, 3) || slopeOfTheLand(x, z) > 0.4) continue;
            places.push([x, z]);
          }
        }
        if (!places.length) continue;
        const mesh = new THREE.InstancedMesh(shapes[kind], FINISHES.matt, places.length);
        places.forEach(([x, z], n) => {
          const h = hashOf(Math.round(x), Math.round(z));
          seat.position.set(x, closedLandHeight(x, z) - 0.05, z);
          seat.rotation.set(0, h * 6.3, 0);
          seat.scale.setScalar(0.8 + h * 0.45);
          seat.updateMatrix();
          mesh.setMatrixAt(n, seat.matrix);
        });
        mesh.computeBoundingSphere();
        mesh.receiveShadow = true;
        mesh.visible = false;
        group.add(mesh);
        tiles.push(mesh);
      }
    }
  }
  return {
    group,
    show(eye) { for (const t of tiles) t.visible = t.boundingSphere.center.distanceTo(eye) < SEEN_FROM + t.boundingSphere.radius * 0.5; },
  };
}
