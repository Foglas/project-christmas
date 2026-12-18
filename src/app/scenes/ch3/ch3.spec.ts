import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameStateService, PLACEHOLDER_POLAROID, SAVE_KEY } from '../../game/game-state.service';
import { TITLE_CARD_MS } from '../../shared/hud/title-card';
import { TEXTS } from '../../shared/texts';
import {
  APPLE_FADE_MS,
  Ch3,
  DOUBLE_TAP_MS,
  POLAROID_HOLD_MS,
  STAR_LINE_MS,
  TABLE_DONE_MS,
} from './ch3';
import { CORRECT_ITEMS, CorrectItem } from './ch3-table';
import { fakeCh3Scene } from './ch3-scene.fake';
import { CH3_SCENE_LOADER, Ch3Scene, Ch3SceneFactory } from './ch3-scene.types';

let fixture: ComponentFixture<Ch3>;
let scene: Ch3Scene;
const ta = TEXTS.ch3a;
const tb = TEXTS.ch3b;

const host = () => fixture.nativeElement as HTMLElement;
const text = () => host().textContent ?? '';
const focused = () => document.activeElement?.getAttribute('aria-label');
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
function place(item: CorrectItem): void {
  press(ta.items[item]);
  expect(focused()).toBe(ta.spot);
  press(ta.spot);
}
function row(item: CorrectItem): string | null | undefined {
  const label = ta.checklist[item];
  return [...host().querySelectorAll('app-checklist li')]
    .map((li) => li.getAttribute('aria-label'))
    .find((l) => l?.startsWith(`${label}:`));
}
function pointer(type: string, x: number, y: number): void {
  const layer = host().querySelector('.swipe')!;
  layer.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
      pointerId: 7,
      isPrimary: true,
    }),
  );
  render();
}
/** A swipe from (x0, y0) to (x1, y1) over the stage. */
function swipeOver(x0: number, y0: number, x1: number, y1: number): void {
  pointer('pointerdown', x0, y0);
  pointer('pointermove', (x0 + x1) / 2, (y0 + y1) / 2);
  pointer('pointerup', x1, y1);
}

function save(chapter: string): void {
  localStorage.setItem(
    SAVE_KEY,
    JSON.stringify({
      v: 1,
      chapter,
      polaroids: ['placeholder', 'placeholder'],
      giftsOpened: 0,
      letterUnlocked: false,
    }),
  );
}

async function create(loader: () => Promise<Ch3SceneFactory>, titleCard = true): Promise<void> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [Ch3],
    providers: [{ provide: CH3_SCENE_LOADER, useValue: loader }],
  });
  fixture = TestBed.createComponent(Ch3);
  render();
  await vi.advanceTimersByTimeAsync(0);
  render();
  if (titleCard) advance(TITLE_CARD_MS);
}

/** Sets the whole table by keyboard and waits for the apple. */
function setTable(): void {
  CORRECT_ITEMS.forEach(place);
  advance(TABLE_DONE_MS + APPLE_FADE_MS);
}

