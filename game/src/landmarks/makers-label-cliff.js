// The Maker's Label: a white cloth cliff 104 m wide, stitched to the collar, with the washing instructions.
import * as THREE from 'three';
import { BOLD, SERIF, paintedSurface, writeLines } from '../look/painted-signs.js';
import { setOnTheLand } from './set-on-the-land.js';

const WIDE = 104;
const TALL = 54;

function printTheLabel() {
  return paintedSurface(1536, 800, (b, w, h) => {
    b.fillStyle = '#fbf6ea';
    b.fillRect(0, 0, w, h);
    b.strokeStyle = '#2c211a';
    b.lineWidth = 9;
    b.setLineDash([42, 22]);
    b.strokeRect(30, 30, w - 60, h - 60);
    b.setLineDash([]);
    writeLines(b, ['GREATCOAT'], w / 2, 190, 0, SERIF(230), '#2c211a');
    writeLines(b, ['100% COUNTRY'], w / 2, 372, 0, BOLD(96), '#2b56b5');
    writeLines(b, ['DO NOT BOIL', 'DO NOT WRING', 'KEEP WARM'], w / 2, 492, 98, BOLD(88), '#2c211a');
    // Care marks: a tub, an iron, a circle.
    b.lineWidth = 11;
    b.strokeRect(110, 520, 150, 110);
    b.beginPath();
    b.moveTo(110, 540); b.quadraticCurveTo(148, 575, 185, 540); b.quadraticCurveTo(222, 505, 260, 540);
    b.moveTo(1270, 640); b.lineTo(1300, 540); b.lineTo(1410, 540); b.lineTo(1430, 640); b.closePath();
    b.stroke();
  });
}

export const raiseTheMakersLabel = () => setOnTheLand('label', { turn: -0.2 }, (b, solid, group) => {
  const cloth = new THREE.PlaneGeometry(WIDE, TALL, 40, 14);
  const p = cloth.attributes.position;
  const bow = (x, y) => Math.cos((x / WIDE) * Math.PI) * -3.4 + Math.sin(x * 0.16) * 0.8 * (0.6 - y / TALL);
  for (let i = 0; i < p.count; i += 1) p.setZ(i, bow(p.getX(i), p.getY(i)));
  cloth.computeVertexNormals();
  const label = new THREE.Mesh(cloth, printTheLabel());
  label.position.y = TALL / 2 + 1;
  label.castShadow = true;
  label.receiveShadow = true;
  group.add(label);
  // The rock it hangs on, and the four great stitches that hold it.
  for (let n = 0; n < 9; n += 1) {
    const x = -WIDE / 2 + (n + 0.5) * (WIDE / 9);
    b.box(WIDE / 9 + 2.4, TALL + 4 + (n % 3) * 3, 15 + (n % 2) * 4, n % 2 ? '#a3937c' : '#94846e', { at: [x, TALL / 2 - 4, -13 - (n % 2)], turned: [0, (n % 3 - 1) * 0.07, 0] });
    b.ball(8, 'snow', { at: [x, TALL - 1 + (n % 3) * 1.6, -13], size: [1.05, 0.42, 1.1], sides: 14 });
  }
  for (const x of [-1, 1]) for (const y of [8, TALL - 5]) b.rope([[x * (WIDE / 2 - 3), y - 3, 3], [x * (WIDE / 2 + 1), y, 5], [x * (WIDE / 2 + 5), y + 3, -4]], 0.9, '#2c211a', { sides: 8 });
  solid.block(0, -12, WIDE / 2 + 1, 10.4, -8, TALL + 1);
});
