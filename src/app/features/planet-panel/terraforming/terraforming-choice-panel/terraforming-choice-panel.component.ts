import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type {
  TerraformingChoiceDefinition,
  TerraformingCost,
  TerraformingPhase,
  TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';

/** Human-readable summary of a cost, e.g. "1 200 ore · 30 Dyson%" */
export function formatCost(cost: TerraformingCost): string {
  const parts: string[] = [];
  if (cost.commonOre) parts.push(`${cost.commonOre.toLocaleString()} ore`);
  if (cost.rareMetals) parts.push(`${cost.rareMetals.toLocaleString()} rare metals`);
  if (cost.polarVolatiles) parts.push(`${cost.polarVolatiles.toLocaleString()} volatiles`);
  if (cost.dysonPercent) parts.push(`${cost.dysonPercent}% Dyson`);
  if (cost.mercuryComponents) parts.push(`${cost.mercuryComponents} components`);
  return parts.length > 0 ? parts.join(' · ') : 'Free';
}

/** Duration impact string, e.g. "−15yr" or "+20yr". */
export function formatDurationImpact(modifier: number): string {
  if (modifier === 1) return '';
  const sign = modifier < 1 ? '−' : '+';
  const pct = Math.round(Math.abs(modifier - 1) * 100);
  return `${sign}${pct}% duration`;
}

export interface ChoiceVM {
  readonly choice: TerraformingChoiceDefinition;
  readonly isActive: boolean;
}

@Component({
  selector: 'app-terraforming-choice-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './terraforming-choice-panel.component.html',
  styleUrl: './terraforming-choice-panel.component.scss',
})
export class TerraformingChoicePanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();

  readonly currentPhaseId = computed(
    () => this.gameState.terraforming()[this.planetId()]?.currentPhaseId ?? null,
  );

  private readonly currentPhaseData = computed((): TerraformingPhase | null => {
    const phaseId = this.currentPhaseId();
    if (!phaseId) return null;
    let planetData;
    try {
      planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
    } catch {
      return null;
    }
    const all: TerraformingPhase[] = [
      ...(planetData.openingDecision ? [planetData.openingDecision] : []),
      ...planetData.phases,
    ];
    return all.find((p) => p.id === phaseId) ?? null;
  });

  readonly activeChoiceIds = computed(
    () => this.gameState.terraforming()[this.planetId()]?.activeChoiceIds ?? [],
  );

  /** All choices for the current phase, annotated with active status. */
  readonly choiceVMs = computed((): ChoiceVM[] => {
    const phase = this.currentPhaseData();
    if (!phase) return [];
    const active = this.activeChoiceIds();
    return phase.choices.map((choice) => ({
      choice,
      isActive: active.includes(choice.id),
    }));
  });

  readonly hasChoices = computed(() => this.choiceVMs().length > 0);

  canAfford(choiceId: string): boolean {
    return this.terraformingService.canAffordChoice(this.planetId(), choiceId);
  }

  commit(choiceId: string): void {
    const phaseId = this.currentPhaseId();
    if (!phaseId) return;
    this.terraformingService.applyChoice(this.planetId(), phaseId, choiceId);
  }

  // Template helpers
  readonly formatCost = formatCost;
  readonly formatDurationImpact = formatDurationImpact;
}
