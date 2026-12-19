"use client";

import { recall, remember } from "./storage";

/**
 * The product's sounds: a few very light clicks and chimes, drawn by the browser itself. No audio file.
 * They are quiet, short, and off as soon as the visitor says so or the device asks for calm.
 */
export type Sound = "tap" | "press" | "toggle" | "open" | "success" | "error" | "scan" | "tick" | "whoosh";

const KEY = "sound";
const listeners = new Set<() => void>();
let context: AudioContext | null = null;
let master: GainNode | null = null;

export const soundIsOn = () => typeof window !== "undefined" && recall(KEY) !== "off";

export function setSound(on: boolean) {
  remember(KEY, on ? "on" : "off");
  listeners.forEach((tell) => tell());
  if (on) play("toggle");
}

export function watchSound(tell: () => void) {
  listeners.add(tell);
  return () => void listeners.delete(tell);
}

function output(wake = true): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined" || !soundIsOn()) return null;
  try {
    if (!context) {
      const Make = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Make) return null;
      context = new Make();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    }
    if (wake && context.state === "suspended") void context.resume();
    return master ? { ctx: context, out: master } : null;
  } catch {
    return null;
  }
}

/** Opening the sound card can hold the page for half a second: done while nothing moves, so that the first click answers at once. */
export function prepareSound() {
  output(false);
}

interface Note {
  /** Hertz at the start, and at the end when it slides. */
  from: number;
  to?: number;
  /** Seconds after the sound starts. */
  at?: number;
  length: number;
  volume: number;
  shape?: OscillatorType;
}

function tone(ctx: AudioContext, out: AudioNode, { from, to = from, at = 0, length, volume, shape = "sine" }: Note) {
  const start = ctx.currentTime + at;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(from, start);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(out);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

/** A breath of filtered noise: the body of a click, or air moving. */
function air(ctx: AudioContext, out: AudioNode, { at = 0, length, volume, from, to }: { at?: number; length: number; volume: number; from: number; to: number }) {
  const start = ctx.currentTime + at;
  const size = Math.ceil(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + length * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(filter).connect(gain).connect(out);
  source.start(start);
}

const SOUNDS: Record<Sound, (ctx: AudioContext, out: AudioNode) => void> = {
  /** Any small control: a drop on glass. */
  tap(ctx, out) {
    tone(ctx, out, { from: 1250, to: 900, length: 0.05, volume: 0.05 });
    air(ctx, out, { length: 0.02, volume: 0.02, from: 3800, to: 2400 });
  },
  /** The one main button: rounder and lower. */
  press(ctx, out) {
    tone(ctx, out, { from: 520, to: 330, length: 0.09, volume: 0.09 });
    tone(ctx, out, { from: 1560, to: 1300, length: 0.04, volume: 0.025 });
    air(ctx, out, { length: 0.03, volume: 0.03, from: 2600, to: 1200 });
  },
  toggle(ctx, out) {
    tone(ctx, out, { from: 880, length: 0.05, volume: 0.045 });
    tone(ctx, out, { from: 1320, at: 0.055, length: 0.07, volume: 0.045 });
  },
  /** A panel or a page arriving. */
  open(ctx, out) {
    air(ctx, out, { length: 0.22, volume: 0.035, from: 500, to: 2600 });
    tone(ctx, out, { from: 660, to: 990, length: 0.16, volume: 0.03 });
  },
  /** Saved, billed, sent: three soft bells going up. */
  success(ctx, out) {
    [1046.5, 1318.5, 1568].forEach((from, i) => {
      tone(ctx, out, { from, at: i * 0.075, length: 0.5, volume: 0.05 });
      tone(ctx, out, { from: from * 2, at: i * 0.075, length: 0.22, volume: 0.012 });
    });
  },
  error(ctx, out) {
    tone(ctx, out, { from: 330, to: 290, length: 0.14, volume: 0.07, shape: "triangle" });
    tone(ctx, out, { from: 247, to: 220, at: 0.12, length: 0.2, volume: 0.07, shape: "triangle" });
  },
  /** A machine recognised: a sonar ping with a glassy tail. */
  scan(ctx, out) {
    tone(ctx, out, { from: 1760, length: 0.7, volume: 0.045 });
    tone(ctx, out, { from: 2637, at: 0.09, length: 0.55, volume: 0.022 });
    air(ctx, out, { length: 0.3, volume: 0.02, from: 6000, to: 1500 });
  },
  /** A figure counting, a line added to an invoice. */
  tick(ctx, out) {
    tone(ctx, out, { from: 1900, to: 1500, length: 0.03, volume: 0.03 });
  },
  whoosh(ctx, out) {
    air(ctx, out, { length: 0.5, volume: 0.05, from: 300, to: 4200 });
  },
};

export function play(sound: Sound) {
  // Browsers stay silent until the page is touched: a sound kept for later would come at the wrong moment.
  if (typeof navigator !== "undefined" && navigator.userActivation?.hasBeenActive === false) return;
  const ready = output();
  if (ready) SOUNDS[sound](ready.ctx, ready.out);
}

/** A short buzz on phones that have one, with the sound or without it. */
export function buzz(ms = 8) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      // Not allowed here: nothing to do.
    }
  }
}
