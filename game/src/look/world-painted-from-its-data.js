// One painting of the whole country, made once from the coat, its height, fields and roads. The land
// wears it as a texture and the paper map prints the same canvas, so the map cannot disagree.
import * as THREE from 'three';
import { EDGES, bodyDistance, metresInsideTheCoat, regionOfTheCoatAt } from '../coat/the-country-is-a-coat.js';
import { ROADS } from '../routes/roads-cut-by-open-zips.js';
import { LAKES, POCKETS, closedLandHeight, slopeOfTheLand } from '../coat/land-height-from-the-coat.js';
import { rollingNoise, valueNoise } from '../coat/the-grain-of-the-cloth.js';
import { fieldAt, furrowStep } from './fields-and-hedges.js';
import { between } from '../coat/smooth-maths.js';
import { PAINT } from './palette.js';

export const PICTURE = { width: 2048, height: Math.round((2048 * (EDGES.maxZ - EDGES.minZ)) / (EDGES.maxX - EDGES.minX)) };
export const pixelsPerMetre = PICTURE.width / (EDGES.maxX - EDGES.minX);
export const toPicture = (x, z) => [(x - EDGES.minX) * pixelsPerMetre, (z - EDGES.minZ) * pixelsPerMetre];

const rgb = Object.fromEntries(Object.entries(PAINT).map(([k, v]) => [k, [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))]));
const blend = (into, colour, t) => {
  for (let k = 0; k < 3; k += 1) into[k] += (colour[k] - into[k]) * t;
};

/** Colour of the ground. Returns how strongly its furrows show, and whether it is cut corn or bare soil. */
function groundColour(x, z, out, made) {
  const inside = metresInsideTheCoat(x, z);
  const region = regionOfTheCoatAt(x, z);
  const mottle = rollingNoise(x / 46, z / 46, 2);
  const field = fieldAt(x, z, region);
  let furrows = 0;
  made.fill(0);
  if (field) {
    made[0] = field.crop === 'stubble' ? 255 : 0;
    made[1] = field.crop === 'plough' ? 255 : 0;
    made[2] = furrowStep(field.furrows);
    out.set(rgb[field.crop]);
    for (let k = 0; k < 3; k += 1) out[k] *= field.shade;
    furrows = ['stubble', 'tweed', 'plough', 'russet'].includes(field.crop) ? 1 : 0.62;
    if (field.toEdge < 5) blend(out, rgb.deepGrass, 0.55 * (1 - field.toEdge / 5));
    if (region === 'hem') blend(out, rgb.sand, 0.75 * (1 - between(26, 62, inside)));
    if (region === 'skirts' && valueNoise(x / 31, z / 31) > 0.74) blend(out, rgb.stubble, 0.45);
  } else if (region === 'collar') {
    out.set(rgb.deepGrass);
    const snow = between(46, 74, closedLandHeight(x, z) + 26 * (mottle - 0.5));
    blend(out, rgb.snow, snow);
  } else if (region === 'belt') {
    out.set(rgb.paleGrass);
  } else if (region === 'right-sleeve') {
    out.set(rgb.moor);
    blend(out, rgb.heather, between(0.28, 0.5, rollingNoise(x / 120, z / 120, 2)) * 0.95);
  } else {
    out.set(rgb.paleGrass);
    blend(out, rgb.sand, between(0.4, 0.75, mottle) * 0.7);
  }
  blend(out, rgb.deepGrass, (mottle - 0.5) * (region === 'collar' ? 0 : 0.35) + 0.04);
  const waist = Math.abs(z - 80);
  if (bodyDistance(x, z) < 0 && waist < 47) {
    out.set(rgb.leather);
    blend(out, rgb.tweed, mottle * 0.5);
    // Where feet and wheels have gone for years the leather is rubbed pale.
    blend(out, rgb.stubble, 0.3 * (1 - between(4, 20, waist)) * (0.5 + mottle * 0.5));
    furrows = 0;
    if (waist > 34 && waist < 38 && Math.floor(x / 11) % 2 === 0) out.set(rgb.chalk);
  }
  const slope = slopeOfTheLand(x, z);
  blend(out, rgb.rock, between(0.62, 1.05, slope) * 0.8);
  if (slope > 0.5) furrows = 0;
  blend(out, rgb.sand, (1 - between(10, 26, inside)) * (slope < 0.6 ? 1 : 0.35));
  for (const l of LAKES) {
    const away = Math.hypot(x - l.x, z - l.z) - l.radius;
    // Turf runs down to the water, with only a narrow beach: from the air a wide one looks like a bare disc.
    if (away > 0 && away < l.radius * 0.6) blend(out, region === 'right-sleeve' ? rgb.heather : rgb.paleGrass, 0.75 * (1 - away / (l.radius * 0.6)));
    if (away < 4) blend(out, away < 0 ? rgb.sea : rgb.sand, 0.85);
  }
  return furrows;
}

