// What sewing looks like. A zip sewn shut has great red crosses all along its seam. A zip sewn open has both of its
// edges hemmed with red bars, so that from the air you can read the coat she has made like a piece of handwork.
import * as THREE from 'three';
import { ZIPS, placeAlongZip } from './12-zips.js';
import { GORGE, howOpen } from './unzip-the-land-to-get-through.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { paint } from '../look/palette.js';

/** Metres: how far a cross reaches to each side of the seam, how long it is, and from one to the next. */
const CROSS = { reach: 7.5, long: 8, pitch: 12 };
const HEM = { reach: 3.6, pitch: 9 };

/** One stitch: a fat thread that comes up out of the cloth, lies over it, and goes down again. It runs along x. */
function stitchShape(thick, high) {
  const line = new THREE.CatmullRomCurve3([[-1, -0.6], [-0.9, 0.55], [-0.45, 1], [0.45, 1], [0.9, 0.55], [1, -0.6]].map(([x, y]) => new THREE.Vector3(x, y * high, 0)));
  const shape = new THREE.TubeGeometry(line, 14, thick, 7);
  // The tube is fat across the thread, but the thread is drawn out to its full length by each stitch's own matrix.
  return shape;
}

export function sewRedStitches() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: paint('satin'), roughness: 0.5, emissive: paint('satin'), emissiveIntensity: 0.16 });
  const cross = stitchShape(0.62, 0.95);
  const bar = stitchShape(0.42, 1.5);
  const matrix = new THREE.Matrix4();
  const along = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const over = new THREE.Vector3();

  /** Lays a stitch from one place on the land to another. */
  function lay(mesh, n, ax, az, bx, bz, lift) {
    const [ay, by] = [closedLandHeight(ax, az) + lift, closedLandHeight(bx, bz) + lift];
    along.set((bx - ax) / 2, (by - ay) / 2, (bz - az) / 2);
    over.crossVectors(along, up).normalize();
    matrix.makeBasis(along, up, over);
    matrix.setPosition((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    mesh.setMatrixAt(n, matrix);
  }

  const seams = ZIPS.map((zip) => ({ zip, mesh: null, fate: null, places: [] }));

  function sewCrosses(one) {
    const count = Math.floor((one.zip.length - 10) / CROSS.pitch);
    one.mesh = new THREE.InstancedMesh(cross, material, count * 2);
    for (let k = 0; k < count; k += 1) {
      const s = 8 + k * CROSS.pitch;
      const p = placeAlongZip(one.zip, s);
      for (const way of [-1, 1]) {
        const [cx, cz] = [-p.tz * CROSS.reach, p.tx * CROSS.reach];
        const [lx, lz] = [(p.tx * CROSS.long * way) / 2, (p.tz * CROSS.long * way) / 2];
        lay(one.mesh, k * 2 + (way > 0 ? 1 : 0), p.x - cx - lx, p.z - cz - lz, p.x + cx + lx, p.z + cz + lz, way > 0 ? 0.42 : 0.1);
      }
      one.places.push(s);
    }
  }

  function sewHems(one) {
    const count = Math.floor((one.zip.length - 100) / HEM.pitch);
    one.mesh = new THREE.InstancedMesh(bar, material, count * 2);
    for (let k = 0; k < count; k += 1) {
      const s = 46 + k * HEM.pitch;
      const p = placeAlongZip(one.zip, s);
      const lip = GORGE.halfWidth * howOpen(one.zip.length, s) + 3.2;
      for (const side of [-1, 1]) {
        const [near, far] = [side * (lip - HEM.reach), side * (lip + HEM.reach)];
        lay(one.mesh, k * 2 + (side > 0 ? 1 : 0), p.x - p.tz * near, p.z + p.tx * near, p.x - p.tz * far, p.z + p.tx * far, 0.5);
      }
      one.places.push(s);
    }
  }

  return {
    group,
    /** Stitches appear behind the Pull as it runs home, and stay. */
    show(coat) {
      for (const one of seams) {
        const fate = coat.sewn[one.zip.id] ?? null;
        if (fate !== one.fate) {
          if (one.mesh) { group.remove(one.mesh); one.mesh.dispose(); }
          Object.assign(one, { mesh: null, fate, places: [] });
          if (fate === 'shut') sewCrosses(one);
          if (fate === 'open') sewHems(one);
          if (one.mesh) {
            one.mesh.castShadow = true;
            one.mesh.receiveShadow = true;
            one.mesh.computeBoundingSphere();
            group.add(one.mesh);
          }
        }
        if (!one.mesh) continue;
        const metres = coat.openMetres[one.zip.id];
        const count = one.places.length;
        if (fate === 'open') one.mesh.count = 2 * one.places.filter((s) => s < metres - GORGE.foldBehindPull).length;
        else one.mesh.count = metres > 4 ? 0 : 2 * count;
      }
    },
  };
}
