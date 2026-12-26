// The 9 buttons as things: a horn disc 26 m across with rain in its four holes, on a stitched leather
// strap. Done up, it bridges the Long Zip. Undone, it lies back on the western side, waiting.
import * as THREE from 'three';
import { BUTTONS, STRAP } from './buttons-bridge-the-gap.js';
import { closedLandHeight } from '../coat/land-height-from-the-coat.js';
import { settle } from '../coat/smooth-maths.js';
import { FINISHES, mergeParts, tint } from '../look/build-shapes.js';

/** Lays a flat shape over the land beside a button. The shape's x runs across the zip and its z along it. */
function layOverTheLand(geometry, b, shift) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const across = p.getX(i) + shift;
    const along = p.getZ(i);
    const x = b.x - b.tz * across + b.tx * along;
    const z = b.z + b.tx * across + b.tz * along;
    p.setXYZ(i, x - b.x, closedLandHeight(x, z) + p.getY(i), z - b.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function strapParts(b, length, shift) {
  const leather = new THREE.BoxGeometry(length, 0.9, STRAP.halfWidth * 2, 20, 1, 4);
  leather.translate(0, STRAP.rise - 0.45, 0);
  const parts = [tint(layOverTheLand(leather, b, shift), 'leather')];
  for (const side of [-1, 1]) {
    for (let n = 0; n < length / 4 - 1; n += 1) {
      const stitch = new THREE.BoxGeometry(2.3, 0.3, 0.55).translate(-length / 2 + 3 + n * 4, STRAP.rise + 0.06, side * (STRAP.halfWidth - 1.3));
      parts.push(tint(layOverTheLand(stitch, b, shift), 'chalk'));
    }
  }
  return parts;
}

function discParts(b, shift) {
  const r = STRAP.buttonRadius;
  const disc = new THREE.LatheGeometry([[0, 1.5], [4, 1.62], [8.4, 1.75], [9.6, 2.2], [11.6, 2.36], [r - 0.3, 2.1], [r, 1.5], [r, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 56);
  const parts = [tint(layOverTheLand(disc, b, shift), '#5b3d28')];
  for (const [x, z] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) {
    const rim = new THREE.TorusGeometry(1.75, 0.34, 8, 22).rotateX(Math.PI / 2).translate(x, 1.74, z);
    const rain = new THREE.CircleGeometry(1.7, 20).rotateX(-Math.PI / 2).translate(x, 1.72, z);
    parts.push(tint(layOverTheLand(rim, b, shift), '#8d6747'), tint(layOverTheLand(rain, b, shift), '#a9cfe0'));
  }
  // Thread through the holes, crossed, as his mother taught him.
  for (const turn of [Math.PI / 4, -Math.PI / 4]) {
    const thread = new THREE.CapsuleGeometry(0.46, 7.6, 4, 8).rotateZ(Math.PI / 2).rotateY(turn).translate(0, 2, 0);
    parts.push(tint(layOverTheLand(thread, b, shift), 'satin'));
  }
  return parts;
}

export function buildStrapsAndButtons() {
  const group = new THREE.Group();
  const all = BUTTONS.map((b) => {
    const make = (parts) => {
      const mesh = new THREE.Mesh(mergeParts(parts), FINISHES.gloss);
      mesh.position.set(b.x, 0, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    const doneUp = make([...strapParts(b, STRAP.halfLength * 2, 0), ...discParts(b, 0)]);
    const undone = make([...strapParts(b, 30, 50), ...discParts(b, 54)]);
    return { b, doneUp, undone, lift: 0 };
  });
  return {
    group,
    /** Shows which are fastened. A strap lifts over the Pull while it goes by. */
    show(coat, dt = 1) {
      for (const one of all) {
        const fastened = coat.buttons[one.b.id];
        one.doneUp.visible = fastened;
        one.undone.visible = !fastened;
        const near = Math.max(0, 1 - Math.abs(coat.openMetres.long + 4 - one.b.s) / 34);
        one.lift = settle(one.lift, near > 0 ? Math.min(1, near * 2.4) * 19 : 0, 5, dt);
        one.doneUp.position.y = one.lift;
      }
    },
  };
}
