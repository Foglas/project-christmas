import { ChangeDetectionStrategy, Component, input } from '@angular/core';

interface Flake {
  x: string;
  y: string;
  size: string;
  delay: string;
}

/**
 * Deterministic scatter (the same every time, and in tests). Flakes settle on a
 * ring near the screen edges, so they frame the letter instead of hiding behind it.
 */
function scatter(count: number): Flake[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180;
    const r = 0.82 + ((i * 7) % 10) / 40;
    return {
      x: `${50 + Math.cos(a) * r * 50}%`,
      y: `${46 + Math.sin(a) * r * 52}%`,
      size: `${3 + (i % 3) * 1.5}px`,
      delay: `${(i % 5) * 60}ms`,
    };
  });
}

/**
 * Decorative snow. `fall`: two slow CSS layers. `burst`: flakes scatter once from
 * the centre (the letter). Under prefers-reduced-motion both are still images.
 */
@Component({
  selector: 'app-snow',
  template: `
    @if (mode() === 'burst') {
      @for (f of flakes; track $index) {
        <i
          [style.--x]="f.x"
          [style.--y]="f.y"
          [style.--s]="f.size"
          [style.animation-delay]="f.delay"
        ></i>
      }
    }
  `,
  styleUrl: './snow.scss',
  host: { 'aria-hidden': 'true', '[class]': 'mode()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Snow {
  readonly mode = input<'fall' | 'burst'>('fall');
  protected readonly flakes = scatter(24);
}
