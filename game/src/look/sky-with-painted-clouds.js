// The sky dome: a painted gradient, a warm glow round the sun, slow heaped clouds, and stars after dark.
import * as THREE from 'three';
import { HAZE_GLSL, NOISE_GLSL, air } from './haze-between-planes.js';

const vertex = /* glsl */ `
varying vec3 vWay;
void main() {
  vWay = position;
  vec4 at = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0);
  gl_Position = at.xyww;
}`;

const fragment = /* glsl */ `
uniform vec3 skyTop, skyMiddle, skyEdge, sunDirection, sunColour;
uniform float airTime, nightAmount, roseAmount;
varying vec3 vWay;
${HAZE_GLSL}
${NOISE_GLSL}
void main() {
  vec3 way = normalize(vWay);
  float up = max(way.y, 0.0);
  // Three washes laid wet into one another: the glow along the edge, the pale middle and the deep top.
  vec3 colour = mix(mix(skyEdge, skyMiddle, smoothstep(0.0, 0.1, up)), skyTop, smoothstep(0.05, 0.52, up));
  colour = mix(colour, vec3(0.98, 0.42, 0.42), roseAmount * smoothstep(0.012, 0.055, up) * smoothstep(0.14, 0.06, up));
  float toSun = max(dot(way, sunDirection), 0.0);
  colour += sunColour * (0.28 * pow(toSun, 6.0) + 0.5 * pow(toSun, 90.0)) * (1.0 - 0.8 * nightAmount);
  colour += sunColour * smoothstep(0.9994, 0.9997, toSun) * 5.0;

  // Heaped clouds on a high flat ceiling: gold where the sun strikes them, violet underneath, and torn at the edges.
  if (way.y > 0.015) {
    vec2 ceiling = way.xz / (way.y + 0.16);
    vec2 drift = vec2(airTime * 0.0035, airTime * 0.0012);
    vec2 at = ceiling * 1.25 + drift;
    float torn = noise2(ceiling * 15.0 - drift * 5.0) * 0.6 + noise2(ceiling * 31.0) * 0.4;
    float heap = rolling(at) + 0.2 * (rolling(ceiling * 3.6 - drift * 2.0) - 0.5) + 0.07 * (torn - 0.5);
    float body = smoothstep(0.53, 0.62, heap);
    vec2 sunward = normalize(sunDirection.xz) * 0.16;
    float before = rolling(at + sunward) + 0.2 * (rolling((ceiling + sunward * 0.8) * 3.6 - drift * 2.0) - 0.5);
    float edge = clamp((heap - before) * 4.6 + 0.5 - 0.55 * smoothstep(0.6, 0.86, heap), 0.0, 1.0);
    vec3 shade = mix(skyMiddle, vec3(0.5, 0.46, 0.66), 0.42 * (1.0 - nightAmount)) * 0.92;
    vec3 bright = mix(vec3(1.0, 0.985, 0.95), skyEdge, 0.3) * (0.62 + 0.52 * sunColour);
    vec3 cloud = mix(shade, bright, edge);
    cloud += sunColour * pow(toSun, 9.0) * (1.0 - body) * 0.7;
    colour = mix(colour, cloud, body * smoothstep(0.015, 0.085, way.y) * (0.94 - 0.55 * nightAmount));
  }
  if (nightAmount > 0.1) {
    vec2 grid = way.xz / (way.y + 0.35) * 90.0;
    float star = step(0.985, hash21(floor(grid))) * smoothstep(0.35, 0.0, length(fract(grid) - 0.5));
    colour += star * nightAmount * vec3(0.8, 0.86, 1.0) * smoothstep(0.05, 0.3, way.y);
  }
  colour = mix(furthestWater(-way.y, nightAmount), colour, smoothstep(-0.012, 0.03, way.y));
  gl_FragColor = vec4(colour, 1.0);
}`;

export function paintTheSky(scene, renderer) {
  const uniforms = {
    skyTop: { value: new THREE.Color() }, skyMiddle: { value: new THREE.Color() }, skyEdge: { value: new THREE.Color() },
    sunDirection: air.sunDirection, sunColour: air.sunColour, airTime: air.time, nightAmount: air.night, roseAmount: { value: 0 },
    hazeColour: air.hazeColour, hazePerMetre: air.hazePerMetre,
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, side: THREE.BackSide, depthWrite: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), material);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);

  // Brass, satin and water reflect a small copy of this sky, refreshed as the hour moves on.
  const reflections = new THREE.PMREMGenerator(renderer);
  const small = new THREE.Scene();
  const copy = new THREE.Mesh(dome.geometry, material);
  small.add(copy);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2).translate(0, -1.2, 0), new THREE.MeshBasicMaterial({ color: 0x6b6440 }));
  small.add(floor);
  let reflectedHour = -99;
  let held = null;

  return {
    dome,
    setHour(hour, look) {
      uniforms.skyTop.value.copy(look.top);
      uniforms.skyMiddle.value.copy(look.middle);
      uniforms.skyEdge.value.copy(look.edge);
      uniforms.roseAmount.value = look.rose;
      if (Math.abs(hour - reflectedHour) < 0.3) return;
      reflectedHour = hour;
      floor.material.color.copy(look.below);
      const next = reflections.fromScene(small, 0.02, 0.1, 100);
      scene.environment = next.texture;
      scene.environmentIntensity = 0.55;
      held?.dispose();
      held = next;
    },
  };
}
