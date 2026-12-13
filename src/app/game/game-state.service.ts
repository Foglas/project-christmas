import { Injectable, computed, signal } from '@angular/core';

/** Where the player is. Every value is a safe resume point. */
export type Chapter = 'intro' | 'ch1' | 'ch2' | 'ch3a' | 'ch3b' | 'ch4' | 'album' | 'letter';

/** The playable (3D) chapters. */
export type PlayChapter = 'ch1' | 'ch2' | 'ch3a' | 'ch3b' | 'ch4';

export type TimeOfDay = 'rano' | 'odpoledne' | 'vecer' | 'noc';

/** A polaroid slot: a small JPEG data URL, the placeholder marker, or not taken yet. */
export type Polaroid = string | null;

/** Stored instead of a photo when a capture fails or a stub "takes" one. */
export const PLACEHOLDER_POLAROID = 'placeholder';

export const POLAROID_COUNT = 4;
export const GIFT_COUNT = 3;

/** Polaroid slot taken at the end of each chapter (ch4's is automatic, at its start). */
export const POLAROID_SLOT: Partial<Record<PlayChapter, number>> = {
  ch1: 0,
  ch2: 1,
  ch3b: 2,
  ch4: 3,
};

export const SAVE_KEY = 'christmas-gift.save.v1';
export const PREFS_KEY = 'christmas-gift.prefs.v1';

const CHAPTERS: readonly Chapter[] = [
  'intro',
  'ch1',
  'ch2',
  'ch3a',
  'ch3b',
  'ch4',
  'album',
  'letter',
];

const NEXT: Partial<Record<Chapter, Chapter>> = {
  ch1: 'ch2',
  ch2: 'ch3a',
  ch3a: 'ch3b',
  ch3b: 'ch4',
};

const TIME_OF_DAY: Record<Chapter, TimeOfDay> = {
  intro: 'rano',
  ch1: 'rano',
  ch2: 'odpoledne',
  ch3a: 'vecer',
  ch3b: 'vecer',
  ch4: 'noc',
  album: 'noc',
  letter: 'noc',
};

interface SaveV1 {
  v: 1;
  chapter: Chapter;
  polaroids: Polaroid[];
  giftsOpened: number;
  letterUnlocked: boolean;
}

export function isPlayChapter(chapter: Chapter): chapter is PlayChapter {
  return chapter.startsWith('ch');
}

function emptyPolaroids(): Polaroid[] {
  return Array.from({ length: POLAROID_COUNT }, () => null);
}

function isPolaroid(value: unknown): value is string {
  return (
    typeof value === 'string' && (value === PLACEHOLDER_POLAROID || value.startsWith('data:image/'))
  );
}

/**
 * The single game state. Progress is saved to localStorage after every chapter,
 * after 3a and after every opened gift; a refresh resumes at the saved chapter start.
 * The mute preference is saved separately and survives a full wipe.
 */
@Injectable({ providedIn: 'root' })
export class GameStateService {
  private readonly _chapter = signal<Chapter>('intro');
  private readonly _polaroids = signal<readonly Polaroid[]>(emptyPolaroids());
  private readonly _giftsOpened = signal(0);
  private readonly _letterUnlocked = signal(false);
  private readonly _muted = signal(false);

  readonly chapter = this._chapter.asReadonly();
  readonly polaroids = this._polaroids.asReadonly();
  readonly giftsOpened = this._giftsOpened.asReadonly();
  readonly letterUnlocked = this._letterUnlocked.asReadonly();
  readonly muted = this._muted.asReadonly();
  readonly timeOfDay = computed(() => TIME_OF_DAY[this._chapter()]);

  constructor() {
    this.load();
  }

  /** "Začít den" on the intro: a fresh day from chapter 1. */
  startDay(): void {
    if (this._chapter() !== 'intro') return;
    this._polaroids.set(emptyPolaroids());
    this._giftsOpened.set(0);
    this._chapter.set('ch1');
    this.save();
  }

