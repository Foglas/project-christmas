import { TestBed } from '@angular/core/testing';
import { AudioService } from './audio.service';
import { GameStateService, PREFS_KEY } from './game-state.service';

class FakeGain {
  gain = { value: 1 };
  connect = vi.fn();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state: AudioContextState = 'suspended';
  destination = {};
  gainNode = new FakeGain();
  resume = vi.fn(() => {
    this.state = 'running';
    return Promise.resolve();
  });
  createGain = vi.fn(() => this.gainNode);
  constructor() {
    FakeAudioContext.instances.push(this);
  }
}

describe('AudioService', () => {
  let audio: AudioService;
  let state: GameStateService;

  beforeEach(() => {
    localStorage.clear();
    FakeAudioContext.instances = [];
    vi.stubGlobal('AudioContext', FakeAudioContext);
    TestBed.resetTestingModule();
    audio = TestBed.inject(AudioService);
    state = TestBed.inject(GameStateService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('creates no AudioContext before unlock()', () => {
    expect(FakeAudioContext.instances.length).toBe(0);
    expect(audio.unlocked).toBe(false);
    audio.play('bell');
    expect(FakeAudioContext.instances.length).toBe(0);
  });

  it('creates and resumes the context on unlock(), only once', () => {
    audio.unlock();
    audio.unlock();
    expect(FakeAudioContext.instances.length).toBe(1);
    const ctx = FakeAudioContext.instances[0];
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.gainNode.connect).toHaveBeenCalledWith(ctx.destination);
    expect(audio.unlocked).toBe(true);
  });

  it('resumes a context the browser suspended again', () => {
    audio.unlock();
    const ctx = FakeAudioContext.instances[0];
    ctx.state = 'suspended';
    audio.unlock();
    expect(ctx.resume).toHaveBeenCalledTimes(2);
  });

  it('falls back to webkitAudioContext and survives no WebAudio at all', () => {
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', FakeAudioContext);
    audio.unlock();
    expect(audio.unlocked).toBe(true);

    TestBed.resetTestingModule();
    vi.stubGlobal('webkitAudioContext', undefined);
    const silent = TestBed.inject(AudioService);
    expect(() => silent.unlock()).not.toThrow();
    expect(silent.unlocked).toBe(false);
    expect(() => silent.play('shutter')).not.toThrow();
  });

  it('toggles and persists mute', () => {
    audio.toggleMute();
    expect(audio.muted()).toBe(true);
    expect(JSON.parse(localStorage.getItem(PREFS_KEY)!).muted).toBe(true);
    audio.toggleMute();
    expect(state.muted()).toBe(false);
  });

  it('silences the master gain while muted', () => {
    state.setMuted(true);
    audio.unlock();
    const gain = FakeAudioContext.instances[0].gainNode.gain;
    expect(gain.value).toBe(0);
    audio.toggleMute();
    TestBed.tick();
    expect(gain.value).toBe(1);
  });

  it('play() is a safe no-op for now', () => {
    audio.unlock();
    expect(() => audio.play('shutter')).not.toThrow();
  });
});
