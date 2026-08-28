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
import { ProgressBarComponent } from '@app/shared/components/progress-bar/progress-bar.component';
import { AsteroidWaterControlComponent } from './asteroid-water-control.component';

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
  readonly artworkPath: string;
  readonly isActive: boolean;
  readonly affordable: boolean;
  readonly requirementLines: string[];
  readonly missingLines: string[];
  readonly canQueueRequirements: boolean;
  readonly requirementDeliveries: RequirementDeliveryVM[];
}

export interface RequirementDeliveryVM {
  readonly key: string;
  readonly label: string;
  readonly progress: number;
}

export function hasQueueableInfrastructureBlocker(blockers: readonly string[]): boolean {
  return blockers.some((blocker) => blocker.startsWith('Requires '));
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
  return lines;
}

@Component({
  selector: 'app-terraforming-choice-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsteroidWaterControlComponent, ProgressBarComponent],
  templateUrl: './terraforming-choice-panel.component.html',
  styleUrl: './terraforming-choice-panel.component.scss',
})
export class TerraformingChoicePanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly data = inject(DataService);

  readonly planetId = input.required<string>();
  readonly activeOnly = input(false);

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
    return phase.choices.filter((choice) => !this.activeOnly() || active.includes(choice.id)).map((choice) => {
      const missingLines = [
        ...describeMissingRequirements(choice, resources, dysonCoveragePercent, currentYear),
        ...this.terraformingService.getChoiceBlockers(this.planetId(), choice.id),
      ];
      return {
        choice,
        artworkPath: `/assets/ai/svg/terraforming/choices/${choice.id}.svg`,
        isActive: active.includes(choice.id),
        affordable: this.terraformingService.canAffordChoice(this.planetId(), choice.id),
        requirementLines: describeChoiceRequirements(choice.cost),
        missingLines,
        canQueueRequirements: hasQueueableInfrastructureBlocker(missingLines),
        requirementDeliveries: this.getRequirementDeliveries(choice),
      };
    });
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

  queueRequirements(choiceId: string): void {
    this.terraformingService.queueChoiceInfrastructure(this.planetId(), choiceId);
  }

  private getRequirementDeliveries(choice: TerraformingChoiceDefinition): RequirementDeliveryVM[] {
    const queue = this.gameState.mercuryBuildQueue();
    return (choice.requiredInfrastructure ?? []).flatMap((requirement) => queue
      .filter((entry) => entry.componentId === requirement.componentId &&
        entry.targetPlanet === requirement.targetId)
      .map((entry) => {
        const component = this.data.getMercuryComponent(entry.componentId);
        const destination = entry.targetPlanet === 'mercury'
          ? undefined
          : this.data.getMercuryDestination(entry.targetPlanet);
        const isInTransit = entry.progressYears >= (component?.buildTimeYears ?? entry.totalYears);
        const name = component?.displayName ?? entry.componentId;
        const target = destination?.displayName ?? entry.targetPlanet;
        return {
          key: `${entry.componentId}:${entry.targetPlanet}`,
          label: isInTransit ? `On its way to ${target}` : `Building ${name} on Mercury`,
          progress: entry.totalYears > 0 ? entry.progressYears / entry.totalYears : 0,
        };
      }));
  }

  // Template helpers
  readonly formatCost = formatCost;
  readonly formatDurationImpact = formatDurationImpact;
}
