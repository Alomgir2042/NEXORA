// Synthesised sound effects (WebAudio), no asset files needed.
import { store } from '../core/store.js';
let ctx;
function tone(freq, start, dur, type = 'sine', gain = 0.15) {
  const s = store.get().settings;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime + start);
  const v = gain * s.volume;
  g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), ctx.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + start); o.stop(ctx.currentTime + start + dur + 0.02);
}
const sounds = {
  click: () => tone(520, 0, 0.06, 'triangle'),
  spin: () => [0, 0.07, 0.14].forEach((t, i) => tone(240 + i * 40, t, 0.08, 'square', 0.06)),
  stop: () => tone(180, 0, 0.09, 'triangle', 0.18),
  win: () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.22, 'triangle')),
  big: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.3, 'sawtooth', 0.09)),
  scatter: () => [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.08, 0.25, 'sine', 0.14)),
  lose: () => tone(150, 0, 0.18, 'sine', 0.1),
};
export const audio = {
  play(name) {
    try {
      if (!store.get().settings.sound) return;
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      ctx ??= new AC(); if (ctx.state === 'suspended') ctx.resume();
      sounds[name]?.();
    } catch { /* audio must never break gameplay */ }
  },
};
