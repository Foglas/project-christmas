import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { GameStateService, SAVE_KEY } from './game/game-state.service';
import { ALBUM_PHOTO_MS } from './reward/album/album';
import { DONE_LINE_MS, POLAROID_HOLD_MS } from './scenes/ch1/ch1';
import { ORNAMENTS } from './scenes/ch1/ch1-puzzle';
import { CH1_SCENE_LOADER, Ch1Scene, Ch1SceneFactory } from './scenes/ch1/ch1-scene.types';
import { POLAROID_HOLD_MS as CH2_POLAROID_HOLD_MS } from './scenes/ch2/ch2';
import { fakeCh2Scene } from './scenes/ch2/ch2-scene.fake';
import { CH2_SCENE_LOADER, Ch2SceneFactory } from './scenes/ch2/ch2-scene.types';
import { TIMING } from './scenes/ch2/ch2-walk';
import {
  APPLE_FADE_MS,
  POLAROID_HOLD_MS as CH3_POLAROID_HOLD_MS,
  STAR_LINE_MS,
  TABLE_DONE_MS,
} from './scenes/ch3/ch3';
import { CORRECT_ITEMS } from './scenes/ch3/ch3-table';
import { fakeCh3Scene } from './scenes/ch3/ch3-scene.fake';
import { CH3_SCENE_LOADER, Ch3SceneFactory } from './scenes/ch3/ch3-scene.types';
import {
  BELL_MS,
  ENVELOPE_MS,
  GLIDE_MS,
  POLAROID_HOLD_MS as CH4_POLAROID_HOLD_MS,
  TEAR_MS,
} from './scenes/ch4/ch4';
import { fakeCh4Scene } from './scenes/ch4/ch4-scene.fake';
import { CH4_SCENE_LOADER, Ch4SceneFactory } from './scenes/ch4/ch4-scene.types';
import { LOADING_MS } from './scenes/loading/loading';
import { TITLE_CARD_MS } from './shared/hud/title-card';
import { REWARD_URL } from './shared/config';
import { TEXTS } from './shared/texts';

let fixture: ComponentFixture<App>;

function host(): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function render(): void {
  fixture.detectChanges();
}

function advance(ms: number): void {
  vi.advanceTimersByTime(ms);
  render();
}

function text(): string {
  return host().textContent ?? '';
}

/** The button (or link) whose text or aria-label is exactly `label`. */
function control(label: string): HTMLElement {
  const all = [...host().querySelectorAll<HTMLElement>('button, a')];
  const found = all.find(
    (el) => el.textContent?.trim() === label || el.getAttribute('aria-label') === label,
  );
  if (!found) throw new Error(`No control "${label}"`);
  return found;
}

function click(label: string): void {
  control(label).click();
  render();
}

/** Minimal ch1 3D stand-in: 12 visible slots, every tap misses, capture works. */
function fakeCh1Scene(): Ch1Scene {
  const noop = () => undefined;
  return {
    view: () => ({
      slots: Array.from({ length: 12 }, (_, i) => ({ x: 60 + i * 20, y: 300, visible: true })),
      tip: { x: 130, y: 80, width: 120, height: 140 },
    }),
    onViewChange: noop,
    hitTest: () => ({ zone: 'outside', distances: [] }),
    look: noop,
    lookStart: noop,
    lookEnd: noop,
    placeOrnament: noop,
    placeStar: noop,
    setInBox: noop,
    lightsOn: noop,
    pose: noop,
    capture: () => 'data:image/jpeg;base64,AAAA',
    dispose: noop,
  };
}

/** The 3D chunks are replaced by fake scenes (jsdom has no WebGL). */
let ch1Loader: () => Promise<Ch1SceneFactory>;
let ch2Loader: () => Promise<Ch2SceneFactory>;
let ch3Loader: () => Promise<Ch3SceneFactory>;
let ch4Loader: () => Promise<Ch4SceneFactory>;

function space(type: 'keydown' | 'keyup'): void {
  document.dispatchEvent(new KeyboardEvent(type, { key: ' ', code: 'Space', bubbles: true }));
  render();
}

