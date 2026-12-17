import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TEXTS } from '../texts';
import { HoldButton } from './hold-button';

@Component({
  imports: [HoldButton],
  template: `
    <app-hold-button
      [desktop]="desktop()"
      [hint]="desktop() ? hintText : null"
      (holding)="log.push($event)"
    />
  `,
})
class Host {
  readonly desktop = signal(false);
  readonly hintText = TEXTS.ch2.desktopHint;
  readonly log: boolean[] = [];
}

let fixture: ComponentFixture<Host>;

function button(): HTMLButtonElement {
  return (fixture.nativeElement as HTMLElement).querySelector('app-hold-button button')!;
}

function log(): boolean[] {
  return fixture.componentInstance.log;
}

function pointer(type: string, init: PointerEventInit = {}): void {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    pointerId: 1,
    pointerType: 'touch',
    ...init,
  });
  button().dispatchEvent(event);
  fixture.detectChanges();
}

function key(
  type: 'keydown' | 'keyup',
  init: KeyboardEventInit = {},
  target: EventTarget = document,
): KeyboardEvent {
  const event = new KeyboardEvent(type, {
    key: ' ',
    code: 'Space',
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  fixture.detectChanges();
  return event;
}

describe('HoldButton', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Host] });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });

  it('is labelled "Chránit plamen" and not pressed', () => {
    expect(button().textContent?.trim()).toBe(TEXTS.ch2.protectFlame);
    expect(button().getAttribute('aria-pressed')).toBe('false');
    expect(button().querySelector('svg')).toBeNull();
  });

  it('shows the space-bar icon on desktop', () => {
    fixture.componentInstance.desktop.set(true);
    fixture.detectChanges();
    expect(button().querySelector('svg')).not.toBeNull();
  });

  it('holds while a pointer is down, with capture', () => {
    const capture = vi.fn();
    button().setPointerCapture = capture;
    pointer('pointerdown');
    expect(capture).toHaveBeenCalledWith(1);
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(log()).toEqual([true]);
    pointer('pointerup');
    expect(button().getAttribute('aria-pressed')).toBe('false');
    expect(log()).toEqual([true, false]);
  });

  it.each(['pointercancel', 'pointerleave', 'lostpointercapture'])('%s lets go', (type) => {
    pointer('pointerdown');
    pointer(type);
    expect(log()).toEqual([true, false]);
  });

  it('two fingers: lifting one keeps the hold, lifting both lets go', () => {
    pointer('pointerdown', { pointerId: 1 });
    pointer('pointerdown', { pointerId: 2 });
    pointer('pointerup', { pointerId: 1 });
    expect(button().getAttribute('aria-pressed')).toBe('true');
    pointer('pointerleave', { pointerId: 1 }); // a stray leave of the lifted finger
    expect(button().getAttribute('aria-pressed')).toBe('true');
    pointer('pointerup', { pointerId: 2 });
    expect(log()).toEqual([true, false]);
  });

  it('a Space already held when the button appears counts (its first repeat presses)', () => {
    const first = key('keydown', { repeat: true });
    expect(first.defaultPrevented).toBe(true);
    expect(button().getAttribute('aria-pressed')).toBe('true');
    key('keydown', { repeat: true });
    expect(log()).toEqual([true]);
    key('keyup');
    expect(log()).toEqual([true, false]);
  });

  it('on desktop the Space hint describes the button for screen readers', () => {
    expect(button().getAttribute('aria-describedby')).toBeNull();
    fixture.componentInstance.desktop.set(true);
    fixture.detectChanges();
    const id = button().getAttribute('aria-describedby')!;
    expect((fixture.nativeElement as HTMLElement).querySelector(`#${id}`)?.textContent).toBe(
      'Drž tlačítko nebo mezerník.',
    );
  });

  it('ignores a right mouse button', () => {
    pointer('pointerdown', { button: 2, pointerType: 'mouse' });
    expect(log()).toEqual([]);
  });

  it('holds while Space is down, ignoring key repeat', () => {
    const down = key('keydown');
    expect(down.defaultPrevented).toBe(true); // no page scroll, no click
    expect(button().getAttribute('aria-pressed')).toBe('true');
    const repeat = key('keydown', { repeat: true });
    expect(repeat.defaultPrevented).toBe(true);
    expect(log()).toEqual([true]);
    key('keyup');
    expect(log()).toEqual([true, false]);
  });

  it('pointer and Space together: held until both let go', () => {
    pointer('pointerdown');
    key('keydown');
    pointer('pointerup');
    expect(button().getAttribute('aria-pressed')).toBe('true');
    key('keyup');
    expect(log()).toEqual([true, false]);
  });

  it('ignores other keys, modified Space and Space meant for the menu', () => {
    key('keydown', { key: 'Enter', code: 'Enter' });
    key('keydown', { ctrlKey: true });
    const menu = document.createElement('app-menu');
    const item = document.createElement('button');
    menu.appendChild(item);
    document.body.appendChild(menu);
    const event = key('keydown', {}, item);
    expect(event.defaultPrevented).toBe(false);
    expect(log()).toEqual([]);
    menu.remove();
  });

  it('window blur lets go', () => {
    key('keydown');
    pointer('pointerdown');
    window.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(button().getAttribute('aria-pressed')).toBe('false');
    expect(log()).toEqual([true, false]);
  });

  it('a hidden tab lets go', () => {
    key('keydown');
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    fixture.detectChanges();
    expect(log()).toEqual([true, false]);
    hidden.mockRestore();
  });

  it('stops listening once removed', () => {
    fixture.destroy();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space' }));
    expect(log()).toEqual([]);
  });
});
