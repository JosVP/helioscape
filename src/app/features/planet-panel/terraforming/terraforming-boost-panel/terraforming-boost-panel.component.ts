import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import type {
  AlwaysAvailableOption,
  TerraformingBoost,
  TerraformingCost,
  TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { formatCost } from '../terraforming-choice-panel/terraforming-choice-panel.component';

/** Returns a human-readable lock reason or null if the option is available. */
function getAlwaysAvailableLockedReason(
  option: AlwaysAvailableOption,
  completedPhaseIds: string[],
  activeChoiceIds: string[],
  allCrossFlags: Set<string>,
): string | null {
  const missingPhases = (option.prerequisitePhaseIds ?? []).filter(
    (id) => !completedPhaseIds.includes(id),
  );
  if (missingPhases.length > 0) {
    return `Requires phase${missingPhases.length > 1 ? 's' : ''}: ${missingPhases.join(', ')}`;
  }
  const missingChoices = (option.prerequisiteChoiceIds ?? []).filter(
    (id) => !activeChoiceIds.includes(id),
  );
  if (missingChoices.length > 0) {
    return `Requires choice${missingChoices.length > 1 ? 's' : ''}: ${missingChoices.join(', ')}`;
  }
  const missingFlags = (option.prerequisiteCrossFlags ?? []).filter((f) => !allCrossFlags.has(f));
  if (missingFlags.length > 0) {
    return 'Prerequisite conditions not met';
  }
  return null;
}

export interface BoostVM {
  readonly boost: TerraformingBoost;
  readonly isActive: boolean;
  readonly affordable: boolean;
  readonly phaseId: string;
}

export interface AlwaysAvailableVM {
  readonly option: AlwaysAvailableOption;
  readonly count: number;
  readonly lockedReason: string | null;
  readonly affordable: boolean;
  readonly canQueueRequirements: boolean;
}

@Component({
  selector: 'app-terraforming-boost-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './terraforming-boost-panel.component.html',
  styleUrl: './terraforming-boost-panel.component.scss',
})
export class TerraformingBoostPanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);

  readonly planetId = input.required<string>();

  private readonly tf = computed(() => this.gameState.terraforming()[this.planetId()] ?? null);

  readonly currentPhaseId = computed(() => this.tf()?.currentPhaseId ?? null);
  readonly boostVMs = computed((): BoostVM[] => {
    const phaseId = this.currentPhaseId();
    if (!phaseId) return [];
    const tf = this.tf();
    if (!tf) return [];

    let planetData;
    try {
      planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
    } catch {
      return [];
    }

    const phase = planetData.phases.find((p) => p.id === phaseId);
    if (!phase) return [];

    return phase.boosts.map((boost) => ({
      boost,
      isActive: tf.activeBoostIds.includes(boost.id),
      affordable: this.terraformingService.canAffordBoost(this.planetId(), phaseId, boost.id),
      phaseId,
    }));
  });

  readonly alwaysAvailableVMs = computed((): AlwaysAvailableVM[] => {
    const tf = this.tf();
    if (!tf) return [];

    let planetData;
    try {
      planetData = this.data.getTerraformingPlanet(this.planetId() as TerraformingPlanetId);
    } catch {
      return [];
    }

    const allFlags = new Set<string>(
      Object.values(this.gameState.terraforming()).flatMap((t) => t.crossPlanetFlagsSet),
    );

    return planetData.alwaysAvailable
      .map((option) => {
        const count = tf.activeAlwaysAvailableIds.filter((id) => id === option.id).length;
        const blockers = this.terraformingService.getOptionBlockers(this.planetId(), option.id);
        const legacyReason = getAlwaysAvailableLockedReason(
          option,
          tf.completedPhaseIds,
          tf.activeChoiceIds,
          allFlags,
        );
        return {
          option,
          count,
          lockedReason: legacyReason ??
            blockers[0] ?? null,
          affordable: this.terraformingService.canAffordAlwaysAvailable(this.planetId(), option.id),
          canQueueRequirements: legacyReason === null &&
            blockers.length > 0 &&
            blockers.every((blocker) => blocker.includes('click Commit')),
        };
      })
      .filter(
        (vm) => !(vm.option.id === 'venus_aa_dyson_shade_adjust' && vm.count > 0),
      );
  });

  readonly moonInMarsOrbit = computed(() => {
    const allTf = this.gameState.terraforming();
    const flags = Object.values(allTf).flatMap((t) => t.crossPlanetFlagsSet);
    return flags.includes('moon_captured_mars_orbit');
  });

  readonly hasBoosts = computed(
    () => this.boostVMs().some((vm) => !vm.isActive),
  );

  readonly hasAlwaysAvailable = computed(() => this.alwaysAvailableVMs().length > 0);

  readonly dysonShadeChoiceActive = computed(() => {
    const tf = this.tf();
    return tf?.activeChoiceIds.some((id) => id.includes('dyson_redeploy')) ?? false;
  });

  readonly asteroidWaterChoiceActive = computed(() => {
    const tf = this.tf();
    return tf?.activeChoiceIds.some((id) => id.includes('asteroid_belt')) ?? false;
  });

  readonly dysonShadeInTransitCount = computed(
    () => this.tf()?.dysonShadeInTransit.length ?? 0,
  );

  readonly asteroidDeliveriesCount = computed(
    () => this.tf()?.asteroidDeliveries.length ?? 0,
  );
  build(boostId: string, phaseId: string): void {
    this.terraformingService.addBoost(this.planetId(), phaseId, boostId);
  }

  orderDysonShade(units: number): void {
    this.terraformingService.orderDysonShadeAllocation(this.planetId(), units);
  }

  orderAsteroidWater(units: number): void {
    this.terraformingService.orderAsteroidWater(this.planetId(), units);
  }

  buildAlwaysAvailable(optionId: string): void {
    this.terraformingService.buildAlwaysAvailable(this.planetId(), optionId);
  }

  shouldNavigateToMercury(option: AlwaysAvailableOption): boolean {
    return option.id === 'venus_aa_dyson_shade_adjust';
  }

  goToMercury(): void {
    this.eventBus.planetSelected$.next('mercury');
  }

  // Template helper
  readonly formatCost = formatCost;
}
