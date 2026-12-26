// The Pocket Watch: 76 m of brass and enamel, half sunk in a field, leaning back. It shows the true hour of
// the game, and its hands are how most of the Chest knows when to have tea.
import * as THREE from 'three';
import { brassSurface, surface } from '../look/palette.js';
import { SERIF, paintedSurface } from '../look/painted-signs.js';
import { setOnTheLand } from './set-on-the-land.js';

const R = 38;

function enamelFace() {
  return paintedSurface(1024, 1024, (b) => {
    b.fillStyle = '#fbf4e2';
    b.fillRect(0, 0, 1024, 1024);
    b.translate(512, 512);
    b.strokeStyle = '#2c211a';
    b.lineWidth = 7;
    b.beginPath();
    b.arc(0, 0, 488, 0, Math.PI * 2);
    b.stroke();
    for (let n = 0; n < 60; n += 1) {
      b.save();
      b.rotate((n / 60) * Math.PI * 2);
      b.fillStyle = '#2c211a';
      const big = n % 5 === 0;
      b.fillRect(big ? -7 : -2.5, -482, big ? 14 : 5, big ? 48 : 26);
      b.restore();
    }
    b.fillStyle = '#2c211a';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.font = SERIF(118);
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((numeral, n) => {
      const a = (n / 12) * Math.PI * 2;
      b.fillText(numeral, Math.sin(a) * 352, -Math.cos(a) * 352);
    });
    b.font = SERIF(44);
    b.fillText('STILL GOING', 0, -150);
  }, { rough: 0.3 });
}

function hand(length, width) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.4, -length * 0.2);
  s.lineTo(width * 0.4, -length * 0.2);
  s.lineTo(width * 0.5, length * 0.62);
  s.lineTo(width * 1.5, length * 0.72);
  s.lineTo(0, length);
  s.lineTo(-width * 1.5, length * 0.72);
  s.lineTo(-width * 0.5, length * 0.62);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false });
  const mesh = new THREE.Mesh(g, surface('#1f2f55', { rough: 0.4, metal: 0.3 }));
  mesh.castShadow = true;
  return mesh;
}

export const raiseThePocketWatch = () => setOnTheLand('watch', { turn: 0.5 }, (b, solid, group) => {
  const lean = new THREE.Group();
  lean.position.y = 19;
  lean.rotation.x = -0.3;
  const brass = brassSurface(0.26);
  const casing = new THREE.Mesh(new THREE.LatheGeometry([[0, -7], [22, -6.4], [35, -3.4], [R + 1.4, 0.4], [R + 2, 2.6], [R + 0.6, 4.6], [R - 2.4, 4.9], [R - 3.4, 3.5], [R - 3.6, 2.4]].map(([r, y]) => new THREE.Vector2(r, y)), 80).rotateX(Math.PI / 2), brass);
  const face = new THREE.Mesh(new THREE.CircleGeometry(R - 3.2, 72), enamelFace());
  face.position.z = 2.5;
  face.receiveShadow = true;
  casing.castShadow = true;
  casing.receiveShadow = true;
  const hours = hand(19, 1.5);
  const minutes = hand(29, 1.05);
  hours.position.z = 3.1;
  minutes.position.z = 3.8;
  const boss = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 12), brass);
  boss.position.z = 4.1;
  // Winding crown and the bow that a chain would go through.
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 6, 28), brass);
  crown.position.set(0, R + 6, 0.5);
  const bow = new THREE.Mesh(new THREE.TorusGeometry(8, 1.35, 14, 44), brass);
  bow.position.set(0, R + 14, 0.5);
  crown.castShadow = true;
  bow.castShadow = true;
  lean.add(casing, face, hours, minutes, boss, crown, bow);
  group.add(lean);

  // Banked earth where it went in, and a ladder for the man who polishes it.
  for (let n = 0; n < 13; n += 1) {
    const a = -1.45 + (n / 12) * 2.9;
    b.ball(6 + (n % 3) * 1.6, n % 2 ? '#7d9a4c' : '#6f8c45', { at: [Math.sin(a) * 33, -2.6, Math.cos(a) * 7 + 2], size: [1.3, 0.62, 1], sides: 12 });
  }
  solid.block(0, -4, 31, 6, -12, 44);
  solid.block(0, 1, 36, 4, -12, 22);
  return ({ hour }) => {
    hours.rotation.z = (-hour / 12) * Math.PI * 2;
    minutes.rotation.z = -(hour % 1) * Math.PI * 2;
  };
});
