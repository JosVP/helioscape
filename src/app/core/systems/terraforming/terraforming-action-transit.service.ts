import { Injectable, inject } from '@angular/core';
import type {
  AlwaysAvailableOption, TerraformingActionDelivery, TerraformingBoost, TerraformingPlanetId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';

@Injectable({ providedIn: 'root' })
export class TerraformingActionTransitService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly costs = inject(TerraformingCostService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly requirements = inject(TerraformingRequirementService);

  queueBoost(planetId: string, phaseId: string, boostId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const boost = this.lookup.getPhaseData(planetId, phaseId)?.boosts
      .find((item) => item.id === boostId);
    if (!tf || !boost || tf.activeBoostIds.includes(boostId) ||
        this.isQueued(tf.actionDeliveries, boostId) || !this.costs.canAffordCost(boost.cost)) return;
    if (boost.prerequisiteChoiceId && !tf.activeChoiceIds.includes(boost.prerequisiteChoiceId)) return;

    this.costs.deductCost(boost.cost);
    this.queue(planetId, { actionId: boostId, kind: 'boost', phaseId });
  }

  queueOption(planetId: string, optionId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const option = this.getOption(planetId, optionId);
    if (!tf || !option || this.isQueued(tf.actionDeliveries, optionId)) return;
    if (!option.isRepeatable && tf.activeAlwaysAvailableIds.includes(optionId)) return;
    if (this.requirements.hasNonInfrastructureOptionBlockers(planetId, option)) return;
    if (!this.requirements.ensureOptionInfrastructure(option)) return;
    if (!this.costs.canAffordCost(option.cost)) return;

    this.costs.deductCost(option.cost);
    this.queue(planetId, { actionId: optionId, kind: 'option' });
  }

  process(planetId: string, year: number): void {
    const deliveries = this.gameState.terraforming()[planetId]?.actionDeliveries ?? [];
    for (const delivery of deliveries.filter((item) => item.arrivalYear <= year)) {
      if (delivery.kind === 'boost') this.completeBoost(planetId, delivery);
      else this.completeOption(planetId, delivery.actionId);
      this.gameState.removeTerraformingActionDelivery(planetId, delivery);
    }
  }

  private queue(planetId: string,
    action: Pick<TerraformingActionDelivery, 'actionId' | 'kind' | 'phaseId'>): void {
    const destination = this.data.getMercuryDestination(planetId);
    if (!destination) return;
    const orderedYear = this.gameState.gameYear();
    this.gameState.queueTerraformingActionDelivery(planetId, {
      ...action,
      orderedYear,
      arrivalYear: orderedYear + destination.transitYears,
    });
  }

  private completeBoost(planetId: string, delivery: TerraformingActionDelivery): void {
    const boost = delivery.phaseId
      ? this.lookup.getPhaseData(planetId, delivery.phaseId)?.boosts
        .find((item) => item.id === delivery.actionId)
      : undefined;
    if (!boost) return;
    this.gameState.addTerraformingBoostNew(planetId, boost.id);
    this.progression.recalcEffectiveDuration(planetId);
  }

  private completeOption(planetId: string, optionId: string): void {
    const option = this.getOption(planetId, optionId);
    if (!option) return;
    this.gameState.addAlwaysAvailableOption(planetId, optionId);
    this.applyOptionEffect(planetId, option);
  }

  private applyOptionEffect(planetId: string, option: AlwaysAvailableOption): void {
    if (option.effect === 'activate_venus_nitrogen_export') {
      this.gameState.setCrossPlanetFlag(planetId, 'venus_nitrogen_export_active');
      return;
    }
    if (!option.effect.startsWith('relocate_icy_moon_to_')) return;
    const componentIds = (option.requiredInfrastructure ?? []).map((item) => item.componentId);
    const moonId = this.requirements.findAvailableIcyMoon(componentIds);
    if (!moonId) return;
    const departureYear = this.gameState.gameYear();
    const transitYears = option.moonTransitYears ?? 30;
    this.gameState.startJovianMoonMission(
      moonId,
      planetId as 'mars' | 'venus',
      'capture',
      departureYear,
      departureYear + transitYears,
    );
  }

  private getOption(planetId: string, optionId: string): AlwaysAvailableOption | undefined {
    try {
      return this.data.getTerraformingPlanet(planetId as TerraformingPlanetId)
        .alwaysAvailable.find((item) => item.id === optionId);
    } catch {
      return undefined;
    }
  }

  private isQueued(deliveries: readonly TerraformingActionDelivery[], actionId: string): boolean {
    return deliveries.some((delivery) => delivery.actionId === actionId);
  }
}
