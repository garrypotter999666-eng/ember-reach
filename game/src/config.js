// EMBER REACH — tuning, palette and the seven worlds in one place.
// The viewport is a fixed 1280x720 logical area; the renderer scales it to
// the window, and the world itself is 3600x2400, so no rule depends on the
// screen size.

export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2400 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  accel: 420, // px/s^2 of thrust
  maxSpeed: 300,
  drag: 0.55, // velocity retained per second when not thrusting
  turnRate: 5.2,
};

export const FUEL = {
  max: 100,
  thrustDrain: 2.1, // per second of thrust
  idleDrain: 0.12,
  podBonus: 6,
  dockRate: 34, // per second while docked
};

export const HULL = { max: 100, hitDamage: 12, dockRepair: 12 };

export const SCAN = { range: 110, seconds: 1.6 };

// The seven worlds of the Ember Reach, hand-placed for a good map shape:
// a loose ring around the centre, with Helios Station near the middle.
export const PLANETS = [
  { id: 'cinder', name: 'CINDER', x: 560, y: 520, r: 74, color: '#ff7a3c', dark: '#7a2408', glow: '#ff9a5c', ring: false,
    resource: 'Magma Glass', credits: 120, blurb: 'Rivers of glass run under a cracked black crust.' },
  { id: 'verdant', name: 'VERDANT', x: 2980, y: 480, r: 88, color: '#4ecb71', dark: '#0f5c2a', glow: '#7be495', ring: false,
    resource: 'Spore Silk', credits: 140, blurb: 'One unbroken jungle, breathing in green.' },
  { id: 'aurelia', name: 'AURELIA', x: 1800, y: 420, r: 118, color: '#f2c14e', dark: '#8a6414', glow: '#ffd97a', ring: true,
    resource: 'Ring Ice', credits: 160, blurb: 'A golden giant wearing a halo of bright ice.' },
  { id: 'glaciem', name: 'GLACIEM', x: 640, y: 1880, r: 82, color: '#aee6ff', dark: '#2c6d94', glow: '#d4f2ff', ring: false,
    resource: 'Deep Ice', credits: 130, blurb: 'Frozen seas hide warm vents far below.' },
  { id: 'thalassa', name: 'THALASSA', x: 1800, y: 1980, r: 96, color: '#3fa7ff', dark: '#0b3d7a', glow: '#7cc4ff', ring: false,
    resource: 'Pearl Kelp', credits: 150, blurb: 'An ocean world with no land at all.' },
  { id: 'ferrum', name: 'FERRUM', x: 3060, y: 1900, r: 78, color: '#e5534b', dark: '#6e1a14', glow: '#ff8a7a', ring: false,
    resource: 'Rust Ore', credits: 110, blurb: 'Ancient mines cut into red canyon walls.' },
  { id: 'umbra', name: 'UMBRA', x: 3050, y: 1180, r: 66, color: '#9b7bff', dark: '#3d2a7a', glow: '#c0a8ff', ring: false,
    resource: 'Void Spores', credits: 180, blurb: 'A twilight world that never sees its sun.' },
];

export const STATION = { name: 'HELIOS STATION', x: 1800, y: 1200, r: 46 };

export const ASTEROIDS = 26;
export const PODS = 14;

export const PALETTE = {
  space: '#070a1a',
  nebulaA: '#2a1b5e',
  nebulaB: '#0d3b4d',
  nebulaC: '#5e1b3a',
  panel: 'rgba(8, 12, 32, 0.78)',
  panelEdge: 'rgba(140, 170, 255, 0.35)',
  text: '#eef1ff',
  muted: '#9aa5c8',
  gold: '#f2c14e',
  green: '#4ecb71',
  red: '#ff6a5e',
  cyan: '#5fd4ff',
  ship: '#dfe8ff',
  shipAccent: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const MONO = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';

/** Best score between visits (this browser only). */
export const BEST_KEY = 'ember-reach.best';
