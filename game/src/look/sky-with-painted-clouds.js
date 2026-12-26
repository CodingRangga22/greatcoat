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
uniform vec3 skyTop, skyEdge, sunDirection, sunColour;
uniform float airTime, nightAmount;
varying vec3 vWay;
${HAZE_GLSL}
${NOISE_GLSL}
void main() {
  vec3 way = normalize(vWay);
  float up = max(way.y, 0.0);
  vec3 colour = mix(skyEdge, skyTop, pow(smoothstep(0.0, 0.62, up), 0.62));
  float toSun = max(dot(way, sunDirection), 0.0);
  colour += sunColour * (0.28 * pow(toSun, 6.0) + 0.5 * pow(toSun, 90.0)) * (1.0 - 0.8 * nightAmount);
  colour += sunColour * smoothstep(0.9994, 0.9997, toSun) * 5.0;

  // Two layers of cloud laid on a high flat ceiling, lit on the side that faces the sun.
  if (way.y > 0.015) {
    vec2 ceiling = way.xz / (way.y + 0.16);
    vec2 drift = vec2(airTime * 0.0035, airTime * 0.0012);
    float heap = rolling(ceiling * 1.25 + drift);
    float lump = rolling(ceiling * 3.6 - drift * 2.0);
    float body = smoothstep(0.52, 0.72, heap + 0.2 * (lump - 0.5));
    float lit = rolling(ceiling * 1.25 + drift + sunDirection.xz * 0.11);
    float edge = clamp((heap - lit) * 5.0 + 0.62, 0.0, 1.0);
    vec3 shade = mix(skyTop, skyEdge, 0.62) * 0.94;
    vec3 bright = mix(skyEdge, vec3(1.0), 0.55) * (0.75 + 0.42 * sunColour);
    vec3 cloud = mix(shade, bright, edge);
    colour = mix(colour, cloud, body * smoothstep(0.015, 0.16, way.y) * (0.86 - 0.5 * nightAmount));
  }
  if (nightAmount > 0.1) {
    vec2 grid = way.xz / (way.y + 0.35) * 90.0;
    float star = step(0.985, hash21(floor(grid))) * smoothstep(0.35, 0.0, length(fract(grid) - 0.5));
    colour += star * nightAmount * vec3(0.8, 0.86, 1.0) * smoothstep(0.05, 0.3, way.y);
  }
  colour = mix(hazeColour, colour, smoothstep(-0.01, 0.13, way.y) * 0.75 + 0.25 * smoothstep(0.0, 0.03, way.y));
  gl_FragColor = vec4(colour, 1.0);
}`;

export function paintTheSky(scene, renderer) {
  const uniforms = {
    skyTop: { value: new THREE.Color() }, skyEdge: { value: new THREE.Color() },
    sunDirection: air.sunDirection, sunColour: air.sunColour, airTime: air.time, nightAmount: air.night,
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
      uniforms.skyEdge.value.copy(look.edge);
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