/** Walks ch2 by keyboard, holding Space through every gust, up to the polaroid. */
async function playCh2(): Promise<void> {
  await vi.advanceTimersByTimeAsync(0); // the lazy scene "loads"
  advance(TITLE_CARD_MS);
  click(TEXTS.ch2.volunteerLantern);
  advance(TIMING.lit + 100);
  for (const lead of [TIMING.settle, TIMING.tram, TIMING.settle]) {
    click(TEXTS.ch2.nextStop);
    advance(TIMING.glide + lead + 100);
    space('keydown');
    advance(TIMING.warning + TIMING.gust + 100);
    space('keyup');
  }
  click(TEXTS.ch2.nextStop);
  advance(TIMING.glide + 100);
  click(TEXTS.ch2.goHome);
  advance(TIMING.glide + 100);
  click(TEXTS.ch2.candle);
  advance(TIMING.done + 100);
  click(TEXTS.hud.camera);
  advance(CH2_POLAROID_HOLD_MS);
}

function create(): void {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [App],
    providers: [
      { provide: CH1_SCENE_LOADER, useValue: () => ch1Loader() },
      { provide: CH2_SCENE_LOADER, useValue: () => ch2Loader() },
      { provide: CH3_SCENE_LOADER, useValue: () => ch3Loader() },
      { provide: CH4_SCENE_LOADER, useValue: () => ch4Loader() },
    ],
  });
  fixture = TestBed.createComponent(App);
  render();
}

function save(data: Record<string, unknown>): void {
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({ v: 1, polaroids: [], giftsOpened: 0, letterUnlocked: false, ...data }),
  );
}

function withWebGL(): void {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    getExtension: () => null,
  } as never);
}

