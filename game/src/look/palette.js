// Every colour in the country. Red belongs to the Lining, to thread, and to route 2.
import * as THREE from 'three';

export const PAINT = {
  grass: '#8fae4f', deepGrass: '#6f9445', paleGrass: '#bcc868', stubble: '#e0b04c', tweed: '#8a6a45', plough: '#74563c',
  chalk: '#f1e8d6', tape: '#f5c22e', satin: '#c8232c', brass: '#d9a441', horn: '#4a3425', sea: '#3f8c9a', cobalt: '#2b56b5',
  leather: '#80512f', sand: '#e3cf9f', snow: '#eef1f4', heather: '#8f7596', moor: '#8b8550', rock: '#9a8a74', wool: '#e6d9bd',
  canvas: '#b99a6b', soil: '#5a4230', ink: '#2c211a', skin: '#df9a70', moustache: '#f0e7d8', hat: '#2f6157', pine: '#3d5f4a',
  autumn: '#cf8a3a', russet: '#b4683a', plum: '#7b3f63', slate: '#5d6b7a', iron: '#4d4a4a', amber: '#f0a02c', silver: '#cfd3d6',
};

export const paint = (name) => new THREE.Color(PAINT[name] ?? name);

/** A plain matt or metal surface in one of the country's colours. */
export function surface(name, { rough = 0.85, metal = 0, glow = 0, ...rest } = {}) {
  const color = paint(name);
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow ? color : 0x000000, emissiveIntensity: glow, ...rest });
}

export const brassSurface = (rough = 0.32) => surface('#eeb84e', { rough, metal: 0.45, envMapIntensity: 1.9 });