  /**
   * Stores a polaroid for a slot. `null` (a failed capture) stores the placeholder,
   * so a photo can never fail. Saved with the next progress save.
   */
  takePolaroid(slot: number, dataUrl: string | null): void {
    if (slot < 0 || slot >= POLAROID_COUNT) return;
    const value = isPolaroid(dataUrl) ? dataUrl : PLACEHOLDER_POLAROID;
    this._polaroids.update((list) => list.map((p, i) => (i === slot ? value : p)));
  }

  /**
   * Ends `from` (ch1, ch2, 3a or 3b) and moves on. Ignored unless `from` is the
   * current chapter, so a double call can't skip one. A missing photo becomes the placeholder.
   */
  completeChapter(from: PlayChapter): void {
    const next = NEXT[from];
    if (this._chapter() !== from || !next) return;
    this.ensurePolaroid(POLAROID_SLOT[from]);
    this._chapter.set(next);
    this.save();
  }

  /**
   * Opens gift `index` (0-based) in chapter 4. Ignored unless it is the next unopened
   * gift, so a double call can't open two. The third (the envelope) starts the album.
   */
  openGift(index: number): void {
    if (this._chapter() !== 'ch4' || index !== this._giftsOpened() || index >= GIFT_COUNT) return;
    const opened = index + 1;
    this._giftsOpened.set(opened);
    if (opened === GIFT_COUNT) {
      this.ensurePolaroid(POLAROID_SLOT.ch4);
      this._chapter.set('album');
    }
    this.save();
  }

  /** Opens the letter (after the album, from the no-3D fallback, or "Přečíst dopis"). */
  openLetter(): void {
    this._letterUnlocked.set(true);
    this._chapter.set('letter');
    this.save();
  }

  /** "Projít den znovu": a fresh day from the intro. The letter stays unlocked. */
  restartDay(): void {
    this._polaroids.set(emptyPolaroids());
    this._giftsOpened.set(0);
    this._chapter.set('intro');
    this.save();
  }

  /** Confirmed "Začít znovu": the full wipe, the letter included. Keeps the mute preference. */
  wipeAll(): void {
    this._polaroids.set(emptyPolaroids());
    this._giftsOpened.set(0);
    this._letterUnlocked.set(false);
    this._chapter.set('intro');
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Storage unavailable: nothing to wipe.
    }
  }

  setMuted(muted: boolean): void {
    this._muted.set(muted);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ v: 1, muted }));
    } catch {
      // Not persisted; the in-memory value still applies.
    }
  }

  private ensurePolaroid(slot: number | undefined): void {
    if (slot !== undefined && this._polaroids()[slot] === null) {
      this.takePolaroid(slot, null);
    }
  }

  private save(): void {
    const data: SaveV1 = {
      v: 1,
      chapter: this._chapter(),
      polaroids: [...this._polaroids()],
      giftsOpened: this._giftsOpened(),
      letterUnlocked: this._letterUnlocked(),
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch {
      // Most likely the quota: keep the progress, drop the photos to placeholders.
      try {
        const slim = data.polaroids.map((p) => (p === null ? null : PLACEHOLDER_POLAROID));
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, polaroids: slim }));
      } catch {
        // Storage unavailable: play continues without saving.
      }
    }
  }

  private load(): void {
    const prefs = this.read(PREFS_KEY);
    if (prefs && typeof prefs['muted'] === 'boolean') this._muted.set(prefs['muted']);

    const save = this.read(SAVE_KEY);
    if (!save || save['v'] !== 1) return;
    const chapter = save['chapter'];
    if (!CHAPTERS.includes(chapter as Chapter)) return;

    const polaroids = emptyPolaroids();
    if (Array.isArray(save['polaroids'])) {
      save['polaroids'].slice(0, POLAROID_COUNT).forEach((p, i) => {
        if (isPolaroid(p)) polaroids[i] = p;
      });
    }
    const gifts = Number(save['giftsOpened']);

    this._chapter.set(chapter as Chapter);
    this._polaroids.set(polaroids);
    this._giftsOpened.set(Number.isInteger(gifts) ? Math.min(Math.max(gifts, 0), GIFT_COUNT) : 0);
    this._letterUnlocked.set(save['letterUnlocked'] === true || chapter === 'letter');
  }

  private read(key: string): Record<string, unknown> | null {
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }
}
