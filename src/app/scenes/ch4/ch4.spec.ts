import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AudioService } from '../../game/audio.service';
import { GameStateService, PLACEHOLDER_POLAROID, SAVE_KEY } from '../../game/game-state.service';
import { TITLE_CARD_MS } from '../../shared/hud/title-card';
import { GIFTS, TEXTS } from '../../shared/texts';
import {
  BELL_MS,
  Ch4,
  ENVELOPE_MS,
  GLIDE_MS,
  PHOTO_WAIT_MS,
  POLAROID_HOLD_MS,
  TEAR_MS,
} from './ch4';
import { fakeCh4Scene } from './ch4-scene.fake';
import { CH4_SCENE_LOADER, Ch4Scene } from './ch4-scene.types';

let fixture: ComponentFixture<Ch4>;
let scene: Ch4Scene;
let play: ReturnType<typeof vi.fn<(name: string) => void>>;
const t = TEXTS.ch4;
const PHOTO = 'data:image/jpeg;base64,PPPP';

const host = () => fixture.nativeElement as HTMLElement;
const text = () => host().textContent ?? '';
const focused = () => document.activeElement?.getAttribute('aria-label');
const state = () => TestBed.inject(GameStateService);
function render(): void {
  fixture.detectChanges();
}
function advance(ms: number): void {
  vi.advanceTimersByTime(ms);
  render();
}
function find(label: string): HTMLElement | undefined {
  return [...host().querySelectorAll<HTMLElement>('button')].find(
    (el) => el.getAttribute('aria-label') === label,
  );
}
function control(label: string): HTMLElement {
  const found = find(label);
  if (!found) throw new Error(`No control "${label}"`);
  return found;
}
/** Enter on a focused button = a click with detail 0. */
function press(label: string): void {
  const el = control(label);
  el.focus();
  el.click();
  render();
}
function pointer(type: string, x: number, y: number): void {
  host()
    .querySelector('.swipe')!
    .dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        clientX: x,
        clientY: y,
        pointerId: 3,
        isPrimary: true,
      }),
    );
  render();
}
function swipeOver(x0: number, y0: number, x1: number, y1: number): void {
  pointer('pointerdown', x0, y0);
  pointer('pointermove', (x0 + x1) / 2, (y0 + y1) / 2);
  pointer('pointerup', x1, y1);
}
function giftButtons(): string[] {
  return [...host().querySelectorAll('.gift')].map((el) => el.getAttribute('aria-label') ?? '');
}
function progress(): string | null | undefined {
  return host().querySelector('app-gift-progress [role="img"]')?.getAttribute('aria-label');
}

function save(giftsOpened: number, photo: string | null): void {
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({
      v: 1,
      chapter: 'ch4',
      polaroids: ['placeholder', 'placeholder', 'placeholder', photo],
      giftsOpened,
      letterUnlocked: false,
    }),
  );
}

async function create(
  loader: () => Promise<() => Ch4Scene> = () => Promise.resolve(() => scene),
): Promise<void> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [Ch4],
    providers: [{ provide: CH4_SCENE_LOADER, useValue: loader }],
  });
  play = vi.fn<(name: string) => void>();
  vi.spyOn(TestBed.inject(AudioService), 'play').mockImplementation(play);
  fixture = TestBed.createComponent(Ch4);
  render();
  await vi.advanceTimersByTimeAsync(0);
  render();
}

/** Opens the glowing gift by keyboard up to its reveal. */
function unwrap(label: string): void {
  press(label);
  advance(GLIDE_MS);
  expect(focused()).toBe(t.bow);
  press(t.bow);
  expect(focused()).toBe(t.paper);
  press(t.paper);
  advance(TEAR_MS);
}

