// EMBER REACH — boot, the fixed-step loop, screens, mouse course-setting
// and the screenshot states (?shot=start|play|end&seed=1).

import { BEST_KEY, FIELD, SCAN, STEP } from './config.js';
import { createWorld, EVENT_COLLECT, EVENT_DOCK, EVENT_HIT, EVENT_OVER, EVENT_SCAN, EVENT_WIN, nearestPlanet, planetAt, stepWorld } from './world.js';
import { createCamera, drawWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, updateCamera } from './render.js';
import { attachInput, createInput, pollKeys } from './input.js';
import { setThrust, sfx, toggleMute, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || (shotName ? 1 : (Date.now() % 100000) | 0));

let world = createWorld(seed);
let camera = createCamera();
let screen = SCREEN_TITLE;
let best = Number(window.localStorage.getItem(BEST_KEY) || 0);
let hint = '';
let lastLogCount = world.log.length;
const input = createInput();
attachInput(input, canvas);

/** Steer toward a point, slowing on arrival (mouse autopilot). */
function steerTo(tx, ty, maxSpeed) {
  const ship = world.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.min(maxSpeed, dist * 1.4);
  const dvx = (dx / Math.max(1, dist)) * want - ship.vx;
  const dvy = (dy / Math.max(1, dist)) * want - ship.vy;
  const mag = Math.hypot(dvx, dvy);
  if (mag < 12) return { ax: 0, ay: 0 };
  const k = Math.min(1, mag / 240);
  return { ax: (dvx / mag) * k, ay: (dvy / mag) * k };
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function screenToWorld(x, y) {
  return {
    x: camera.x - FIELD.width / 2 + x,
    y: camera.y - FIELD.height / 2 + y,
  };
}

function startGame() {
  unlockAudio();
  sfx.click();
  // Fresh ship for the mission: the title backdrop may have drifted and
  // burned fuel, so the mission itself always starts full.
  world = createWorld((Date.now() % 100000) | 0);
  camera = createCamera();
  lastLogCount = world.log.length;
  screen = SCREEN_PLAY;
  updateStatus('Mission started. Survey all seven worlds.');
}

function restart() {
  world = createWorld((Date.now() % 100000) | 0);
  camera = createCamera();
  screen = SCREEN_PLAY;
  lastLogCount = world.log.length;
  updateStatus('New mission started.');
}

function updateStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function computeHint() {
  if (screen !== SCREEN_PLAY) return '';
  if (world.docked) return 'Docked at Helios Station — refuelling and repairing…';
  const { planet, edge } = nearestPlanet(world);
  if (planet && !planet.scanned && edge < SCAN.range) return `Near ${planet.name} — hold E to scan`;
  if (planet && !planet.scanned && edge < 320) return `Approaching ${planet.name} — hold E to scan when close`;
  if (world.fuel < 25) return 'Fuel low — dock at Helios Station (cyan ring)';
  if (world.waypoint) return 'On course — click anywhere to change course';
  return 'Click a planet to set a course · WASD / arrows to fly · E to scan';
}

function handleEvents(events) {
  if (events & EVENT_SCAN) sfx.scan();
  if (events & EVENT_COLLECT) sfx.collect();
  if (events & EVENT_HIT) sfx.hit();
  if (events & EVENT_DOCK) sfx.dock();
  if (events & EVENT_WIN) {
    sfx.win();
    screen = SCREEN_OVER;
    if (world.credits > best) {
      best = world.credits;
      window.localStorage.setItem(BEST_KEY, String(best));
    }
    updateStatus(`Mission complete. ${world.credits} credits, all seven worlds surveyed.`);
  }
  if (events & EVENT_OVER) {
    sfx.lose();
    screen = SCREEN_OVER;
    if (world.credits > best) {
      best = world.credits;
      window.localStorage.setItem(BEST_KEY, String(best));
    }
    updateStatus('Mission lost.');
  }
  if (world.log.length !== lastLogCount) {
    lastLogCount = world.log.length;
    if (screen === SCREEN_PLAY) updateStatus(world.log[world.log.length - 1].text);
  }
}

function step(dt) {
  if (screen === SCREEN_TITLE) {
    // The title drifts: the ship eases toward ringed Aurelia behind the
    // title card, so the backdrop is alive.
    const target = world.planets.find((p) => p.id === 'aurelia');
    const inputVec = steerTo(target.x, target.y, 90);
    stepWorld(world, { ...inputVec, scan: false }, dt);
    updateCamera(camera, world, dt);
    return;
  }
  if (screen === SCREEN_OVER) {
    updateCamera(camera, world, dt);
    return;
  }
  // Play: keyboard first, mouse course second.
  pollKeys(input);
  let vec = { ax: input.ax, ay: input.ay };
  if (input.ax === 0 && input.ay === 0 && world.waypoint) {
    const d = Math.hypot(world.waypoint.x - world.ship.x, world.waypoint.y - world.ship.y);
    if (d < 26) {
      world.waypoint = null;
    } else {
      vec = steerTo(world.waypoint.x, world.waypoint.y, 290);
    }
  }
  // Auto-scan a clicked planet once in range.
  let scan = input.scanHeld;
  const { planet, edge } = nearestPlanet(world);
  if (planet && !planet.scanned && edge < SCAN.range && world.autoScan === planet.id) scan = true;
  const events = stepWorld(world, { ax: vec.ax, ay: vec.ay, scan }, dt);
  setThrust(world.thrusting && screen === SCREEN_PLAY);
  handleEvents(events);
  updateCamera(camera, world, dt);
  hint = computeHint();
}

function handleInput() {
  if (input.mutePressed) {
    input.mutePressed = false;
    const m = toggleMute();
    updateStatus(m ? 'Sound muted.' : 'Sound on.');
  }
  if (input.enterPressed) {
    input.enterPressed = false;
    if (screen === SCREEN_TITLE) startGame();
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (screen === SCREEN_OVER) restart();
  }
  if (input.click) {
    const { x, y } = input.click;
    input.click = null;
    unlockAudio();
    if (screen === SCREEN_TITLE) { startGame(); return; }
    if (screen !== SCREEN_PLAY) return;
    const w = screenToWorld(x, y);
    const p = planetAt(world, w.x, w.y);
    if (p) {
      world.waypoint = { x: p.x, y: p.y };
      world.autoScan = p.id;
      updateStatus(`Course set for ${p.name}.`);
    } else if (Math.hypot(w.x - world.station.x, w.y - world.station.y) < 140) {
      world.waypoint = { x: world.station.x, y: world.station.y };
      world.autoScan = null;
      updateStatus('Course set for Helios Station.');
    } else {
      world.waypoint = w;
      world.autoScan = null;
    }
  }
  input.scanPressed = false;
}

// A handle for automated playtests (and curious players): read-only
// access to the live world, camera and screen.
window.__emberReach = {
  get world() { return world; },
  get camera() { return camera; },
  get screen() { return screen; },
  start: startGame,
  restart,
};

// Screenshot states: stage the real game, then draw that one frame.
if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  updateCamera(camera, world, 1);
  drawWorld(ctx, world, camera, screen, '', best);
} else {
  let last = performance.now();
  let acc = 0;
  const loop = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    handleInput();
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) {
      step(STEP);
      acc -= STEP;
      n += 1;
    }
    if (n === 5) acc = 0;
    drawWorld(ctx, world, camera, screen, hint, best);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