function strokeLine(brush, points, width, colour, dash = []) {
  brush.strokeStyle = colour;
  brush.lineWidth = width * pixelsPerMetre;
  brush.setLineDash(dash.map((d) => d * pixelsPerMetre));
  brush.beginPath();
  points.forEach(([x, z], n) => brush[n ? 'lineTo' : 'moveTo'](...toPicture(x, z)));
  brush.stroke();
}

/** Stone-white stitches sewn round the edge of the garment, 34 m in from the sea. */
function sewTheEdge(brush) {
  brush.fillStyle = PAINT.chalk;
  const step = 24;
  for (let z = EDGES.minZ; z < EDGES.maxZ; z += step) {
    for (let x = EDGES.minX; x < EDGES.maxX; x += step) {
      let px = x;
      let pz = z;
      const d = metresInsideTheCoat(px, pz) - 34;
      if (Math.abs(d) > step * 0.75) continue;
      const gx = (metresInsideTheCoat(px + 6, pz) - metresInsideTheCoat(px - 6, pz)) / 12;
      const gz = (metresInsideTheCoat(px, pz + 6) - metresInsideTheCoat(px, pz - 6)) / 12;
      const g = Math.hypot(gx, gz) || 1;
      px -= (d * gx) / (g * g);
      pz -= (d * gz) / (g * g);
      const key = Math.round((px * gz - pz * gx) / g / 24);
      if (key % 2) continue;
      brush.save();
      brush.translate(...toPicture(px, pz));
      brush.rotate(Math.atan2(gx, -gz) + Math.PI);
      brush.globalAlpha = 0.5;
      brush.fillRect(-7 * pixelsPerMetre, -1.6 * pixelsPerMetre, 14 * pixelsPerMetre, 3.2 * pixelsPerMetre);
      brush.restore();
    }
  }
}

function sewThePockets(brush) {
  for (const p of POCKETS) {
    const r = p.radius * 1.12;
    strokeLine(brush, [[p.x - r, p.z - r * 0.72], [p.x - r, p.z + r * 0.7], [p.x - r * 0.7, p.z + r], [p.x + r * 0.7, p.z + r], [p.x + r, p.z + r * 0.7], [p.x + r, p.z - r * 0.72]], 3.4, PAINT.chalk, [15, 9]);
  }
  strokeLine(brush, [[-486, -760], [-560, -520], [-612, -250]], 3.4, PAINT.chalk, [15, 9]);
  strokeLine(brush, [[486, -760], [570, -520], [620, -250]], 3.4, PAINT.chalk, [15, 9]);
}

/** Paints the country. Returns the canvas, its texture, and a small mask: furrow strength, cut corn, bare soil, and the lie of the rows. */
export function paintTheCountry() {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE.width;
  canvas.height = PICTURE.height;
  const brush = canvas.getContext('2d', { willReadFrequently: false });
  const image = brush.createImageData(PICTURE.width, PICTURE.height);
  const maskWidth = PICTURE.width / 2;
  const maskHeight = Math.floor(PICTURE.height / 2);
  const mask = new Uint8Array(maskWidth * maskHeight * 4);
  const colour = new Float32Array(3);
  const made = [0, 0, 0];
  const sea = rgb.sand;
  for (let j = 0; j < PICTURE.height; j += 1) {
    const z = EDGES.minZ + (j + 0.5) / pixelsPerMetre;
    for (let i = 0; i < PICTURE.width; i += 1) {
      const x = EDGES.minX + (i + 0.5) / pixelsPerMetre;
      const at = (j * PICTURE.width + i) * 4;
      let furrows = 0;
      if (closedLandHeight(x, z) < -3.2) colour.set(sea);
      else furrows = groundColour(x, z, colour, made);
      image.data[at] = colour[0];
      image.data[at + 1] = colour[1];
      image.data[at + 2] = colour[2];
      image.data[at + 3] = 255;
      if (!(i & 1) && !(j & 1) && j >> 1 < maskHeight) {
        const m = ((j >> 1) * maskWidth + (i >> 1)) * 4;
        mask[m] = furrows * 255;
        mask[m + 1] = made[0];
        mask[m + 2] = made[1];
        mask[m + 3] = made[2];
      }
    }
  }
  brush.putImageData(image, 0, 0);
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  sewTheEdge(brush);
  sewThePockets(brush);
  for (const road of ROADS) {
    if (road.kind === 'tape') strokeLine(brush, road.walk, 13, '#c9b27a');
    else strokeLine(brush, road.walk, 5.6, '#c9bb92');
  }
  brush.setLineDash([]);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  texture.anisotropy = 8;
  const furrowMask = new THREE.DataTexture(mask, maskWidth, maskHeight);
  furrowMask.magFilter = THREE.LinearFilter;
  furrowMask.minFilter = THREE.LinearFilter;
  furrowMask.needsUpdate = true;
  return { canvas, texture, furrowMask };
}
