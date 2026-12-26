// Distance as a painter does it: every far plane loses some of its own colour to warm air, but never all
// of it. At 1,500 m a hill still keeps about 55 in every 100 of its colour.
import * as THREE from 'three';

/** Values every hand-written shader shares: the hour, the sun and the air. */
export const air = {
  time: { value: 0 },
  sunDirection: { value: new THREE.Vector3(-0.6, 0.31, 0.74) },
  sunColour: { value: new THREE.Color('#ffd9a0') },
  hazeColour: { value: new THREE.Color('#f3d9b1') },
  hazePerMetre: { value: 0.0004 },
  night: { value: 0 },
  /** How white the turf is: he shivers, and the frost settles. */
  frost: { value: 0 },
  cloudShade: { value: 0.34 },
};

THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  float hazeAmount = min(0.8, 1.0 - exp(-fogDensity * max(0.0, vFogDepth - 40.0)));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hazeAmount);
#endif`;

export const HAZE_GLSL = /* glsl */ `
uniform vec3 hazeColour;
uniform float hazePerMetre;
/** The furthest water, looking this far below the horizon: blue near to, and the colour of the air where they meet. */
vec3 furthestWater(float below, float night) {
  return mix(hazeColour, vec3(0.07, 0.36, 0.55) * mix(1.0, 0.16, night), smoothstep(0.0, 0.12, below));
}
vec3 throughTheHaze(vec3 colour, float metres) {
  return mix(colour, hazeColour, min(0.8, 1.0 - exp(-hazePerMetre * max(0.0, metres - 40.0))));
}`;

export const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float rolling(vec2 p) { return 0.55 * noise2(p) + 0.3 * noise2(p * 2.1 + 7.0) + 0.15 * noise2(p * 4.3 - 3.0); }`;

/** Adds air to a scene. The sky controller changes these values with the hour. */
export function hangTheHaze(scene) {
  scene.fog = new THREE.FogExp2(0xf3d9b1, air.hazePerMetre.value);
  return function thicken(colour, perMetre) {
    air.hazeColour.value.copy(colour);
    air.hazePerMetre.value = perMetre;
    scene.fog.color.copy(colour);
    scene.fog.density = perMetre;
  };
}
