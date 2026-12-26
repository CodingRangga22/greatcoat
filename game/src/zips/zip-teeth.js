// The brass teeth: one every 4 m down both lips. Shut, they lock together over the seam. Open, they stand
// along the two edges of the gorge.
import * as THREE from 'three';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { brassSurface } from '../look/palette.js';
import { ZIPS, placeAlongZip } from './12-zips.js';
import { GORGE, dropIntoTheLining, howOpen, toothSpread } from './unzip-the-land-to-get-through.js';

export const TOOTH_PITCH = 4;

/** One tooth: a rooted block with a rounded head that reaches over the seam. */
function toothGeometry(fine) {
  const outline = new THREE.Shape();
  outline.moveTo(-2.6, -1.5);
  outline.lineTo(0.5, -1.1);
  outline.quadraticCurveTo(1.9, -1.15, 1.9, 0);
  outline.quadraticCurveTo(1.9, 1.15, 0.5, 1.1);
  outline.lineTo(-2.6, 1.5);
  outline.closePath();
  const geometry = new THREE.ExtrudeGeometry(outline, { depth: fine ? 0.9 : 1.5, bevelEnabled: true, bevelThickness: fine ? 0.6 : 0.3, bevelSize: fine ? 0.34 : 0.28, bevelSegments: fine ? 2 : 1, curveSegments: fine ? 3 : 1 });
  geometry.rotateX(-Math.PI / 2);
  // Low and long, so that you can see over them into the Lining.
  geometry.scale(0.66, 0.5, 0.66);
  geometry.translate(0, 0.1, 0);
  return geometry;
}

export function buildZipTeeth() {
  const group = new THREE.Group();
  const geometry = toothGeometry(true);
  const fromAfar = toothGeometry(false);
  const material = brassSurface(0.42);
  const matrix = new THREE.Matrix4();
  const xAxis = new THREE.Vector3();
  const zAxis = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const rows = ZIPS.map((zip) => {
    const perSide = Math.floor(zip.length / TOOTH_PITCH);
    const mesh = new THREE.InstancedMesh(geometry, material, perSide * 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return { zip, perSide, mesh, shownOpen: -1 };
  });

  function seat(row, n, side, openMetres) {
    const s = (n + (side > 0 ? 0.5 : 0) + 0.25) * TOOTH_PITCH;
    const p = placeAlongZip(row.zip, s);
    const open = howOpen(openMetres, s);
    const across = side * toothSpread(open);
    const x = p.x - p.tz * across;
    const z = p.z + p.tx * across;
    // The head points back towards the seam.
    xAxis.set(p.tz * side, 0, -p.tx * side);
    zAxis.crossVectors(xAxis, up);
    matrix.makeBasis(xAxis, up, zAxis);
    matrix.setPosition(x, closedLandHeight(x, z) - dropIntoTheLining(side * (GORGE.halfWidth * open + 1), open) - 0.15, z);
    row.mesh.setMatrixAt(n * 2 + (side > 0 ? 1 : 0), matrix);
  }

  return {
    group,
    /** Close by the teeth are rounded; from the air a plain block looks the same. */
    cut(eye) { for (const { mesh } of rows) mesh.geometry = mesh.boundingSphere && mesh.boundingSphere.center.distanceTo(eye) < mesh.boundingSphere.radius + 60 && eye.y < 130 ? geometry : fromAfar; },
    show(coat) {
      for (const row of rows) {
        const openMetres = coat.openMetres[row.zip.id];
        if (openMetres === row.shownOpen) continue;
        const first = row.shownOpen < 0;
        const low = first ? 0 : Math.max(0, Math.floor((Math.min(openMetres, row.shownOpen) - 40) / TOOTH_PITCH));
        const high = first ? row.perSide - 1 : Math.min(row.perSide - 1, Math.ceil((Math.max(openMetres, row.shownOpen) + 6) / TOOTH_PITCH));
        for (let n = low; n <= high; n += 1) {
          seat(row, n, -1, openMetres);
          seat(row, n, 1, openMetres);
        }
        row.shownOpen = openMetres;
        row.mesh.instanceMatrix.clearUpdateRanges();
        row.mesh.instanceMatrix.addUpdateRange(low * 32, (high - low + 1) * 32);
        row.mesh.instanceMatrix.needsUpdate = true;
        if (first) row.mesh.computeBoundingSphere();
      }
    },
  };
}