/** Loading screen, then the chapter's title card (if any). */
function enterChapter(titleCard = true): void {
  advance(LOADING_MS);
  if (titleCard) advance(TITLE_CARD_MS);
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    ch1Loader = () => Promise.resolve(() => fakeCh1Scene());
    ch2Loader = () => Promise.resolve(() => fakeCh2Scene());
    ch3Loader = () => Promise.resolve(() => fakeCh3Scene());
    ch4Loader = () => Promise.resolve(() => fakeCh4Scene());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens on the intro for a new player', () => {
    create();
    expect(host().querySelector('app-intro')).not.toBeNull();
    expect(text()).toContain(TEXTS.intro.subtitle);
    expect(text()).not.toContain(TEXTS.intro.readLetter);
  });

  describe('with WebGL', () => {
    beforeEach(withWebGL);

    it('plays intro -> ch1 -> ch2 -> 3a -> 3b -> ch4 -> album -> letter', async () => {
      create();
      click(TEXTS.intro.start);
      expect(host().querySelector('app-loading')).not.toBeNull();
      expect(text()).toContain(TEXTS.intro.loading);

      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0); // the 3D chunk loads behind the title card
      render();
      expect(host().querySelector('app-ch1')).not.toBeNull();
      expect(host().querySelector('app-title-card')?.textContent).toContain('Zdobíme stromek');
      expect(host().getAttribute('data-time')).toBe('rano');
      advance(TITLE_CARD_MS);
      expect(host().querySelector('app-title-card')).toBeNull();
      expect(text()).toContain(TEXTS.ch1.npcArrival);
      expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch1.ornaments.red);

      // Chapter 1, keyboard style: each ornament onto a slot, then the star.
      ORNAMENTS.forEach((o, i) => {
        click(TEXTS.ch1.ornaments[o]);
        click(TEXTS.ch1.slot(i + 1));
      });
      click(TEXTS.ch1.tip);
      expect(text()).toContain(TEXTS.ch1.done);
      advance(DONE_LINE_MS);
      expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.hud.camera);
      click(TEXTS.hud.camera);
      expect(host().querySelector('app-polaroid')?.textContent).toContain(
        TEXTS.ch1.polaroidCaption,
      );
      advance(POLAROID_HOLD_MS); // ch1 -> ch2
      expect(host().querySelector('app-ch2')).not.toBeNull();
      expect(host().getAttribute('data-time')).toBe('odpoledne');
      await playCh2(); // ch2 -> 3a
      expect(host().getAttribute('data-time')).toBe('vecer');
      await vi.advanceTimersByTimeAsync(0); // the ch3 scene loads
      advance(TITLE_CARD_MS);
      expect(text()).toContain(TEXTS.ch3a.instruction);
      expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch3a.items.plates);
      const ch3 = host().querySelector('app-ch3');
      for (const item of CORRECT_ITEMS) {
        click(TEXTS.ch3a.items[item]);
        click(TEXTS.ch3a.spot);
      }
      expect(TestBed.inject(GameStateService).chapter()).toBe('ch3b'); // saved after 3a
      advance(TABLE_DONE_MS + APPLE_FADE_MS);
      // 3a -> 3b in the same scene: no reload, no title card.
      expect(host().querySelector('app-ch3')).toBe(ch3);
      expect(host().querySelector('app-title-card')).toBeNull();
      expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch3b.apple);
      click(TEXTS.ch3b.apple); // Enter on the apple
      advance(STAR_LINE_MS);
      expect(text()).toContain(TEXTS.ch3b.polaroidPrompt);
      click(TEXTS.hud.camera);
      advance(CH3_POLAROID_HOLD_MS); // 3b -> ch4
      await vi.advanceTimersByTimeAsync(0); // the ch4 scene loads
      advance(TITLE_CARD_MS);
      expect(host().querySelector('app-ch4')).not.toBeNull();
      expect(host().getAttribute('data-time')).toBe('noc');
      expect(text()).toContain(TEXTS.ch4.bell);
      advance(BELL_MS + CH4_POLAROID_HOLD_MS); // the automatic photo
      const polaroids = TestBed.inject(GameStateService).polaroids();
      expect(polaroids[0]).toMatch(/^data:image\/jpeg/); // the real ch1 capture
      expect(polaroids[1]).toMatch(/^data:image\/jpeg/); // the real ch2 capture
      expect(polaroids[2]).toMatch(/^data:image\/jpeg/); // the real ch3 capture
      expect(polaroids[3]).toMatch(/^data:image\/jpeg/); // the automatic ch4 photo
      // Chapter 4 by keyboard: each gift, its bow, Enter on the paper.
      for (let i = 0; i < 3; i++) {
        expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch4.gifts[i]);
        click(TEXTS.ch4.gifts[i]);
        advance(GLIDE_MS);
        click(TEXTS.ch4.bow);
        click(TEXTS.ch4.paper);
        advance(TEAR_MS);
        if (i < 2) {
          click(TEXTS.ch4.next);
          advance(GLIDE_MS);
        }
      }
      advance(ENVELOPE_MS); // the envelope opens -> album

      expect(host().querySelector('app-album')).not.toBeNull();
      expect(text()).toContain(TEXTS.album.title);
      expect(host().querySelector('.dots')?.getAttribute('aria-label')).toBe(
        TEXTS.album.progress(1, 4),
      );
      click(TEXTS.album.next); // skip
      expect(host().querySelector('.dots')?.getAttribute('aria-label')).toBe(
        TEXTS.album.progress(2, 4),
      );
      advance(ALBUM_PHOTO_MS);
      advance(ALBUM_PHOTO_MS);
      expect(host().querySelector('.dots')?.getAttribute('aria-label')).toBe(
        TEXTS.album.progress(4, 4),
      );
      advance(ALBUM_PHOTO_MS);

      expect(host().querySelector('app-letter')).not.toBeNull();
      expect(text()).toContain(TEXTS.letter.greeting);
      const link = control(TEXTS.letter.openWebsite) as HTMLAnchorElement;
      expect(document.activeElement).toBe(link);
      expect(link.getAttribute('href')).toBe(REWARD_URL);
      expect(link.target).toBe('_blank');
      expect(link.rel).toContain('noopener');
    });

    it('falls back to the letter when the ch1 3D scene fails', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      ch1Loader = () => Promise.reject(new Error('chunk failed'));
      save({ chapter: 'ch1' });
      create();
      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0);
      render();
      expect(host().querySelector('app-ch1')).toBeNull();
      expect(text()).toContain(TEXTS.intro.no3d);
      click(TEXTS.intro.openLetter);
      expect(host().querySelector('app-letter')).not.toBeNull();
    });

    it('a refresh mid-ch1 restarts ch1 from its start', async () => {
      save({ chapter: 'ch1' });
      create();
      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0);
      advance(TITLE_CARD_MS);
      expect(text()).toContain(TEXTS.ch1.npcArrival);
      expect(host().querySelectorAll('app-ornament-tray button')).toHaveLength(9);
    });

    it('resumes a refresh at the start of the saved chapter', () => {
      save({ chapter: 'ch3a' });
      create();
      expect(host().querySelector('app-loading')).not.toBeNull();
      enterChapter();
      expect(host().querySelector('app-ch3')).not.toBeNull();
      expect(text()).toContain(TEXTS.ch3a.npc);
    });

    it('a refresh mid-ch2 restarts ch2 at the chapel', async () => {
      save({ chapter: 'ch2' });
      create();
      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0);
      advance(TITLE_CARD_MS);
      expect(host().querySelector('app-ch2')).not.toBeNull();
      expect(text()).toContain(TEXTS.ch2.npcStart);
      expect(control(TEXTS.ch2.volunteerLantern)).toBeTruthy();
    });

    it('falls back to the letter when the ch2 3D scene fails', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      ch2Loader = () => Promise.reject(new Error('chunk failed'));
      save({ chapter: 'ch2' });
      create();
      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0);
      render();
      expect(host().querySelector('app-ch2')).toBeNull();
      expect(text()).toContain(TEXTS.intro.no3d);
    });

    it('resumes at the apple once 3a is done', async () => {
      save({ chapter: 'ch3b' });
      create();
      enterChapter(false);
      await vi.advanceTimersByTimeAsync(0);
      render();
      expect(host().querySelector('app-ch3')).not.toBeNull();
      expect(text()).toContain(TEXTS.ch3b.npc);
      expect(text()).not.toContain(TEXTS.ch3a.instruction);
      expect(control(TEXTS.ch3b.apple)).toBeTruthy();
    });

    it('falls back to the letter when the ch3 3D scene fails', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      ch3Loader = () => Promise.reject(new Error('chunk failed'));
      save({ chapter: 'ch3b' });
      create();
      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0);
      render();
      expect(host().querySelector('app-ch3')).toBeNull();
      expect(text()).toContain(TEXTS.intro.no3d);
    });

    it('resumes ch4 under the tree at the next unopened gift', async () => {
      save({ chapter: 'ch4', giftsOpened: 1, polaroids: [null, null, null, 'placeholder'] });
      create();
      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0);
      render();
      expect(host().querySelector('app-ch4')).not.toBeNull();
      expect(text()).not.toContain(TEXTS.ch4.bell);
      expect(control(TEXTS.ch4.gifts[1])).toBeTruthy();
    });

    it('falls back to the letter when the ch4 3D scene fails', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      ch4Loader = () => Promise.reject(new Error('chunk failed'));
      save({ chapter: 'ch4' });
      create();
      advance(LOADING_MS);
      await vi.advanceTimersByTimeAsync(0);
      render();
      expect(host().querySelector('app-ch4')).toBeNull();
      expect(text()).toContain(TEXTS.intro.no3d);
    });

    it('resumes the album at its first photo', () => {
      save({ chapter: 'album', giftsOpened: 3 });
      create();
      expect(host().querySelector('app-album')).not.toBeNull();
    });

    describe('menu', () => {
      beforeEach(() => {
        save({ chapter: 'ch3a', letterUnlocked: true });
        create();
        enterChapter();
      });

      it('toggles the sound and keeps the menu open', () => {
        click(TEXTS.hud.menu);
        const sound = control(TEXTS.hud.soundOn);
        expect(sound.getAttribute('aria-checked')).toBe('true');
        click(TEXTS.hud.soundOn);
        expect(control(TEXTS.hud.soundOff).getAttribute('aria-checked')).toBe('false');
        expect(TestBed.inject(GameStateService).muted()).toBe(true);
      });

      it('closes on Escape', () => {
        click(TEXTS.hud.menu);
        expect(host().querySelector('#game-menu')).not.toBeNull();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        render();
        expect(host().querySelector('#game-menu')).toBeNull();
      });

      it('asks before the full wipe, and "Ne" keeps the progress', () => {
        click(TEXTS.hud.menu);
        click(TEXTS.hud.restart);
        const dialog = host().querySelector('[role="alertdialog"]');
        expect(dialog?.textContent).toContain(TEXTS.hud.restartConfirm);
        expect(document.activeElement?.textContent?.trim()).toBe(TEXTS.hud.no);
        click(TEXTS.hud.no);
        expect(host().querySelector('[role="alertdialog"]')).toBeNull();
        expect(text()).toContain(TEXTS.ch3a.npc);
      });

      it('closes the dialog on Escape and traps Tab inside it', () => {
        click(TEXTS.hud.menu);
        click(TEXTS.hud.restart);
        const dialog = host().querySelector('[role="alertdialog"]')!;
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(document.activeElement?.textContent?.trim()).toBe(TEXTS.hud.yes);
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(document.activeElement?.textContent?.trim()).toBe(TEXTS.hud.no);
        dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        render();
        expect(host().querySelector('[role="alertdialog"]')).toBeNull();
        expect(text()).toContain(TEXTS.ch3a.npc);
      });

      it('"Ano" wipes everything, the letter included', () => {
        click(TEXTS.hud.menu);
        click(TEXTS.hud.restart);
        click(TEXTS.hud.yes);
        expect(host().querySelector('app-intro')).not.toBeNull();
        expect(text()).not.toContain(TEXTS.intro.readLetter);
        expect(localStorage.getItem(SAVE_KEY)).toBeNull();
        expect(document.activeElement?.textContent?.trim()).toBe(TEXTS.intro.start);
      });
    });
  });

  describe('without WebGL', () => {
    it('shows the fallback instead of loading, and it opens the letter', () => {
      create();
      click(TEXTS.intro.start);
      expect(host().querySelector('app-loading')).toBeNull();
      expect(text()).toContain(TEXTS.intro.no3d);
      click(TEXTS.intro.openLetter);
      expect(host().querySelector('app-letter')).not.toBeNull();
      expect(TestBed.inject(GameStateService).letterUnlocked()).toBe(true);
    });

    it('a refreshed chapter also lands on the fallback', () => {
      save({ chapter: 'ch3a' });
      create();
      expect(text()).toContain(TEXTS.intro.no3d);
    });
  });

  describe('after the letter', () => {
    beforeEach(() => save({ chapter: 'letter', letterUnlocked: true }));

    it('opens straight to the letter', () => {
      create();
      expect(host().querySelector('app-letter')).not.toBeNull();
    });

    it('"Projít den znovu" goes to the intro, which offers "Přečíst dopis"', () => {
      create();
      click(TEXTS.letter.replay);
      expect(host().querySelector('app-intro')).not.toBeNull();
      click(TEXTS.intro.readLetter);
      expect(host().querySelector('app-letter')).not.toBeNull();
    });
  });

  it('toggles mute from the intro button', () => {
    create();
    click(TEXTS.hud.mute);
    expect(control(TEXTS.hud.unmute).getAttribute('aria-pressed')).toBe('true');
  });

  it.each([
    ['album', 'app-album'],
    ['letter', 'app-letter'],
    ['ch1', 'app-fallback'], // no WebGL in jsdom
  ])('offers the mute toggle on the %s screen', (chapter, selector) => {
    save({ chapter, letterUnlocked: chapter === 'letter' });
    create();
    expect(host().querySelector(selector)).not.toBeNull();
    click(TEXTS.hud.mute);
    expect(TestBed.inject(GameStateService).muted()).toBe(true);
    expect(host().querySelector(selector)).not.toBeNull(); // the album did not skip
    expect(control(TEXTS.hud.unmute).getAttribute('aria-pressed')).toBe('true');
  });

  it('focuses the fallback button', () => {
    save({ chapter: 'ch2' });
    create();
    expect(document.activeElement?.textContent?.trim()).toBe(TEXTS.intro.openLetter);
  });
});
