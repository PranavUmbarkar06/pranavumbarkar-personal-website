/*
  Tiny synth sound kit (Web Audio, no files needed).
  Browsers only allow audio after the visitor's first click/tap/key,
  so sound starts on that first interaction.
*/
import { sound } from "@/content/site";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let music: HTMLAudioElement | null = null;
let muted = false;
let engineGain: GainNode | null = null;
let engineWanted = true;
let musicWanted = false; // true only while the lobby (stage select) is on screen
let fadeRaf = 0;

function ensure() {
  if (ctx || typeof window === "undefined") return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : sound.volume;
  master.connect(ctx.destination);
  startEngine();
  if (musicWanted) fadeMusic(true);
  return ctx;
}

/** Lobby music: created on first use, faded in and out rather than cut. Paused (not reset) when you
    leave, so coming back to the lobby picks the tune up where it left off. */
function fadeMusic(on: boolean) {
  if (typeof window === "undefined" || !sound.music) return;
  if (!music) {
    if (!on) return;
    music = new Audio(sound.music);
    music.loop = true;
    music.preload = "auto";
    music.volume = 0;
  }
  const el = music;
  el.muted = muted;
  cancelAnimationFrame(fadeRaf);
  const from = el.volume, to = on ? sound.musicVolume : 0;
  const t0 = performance.now(), dur = on ? 900 : 450;
  if (on) el.play().catch(() => {}); // blocked until the first tap; unlock() retries
  const step = (t: number) => {
    // the first frame's timestamp can be a hair before t0, so clamp: volume outside 0..1 throws
    const k = Math.min(1, Math.max(0, (t - t0) / dur));
    el.volume = Math.min(1, Math.max(0, from + (to - from) * k));
    if (k < 1) fadeRaf = requestAnimationFrame(step);
    else if (!on) el.pause();
  };
  fadeRaf = requestAnimationFrame(step);
}

/** Low idle engine hum that loops quietly in the background. */
function startEngine() {
  if (!ctx || !master) return;
  const hum = ctx.createGain();
  engineGain = hum;
  hum.gain.value = engineWanted ? 0.18 : 0;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 260;
  hum.connect(lp).connect(master);
  [55, 82.5].forEach((f, i) => {
    const o = ctx!.createOscillator();
    o.type = i ? "square" : "sawtooth";
    o.frequency.value = f;
    // little putt-putt wobble
    const lfo = ctx!.createOscillator();
    const lfoGain = ctx!.createGain();
    lfo.frequency.value = 7 + i * 2;
    lfoGain.gain.value = 3;
    lfo.connect(lfoGain).connect(o.frequency);
    o.connect(hum);
    o.start();
    lfo.start();
  });
}

function tone(freq: number, at: number, dur: number, type: OscillatorType = "square", slideTo?: number, level = 0.7) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(level, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  /** Call on any user gesture; starts audio the first time. */
  unlock() {
    const c = ensure();
    if (c && c.state === "suspended") c.resume();
    if (musicWanted && music?.paused) fadeMusic(true);
  },
  /** Lobby music on/off: the stage select turns it on while it is showing. */
  musicOn() {
    musicWanted = true;
    if (ctx) fadeMusic(true); // before the first tap there is nothing to play yet; ensure() starts it
  },
  musicOff() {
    musicWanted = false;
    fadeMusic(false);
  },
  swipe() { tone(420, 0, 0.09, "triangle", 760, 0.5); },
  start() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.14)); },
  locked() { tone(196, 0, 0.12, "square", undefined, 0.6); tone(147, 0.12, 0.18, "square", undefined, 0.6); },
  ding() { tone(1319, 0, 0.25, "triangle", undefined, 0.6); tone(1760, 0.08, 0.3, "triangle", undefined, 0.5); },
  /** Music world checkpoint: a soft arpeggio that walks a chord progression (I, vi, IV, V...). */
  strum(step = 0) {
    const chords = [[220, 277.2, 329.6, 440], [185, 220, 277.2, 370], [146.8, 220, 293.7, 370], [164.8, 207.7, 246.9, 329.6]];
    chords[((step % 4) + 4) % 4].forEach((f, i) => tone(f * 2, i * 0.06, 0.6, "triangle", undefined, 0.45));
  },
  rev() { tone(70, 0, 0.6, "sawtooth", 220, 0.7); },
  /** Silence the engine hum (used on story pages). */
  engineOff() {
    engineWanted = false;
    if (ctx && engineGain) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
  },
  engineOn() {
    engineWanted = true;
    if (ctx && engineGain) engineGain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.1);
  },
  click() { tone(880, 0, 0.05, "square", undefined, 0.4); },
  /** camera shutter: a quick high click then a low clack (Clicks world checkpoints) */
  shutter() { tone(2400, 0, 0.03, "square", 1200, 0.35); tone(320, 0.06, 0.06, "square", 160, 0.45); },
  setMuted(m: boolean) {
    muted = m;
    if (master && ctx) master.gain.setTargetAtTime(m ? 0 : sound.volume, ctx.currentTime, 0.05);
    if (music) music.muted = m;
  },
};
