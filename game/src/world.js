// EMBER REACH — the world: one survey ship, seven worlds, a station,
// drifting rocks and salvage pods. Pure simulation: no drawing here, so the
// screenshot autopilot can play the real rules forward with no canvas.

import { ASTEROIDS, FUEL, HULL, PLANETS, PODS, SCAN, SHIP, STATION, WORLD } from './config.js';
import { mulberry32, range } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_COLLECT = 2;
export const EVENT_HIT = 4;
export const EVENT_DOCK = 8;
export const EVENT_WIN = 16;
export const EVENT_OVER = 32;

const POD_KINDS = ['He-3', 'He-3', 'He-3', 'Xenocrystal', 'Relic'];

/** Build a fresh world from a seed. Planets sit where config put them; the
 *  rocks, pods, stars and nebula clouds are rolled from the seed. */
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    time: 0,
    credits: 0,
    fuel: FUEL.max,
    hull: HULL.max,
    discoveries: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
    lostReason: '',
    ship: { x: STATION.x, y: STATION.y + 170, vx: 0, vy: 0, angle: -Math.PI / 2 },
    waypoint: null,
    planets: PLANETS.map((p) => ({ ...p, scanned: false, progress: 0 })),
    station: { ...STATION },
    asteroids: [],
    pods: [],
    particles: [],
    log: [],
    docked: false,
    invuln: 0,
    scanTarget: null,
    thrusting: false,
    // Decoration, rolled once from the seed.
    stars: [],
    nebula: [],
  };
  for (let i = 0; i < 520; i += 1) {
    world.stars.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: range(rng, 0.5, 2.4), tw: range(rng, 0, Math.PI * 2), layer: i % 3 });
  }
  const nebulaColors = ['#2a1b5e', '#0d3b4d', '#5e1b3a', '#1b2a5e', '#4d1b4d'];
  for (let i = 0; i < 22; i += 1) {
    world.nebula.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: range(rng, 300, 720), color: nebulaColors[i % nebulaColors.length] });
  }
  for (let i = 0; i < ASTEROIDS; i += 1) {
    world.asteroids.push({
      x: range(rng, 120, WORLD.width - 120), y: range(rng, 120, WORLD.height - 120),
      vx: range(rng, -26, 26), vy: range(rng, -18, 18),
      r: range(rng, 14, 42), rot: range(rng, 0, Math.PI * 2), vr: range(rng, -0.4, 0.4),
      bumps: Array.from({ length: 7 }, () => range(rng, 0.7, 1.15)),
    });
  }
  for (let i = 0; i < PODS; i += 1) {
    world.pods.push({ x: range(rng, 200, WORLD.width - 200), y: range(rng, 200, WORLD.height - 200), active: true, kind: POD_KINDS[i % POD_KINDS.length], bob: range(rng, 0, Math.PI * 2) });
  }
  addLog(world, 'SS Lumen launched from Helios Station.');
  addLog(world, 'Mission: survey all 7 worlds of the Ember Reach.');
  return world;
}

export function addLog(world, text) {
  world.log.push({ t: world.time, text });
  if (world.log.length > 40) world.log.shift();
}

export function nearestPlanet(world) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    const d = Math.hypot(p.x - world.ship.x, p.y - world.ship.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, edge: bestD };
}

export function planetAt(world, x, y) {
  for (const p of world.planets) {
    if (Math.hypot(p.x - x, p.y - y) < p.r + 60) return p;
  }
  return null;
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, maxLife: 0.7, size: 2 + Math.random() * 2.5, color });
  }
  if (world.particles.length > 320) world.particles.splice(0, world.particles.length - 320);
}

/** One fixed step of the real rules. `input` is { ax, ay, scan } where ax/ay
 *  is a thrust vector of length at most 1 and scan is held-to-scan. Returns
 *  an event bitmask for sounds and the log. */
