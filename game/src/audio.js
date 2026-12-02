// audio.js — synthesized sound effects for The Season Plot.
// One clear job: every sound the game makes, built with the Web Audio API
// only. No samples, no files, no network. The context is created lazily
// on the first user gesture so browsers allow it.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.08, freq = 1800) {
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  plant() {
    tone(220, 0.12, 'triangle', 0.14, 0, 160);
    noiseBurst(0.08, 0.05, 900);
  },
  water() {
    noiseBurst(0.35, 0.09, 2400);
    tone(520, 0.18, 'sine', 0.05, 0.05, 340);
  },
  harvest() {
    tone(660, 0.1, 'sine', 0.12);
    tone(880, 0.12, 'sine', 0.12, 0.07);
    tone(1320, 0.16, 'sine', 0.1, 0.14);
  },
  coin() {
    tone(988, 0.09, 'square', 0.06);
    tone(1319, 0.14, 'square', 0.06, 0.06);
  },
  error() {
    tone(140, 0.16, 'sawtooth', 0.07, 0, 110);
  },
  shoo() {
    tone(700, 0.08, 'triangle', 0.1, 0, 1100);
    tone(900, 0.08, 'triangle', 0.08, 0.06, 1300);
  },
  dayEnd() {
    tone(523, 0.14, 'sine', 0.1);
    tone(659, 0.14, 'sine', 0.1, 0.12);
    tone(784, 0.22, 'sine', 0.1, 0.24);
  },
  rain() {
    noiseBurst(0.5, 0.05, 1400);
  },
};
