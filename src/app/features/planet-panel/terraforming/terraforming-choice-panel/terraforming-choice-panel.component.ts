import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type {
  ResourceStore,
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
  readonly affordable: boolean;
  readonly requirementLines: string[];
  readonly missingLines: string[];
}

function describeChoiceRequirements(cost: TerraformingCost): string[] {
  const lines: string[] = [];
  if (cost.commonOre) lines.push(`${cost.commonOre.toLocaleString()} ore`);
  if (cost.rareMetals) lines.push(`${cost.rareMetals.toLocaleString()} rare metals`);
  if (cost.polarVolatiles) lines.push(`${cost.polarVolatiles.toLocaleString()} volatiles`);
  if (cost.mercuryComponents) lines.push(`${cost.mercuryComponents} Mercury components`);
  if (cost.dysonPercent) lines.push(`${cost.dysonPercent}% Dyson coverage`);
  return lines;
}

function describeMissingRequirements(
  choice: TerraformingChoiceDefinition,
  resources: ResourceStore,
  dysonCoveragePercent: number,
  allCrossFlags: Set<string>,
  currentYear: number,
): string[] {
  const lines: string[] = [];
  const { cost } = choice;

  if (cost.commonOre && resources.commonOre < cost.commonOre) {
    lines.push(
      `${cost.commonOre.toLocaleString()} ore required (${resources.commonOre.toLocaleString()} available)`,
    );
  }
  if (cost.rareMetals && resources.rareMetals < cost.rareMetals) {
    lines.push(
      `${cost.rareMetals.toLocaleString()} rare metals required (${resources.rareMetals.toLocaleString()} available)`,
    );
  }
  if (cost.polarVolatiles && resources.polarVolatiles < cost.polarVolatiles) {
    lines.push(
      `${cost.polarVolatiles.toLocaleString()} volatiles required (${resources.polarVolatiles.toLocaleString()} available)`,
    );
  }
  if (cost.dysonPercent && dysonCoveragePercent < cost.dysonPercent) {
    lines.push(
      `${cost.dysonPercent}% Dyson coverage required (${dysonCoveragePercent}% available)`,
    );
  }
  if (choice.availableFromYear !== undefined && currentYear < choice.availableFromYear) {
    lines.push(`Available from year ${choice.availableFromYear}`);
  }
  if (choice.id === 'mars_p2_titan_nitrogen' && !allCrossFlags.has('dyson_relay_station_queued')) {
    lines.push('Requires Dyson relay station to be queued on Mercury');
  }

  return lines;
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
    const resources = this.gameState.mercuryResources();
    const dysonCoveragePercent = this.gameState.dysonCoveragePercent();
    const currentYear = this.gameState.gameYear();
    const allCrossFlags = new Set(
      Object.values(this.gameState.terraforming()).flatMap((tf) => tf.crossPlanetFlagsSet),
    );

    return phase.choices.map((choice) => ({
      choice,
      isActive: active.includes(choice.id),
      affordable: this.terraformingService.canAffordChoice(this.planetId(), choice.id),
      requirementLines: describeChoiceRequirements(choice.cost),
      missingLines: describeMissingRequirements(
        choice,
        resources,
        dysonCoveragePercent,
        allCrossFlags,
        currentYear,
      ),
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
