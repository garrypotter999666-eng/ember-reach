// EMBER REACH — everything the game shows: the nebula, the seven worlds,
// the ship, and the HUD (credits, fuel, hull, survey count, mission log,
// minimap). All art is drawn in code; no image files, no network.

import { FIELD, FONT, MONO, PALETTE, SCAN, SHIP, WORLD } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

function hash(n, seed) {
  const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createCamera() {
  return { x: WORLD.width / 2, y: WORLD.height / 2 };
}

export function updateCamera(camera, world, dt) {
  const tx = Math.max(FIELD.width / 2, Math.min(WORLD.width - FIELD.width / 2, world.ship.x));
  const ty = Math.max(FIELD.height / 2, Math.min(WORLD.height - FIELD.height / 2, world.ship.y));
  const k = 1 - Math.pow(0.001, dt);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
}

function drawPlanet(ctx, p, time) {
  const seed = p.x * 0.01 + p.y * 0.013;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(p.x, p.y, p.r * 0.7, p.x, p.y, p.r * 1.7);
  glow.addColorStop(0, p.glow + '55');
  glow.addColorStop(1, p.glow + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const body = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  body.addColorStop(0, p.color);
  body.addColorStop(0.75, p.dark);
  body.addColorStop(1, '#05060f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks: craters and seas, fixed per world.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 14; i += 1) {
    const a = hash(i, seed) * Math.PI * 2;
    const d = hash(i + 40, seed) * p.r * 0.75;
    const cr = 4 + hash(i + 80, seed) * p.r * 0.16;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Terminator shadow on the night side.
  const shade = ctx.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,10,0.5)');
  ctx.fillStyle = shade;
  ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  ctx.restore();
  // Rings for Aurelia.
  if (p.ring) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(242, 193, 78, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.42, 0, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.95, p.r * 0.5, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();
  }
  // Surveyed mark, or a pulsing beacon for worlds still to chart.
  if (p.scanned) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', p.x, p.y - p.r - 30);
  } else {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + seed);
    ctx.strokeStyle = `rgba(95, 212, 255, ${0.25 + pulse * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 14 + pulse * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name plate.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y + p.r + 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${MONO}`;
  ctx.fillText(p.scanned ? p.resource : 'unsurveyed', p.x, p.y + p.r + 44);
}

function drawStation(ctx, s, time) {
  const spin = time * 0.25;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.strokeStyle = 'rgba(95, 212, 255, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, s.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(spin);
  for (let i = 0; i < 4; i += 1) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(-4, -s.r - 14, 8, 22);
  }
  ctx.restore();
  ctx.fillStyle = '#0b1030';
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HELIOS', s.x, s.y + 4);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 15px ${FONT}`;
  ctx.fillText('HELIOS STATION', s.x, s.y + s.r + 26);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${MONO}`;
  ctx.fillText('dock here to refuel + repair', s.x, s.y + s.r + 44);
}

function drawShip(ctx, world) {
  const ship = world.ship;
  const blink = world.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (world.thrusting) {
    const fl = 16 + Math.random() * 14;
    const grad = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
    grad.addColorStop(0, 'rgba(255, 200, 90, 0.95)');
    grad.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - fl, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Hull: a survey dart with swept wings and a gold stripe.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipAccent;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(2, -5);
  ctx.lineTo(2, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#123';
  ctx.beginPath();
  ctx.arc(8, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scan beam while surveying.
  if (world.scanTarget && !world.scanTarget.scanned) {
    const p = world.scanTarget;
    ctx.strokeStyle = 'rgba(95, 212, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.progress);
    ctx.stroke();
  }
}

function drawHud(ctx, world, best) {
  // Top bar.
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 54);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.beginPath();
  ctx.moveTo(0, 54.5);
  ctx.lineTo(FIELD.width, 54.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText('EMBER REACH', 16, 22);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${MONO}`;
  ctx.fillText('SS LUMEN · SURVEY MISSION', 16, 40);

  const bar = (x, label, value, max, color) => {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 11px ${FONT}`;
    ctx.fillText(label, x, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, 26, 150, 12, 6);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, x, 26, Math.max(8, 150 * (value / max)), 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${MONO}`;
    ctx.fillText(`${Math.ceil(value)}`, x + 158, 37);
  };
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 22px ${MONO}`;
  ctx.fillText(`◈ ${world.credits} cr`, 250, 36);
  bar(430, 'FUEL', world.fuel, 100, world.fuel < 25 ? PALETTE.red : PALETTE.cyan);
  bar(640, 'HULL', world.hull, 100, world.hull < 30 ? PALETTE.red : PALETTE.green);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText(`◆ ${world.discoveries} / 7 worlds`, 850, 36);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 13px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(fmtTime(world.time), FIELD.width - 16, 36);
  ctx.textAlign = 'left';
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(`BEST ${best} cr`, FIELD.width - 16, 20);
    ctx.textAlign = 'left';
  }

  // Mission log, right side.
  const logX = FIELD.width - 316;
  const logY = 66;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, logX, logY, 300, 148, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, logX, logY, 300, 148, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 12px ${FONT}`;
  ctx.fillText('MISSION LOG', logX + 14, logY + 22);
  ctx.font = `12px ${MONO}`;
  const entries = world.log.slice(-5);
  entries.forEach((e, i) => {
    ctx.fillStyle = i === entries.length - 1 ? PALETTE.text : PALETTE.muted;
    const line = `[${fmtTime(e.t)}] ${e.text}`;
    ctx.fillText(line.length > 38 ? line.slice(0, 37) + '…' : line, logX + 14, logY + 46 + i * 20);
  });

  // Minimap, bottom left.
  const mw = 200;
  const mh = 132;
  const mx = 16;
  const my = FIELD.height - mh - 16;
  const sx = mw / WORLD.width;
  const sy = mh / WORLD.height;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, mx, my, mw, mh, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, mx, my, mw, mh, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 10px ${FONT}`;
  ctx.fillText('CHART', mx + 8, my + 14);
  for (const p of world.planets) {
    ctx.fillStyle = p.scanned ? PALETTE.gold : p.color;
    ctx.beginPath();
    ctx.arc(mx + p.x * sx, my + p.y * sy, p.scanned ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.cyan;
  ctx.fillRect(mx + world.station.x * sx - 3, my + world.station.y * sy - 3, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * sx, my + world.ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHint(ctx, text) {
  if (!text) return;
  ctx.font = `600 15px ${FONT}`;
  const w = ctx.measureText(text).width + 28;
  const x = (FIELD.width - w) / 2;
  const y = FIELD.height - 34;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, 26, 13);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, x, y, w, 26, 13);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(text, FIELD.width / 2, y + 18);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.32)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `700 15px ${MONO}`;
  ctx.fillText('A SURVEY MISSION IN SEVEN WORLDS', FIELD.width / 2, 168);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText('EMBER REACH', FIELD.width / 2, 252);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Pilot the survey ship SS Lumen. Chart every world, gather what it offers,', FIELD.width / 2, 292);
  ctx.fillText('and bring the map home before your fuel runs out.', FIELD.width / 2, 320);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 390, 352, 500, 132, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, 390, 352, 500, 132, 12);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 16px ${FONT}`;
  const lines = [
    'WASD / Arrows — thrust      Mouse — click to set a course',
    'E — scan a nearby world      Click a planet to fly to it',
    'Dock at Helios Station to refuel and repair',
    'Survey all 7 worlds to complete the mission',
  ];
  lines.forEach((l, i) => ctx.fillText(l, FIELD.width / 2, 382 + i * 28));
  ctx.textAlign = 'left';
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.fillStyle = `rgba(242, 193, 78, ${pulse})`;
  ctx.font = `800 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('— CLICK OR PRESS ENTER TO LAUNCH —', FIELD.width / 2, 540);
  ctx.textAlign = 'left';
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Best mission: ${best} credits`, FIELD.width / 2, 576);
    ctx.textAlign = 'left';
  }
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = world.status === 'won' ? 'rgba(4, 16, 8, 0.62)' : 'rgba(20, 4, 8, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  if (world.status === 'won') {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('THE REACH IS CHARTED', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('All seven worlds surveyed. The map of the Ember Reach is complete.', FIELD.width / 2, 292);
  } else {
    ctx.fillStyle = PALETTE.red;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('MISSION LOST', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText(world.lostReason === 'fuel' ? 'Out of fuel — SS Lumen drifts in the dark.' : 'Hull breached — SS Lumen is lost.', FIELD.width / 2, 292);
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 19px ${MONO}`;
  ctx.fillText(`Credits  ${world.credits}    ·    Worlds  ${world.discoveries} / 7    ·    Time  ${fmtTime(world.time)}    ·    Hull  ${Math.ceil(world.hull)}`, FIELD.width / 2, 352);
  if (world.credits > best && world.status === 'won') {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText('★ New best mission ★', FIELD.width / 2, 392);
  }
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.fillStyle = `rgba(238, 241, 255, ${pulse})`;
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('PRESS R TO FLY AGAIN', FIELD.width / 2, 452);
  ctx.textAlign = 'left';
}

/** Draw one frame. `screen` is SCREEN_TITLE / SCREEN_PLAY / SCREEN_OVER,
 *  `hint` the bottom-centre help line (play only). */
export function drawWorld(ctx, world, camera, screen, hint, best) {
  ctx.fillStyle = PALETTE.space;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const ox = FIELD.width / 2 - camera.x;
  const oy = FIELD.height / 2 - camera.y;
  ctx.save();
  ctx.translate(ox, oy);
  // Nebula clouds.
  for (const n of world.nebula) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color + '8c');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stars, twinkling.
  for (const s of world.stars) {
    const a = 0.35 + 0.55 * Math.abs(Math.sin(world.time * 0.9 + s.tw));
    ctx.fillStyle = s.layer === 0 ? `rgba(255,255,255,${a})` : s.layer === 1 ? `rgba(180,210,255,${a})` : `rgba(255,220,170,${a})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  // Worlds, station, salvage, rocks.
  for (const p of world.planets) drawPlanet(ctx, p, world.time);
  drawStation(ctx, world.station, world.time);
  for (const pod of world.pods) {
    if (!pod.active) continue;
    const bob = Math.sin(pod.bob) * 3;
    ctx.fillStyle = '#f2c14e';
    ctx.save();
    ctx.translate(pod.x, pod.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
    ctx.strokeStyle = 'rgba(242, 193, 78, 0.7)';
    ctx.beginPath();
    ctx.arc(pod.x, pod.y + bob, 11, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#8a7f78';
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const r = rock.r * rock.bumps[i];
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(-rock.r * 0.25, -rock.r * 0.2, rock.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Waypoint: dotted course line and marker.
  if (world.waypoint) {
    ctx.strokeStyle = 'rgba(95, 212, 255, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.moveTo(world.ship.x, world.ship.y);
    ctx.lineTo(world.waypoint.x, world.waypoint.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(world.waypoint.x, world.waypoint.y);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
  }
  // Particles, then the ship.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, world);
  ctx.restore();

  if (screen === SCREEN_PLAY) {
    drawHud(ctx, world, best);
    drawHint(ctx, hint);
  } else if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world, best);
  } else {
    drawHud(ctx, world, best);
    drawOver(ctx, world, best);
  }
}
