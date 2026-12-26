// One cabbage, as round as a cushion: a pale heart, folded in four close leaves, in a skirt of six broad ones that
// arch out and droop to the soil. The shading is that of a ball, so that no leaf shows a hard edge.
import * as THREE from 'three';
import { mergeParts, tint } from './build-shapes.js';

/** How a leaf runs from the heart outwards: metres out, metres up, and half its width there. */
const SKIRT = { leaves: 6, turn: 0, runs: [[0.3, 0.66, 0.2], [0.8, 0.6, 0.5], [1.12, 0.06, 0.34]], blade: '#5b9a5c', rib: '#b9d58c' };
const CLOSE = { leaves: 4, turn: 0.4, runs: [[0.1, 1.02, 0.12], [0.5, 0.86, 0.42], [0.62, 0.34, 0.36]], blade: '#86bb62', rib: '#dbe9a6' };

function ringOfLeaves({ leaves, turn, runs, blade, rib }) {
  const position = [];
  const normal = [];
  const color = [];
  const index = [];
  const [green, pale] = [new THREE.Color(blade), new THREE.Color(rib)];
  const out = new THREE.Vector3();
  for (let n = 0; n < leaves; n += 1) {
    const at = turn + (n / leaves) * Math.PI * 2;
    const [c, s] = [Math.cos(at), Math.sin(at)];
    const first = position.length / 3;
    for (const [away, up, half] of runs) {
      for (const side of [-1, 0, 1]) {
        // The middle rib stands a little proud, and both edges droop, as a leaf's do.
        const [x, y, z] = [away * c - side * half * s, Math.max(0, up - Math.abs(side) * 0.1), away * s + side * half * c];
        position.push(x, y, z);
        out.set(x - side * s * 0.35, y + 0.35, z + side * c * 0.35).normalize();
        normal.push(out.x, out.y, out.z);
        (side ? green : pale).toArray(color, color.length);
      }
    }
    for (const row of [0, 3]) for (const col of [0, 1]) {
      const a = first + row + col;
      index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  }
  const ring = new THREE.BufferGeometry();
  ring.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  ring.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  ring.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  ring.setIndex(index);
  return ring;
}

export function cabbageShape() {
  const heart = tint(new THREE.SphereGeometry(0.5, 7, 3, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 0.55, 0), '#d3e594');
  return mergeParts([heart, ringOfLeaves(CLOSE), ringOfLeaves(SKIRT)]);
}
