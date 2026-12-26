// The Boiled Sweet: an amber dome 34 m tall in a twist of waxed paper. At sunset it holds the light.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { TAU } from '../coat/smooth-maths.js';
import { paint } from '../look/palette.js';

export const unwrapTheBoiledSweet = () => setOnTheLand('sweet', { turn: 0.7 }, (b, solid, group) => {
  const shape = new THREE.SphereGeometry(1, 64, 40);
  const p = shape.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const amber = paint('amber');
  const deep = paint('#c9661a');
  const mixed = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const swirl = Math.sin(Math.atan2(z, x) * 6 + y * 5);
    p.setXYZ(i, x * 25 * (1 + swirl * 0.018), y * 19, z * 25 * (1 + swirl * 0.018));
    mixed.lerpColors(amber, deep, 0.5 + 0.5 * swirl).toArray(colours, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  shape.computeVertexNormals();
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.6, emissive: paint('#ff8a1e'), emissiveIntensity: 0.1 });
  const sweet = new THREE.Mesh(shape, glass);
  sweet.position.y = 14;
  sweet.castShadow = true;
  sweet.receiveShadow = true;
  group.add(sweet);
  // The twists of paper at either end.
  for (const s of [-1, 1]) {
    for (let n = 0; n < 12; n += 1) {
      const a = (n / 12) * TAU;
      const fold = new THREE.Shape();
      fold.moveTo(0, -0.8);
      fold.lineTo(19, -5.4);
      fold.lineTo(17, 0);
      fold.lineTo(20, 5.2);
      fold.lineTo(0, 0.8);
      b.slab(fold, 0.24, n % 2 ? '#fbf3df' : '#e9d5a4', { at: [s * 23, 12, 0], turned: [a, s > 0 ? 0.28 : Math.PI - 0.28, 0], curve: 2 });
    }
    solid.block(s * 34, 0, 9, 7, -4, 20);
  }
  solid.dome(0, 0, 25, 33);
  return ({ hour, night }) => {
    const sunset = Math.max(0, 1 - Math.abs(hour - 19.2) / 2.2);
    glass.emissiveIntensity = 0.08 + 0.75 * sunset + 0.22 * night;
  };
});
