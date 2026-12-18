import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { MockInstance } from 'vitest';
import { AudioService } from '../../game/audio.service';
import { GameStateService, PLACEHOLDER_POLAROID, SAVE_KEY } from '../../game/game-state.service';
import { TITLE_CARD_MS } from '../../shared/hud/title-card';
import { TEXTS } from '../../shared/texts';
import { Ch2, POLAROID_HOLD_MS } from './ch2';
import { TIMING } from './ch2-walk';
import { fakeCh2Scene } from './ch2-scene.fake';
import { CH2_SCENE_LOADER, Ch2Scene, Ch2SceneFactory } from './ch2-scene.types';

let fixture: ComponentFixture<Ch2>;
let scene: Ch2Scene;
let wind: MockInstance<AudioService['wind']>;
let outdoors: MockInstance<AudioService['setOutdoors']>;

const host = () => fixture.nativeElement as HTMLElement;
const text = () => host().textContent ?? '';
function render(): void {
  fixture.detectChanges();
}
function advance(ms: number): void {
  vi.advanceTimersByTime(ms);
  render();
}
function control(label: string): HTMLElement {
  const found = [...host().querySelectorAll<HTMLElement>('button')].find(
    (el) => el.getAttribute('aria-label') === label || el.textContent?.trim() === label,
  );
  if (!found) throw new Error(`No control "${label}"`);
  return found;
}
/** Enter on a focused button = a click. */
function press(label: string): void {
  const el = control(label);
  el.focus();
  el.click();
  render();
}
function space(type: 'keydown' | 'keyup'): void {
  document.dispatchEvent(new KeyboardEvent(type, { key: ' ', code: 'Space', bubbles: true }));
  render();
}
/** Waits through the settle (or tram) into the warning, then holds Space through the gust. */
function surviveGust(lead: number): void {
  advance(lead);
  expect(text()).toContain(TEXTS.ch2.gustWarning);
  space('keydown');
  advance(TIMING.warning + TIMING.gust + 100);
  space('keyup');
  expect(text()).toContain(TEXTS.ch2.gustSurvived);
}

async function create(loader: () => Promise<Ch2SceneFactory>): Promise<void> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [Ch2],
    providers: [{ provide: CH2_SCENE_LOADER, useValue: loader }],
  });
  fixture = TestBed.createComponent(Ch2);
  render();
  await vi.advanceTimersByTimeAsync(0);
  render();
  advance(TITLE_CARD_MS);
}

