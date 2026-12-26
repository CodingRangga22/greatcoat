// The map as Dorrie holds it: a creased sheet of tissue printed with the same pattern, and
// the same three ways across it, that you are reading.
import * as THREE from 'three';
import { drawTheMap } from '../map/map-drawn-from-the-same-coat.js';

/** An armful: as wide as her two hands will reach. */
const WIDE = 1.24;
const TALL = 1.02;

export function paperInHerHands(pattern) {
  const sheet = new THREE.PlaneGeometry(WIDE, TALL, 16, 6);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const u = p.getX(i) / (WIDE / 2);
    // Four folds, and a bend from holding it by the edges.
    const fold = Math.abs((((u + 1) * 2) % 1) - 0.5) * 0.07;
    p.setZ(i, fold + u * u * -0.1);
  }
  sheet.computeVertexNormals();
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round((768 * TALL) / WIDE);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const paper = new THREE.Mesh(sheet, new THREE.MeshStandardMaterial({ map, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 }));
  // It faces her, tilted to catch the light.
  paper.position.set(0, 0.34, 0.6);
  paper.rotation.set(-0.72, Math.PI, 0, 'YXZ');
  paper.castShadow = true;
  paper.visible = false;
  /** Prints it again, as the coat and the three ways now are. */
  paper.userData.print = (state, ways, middle) => {
    drawTheMap(canvas.getContext('2d'), pattern, state, ways, { width: canvas.width, height: canvas.height, ...middle, scale: Math.min(canvas.width / 3620, canvas.height / 3480), bold: 1.9, icons: false, pins: true });
    map.needsUpdate = true;
  };
  return paper;
}
