// The low autumn sun and what the hour does to it: colour of key, fill, sky and haze through the day.
import * as THREE from 'three';
import { clamp, lerp } from '../coat/smooth-maths.js';
import { air } from './haze-between-planes.js';

export const SUNRISE = 6;
export const SUNSET = 20;

// hour, sun colour, sun strength, sky at the top, sky at the edge, haze, fill from above, fill from below, fill strength, night, sky half way up, and how much rose lies over the gold along the edge
const HOURS = [
  [0, '#a9bfff', 1.9, '#0b1534', '#27406f', '#24375f', '#5c78c4', '#1d2340', 1.15, 1, '#152450'],
  [5.2, '#a9bfff', 1.6, '#101d44', '#4a5d8c', '#3a4c78', '#5c78c4', '#2a2c44', 1.1, 0.9, '#28396a'],
  [6.6, '#ffb27a', 2.3, '#4f7bb8', '#ffd0a0', '#eec0a0', '#93a9da', '#6e5a48', 1.0, 0.08, '#b9a7c4'],
  [9, '#ffe3b8', 3.5, '#3577c8', '#f2ead6', '#dfe0d8', '#9dbfe8', '#8a7a52', 1.05, 0, '#8fbfe4'],
  [13, '#fff0d6', 3.9, '#2f74c8', '#e2eef2', '#d6e2e6', '#a6c6ee', '#90825a', 1.1, 0, '#86b8e2'],
  [16.6, '#ffd08c', 4.7, '#2c74cf', '#ffd6a0', '#f0d0b8', '#8fb3e0', '#94794c', 1.02, 0, '#86bdea'],
  [17.4, '#ffc67c', 4.5, '#2867c4', '#ffdcb0', '#f6bf92', '#92b2e4', '#8c6d4a', 1.02, 0, '#8dbcec', 0.85],
  [18.6, '#ffb469', 4.0, '#3f69b8', '#ffc58c', '#f1b48c', '#94aedd', '#7c5a44', 0.95, 0.04, '#b3a6cf', 0.6],
  [20, '#d99a94', 1.6, '#2c4078', '#ea9c84', '#b98a8c', '#7484c0', '#4b3c48', 0.95, 0.4, '#8a5f8f'],
  [21.2, '#a9bfff', 1.9, '#0d183b', '#30487c', '#2a3d68', '#5c78c4', '#1f2544', 1.12, 1, '#1a2a58'],
  [24, '#a9bfff', 1.9, '#0b1534', '#27406f', '#24375f', '#5c78c4', '#1d2340', 1.15, 1, '#152450'],
].map(([hour, sun, strength, top, edge, haze, above, below, fill, night, middle, rose = 0]) => ({
  rose, hour, sun: new THREE.Color(sun), strength, top: new THREE.Color(top), edge: new THREE.Color(edge), haze: new THREE.Color(haze),
  middle: new THREE.Color(middle), above: new THREE.Color(above), below: new THREE.Color(below), fill, night,
}));

const mixed = { sun: new THREE.Color(), middle: new THREE.Color(), top: new THREE.Color(), edge: new THREE.Color(), haze: new THREE.Color(), above: new THREE.Color(), below: new THREE.Color() };

/** The look of any moment of the day, blended between the hours above. */
export function lookOfTheHour(hour) {
  let n = 0;
  while (n < HOURS.length - 2 && HOURS[n + 1].hour <= hour) n += 1;
  const a = HOURS[n];
  const b = HOURS[n + 1];
  const t = clamp((hour - a.hour) / (b.hour - a.hour), 0, 1);
  for (const k of ['sun', 'top', 'middle', 'edge', 'haze', 'above', 'below']) mixed[k].lerpColors(a[k], b[k], t);
  for (const k of ['strength', 'fill', 'night', 'rose']) mixed[k] = lerp(a[k], b[k], t);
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
