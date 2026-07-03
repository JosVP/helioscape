import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DecimalPipe, TitleCasePipe } from '@angular/common';
import type { CompositionSlot } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { BioPhaseService } from '@app/core/systems/bio-phase.service';
import { ProgressBarComponent } from '@app/shared/components/progress-bar/progress-bar.component';
import { ComposerConditionsComponent } from './composer-conditions/composer-conditions.component';
import { ComposerSlotsComponent } from './composer-slots/composer-slots.component';
import { ComposerPaletteComponent } from './composer-palette/composer-palette.component';

/** Minimum stability (0–1) required to commit a composition. */
const COMMIT_THRESHOLD = 0.5;

@Component({
  selector: 'app-ecosystem-composer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DecimalPipe,
    TitleCasePipe,
    ProgressBarComponent,
    ComposerConditionsComponent,
    ComposerSlotsComponent,
    ComposerPaletteComponent,
  ],
  templateUrl: './ecosystem-composer.component.html',
  styleUrl: './ecosystem-composer.component.scss',
})
export class EcosystemComposerComponent {
  readonly planetId = input.required<string>();

  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  readonly bioPhaseService = inject(BioPhaseService);

  /** Currently selected slot — drives the palette filter. */
  readonly selectedSlot = signal<CompositionSlot | null>(null);

  readonly composerState = computed(() => this.gameState.bioComposer()[this.planetId()]);

  readonly currentConditions = computed(() =>
    this.terraformingService.getConditions(this.planetId(), this.gameState.gameYear()),
  );

  readonly stability = computed(() =>
    this.bioPhaseService.computeStability(
      this.composerState()?.slots ?? [],
      this.currentConditions(),
    ),
  );

  readonly canCommit = computed(
    () => !this.composerState()?.committed && this.stability().value >= COMMIT_THRESHOLD,
  );

  readonly committed = computed(() => this.composerState()?.committed ?? false);

  readonly progressFraction = computed(() => this.composerState()?.progressFraction ?? 0);

  onSlotSelected(slot: CompositionSlot): void {
    this.selectedSlot.set(slot);
  }

  onOrganismAssigned(data: { slotId: string; organismId: string }): void {
    this.bioPhaseService.assignOrganism(this.planetId(), data.slotId, data.organismId);
    this.selectedSlot.set(null);
  }

  commitComposition(): void {
    this.bioPhaseService.commitComposition(this.planetId());
  }

  /** Read value for template use (stability variant uses 0–1). */
  readonly commitThreshold = COMMIT_THRESHOLD;
}
