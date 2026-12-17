import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameStateService, PLACEHOLDER_POLAROID, SAVE_KEY } from '../../game/game-state.service';
import { TITLE_CARD_MS } from '../../shared/hud/title-card';
import { TEXTS } from '../../shared/texts';
import { Ch1, DONE_LINE_MS, POLAROID_HOLD_MS } from './ch1';
import { ORNAMENTS } from './ch1-puzzle';
import { CH1_SCENE_LOADER, Ch1Scene, Ch1SceneFactory } from './ch1-scene.types';

/** A stand-in for the Three.js scene: 12 visible slots in a row, every tap misses. */
function fakeCh1Scene(): Ch1Scene {
  return {
    view: () => ({
      slots: Array.from({ length: 12 }, (_, i) => ({ x: 60 + i * 20, y: 300, visible: true })),
      tip: { x: 130, y: 80, width: 120, height: 140 },
    }),
    onViewChange: () => undefined,
    hitTest: () => ({ zone: 'outside', distances: [] }),
    look: () => undefined,
    lookStart: () => undefined,
    lookEnd: () => undefined,
    placeOrnament: vi.fn(),
    placeStar: vi.fn(),
    setInBox: vi.fn(),
    lightsOn: vi.fn(),
    pose: vi.fn(),
    capture: () => 'data:image/jpeg;base64,AAAA',
    dispose: vi.fn(),
  };
}

let fixture: ComponentFixture<Ch1>;
let scene: Ch1Scene;

function host(): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function render(): void {
  fixture.detectChanges();
}

function control(label: string): HTMLElement {
  const found = [...host().querySelectorAll<HTMLElement>('button')].find(
    (el) => el.getAttribute('aria-label') === label,
  );
  if (!found) throw new Error(`No control "${label}"`);
  return found;
}

function click(label: string): void {
  control(label).click();
  render();
}

function text(): string {
  return host().textContent ?? '';
}

async function create(loader: () => Promise<Ch1SceneFactory>): Promise<void> {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [Ch1],
    providers: [{ provide: CH1_SCENE_LOADER, useValue: loader }],
  });
  fixture = TestBed.createComponent(Ch1);
  render();
  await vi.advanceTimersByTimeAsync(0); // the lazy scene "loads"
  render();
  vi.advanceTimersByTime(TITLE_CARD_MS);
  render();
}

