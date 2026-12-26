// Flat things with writing on: labels, tickets, watch faces. Painted once on a canvas, used as a surface.
import * as THREE from 'three';

export function paintedSurface(width, height, draw, { rough = 0.8, ...rest } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: rough, envMapIntensity: 0.6, ...rest });
}

export function writeLines(brush, lines, x, y, gap, font, colour, align = 'center') {
  brush.font = font;
  brush.fillStyle = colour;
  brush.textAlign = align;
  brush.textBaseline = 'middle';
  lines.forEach((line, n) => brush.fillText(line, x, y + n * gap));
}

export const SERIF = (size) => `400 ${size}px 'Young Serif', serif`;
export const BOLD = (size) => `800 ${size}px 'Bricolage', sans-serif`;
