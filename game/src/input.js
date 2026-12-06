// Keyboard + mouse for EMBER REACH. Keys are read as a thrust vector each
// frame; a click sets a course waypoint (or a planet to fly to and scan).

export function createInput() {
  return {
    keys: new Set(),
    ax: 0,
    ay: 0,
    scanHeld: false,
    scanPressed: false, // edge: true for one frame after E is pressed
    enterPressed: false,
    restartPressed: false,
    mutePressed: false,
    click: null, // { x, y } in canvas pixels, consumed by main.js
  };
}

export function attachInput(input, canvas, onKey) {
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (KEYMAP[e.code]) input.keys.add(KEYMAP[e.code]);
    if (e.code === 'KeyE') { input.scanHeld = true; input.scanPressed = true; }
    if (e.code === 'Enter') input.enterPressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    if (onKey) onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    if (KEYMAP[e.code]) input.keys.delete(KEYMAP[e.code]);
    if (e.code === 'KeyE') input.scanHeld = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.scanHeld = false;
  });
}

/** Fold the held keys into a thrust vector of length at most 1. */
export function pollKeys(input) {
  let ax = 0;
  let ay = 0;
  if (input.keys.has('left')) ax -= 1;
  if (input.keys.has('right')) ax += 1;
  if (input.keys.has('up')) ay -= 1;
  if (input.keys.has('down')) ay += 1;
  const mag = Math.hypot(ax, ay);
  if (mag > 1) { ax /= mag; ay /= mag; }
  input.ax = ax;
  input.ay = ay;
}
