// The surface of the country: the painting laid over the land, herringbone furrows in the crops, drifting
// cloud shadows, and the cut layers of an open zip from turf down to red satin.
import * as THREE from 'three';
import { EDGES } from '../coat/the-country-is-a-coat.js';
import { NOISE_GLSL, air } from './haze-between-planes.js';
import { paint } from './palette.js';

const SURFACE_GLSL = /* glsl */ `
uniform sampler2D paintedCountry;
uniform sampler2D furrowMask;
uniform vec4 countryEdges;
uniform float airTime;
uniform float cloudShade;
uniform float nightAmount;
uniform vec3 soilColour, woolColour, canvasColour, satinColour;
varying vec3 vPlace;
varying float vCut;
varying vec2 vSeam;
${NOISE_GLSL}
float cloudShadow(vec2 p) {
  return smoothstep(0.5, 0.68, rolling(p / 330.0 + vec2(airTime * 0.011, -airTime * 0.004)));
}
vec3 meadowColour(vec2 p, float metres) {
  vec2 uv = (p - countryEdges.xy) / (countryEdges.zw - countryEdges.xy);
  vec3 colour = texture2D(paintedCountry, uv).rgb;
  float near = 1.0 - smoothstep(320.0, 900.0, metres);
  float furrows = texture2D(furrowMask, uv).r;
  float zigzag = abs(fract(p.y / 26.0) - 0.5) * 26.0;
  float stripe = sin((p.x + zigzag) * 1.047);
  float width = fwidth(p.x + zigzag);
  colour *= 1.0 + furrows * near * 0.17 * stripe * (1.0 - smoothstep(1.2, 3.4, width));
  float tuft = noise2(p * 0.9) * 0.6 + noise2(p * 3.1) * 0.4;
  colour *= mix(1.0, 0.84 + 0.32 * tuft, 1.0 - smoothstep(40.0, 240.0, metres));
  colour *= 0.93 + 0.14 * noise2(p / 23.0);
  return colour;
}
vec3 cutColour(float cut, vec2 seam) {
  float ragged = cut + 0.025 * (noise2(vec2(seam.y * 0.35, 1.0)) - 0.5);
  vec3 colour = soilColour * (0.8 + 0.5 * noise2(seam * vec2(0.9, 1.6)));
  colour = mix(colour, woolColour * (0.82 + 0.3 * noise2(seam * 1.8)), smoothstep(0.2, 0.23, ragged));
  colour = mix(colour, canvasColour * (0.9 + 0.1 * sin(seam.y * 4.0)), smoothstep(0.43, 0.455, ragged));
  colour = mix(colour, satinColour, smoothstep(0.6, 0.63, ragged));
  return colour;
}`;

/** The land and the ribbons share one material recipe, so the join between them cannot be seen. */
export function landMaterial(painting, { ribbon = false } = {}) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0, envMapIntensity: 0.55 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      paintedCountry: { value: painting.texture },
      furrowMask: { value: painting.furrowMask },
      countryEdges: { value: new THREE.Vector4(EDGES.minX, EDGES.minZ, EDGES.maxX, EDGES.maxZ) },
      airTime: air.time,
      cloudShade: air.cloudShade,
      nightAmount: air.night,
      soilColour: { value: paint('soil') },
      woolColour: { value: paint('wool') },
      canvasColour: { value: paint('canvas') },
      satinColour: { value: paint('satin') },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace; varying float vCut; varying vec2 vSeam;
        ${ribbon ? 'attribute float cut;' : ''} attribute vec2 seam;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vPlace = position; vSeam = seam; vCut = ${ribbon ? 'cut' : '0.0'};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SURFACE_GLSL}`)
      .replace('#include <map_fragment>', `
        float metres = vFogDepth;
        ${ribbon ? '' : 'if (abs(vSeam.x) < 29.2 && vSeam.y > 0.0) discard;'}
        vec3 ground = meadowColour(vPlace.xz, metres);
        float satin = 0.0;
        if (vCut > 0.02) {
          ground = mix(ground, cutColour(vCut, vSeam), smoothstep(0.02, 0.07, vCut));
          satin = smoothstep(0.61, 0.64, vCut);
        }
        ground *= 1.0 - cloudShade * cloudShadow(vPlace.xz) * (1.0 - nightAmount);
        diffuseColor.rgb = ground;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.3, satin);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (satin > 0.0) {
          float fold = cos(vSeam.y * 0.42 + sin(vSeam.x * 0.3) * 1.6 + 2.0 * noise2(vSeam * 0.09)) * 0.22;
          float crease = cos(vSeam.x * 0.62 + sin(vSeam.y * 0.11) * 2.0) * 0.16;
          normal = normalize(normal + satin * (viewMatrix * vec4(crease, 0.0, fold, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += satin * satinColour * (0.07 + 0.95 * nightAmount) * (0.65 + 0.35 * noise2(vSeam * 0.08));`);
  };
  material.customProgramCacheKey = () => (ribbon ? 'ribbon' : 'land');
  return material;
}
