import {
  FakeAudioContext,
  FakeBufferSource,
  FakeGain,
  FakeNode,
  asContext,
  reaches,
} from './fake-audio-context';
import {
  EIGHTH,
  LEVELS,
  LOOK_AHEAD,
  MELODY,
  ONE_SHOTS,
  OneShot,
  SCHEDULE_MS,
  musicBox,
  noiseBuffer,
  wind,
} from './synth';

let fake: FakeAudioContext;
let out: FakeNode;

beforeEach(() => {
  fake = new FakeAudioContext();
  out = new FakeNode('out');
});

describe('one-shots', () => {
  const names = Object.keys(ONE_SHOTS) as OneShot[];

  it.each(names)('%s schedules sources at `when` that all stop and reach the output', (name) => {
    ONE_SHOTS[name](asContext(fake), out as unknown as AudioNode, 5);
    const sources = fake.sources();
    expect(sources.length).toBeGreaterThan(0);
    for (const src of sources) {
      expect(src.startedAt).toBeGreaterThanOrEqual(5);
      expect(src.stoppedAt).not.toBeNull();
      expect(src.stoppedAt!).toBeGreaterThan(src.startedAt!);
      expect(src.stoppedAt!).toBeLessThan(5 + 3);
      expect(reaches(src, out)).toBe(true);
    }
  });

  it.each(names)('%s disconnects its nodes when it ends', (name) => {
    ONE_SHOTS[name](asContext(fake), out as unknown as AudioNode, 0);
    fake.sources().forEach((s) => s.end());
    for (const node of fake.nodes) expect(node.disconnected).toBe(true);
  });

  it('the bell strikes twice with inharmonic partials', () => {
    ONE_SHOTS.bell(asContext(fake), out as unknown as AudioNode, 0);
    const oscs = fake.oscillators();
    expect(new Set(oscs.map((o) => o.startedAt)).size).toBe(2);
    const freqs = oscs.filter((o) => o.startedAt === 0).map((o) => o.frequency.value);
    expect(freqs[1] / freqs[0]).toBeCloseTo(2.76);
    expect(freqs[2] / freqs[0]).toBeCloseTo(5.4);
  });

  it('shares one noise buffer per context', () => {
    ONE_SHOTS.shutter(asContext(fake), out as unknown as AudioNode, 0);
    ONE_SHOTS.tram(asContext(fake), out as unknown as AudioNode, 0);
    expect(fake.buffers).toBe(1);
    expect(noiseBuffer(asContext(fake))).toBe(fake.of(FakeBufferSource)[0].buffer);
    expect(noiseBuffer(asContext(new FakeAudioContext()))).not.toBe(noiseBuffer(asContext(fake)));
  });
});

