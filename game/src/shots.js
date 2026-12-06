// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (fly to a point, slow down on arrival, scan a world when
// close), so the frame is what a real game looks like and the same seed
// always gives the same frame.

import { SCAN, STEP } from './config.js';
import { nearestPlanet, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 600;

/** Thrust toward (tx, ty), slowing on arrival; returns { ax, ay, scan }. */
function steer(world, tx, ty, maxSpeed) {
  const ship = world.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.min(maxSpeed, dist * 1.4);
  const dvx = (dx / Math.max(1, dist)) * want - ship.vx;
  const dvy = (dy / Math.max(1, dist)) * want - ship.vy;
  const mag = Math.hypot(dvx, dvy);
  if (mag < 12) return { ax: 0, ay: 0, scan: false };
  const k = Math.min(1, mag / 240);
  return { ax: (dvx / mag) * k, ay: (dvy / mag) * k, scan: false };
}

/** The autopilot's current goal: the nearest unsurveyed world, or the
 *  station when fuel is low. Returns { x, y, planet } (planet null at the
 *  station). */
function goal(world) {
  if (world.fuel < 45) return { x: world.station.x, y: world.station.y, planet: null, station: true };
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.scanned) continue;
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (!best) return null;
  return { x: best.x, y: best.y, planet: best, station: false };
}

function autopilotStep(world) {
  // While docked, stay put until the tanks are nearly full.
  if (world.docked && world.fuel < 90) return steer(world, world.station.x, world.station.y, 60);
  const g = goal(world);
  if (!g) return { ax: 0, ay: 0, scan: false };
  if (g.station) {
    // Ease onto the station and wait there until the tanks are full.
    const input = steer(world, g.x, g.y, 110);
    return input;
  }
  const edge = Math.hypot(g.planet.x - world.ship.x, g.planet.y - world.ship.y) - g.planet.r;
  if (edge < SCAN.range * 0.8) {
    // Hold position and scan.
    const input = steer(world, world.ship.x, world.ship.y, 60);
    input.scan = true;
    return input;
  }
  return steer(world, g.x, g.y, 290);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'end') {
    // Title scene: park the ship where the ringed giant Aurelia fills the
    // frame behind the title card, and drift gently toward it.
    world.ship.x = 1250;
    world.ship.y = 780;
    world.ship.vx = 0;
    world.ship.vy = 0;
    const aurelia = world.planets.find((p) => p.id === 'aurelia');
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      const input = steer(world, aurelia.x, aurelia.y, 60);
      stepWorld(world, input, STEP);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Play scene: survey two worlds, then close on a third until the scan
    // beam is running — the frame shows a world, the beam and the log.
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      stepWorld(world, autopilotStep(world), STEP);
      if (world.status !== 'playing') break;
      if (world.discoveries >= 2) {
        const target = world.scanTarget;
        if (target && target.progress > 0.3) break; // mid-scan: beam + ring
      }
    }
    return { screen: world.status === 'playing' ? SCREEN_PLAY : SCREEN_OVER, best: world.credits };
  }
  // End scene: play the whole mission to its conclusion.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    stepWorld(world, autopilotStep(world), STEP);
    if (world.status !== 'playing') break;
  }
  return { screen: SCREEN_OVER, best: world.credits };
}

export { nearestPlanet };
