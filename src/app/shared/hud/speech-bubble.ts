import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NPC_JMENO } from '../texts';

/**
 * Kuba's speech bubble. A line stays until the next one replaces it; it never
 * needs a tap, so it can never block play.
 */
@Component({
  selector: 'app-speech-bubble',
  template: `
    <img src="kuba-avatar.svg" alt="" width="48" height="48" />
    <div class="bubble" role="status">
      <span class="name">{{ name }}</span>
      @for (l of [line()]; track l) {
        <p class="motion-fade">{{ l }}</p>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: flex-end;
      gap: 10px;
    }
    img {
      flex: none;
      width: 48px;
      height: 48px;
    }
    .bubble {
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-lg) var(--radius-lg) var(--radius-lg) var(--radius-sm);
      background: var(--surface);
      color: var(--ink);
      box-shadow: var(--shadow-bubble);
    }
    .name {
      display: block;
      font-size: var(--fs-label);
      line-height: var(--lh-label);
      font-weight: var(--fw-label);
      color: var(--berry-red);
    }
    p {
      font-size: var(--fs-body);
      line-height: 1.4;
      font-weight: var(--fw-body);
      animation: line-in var(--t-ui) both;
    }
    @keyframes line-in {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      p {
        animation-name: line-fade;
      }
      @keyframes line-fade {
        from {
          opacity: 0;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpeechBubble {
  readonly line = input.required<string>();
  protected readonly name = NPC_JMENO;
}