describe('Ch2', () => {
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        chapter: 'ch2',
        polaroids: [],
        giftsOpened: 0,
        letterUnlocked: false,
      }),
    );
    vi.useFakeTimers();
    wind = vi.spyOn(AudioService.prototype, 'wind');
    outdoors = vi.spyOn(AudioService.prototype, 'setOutdoors');
    scene = fakeCh2Scene(() => vi.fn());
    await create(() => Promise.resolve(() => scene));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('starts at the chapel with the lantern focused and no lives', () => {
    expect(text()).toContain(TEXTS.ch2.npcStart);
    expect(text()).toContain(TEXTS.ch2.atChapel);
    expect(host().querySelector('app-lives')).toBeNull();
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch2.volunteerLantern);
  });

  it('plays to ch3a by keyboard, holding Space through all three gusts', () => {
    const state = TestBed.inject(GameStateService);
    press(TEXTS.ch2.volunteerLantern);
    expect(text()).toContain(TEXTS.ch2.lightTaken);
    expect(host().querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
      TEXTS.ch2.lives(3),
    );
    expect(scene.moveTo).toHaveBeenCalledWith('chapelOut', TIMING.glide);
    advance(TIMING.lit + 100);
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch2.nextStop);

    press(TEXTS.ch2.nextStop); // street
    surviveGust(TIMING.glide + TIMING.settle + 100);
    press(TEXTS.ch2.nextStop); // square: the tram first
    advance(TIMING.glide + 100);
    expect(text()).toContain(TEXTS.ch2.tram);
    expect(scene.passTram).toHaveBeenCalledTimes(1);
    surviveGust(TIMING.tram);
    press(TEXTS.ch2.nextStop); // Týn corner
    surviveGust(TIMING.glide + TIMING.settle + 100);
    expect(scene.setWind).toHaveBeenCalledWith('gust');
    press(TEXTS.ch2.nextStop); // front door
    advance(TIMING.glide + 100);
    expect(text()).toContain(TEXTS.ch2.frontDoor);
    press(TEXTS.ch2.goHome);
    advance(TIMING.glide + 100);
    expect(host().querySelector('app-lives')).toBeNull();
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch2.candle);
    press(TEXTS.ch2.candle);
    expect(scene.lightCandle).toHaveBeenCalled();
    expect(text()).toContain(TEXTS.ch2.done);
    advance(TIMING.done + 100);
    expect(text()).toContain(TEXTS.ch2.polaroidPrompt);
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.hud.camera);

    press(TEXTS.hud.camera);
    expect(host().querySelector('app-polaroid')?.textContent).toContain(TEXTS.ch2.polaroidCaption);
    expect(state.polaroids()[1]).toBe('data:image/jpeg;base64,BBBB');
    press(TEXTS.hud.camera); // ignored
    advance(POLAROID_HOLD_MS);
    expect(state.chapter()).toBe('ch3a');
  });

  it('a gust without holding costs a life; losing all three relights and repeats it', () => {
    press(TEXTS.ch2.volunteerLantern);
    advance(TIMING.lit + 100);
    const lives = () => host().querySelector('app-lives [role="img"]')?.getAttribute('aria-label');
    for (const left of [2, 1]) {
      press(TEXTS.ch2.nextStop);
      advance(
        TIMING.glide +
          (left === 1 ? TIMING.tram : TIMING.settle) +
          TIMING.warning +
          TIMING.gust +
          200,
      );
      expect(lives()).toBe(TEXTS.ch2.lives(left));
      expect(text()).toContain(TEXTS.ch2.lostLife);
    }
    press(TEXTS.ch2.nextStop); // Týn corner
    advance(TIMING.glide + TIMING.settle + TIMING.warning + 100);
    expect(text()).toContain(TEXTS.ch2.allLivesLost);
    expect(lives()).toBe(TEXTS.ch2.lives(3));
    expect(control(TEXTS.ch2.protectFlame)).toBeTruthy();
    expect(() => control(TEXTS.ch2.nextStop)).toThrow(); // the same gust comes again
    surviveGust(TIMING.relight + 100);
    expect(control(TEXTS.ch2.nextStop)).toBeTruthy();
  });

  it('a pointer hold on "Chránit plamen" protects the flame; window blur lets go', () => {
    press(TEXTS.ch2.volunteerLantern);
    advance(TIMING.lit + 100);
    press(TEXTS.ch2.nextStop);
    advance(TIMING.glide + TIMING.settle + 100);
    const hold = control(TEXTS.ch2.protectFlame);
    hold.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, button: 0 }));
    render();
    expect(hold.getAttribute('aria-pressed')).toBe('true');
    expect(scene.setFlame).toHaveBeenLastCalledWith('steady');
    advance(TIMING.warning + 300);
    window.dispatchEvent(new Event('blur'));
    render();
    expect(text()).toContain(TEXTS.ch2.lostLife);
    expect(scene.setFlame).toHaveBeenLastCalledWith('flicker');
  });

  it('the walk pauses while the menu or its confirmation is open (no gust behind her back)', () => {
    press(TEXTS.ch2.volunteerLantern);
    advance(TIMING.lit + 100);
    press(TEXTS.ch2.nextStop);
    advance(TIMING.glide + 100); // standing at the street, before the warning
    press(TEXTS.hud.menu);
    advance(10_000);
    expect(text()).not.toContain(TEXTS.ch2.gustWarning);
    press(TEXTS.hud.restart); // the confirmation keeps it paused too
    advance(10_000);
    expect(text()).not.toContain(TEXTS.ch2.gustWarning);
    press(TEXTS.hud.no);
    advance(TIMING.settle + 100);
    expect(text()).toContain(TEXTS.ch2.gustWarning);
    expect(host().querySelector('app-lives [role="img"]')?.getAttribute('aria-label')).toBe(
      TEXTS.ch2.lives(3),
    );
  });

  it('a failed capture still leaves a (placeholder) polaroid', () => {
    scene.capture = () => null;
    const state = TestBed.inject(GameStateService);
    press(TEXTS.ch2.volunteerLantern);
    advance(TIMING.lit + 100);
    for (const lead of [TIMING.settle, TIMING.tram, TIMING.settle]) {
      press(TEXTS.ch2.nextStop);
      surviveGust(TIMING.glide + lead + 100);
    }
    press(TEXTS.ch2.nextStop);
    advance(TIMING.glide + 100);
    press(TEXTS.ch2.goHome);
    advance(TIMING.glide + 100);
    press(TEXTS.ch2.candle);
    advance(TIMING.done + 100);
    press(TEXTS.hud.camera);
    expect(state.polaroids()[1]).toBe(PLACEHOLDER_POLAROID);
  });

  it('disposes the 3D scene when it leaves', () => {
    fixture.destroy();
    expect(scene.dispose).toHaveBeenCalled();
  });

  it('is outdoors for the walk (no music box) and back indoors at the front door', () => {
    expect(outdoors.mock.calls).toEqual([[true]]);
    press(TEXTS.ch2.volunteerLantern);
    advance(TIMING.lit + 100);
    for (const lead of [TIMING.settle, TIMING.tram, TIMING.settle]) {
      press(TEXTS.ch2.nextStop);
      surviveGust(TIMING.glide + lead + 100);
    }
    expect(outdoors.mock.calls).toEqual([[true]]);
    press(TEXTS.ch2.nextStop); // front door
    advance(TIMING.glide + 100);
    expect(text()).toContain(TEXTS.ch2.frontDoor);
    expect(outdoors.mock.calls).toEqual([[true], [false]]);
  });

  it('the wind rises at each warning, peaks in the gust and calms after it', () => {
    press(TEXTS.ch2.volunteerLantern);
    advance(TIMING.lit + 100);
    press(TEXTS.ch2.nextStop);
    advance(TIMING.glide + TIMING.settle + 100);
    expect(wind.mock.calls).toEqual([['warning']]);
    space('keydown');
    advance(TIMING.warning);
    expect(wind.mock.calls).toEqual([['warning'], ['gust']]);
    advance(TIMING.gust + 100);
    space('keyup');
    expect(wind.mock.calls).toEqual([['warning'], ['gust'], ['calm']]);
  });

  it('losing all lives calms the wind for the relight; leaving calms it too', () => {
    press(TEXTS.ch2.volunteerLantern);
    advance(TIMING.lit + 100);
    for (const lead of [TIMING.settle, TIMING.tram]) {
      press(TEXTS.ch2.nextStop);
      advance(TIMING.glide + lead + TIMING.warning + TIMING.gust + 200);
    }
    press(TEXTS.ch2.nextStop); // Týn corner: the last life goes
    advance(TIMING.glide + TIMING.settle + TIMING.warning + 100);
    expect(text()).toContain(TEXTS.ch2.allLivesLost);
    expect(wind).toHaveBeenLastCalledWith('calm');
    wind.mockClear();
    fixture.destroy();
    expect(wind).toHaveBeenCalledWith('calm');
  });
});

describe('Ch2 without a working 3D scene', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('emits failed when the scene throws, so the game can fall back', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    let failed = false;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [Ch2],
      providers: [
        {
          provide: CH2_SCENE_LOADER,
          useValue: () =>
            Promise.resolve(() => {
              throw new Error('no WebGL');
            }),
        },
      ],
    });
    fixture = TestBed.createComponent(Ch2);
    fixture.componentInstance.failed.subscribe(() => (failed = true));
    render();
    await vi.advanceTimersByTimeAsync(0);
    expect(failed).toBe(true);
  });
});
