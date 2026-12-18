/**
 * A minimal fake of WebAudio for specs (jsdom has none). Nodes record their
 * connections, `start`/`stop` times and param automation. Kept free of `vi` so it
 * type-checks with the app; specs cast it with `asContext()`.
 */

export interface ParamEvent {
  type: 'set' | 'linear' | 'exp' | 'target' | 'cancel';
  value: number;
  time: number;
}

export class FakeParam {
  readonly events: ParamEvent[] = [];
  constructor(public value = 0) {}

  setValueAtTime(value: number, time: number): this {
    this.events.push({ type: 'set', value, time });
    this.value = value;
    return this;
  }
  linearRampToValueAtTime(value: number, time: number): this {
    this.events.push({ type: 'linear', value, time });
    this.value = value;
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number): this {
    if (value <= 0) throw new RangeError('exponential ramp to a non-positive value');
    this.events.push({ type: 'exp', value, time });
    this.value = value;
    return this;
  }
  /** The fake jumps straight to the target. */
  setTargetAtTime(value: number, time: number, _timeConstant: number): this {
    this.events.push({ type: 'target', value, time });
    this.value = value;
    return this;
  }
  cancelScheduledValues(time: number): this {
    this.events.push({ type: 'cancel', value: this.value, time });
    return this;
  }
}

export class FakeNode {
  connections: (FakeNode | FakeParam)[] = [];
  disconnected = false;
  constructor(readonly kind: string) {}

  connect<T extends FakeNode | FakeParam>(target: T): T {
    this.connections.push(target);
    return target;
  }
  disconnect(): void {
    this.connections = [];
    this.disconnected = true;
  }
}

export class FakeGain extends FakeNode {
  readonly gain = new FakeParam(1);
  constructor() {
    super('gain');
  }
}

export class FakeSource extends FakeNode {
  startedAt: number | null = null;
  stoppedAt: number | null = null;
  onended: (() => void) | null = null;

  start(when = 0): void {
    if (this.startedAt !== null) throw new Error('start() called twice');
    this.startedAt = when;
  }
  stop(when = 0): void {
    if (this.startedAt === null) throw new Error('stop() before start()');
    this.stoppedAt = this.stoppedAt === null ? when : Math.min(this.stoppedAt, when);
  }
  /** Simulates the browser firing `ended`. */
  end(): void {
    this.onended?.();
  }
}

export class FakeOscillator extends FakeSource {
  type: OscillatorType = 'sine';
  readonly frequency = new FakeParam(440);
  readonly detune = new FakeParam(0);
  constructor() {
    super('oscillator');
  }
}

export class FakeBufferSource extends FakeSource {
  buffer: FakeBuffer | null = null;
  loop = false;
  readonly playbackRate = new FakeParam(1);
  constructor() {
    super('bufferSource');
  }
}

export class FakeBiquad extends FakeNode {
  type: BiquadFilterType = 'lowpass';
  readonly frequency = new FakeParam(350);
  readonly Q = new FakeParam(1);
  readonly gain = new FakeParam(0);
  constructor() {
    super('biquad');
  }
}

export class FakeCompressor extends FakeNode {
  readonly threshold = new FakeParam(-24);
  readonly knee = new FakeParam(30);
  readonly ratio = new FakeParam(12);
  readonly attack = new FakeParam(0.003);
  readonly release = new FakeParam(0.25);
  constructor() {
    super('compressor');
  }
}

export class FakeBuffer {
  private readonly channels: Float32Array[];
  constructor(
    readonly numberOfChannels: number,
    readonly length: number,
    readonly sampleRate: number,
  ) {
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  get duration(): number {
    return this.length / this.sampleRate;
  }
  getChannelData(channel: number): Float32Array {
    return this.channels[channel];
  }
}

export class FakeAudioContext {
  static instances: FakeAudioContext[] = [];

  state: AudioContextState = 'suspended';
  currentTime = 0;
  /** Low, so the noise buffer stays small in specs. */
  readonly sampleRate = 8000;
  readonly destination = new FakeNode('destination');
  readonly nodes: FakeNode[] = [];
  buffers = 0;
  resumeCalls = 0;
  suspendCalls = 0;

  constructor() {
    FakeAudioContext.instances.push(this);
  }

  resume(): Promise<void> {
    this.resumeCalls++;
    this.state = 'running';
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.suspendCalls++;
    this.state = 'suspended';
    return Promise.resolve();
  }

  createGain(): FakeGain {
    return this.add(new FakeGain());
  }
  createOscillator(): FakeOscillator {
    return this.add(new FakeOscillator());
  }
  createBufferSource(): FakeBufferSource {
    return this.add(new FakeBufferSource());
  }
  createBiquadFilter(): FakeBiquad {
    return this.add(new FakeBiquad());
  }
  createDynamicsCompressor(): FakeCompressor {
    return this.add(new FakeCompressor());
  }
  createBuffer(channels: number, length: number, sampleRate: number): FakeBuffer {
    this.buffers++;
    return new FakeBuffer(channels, length, sampleRate);
  }

  /** Every oscillator and buffer source created so far. */
  sources(): FakeSource[] {
    return this.nodes.filter((n): n is FakeSource => n instanceof FakeSource);
  }
  oscillators(): FakeOscillator[] {
    return this.nodes.filter((n): n is FakeOscillator => n instanceof FakeOscillator);
  }
  of<T extends FakeNode>(kind: new () => T): T[] {
    return this.nodes.filter((n): n is T => n instanceof kind);
  }

  private add<T extends FakeNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }
}

/** The fake as the real type, for code under test. */
export function asContext(ctx: FakeAudioContext): AudioContext {
  return ctx as unknown as AudioContext;
}

/** Whether `from` reaches `to` through its connections. */
export function reaches(from: FakeNode, to: FakeNode): boolean {
  const seen = new Set<FakeNode | FakeParam>();
  const walk = (n: FakeNode | FakeParam): boolean => {
    if (n === to) return true;
    if (seen.has(n) || !(n instanceof FakeNode)) return false;
    seen.add(n);
    return n.connections.some(walk);
  };
  return walk(from);
}
