import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';

/**
 * Focuses its element once it has rendered: put it on the main control of a
 * screen, so keyboard and screen-reader focus follows a scene change.
 */
@Directive({ selector: '[appAutofocus]' })
export class AutoFocus {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => el.focus({ preventScroll: true }));
  }
}
