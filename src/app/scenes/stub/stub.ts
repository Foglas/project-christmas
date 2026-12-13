import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { AudioService } from '../../game/audio.service';
import {
  GIFT_COUNT,
  GameStateService,
  PLACEHOLDER_POLAROID,
  POLAROID_SLOT,
  PlayChapter,
} from '../../game/game-state.service';
import { CameraButton } from '../../shared/hud/camera-button';
import { HintChip } from '../../shared/hud/hint-chip';
import { Menu } from '../../shared/hud/menu';
import { SpeechBubble } from '../../shared/hud/speech-bubble';
import { Timeline } from '../../shared/hud/timeline';
import { TitleCard } from '../../shared/hud/title-card';
import { Polaroid } from '../../shared/polaroid/polaroid';
import { TEXTS } from '../../shared/texts';

interface StubInfo {
  /** Chapter title; also the title card, unless `titleCard` is false (3b). */
  title: string;
  titleCard: boolean;
  line: string;
  hint: string | null;
  /** Polaroid caption, when the chapter has a photo. */
  caption: string | null;
  /** The player takes the photo with the camera button (ch4's is automatic). */
  camera: boolean;
}

export const STUB_INFO: Record<PlayChapter, StubInfo> = {
  ch1: {
    title: TEXTS.ch1.title,
    titleCard: true,
    line: TEXTS.ch1.polaroidPrompt,
    hint: null,
    caption: TEXTS.ch1.polaroidCaption,
    camera: true,
  },
  ch2: {
    title: TEXTS.ch2.title,
    titleCard: true,
    line: TEXTS.ch2.polaroidPrompt,
    hint: null,
    caption: TEXTS.ch2.polaroidCaption,
    camera: true,
  },
  ch3a: {
    title: TEXTS.ch3a.title,
    titleCard: true,
    line: TEXTS.ch3a.npc,
    hint: TEXTS.ch3a.instruction,
    caption: null,
    camera: false,
  },
  ch3b: {
    title: TEXTS.ch3a.title,
    titleCard: false,
    line: TEXTS.ch3b.polaroidPrompt,
    hint: null,
    caption: TEXTS.ch3b.polaroidCaption,
    camera: true,
  },
  ch4: {
    title: TEXTS.ch4.title,
    titleCard: true,
    line: TEXTS.ch4.npc,
    hint: TEXTS.ch4.instruction,
    caption: TEXTS.ch4.polaroidCaption,
    camera: false,
  },
};

/**
 * Dev stand-in for a chapter (DEV_STUBS): title card, the chapter's photo as a
 * placeholder polaroid, and "Dokončit" to move on. Real chapters replace it.
 */
@Component({
  selector: 'app-stub',
  imports: [TitleCard, Timeline, Menu, Polaroid, SpeechBubble, HintChip, CameraButton],
  templateUrl: './stub.html',
  styleUrl: './stub.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stub implements OnInit {
  private readonly audio = inject(AudioService);
  protected readonly state = inject(GameStateService);

  readonly chapter = input.required<PlayChapter>();

  protected readonly dev = TEXTS.dev;
  protected readonly info = computed(() => STUB_INFO[this.chapter()]);
  protected readonly slot = computed(() => POLAROID_SLOT[this.chapter()]);
  protected readonly photo = computed(() => {
    const slot = this.slot();
    return slot === undefined ? null : this.state.polaroids()[slot];
  });

  /** Dismissed title card; the card shows on entry for chapters that have one. */
  private readonly titleDone = signal(false);
  protected readonly showTitle = computed(() => this.info().titleCard && !this.titleDone());

  private readonly injector = inject(Injector);
  private readonly camera = viewChild(CameraButton);
  private readonly finishButton = viewChild.required<ElementRef<HTMLButtonElement>>('finishButton');

  ngOnInit(): void {
    // Chapter 4 takes its polaroid automatically at the start.
    const slot = this.slot();
    if (this.chapter() === 'ch4' && slot !== undefined && !this.photo()) {
      this.state.takePolaroid(slot, PLACEHOLDER_POLAROID);
    }
    if (!this.showTitle()) this.focusMainControl();
  }

  protected onTitleDone(): void {
    this.titleDone.set(true);
    this.focusMainControl();
  }

  /** After a scene change: the camera button, or "Dokončit" when there is none. */
  private focusMainControl(): void {
    afterNextRender(
      () => {
        const camera = this.camera();
        if (camera) camera.focus();
        else this.finishButton().nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  protected takePhoto(): void {
    const slot = this.slot();
    if (slot === undefined) return;
    this.audio.play('shutter');
    this.state.takePolaroid(slot, PLACEHOLDER_POLAROID);
  }

  protected finish(): void {
    if (this.chapter() === 'ch4') {
      for (let i = this.state.giftsOpened(); i < GIFT_COUNT; i++) this.state.openGift(i);
    } else {
      this.state.completeChapter(this.chapter());
    }
  }
}
