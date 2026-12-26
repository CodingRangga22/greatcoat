// A small paper flag on a dressmaker's pin: the number of a way, how long it takes, and what it costs him. It is
// a thing in the world, but it is drawn at the same size on the screen however far off it stands.
import * as THREE from 'three';
import { clockTime, warmthWord } from './what-each-way-costs.js';
import { BOLD } from '../look/painted-signs.js';

/** In points of an 800-point-high picture. */
const FLAG = { tall: 54, pin: 28, edge: 3 };
const SHARP = 2;
const spot = new THREE.Vector3();

export class FlagOnAPin {
  constructor(way) {
    this.canvas = document.createElement('canvas');
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, fog: false, transparent: true, alphaTest: 0.3 }));
    this.sprite.renderOrder = 6;
    this.way = way.way;
    this.number = way.number;
    this.colour = way.colour;
    this.pin = FLAG.pin;
    this.words = '';
    this.box = { left: 0, right: 0, top: 0, bottom: 0 };
    this.onScreen = false;
    this.clear = false;
  }

  write(way) {
    this.time = clockTime(way.seconds);
    this.price = warmthWord(way.warmth).replace(' WARMTH', '');
    this.draw();
  }

  draw() {
    const words = `${this.time} ${this.price} ${this.pin}`;
    if (words === this.words) return;
    this.words = words;
    const b = this.canvas.getContext('2d');
    b.font = BOLD(21);
    this.wide = Math.ceil(Math.max(b.measureText(this.price).width + 58, 134));
    const tall = FLAG.tall + this.pin + 12;
    if (this.canvas.width !== this.wide * SHARP || this.canvas.height !== tall * SHARP) {
      this.canvas.width = this.wide * SHARP;
      this.canvas.height = tall * SHARP;
      this.map.dispose();
    }
    this.tall = tall;
    b.setTransform(SHARP, 0, 0, SHARP, 0, 0);
    b.clearRect(0, 0, this.wide, tall);
    // The pin, with its round glass head.
    b.fillStyle = '#2c211a';
    b.fillRect(4, 8, 6, tall - 8);
    b.fillStyle = '#e9ecee';
    b.fillRect(5.6, 8, 2.6, tall - 9);
    const [x, y, w, h] = [7, 12, this.wide - 9, FLAG.tall - 4];
    b.beginPath();
    b.moveTo(x, y);
    b.lineTo(x + w, y);
    b.lineTo(x + w - 9, y + h / 2);
    b.lineTo(x + w, y + h);
    b.lineTo(x, y + h);
    b.closePath();
    b.fillStyle = '#f6eedd';
    b.fill();
    b.lineWidth = FLAG.edge;
    b.strokeStyle = '#2c211a';
    b.stroke();
    b.fillStyle = this.colour;
    b.fillRect(x + 1.5, y + 1.5, 34, h - 3);
    b.fillStyle = this.number === 2 ? '#fff7e6' : '#2c211a';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.font = BOLD(36);
    b.fillText(String(this.number), x + 18, y + h / 2 + 2);
    b.textAlign = 'left';
    b.fillStyle = '#2c211a';
    b.font = BOLD(32);
    b.fillText(this.time, x + 41, y + 16);
    b.fillStyle = '#2b56b5';
    b.font = BOLD(21);
    b.fillText(this.price, x + 41, y + 39);
    b.fillStyle = '#2c211a';
    b.beginPath();
    b.arc(7, 7, 7, 0, 7);
    b.fill();
    b.fillStyle = this.colour;
    b.beginPath();
    b.arc(7, 7, 4.6, 0, 7);
    b.fill();
    this.map.needsUpdate = true;
  }

  /** Plants it, at the size that keeps it readable, and works out which part of the screen it takes. */
  stand(place, camera, chosen) {
    this.sprite.position.set(place.x, place.y - 0.1, place.z);
    this.sprite.center.set(7 / this.wide, 0);
    spot.copy(this.sprite.position).applyMatrix4(camera.matrixWorldInverse);
    const metresPerPoint = (Math.max(1, -spot.z) * Math.tan((camera.fov * Math.PI) / 360) * 2) / 800;
    this.size = chosen ? 1.1 : 1;
    this.sprite.scale.set(this.wide * metresPerPoint * this.size, this.tall * metresPerPoint * this.size, 1);
    const ahead = spot.z < -1;
    spot.copy(this.sprite.position).project(camera);
    const point = innerHeight / 800;
    const left = (spot.x * 0.5 + 0.5) * innerWidth - 7 * point * this.size;
    const foot = (0.5 - spot.y * 0.5) * innerHeight;
    const top = foot - this.tall * point * this.size;
    this.box = { left, right: left + this.wide * point * this.size, top, bottom: top + (FLAG.tall + 9) * point * this.size };
    this.onScreen = ahead && this.box.left > 0 && this.box.right < innerWidth && this.box.top > 0 && foot < innerHeight;
  }

  /** A longer pin, when another flag would stand in front of this one. */
  raiseAbove(others, camera) {
    let pin = FLAG.pin;
    const point = (innerHeight / 800) * this.size;
    const foot = this.box.top + this.tall * point;
    for (let n = 0; n < 3; n += 1) {
      const top = foot - (FLAG.tall + pin + 12) * point;
      const bottom = top + (FLAG.tall + 12) * point;
      const met = others.find((o) => o.box.left < this.box.right + 4 && o.box.right > this.box.left - 4 && o.box.top < bottom + 2 && o.box.bottom > top - 2);
      if (!met) break;
      pin = Math.ceil((foot - met.box.top) / point) + 6;
    }
    if (Math.abs(pin - this.pin) < 4) return;
    this.pin = pin;
    this.draw();
    this.stand(this.sprite.position.clone(), camera, this.size > 1.05);
  }
}
