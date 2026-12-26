// On the map every landmark is a small picture of itself. Each is drawn in a box 20 wide and 20 tall with its
// foot at (0, 8), first as a thick dark outline and then in colour, so that it can be read at a glance.
import { PAINT } from '../look/palette.js';

const INK = '#2c211a';
const { brass: BRASS, satin: RED, tape: YELLOW, cobalt: BLUE, silver: SILVER } = PAINT;
const CREAM = '#fff7e6';
const TEAL = '#3f8f8a';
const GREEN = '#5f8f3e';

/** Every picture is a list of shapes: [colour, path] to fill, or [colour, path, thickness] to stroke. */
const box = (colour, x, y, w, h) => [colour, (b) => b.rect(x, y, w, h)];
const ball = (colour, x, y, r, squash = 1) => [colour, (b) => b.ellipse(x, y, r, r * squash, 0, 0, 7)];
const cut = (colour, ...points) => [colour, (b) => { points.forEach(([x, y], n) => b[n ? 'lineTo' : 'moveTo'](x, y)); b.closePath(); }];
const line = (colour, thick, ...points) => [colour, (b) => points.forEach(([x, y], n) => b[n ? 'lineTo' : 'moveTo'](x, y)), thick];
const hoop = (colour, thick, x, y, r) => [colour, (b) => b.arc(x, y, r, 0, 7), thick];

const house = (x, y, roof) => [box(CREAM, x - 3, y - 4, 6, 5), cut(roof, [x - 4, y - 4], [x, y - 8.5], [x + 4, y - 4])];
const fir = (x, y, tall) => [cut('#3d6a4a', [x - 3.4, y], [x, y - tall], [x + 3.4, y])];

