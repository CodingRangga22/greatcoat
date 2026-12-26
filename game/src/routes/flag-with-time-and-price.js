// A small paper flag on a dressmaker's pin: the number of a way, how long it takes, what it costs him in warmth, and
// what it does to people, one line each. It is a thing in the world, but it is drawn at the same size on the screen however far off it stands.
import * as THREE from 'three';
import { clockTime, warmthWord } from './what-each-way-costs.js';
import { BOLD } from '../look/painted-signs.js';

/** In points of an 800-point-high picture. */
const FLAG = { tall: 51, pin: 26, edge: 3, notch: 9, margin: 6 };
/** Where the words begin, after the block of colour that the number stands in. */
const WORDS_AT = 32;

/** The two facts under the time. Where the strongest thing that a way does is about his warmth, it is said once. */
export const whatItSays = (way) => [...new Set([warmthWord(way.warmth), way.effect])];

/** What a way does, in two short lines of nearly the same length, so that the flag stays narrow enough to see past. */
export function inTwoLines(words) {
  const all = words.split(' ');
  const cuts = all.slice(1).map((_, n) => [all.slice(0, n + 1).join(' '), all.slice(n + 1).join(' ')]);
  return cuts.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0] ?? [words];
}
/** Metres of the pin that are in the ground. */
export const SUNK = 0.1;
/** How far down from the glass head of the pin the cloth begins. */
const CLOTH_AT = 10;
/** The cloth alone, out of a box that has the head of its pin in it. */
export const clothIn = (box, size) => ({ ...box, top: box.top + CLOTH_AT * size });
const SHARP = 2;
/** How much larger the flag of the way that you have chosen is. */
export const CHOSEN = 1.1;
/** How much larger all three are drawn while there is room for them, so that they can be read from across a room. */
export const LARGER = 1.35;
const spot = new THREE.Vector3();

