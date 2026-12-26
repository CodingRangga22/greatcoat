// The Handkerchief: a spotted cotton square, 5 m across, bellied out by the wind and held by its corners.
import * as THREE from 'three';
import { paint } from '../look/palette.js';
import { Workbench } from '../look/build-shapes.js';

const SIZE = 5.4;
const CELLS = 18;

export function buildTheHandkerchief() {
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, CELLS, CELLS).rotateX(-Math.PI / 2);
  const p = geometry.attributes.position;
  const flat = p.array.slice();
  const colours = new Float32Array(p.count * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  const cloth = new THREE.MeshStandardMaterial({ color: paint('#fff3d8'), side: THREE.DoubleSide, roughness: 0.8 });
  // Spots and a hem line are drawn by the shader, so they stay crisp at any size.
  cloth.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWeave;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeave = uv;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWeave;').replace('#include <map_fragment>', `
      vec2 cell = fract(vWeave * 6.0 + vec2(floor(mod(vWeave.y * 6.0, 2.0)) * 0.5, 0.0)) - 0.5;
      float edge = max(abs(vWeave.x - 0.5), abs(vWeave.y - 0.5));
      float spot = smoothstep(0.24, 0.21, length(cell)) * step(edge, 0.41);
      vec3 blue = vec3(0.03, 0.13, 0.47);
      diffuseColor.rgb = mix(diffuseColor.rgb, blue, max(spot, step(0.44, edge) * step(edge, 0.475)));`);
  };
  const sheet = new THREE.Mesh(geometry, cloth);
  sheet.castShadow = true;
  const lines = new Workbench();
  const corner = SIZE * 0.44;
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) lines.rope([[x * 0.3, -2.25, 0.05], [x * corner * 0.7, -1.2, z * corner * 0.55], [x * corner, -0.28, z * corner]], 0.022, 'satin', { steps: 10, sides: 5 });
  const group = new THREE.Group();
  group.name = 'The Handkerchief';
  group.add(sheet, lines.finish());
  return {
    group,
    /** Bellies the cloth. `open` runs from 0 to 1. */
    billow(open, clock, lift) {
      for (let i = 0; i < p.count; i += 1) {
        const x = flat[i * 3];
        const z = flat[i * 3 + 2];
        const u = (x / SIZE) * 2;
        const v = (z / SIZE) * 2;
        const belly = (1 - u * u) * (1 - v * v);
        const flutter = 0.07 * Math.sin(clock * 11 + x * 2.1 + z * 1.3) * (1 - belly);
        p.setXYZ(i, x * (0.25 + 0.72 * open), belly * (0.8 + lift * 0.05) * open + flutter - (u * u + v * v) * 0.14, z * (0.25 + 0.72 * open));
      }
      p.needsUpdate = true;
      geometry.computeVertexNormals();
    },
  };
}