const PICTURES = {
  chin: [ball('#df9a70', 0, 0, 8), cut(CREAM, [-9, 1], [-3, -2.5], [0, 0], [3, -2.5], [9, 1], [3, 5], [0, 2.5], [-3, 5]), ball(YELLOW, 0, -7, 8, 0.32)],
  tower: [ball('#8a6242', 0, -1, 9.4), ball(INK, -3, -4, 1.7), ball(INK, 3, -4, 1.7), ball(INK, -3, 2, 1.7), ball(INK, 3, 2, 1.7)],
  label: [box(CREAM, -9, -6, 18, 13), line(RED, 1.6, [-6, -2.5], [6, -2.5]), line(INK, 1.3, [-6, 1], [6, 1]), line(INK, 1.3, [-6, 4], [2, 4])],
  pines: [...fir(-5, 7, 12), ...fir(5, 7, 12), ...fir(0, 8, 17)],
  beacon: [box(BRASS, -2.2, -2, 4.4, 9), box(BRASS, -7, 5, 14, 3), ball('#ffe08a', 0, -5, 5)],
  watch: [ball(BRASS, 0, 0, 9), hoop(BRASS, 2, 0, -10, 2.4), ball(CREAM, 0, 0, 6.6), line(INK, 1.6, [0, -4.6], [0, 0], [3.4, 2])],
  town: [...house(-5.4, 3, RED), ...house(5.4, 3, TEAL), ...house(0, 7, BLUE)],
  ticket: [cut(YELLOW, [-8, -7], [5, -9], [8, 6], [-5, 8]), ball(INK, 2, -3, 1.6), ball(INK, -1, 4, 1.6)],
  mill: [box(CREAM, -5, -5, 10, 10), box('#c98f4e', -8, -8, 16, 3.4), box('#c98f4e', -8, 4.4, 16, 3.4), line('#b99a6b', 1.2, [-5, -2], [5, -1], [-5, 1.4], [5, 2.4])],
  pincushion: [ball(RED, 0, 3, 9, 0.62), line(SILVER, 1.4, [-4, 0], [-7, -8]), line(SILVER, 1.4, [0, -1], [0, -9]), line(SILVER, 1.4, [4, 0], [7, -7]), ball(BLUE, -7, -8, 2), ball(YELLOW, 0, -9, 2), ball(CREAM, 7, -7, 2)],
  toll: [box(YELLOW, -9, -1.4, 18, 4), box(CREAM, -7, -8, 6, 14), line(INK, 1, [2, -1], [2, 1.4], [5, 1.4], [5, -1])],
  buckle: [hoop(BRASS, 4, 0, -0.5, 7.2), line(BRASS, 2.8, [0, -7], [0, 8])],
  'safety-pin': [line(SILVER, 2.2, [-8, 4], [8, 4]), line(SILVER, 2.2, [-8, 4], [6, -7]), hoop(SILVER, 2, -8, 4, 2), ball(SILVER, 8, 3, 3)],
  market: [box(CREAM, -8, -1, 16, 8), cut(TEAL, [-10, -1], [-7, -8], [-2, -8], [-3, -1]), cut(CREAM, [-3, -1], [-2, -8], [2, -8], [3, -1]), cut(TEAL, [3, -1], [2, -8], [7, -8], [10, -1])],
  sweet: [cut('#f3a04a', [-5, 0], [-10, -5], [-10, 5]), cut('#f3a04a', [5, 0], [10, -5], [10, 5]), ball('#ec7a2f', 0, 0, 6), line(CREAM, 1.6, [-2.6, -3.4], [1, -4.4])],
  'moth-lake': [ball(CREAM, 0, 0, 10, 0.76), ball('#3f9fae', 0, 0, 7.6, 0.72), cut(CREAM, [0, -4], [0, 1.4], [4, 1.4]), line(INK, 1, [-3, 2.4], [4, 2.4])],
  sunflowers: [line(GREEN, 2, [0, 0], [0, 9]), ball(YELLOW, 0, -3, 7), ball('#6b452a', 0, -3, 3.4)],
  falls: [cut('#c8a873', [-9, -7], [9, -7], [9, 7], [-9, 7]), box('#7fd0dc', -4, -7, 7, 14), line(CREAM, 1.2, [-1.6, -6], [-1.6, 6]), line(RED, 2, [6, -9], [6, 7])],
  thimble: [cut(SILVER, [-6.4, 7], [-4.6, -5], [0, -8], [4.6, -5], [6.4, 7]), line('#7f8a92', 1.3, [-4, -1], [4, -1]), line('#7f8a92', 1.3, [-4.8, 3], [4.8, 3]), ball('#ffe08a', 0, -9, 2)],
  scissors: [line(SILVER, 3, [-5, 2], [7, -9]), line(SILVER, 3, [5, 2], [-7, -9]), hoop(BLUE, 2.4, -5, 5, 3), hoop(BLUE, 2.4, 5, 5, 3)],
  elbow: [ball('#96582c', 0, 0, 9.4, 0.74), hoop(CREAM, 1, 0, 0, 5.4)],
  key: [hoop(BRASS, 2.8, -5, 0, 3.8), line(BRASS, 2.6, [-1, 0], [9, 0]), line(BRASS, 2.2, [5, 0], [5, 4.6]), line(BRASS, 2.2, [8.4, 0], [8.4, 4.6])],
  harbour: [cut(BLUE, [-9, 3], [9, 3], [6, 8], [-6, 8]), line('#8a6238', 1.6, [0, 3], [0, -10]), cut(CREAM, [1, -9], [8, 1], [1, 1])],
  orchard: [box('#6b4c35', -1.4, 1, 2.8, 7), ball(GREEN, 0, -3, 7.4), ball(RED, -3, -3, 1.6), ball(RED, 3, -5, 1.6), ball(RED, 2, 0.6, 1.6)],
};

const picture = (b, shapes, outline) => {
  for (const [colour, path, thick] of shapes) {
    b.beginPath();
    path(b);
    if (thick) {
      b.strokeStyle = outline ? INK : colour;
      b.lineWidth = thick + (outline ? 3.6 : 0);
      b.stroke();
    } else if (outline) {
      b.strokeStyle = INK;
      b.lineWidth = 3.6;
      b.stroke();
    } else {
      b.fillStyle = colour;
      b.fill();
    }
  }
};

/** Draws one landmark with its middle at a point, `size` wide. Those that have been visited are underlined. */
export function drawLandmark(b, id, x, y, size, visited) {
  b.save();
  b.translate(x, y);
  b.scale(size / 20, size / 20);
  b.lineJoin = 'round';
  b.lineCap = 'round';
  picture(b, PICTURES[id], true);
  picture(b, PICTURES[id], false);
  if (visited) {
    // A stitch of blue under the places where you have been.
    b.strokeStyle = INK;
    b.lineWidth = 4;
    b.beginPath();
    b.moveTo(-6, 12);
    b.lineTo(6, 12);
    b.stroke();
    b.strokeStyle = BLUE;
    b.lineWidth = 2;
    b.stroke();
  }
  b.restore();
}
