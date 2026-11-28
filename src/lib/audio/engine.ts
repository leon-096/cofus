// Cofus soundscape engine — every sound is synthesized live with Web Audio.
// No audio assets, works offline, runs entirely client-side.
import type { AlertSoundId, SoundDef, SoundCategory } from "@/lib/types";

export const SOUNDS: SoundDef[] = [
  { id: "rain", name: "Rain", category: "weather", hint: "Steady rainfall on the window" },
  { id: "heavy-rain", name: "Heavy Rain", category: "weather", hint: "A real downpour" },
  { id: "thunderstorm", name: "Thunderstorm", category: "weather", hint: "Rain with distant thunder" },
  { id: "wind", name: "Wind", category: "weather", hint: "Slow wandering gusts" },
  { id: "ocean", name: "Ocean Waves", category: "nature", hint: "Swell and wash of the sea" },
  { id: "stream", name: "Forest Stream", category: "nature", hint: "Bright water over stones" },
  { id: "birds", name: "Birds", category: "nature", hint: "Morning chirps in the trees" },
  { id: "crickets", name: "Crickets", category: "nature", hint: "A warm summer night" },
  { id: "underwater", name: "Underwater", category: "nature", hint: "Muffled deep calm" },
  { id: "fireplace", name: "Fireplace", category: "interior", hint: "Crackle of a wood fire" },
  { id: "campfire", name: "Campfire", category: "interior", hint: "Open-air fire, extra pops" },
  { id: "cafe", name: "Bustling Cafe", category: "interior", hint: "Chatter, cups, life" },
  { id: "keyboard", name: "Keyboard", category: "interior", hint: "Someone typing nearby" },
  { id: "clock", name: "Wall Clock", category: "interior", hint: "Tick and tock" },
  { id: "fan", name: "Fan", category: "interior", hint: "Steady cooling drone" },
  { id: "train", name: "Night Train", category: "lifestyle", hint: "Rails and low rumble" },
  { id: "airplane", name: "Airplane Cabin", category: "lifestyle", hint: "Cruising at altitude" },
  { id: "space-hum", name: "Deep Space Hum", category: "lifestyle", hint: "A slow spaceship drone" },
  { id: "white-noise", name: "White Noise", category: "focus", hint: "Flat, even static" },
  { id: "pink-noise", name: "Pink Noise", category: "focus", hint: "Softer, balanced static" },
  { id: "brown-noise", name: "Brown Noise", category: "focus", hint: "Deep and rumbling" },
  { id: "binaural-alpha", name: "Alpha Beats 10Hz", category: "focus", hint: "Binaural focus aid, headphones" },
];

export const SOUND_CATEGORIES: { id: SoundCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "focus", label: "Focus" },
  { id: "nature", label: "Nature" },
  { id: "weather", label: "Weather" },
  { id: "interior", label: "Interior" },
  { id: "lifestyle", label: "Lifestyle" },
];

// ── helpers ──────────────────────────────────────────────────────────────────

type Layer = {
  gain: GainNode;
  nodes: AudioNode[];
  timers: ReturnType<typeof setTimeout>[];
  stopped: boolean;
};

function makeNoiseBuffer(ctx: AudioContext, kind: "white" | "pink" | "brown", seconds = 4): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  if (kind === "white") {
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  } else if (kind === "pink") {
    // Paul Kellet's pink noise approximation
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
  } else {
    // brown: integrated white
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      data[i] = last * 3.5;
    }
  }
  return buf;
}

function noiseSource(ctx: AudioContext, kind: "white" | "pink" | "brown"): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = makeNoiseBuffer(ctx, kind);
  src.loop = true;
  return src;
}

function lfo(ctx: AudioContext, hz: number, depth: number, target: AudioParam, base: number): OscillatorNode {
  const osc = ctx.createOscillator();
  osc.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.value = depth;
  target.value = base;
  osc.connect(g).connect(target);
  osc.start();
  return osc;
}

