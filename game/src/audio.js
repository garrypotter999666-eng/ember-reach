// EMBER REACH — tiny synthesized sounds. No audio files: every effect is
// an oscillator or a burst of filtered noise, made in the browser.

let ctx = null;
let muted = false;
let thrustNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (thrustNodes) setThrust(false);
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ensure();
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noise(dur, gain, filterFreq) {
  const ac = ensure();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start();
}

export const sfx = {
  scan() { tone(520, 0.5, 'sine', 0.12, 940); tone(780, 0.4, 'sine', 0.08, 1180); },
  collect() { tone(660, 0.12, 'triangle', 0.12); setTimeout(() => tone(990, 0.16, 'triangle', 0.12), 70); },
  hit() { noise(0.25, 0.25, 500); tone(90, 0.25, 'sawtooth', 0.14, 45); },
  dock() { tone(392, 0.18, 'sine', 0.1); setTimeout(() => tone(523, 0.22, 'sine', 0.1), 120); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.12), i * 130)); },
  lose() { tone(220, 0.8, 'sawtooth', 0.1, 55); },
  click() { tone(880, 0.06, 'square', 0.05); },
};

/** A soft engine hum while thrusting; call every frame with the state. */
export function setThrust(on) {
  const ac = ensure();
  if (!ac) return;
  if (on && !muted && !thrustNodes) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 52;
    g.gain.value = 0.035;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    osc.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    osc.start();
    thrustNodes = { osc, g };
  } else if ((!on || muted) && thrustNodes) {
    try { thrustNodes.osc.stop(); } catch { /* already stopped */ }
    thrustNodes = null;
  }
}
