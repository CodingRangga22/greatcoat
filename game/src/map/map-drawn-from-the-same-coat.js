// The map is a tailor's paper pattern, printed from the very canvas that the land wears and cut to the same
// distance field. Zips, stitches, buttons, roads, shut lanes, towns and routes are drawn from the live state on top.
import { EDGES, metresInsideTheCoat } from '../coat/the-country-is-a-coat.js';
import { LANDMARKS } from '../landmarks/24-landmarks.js';
import { ZIPS, placeAlongZip } from '../zips/12-zips.js';
import { BUTTONS } from '../zips/buttons-bridge-the-gap.js';
import { openedPaths } from '../notice/noticing-opens-the-map.js';
import { TOWNS } from '../towns/8-towns-one-in-each-region.js';
import { ROADS } from '../routes/roads-cut-by-open-zips.js';
import { drawLandmark } from './little-picture-of-each-landmark.js';

const PATTERN_WIDTH = 1100;
export const PATTERN_SCALE = PATTERN_WIDTH / (EDGES.maxX - EDGES.minX);
const PATTERN_HEIGHT = Math.round(PATTERN_SCALE * (EDGES.maxZ - EDGES.minZ));

/** Prints the pattern once: tissue paper, the painted country inside the coat, a cutting line round it. */
export function printThePattern(paintedCanvas) {
  const canvas = document.createElement('canvas');
  canvas.width = PATTERN_WIDTH;
  canvas.height = PATTERN_HEIGHT;
  const b = canvas.getContext('2d');
  b.drawImage(paintedCanvas, 0, 0, PATTERN_WIDTH, PATTERN_HEIGHT);
  b.fillStyle = 'rgba(244, 233, 206, 0.2)';
  b.fillRect(0, 0, PATTERN_WIDTH, PATTERN_HEIGHT);
  const image = b.getImageData(0, 0, PATTERN_WIDTH, PATTERN_HEIGHT);
  const px = image.data;
  for (let j = 0; j < PATTERN_HEIGHT; j += 1) {
    for (let i = 0; i < PATTERN_WIDTH; i += 1) {
      const inside = metresInsideTheCoat(EDGES.minX + (i + 0.5) / PATTERN_SCALE, EDGES.minZ + (j + 0.5) / PATTERN_SCALE);
      if (inside > 9) continue;
      const at = (j * PATTERN_WIDTH + i) * 4;
      if (inside > -4) { px[at] = 44; px[at + 1] = 33; px[at + 2] = 26; continue; }
      // Outside the coat the tissue is bare, with faint waves near the edge where the sea is.
      const wave = inside > -120 && Math.abs(inside % 34) < 4 ? 1 : 0;
      px[at] = wave ? 150 : 240;
      px[at + 1] = wave ? 190 : 228;
      px[at + 2] = wave ? 196 : 200;
      px[at + 3] = 255;
    }
  }
  b.putImageData(image, 0, 0);
  // The tailor's grid, every 500 m, and the seams where the sleeves are set in.
  b.strokeStyle = 'rgba(44, 33, 26, 0.13)';
  b.lineWidth = 1;
  for (let m = -1500; m <= 1500; m += 500) {
    b.beginPath();
    b.moveTo((m - EDGES.minX) * PATTERN_SCALE, 0);
    b.lineTo((m - EDGES.minX) * PATTERN_SCALE, PATTERN_HEIGHT);
    b.moveTo(0, (m - EDGES.minZ) * PATTERN_SCALE);
    b.lineTo(PATTERN_WIDTH, (m - EDGES.minZ) * PATTERN_SCALE);
    b.stroke();
  }
  return canvas;
}

