import { TestBed } from '@angular/core/testing';
import { AudioService } from './audio.service';
import {
  FakeAudioContext,
  FakeBufferSource,
  FakeCompressor,
  FakeGain,
  reaches,
} from './audio/fake-audio-context';
import { LEVELS } from './audio/synth';
import { GameStateService, PREFS_KEY, SAVE_KEY } from './game-state.service';

function save(chapter: string): void {
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ v: 1, chapter, polaroids: [], giftsOpened: 0, letterUnlocked: false }),
  );
}

describe('AudioService', () => {
  let audio: AudioService;
  let state: GameStateService;
  let hidden = false;

  const ctx = () => FakeAudioContext.instances[0];
  /** The master gain: the one gain that feeds the compressor. */
  const master = () => {
    const compressor = ctx().of(FakeCompressor)[0];
    return ctx()
      .of(FakeGain)
      .find((g) => g.connections.includes(compressor))!;
  };
  /** The music box's bus: a gain wired straight into the master that is playing. */
  const musicOn = () =>
    ctx()
      .of(FakeGain)
      .some(
        (g) =>
          g.connections.includes(master()) &&
          !g.disconnected &&
          g.gain.value === LEVELS.musicBox &&
          ctx().oscillators().length > 0,
      );
  const musicPlaying = () => {
    TestBed.tick();
    return audio.musicWanted() && musicOn();
  };

  function setup(): void {
    TestBed.resetTestingModule();
    audio = TestBed.inject(AudioService);
    state = TestBed.inject(GameStateService);
    TestBed.tick();
  }

  beforeEach(() => {
    localStorage.clear();
    FakeAudioContext.instances = [];
    hidden = false;
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    setup();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('creates nothing before unlock(); play(), wind() and setOutdoors() are no-ops', () => {
    expect(FakeAudioContext.instances.length).toBe(0);
    expect(audio.unlocked).toBe(false);
    audio.play('bell');
    audio.wind('warning');
    audio.setOutdoors(true);
    state.startDay();
    TestBed.tick();
    expect(FakeAudioContext.instances.length).toBe(0);
  });

  it('creates and resumes the context on unlock(), only once, routed through a compressor', () => {
    audio.unlock();
    audio.unlock();
    expect(FakeAudioContext.instances.length).toBe(1);
    expect(ctx().resumeCalls).toBe(1);
    const compressor = ctx().of(FakeCompressor)[0];
    expect(compressor.connections).toEqual([ctx().destination]);
    expect(reaches(master(), ctx().destination)).toBe(true);
    expect(audio.unlocked).toBe(true);
  });

  it('resumes a context the browser suspended again', () => {
    audio.unlock();
    ctx().state = 'suspended';
    audio.unlock();
    expect(ctx().resumeCalls).toBe(2);
  });

  it('falls back to webkitAudioContext and survives no WebAudio at all', () => {
    vi.stubGlobal('AudioContext', undefined);
    vi.stubGlobal('webkitAudioContext', FakeAudioContext);
    audio.unlock();
    expect(audio.unlocked).toBe(true);

    vi.stubGlobal('webkitAudioContext', undefined);
    setup();
    expect(() => audio.unlock()).not.toThrow();
    expect(audio.unlocked).toBe(false);
    expect(() => audio.play('shutter')).not.toThrow();
    expect(() => audio.wind('gust')).not.toThrow();
  });

  it('toggles and persists mute', () => {
    audio.toggleMute();
    expect(audio.muted()).toBe(true);
    expect(JSON.parse(localStorage.getItem(PREFS_KEY)!).muted).toBe(true);
    audio.toggleMute();
    expect(state.muted()).toBe(false);
  });

  it('mute ramps the master gain to 0 and unmute ramps it back to 1', () => {
    state.setMuted(true);
    audio.unlock();
    const gain = master().gain;
    expect(gain.value).toBe(0);
    audio.toggleMute();
    TestBed.tick();
    expect(gain.events.at(-1)).toMatchObject({ type: 'target', value: 1 });
    audio.toggleMute();
    TestBed.tick();
    expect(gain.events.at(-1)).toMatchObject({ type: 'target', value: 0 });
  });

  it('play() builds the one-shot into the master, and not while muted', () => {
    audio.unlock();
    audio.play('shutter');
    const sources = ctx().sources();
    expect(sources.length).toBeGreaterThan(0);
    sources.forEach((s) => expect(reaches(s, master())).toBe(true));
    state.setMuted(true);
    audio.play('bell');
    expect(ctx().sources().length).toBe(sources.length);
  });

  describe('music box', () => {
    it('is silent in the intro and starts indoors in ch1', () => {
      audio.unlock();
      expect(musicPlaying()).toBe(false);
      state.startDay();
      expect(musicPlaying()).toBe(true);
    });

    it('plays in every indoor chapter, the album and the letter', () => {
      for (const chapter of ['ch1', 'ch3a', 'ch3b', 'ch4', 'album', 'letter']) {
        save(chapter);
        FakeAudioContext.instances = [];
        setup();
        audio.unlock();
        expect(musicPlaying()).toBe(true);
      }
    });

    it('fades out for the ch2 walk and comes back at the door; a chapter change resets it', () => {
      save('ch2');
      setup();
      audio.unlock();
      expect(musicPlaying()).toBe(true);
      audio.setOutdoors(true);
      expect(musicPlaying()).toBe(false);
      audio.setOutdoors(false);
      expect(musicPlaying()).toBe(true);

      audio.setOutdoors(true);
      expect(musicPlaying()).toBe(false);
      state.completeChapter('ch2'); // on to ch3a, indoors
      expect(state.chapter()).toBe('ch3a');
      expect(musicPlaying()).toBe(true);
      state.restartDay();
      state.startDay();
      state.completeChapter('ch1');
      expect(state.chapter()).toBe('ch2');
      expect(musicPlaying()).toBe(true); // the old outdoors flag is gone
    });

    it('a resumed session that unlocks in ch3 starts the music at unlock', () => {
      save('ch3a');
      setup();
      expect(audio.musicWanted()).toBe(true);
      audio.unlock();
      expect(musicOn()).toBe(true);
    });

    it('stops scheduling notes while muted and restarts on unmute', () => {
      save('ch1');
      setup();
      audio.unlock();
      expect(musicPlaying()).toBe(true);
      state.setMuted(true);
      expect(musicPlaying()).toBe(false);
      const count = ctx().oscillators().length;
      ctx().currentTime = 10;
      vi.advanceTimersByTime(2000);
      expect(ctx().oscillators().length).toBe(count);
      state.setMuted(false);
      expect(musicPlaying()).toBe(true);
      expect(ctx().oscillators().length).toBeGreaterThan(count);
    });
  });

  describe('wind', () => {
    it('warning → gust → calm runs one voice and stops it; a repeated calm is safe', () => {
      audio.unlock();
      audio.wind('calm'); // nothing to calm
      expect(ctx().of(FakeBufferSource).length).toBe(0);
      audio.wind('warning');
      audio.wind('gust');
      const voices = ctx()
        .of(FakeBufferSource)
        .filter((s) => s.loop);
      expect(voices.length).toBe(1);
      expect(voices[0].stoppedAt).toBeNull();
      audio.wind('calm');
      expect(voices[0].stoppedAt).not.toBeNull();
      expect(() => audio.wind('calm')).not.toThrow();
      audio.wind('warning');
      expect(
        ctx()
          .of(FakeBufferSource)
          .filter((s) => s.loop).length,
      ).toBe(2);
    });
  });

  it('a tap or key after an iOS interruption resumes the context; the listener goes on destroy', () => {
    document.dispatchEvent(new Event('pointerdown')); // locked: nothing to resume
    expect(FakeAudioContext.instances.length).toBe(0);
    audio.unlock();
    expect(ctx().resumeCalls).toBe(1);
    document.dispatchEvent(new Event('pointerdown')); // running: no resume
    expect(ctx().resumeCalls).toBe(1);

    ctx().state = 'interrupted' as AudioContextState;
    document.dispatchEvent(new Event('pointerdown'));
    expect(ctx().resumeCalls).toBe(2);
    expect(ctx().state).toBe('running');
    ctx().state = 'suspended';
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(ctx().resumeCalls).toBe(3);

    TestBed.resetTestingModule(); // destroys the root injector
    ctx().state = 'suspended';
    document.dispatchEvent(new Event('pointerdown'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    expect(ctx().resumeCalls).toBe(3);
  });

  it('suspends the context while the tab is hidden and resumes it when visible', () => {
    document.dispatchEvent(new Event('visibilitychange')); // locked: nothing happens
    audio.unlock();
    expect(ctx().state).toBe('running');
    hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(ctx().suspendCalls).toBe(1);
    expect(ctx().state).toBe('suspended');
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(ctx().state).toBe('running');
    expect(ctx().resumeCalls).toBe(2);
  });
});
