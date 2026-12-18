/**
 * Every sound in the game, synthesised in WebAudio (no asset files).
 *
 * The one-shot builders take `(ctx, out, when)`: they create their nodes, schedule
 * them at `when` (in `ctx.currentTime` seconds), connect them to `out` and stop
 * every source they start. The music box and the wind are controllers: they keep
 * running until they are told to stop.
 */

/** The one-shot sounds. */
export type OneShot = 'shutter' | 'bell' | 'tram' | 'paperTear';

/** The wind during a gust: announced, blowing, then gone. */
export type WindLevel = 'warning' | 'gust' | 'calm';

/** Peak gains (the master is 1, with a compressor after it). */
export const LEVELS = {
  musicBox: 0.12,
  shutter: 0.45,
  bell: 0.35,
  tram: 0.4,
  paperTear: 0.4,
  windWarning: 0.14,
  windGust: 0.3,
} as const;

const NOISE_SECONDS = 2;
/** Exponential ramps cannot reach 0. */
const SILENT = 0.0001;

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** One shared 2 s white-noise buffer per context, created on first use. */
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    const length = Math.floor(ctx.sampleRate * NOISE_SECONDS);
    buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

function noise(ctx: BaseAudioContext, loop = false): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = loop;
  return src;
}

/** A random offset into the noise buffer, so repeated sounds differ a little. */
function offset(length: number): number {
  return Math.random() * Math.max(0, NOISE_SECONDS - length);
}

/** Starts `src` at `when` for `length` seconds, then disconnects it and its chain. */
function playFor(
  src: AudioScheduledSourceNode,
  when: number,
  length: number,
  chain: AudioNode[],
  startOffset?: number,
): void {
  src.onended = () => [src, ...chain].forEach((n) => n.disconnect());
  if (startOffset === undefined) src.start(when);
  else (src as AudioBufferSourceNode).start(when, startOffset);
  src.stop(when + length);
}

// --- One-shots ------------------------------------------------------------------

