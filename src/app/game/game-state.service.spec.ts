import { TestBed } from '@angular/core/testing';
import {
  GameStateService,
  PLACEHOLDER_POLAROID,
  PREFS_KEY,
  PlayChapter,
  SAVE_KEY,
  isPlayChapter,
} from './game-state.service';

const JPEG = 'data:image/jpeg;base64,AAAA';

function fresh(): GameStateService {
  TestBed.resetTestingModule();
  return TestBed.inject(GameStateService);
}

function saved(): Record<string, unknown> {
  return JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
}

/** Completes whatever chapter is current (as a scene would). */
function next(s: GameStateService): void {
  s.completeChapter(s.chapter() as PlayChapter);
}

/** Opens the next unopened gift (as the gift scene would). */
function gift(s: GameStateService): void {
  s.openGift(s.giftsOpened());
}

/** Plays from the intro through the whole day to the letter. */
function playToLetter(s: GameStateService): void {
  s.startDay();
  s.takePolaroid(0, JPEG);
  next(s); // ch1 -> ch2
  next(s); // ch2 -> ch3a
  next(s); // ch3a -> ch3b
  next(s); // ch3b -> ch4
  gift(s);
  gift(s);
  gift(s); // -> album
  s.openLetter();
}

describe('GameStateService', () => {
  let state: GameStateService;

  beforeEach(() => {
    localStorage.clear();
    state = fresh();
  });

  describe('a fresh game', () => {
    it('starts on the intro with nothing unlocked', () => {
      expect(state.chapter()).toBe('intro');
      expect(state.polaroids()).toEqual([null, null, null, null]);
      expect(state.giftsOpened()).toBe(0);
      expect(state.letterUnlocked()).toBe(false);
      expect(state.muted()).toBe(false);
    });

    it('ignores a corrupt or foreign save', () => {
      localStorage.setItem(SAVE_KEY, '{not json');
      expect(fresh().chapter()).toBe('intro');
      localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 99, chapter: 'ch2' }));
      expect(fresh().chapter()).toBe('intro');
      localStorage.setItem(SAVE_KEY, JSON.stringify({ v: 1, chapter: 'ch9' }));
      expect(fresh().chapter()).toBe('intro');
    });

    it('survives localStorage throwing', () => {
      const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('denied');
      });
      const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('denied');
      });
      const s = fresh();
      expect(s.chapter()).toBe('intro');
      expect(() => s.startDay()).not.toThrow();
      expect(s.chapter()).toBe('ch1');
      get.mockRestore();
      set.mockRestore();
    });
  });

  describe('progression', () => {
    it('goes intro -> ch1 -> ch2 -> ch3a -> ch3b -> ch4 -> album -> letter', () => {
      const seen: string[] = [state.chapter()];
      state.startDay();
      seen.push(state.chapter());
      for (let i = 0; i < 4; i++) {
        next(state);
        seen.push(state.chapter());
      }
      for (let i = 0; i < 3; i++) gift(state);
      seen.push(state.chapter());
      state.openLetter();
      seen.push(state.chapter());
      expect(seen).toEqual(['intro', 'ch1', 'ch2', 'ch3a', 'ch3b', 'ch4', 'album', 'letter']);
      expect(state.letterUnlocked()).toBe(true);
    });

    it('derives the time of day from the chapter', () => {
      const times: string[] = [state.timeOfDay()];
      state.startDay();
      times.push(state.timeOfDay());
      for (let i = 0; i < 4; i++) {
        next(state);
        times.push(state.timeOfDay());
      }
      expect(times).toEqual(['rano', 'rano', 'odpoledne', 'vecer', 'vecer', 'noc']);
    });

    it('only opens gifts in chapter 4, and the third one starts the album', () => {
      gift(state);
      expect(state.giftsOpened()).toBe(0);
      state.startDay();
      for (let i = 0; i < 4; i++) next(state);
      gift(state);
      gift(state);
      expect(state.chapter()).toBe('ch4');
      expect(state.giftsOpened()).toBe(2);
      gift(state);
      expect(state.chapter()).toBe('album');
      expect(state.giftsOpened()).toBe(3);
    });

    it('ignores a double completeChapter, so no chapter is skipped', () => {
      state.startDay();
      state.completeChapter('ch1');
      state.completeChapter('ch1');
      expect(state.chapter()).toBe('ch2');
      state.completeChapter('ch3a'); // not current
      expect(state.chapter()).toBe('ch2');
    });

    it('ignores a double openGift, so only one gift opens per call', () => {
      state.startDay();
      for (let i = 0; i < 4; i++) next(state);
      state.openGift(0);
      state.openGift(0);
      expect(state.giftsOpened()).toBe(1);
      state.openGift(2); // skipping ahead
      expect(state.giftsOpened()).toBe(1);
      state.openGift(1);
      state.openGift(2);
      state.openGift(2);
      expect(state.chapter()).toBe('album');
      expect(state.giftsOpened()).toBe(3);
    });

    it('ignores completeChapter outside ch1..ch3b', () => {
      next(state);
      expect(state.chapter()).toBe('intro');
      state.startDay();
      for (let i = 0; i < 4; i++) next(state);
      next(state);
      expect(state.chapter()).toBe('ch4');
    });

    it('startDay only works from the intro', () => {
      state.startDay();
      next(state);
      state.startDay();
      expect(state.chapter()).toBe('ch2');
    });

    it('classifies play chapters', () => {
      expect(['ch1', 'ch2', 'ch3a', 'ch3b', 'ch4'].every((c) => isPlayChapter(c as never))).toBe(
        true,
      );
      expect(['intro', 'album', 'letter'].some((c) => isPlayChapter(c as never))).toBe(false);
    });
  });

  describe('polaroids', () => {
    it('stores a data URL, and a failed capture becomes the placeholder', () => {
      state.takePolaroid(0, JPEG);
      state.takePolaroid(1, null);
      state.takePolaroid(2, 'javascript:alert(1)');
      expect(state.polaroids()).toEqual([JPEG, PLACEHOLDER_POLAROID, PLACEHOLDER_POLAROID, null]);
    });

    it('ignores slots out of range', () => {
      state.takePolaroid(-1, JPEG);
      state.takePolaroid(4, JPEG);
      expect(state.polaroids()).toEqual([null, null, null, null]);
    });

    it('fills a missing chapter photo with the placeholder, so it never blocks', () => {
      state.startDay();
      next(state); // ch1 without a photo
      expect(state.polaroids()[0]).toBe(PLACEHOLDER_POLAROID);
      next(state); // ch2
      next(state); // 3a takes no photo
      expect(state.polaroids()[2]).toBeNull();
      next(state); // 3b
      expect(state.polaroids()[2]).toBe(PLACEHOLDER_POLAROID);
      for (let i = 0; i < 3; i++) gift(state);
      expect(state.polaroids()).not.toContain(null);
    });
  });

  describe('saving', () => {
    it('saves when the day starts and after every chapter', () => {
      state.startDay();
      expect(saved()['chapter']).toBe('ch1');
      state.takePolaroid(0, JPEG);
      next(state);
      expect(saved()['chapter']).toBe('ch2');
      expect((saved()['polaroids'] as unknown[])[0]).toBe(JPEG);
    });

    it('saves after 3a', () => {
      state.startDay();
      next(state);
      next(state);
      next(state);
      expect(saved()['chapter']).toBe('ch3b');
    });

    it('saves after every opened gift', () => {
      state.startDay();
      for (let i = 0; i < 4; i++) next(state);
      gift(state);
      expect(saved()['giftsOpened']).toBe(1);
      gift(state);
      expect(saved()['giftsOpened']).toBe(2);
    });

    it('keeps the progress but drops photos when the quota is full', () => {
      state.startDay();
      state.takePolaroid(0, JPEG);
      const real = Storage.prototype.setItem;
      const set = vi
        .spyOn(Storage.prototype, 'setItem')
        .mockImplementationOnce(() => {
          throw new DOMException('full', 'QuotaExceededError');
        })
        .mockImplementation(function (this: Storage, k: string, v: string) {
          real.call(this, k, v);
        });
      next(state);
      expect(saved()['chapter']).toBe('ch2');
      expect((saved()['polaroids'] as unknown[])[0]).toBe(PLACEHOLDER_POLAROID);
      set.mockRestore();
    });
  });

  describe('resuming after a refresh', () => {
    it('resumes at the start of the saved chapter, with its photos', () => {
      state.startDay();
      state.takePolaroid(0, JPEG);
      next(state);
      const s = fresh();
      expect(s.chapter()).toBe('ch2');
      expect(s.polaroids()[0]).toBe(JPEG);
    });

    it('resumes at the apple (3b) once 3a is done', () => {
      state.startDay();
      for (let i = 0; i < 3; i++) next(state);
      expect(fresh().chapter()).toBe('ch3b');
    });

    it('resumes chapter 4 with the gifts already opened', () => {
      state.startDay();
      for (let i = 0; i < 4; i++) next(state);
      gift(state);
      const s = fresh();
      expect(s.chapter()).toBe('ch4');
      expect(s.giftsOpened()).toBe(1);
    });

    it('does not keep a photo taken mid-chapter that was never saved', () => {
      state.startDay();
      state.takePolaroid(0, JPEG); // refresh before "Dokončit"
      const s = fresh();
      expect(s.chapter()).toBe('ch1');
      expect(s.polaroids()[0]).toBeNull();
    });

    it('opens straight to the letter once it has been read', () => {
      playToLetter(state);
      const s = fresh();
      expect(s.chapter()).toBe('letter');
      expect(s.letterUnlocked()).toBe(true);
    });

    it('drops invalid polaroids and clamps gifts from a tampered save', () => {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          v: 1,
          chapter: 'ch4',
          polaroids: [JPEG, 'http://evil', 42, PLACEHOLDER_POLAROID, JPEG],
          giftsOpened: 99,
          letterUnlocked: 'yes',
        }),
      );
      const s = fresh();
      expect(s.polaroids()).toEqual([JPEG, null, null, PLACEHOLDER_POLAROID]);
      expect(s.giftsOpened()).toBe(3);
      expect(s.letterUnlocked()).toBe(false);
    });
  });

  describe('restartDay ("Projít den znovu")', () => {
    it('starts a fresh day from the intro and keeps the letter unlocked', () => {
      playToLetter(state);
      state.restartDay();
      expect(state.chapter()).toBe('intro');
      expect(state.polaroids()).toEqual([null, null, null, null]);
      expect(state.giftsOpened()).toBe(0);
      expect(state.letterUnlocked()).toBe(true);
    });

    it('persists, so a refresh shows the intro with the letter still reachable', () => {
      playToLetter(state);
      state.restartDay();
      const s = fresh();
      expect(s.chapter()).toBe('intro');
      expect(s.letterUnlocked()).toBe(true);
      s.openLetter();
      expect(s.chapter()).toBe('letter');
    });

    it('a replay mid-day resumes the replay, the letter stays unlocked', () => {
      playToLetter(state);
      state.restartDay();
      state.startDay();
      next(state);
      const s = fresh();
      expect(s.chapter()).toBe('ch2');
      expect(s.letterUnlocked()).toBe(true);
    });
  });

  describe('wipeAll (confirmed "Začít znovu")', () => {
    it('wipes everything, the letter included', () => {
      playToLetter(state);
      state.wipeAll();
      expect(state.chapter()).toBe('intro');
      expect(state.letterUnlocked()).toBe(false);
      expect(state.polaroids()).toEqual([null, null, null, null]);
      expect(localStorage.getItem(SAVE_KEY)).toBeNull();
      const s = fresh();
      expect(s.chapter()).toBe('intro');
      expect(s.letterUnlocked()).toBe(false);
    });

    it('keeps the mute preference', () => {
      state.setMuted(true);
      playToLetter(state);
      state.wipeAll();
      expect(state.muted()).toBe(true);
      expect(fresh().muted()).toBe(true);
    });
  });

  describe('mute preference', () => {
    it('persists separately from the progress', () => {
      state.setMuted(true);
      expect(JSON.parse(localStorage.getItem(PREFS_KEY)!)).toEqual({ v: 1, muted: true });
      expect(localStorage.getItem(SAVE_KEY)).toBeNull();
      expect(fresh().muted()).toBe(true);
      fresh().setMuted(false);
      expect(fresh().muted()).toBe(false);
    });
  });

  describe('no softlock', () => {
    it('reaches the letter from every resume point by plain completion calls', () => {
      const points = ['intro', 'ch1', 'ch2', 'ch3a', 'ch3b', 'ch4', 'album', 'letter'];
      for (const chapter of points) {
        localStorage.clear();
        localStorage.setItem(
          SAVE_KEY,
          JSON.stringify({ v: 1, chapter, polaroids: [], giftsOpened: 0, letterUnlocked: false }),
        );
        const s = fresh();
        s.startDay();
        for (let i = 0; i < 4; i++) next(s);
        for (let i = 0; i < 3; i++) gift(s);
        s.openLetter();
        expect(s.chapter(), `from ${chapter}`).toBe('letter');
        expect(s.letterUnlocked()).toBe(true);
      }
    });
  });
});