export function stepWorld(world, input, dt) {
  if (world.status !== 'playing') return 0;
  let events = 0;
  const ship = world.ship;
  world.time += dt;
  if (world.invuln > 0) world.invuln -= dt;

  // Thrust: accelerate, cap speed, drag; fuel pays for every burn.
  const mag = Math.hypot(input.ax, input.ay);
  world.thrusting = mag > 0.1 && world.fuel > 0;
  if (world.thrusting) {
    const nx = input.ax / Math.max(1, mag);
    const ny = input.ay / Math.max(1, mag);
    ship.vx += nx * SHIP.accel * dt;
    ship.vy += ny * SHIP.accel * dt;
    ship.angle = Math.atan2(ny, nx);
    world.fuel = Math.max(0, world.fuel - FUEL.thrustDrain * dt);
    const bx = ship.x - Math.cos(ship.angle) * 20;
    const by = ship.y - Math.sin(ship.angle) * 20;
    world.particles.push({ x: bx, y: by, vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30, vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30, life: 0.45, maxLife: 0.45, size: 2.5, color: '#ffb347' });
  } else {
    world.fuel = Math.max(0, world.fuel - FUEL.idleDrain * dt);
  }
  const drag = Math.pow(SHIP.drag, dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) { ship.vx *= SHIP.maxSpeed / speed; ship.vy *= SHIP.maxSpeed / speed; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(24, Math.min(WORLD.width - 24, ship.x));
  ship.y = Math.max(24, Math.min(WORLD.height - 24, ship.y));
  if (ship.x <= 24 || ship.x >= WORLD.width - 24) ship.vx *= -0.4;
  if (ship.y <= 24 || ship.y >= WORLD.height - 24) ship.vy *= -0.4;

  // Docking: slow near Helios Station refuels and repairs the hull.
  const stationD = Math.hypot(world.station.x - ship.x, world.station.y - ship.y);
  const wasDocked = world.docked;
  world.docked = stationD < world.station.r + 70 && Math.hypot(ship.vx, ship.vy) < 130;
  if (world.docked) {
    world.fuel = Math.min(FUEL.max, world.fuel + FUEL.dockRate * dt);
    world.hull = Math.min(HULL.max, world.hull + HULL.dockRepair * dt);
    if (!wasDocked) {
      addLog(world, 'Docked at Helios Station — refuelling.');
      events |= EVENT_DOCK;
    }
  }

  // Surveying: hold scan near a world to chart it.
  const { planet, edge } = nearestPlanet(world);
  if (input.scan && planet && !planet.scanned && edge < SCAN.range) {
    world.scanTarget = planet;
    planet.progress += dt / SCAN.seconds;
    if (Math.random() < dt * 14) {
      const a = Math.random() * Math.PI * 2;
      world.particles.push({ x: planet.x + Math.cos(a) * planet.r, y: planet.y + Math.sin(a) * planet.r, vx: Math.cos(a) * 30, vy: Math.sin(a) * 30, life: 0.5, maxLife: 0.5, size: 2, color: '#5fd4ff' });
    }
    if (planet.progress >= 1) {
      planet.scanned = true;
      planet.progress = 0;
      world.discoveries += 1;
      world.credits += planet.credits;
      addLog(world, `Surveyed ${planet.name} — ${planet.resource} secured (+${planet.credits} cr).`);
      burst(world, planet.x, planet.y, '#5fd4ff', 26, 120);
      events |= EVENT_SCAN;
      if (world.discoveries >= world.planets.length) {
        world.credits += 250;
        world.status = 'won';
        addLog(world, 'All 7 worlds charted. The Ember Reach is yours. (+250 cr)');
        events |= EVENT_WIN;
        return events;
      }
    }
  } else {
    if (planet) planet.progress = Math.max(0, planet.progress - dt * 0.5);
    if (!input.scan) world.scanTarget = null;
  }

  // Salvage pods: fly over one to collect it.
  for (const pod of world.pods) {
    if (!pod.active) continue;
    pod.bob += dt;
    if (Math.hypot(pod.x - ship.x, pod.y - ship.y) < 30) {
      pod.active = false;
      world.credits += 40;
      world.fuel = Math.min(FUEL.max, world.fuel + FUEL.podBonus);
      addLog(world, `Salvaged a ${pod.kind} pod (+40 cr, +fuel).`);
      burst(world, pod.x, pod.y, '#f2c14e', 14, 90);
      events |= EVENT_COLLECT;
    }
  }

  // Asteroids drift; a hit costs hull and knocks the ship away.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    if (rock.x < 40 || rock.x > WORLD.width - 40) rock.vx *= -1;
    if (rock.y < 40 || rock.y > WORLD.height - 40) rock.vy *= -1;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.r + SHIP.radius - 2 && world.invuln <= 0) {
      world.hull = Math.max(0, world.hull - HULL.hitDamage);
      world.invuln = 1.2;
      const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(push) * 260;
      ship.vy += Math.sin(push) * 260;
      addLog(world, `Hull strike! Asteroid impact (−${HULL.hitDamage} hull).`);
      burst(world, ship.x, ship.y, '#ff6a5e', 22, 160);
      events |= EVENT_HIT;
      if (world.hull <= 0) {
        world.status = 'lost';
        world.lostReason = 'hull';
        addLog(world, 'Hull breached. SS Lumen is lost.');
        events |= EVENT_OVER;
        return events;
      }
    }
  }

  // Adrift: out of fuel, far from the station, the mission ends.
  if (world.fuel <= 0 && !world.docked) {
    world.status = 'lost';
    world.lostReason = 'fuel';
    addLog(world, 'Fuel exhausted. SS Lumen drifts in the dark.');
    events |= EVENT_OVER;
    return events;
  }

  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  return events;
}
