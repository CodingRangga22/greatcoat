// Keyboard and mouse, turned into what the player means rather than which key was pressed.
const HELD = {
  forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  hurry: ['ShiftLeft', 'ShiftRight'], jump: ['Space'], lookLeft: ['Comma'], lookRight: ['Period'],
};
const PRESSED = {
  KeyE: 'use', KeyF: 'sew', Space: 'jump', KeyM: 'map', KeyR: 'whistle', KeyJ: 'errands', KeyH: 'help', KeyP: 'pause', Escape: 'close',
  Digit1: 'way1', Digit2: 'way2', Digit3: 'way3', Digit4: 'way4', Digit5: 'way5', Digit6: 'way6', Digit7: 'way7', Digit8: 'way8', Digit9: 'way9', KeyN: 'sound', KeyC: 'lookAhead', Enter: 'use',
};

export function listenToThePlayer(canvas) {
  const down = new Set();
  let taps = [];
  const look = { dx: 0, dy: 0, wheel: 0, dragging: false };
  addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (!e.repeat && PRESSED[e.code]) taps.push(PRESSED[e.code]);
    down.add(e.code);
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => down.clear());

  // Drag to look, or click once to hold the mouse and look freely. A click without a drag uses what is in reach.
  let moved = 0;
  canvas.addEventListener('mousedown', (e) => {
    look.dragging = true;
    moved = 0;
    if (e.button === 2) down.add('Mouse2');
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 2) down.delete('Mouse2');
    if (look.dragging && moved < 5 && e.button === 0) taps.push('use');
    look.dragging = false;
  });
  addEventListener('mousemove', (e) => {
    if (!look.dragging && document.pointerLockElement !== canvas) return;
    look.dx += e.movementX;
    look.dy += e.movementY;
    moved += Math.abs(e.movementX) + Math.abs(e.movementY);
  });
  canvas.addEventListener('dblclick', () => canvas.requestPointerLock?.()?.catch?.(() => {}));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', (e) => { look.wheel += Math.sign(e.deltaY); }, { passive: true });

  const held = (name) => (HELD[name].some((code) => down.has(code)) ? 1 : 0);
  return {
    /** What the player is asking for in this frame. */
    read() {
      const wish = {
        ahead: held('forward') - held('back'),
        side: held('right') - held('left'),
        hurry: held('hurry') || (down.has('Mouse2') ? 1 : 0),
        jumping: held('jump'),
        taps,
        lookX: look.dx + (held('lookRight') - held('lookLeft')) * 14,
        lookY: look.dy,
        zoom: look.wheel,
      };
      taps = [];
      look.dx = 0;
      look.dy = 0;
      look.wheel = 0;
      return wish;
    },
  };
}

/** Standing still: what the game reads while a page is open or a picture is being taken. */
export const NO_WISH = { ahead: 0, side: 0, hurry: 0, jumping: 0, taps: [], lookX: 0, lookY: 0, zoom: 0 };
