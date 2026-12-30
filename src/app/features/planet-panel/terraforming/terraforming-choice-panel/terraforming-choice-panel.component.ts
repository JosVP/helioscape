import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import type {
  TerraformingChoiceDefinition,
  TerraformingPhase,
  TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { ProgressBarComponent } from '@app/shared/components/progress-bar/progress-bar.component';
import { AsteroidWaterControlComponent } from './asteroid-water-control.component';
import {
  describeChoiceRequirements, describeMissingRequirements, formatCost, formatDurationImpact,
  hasQueueableInfrastructureBlocker,
} from './terraforming-choice-panel.presenter';
import type { ChoiceVM, RequirementDeliveryVM } from './terraforming-choice-panel.presenter';

export {
  formatCost, formatDurationImpact, hasQueueableInfrastructureBlocker,
} from './terraforming-choice-panel.presenter';
export type { ChoiceVM, RequirementDeliveryVM } from './terraforming-choice-panel.presenter';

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
  private readonly debug = inject(DebugService);

  readonly requirementsBypassed = this.debug.bypassTerraformingRequirements;
  readonly oneSecondTerraforming = this.debug.oneSecondTerraforming;

  readonly planetId = input.required<string>();
  readonly activeOnly = input(false);
  readonly pendingExportChoice = signal<TerraformingChoiceDefinition | null>(null);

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
    const resources = this.gameState.mercuryAvailableResources();
    const dysonCoveragePercent = this.gameState.dysonCoveragePercent();
    const currentYear = this.gameState.gameYear();
    return phase.choices.filter((choice) => !this.activeOnly() || active.includes(choice.id)).map((choice) => {
      const pricedChoice = { ...choice, cost: { ...choice.cost, ...this.gameState.quoteMercuryPayment(choice.cost) } };
      const missingLines = [
        ...(this.requirementsBypassed() ? [] :
          describeMissingRequirements(pricedChoice, resources, dysonCoveragePercent, currentYear)),
        ...this.terraformingService.getChoiceBlockers(this.planetId(), choice.id),
      ];
      return {
        choice,
        artworkPath: `/assets/ai/svg/terraforming/choices/${choice.id}.svg`,
        isActive: active.includes(choice.id),
        affordable: this.terraformingService.canAffordChoice(this.planetId(), choice.id),
        requirementLines: describeChoiceRequirements(pricedChoice.cost),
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
    const choice = this.currentPhaseData()?.choices.find(item => item.id === choiceId);
    if (choice?.jovianExportConfig) {
      this.pendingExportChoice.set(choice);
      return;
    }
    this.terraformingService.applyChoice(this.planetId(), phaseId, choiceId);
  }

  confirmExport(): void {
    const choice = this.pendingExportChoice();
    const phaseId = this.currentPhaseId();
    this.pendingExportChoice.set(null);
    if (choice && phaseId && this.currentPhaseData()?.choices.some(item => item.id === choice.id)) {
      this.terraformingService.applyChoice(this.planetId(), phaseId, choice.id);
    }
  }

  cancelExport(): void {
    this.pendingExportChoice.set(null);
  }

  queueRequirements(choiceId: string): void {
    if (this.requirementsBypassed()) return;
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
  formatCost(cost: Parameters<typeof formatCost>[0]): string {
    return formatCost({ ...cost, ...this.gameState.quoteMercuryPayment(cost) });
  }
  readonly formatDurationImpact = formatDurationImpact;
}
