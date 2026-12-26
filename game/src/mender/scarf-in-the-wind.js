// The two ends of Dorrie's yellow scarf. They hang down her back when she stands still, and stream out behind
// her as soon as anything carries her: how far depends on how fast she is going and on his breath.
import * as THREE from 'three';
import { clamp } from '../coat/smooth-maths.js';
import { paint } from '../look/palette.js';

const PIECES = 12;
const ENDS = [{ x: 0.1, long: 1.15, wide: 0.19, late: 0 }, { x: -0.03, long: 0.85, wide: 0.17, late: 1.9 }];

export class ScarfInTheWind {
  constructor() {
    const points = ENDS.length * (PIECES + 1) * 2;
    this.shape = new Float32Array(points * 3);
    const colour = new Float32Array(points * 3);
    const index = [];
    ENDS.forEach((_, e) => {
      const first = e * (PIECES + 1) * 2;
      for (let n = 0; n <= PIECES; n += 1) {
        // Knitted in bands, with a darker one near the end.
        const dye = paint(n >= PIECES - 2 && n < PIECES ? '#c98a17' : n % 4 === 3 ? '#fff0c4' : '#f5c22e');
        dye.toArray(colour, (first + n * 2) * 3);
        dye.toArray(colour, (first + n * 2 + 1) * 3);
        const i = first + n * 2;
        if (n < PIECES) index.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.shape, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(points * 3), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  /** `speed` in metres a second. The scarf is worn, so all of this is measured from her own back. */
  blow(speed, clock) {
    const wind = clamp(0.1 + speed / 13, 0.1, 1);
    ENDS.forEach((end, e) => {
      let [x, y, z] = [end.x, 0.6, -0.17];
      for (let n = 0; n <= PIECES; n += 1) {
        const t = n / PIECES;
        const ripple = clock * (3 + wind * 9) - t * 7 + end.late;
        const at = (e * (PIECES + 1) + n) * 6;
        const wide = end.wide * (0.7 + 0.3 * Math.min(1, t * 4)) * 0.5;
        const twist = Math.sin(ripple * 0.7) * 0.8 * wind * t;
        this.shape.set([x - Math.cos(twist) * wide, y + Math.sin(twist) * wide, z, x + Math.cos(twist) * wide, y - Math.sin(twist) * wide, z], at);
        const step = end.long / PIECES;
        const lift = 1.5 * (1 - wind) + 0.12 + Math.sin(ripple) * 0.55 * wind * (0.3 + t);
        z -= Math.cos(lift) * step;
        y -= Math.sin(lift) * step;
        x += Math.sin(ripple * 0.8 + 1) * 0.35 * wind * t * step + (e ? -0.1 : 0.16) * step;
      }
    });
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}
