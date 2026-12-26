// Bottom right: the same map seen through a horn button. North is up, as it is on the paper.
import { drawTheMap } from './map-drawn-from-the-same-coat.js';
import { label, sharpCanvas } from '../hud/label-maker.js';

const SIZE = 172;
const EVERY = 0.12;

export class ButtonMinimap {
  constructor(hud, pattern, openTheMap) {
    this.pattern = pattern;
    this.box = label(hud, 'button-map');
    this.picture = sharpCanvas(this.box, 'face', SIZE, SIZE);
    this.box.addEventListener('click', openTheMap);
    this.since = 1;
  }

  update(state, ways, dt) {
    this.since += dt;
    if (this.since < EVERY && dt) return;
    this.since = 0;
    const b = this.picture.brush;
    const r = SIZE / 2;
    b.save();
    b.beginPath();
    b.arc(r, r, r - 9, 0, 7);
    b.clip();
    // Closer on foot, and the whole coat from the air.
    const m = state.mender;
    const scale = m.mode === 'glide' ? 0.05 : m.mode === 'foot' ? 0.21 : 0.15;
    const middle = m.mode === 'glide' ? { x: -45, z: 0 } : m;
    drawTheMap(b, this.pattern, state, ways, { width: SIZE, height: SIZE, x: middle.x, z: middle.z, scale, bold: m.mode === 'glide' ? 0.5 : 0.86, icons: m.mode !== 'glide' });
    b.restore();
    // The horn rim.
    b.lineWidth = 13;
    b.strokeStyle = '#4a3425';
    b.beginPath();
    b.arc(r, r, r - 7.5, 0, 7);
    b.stroke();
    b.lineWidth = 3;
    b.strokeStyle = '#a37c58';
    b.beginPath();
    b.arc(r, r, r - 5, 0, 7);
    b.stroke();
    b.strokeStyle = '#2b1c12';
    b.beginPath();
    b.arc(r, r, r - 13.4, 0, 7);
    b.stroke();
    b.fillStyle = '#f1e8d6';
    b.font = "800 13px 'Bricolage'";
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.fillText('N', r, 8.2);
  }
}
