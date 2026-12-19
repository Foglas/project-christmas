import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DAREK_1, DAREK_2, Gift, GIFTS, TEXTS } from '../../shared/texts';
import { GiftCard } from './gift-card';

let fixture: ComponentFixture<GiftCard> | undefined;
const host = () => fixture!.nativeElement as HTMLElement;
const arrow = () =>
  host().querySelector<HTMLButtonElement>(`button[aria-label="${TEXTS.ch4.next}"]`)!;

function mount(gift: Gift, label = TEXTS.ch4.gifts[0]): void {
  const f = TestBed.createComponent(GiftCard);
  f.componentRef.setInput('gift', gift);
  f.componentRef.setInput('label', label);
  f.detectChanges();
  document.body.appendChild(f.nativeElement);
  fixture = f;
}

afterEach(() => {
  fixture?.nativeElement.remove();
  fixture = undefined;
});

describe('GiftCard', () => {
  it('has the two gifts as a hugs voucher and a cinema voucher', () => {
    expect(GIFTS).toEqual([DAREK_1, DAREK_2]);
    expect(DAREK_1.kind).toBe('hugs');
    expect(DAREK_2.kind).toBe('cinema');
    for (const gift of GIFTS) {
      expect(gift.title).toBe(gift.titleLines.join(' '));
    }
  });

  for (const gift of [DAREK_1, DAREK_2]) {
    describe(gift.kind, () => {
      beforeEach(() => mount(gift));

      it('is a dialog named by the label', () => {
        const dialog = host().querySelector('[role="dialog"]');
        expect(dialog?.getAttribute('aria-label')).toBe(TEXTS.ch4.gifts[0]);
        expect(dialog?.querySelector(`.voucher.${gift.kind}`)).not.toBeNull();
      });

      it('renders the label, the title and both lines of small print', () => {
        expect(host().querySelector('.label')?.textContent?.trim()).toBe(gift.label);
        expect(host().querySelector('h2')?.textContent?.trim()).toBe(gift.title);
        expect(host().querySelector('.print-1')?.textContent?.trim()).toBe(gift.smallPrint[0]);
        expect(host().querySelector('.print-2')?.textContent?.trim()).toBe(gift.smallPrint[1]);
      });

      it('labels the drawn artwork as one image and hides the decoration', () => {
        const art = host().querySelectorAll('[role="img"]');
        expect(art.length).toBe(1);
        expect(art[0].getAttribute('aria-label')).toBe(gift.imageAlt);
        expect(host().querySelector('.stub svg')?.getAttribute('aria-hidden')).toBe('true');
        expect(host().querySelector('img')).toBeNull();
      });

      it('emits next from the arrow', () => {
        const next = vi.fn();
        fixture!.componentInstance.next.subscribe(next);
        arrow().click();
        expect(next).toHaveBeenCalledTimes(1);
      });

      it('focus() moves keyboard focus to the arrow', () => {
        fixture!.componentInstance.focus();
        expect(document.activeElement).toBe(arrow());
      });
    });
  }
});