function ping(
  ctx: AudioContext, dest: AudioNode,
  freq: number, dur: number, vol: number, type: OscillatorType = "sine", pan = 0,
): void {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  osc.connect(g).connect(p).connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// ── the engine ───────────────────────────────────────────────────────────────

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private layers = new Map<string, Layer>();

  private ensure(): AudioContext {
    if (!this.ctx) {
      const AC: typeof AudioContext | undefined =
        typeof window !== "undefined"
          ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          : undefined;
      if (!AC) throw new Error("Web Audio not supported");
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  isPlaying(id: string): boolean {
    return this.layers.has(id);
  }

  activeIds(): string[] {
    return [...this.layers.keys()];
  }

  toggle(id: string, volume: number): boolean {
    if (this.layers.has(id)) {
      this.stop(id);
      return false;
    }
    this.start(id, volume);
    return true;
  }

  start(id: string, volume: number): void {
    if (typeof window === "undefined") return;
    if (this.layers.has(id)) return;
    try {
      const ctx = this.ensure();
      const gain = ctx.createGain();
      gain.gain.value = volume;
      gain.connect(this.master!);
      const layer: Layer = { gain, nodes: [], timers: [], stopped: false };
      this.layers.set(id, layer);
      BUILDERS[id]?.(ctx, layer);
    } catch {
      this.layers.delete(id);
    }
  }

  setVolume(id: string, volume: number): void {
    const layer = this.layers.get(id);
    if (layer && this.ctx) {
      layer.gain.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.04);
    }
  }

  stop(id: string): void {
    const layer = this.layers.get(id);
    if (!layer || !this.ctx) return;
    layer.stopped = true;
    for (const t of layer.timers) clearTimeout(t);
    try {
      layer.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      window.setTimeout(() => {
        for (const n of layer.nodes) n.disconnect();
        layer.gain.disconnect();
      }, 400);
    } catch {
      // already gone
    }
    this.layers.delete(id);
  }

  stopAll(): void {
    for (const id of [...this.layers.keys()]) this.stop(id);
  }

  /** One-shot alarm. Fire-and-forget; safe to call anywhere. */
  playAlert(sound: AlertSoundId, volume: number): void {
    if (typeof window === "undefined") return;
    try {
      const ctx = this.ensure();
      const g = ctx.createGain();
      g.gain.value = volume;
      g.connect(ctx.destination);
      const t = ctx.currentTime;
      if (sound === "sparkle") {
        [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
          const o = ctx.createOscillator();
          const og = ctx.createGain();
          o.frequency.value = f;
          og.gain.setValueAtTime(0, t + i * 0.12);
          og.gain.linearRampToValueAtTime(0.5, t + i * 0.12 + 0.02);
          og.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.5);
          o.connect(og).connect(g);
          o.start(t + i * 0.12);
          o.stop(t + i * 0.12 + 0.6);
        });
      } else if (sound === "chime") {
        [523.25, 659.25, 783.99].forEach((f, i) => {
          const o = ctx.createOscillator();
          o.type = "triangle";
          const og = ctx.createGain();
          o.frequency.value = f;
          og.gain.setValueAtTime(0, t + i * 0.18);
          og.gain.linearRampToValueAtTime(0.5, t + i * 0.18 + 0.01);
          og.gain.exponentialRampToValueAtTime(0.001, t + i * 0.18 + 1.2);
          o.connect(og).connect(g);
          o.start(t + i * 0.18);
          o.stop(t + i * 0.18 + 1.3);
        });
      } else if (sound === "bell") {
        [660, 1320, 1980].forEach((f, i) => {
          const o = ctx.createOscillator();
          const og = ctx.createGain();
          o.frequency.value = f;
          og.gain.setValueAtTime(i === 0 ? 0.6 : 0.25 / (i + 1), t);
          og.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
          o.connect(og).connect(g);
          o.start(t);
          o.stop(t + 2.3);
        });
      } else if (sound === "beep") {
        for (let i = 0; i < 3; i++) {
          const o = ctx.createOscillator();
          o.type = "square";
          const og = ctx.createGain();
          o.frequency.value = 880;
          og.gain.setValueAtTime(0, t + i * 0.3);
          og.gain.linearRampToValueAtTime(0.35, t + i * 0.3 + 0.01);
          og.gain.setValueAtTime(0.35, t + i * 0.3 + 0.14);
          og.gain.linearRampToValueAtTime(0, t + i * 0.3 + 0.16);
          o.connect(og).connect(g);
          o.start(t + i * 0.3);
          o.stop(t + i * 0.3 + 0.2);
        }
      } else {
        // gong
        const o = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        const og = ctx.createGain();
        o.frequency.setValueAtTime(196, t);
        o.frequency.exponentialRampToValueAtTime(180, t + 3);
        o2.frequency.value = 392.4;
        const og2 = ctx.createGain();
        og2.gain.setValueAtTime(0.2, t);
        og2.gain.exponentialRampToValueAtTime(0.001, t + 2);
        og.gain.setValueAtTime(0.7, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 3.5);
        o.connect(og).connect(g);
        o2.connect(og2).connect(g);
        o.start(t); o.stop(t + 3.6);
        o2.start(t); o2.stop(t + 2.1);
      }
    } catch {
      // never break the timer over audio
    }
  }
}

