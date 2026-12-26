// The low autumn sun and what the hour does to it: colour of key, fill, sky and haze through the day.
import * as THREE from 'three';
import { clamp, lerp } from '../coat/smooth-maths.js';
import { air } from './haze-between-planes.js';

export const SUNRISE = 6;
export const SUNSET = 20;

// hour, sun colour, sun strength, sky at the top, sky at the edge, haze, fill from above, fill from below, fill strength, night
const HOURS = [
  [0, '#8fa8ff', 0.9, '#0b1534', '#27406f', '#24375f', '#5c78c4', '#1d2340', 1.15, 1],
  [5.2, '#8fa8ff', 0.8, '#101d44', '#4a5d8c', '#3a4c78', '#5c78c4', '#2a2c44', 1.1, 0.9],
  [6.6, '#ffb27a', 2.3, '#4f7bb8', '#ffd0a0', '#eec0a0', '#93a9da', '#6e5a48', 1.0, 0.08],
  [9, '#ffe3b8', 3.5, '#3f7fc4', '#dfe6e0', '#dcdcd0', '#9dbfe8', '#8a7a52', 1.05, 0],
  [13, '#fff0d6', 3.9, '#3a7cc6', '#d9e6ea', '#d5dcd8', '#a6c6ee', '#90825a', 1.1, 0],
  [16.6, '#ffd08c', 4.7, '#3d86d4', '#c3d8e2', '#e6d8bf', '#8fb3e0', '#94794c', 1.02, 0],
  [18.6, '#ffb469', 3.7, '#3f62a2', '#ffc98c', '#eebd90', '#8a9fd4', '#7c5a44', 0.95, 0.04],
  [20, '#f0906a', 1.6, '#2c4078', '#ea9c84', '#b98a8c', '#7484c0', '#4b3c48', 0.95, 0.4],
  [21.2, '#8fa8ff', 0.85, '#0d183b', '#30487c', '#2a3d68', '#5c78c4', '#1f2544', 1.12, 1],
  [24, '#8fa8ff', 0.9, '#0b1534', '#27406f', '#24375f', '#5c78c4', '#1d2340', 1.15, 1],
].map(([hour, sun, strength, top, edge, haze, above, below, fill, night]) => ({
  hour, sun: new THREE.Color(sun), strength, top: new THREE.Color(top), edge: new THREE.Color(edge), haze: new THREE.Color(haze),
  above: new THREE.Color(above), below: new THREE.Color(below), fill, night,
}));

const mixed = { sun: new THREE.Color(), top: new THREE.Color(), edge: new THREE.Color(), haze: new THREE.Color(), above: new THREE.Color(), below: new THREE.Color() };

/** The look of any moment of the day, blended between the hours above. */
export function lookOfTheHour(hour) {
  let n = 0;
  while (n < HOURS.length - 2 && HOURS[n + 1].hour <= hour) n += 1;
  const a = HOURS[n];
  const b = HOURS[n + 1];
  const t = clamp((hour - a.hour) / (b.hour - a.hour), 0, 1);
  for (const k of ['sun', 'top', 'edge', 'haze', 'above', 'below']) mixed[k].lerpColors(a[k], b[k], t);
  for (const k of ['strength', 'fill', 'night']) mixed[k] = lerp(a[k], b[k], t);
  return mixed;
}

/** Where the key light stands. The sun crosses the south; after dark the moon takes over in the south-east. */
export function directionOfTheLight(hour, out = new THREE.Vector3()) {
  if (hour > SUNRISE - 0.4 && hour < SUNSET + 0.4) {
    const turn = (Math.PI * (hour - SUNRISE)) / (SUNSET - SUNRISE);
    const height = Math.max(0.05, Math.sin((27 * Math.PI) / 180) * Math.sin(turn));
    const flat = Math.sqrt(1 - height * height);
    return out.set(Math.cos(turn) * flat, height, Math.abs(Math.sin(turn)) * flat * 0.94 + 0.05).normalize();
  }
  return out.set(0.5, 0.62, 0.6).normalize();
}

export function hangTheLights(scene) {
  const key = new THREE.DirectionalLight(0xffffff, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.55;
  const fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  scene.add(key, key.target, fill);
  let reach = 0;

  return {
    key,
    fill,
    /** Moves the lights to suit the hour and keeps the shadow map around whoever is being watched. */
    setHour(hour, focus, shadowReach = 230) {
      const look = lookOfTheHour(hour);
      directionOfTheLight(hour, air.sunDirection.value);
      key.color.copy(look.sun);
      key.intensity = look.strength;
      fill.color.copy(look.above);
      fill.groundColor.copy(look.below);
      fill.intensity = look.fill * 1.25;
      air.sunColour.value.copy(look.sun).multiplyScalar(look.strength / 4);
      air.night.value = look.night;
      if (reach !== shadowReach) {
        reach = shadowReach;
        Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 2600 });
        key.shadow.camera.updateProjectionMatrix();
      }
      const texel = (reach * 2) / 2048;
      const snap = (v) => Math.round(v / (texel * 8)) * texel * 8;
      key.target.position.set(snap(focus.x), snap(focus.y), snap(focus.z));
      key.position.copy(key.target.position).addScaledVector(air.sunDirection.value, 1300);
      return look;
    },
  };
}
