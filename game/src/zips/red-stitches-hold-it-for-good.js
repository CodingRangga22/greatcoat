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
/** Beside your boots a hem is thread, low on the turf. Further off it is drawn stouter, or it could not be seen: how
 *  much of its full size it has close by, how much of its length, how far it sinks, and the metres between the two. */
const CLOSE_BY = { thick: 0.27, long: 0.62, sinks: 0.36, near: 40, far: 260 };
/** Metres beyond which a stitch is too small to be drawn at all from the ground. */
const TOO_FAR = 1100;
/** From high up, one great cross stands for four, or the seam would be a pink line and nothing more. */
const FROM_THE_AIR = { above: 260, reach: 19, long: 28, pitch: 44, lift: 4, thick: 3.4 };

/** One stitch: a fat thread that comes up out of the cloth, lies over it, and goes down again. It runs along x. */
function stitchShape(thick, high) {
  const line = new THREE.CatmullRomCurve3([[-1, -0.6], [-0.9, 0.55], [-0.45, 1], [0.45, 1], [0.9, 0.55], [1, -0.6]].map(([x, y]) => new THREE.Vector3(x, y * high, 0)));
  const shape = new THREE.TubeGeometry(line, 9, thick, 5);
  // The tube is fat across the thread, but the thread is drawn out to its full length by each stitch's own matrix.
  return shape;
}

/** The same red thread, but finer the nearer it lies to the eye. */
function finerCloseBy(material) {
  const fine = material.clone();
  fine.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float farOff = smoothstep(${CLOSE_BY.near.toFixed(1)}, ${CLOSE_BY.far.toFixed(1)}, distance(cameraPosition, (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz));
      transformed.yz *= mix(${CLOSE_BY.thick.toFixed(2)}, 1.0, farOff);
      transformed.x *= mix(${CLOSE_BY.long.toFixed(2)}, 1.0, farOff);
      transformed.y -= ${CLOSE_BY.sinks.toFixed(2)} * (1.0 - farOff);`);
  };
  return fine;
}

export function sewRedStitches() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ color: paint('satin'), roughness: 0.5, emissive: paint('satin'), emissiveIntensity: 0.16 });
  const fine = finerCloseBy(material);
  const cross = stitchShape(0.62, 0.95);
  const bar = stitchShape(0.42, 1.5);
  const great = new THREE.CylinderGeometry(FROM_THE_AIR.thick, FROM_THE_AIR.thick, 2, 6).rotateZ(Math.PI / 2);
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

  /** The same seam as it is drawn from the air. */
  function sewGreatCrosses(zip) {
    const count = Math.floor((zip.length - 20) / FROM_THE_AIR.pitch);
    const mesh = new THREE.InstancedMesh(great, material, count * 2);
    for (let k = 0; k < count; k += 1) {
      const p = placeAlongZip(zip, 24 + k * FROM_THE_AIR.pitch);
      for (const way of [-1, 1]) {
        const [cx, cz] = [-p.tz * FROM_THE_AIR.reach, p.tx * FROM_THE_AIR.reach];
        const [lx, lz] = [(p.tx * FROM_THE_AIR.long * way) / 2, (p.tz * FROM_THE_AIR.long * way) / 2];
        lay(mesh, k * 2 + (way > 0 ? 1 : 0), p.x - cx - lx, p.z - cz - lz, p.x + cx + lx, p.z + cz + lz, FROM_THE_AIR.lift);
      }
    }
    mesh.computeBoundingSphere();
    return mesh;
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
    one.mesh = new THREE.InstancedMesh(bar, fine, count * 2);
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
    show(coat, high, eye) {
      const aloft = high > FROM_THE_AIR.above;
      for (const one of seams) {
        const fate = coat.sewn[one.zip.id] ?? null;
        if (fate !== one.fate) {
          for (const old of [one.mesh, one.great]) if (old) { group.remove(old); old.dispose(); }
          Object.assign(one, { mesh: null, great: null, fate, places: [] });
          if (fate === 'shut') sewCrosses(one);
          if (fate === 'open') sewHems(one);
          if (one.mesh) {
            // The shadow of a hem would be that of the stouter thread, so it has none.
            one.mesh.castShadow = fate === 'shut';
            one.mesh.receiveShadow = true;
            one.mesh.computeBoundingSphere();
            group.add(one.mesh);
          }
        }
        if (!one.mesh) continue;
        const metres = coat.openMetres[one.zip.id];
        const count = one.places.length;
        if (fate === 'shut' && aloft && !one.great) group.add(one.great = sewGreatCrosses(one.zip));
        if (one.great) one.great.visible = aloft && metres <= 4;
        // A hem is too fine to be seen from up there, where the red of the Lining says it already.
        const { center, radius } = one.mesh.boundingSphere;
        one.mesh.visible = aloft ? fate === 'shut' && metres > 4 : center.distanceTo(eye) - radius < TOO_FAR;
        if (fate === 'open') one.mesh.count = 2 * one.places.filter((s) => s < metres - GORGE.foldBehindPull).length;
        else one.mesh.count = metres > 4 ? 0 : 2 * count;
      }
    },
  };
}
