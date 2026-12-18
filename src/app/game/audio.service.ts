import {
  DOCUMENT,
  DestroyRef,
  Injectable,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { MusicLoop, ONE_SHOTS, OneShot, Wind, WindLevel, musicBox, wind } from './audio/synth';
import { Chapter, GameStateService } from './game-state.service';

/** The one-shot sounds `play()` knows. The music box and the wind have their own API. */
export type SoundName = OneShot;
export type { WindLevel };

type AudioContextCtor = new () => AudioContext;

/** The music box plays indoors only: everywhere but the ch2 street walk (and the intro). */
const INDOOR_CHAPTERS: ReadonlySet<Chapter> = new Set<Chapter>([
  'ch1',
  'ch3a',
  'ch3b',
  'ch4',
  'album',
  'letter',
]);

/** Mute and unmute ramp the master gain over about 80 ms, so they do not click. */
const MUTE_TIME_CONSTANT = 0.025;
const MUSIC_FADE_MS = 1200;

/**
 * WebAudio wrapper. Nothing is created before `unlock()`, which must be called
 * from a user gesture ("Začít den", or the first tap after a resumed session).
 * The mute flag lives in GameStateService so it persists. All sounds are
 * synthesised (audio/synth.ts): sources → master gain → compressor → speakers.
 */
@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly state = inject(GameStateService);
  private readonly document = inject(DOCUMENT);
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: MusicLoop | null = null;
  private windVoice: Wind | null = null;
  private readonly onGesture = () => this.resume();
  private gestureListening = false;

  readonly muted = this.state.muted;

  /** The chapter in which the scene said she is outdoors; any other chapter resets it. */
  private readonly outdoorsIn = signal<Chapter | null>(null);
  private readonly outdoors = computed(() => this.outdoorsIn() === this.state.chapter());

  /** Whether the music box should be playing now (indoors and not muted). */
  readonly musicWanted = computed(() => {
    if (this.state.muted()) return false;
    const chapter = this.state.chapter();
    if (INDOOR_CHAPTERS.has(chapter)) return true;
    return chapter === 'ch2' && !this.outdoors();
  });

  constructor() {
    effect(() => {
      const muted = this.state.muted();
      const ctx = this.ctx;
      if (ctx && this.master) {
        this.master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, MUTE_TIME_CONSTANT);
      }
    });

    // A chapter change resets the outdoors flag.
    effect(() => {
      const chapter = this.state.chapter();
      if (untracked(this.outdoorsIn) !== chapter) untracked(() => this.outdoorsIn.set(null));
    });

    effect(() => this.syncMusic(this.musicWanted()));

    const onVisibility = () => this.onVisibilityChange();
    this.document.addEventListener('visibilitychange', onVisibility);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('visibilitychange', onVisibility);
      this.removeGestureListener();
      this.music?.stop(0);
      this.windVoice?.level('calm');
    });
  }

  /** True once the AudioContext exists (after a user gesture). */
  get unlocked(): boolean {
    return this.ctx !== null;
  }

  /** Creates or resumes the AudioContext. Call only from a user gesture. */
  unlock(): void {
    if (!this.ctx) {
      const w = globalThis as unknown as {
        AudioContext?: AudioContextCtor;
        webkitAudioContext?: AudioContextCtor;
      };
      const Ctor = w.AudioContext ?? w.webkitAudioContext;
      if (!Ctor) return;
      try {
        const ctx = new Ctor();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -12;
        compressor.knee.value = 12;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.25;
        compressor.connect(ctx.destination);
        const master = ctx.createGain();
        master.gain.value = this.state.muted() ? 0 : 1;
        master.connect(compressor);
        this.ctx = ctx;
        this.master = master;
        this.music = musicBox(ctx, master);
        // iOS can leave the context interrupted or suspended after a phone lock or a
        // call, and only a gesture brings it back: every tap or key retries.
        this.addGestureListener();
      } catch {
        this.ctx = null;
        this.master = null;
        this.music = null;
        return;
      }
      // A resumed session that unlocks indoors starts the music now.
      this.syncMusic(untracked(this.musicWanted));
    }
    this.resume();
  }

  toggleMute(): void {
    this.state.setMuted(!this.state.muted());
  }

  /** Plays a one-shot sound. A no-op while locked or muted. */
  play(name: SoundName): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.state.muted()) return;
    ONE_SHOTS[name](ctx, this.master, ctx.currentTime);
  }

  /** The sustained wind of a ch2 gust: rises at the warning, peaks in the gust, fades at calm. */
  wind(level: WindLevel): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    if (level === 'calm' && !this.windVoice?.active) return;
    this.windVoice ??= wind(ctx, this.master);
    this.windVoice.level(level);
  }

  /** The scene tells whether she is outdoors (the ch2 walk); the music fades out there. */
  setOutdoors(outdoors: boolean): void {
    this.outdoorsIn.set(outdoors ? this.state.chapter() : null);
  }

  private syncMusic(wanted: boolean): void {
    const music = this.music;
    if (!music) return;
    if (wanted && !music.playing) music.start();
    else if (!wanted && music.playing) music.stop(MUSIC_FADE_MS);
  }

  private addGestureListener(): void {
    if (this.gestureListening) return;
    this.gestureListening = true;
    this.document.addEventListener('pointerdown', this.onGesture, true);
    this.document.addEventListener('keydown', this.onGesture, true);
  }

  private removeGestureListener(): void {
    if (!this.gestureListening) return;
    this.gestureListening = false;
    this.document.removeEventListener('pointerdown', this.onGesture, true);
    this.document.removeEventListener('keydown', this.onGesture, true);
  }

  /** Resumes the context unless it is running (or closed). */
  private resume(): void {
    const ctx = this.ctx;
    if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') {
      ctx.resume().catch(() => undefined);
    }
  }

  /** The sound pauses with the tab and comes back with it. */
  private onVisibilityChange(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (this.document.hidden) {
      if (ctx.state === 'running') ctx.suspend().catch(() => undefined);
    } else {
      this.resume();
    }
  }
}
