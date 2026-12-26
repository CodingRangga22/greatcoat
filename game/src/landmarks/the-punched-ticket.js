// The Ticket: a railway ticket 92 m long, stuck in the ground on its edge and punched twice. The wind
// whistles through the holes, low note first.
import * as THREE from 'three';
import { setOnTheLand } from './set-on-the-land.js';
import { BOLD, SERIF, paintedSurface, writeLines } from '../look/painted-signs.js';

const WIDE = 92;
const TALL = 46;
const PUNCHED = [[-30, 30, 5.4], [31, 17, 4.6]];

const printed = () => paintedSurface(1472, 736, (b, w, h) => {
  b.fillStyle = '#efc98a';
  b.fillRect(0, 0, w, h);
  b.fillStyle = '#2f7a78';
  b.fillRect(0, 0, w, 118);
  b.fillRect(0, h - 70, w, 70);
  writeLines(b, ['SLEEPER SERVICE'], w / 2, 62, 0, BOLD(84), '#fbf3df');
  writeLines(b, ['ONE WAY'], w / 2, 260, 0, SERIF(190), '#2c211a');
  writeLines(b, ['CUFF to COLLAR'], w / 2, 420, 0, BOLD(92), '#2c211a');
  writeLines(b, ['No. 0072   NOT TRANSFERABLE'], w / 2, 560, 0, BOLD(56), '#5a4230');
  b.strokeStyle = '#2c211a';
  b.lineWidth = 5;
  b.setLineDash([4, 18]);
  b.lineCap = 'round';
  b.beginPath();
  b.moveTo(1240, 118);
  b.lineTo(1240, h - 70);
  b.stroke();
});

export const standTheTicketUp = () => setOnTheLand('ticket', { turn: 0.55, y: 38 }, (b, solid, group) => {
  const card = new THREE.Shape();
  const nick = 4;
  card.moveTo(-WIDE / 2, -12);
  card.lineTo(WIDE / 2, -12);
  card.lineTo(WIDE / 2, TALL - nick);
  card.absarc(WIDE / 2, TALL, nick, -Math.PI / 2, -Math.PI, true);
  card.lineTo(-WIDE / 2 + nick, TALL);
  card.absarc(-WIDE / 2, TALL, nick, 0, -Math.PI / 2, true);
  card.closePath();
  for (const [x, y, r] of PUNCHED) card.holes.push(new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true));
  const board = new THREE.ExtrudeGeometry(card, { depth: 1.5, bevelEnabled: false, curveSegments: 20 });
  const uv = board.attributes.uv;
  const p = board.attributes.position;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, p.getX(i) / WIDE + 0.5, p.getY(i) / TALL);
  const mesh = new THREE.Mesh(board, printed());
  mesh.position.z = -0.75;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  // Stones and turf wedged against its foot.
  for (let n = 0; n < 10; n += 1) b.ball(3.4 + (n % 3), n % 2 ? '#9a8a74' : '#7d9a4c', { at: [-42 + n * 9.4, solid.ground(-42 + n * 9.4, n % 2 ? 4 : -4) + 0.6, n % 2 ? 4 : -4], size: [1.4, 0.7, 1], sides: 9 });
  solid.block(0, 0, WIDE / 2, 1, -30, TALL);
});
