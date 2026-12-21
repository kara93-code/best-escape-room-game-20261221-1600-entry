// audio.js — small synthesized sounds: clicks, clunks, and the sea. No audio files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  click: () => tone(880, 0.06, "square", 0.03),
  key:   () => tone(1320, 0.07, "square", 0.04),
  wrong: () => tone(160, 0.25, "sawtooth", 0.06, -60),
  clunk: () => { tone(110, 0.3, "sine", 0.16, -50); tone(440, 0.12, "triangle", 0.05); },
  creak: () => tone(90 + Math.random() * 60, 0.18, "sawtooth", 0.025, 40),
  splash:() => tone(300, 0.4, "sine", 0.04, -180),
  win:   () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.09), i * 130)),
};