describe('Ch3', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    scene = fakeCh3Scene(() => vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('from 3a', () => {
    beforeEach(async () => {
      save('ch3a');
      await create(() => Promise.resolve(() => scene));
    });

    it('opens on the table: title card, Kuba, the instruction, the checklist and 9 items', async () => {
      expect(text()).toContain(ta.npc);
      expect(text()).toContain(ta.instruction);
      expect(host().querySelectorAll('.item')).toHaveLength(9);
      expect(row('plates')).toBe(ta.checklistRow(ta.checklist.plates, false));
      expect(focused()).toBe(ta.items.plates);
      expect(host().querySelector('.spot')).toBeNull();
    });

    it('a held item lifts, shows only its own spot, and Escape puts it back', () => {
      press(ta.items.glasses);
      expect(scene.pick).toHaveBeenCalledWith('glasses');
      expect(control(ta.items.glasses).classList).toContain('held');
      expect(host().querySelectorAll('.spot')).toHaveLength(2); // both places at once
      expect(host().querySelectorAll('.spot[aria-label]')).toHaveLength(1);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      render();
      expect(scene.unpick).toHaveBeenCalledWith('glasses');
      expect(host().querySelector('.spot')).toBeNull();
      expect(focused()).toBe(ta.items.glasses);
    });

    it('ticks the checklist and says the special lines', () => {
      place('plates');
      expect(scene.place).toHaveBeenCalledWith('plates');
      expect(text()).toContain(ta.correct);
      expect(row('plates')).toBe(ta.checklistRow(ta.checklist.plates, true));
      expect(find(ta.items.plates)).toBeUndefined();
      expect(text()).not.toContain(ta.instruction);
      place('fishScale');
      expect(text()).toContain(ta.fishScale);
      place('extraPlate');
      expect(text()).toContain(ta.extraPlate);
    });

    it('wrong items bounce with their line; after 3 the correct ones glow', () => {
      press(ta.items.duck);
      expect(scene.bounce).toHaveBeenCalledWith('duck');
      expect(scene.pick).not.toHaveBeenCalled();
      expect(text()).toContain(ta.duck);
      press(ta.items.remote);
      expect(text()).toContain(ta.remote);
      expect(host().querySelector('.item.glow')).toBeNull();
      press(ta.items.slipper);
      expect(text()).toContain(ta.slipper);
      expect(text()).toContain(ta.after3Wrong);
      expect(host().querySelectorAll('.item.glow')).toHaveLength(6);
      expect(control(ta.items.duck).classList).not.toContain('glow');
    });

    it('plays 3a to the apple and 3b to ch4 by keyboard, saving after 3a', () => {
      const state = TestBed.inject(GameStateService);
      [...CORRECT_ITEMS].reverse().forEach(place); // any order
      expect(text()).toContain(ta.tableDone);
      expect(state.chapter()).toBe('ch3b');
      expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).chapter).toBe('ch3b');

      advance(TABLE_DONE_MS);
      expect(scene.toApple).toHaveBeenCalledWith(APPLE_FADE_MS);
      advance(APPLE_FADE_MS);
      expect(host().querySelector('app-checklist')).toBeNull();
      expect(text()).toContain(tb.npc);
      expect(text()).toContain(tb.instruction);
      expect(host().querySelector('.guide')).not.toBeNull();
      expect(focused()).toBe(tb.apple);

      press(tb.apple);
      expect(scene.cutApple).toHaveBeenCalled();
      expect(text()).toContain(tb.star);
      advance(STAR_LINE_MS);
      expect(text()).toContain(tb.polaroidPrompt);
      expect(focused()).toBe(TEXTS.hud.camera);
      press(TEXTS.hud.camera);
      expect(host().querySelector('app-polaroid')?.textContent).toContain(tb.polaroidCaption);
      expect(state.polaroids()[2]).toBe('data:image/jpeg;base64,CCCC');
      advance(POLAROID_HOLD_MS);
      expect(state.chapter()).toBe('ch4');
    });

    it('a horizontal swipe across the apple cuts it; a vertical one is a miss', () => {
      setTable();
      swipeOver(195, 300, 195, 650); // straight down through the apple
      expect(text()).toContain(tb.miss);
      expect(host().querySelector('.guide')).toBeNull();
      expect(scene.cutApple).not.toHaveBeenCalled();
      swipeOver(40, 470, 350, 490);
      expect(scene.cutApple).toHaveBeenCalled();
      expect(text()).toContain(tb.star);
    });

    it('after 5 misses the exact hint shows and any swipe over the apple counts', () => {
      setTable();
      for (let i = 0; i < 5; i++) swipeOver(195, 300, 195, 650);
      expect(text()).toContain(tb.after5Misses);
      expect(control(tb.apple).classList).toContain('pulse');
      swipeOver(195, 300, 195, 650);
      expect(scene.cutApple).toHaveBeenCalled();
    });

    it('a failed capture still leaves a (placeholder) polaroid', () => {
      scene.capture = () => null;
      setTable();
      press(tb.apple);
      advance(STAR_LINE_MS);
      press(TEXTS.hud.camera);
      expect(TestBed.inject(GameStateService).polaroids()[2]).toBe(PLACEHOLDER_POLAROID);
    });

    it('a quick double tap on an item does not put it straight back', () => {
      const plates = control(ta.items.plates);
      plates.click();
      plates.click(); // within DOUBLE_TAP_MS
      render();
      expect(control(ta.items.plates).classList).toContain('held');
      advance(DOUBLE_TAP_MS);
      press(ta.items.plates); // a deliberate second tap returns it
      expect(control(ta.items.plates).classList).not.toContain('held');
    });

    it('disposes the 3D scene when it leaves', () => {
      fixture.destroy();
      expect(scene.dispose).toHaveBeenCalled();
    });
  });

  it("never hides the held item's spot: an off-screen spot is pulled on screen", async () => {
    save('ch3a');
    const base = scene.view();
    const offscreen = { x: -18, y: 520, visible: false };
    scene.view = () => ({ ...base, spots: { ...base.spots, extraPlate: [offscreen] } });
    await create(() => Promise.resolve(() => scene));
    press(ta.items.extraPlate);
    const spot = control(ta.spot);
    expect(parseFloat(spot.style.left)).toBeGreaterThanOrEqual(44);
    expect(focused()).toBe(ta.spot);
    press(ta.spot);
    expect(scene.place).toHaveBeenCalledWith('extraPlate');
    expect(row('extraPlate')).toBe(ta.checklistRow(ta.checklist.extraPlate, true));
  });

  it('a refresh after 3a starts straight at the apple, without the table', async () => {
    save('ch3b');
    let options: unknown;
    await create(
      () =>
        Promise.resolve((_host, o) => {
          options = o;
          return scene;
        }),
      false,
    );
    expect(options).toEqual({ reducedMotion: false, start: 'apple' });
    expect(host().querySelector('app-title-card')).toBeNull();
    expect(host().querySelector('app-checklist')).toBeNull();
    expect(host().querySelector('.item')).toBeNull();
    expect(text()).toContain(tb.npc);
    expect(focused()).toBe(tb.apple);
    press(tb.apple);
    advance(STAR_LINE_MS);
    press(TEXTS.hud.camera);
    advance(POLAROID_HOLD_MS);
    expect(TestBed.inject(GameStateService).chapter()).toBe('ch4');
  });

  it('emits failed when the scene throws, so the game can fall back', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    save('ch3a');
    let failed = false;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [Ch3],
      providers: [
        {
          provide: CH3_SCENE_LOADER,
          useValue: () =>
            Promise.resolve(() => {
              throw new Error('no WebGL');
            }),
        },
      ],
    });
    fixture = TestBed.createComponent(Ch3);
    fixture.componentInstance.failed.subscribe(() => (failed = true));
    render();
    await vi.advanceTimersByTimeAsync(0);
    expect(failed).toBe(true);
  });
});
