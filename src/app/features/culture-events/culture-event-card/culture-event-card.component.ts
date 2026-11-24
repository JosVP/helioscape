import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import type { CultureEventAction, CultureEventChoice, ResourceStore } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { CultureEventService } from '@app/core/systems/culture-event.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { isTextEditingTarget } from '@app/shared/utils/text-editing-target';

interface EuropaCommitmentView {
  readonly componentCost: ResourceStore;
  readonly impactCost: { commonOre?: number; rareMetals?: number; polarVolatiles?: number };
  readonly blockers: readonly string[];
}

@Component({
  selector: 'app-culture-event-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './culture-event-card.component.html',
  styleUrl: './culture-event-card.component.scss',
})
export class CultureEventCardComponent implements OnDestroy {
  private readonly cultureEventService = inject(CultureEventService);
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly terraforming = inject(TerraformingService);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  readonly event = this.cultureEventService.currentEvent;
  readonly isVisible = this.cultureEventService.isDisplayingEvent;
  readonly view = computed(() => {
    const event = this.event();
    const action = this.cultureEventService.currentAction();
    return event && action ? { event, action } : null;
  });

  readonly paragraphs = computed(() => {
    const text = this.event()?.narratorText;
    return text ? text.split('\n\n') : [];
  });
  readonly europaCommitment = computed<EuropaCommitmentView | null>(() => {
    if (this.event()?.id !== 'ce_venus_launch_window') return null;
    const impactCost = this.data.getTerraformingPlanet('venus').openingDecision?.choices
      .find((choice) => choice.id === 'venus_od_europa_impact')?.cost;
    const componentIds = [
      'europa_anchoring_network',
      'europa_redirection_array',
      'europa_guidance_fleet',
    ];
    const components = componentIds.map((componentId) => this.data.getMercuryComponent(componentId));
    if (!impactCost || components.some((component) => component === undefined)) return null;
    return {
      componentCost: components.reduce<ResourceStore>((total, component) => ({
        commonOre: total.commonOre + (component?.cost.commonOre ?? 0),
        rareMetals: total.rareMetals + (component?.cost.rareMetals ?? 0),
        polarVolatiles: total.polarVolatiles + (component?.cost.polarVolatiles ?? 0),
      }), { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }),
      impactCost,
      blockers: this.terraforming.getEuropaImpactCommitmentBlockers(),
    };
  });

  private readonly _focusedChoiceIndex = signal(0);
  readonly focusedChoiceIndex = this._focusedChoiceIndex.asReadonly();

  /** Starts true when the card opens; becomes false after 1 s to prevent accidental input. */
  readonly confirmLocked = signal(true);
  private _lockTimeoutId: ReturnType<typeof setTimeout> | null = null;

  /** The element that had focus before the card opened; restored when it closes. */
  private _previousFocus: HTMLElement | null = null;

  constructor() {
    // Reset choice index, focus management, and confirm lock when visibility changes.
    effect(() => {
      const visible = this.isVisible();
      const action = this.view()?.action;
      void action;
      untracked(() => {
        if (visible) {
          // Start a fresh one-second confirm lock for this event.
          if (this._lockTimeoutId !== null) clearTimeout(this._lockTimeoutId);
          this.confirmLocked.set(true);
          this._lockTimeoutId = setTimeout(() => {
            this.confirmLocked.set(false);
            this._lockTimeoutId = null;
          }, 1000);

          this._previousFocus = document.activeElement as HTMLElement | null;
          this._focusedChoiceIndex.set(0);
          // Defer one microtask so the DOM has rendered with --visible before
          // we attempt to move focus into it.
          Promise.resolve().then(() => this._focusCard());
        } else {
          if (this._lockTimeoutId !== null) {
            clearTimeout(this._lockTimeoutId);
            this._lockTimeoutId = null;
          }
          this._previousFocus?.focus();
          this._previousFocus = null;
        }
      });
    });
  }

  ngOnDestroy(): void {
    if (this._lockTimeoutId !== null) clearTimeout(this._lockTimeoutId);
  }

  onContinue(action: CultureEventAction): void {
    this.cultureEventService.closeCurrentEvent(action);
  }

  onChoice(choice: CultureEventChoice, action: CultureEventAction): void {
    if (choice.id === 'ce_vlw_commit' && this.europaCommitment()?.blockers.length) return;
    this.cultureEventService.applyChoice(choice, action);
  }

  isChoiceDisabled(choice: CultureEventChoice): boolean {
    return this.confirmLocked() ||
      (choice.id === 'ce_vlw_commit' && (this.europaCommitment()?.blockers.length ?? 0) > 0);
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(e: KeyboardEvent): void {
    if (!this.isVisible() || e.defaultPrevented || isTextEditingTarget(e)) return;

    const view = this.view();
    if (!view) return;
    const choices = view.event.choices;

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (this.confirmLocked()) return;
      if (choices.length === 0) {
        this.onContinue(view.action);
      } else {
        this.onChoice(choices[this._focusedChoiceIndex()], view.action);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (choices.length > 1) {
        this._focusedChoiceIndex.update((i) => (i + 1) % choices.length);
      }
    }
  }

  private _focusCard(): void {
    const card = this.elementRef.nativeElement.querySelector('[tabindex="-1"]') as HTMLElement | null;
    card?.focus({ preventScroll: true });
  }
}