export const soundEngine = new SoundEngine();

// ── per-sound builders ───────────────────────────────────────────────────────

type Builder = (ctx: AudioContext, layer: Layer) => void;

const noiseChain = (
  ctx: AudioContext, layer: Layer, kind: "white" | "pink" | "brown",
  filter: BiquadFilterNode, baseGain = 1,
): AudioBufferSourceNode => {
  const src = noiseSource(ctx, kind);
  const g = ctx.createGain();
  g.gain.value = baseGain;
  src.connect(filter).connect(g).connect(layer.gain);
  src.start();
  layer.nodes.push(src, filter, g);
  return src;
};

const later = (layer: Layer, ms: number, fn: () => void): void => {
  const t = setTimeout(() => {
    if (!layer.stopped) fn();
  }, ms);
  layer.timers.push(t);
};

const BUILDERS: Record<string, Builder> = {
  rain: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = 1600; f.Q.value = 0.4;
    noiseChain(ctx, layer, "pink", f, 2.2);
    const f2 = ctx.createBiquadFilter();
    f2.type = "highpass"; f2.frequency.value = 4000;
    noiseChain(ctx, layer, "white", f2, 0.12);
  },
  "heavy-rain": (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 0.3;
    noiseChain(ctx, layer, "pink", f, 3.2);
    const f2 = ctx.createBiquadFilter();
    f2.type = "lowpass"; f2.frequency.value = 300;
    noiseChain(ctx, layer, "brown", f2, 1.4);
  },
  thunderstorm: (ctx, layer) => {
    BUILDERS["heavy-rain"](ctx, layer);
    const rumble = () => {
      if (layer.stopped) return;
      const t = ctx.currentTime;
      const src = noiseSource(ctx, "brown");
      const f = ctx.createBiquadFilter();
      f.type = "lowpass"; f.frequency.value = 120;
      const g = ctx.createGain();
      const dur = 3 + Math.random() * 4;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(2.4 + Math.random() * 1.6, t + 0.4);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(layer.gain);
      src.start(t); src.stop(t + dur + 0.1);
      layer.timers.push(setTimeout(() => src.disconnect(), (dur + 1) * 1000));
      later(layer, 12000 + Math.random() * 25000, rumble);
    };
    later(layer, 3000 + Math.random() * 8000, rumble);
  },
  wind: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.Q.value = 1.4;
    noiseChain(ctx, layer, "pink", f, 2.4);
    lfo(ctx, 0.07, 500, f.frequency, 700);
    lfo(ctx, 0.03, 500, f.frequency, 0);
    const swell = lfo(ctx, 0.11, 0.35, layer.gain.gain, 1);
    layer.nodes.push(swell);
  },
  ocean: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 550;
    noiseChain(ctx, layer, "brown", f, 2.6);
    const swell = lfo(ctx, 0.08, 0.5, layer.gain.gain, 1.1);
    const swell2 = lfo(ctx, 0.021, 0.25, layer.gain.gain, 1);
    layer.nodes.push(swell, swell2);
    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass"; f2.frequency.value = 1400; f2.Q.value = 0.8;
    noiseChain(ctx, layer, "pink", f2, 0.25);
  },
  stream: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "highpass"; f.frequency.value = 1200;
    noiseChain(ctx, layer, "white", f, 0.9);
    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass"; f2.frequency.value = 3200; f2.Q.value = 1.2;
    noiseChain(ctx, layer, "pink", f2, 1.6);
    lfo(ctx, 0.5, 300, f2.frequency, 3200);
    const blub = () => {
      if (layer.stopped) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(500 + Math.random() * 900, t);
      o.frequency.exponentialRampToValueAtTime(900 + Math.random() * 1400, t + 0.06);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      o.connect(g).connect(layer.gain);
      o.start(t); o.stop(t + 0.1);
      later(layer, 120 + Math.random() * 500, blub);
    };
    later(layer, 300, blub);
  },
  birds: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 900;
    noiseChain(ctx, layer, "pink", f, 0.35);
    const chirp = () => {
      if (layer.stopped) return;
      const n = 2 + Math.floor(Math.random() * 4);
      const base = 2200 + Math.random() * 1800;
      for (let i = 0; i < n; i++) {
        later(layer, i * (90 + Math.random() * 60), () => {
          if (layer.stopped) return;
          const t = ctx.currentTime;
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const p = ctx.createStereoPanner();
          p.pan.value = Math.random() * 1.6 - 0.8;
          o.frequency.setValueAtTime(base, t);
          o.frequency.linearRampToValueAtTime(base + 500 + Math.random() * 700, t + 0.03);
          o.frequency.linearRampToValueAtTime(base - 200, t + 0.07);
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.12, t + 0.012);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          o.connect(g).connect(p).connect(layer.gain);
          o.start(t); o.stop(t + 0.1);
        });
      }
      later(layer, 1500 + Math.random() * 4000, chirp);
    };
    later(layer, 800, chirp);
  },
  crickets: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 700;
    noiseChain(ctx, layer, "brown", f, 0.3);
    const trill = () => {
      if (layer.stopped) return;
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator();
      o.frequency.value = 4200 + Math.random() * 300;
      const g = ctx.createGain();
      const am = ctx.createOscillator();
      am.frequency.value = 28;
      const amg = ctx.createGain();
      amg.gain.value = 0.06;
      am.connect(amg).connect(g.gain);
      const burstLen = 0.4 + Math.random() * 0.8;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.06, t0 + 0.05);
      g.gain.setValueAtTime(0.06, t0 + burstLen - 0.05);
      g.gain.linearRampToValueAtTime(0, t0 + burstLen);
      const p = ctx.createStereoPanner();
      p.pan.value = Math.random() * 1.4 - 0.7;
      o.connect(g).connect(p).connect(layer.gain);
      o.start(t0); o.stop(t0 + burstLen + 0.1);
      am.start(t0); am.stop(t0 + burstLen + 0.1);
      layer.nodes.push(o, am);
      later(layer, 600 + Math.random() * 2500, trill);
    };
    later(layer, 400, trill);
    later(layer, 2200, trill);
  },
  underwater: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 260;
    noiseChain(ctx, layer, "brown", f, 2.6);
    lfo(ctx, 0.13, 90, f.frequency, 260);
    const blub = () => {
      if (layer.stopped) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(320 + Math.random() * 180, t);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.18);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(layer.gain);
      o.start(t); o.stop(t + 0.3);
      later(layer, 2500 + Math.random() * 5000, blub);
    };
    later(layer, 2000, blub);
  },
  fireplace: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 380;
    noiseChain(ctx, layer, "brown", f, 2.2);
    const crackle = () => {
      if (layer.stopped) return;
      const t = ctx.currentTime;
      const src = noiseSource(ctx, "white");
      const bf = ctx.createBiquadFilter();
      bf.type = "bandpass"; bf.frequency.value = 1800 + Math.random() * 2500; bf.Q.value = 2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.25 + Math.random() * 0.5, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      src.connect(bf).connect(g).connect(layer.gain);
      src.start(t, Math.random() * 3); src.stop(t + 0.05);
      layer.timers.push(setTimeout(() => src.disconnect(), 200));
      later(layer, 60 + Math.random() * 700, crackle);
    };
    later(layer, 200, crackle);
  },
  campfire: (ctx, layer) => {
    BUILDERS.fireplace(ctx, layer);
    const pop = () => {
      if (layer.stopped) return;
      ping(ctx, layer.gain, 300 + Math.random() * 500, 0.06, 0.12, "triangle");
      later(layer, 1500 + Math.random() * 4000, pop);
    };
    later(layer, 1500, pop);
  },
  cafe: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass"; f.frequency.value = 480; f.Q.value = 0.7;
    noiseChain(ctx, layer, "brown", f, 2.4);
    const wobble = lfo(ctx, 0.35, 0.15, layer.gain.gain, 1);
    layer.nodes.push(wobble);
    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass"; f2.frequency.value = 1600; f2.Q.value = 0.5;
    noiseChain(ctx, layer, "pink", f2, 0.9);
    const clink = () => {
      if (layer.stopped) return;
      ping(ctx, layer.gain, 1900 + Math.random() * 900, 0.25, 0.05, "sine", Math.random() - 0.5);
      later(layer, 4000 + Math.random() * 9000, clink);
    };
    later(layer, 2500, clink);
  },
  keyboard: (ctx, layer) => {
    const click = () => {
      if (layer.stopped) return;
      const t = ctx.currentTime;
      const src = noiseSource(ctx, "white");
      const bf = ctx.createBiquadFilter();
      bf.type = "bandpass"; bf.frequency.value = 3800 + Math.random() * 2200; bf.Q.value = 6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5 + Math.random() * 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
      const p = ctx.createStereoPanner();
      p.pan.value = Math.random() * 0.6 - 0.3;
      src.connect(bf).connect(g).connect(p).connect(layer.gain);
      src.start(t, Math.random() * 3); src.stop(t + 0.03);
      layer.timers.push(setTimeout(() => src.disconnect(), 200));
      later(layer, 70 + Math.random() * 350, click);
    };
    later(layer, 300, click);
  },
  clock: (ctx, layer) => {
    let tick = false;
    const beat = () => {
      if (layer.stopped) return;
      tick = !tick;
      ping(ctx, layer.gain, tick ? 2400 : 1900, 0.03, 0.3, "square");
      later(layer, 1000, beat);
    };
    later(layer, 1000, beat);
  },
  fan: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 320; f.Q.value = 0.8;
    noiseChain(ctx, layer, "white", f, 1.6);
    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass"; f2.frequency.value = 118; f2.Q.value = 4;
    noiseChain(ctx, layer, "brown", f2, 2.2);
    lfo(ctx, 8, 0.04, layer.gain.gain, 1);
  },
  train: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 160;
    noiseChain(ctx, layer, "brown", f, 2.4);
    const clackSet = () => {
      if (layer.stopped) return;
      const clack = (delay: number) => {
        later(layer, delay, () => {
          if (layer.stopped) return;
          ping(ctx, layer.gain, 160 + Math.random() * 60, 0.05, 0.4, "square");
          ping(ctx, layer.gain, 90, 0.07, 0.3, "triangle");
        });
      };
      clack(0); clack(140); clack(720); clack(860);
      later(layer, 1450, clackSet);
    };
    later(layer, 500, clackSet);
  },
  airplane: (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 220;
    noiseChain(ctx, layer, "brown", f, 2.8);
    const f2 = ctx.createBiquadFilter();
    f2.type = "lowpass"; f2.frequency.value = 500;
    noiseChain(ctx, layer, "white", f2, 0.5);
    lfo(ctx, 0.3, 0.06, layer.gain.gain, 1);
  },
  "space-hum": (ctx, layer) => {
    const o1 = ctx.createOscillator();
    o1.frequency.value = 50;
    const o2 = ctx.createOscillator();
    o2.frequency.value = 75.3;
    const g1 = ctx.createGain(); g1.gain.value = 0.25;
    const g2 = ctx.createGain(); g2.gain.value = 0.12;
    o1.connect(g1).connect(layer.gain);
    o2.connect(g2).connect(layer.gain);
    o1.start(); o2.start();
    layer.nodes.push(o1, o2, g1, g2);
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 100;
    noiseChain(ctx, layer, "brown", f, 2);
    lfo(ctx, 0.05, 0.15, layer.gain.gain, 1);
  },
  "white-noise": (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "allpass";
    noiseChain(ctx, layer, "white", f, 0.55);
  },
  "pink-noise": (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "allpass";
    noiseChain(ctx, layer, "pink", f, 1.4);
  },
  "brown-noise": (ctx, layer) => {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass"; f.frequency.value = 700;
    noiseChain(ctx, layer, "brown", f, 1.6);
  },
  "binaural-alpha": (ctx, layer) => {
    const mk = (freq: number, pan: number) => {
      const o = ctx.createOscillator();
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      o.connect(g).connect(p).connect(layer.gain);
      o.start();
      layer.nodes.push(o, g, p);
    };
    mk(200, -1);
    mk(210, 1);
  },
};