describe('musicBox', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const starts = () =>
    fake
      .oscillators()
      .map((o) => o.startedAt!)
      .filter((t, i, all) => all.indexOf(t) === i);

  it('schedules notes only inside its look-ahead window', () => {
    const loop = musicBox(asContext(fake), out as unknown as AudioNode);
    loop.start();
    expect(loop.playing).toBe(true);
    expect(starts().length).toBeGreaterThan(0);
    expect(Math.max(...starts())).toBeLessThan(LOOK_AHEAD);

    fake.currentTime = 3;
    vi.advanceTimersByTime(SCHEDULE_MS);
    expect(Math.max(...starts())).toBeLessThan(3 + LOOK_AHEAD);
    expect(Math.max(...starts())).toBeGreaterThan(2);
    // Each note is a comb: a sine plus its 2nd and 4th partials.
    const first = fake.oscillators().filter((o) => o.startedAt === starts()[0]);
    expect(first.map((o) => o.frequency.value / first[0].frequency.value)).toEqual([1, 2, 4]);
  });

  it('plays Tichá noc in order and loops', () => {
    const loop = musicBox(asContext(fake), out as unknown as AudioNode);
    loop.start();
    const total = MELODY.reduce((sum, [, eighths]) => sum + eighths, 0) * EIGHTH;
    for (let t = 0; t < total + 2; t += 0.25) {
      fake.currentTime = t;
      vi.advanceTimersByTime(SCHEDULE_MS);
    }
    const notes = MELODY.filter(([s]) => s !== null).length;
    // Played once through, and the loop has begun again.
    expect(starts().length).toBeGreaterThan(notes);
    const gaps = starts()
      .slice(0, 4)
      .map((t, i, all) => (i ? +(t - all[i - 1]).toFixed(3) : 0));
    expect(gaps).toEqual([0, 3 * EIGHTH, 1 * EIGHTH, 2 * EIGHTH].map((g) => +g.toFixed(3)));
  });

  it('stop() fades the bus, stops scheduled notes and schedules no more', () => {
    const loop = musicBox(asContext(fake), out as unknown as AudioNode);
    loop.start();
    const bus = fake.of(FakeGain)[0];
    expect(bus.gain.value).toBe(LEVELS.musicBox);
    loop.stop(500);
    expect(loop.playing).toBe(false);
    expect(bus.gain.value).toBe(0);
    for (const osc of fake.oscillators()) expect(osc.stoppedAt).toBeLessThanOrEqual(0.5);
    const count = fake.oscillators().length;
    fake.currentTime = 5;
    vi.advanceTimersByTime(SCHEDULE_MS * 4);
    expect(fake.oscillators().length).toBe(count);
    vi.advanceTimersByTime(1000);
    expect(bus.disconnected).toBe(true);
    loop.stop(); // safe twice
  });

  it('stop() cuts only notes that ring past the fade and survives a throwing stop()', () => {
    const loop = musicBox(asContext(fake), out as unknown as AudioNode);
    loop.start();
    const before = new Map(fake.oscillators().map((o) => [o, o.stoppedAt!]));
    const fade = 0.5;
    // Older WebKit: a second stop() throws.
    const throwing = fake.oscillators().find((o) => before.get(o)! > fade)!;
    throwing.stop = () => {
      throw new Error('InvalidStateError');
    };
    expect(() => loop.stop(fade * 1000)).not.toThrow();
    for (const [osc, end] of before) {
      if (osc === throwing) continue;
      expect(osc.stoppedAt).toBe(end <= fade ? end : fade);
    }
    expect(loop.playing).toBe(false);
    vi.advanceTimersByTime(fade * 1000 + 100);
    expect(fake.of(FakeGain).find((g) => g.gain.value === 0 && g.disconnected)).toBeTruthy();
  });

  it('can start again after a stop, from the top', () => {
    const loop = musicBox(asContext(fake), out as unknown as AudioNode);
    loop.start();
    loop.start(); // no second bus
    expect(fake.of(FakeGain).filter((g) => g.connections.includes(out)).length).toBe(1);
    loop.stop(0);
    fake.currentTime = 10;
    loop.start();
    expect(loop.playing).toBe(true);
    expect(Math.min(...starts().filter((t) => t >= 10))).toBeCloseTo(10.1);
  });
});

describe('wind', () => {
  const voiceGain = () => fake.of(FakeGain).find((g) => g.connections.includes(out))!;

  it('rises at the warning, peaks in the gust and stops its sources at calm', () => {
    const w = wind(asContext(fake), out as unknown as AudioNode);
    expect(w.active).toBe(false);
    w.level('warning');
    expect(w.active).toBe(true);
    const src = fake.of(FakeBufferSource)[0];
    expect(src.loop).toBe(true);
    expect(src.startedAt).toBe(0);
    expect(voiceGain().gain.value).toBe(LEVELS.windWarning);

    w.level('gust');
    expect(fake.of(FakeBufferSource).length).toBe(1); // the same voice
    expect(voiceGain().gain.value).toBe(LEVELS.windGust);

    fake.currentTime = 4;
    w.level('calm');
    expect(w.active).toBe(false);
    expect(voiceGain().gain.value).toBe(0);
    for (const s of fake.sources()) expect(s.stoppedAt).toBeCloseTo(4.8);
    fake.sources().forEach((s) => s.end());
    expect(fake.nodes.every((n) => n.disconnected)).toBe(true);
  });

  it('a calm without wind, or twice, is safe; a new warning starts a new voice', () => {
    const w = wind(asContext(fake), out as unknown as AudioNode);
    expect(() => w.level('calm')).not.toThrow();
    expect(fake.sources().length).toBe(0);
    w.level('warning');
    w.level('calm');
    expect(() => w.level('calm')).not.toThrow();
    w.level('warning');
    expect(fake.of(FakeBufferSource).length).toBe(2);
    expect(w.active).toBe(true);
  });
});