describe('Ch1', () => {
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        chapter: 'ch1',
        polaroids: [],
        giftsOpened: 0,
        letterUnlocked: false,
      }),
    );
    vi.useFakeTimers();
    scene = fakeCh1Scene();
    await create(() => Promise.resolve(() => scene));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('greets with Kuba, the instruction chip and the ornament box', () => {
    expect(text()).toContain(TEXTS.ch1.npcArrival);
    expect(text()).toContain(TEXTS.ch1.instruction);
    const box = host().querySelector(`[role="group"][aria-label="${TEXTS.ch1.box}"]`);
    expect(box?.querySelectorAll('button')).toHaveLength(9);
    expect(control(TEXTS.ch1.ornaments.star).getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch1.ornaments.red);
  });

  it('shows free slot buttons only while an ornament is in hand', () => {
    expect(host().querySelectorAll('.slot')).toHaveLength(0);
    click(TEXTS.ch1.ornaments.gold);
    expect(control(TEXTS.ch1.ornaments.gold).getAttribute('aria-pressed')).toBe('true');
    expect(host().querySelectorAll('.slot')).toHaveLength(12);
    expect(control(TEXTS.ch1.slot(1))).toBeTruthy();
  });

  it('places on a slot, hides the instruction and empties the cell', () => {
    click(TEXTS.ch1.ornaments.gold);
    click(TEXTS.ch1.slot(3));
    expect(scene.placeOrnament).toHaveBeenCalledWith(2, 'gold');
    expect(text()).not.toContain(TEXTS.ch1.instruction);
    expect(() => control(TEXTS.ch1.ornaments.gold)).toThrow();
    expect(host().querySelectorAll('.slot')).toHaveLength(0);
  });

  it('Escape returns the held ornament', () => {
    click(TEXTS.ch1.ornaments.bell);
    host().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    render();
    expect(control(TEXTS.ch1.ornaments.bell).getAttribute('aria-pressed')).toBe('false');
  });

  it('Escape on a focused slot puts focus back on that ornament in the box', () => {
    click(TEXTS.ch1.ornaments.gold);
    control(TEXTS.ch1.slot(3)).focus();
    render();
    expect(host().querySelector('.held.on-slot')).not.toBeNull();
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    render();
    render();
    expect(host().querySelectorAll('.slot')).toHaveLength(0);
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.ch1.ornaments.gold);
  });

  it('a slot focused before Escape does not pin the next ornament picked by pointer', () => {
    click(TEXTS.ch1.ornaments.gold);
    control(TEXTS.ch1.slot(3)).focus();
    render();
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    render();
    control(TEXTS.ch1.ornaments.red).dispatchEvent(
      new MouseEvent('click', { bubbles: true, detail: 1, clientX: 200, clientY: 600 }),
    );
    render();
    const held = host().querySelector<HTMLElement>('.held');
    expect(held).not.toBeNull();
    expect(held!.classList.contains('on-slot')).toBe(false);
    expect(held!.style.top).toBe(`${600 - 30}px`); // follows the pointer, lifted above the finger
  });

  it("keeps keyboard focus on Kuba's line between the star and the camera", () => {
    ORNAMENTS.forEach((o, i) => {
      click(TEXTS.ch1.ornaments[o]);
      click(TEXTS.ch1.slot(i + 1));
    });
    control(TEXTS.ch1.tip).focus();
    click(TEXTS.ch1.tip);
    render();
    expect(document.activeElement?.classList.contains('talk')).toBe(true);
    vi.advanceTimersByTime(DONE_LINE_MS);
    render();
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.hud.camera);
  });

  it('the locked star shows the "too early" hint', () => {
    click(TEXTS.ch1.ornaments.star);
    expect(text()).toContain(TEXTS.ch1.starTooEarly);
  });

  it('plays to the end by keyboard: 8 ornaments, star, photo, next chapter', () => {
    const state = TestBed.inject(GameStateService);
    ORNAMENTS.forEach((o, i) => {
      if (i === 4) expect(text()).toContain(TEXTS.ch1.after4);
      click(TEXTS.ch1.ornaments[o]);
      click(TEXTS.ch1.slot(i + 1));
    });
    expect(text()).toContain(TEXTS.ch1.starUnlocked);
    expect(control(TEXTS.ch1.ornaments.star).getAttribute('aria-disabled')).toBeNull();

    click(TEXTS.ch1.tip);
    expect(scene.placeStar).toHaveBeenCalledTimes(1);
    expect(scene.lightsOn).toHaveBeenCalled();
    expect(text()).toContain(TEXTS.ch1.done);
    expect(host().querySelector('app-ornament-tray')).toBeNull();

    vi.advanceTimersByTime(DONE_LINE_MS);
    render();
    expect(text()).toContain(TEXTS.ch1.polaroidPrompt);
    expect(document.activeElement?.getAttribute('aria-label')).toBe(TEXTS.hud.camera);

    click(TEXTS.hud.camera);
    expect(host().querySelector('app-polaroid')?.textContent).toContain(TEXTS.ch1.polaroidCaption);
    expect(state.polaroids()[0]).toBe('data:image/jpeg;base64,AAAA');
    click(TEXTS.hud.camera); // a second shot is ignored
    expect(state.chapter()).toBe('ch1');

    vi.advanceTimersByTime(POLAROID_HOLD_MS);
    expect(state.chapter()).toBe('ch2');
  });

  it('a failed capture still leaves a (placeholder) polaroid', () => {
    scene.capture = () => null;
    ORNAMENTS.forEach((o, i) => {
      click(TEXTS.ch1.ornaments[o]);
      click(TEXTS.ch1.slot(i + 1));
    });
    click(TEXTS.ch1.tip);
    vi.advanceTimersByTime(DONE_LINE_MS);
    render();
    click(TEXTS.hud.camera);
    expect(TestBed.inject(GameStateService).polaroids()[0]).toBe(PLACEHOLDER_POLAROID);
  });

  it('disposes the 3D scene when it leaves', () => {
    fixture.destroy();
    expect(scene.dispose).toHaveBeenCalled();
  });
});

describe('Ch1 without a working 3D scene', () => {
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
      imports: [Ch1],
      providers: [
        {
          provide: CH1_SCENE_LOADER,
          useValue: () =>
            Promise.resolve(() => {
              throw new Error('no WebGL');
            }),
        },
      ],
    });
    fixture = TestBed.createComponent(Ch1);
    fixture.componentInstance.failed.subscribe(() => (failed = true));
    render();
    await vi.advanceTimersByTimeAsync(0);
    expect(failed).toBe(true);
  });
});

describe('Ch1 slots under the HUD', () => {
  /** Lays the Kuba bubble panel over the slot row (y = 300) from x = 0 to `right`. */
  async function createWithBubbleTo(right: number): Promise<void> {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly cb: () => void) {}
        observe(): void {
          this.cb();
        }
        disconnect(): void {
          // nothing to release
        }
      },
    );
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const r = this.classList.contains('talk')
        ? { left: 0, top: 280, right, bottom: 320 }
        : { left: 0, top: 0, right: 0, bottom: 0 };
      return {
        ...r,
        x: r.left,
        y: r.top,
        width: r.right - r.left,
        height: r.bottom - r.top,
      } as DOMRect;
    });
    localStorage.clear();
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 1,
        chapter: 'ch1',
        polaroids: [],
        giftsOpened: 0,
        letterUnlocked: false,
      }),
    );
    await create(() => Promise.resolve(() => fakeCh1Scene()));
  }

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('hides slot buttons that sit under the bubble', async () => {
    await createWithBubbleTo(60); // covers slots 1-2 (x 60, 80)
    click(TEXTS.ch1.ornaments.gold);
    expect(host().querySelectorAll('.slot')).toHaveLength(10);
    expect(() => control(TEXTS.ch1.slot(1))).toThrow();
  });

  it('keeps covered slots as buttons when too few would be left (no keyboard softlock)', async () => {
    await createWithBubbleTo(140); // covers slots 1-6: 6 usable < 8 ornaments to hang
    click(TEXTS.ch1.ornaments.gold);
    expect(host().querySelectorAll('.slot')).toHaveLength(12);
    expect(control(TEXTS.ch1.slot(1))).toBeTruthy();
  });
});