/** Draws one piece of the pattern. `view` says which world place is at which point, and how big a metre is. */
export function drawTheMap(b, pattern, state, ways, view) {
  const { width, height, x, z, scale, bold = 1, names = [], icons = true, pins = false } = view;
  const at = (wx, wz) => [width / 2 + (wx - x) * scale, height / 2 + (wz - z) * scale];
  b.fillStyle = '#f0e4c8';
  b.fillRect(0, 0, width, height);
  const [left, top] = at(EDGES.minX, EDGES.minZ);
  b.drawImage(pattern, left, top, (EDGES.maxX - EDGES.minX) * scale, (EDGES.maxZ - EDGES.minZ) * scale);

  const line = (points, colour, thick, dash = []) => {
    b.strokeStyle = colour;
    b.lineWidth = thick;
    b.setLineDash(dash);
    b.lineJoin = 'round';
    b.lineCap = dash.length ? 'butt' : 'round';
    b.beginPath();
    points.forEach(([px, pz], n) => b[n ? 'lineTo' : 'moveTo'](...at(px, pz)));
    b.stroke();
    b.setLineDash([]);
  };

  for (const road of ROADS) {
    const shut = state.shutRoads.includes(road.id);
    if (road.kind === 'tape') { line(road.walk, '#7a6448', 3.4 * bold); line(road.walk, '#cdb58a', 2 * bold); } else line(road.walk, shut ? '#8a7a68' : '#efe3c6', 1.5 * bold, shut ? [3, 4] : []);
  }
  for (const { thing, landmark } of openedPaths(state)) line([[thing.x, thing.z], landmark.stop], '#fffaf0', 1.6 * bold, [2 * bold, 3 * bold]);

  for (const zip of ZIPS) {
    const open = state.coat.openMetres[zip.id];
    const shape = [];
    for (let s = 0; s <= zip.length; s += 20) { const p = placeAlongZip(zip, s); shape.push([p.x, p.z]); }
    line(shape, '#2c211a', 4.6 * bold);
    line(shape, '#e0ad4c', 2.6 * bold, [2.2 * bold, 1.8 * bold]);
    if (open > 4) {
      const part = [];
      for (let s = 0; s <= open; s += 10) { const p = placeAlongZip(zip, s); part.push([p.x, p.z]); }
      line(part, '#2c211a', 9 * bold);
      line(part, '#d42a42', 6.4 * bold);
    }
    const fate = state.coat.sewn[zip.id];
    if (fate) sewOnTheMap(b, at, zip, fate, bold);
    const p = placeAlongZip(zip, open);
    const [px, pz] = at(p.x, p.z);
    b.fillStyle = '#2c211a';
    b.fillRect(px - 4.4 * bold, pz - 4.4 * bold, 8.8 * bold, 8.8 * bold);
    b.fillStyle = '#e8b64c';
    b.fillRect(px - 3 * bold, pz - 3 * bold, 6 * bold, 6 * bold);
  }

  for (const button of BUTTONS) {
    const [px, pz] = at(button.x, button.z);
    const on = state.coat.buttons[button.id];
    const dot = (ox, oz, r, colour) => { b.fillStyle = colour; b.beginPath(); b.arc(px + ox, pz + oz, r, 0, 7); b.fill(); };
    if (on) dot(0, 0, 6 * bold, '#4a3425');
    b.strokeStyle = '#4a3425';
    b.lineWidth = 1.6 * bold;
    b.beginPath();
    b.arc(px, pz, 6 * bold, 0, 7);
    b.stroke();
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dot(ox * 2 * bold, oz * 2 * bold, 1.1 * bold, on ? '#f1e8d6' : '#4a3425');
  }

  // The three ways, the chosen one last, so that it lies on top.
  const inOrder = [...ways].sort((p, q) => (p.way === state.chosenWay ? 1 : 0) - (q.way === state.chosenWay ? 1 : 0));
  const walks = new Map(inOrder.map((way) => {
    const shift = ((way.number - 2) * 5.2 * bold) / scale;
    return [way, way.legs.flatMap((l) => [[l.ax + shift, l.az + shift * 0.4], [l.bx + shift, l.bz + shift * 0.4]])];
  }));
  for (const way of inOrder) {
    line(walks.get(way), '#2c211a', (way.way === state.chosenWay ? 9.4 : 7.6) * bold);
    line(walks.get(way), way.colour, (way.way === state.chosenWay ? 6 : 4.6) * bold);
  }

  if (icons) for (const l of LANDMARKS) drawLandmark(b, l.id, ...at(l.x, l.z), 21 * bold, state.visited.includes(l.id));
  if (icons) for (const town of TOWNS) flyAPennant(b, at(...town.green), state.joined.includes(town.id), bold);
  if (pins) for (const way of inOrder) stickAPin(b, at(...standsAlone(way, inOrder)), way, 10.5 * bold);
  for (const hole of state.holes) {
    if (hole.sewn) continue;
    const [px, pz] = at(hole.x, hole.z);
    b.fillStyle = '#120b08';
    b.beginPath();
    b.arc(px, pz, 3.6 * bold, 0, 7);
    b.fill();
  }
  if (state.goal) {
    const [px, pz] = at(state.goal.x, state.goal.z);
    b.strokeStyle = '#2c211a';
    b.lineWidth = 2.6 * bold;
    b.beginPath();
    b.moveTo(px, pz);
    b.lineTo(px + 5 * bold, pz - 16 * bold);
    b.stroke();
    b.fillStyle = '#2b56b5';
    b.beginPath();
    b.arc(px + 5 * bold, pz - 18 * bold, 5.4 * bold, 0, 7);
    b.fill();
    b.stroke();
  }
  for (const { text, wx, wz, size } of names) {
    const [px, pz] = at(wx, wz);
    b.font = `400 ${size}px 'Young Serif', serif`;
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.lineWidth = size * 0.24;
    b.strokeStyle = '#fbf3df';
    b.strokeText(text, px, pz);
    b.fillStyle = '#2c211a';
    b.fillText(text, px, pz);
  }
  drawSomeone(b, at(state.cart.x, state.cart.z), null, '#c98f4e', 4.4 * bold);
  drawSomeone(b, at(state.mender.x, state.mender.z), state.mender.facing, '#2b56b5', 7.4 * bold);
}

