// audio/sfx.js — procedural WebAudio: no files, no network.
// Cast whoosh, splash, bite plip, reel clicks, catch jingle, market coins,
// and a soft night pad under everything. Starts on first user gesture.

let audioCtx = null;
let master = null;
let enabled = true;
let padNodes = null;

export function setSound(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.5 : 0;
  return enabled;
}
export function soundOn() { return enabled; }

function ensure() {
  if (audioCtx) { if (audioCtx.state === "suspended") audioCtx.resume(); return audioCtx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  master = audioCtx.createGain();
  master.gain.value = enabled ? 0.5 : 0;
  master.connect(audioCtx.destination);
  startPad();
  return audioCtx;
}

function tone(freq, dur, { type = "sine", gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.2, from = 1200, to = 300, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = audioCtx.currentTime + delay;
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = audioCtx.createBufferSource(); src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter(); filter.type = "bandpass"; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0); src.stop(t0 + dur + 0.05);
}

function startPad() {
  // Two detuned triangles a fifth apart, breathing slowly — the night itself.
  const g = audioCtx.createGain(); g.gain.value = 0.035;
  const lfo = audioCtx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = audioCtx.createGain(); lfoGain.gain.value = 0.015;
  lfo.connect(lfoGain).connect(g.gain);
  const a = audioCtx.createOscillator(); a.type = "triangle"; a.frequency.value = 196;
  const b = audioCtx.createOscillator(); b.type = "triangle"; b.frequency.value = 294;
  a.connect(g); b.connect(g); g.connect(master);
  a.start(); b.start(); lfo.start();
  padNodes = { a, b, g, lfo };
}

export const sfx = {
  unlock() { ensure(); },
  cast() { noise(0.45, { gain: 0.16, from: 500, to: 2400 }); },
  splash(big = false) {
    noise(big ? 0.5 : 0.28, { gain: big ? 0.3 : 0.18, from: 900, to: 220 });
    tone(big ? 180 : 260, 0.18, { gain: 0.08, slideTo: 90 });
  },
  plip() { tone(880, 0.12, { gain: 0.16, slideTo: 1320 }); },
  bite() { tone(1180, 0.16, { type: "triangle", gain: 0.24, slideTo: 1760 }); tone(1760, 0.2, { gain: 0.14, delay: 0.09 }); },
  hook() { noise(0.2, { gain: 0.22, from: 2000, to: 600 }); tone(520, 0.14, { type: "triangle", gain: 0.18, slideTo: 780 }); },
  reelClick() { noise(0.04, { gain: 0.07, from: 3200, to: 2400 }); },
  strain() { tone(140, 0.22, { type: "sawtooth", gain: 0.05, slideTo: 190 }); },
  snap() { noise(0.16, { gain: 0.3, from: 4000, to: 500 }); tone(900, 0.3, { gain: 0.12, slideTo: 160 }); },
  escape() { tone(660, 0.35, { gain: 0.14, slideTo: 330 }); },
  catchJingle(rare = false) {
    const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((f, i) => tone(f, 0.32, { type: "triangle", gain: 0.2, delay: i * 0.09 }));
  },
  coins() {
    for (let i = 0; i < 6; i++) {
      tone(1500 + Math.random() * 900, 0.14, { type: "square", gain: 0.05, delay: i * 0.055 });
    }
  },
  buy() { tone(784, 0.16, { type: "triangle", gain: 0.2 }); tone(1175, 0.26, { type: "triangle", gain: 0.2, delay: 0.1 }); },
  denied() { tone(220, 0.2, { type: "square", gain: 0.07 }); tone(185, 0.28, { type: "square", gain: 0.07, delay: 0.13 }); },
  quest() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.4, { type: "triangle", gain: 0.18, delay: i * 0.11 })); },
  thunder() { noise(1.1, { gain: 0.1, from: 220, to: 60 }); },
};
