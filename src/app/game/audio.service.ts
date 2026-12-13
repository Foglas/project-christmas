import { Injectable, effect, inject } from '@angular/core';
import { GameStateService } from './game-state.service';

/** Every sound the game will make (synthesised in step 7). */
export type SoundName = 'musicBox' | 'shutter' | 'wind' | 'tram' | 'bell' | 'paperTear';

type AudioContextCtor = new () => AudioContext;

/**
 * WebAudio wrapper. Nothing is created before `unlock()`, which must be called
 * from a user gesture ("Začít den", or the first tap after a resumed session).
 * The mute flag lives in GameStateService so it persists.
 */
@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly state = inject(GameStateService);
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;

  readonly muted = this.state.muted;

  constructor() {
    effect(() => {
      const muted = this.state.muted();
      if (this.master) this.master.gain.value = muted ? 0 : 1;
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
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.state.muted() ? 0 : 1;
        this.master.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        this.master = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
  }

  toggleMute(): void {
    this.state.setMuted(!this.state.muted());
  }

  /** Plays a sound. A no-op while locked or muted; the sounds arrive in step 7. */
  play(name: SoundName): void {
    if (!this.ctx || !this.master || this.state.muted()) return;
    void name;
  }
}