/** The camera: two short band-passed noise clicks, mirror slap then shutter. */
export function shutter(ctx: BaseAudioContext, out: AudioNode, when: number): void {
  const clicks = [
    { at: 0, freq: 2600, peak: LEVELS.shutter },
    { at: 0.06, freq: 1700, peak: LEVELS.shutter * 0.8 },
  ];
  for (const click of clicks) {
    const t = when + click.at;
    const src = noise(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = click.freq;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(click.peak, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(SILENT, t + 0.045);
    src.connect(filter).connect(gain).connect(out);
    playFor(src, t, 0.06, [filter, gain], offset(0.06));
  }
}

interface Tone {
  ratio: number;
  amp: number;
}

/** One strike of a bell: sine partials with exponential decays (higher ones die faster). */
function strike(
  ctx: BaseAudioContext,
  out: AudioNode,
  when: number,
  base: number,
  partials: readonly Tone[],
  decay: number,
  peak: number,
): void {
  partials.forEach((p, i) => {
    const length = decay / (1 + i * 0.5);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = base * p.ratio;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak * p.amp, when + 0.004);
    gain.gain.exponentialRampToValueAtTime(SILENT, when + length);
    osc.connect(gain).connect(out);
    playFor(osc, when, length + 0.02, [gain]);
  });
}

const BELL_PARTIALS: readonly Tone[] = [
  { ratio: 1, amp: 1 },
  { ratio: 2.76, amp: 0.45 },
  { ratio: 5.4, amp: 0.2 },
];

/** The little bell (zvoneček), "Cink cink": two strikes of inharmonic partials. */
export function bell(ctx: BaseAudioContext, out: AudioNode, when: number): void {
  strike(ctx, out, when, 1320, BELL_PARTIALS, 1.5, LEVELS.bell);
  strike(ctx, out, when + 0.24, 1320, BELL_PARTIALS, 1.5, LEVELS.bell * 0.85);
}

const TRAM_PARTIALS: readonly Tone[] = [
  { ratio: 1, amp: 1 },
  { ratio: 2.32, amp: 0.5 },
  { ratio: 4.25, amp: 0.25 },
];

/** The tram: a metallic "ding-ding" over a short low rumble. */
export function tram(ctx: BaseAudioContext, out: AudioNode, when: number): void {
  strike(ctx, out, when, 640, TRAM_PARTIALS, 1.1, LEVELS.tram);
  strike(ctx, out, when + 0.32, 640, TRAM_PARTIALS, 1.1, LEVELS.tram);

  const src = noise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 160;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(LEVELS.tram * 0.8, when + 0.4);
  gain.gain.setValueAtTime(LEVELS.tram * 0.8, when + 0.7);
  gain.gain.exponentialRampToValueAtTime(SILENT, when + 1.9);
  src.connect(filter).connect(gain).connect(out);
  playFor(src, when, 1.95, [filter, gain], 0);
}

/** Paper tearing: band-passed noise with a crackly, jittered envelope and a rising filter. */
export function paperTear(ctx: BaseAudioContext, out: AudioNode, when: number): void {
  const length = 0.4;
  const src = noise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(900, when);
  filter.frequency.exponentialRampToValueAtTime(3200, when + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, when);
  const step = 0.015;
  for (let t = step; t < length; t += step) {
    // A swell that fades at the end, broken into random crackles.
    const swell = Math.sin((Math.PI * t) / length);
    gain.gain.setValueAtTime(LEVELS.paperTear * swell * (0.35 + 0.65 * Math.random()), when + t);
  }
  gain.gain.setValueAtTime(0, when + length);
  src.connect(filter).connect(gain).connect(out);
  playFor(src, when, length + 0.02, [filter, gain], offset(length));
}

export const ONE_SHOTS: Record<
  OneShot,
  (ctx: BaseAudioContext, out: AudioNode, when: number) => void
> = { shutter, bell, tram, paperTear };

// --- Music box ----------------------------------------------------------------------

/** Tichá noc (Franz Xaver Gruber, 1818, public domain): [semitones above C5, eighths]. */
// prettier-ignore
export const MELODY: readonly (readonly [number | null, number])[] = [
  [7, 3], [9, 1], [7, 2], [4, 6],
  [7, 3], [9, 1], [7, 2], [4, 6],
  [14, 4], [14, 2], [11, 6],
  [12, 4], [12, 2], [7, 6],
  [9, 4], [9, 2], [12, 3], [11, 1], [9, 2], [7, 3], [9, 1], [7, 2], [4, 6],
  [9, 4], [9, 2], [12, 3], [11, 1], [9, 2], [7, 3], [9, 1], [7, 2], [4, 6],
  [14, 4], [14, 2], [17, 3], [14, 1], [11, 2], [12, 6], [16, 6],
  [12, 2], [7, 2], [4, 2], [7, 3], [5, 1], [2, 2], [0, 6],
  [null, 12], // a breath before it starts again
];

/** A slow lullaby: one eighth note in seconds. */
export const EIGHTH = 0.3;
const C5 = 523.25;
/** How far ahead notes are scheduled, and how often the scheduler wakes. */
export const LOOK_AHEAD = 1;
export const SCHEDULE_MS = 250;

const COMB: readonly { ratio: number; amp: number; decay: number }[] = [
  { ratio: 1, amp: 1, decay: 1.6 },
  { ratio: 2, amp: 0.3, decay: 0.7 },
  { ratio: 4, amp: 0.1, decay: 0.3 },
];

export interface MusicLoop {
  readonly playing: boolean;
  start(): void;
  /** Fades out over `fadeMs` and stops every note already scheduled. */
  stop(fadeMs?: number): void;
}

/** The music-box loop: Tichá noc, high and slow, scheduled a second ahead. */
export function musicBox(ctx: BaseAudioContext, out: AudioNode): MusicLoop {
  let bus: GainNode | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let index = 0;
  let next = 0;
  /** Notes still sounding or scheduled, with their natural end time. */
  const notes = new Map<OscillatorNode, number>();

  const note = (bus: GainNode, semitone: number, when: number): void => {
    const freq = C5 * 2 ** (semitone / 12);
    for (const p of COMB) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * p.ratio;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(0.8 * p.amp, when + 0.006);
      gain.gain.exponentialRampToValueAtTime(SILENT, when + p.decay);
      osc.connect(gain).connect(bus);
      const end = when + p.decay + 0.02;
      notes.set(osc, end);
      osc.onended = () => {
        notes.delete(osc);
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(when);
      osc.stop(end);
    }
  };

  const schedule = (): void => {
    if (!bus) return;
    const now = ctx.currentTime;
    // After a stall (a throttled timer) skip ahead instead of bursting out late notes.
    if (next < now) next = now + 0.05;
    while (next < now + LOOK_AHEAD) {
      const [semitone, eighths] = MELODY[index];
      if (semitone !== null) note(bus, semitone, next);
      next += eighths * EIGHTH;
      index = (index + 1) % MELODY.length;
    }
  };

  return {
    get playing() {
      return bus !== null;
    },
    start() {
      if (bus) return;
      const now = ctx.currentTime;
      bus = ctx.createGain();
      bus.gain.setValueAtTime(0, now);
      bus.gain.setTargetAtTime(LEVELS.musicBox, now, 0.3);
      bus.connect(out);
      index = 0;
      next = now + 0.1;
      schedule();
      timer = setInterval(schedule, SCHEDULE_MS);
    },
    stop(fadeMs = 800) {
      if (!bus) return;
      clearInterval(timer);
      timer = undefined;
      const now = ctx.currentTime;
      const fade = fadeMs / 1000;
      const old = bus;
      bus = null;
      old.gain.cancelScheduledValues(now);
      old.gain.setTargetAtTime(0, now, fade / 4);
      setTimeout(() => old.disconnect(), fadeMs + 100);
      // Cut only the notes that would ring past the fade. Older WebKit throws on a
      // second stop(), so each is guarded and the cleanup above is already scheduled.
      for (const [osc, end] of notes) {
        if (end <= now + fade) continue;
        try {
          osc.stop(now + fade);
        } catch {
          // The note keeps its own (earlier) stop; the faded bus silences it.
        }
      }
      notes.clear();
    },
  };
}

// --- Wind -------------------------------------------------------------------------------

export interface Wind {
  /** True while the noise source runs (from a warning until the calm has faded). */
  readonly active: boolean;
  level(level: WindLevel): void;
}

/** Sustained wind: looped noise → band-pass with a slow LFO sweep → gain. */
export function wind(ctx: BaseAudioContext, out: AudioNode): Wind {
  let voice: { src: AudioBufferSourceNode; lfo: OscillatorNode; gain: GainNode } | null = null;

  const begin = (): NonNullable<typeof voice> => {
    const now = ctx.currentTime;
    const src = noise(ctx, true);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.8;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.17;
    const depth = ctx.createGain();
    depth.gain.value = 260;
    lfo.connect(depth).connect(filter.frequency);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    src.connect(filter).connect(gain).connect(out);
    src.onended = () => [src, filter, gain, lfo, depth].forEach((n) => n.disconnect());
    src.start(now, offset(0));
    lfo.start(now);
    return { src, lfo, gain };
  };

  return {
    get active() {
      return voice !== null;
    },
    level(level) {
      const now = ctx.currentTime;
      if (level === 'calm') {
        if (!voice) return;
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setTargetAtTime(0, now, 0.2);
        voice.src.stop(now + 0.8);
        voice.lfo.stop(now + 0.8);
        voice = null;
        return;
      }
      voice ??= begin();
      const g = voice.gain.gain;
      g.cancelScheduledValues(now);
      if (level === 'warning') g.setTargetAtTime(LEVELS.windWarning, now, 0.5);
      else g.setTargetAtTime(LEVELS.windGust, now, 0.15);
    },
  };
}