/** Red crosses over a seam that is shut for good; red bars across both edges of one that is open for good. */
function sewOnTheMap(b, at, zip, fate, bold) {
  const scale = Math.hypot(at(1, 0)[0] - at(0, 0)[0], 0);
  const apart = (fate === 'shut' ? 13 : 8) * bold;
  const reach = (fate === 'shut' ? 5.5 : 7.5) * bold;
  for (let s = apart / scale / 2; s < zip.length; s += apart / scale) {
    const p = placeAlongZip(zip, s);
    const [px, pz] = at(p.x, p.z);
    const strokes = fate === 'shut' ? [[p.tx - p.tz, p.tz + p.tx], [p.tx + p.tz, p.tz - p.tx]] : [[-p.tz, p.tx]];
    for (const [colour, thick] of fate === 'shut' ? [['#fff7e6', 5.4], ['#c8232c', 3]] : [['#fff7e6', 1.5]]) {
      b.strokeStyle = colour;
      b.lineWidth = thick * bold;
      b.lineCap = 'round';
      for (const [dx, dz] of strokes) {
        b.beginPath();
        b.moveTo(px - dx * reach * 0.8, pz - dz * reach * 0.8);
        b.lineTo(px + dx * reach * 0.8, pz + dz * reach * 0.8);
        b.stroke();
      }
    }
  }
}

/** A joined town flies a yellow pennant from a lit house. One that is cut off is a dark house with a cross on it. */
function flyAPennant(b, [px, pz], joined, bold) {
  const u = 5.4 * bold;
  const shape = (points, colour) => {
    b.beginPath();
    points.forEach(([x, z], n) => b[n ? 'lineTo' : 'moveTo'](px + x * u, pz + z * u));
    b.closePath();
    b.lineWidth = 1.5 * bold;
    b.lineJoin = 'round';
    b.strokeStyle = '#2c211a';
    b.fillStyle = colour;
    b.fill();
    b.stroke();
  };
  if (joined) shape([[0.15, -4.4], [3.1, -3.5], [0.15, -2.6]], '#f5c22e');
  shape([[-0.1, -4.6], [0.15, -4.6], [0.15, -1], [-0.1, -1]], '#2c211a');
  shape([[-1.6, 1.4], [-1.6, -0.5], [0, -1.9], [1.6, -0.5], [1.6, 1.4]], joined ? '#fff7e6' : '#4a4550');
  shape([[-0.5, 1.4], [-0.5, 0.1], [0.5, 0.1], [0.5, 1.4]], joined ? '#f5c22e' : '#1b1822');
  if (joined) return;
  b.strokeStyle = '#fff7e6';
  b.lineWidth = 2 * bold;
  for (const s of [-1, 1]) {
    b.beginPath();
    b.moveTo(px - 1.5 * u * s, pz - 1.5 * u);
    b.lineTo(px + 1.5 * u * s, pz + 1.3 * u);
    b.stroke();
  }
}

/** The place on a way that is furthest from both of the others: that is where its number goes. */
function standsAlone(way, all) {
  const steps = (w) => w.legs.flatMap((l) => { const n = Math.max(1, Math.round(Math.hypot(l.bx - l.ax, l.bz - l.az) / 60)); return Array.from({ length: n }, (_, k) => [l.ax + ((l.bx - l.ax) * k) / n, l.az + ((l.bz - l.az) * k) / n]); });
  const others = all.filter((w) => w !== way).flatMap(steps);
  let best = { room: -1, place: [way.legs[0].ax, way.legs[0].az] };
  for (const [x, z] of steps(way)) {
    if (z > 1050) continue; // the prices lie over the hem
    const room = Math.min(...others.map(([ox, oz]) => Math.hypot(ox - x, oz - z))) - 0.6 * Math.max(0, 260 - Math.min(...LANDMARKS.map((l) => Math.hypot(l.x - x, l.z - z))));
    if (room > best.room) best = { room, place: [x, z] };
  }
  return best.place;
}

/** A numbered pin head in the colour of its way. */
function stickAPin(b, [px, pz], way, r) {
  b.fillStyle = '#2c211a';
  b.beginPath();
  b.arc(px, pz, r + 2.6, 0, 7);
  b.fill();
  b.fillStyle = way.colour;
  b.beginPath();
  b.arc(px, pz, r, 0, 7);
  b.fill();
  b.fillStyle = way.number === 2 ? '#fff7e6' : '#2c211a';
  b.font = `800 ${r * 1.6}px 'Bricolage'`;
  b.textAlign = 'center';
  b.textBaseline = 'middle';
  b.fillText(String(way.number), px, pz + r * 0.1);
}

/** A round token, with a nose in the direction that it faces. */
function drawSomeone(b, [px, pz], facing, colour, r) {
  b.fillStyle = '#fff7e6';
  b.beginPath();
  b.arc(px, pz, r + 2.4, 0, 7);
  b.fill();
  if (facing !== null) {
    b.fillStyle = '#2c211a';
    b.save();
    b.translate(px, pz);
    b.rotate(-facing);
    b.beginPath();
    b.moveTo(0, r * 2.3);
    b.lineTo(-r * 0.9, r * 0.5);
    b.lineTo(r * 0.9, r * 0.5);
    b.fill();
    b.restore();
  }
  b.fillStyle = colour;
  b.beginPath();
  b.arc(px, pz, r, 0, 7);
  b.fill();
}