export class FlagOnAPin {
  constructor(way) {
    this.canvas = document.createElement('canvas');
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.map, fog: false, transparent: true, alphaTest: 0.3 }));
    this.sprite.renderOrder = 6;
    // A flag stands a little in front of whatever it is planted beside, so that a Pull cannot hide its number.
    this.sprite.material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 14.0 / max(28.0, -mvPosition.z)), 1.0);
        gl_Position.z = nearer.z / nearer.w * gl_Position.w;`);
    };
    this.way = way.way;
    this.number = way.number;
    this.colour = way.colour;
    this.pin = FLAG.pin;
    /** 1 when the cloth flies to the right of its pin, -1 when it flies to the left. */
    this.flies = 1;
    this.words = '';
    this.box = { left: 0, right: 0, top: 0, bottom: 0 };
    this.size = 1;
    /** Between 1 and LARGER, the same for all three. */
    this.scale = 1;
    this.onScreen = false;
    this.clear = false;
  }

  write(way) {
    this.time = clockTime(way.seconds);
    this.does = whatItSays(way);
    this.draw();
  }

  draw() {
    const words = `${this.time} ${this.does.join(' ')} ${this.pin} ${this.flies}`;
    if (words === this.words) return;
    this.words = words;
    const b = this.canvas.getContext('2d');
    b.font = BOLD(30);
    const time = b.measureText(this.time).width;
    b.font = BOLD(20);
    // Room for the longest line, clear of the notch at the free end.
    this.wide = Math.ceil(Math.max(time, ...this.does.map((line) => b.measureText(line).width)) + WORDS_AT + FLAG.notch + FLAG.margin + 9);
    this.cloth = FLAG.tall + (this.does.length - 1) * 18;
    const tall = this.cloth + this.pin + 12;
    if (this.canvas.width !== this.wide * SHARP || this.canvas.height !== tall * SHARP) {
      this.canvas.width = this.wide * SHARP;
      this.canvas.height = tall * SHARP;
      this.map.dispose();
    }
    this.tall = tall;
    b.setTransform(SHARP, 0, 0, SHARP, 0, 0);
    b.clearRect(0, 0, this.wide, tall);
    // The pin, with its round glass head.
    const pinAt = this.flies > 0 ? 7 : this.wide - 7;
    b.fillStyle = '#2c211a';
    b.fillRect(pinAt - 3, 8, 6, tall - 8);
    b.fillStyle = '#e9ecee';
    b.fillRect(pinAt - 1.4, 8, 2.6, tall - 9);
    // Its free end is notched, unless the number is at that end. The words read the same whichever way it flies.
    const [x, y, w, h] = [this.flies > 0 ? 7 : 2, 12, this.wide - 9, this.cloth - 4];
    const [held, free] = this.flies > 0 ? [x, x + w] : [x + w, x];
    b.beginPath();
    b.moveTo(held, y);
    b.lineTo(free, y);
    if (this.flies > 0) b.lineTo(free - FLAG.notch, y + h / 2);
    b.lineTo(free, y + h);
    b.lineTo(held, y + h);
    b.closePath();
    b.fillStyle = '#f6eedd';
    b.fill();
    b.lineWidth = FLAG.edge;
    b.strokeStyle = '#2c211a';
    b.stroke();
    b.fillStyle = this.colour;
    b.fillRect(x + 1.5, y + 1.5, 26, h - 3);
    b.fillStyle = this.number === 2 ? '#fff7e6' : '#2c211a';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.font = BOLD(33);
    b.fillText(String(this.number), x + 14.5, y + h / 2 + 2);
    b.textAlign = 'left';
    b.fillStyle = '#2c211a';
    b.font = BOLD(30);
    b.fillText(this.time, x + WORDS_AT, y + 14.5);
    b.font = BOLD(20);
    /** Points of bare paper between the longest line and the nearest edge of the cloth. */
    this.bare = w - FLAG.notch - FLAG.edge / 2 - WORDS_AT - Math.max(time, ...this.does.map((line) => b.measureText(line).width));
    this.does.forEach((line, n) => {
      b.fillStyle = n === this.does.length - 1 ? '#2b56b5' : '#2c211a';
      b.fillText(line, x + WORDS_AT, y + 35.5 + n * 18);
    });
    b.fillStyle = '#2c211a';
    b.beginPath();
    b.arc(pinAt, 7, 7, 0, 7);
    b.fill();
    b.fillStyle = this.colour;
    b.beginPath();
    b.arc(pinAt, 7, 4.6, 0, 7);
    b.fill();
    this.map.needsUpdate = true;
  }

  /** The part of the screen that it would take at another scale, on the pin that it was planted with. */
  boxAt(place, camera, scale) {
    const size = this.sizeAt(scale);
    const point = innerHeight / 800;
    spot.set(place.x, place.y - SUNK, place.z).project(camera);
    if (spot.z > 1) return null;
    const pinAt = place.flies > 0 ? 7 : this.wide - 7;
    const left = (spot.x * 0.5 + 0.5) * innerWidth - pinAt * point * size;
    const top = (0.5 - spot.y * 0.5) * innerHeight - (this.cloth + this.pinFor(place) + 12) * point * size;
    const box = { left, right: left + this.wide * point * size, top, bottom: top + (this.cloth + 9) * point * size };
    return { ...box, cloth: clothIn(box, point * size) };
  }

  /** Some places ask for a longer pin, so that the cloth flies over what stands behind it. */
  pinFor(place) { return FLAG.pin + (place.lift ?? 0); }

  sizeAt(scale) { return (this.chosen ? CHOSEN : 1) * scale; }

  /** Plants it, at the size that keeps it readable, and works out which part of the screen it takes. */
  stand(place, camera, chosen) {
    if (place.flies !== this.flies) { this.flies = place.flies; this.draw(); }
    const pinAt = this.flies > 0 ? 7 : this.wide - 7;
    this.sprite.position.set(place.x, place.y - SUNK, place.z);
    this.sprite.center.set(pinAt / this.wide, 0);
    spot.copy(this.sprite.position).applyMatrix4(camera.matrixWorldInverse);
    const metresPerPoint = (Math.max(1, -spot.z) * Math.tan((camera.fov * Math.PI) / 360) * 2) / 800;
    this.chosen = chosen;
    this.size = this.sizeAt(this.scale);
    this.sprite.scale.set(this.wide * metresPerPoint * this.size, this.tall * metresPerPoint * this.size, 1);
    const ahead = spot.z < -1;
    spot.copy(this.sprite.position).project(camera);
    const point = innerHeight / 800;
    // Behind her back it takes up no part of the screen.
    this.behind = !ahead;
    if (this.behind) { this.box = { left: -1, right: -1, top: -1, bottom: -1 }; this.onScreen = false; return; }
    const left = (spot.x * 0.5 + 0.5) * innerWidth - pinAt * point * this.size;
    const foot = (0.5 - spot.y * 0.5) * innerHeight;
    const top = foot - this.tall * point * this.size;
    this.box = { left, right: left + this.wide * point * this.size, top, bottom: top + (this.cloth + 9) * point * this.size };
    this.onScreen = ahead && this.box.left > 0 && this.box.right < innerWidth && this.box.top > 0 && foot < innerHeight;
  }

  /** A longer pin, when another flag would stand in front of this one. */
  raiseAbove(others, camera, place) {
    if (this.behind) return;
    let pin = this.pinFor(place);
    const point = (innerHeight / 800) * this.size;
    const foot = this.box.top + this.tall * point;
    for (let n = 0; n < 3; n += 1) {
      const top = foot - (this.cloth + pin + 12) * point;
      const bottom = top + (this.cloth + 12) * point;
      const met = others.find((o) => o.box.left < this.box.right + 4 && o.box.right > this.box.left - 4 && o.box.top < bottom + 2 && o.box.bottom > top - 2);
      if (!met) break;
      pin = Math.ceil((foot - met.box.top) / point) + 6;
    }
    if (pin === this.pin || (pin !== this.pinFor(place) && Math.abs(pin - this.pin) < 4)) return;
    this.pin = pin;
    this.draw();
    this.stand(place, camera, this.chosen);
  }
}
