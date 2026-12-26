// Every 40 s a cloud leaves the Sleeper's nose, lit by the same sun as the fields, and drifts away to one
// side in the sun. It is the out-breath that lifts a handkerchief, so watching it tells you when to jump.
import * as THREE from 'three';
import { BREATH_SECONDS } from './he-breathes-and-the-land-rises.js';
import { NOSTRILS } from '../landmarks/sleeping-face-on-the-horizon.js';
import { air } from '../look/haze-between-planes.js';

const PUFFS = 34;

export function breatheOutACloud() {
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  const seed = new Float32Array(PUFFS * 4);
  for (let n = 0; n < PUFFS; n += 1) {
    const r = (k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5; return v - Math.floor(v); };
    seed.set([0.27 + (n / PUFFS) * 0.4, r(1) * 2 - 1, r(2) * 2 - 1, 0.65 + r(3) * 0.7], n * 4);
  }
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { breath: { value: 0 }, nose: { value: NOSTRILS }, sunColour: air.sunColour, sunDirection: air.sunDirection, nightAmount: air.night },
    vertexShader: `attribute vec4 seed; uniform float breath; uniform vec3 nose; varying vec2 vAt; varying float vAge; varying float vSeed;
      void main() {
        float age = fract(breath - seed.x) * ${(BREATH_SECONDS / 26).toFixed(3)};
        vAge = age; vAt = position.xy * 2.0; vSeed = seed.w;
        float spread = 5.0 + age * 74.0;
        // One long wisp from the side of his nose, carried off on the air and clear of the moustache.
        vec3 at = nose + vec3(-52.0 - 610.0 * age + seed.y * spread, 4.0 + 30.0 * sin(age * 4.4) + 70.0 * age * age + seed.z * spread * 0.42, 40.0 + age * 150.0 + seed.z * 20.0);
        vec4 seen = viewMatrix * vec4(at, 1.0);
        seen.xy += position.xy * (20.0 + age * 104.0) * seed.w * vec2(1.35, 0.8);
        gl_Position = projectionMatrix * seen;
        if (age > 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `uniform vec3 sunColour; uniform vec3 sunDirection; uniform float nightAmount; varying vec2 vAt; varying float vAge; varying float vSeed;
      void main() {
        float lump = 0.13 * sin(vAt.x * 5.0 + vSeed * 30.0) * sin(vAt.y * 4.4 + vSeed * 17.0);
        float r = length(vAt) + lump;
        if (r > 1.0) discard;
        float lit = clamp(0.56 + 0.55 * (vAt.y * 0.75 + vAt.x * sign(sunDirection.x) * 0.6), 0.0, 1.0);
        vec3 c = mix(vec3(0.6, 0.64, 0.79), vec3(1.1, 1.02, 0.9) * (0.35 + 0.72 * sunColour), lit);
        float body = 1.0 - smoothstep(0.35, 1.0, r);
        gl_FragColor = vec4(c, body * 0.34 * smoothstep(0.02, 0.2, vAge) * (1.0 - smoothstep(0.45, 1.0, vAge)));
      }`,
  });
  const cloud = new THREE.Mesh(g, material);
  cloud.frustumCulled = false;
  cloud.renderOrder = 1;
  return {
    cloud,
    show(breathClock) { material.uniforms.breath.value = (breathClock / BREATH_SECONDS) % 1; },
  };
}
