import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import type {
  SliderParam,
  TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { ProgressBarComponent } from '@app/shared/components/progress-bar/progress-bar.component';
import { formatCost } from '../terraforming-choice-panel/terraforming-choice-panel.component';
import {
  getAlwaysAvailableLockedReason,
  type AlwaysAvailableVM,
  type BoostVM,
} from './terraforming-boost-panel.view';

@Component({
  selector: 'app-terraforming-boost-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProgressBarComponent],
  templateUrl: './terraforming-boost-panel.component.html',
  styleUrl: './terraforming-boost-panel.component.scss',
})
export class TerraformingBoostPanelComponent {
  private readonly gameState = inject(GameStateService);
  private readonly terraformingService = inject(TerraformingService);
  private readonly data = inject(DataService);
  readonly planetId = input.required<string>();
  readonly dysonShadeDraft = signal(10);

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
      deliveryProgress: this.getActionDeliveryProgress(boost.id),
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
      .filter((option) => option.effect !== 'venus_add_sky_city')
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
          isDysonShade: option.id === 'venus_aa_dyson_shade_adjust',
          isActive: count > 0,
          deliveryProgress: this.getActionDeliveryProgress(option.id),
        };
      })
      .filter((vm) => getAlwaysAvailableLockedReason(
        vm.option,
        tf.completedPhaseIds,
        tf.activeChoiceIds,
        allFlags,
      ) === null);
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

  readonly asteroidWaterChoiceActive = computed(() => {
    const tf = this.tf();
    return tf?.activeChoiceIds.some((id) => id.includes('asteroid_belt')) ?? false;
  });

  readonly dysonShadeInTransitCount = computed(
    () => this.tf()?.dysonShadeInTransit.length ?? 0,
  );

  readonly dysonShadeSlider = computed((): SliderParam | null => {
    try {
      return this.data.getTerraformingPlanet('venus').sliders.find(
        (slider) => slider.id === 'venus_slider_dyson_shade',
      ) ?? null;
    } catch {
      return null;
    }
  });

  readonly dysonShadeMaximum = computed(() => Math.min(
    this.dysonShadeSlider()?.max ?? 0,
    Math.floor(this.gameState.dysonCoveragePercent()),
  ));
  readonly dysonShadeInputMaximum = computed(() => Math.max(10, this.dysonShadeMaximum()));

  readonly canCommitDysonShade = computed(() => {
    const value = this.dysonShadeDraft();
    return value >= 10 && value <= this.dysonShadeMaximum();
  });

  readonly asteroidDeliveriesCount = computed(
    () => this.tf()?.asteroidDeliveries.length ?? 0,
  );
  build(boostId: string, phaseId: string): void {
    this.terraformingService.addBoost(this.planetId(), phaseId, boostId);
  }

  onDysonShadeInput(event: Event): void {
    this.dysonShadeDraft.set(Number((event.target as HTMLInputElement).value));
  }

  commitDysonShade(): void {
    if (!this.canCommitDysonShade()) return;
    this.terraformingService.orderDysonShadeAllocation(
      this.planetId(),
      this.dysonShadeDraft(),
    );
  }

  orderAsteroidWater(units: number): void {
    this.terraformingService.orderAsteroidWater(this.planetId(), units);
  }

  private getActionDeliveryProgress(actionId: string): number | null {
    const delivery = this.tf()?.actionDeliveries.find((item) => item.actionId === actionId);
    if (!delivery) return null;
    const duration = delivery.arrivalYear - delivery.orderedYear;
    if (duration <= 0) return 1;
    return Math.min(1, Math.max(0,
      (this.gameState.gameYear() - delivery.orderedYear) / duration));
  }

  buildAlwaysAvailable(optionId: string): void {
    this.terraformingService.buildAlwaysAvailable(this.planetId(), optionId);
  }

  readonly formatCost = formatCost;
}
