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
uniform float frostAmount;
uniform vec3 soilColour, woolColour, canvasColour, satinColour;
varying vec3 vPlace;
varying float vCut;
varying vec2 vSeam;
${NOISE_GLSL}
/** How high the ground stands up in its furrows and rows, in metres: only close enough to matter. */
float groundRelief = 0.0;
float cloudShadow(vec2 p) {
  return smoothstep(0.5, 0.68, rolling(p / 330.0 + vec2(airTime * 0.011, -airTime * 0.004)));
}
vec3 meadowColour(vec2 p, float metres) {
  vec2 uv = (p - countryEdges.xy) / (countryEdges.zw - countryEdges.xy);
  vec3 colour = texture2D(paintedCountry, uv).rgb;
  float near = 1.0 - smoothstep(320.0, 900.0, metres);
  vec4 made = texture2D(furrowMask, uv);
  float furrows = made.r;
  float zigzag = abs(fract(p.y / 26.0) - 0.5) * 26.0;
  float stripe = sin((p.x + zigzag) * 1.047);
  float width = fwidth(p.x + zigzag);
  colour *= 1.0 + furrows * near * 0.13 * stripe * (1.0 - smoothstep(1.2, 3.4, width));
  // The weave of the coat itself: a herringbone broad enough to be seen from the next hill.
  float bones = abs(fract(p.y / 64.0) - 0.5) * 64.0;
  float wide = fwidth(p.x + bones);
  float twill = smoothstep(-0.35, 0.35, sin((p.x + bones) * 0.4833)) * 2.0 - 1.0;
  float weave = furrows * (1.0 - smoothstep(4.0, 9.0, wide)) * (1.0 - smoothstep(900.0, 2600.0, metres));
  colour *= 1.0 + weave * (0.27 + 0.12 * (1.0 - smoothstep(30.0, 120.0, metres))) * twill;
  float tuft = noise2(p * 0.9) * 0.6 + noise2(p * 3.1) * 0.4;
  colour *= mix(1.0, 0.84 + 0.32 * tuft, 1.0 - smoothstep(40.0, 240.0, metres));
  colour *= 0.93 + 0.14 * noise2(p / 23.0);
  if (metres < 170.0) {
    float turn = texelFetch(furrowMask, ivec2(uv * vec2(textureSize(furrowMask, 0))), 0).a * 3.14159265;
    float q = dot(p, vec2(-sin(turn), cos(turn)));
    // Nobody ploughs quite straight.
    q += 0.5 * (noise2(p / 7.0) - 0.5) + 0.22 * (noise2(p / 1.9) - 0.5);
    float dq = max(fwidth(q), length(fwidth(p)) * 0.4);
    float grain = noise2(p * 3.7) * 0.6 + noise2(p * 9.3) * 0.4;
    // Ploughland: ridges a stride apart, with clods along them.
    float ridge = 0.5 + 0.5 * cos(6.2832 * q / 1.25 + 0.9 * (noise2(p * 0.8) - 0.5));
    float ploughed = made.b * (1.0 - smoothstep(0.25, 0.6, dq / 1.25));
    colour *= mix(1.0, (0.5 + 0.72 * ridge) * (0.66 + 0.68 * grain), ploughed);
    // Cut corn: pale rows with the earth showing between them.
    float row = smoothstep(-0.25, 0.55, cos(6.2832 * q / 0.75));
    float cut = made.g * (1.0 - smoothstep(0.14, 0.36, dq / 0.75)) * smoothstep(0.18, 0.45, noise2(p / 5.3 + 7.0));
    vec3 earth = mix(colour * 0.8, soilColour * 1.8, 0.2);
    colour = mix(colour, mix(earth, colour * 1.16, row) * (0.82 + 0.36 * grain), cut * 0.9);
    // Meadow: the finer herringbone of the cloth, worn thin in places, and drifts of clover.
    float meadow = max(0.0, 1.0 - made.g - made.b) * step(0.01, furrows);
    float small = abs(fract(p.y / 5.2) - 0.5) * 5.2;
    float thread = sin((p.x + small) * 4.83) * (1.0 - smoothstep(0.25, 0.65, fwidth(p.x + small) / 1.3));
    colour *= 1.0 + 0.13 * meadow * thread * smoothstep(0.2, 0.6, noise2(p / 9.0));
    float clover = smoothstep(0.58, 0.68, noise2(p / 4.7 + 31.0)) * smoothstep(0.35, 0.5, noise2(p * 2.6)) * meadow * (1.0 - smoothstep(60.0, 160.0, metres));
    colour = mix(colour, colour * vec3(0.66, 0.92, 0.62), clover * 0.75);
    // The belt: creased across, and pricked all over with pores.
    float leather = step(furrows, 0.004) * step(abs(p.y - 80.0), 47.0) * step(abs(p.x), 720.0);
    float creases = smoothstep(0.42, 0.5, noise2(p * vec2(0.55, 0.09) + 3.0)) * (1.0 - smoothstep(0.5, 0.58, noise2(p * vec2(0.55, 0.09) + 3.0)));
    colour *= mix(1.0, (0.84 + 0.3 * noise2(p * vec2(0.3, 1.1))) * (1.0 - 0.34 * creases) * (0.9 + 0.2 * noise2(p * 6.0)), leather);
    float close = 1.0 - smoothstep(20.0, 60.0, metres);
    colour *= mix(1.0, 0.8 + 0.4 * noise2(p * 14.0), close * 0.7);
    groundRelief = ploughed * (ridge * 0.2 + grain * 0.14) + cut * row * 0.07 + close * grain * 0.05;
  }
  float settled = smoothstep(0.62, 0.3, noise2(p / 17.0) * 0.7 + noise2(p / 3.1) * 0.3);
  colour = mix(colour, vec3(0.72, 0.8, 0.95) * (0.86 + 0.14 * twill * weave), frostAmount * (0.35 + 0.6 * settled));
  return colour;
}
/** The Lining is cut in lengths of 24 m, each seam pressed flat and stitched on both sides. */
float liningCloth(vec2 seam) {
  float from = abs(fract(seam.y / 24.0) - 0.5) * 24.0;
  float pressed = 1.0 - 0.55 * (1.0 - smoothstep(0.1, 0.45, from));
  float stitches = (1.0 - smoothstep(0.05, 0.14, abs(from - 1.1))) * step(0.4, fract(seam.x / 1.5));
  float twill = 0.95 + 0.05 * sin((seam.x + seam.y) * 9.0);
  return pressed * twill * (1.0 + 0.9 * stitches) * mix(1.0, 0.5, nightAmount);
}
vec3 cutColour(float cut, vec2 seam) {
  float ragged = cut + 0.025 * (noise2(vec2(seam.y * 0.35, 1.0)) - 0.5);
  float weave = 0.5 + 0.5 * sin(seam.y * 7.0) * sin(ragged * 230.0);
  float dash = step(0.35, fract(seam.y / 2.6));
  vec3 colour = soilColour * (0.8 + 0.5 * noise2(seam * vec2(0.9, 1.6)));
  colour = mix(colour, woolColour * (0.74 + 0.26 * noise2(seam * 1.8) + 0.12 * weave), smoothstep(0.2, 0.23, ragged));
  colour = mix(colour, canvasColour * (0.78 + 0.26 * weave), smoothstep(0.43, 0.455, ragged));
  // Two rows of thread hold the layers together, as they would in any good coat.
  float thread = max(1.0 - smoothstep(0.006, 0.011, abs(ragged - 0.27)), 1.0 - smoothstep(0.006, 0.011, abs(ragged - 0.565)));
  colour = mix(colour, satinColour * 0.8, thread * dash * step(0.24, ragged));
  colour = mix(colour, satinColour * liningCloth(seam), smoothstep(0.6, 0.63, ragged));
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
      frostAmount: air.frost,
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
        if (vCut < -0.35) {
          float dash = step(0.3, fract(vSeam.y / 1.7)) * (1.0 - smoothstep(0.55, 0.62, -vCut)) ;
          ground = mix(vec3(0.045, 0.075, 0.16) * (0.85 + 0.3 * sin(vSeam.y * 11.0)), woolColour, dash * 0.8);
        }
        if (vCut > 0.02) {
          ground = mix(ground, cutColour(vCut, vSeam), smoothstep(0.02, 0.07, vCut));
          satin = smoothstep(0.61, 0.64, vCut);
          ground *= mix(vec3(1.0), vec3(0.42, 0.46, 0.62), nightAmount * (1.0 - satin) * smoothstep(0.1, 0.2, vCut));
        }
        ground *= 1.0 - cloudShade * cloudShadow(vPlace.xz) * (1.0 - nightAmount);
        diffuseColor.rgb = ground;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, mix(0.32, 0.5, nightAmount), satin);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (vFogDepth < 150.0) {
          vec3 alongX = dFdx(-vViewPosition); vec3 alongY = dFdy(-vViewPosition);
          vec3 r1 = cross(alongY, normal); vec3 r2 = cross(normal, alongX);
          float det = dot(alongX, r1);
          vec3 slope = sign(det) * (dFdx(groundRelief) * r1 + dFdy(groundRelief) * r2);
          normal = normalize(abs(det) * normal - slope * (1.0 - smoothstep(70.0, 150.0, vFogDepth)));
        }
        if (satin > 0.0) {
          float fold = cos(vSeam.y * 0.42 + sin(vSeam.x * 0.3) * 1.6 + 2.0 * noise2(vSeam * 0.09)) * 0.22;
          float crease = cos(vSeam.x * 0.62 + sin(vSeam.y * 0.11) * 2.0) * 0.16;
          normal = normalize(normal + satin * (viewMatrix * vec4(crease, 0.0, fold, 0.0)).xyz);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += satin * satinColour * (0.12 + 0.75 * nightAmount) * liningCloth(vSeam) * (0.55 + 0.6 * noise2(vSeam * 0.08));
        // After dark the red light climbs the cut cloth above it, and just reaches the grass on the lip.
        if (vCut > 0.02) totalEmissiveRadiance += (1.0 - satin) * nightAmount * vec3(1.0, 0.16, 0.08) * (0.05 + diffuseColor.rgb) * smoothstep(0.0, 0.62, vCut) * smoothstep(0.0, 0.62, vCut) * 0.75;`);
  };
  material.customProgramCacheKey = () => (ribbon ? 'ribbon' : 'land');
  return material;
}