describe('Ch4', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    scene = fakeCh4Scene(() => vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('a fresh night', () => {
    beforeEach(async () => {
      save(0, null);
      await create();
    });

    it('title card, then the bell, then the automatic photo, then gift 1 glows', () => {
      expect(host().querySelector('app-title-card')?.textContent).toContain('Dárky');
      advance(TITLE_CARD_MS);
      expect(text()).toContain(t.bell);
      expect(play).toHaveBeenCalledWith('bell');
      // No HUD, no camera button: nothing to press.
      expect(host().querySelector('app-speech-bubble')).toBeNull();
      expect(find(TEXTS.hud.camera)).toBeUndefined();

      advance(BELL_MS);
      expect(host().querySelector('.flash')).not.toBeNull();
      expect(host().querySelector('app-polaroid')?.textContent).toContain(t.polaroidCaption);
      expect(state().polaroids()[3]).toMatch(/^data:image\/jpeg/);
      expect(text()).not.toContain(t.bell);

      advance(POLAROID_HOLD_MS);
      expect(host().querySelector('app-polaroid')).toBeNull();
      expect(text()).toContain(t.npc);
      expect(text()).toContain(t.instruction);
      expect(progress()).toBe(t.progress(0));
      expect(giftButtons()).toEqual([t.gifts[0]]);
      expect(focused()).toBe(t.gifts[0]);
    });

    it('opens all three gifts in order and hands over to the album', () => {
      advance(TITLE_CARD_MS + BELL_MS + POLAROID_HOLD_MS);

      unwrap(t.gifts[0]);
      expect(scene.toGift).toHaveBeenCalledWith(0, GLIDE_MS);
      expect(scene.untie).toHaveBeenCalled();
      expect(scene.tear).toHaveBeenCalled();
      expect(play).toHaveBeenCalledWith('paperTear');
      const card = host().querySelector('app-gift-card [role="dialog"]');
      expect(card?.getAttribute('aria-label')).toBe(t.gifts[0]);
      expect(card?.querySelector('h2')?.textContent?.trim()).toBe(GIFTS[0].title);
      const art = card?.querySelector('[role="img"]');
      expect(art?.getAttribute('aria-label')).toBe(GIFTS[0].imageAlt);
      expect(text()).toContain(GIFTS[0].npcLine);
      // Saved as soon as it is revealed.
      expect(state().giftsOpened()).toBe(1);
      expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).giftsOpened).toBe(1);
      expect(progress()).toBe(t.progress(1));
      expect(focused()).toBe(t.next);

      press(t.next);
      expect(scene.toTree).toHaveBeenCalled();
      expect(host().querySelector('app-gift-card')).toBeNull();
      advance(GLIDE_MS);
      expect(giftButtons()).toEqual([t.gifts[1]]);
      expect(focused()).toBe(t.gifts[1]);

      unwrap(t.gifts[1]);
      expect(host().querySelector('app-gift-card h2')?.textContent?.trim()).toBe(GIFTS[1].title);
      expect(text()).toContain(GIFTS[1].npcLine);
      press(t.next);
      advance(GLIDE_MS);
      // The envelope glows and Kuba says it is the last one.
      expect(giftButtons()).toEqual([t.gifts[2]]);
      expect(text()).toContain(t.envelope);

      unwrap(t.gifts[2]);
      expect(host().querySelector('app-gift-card')).toBeNull();
      expect(scene.openEnvelope).toHaveBeenCalled();
      expect(state().chapter()).toBe('ch4');
      advance(ENVELOPE_MS);
      expect(state().giftsOpened()).toBe(3);
      expect(state().chapter()).toBe('album');
      expect(state().polaroids()[3]).toMatch(/^data:image\/jpeg/);
    });

    it('a swipe before the bow shows the gold hint; then the bow and any swipe work', () => {
      advance(TITLE_CARD_MS + BELL_MS + POLAROID_HOLD_MS);
      press(t.gifts[0]);
      advance(GLIDE_MS);
      swipeOver(100, 396, 300, 396);
      expect(text()).toContain(t.bowFirst);
      expect(host().querySelector('app-hint-chip .gust')).not.toBeNull();
      expect(scene.tear).not.toHaveBeenCalled();
      expect(find(t.paper)).toBeUndefined();

      press(t.bow);
      expect(text()).toContain(t.tearPaper);
      expect(host().querySelector('.guide')).not.toBeNull();
      // A pointer tap on the paper doesn't tear it: only a swipe does.
      control(t.paper).dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      render();
      expect(scene.tear).not.toHaveBeenCalled();
      // A vertical swipe counts (any direction).
      swipeOver(195, 300, 195, 480);
      expect(scene.tear).toHaveBeenCalled();
      advance(TEAR_MS);
      expect(host().querySelector('app-gift-card')).not.toBeNull();
    });
  });

  it('a tap on the bow (pointer down and up on it) unties it, with no stroke', async () => {
    save(0, PHOTO);
    await create();
    advance(TITLE_CARD_MS);
    press(t.gifts[0]);
    advance(GLIDE_MS);
    const bow = control(t.bow);
    const at = { bubbles: true, clientX: 195, clientY: 396, pointerId: 5, isPrimary: true };
    bow.dispatchEvent(new PointerEvent('pointerdown', at));
    render();
    expect(host().querySelector('.trail')).toBeNull(); // no stroke, no pointer capture
    bow.dispatchEvent(new PointerEvent('pointerup', at));
    bow.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    render();
    expect(scene.untie).toHaveBeenCalled();
    expect(text()).toContain(t.tearPaper);
    expect(find(t.paper)).toBeDefined();
  });

  it('holding Enter on the bow does not also tear the paper', async () => {
    save(0, PHOTO);
    await create();
    advance(TITLE_CARD_MS);
    press(t.gifts[0]);
    advance(GLIDE_MS);
    press(t.bow);
    const repeat = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, cancelable: true });
    control(t.paper).dispatchEvent(repeat);
    expect(repeat.defaultPrevented).toBe(true);
    const first = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    control(t.paper).dispatchEvent(first);
    expect(first.defaultPrevented).toBe(false);
  });

  it('the gift marker shows 3 of 3 while the envelope opens', async () => {
    save(2, PHOTO);
    await create();
    expect(progress()).toBe(t.progress(2));
    unwrap(t.gifts[2]);
    expect(state().giftsOpened()).toBe(2); // saved only when it has opened
    expect(progress()).toBe(t.progress(3));
  });

  it('the photo waits for a slow 3D scene, then captures it', async () => {
    save(0, null);
    const late = TITLE_CARD_MS + BELL_MS + 1000;
    await create(() => new Promise((resolve) => setTimeout(() => resolve(() => scene), late)));
    advance(TITLE_CARD_MS + BELL_MS);
    expect(host().querySelector('app-polaroid')).toBeNull();
    expect(state().polaroids()[3]).toBeNull();
    await vi.advanceTimersByTimeAsync(1000);
    render();
    expect(state().polaroids()[3]).toMatch(/^data:image\/jpeg/);
    expect(host().querySelector('app-polaroid')).not.toBeNull();
  });

  it('the photo never blocks: with no scene it falls back to the placeholder', async () => {
    save(0, null);
    await create(() => new Promise(() => undefined));
    advance(TITLE_CARD_MS + BELL_MS + PHOTO_WAIT_MS);
    expect(state().polaroids()[3]).toBe(PLACEHOLDER_POLAROID);
    advance(POLAROID_HOLD_MS);
    expect(text()).toContain(t.instruction);
  });

  it('a failed capture stores the placeholder polaroid and play goes on', async () => {
    save(0, null);
    scene = { ...fakeCh4Scene(() => vi.fn()), capture: () => null };
    await create();
    advance(TITLE_CARD_MS + BELL_MS);
    expect(state().polaroids()[3]).toBe(PLACEHOLDER_POLAROID);
    expect(host().querySelector('app-polaroid')).not.toBeNull();
    advance(POLAROID_HOLD_MS);
    expect(giftButtons()).toEqual([t.gifts[0]]);
  });

  it('a refresh with the photo taken skips the bell and the photo', async () => {
    save(0, PHOTO);
    const capture = vi.fn(() => 'data:image/jpeg;base64,NEW');
    scene = { ...fakeCh4Scene(() => vi.fn()), capture };
    await create();
    advance(TITLE_CARD_MS);
    expect(text()).not.toContain(t.bell);
    expect(play).not.toHaveBeenCalledWith('bell');
    expect(capture).not.toHaveBeenCalled();
    expect(state().polaroids()[3]).toBe(PHOTO);
    expect(giftButtons()).toEqual([t.gifts[0]]);
    expect(focused()).toBe(t.gifts[0]);
  });

  it('resumes from giftsOpened 1 under the tree at gift 2', async () => {
    save(1, PHOTO);
    await create();
    expect(host().querySelector('app-title-card')).toBeNull();
    expect(text()).not.toContain(t.bell);
    expect(text()).toContain(t.npc);
    expect(progress()).toBe(t.progress(1));
    expect(giftButtons()).toEqual([t.gifts[1]]);
    expect(focused()).toBe(t.gifts[1]);
    unwrap(t.gifts[1]);
    expect(state().giftsOpened()).toBe(2);
  });

  it('resumes from giftsOpened 2 at the envelope, which leads to the album', async () => {
    save(2, PHOTO);
    await create();
    expect(text()).toContain(t.envelope);
    expect(giftButtons()).toEqual([t.gifts[2]]);
    unwrap(t.gifts[2]);
    advance(ENVELOPE_MS);
    expect(state().chapter()).toBe('album');
  });

  it('emits failed when the 3D scene cannot load', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    save(0, null);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [Ch4],
      providers: [
        { provide: CH4_SCENE_LOADER, useValue: () => Promise.reject(new Error('chunk failed')) },
      ],
    });
    fixture = TestBed.createComponent(Ch4);
    const failed = vi.fn();
    fixture.componentInstance.failed.subscribe(failed);
    render();
    await vi.advanceTimersByTimeAsync(0);
    expect(failed).toHaveBeenCalled();
  });
});
