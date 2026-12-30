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

    if (!this.data.getMercuryDestination(planetId) || !this.costs.deductCost(boost.cost)) return;
    this.queue(planetId, { actionId: boostId, kind: 'boost', phaseId });
  }

  queueOption(planetId: string, optionId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const option = this.getOption(planetId, optionId);
    if (!tf || !option || this.isQueued(tf.actionDeliveries, optionId)) return;
    if (!option.isRepeatable && tf.activeAlwaysAvailableIds.includes(optionId)) return;
    if (this.requirements.hasNonInfrastructureOptionBlockers(planetId, option)) return;
    if (!this.requirements.ensureOptionInfrastructure(planetId, option)) return;
    if (!this.costs.canAffordCost(option.cost)) return;

    if (!this.data.getMercuryDestination(planetId) || !this.costs.deductCost(option.cost)) return;
    this.queue(planetId, { actionId: optionId, kind: 'option' });
  }

  process(planetId: string, year: number): void {
    const deliveries = this.gameState.terraforming()[planetId]?.actionDeliveries ?? [];
    const due = deliveries.filter((item) => item.arrivalYear <= year)
      .sort((a, b) => a.arrivalYear - b.arrivalYear);
    for (const delivery of due) {
      if (delivery.kind === 'boost') this.completeBoost(planetId, delivery);
      else this.completeOption(planetId, delivery);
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

  private completeOption(planetId: string, delivery: TerraformingActionDelivery): void {
    const option = this.getOption(planetId, delivery.actionId);
    if (!option) return;
    this.gameState.addAlwaysAvailableOption(planetId, delivery.actionId);
    this.applyOptionEffect(planetId, option, delivery.arrivalYear);
  }

  private applyOptionEffect(planetId: string, option: AlwaysAvailableOption, arrivalYear: number): void {
    if (option.effect === 'activate_venus_nitrogen_export') {
      this.gameState.setCrossPlanetFlag(planetId, 'venus_nitrogen_export_active');
      this.gameState.activateVenusNitrogenExport(arrivalYear);
      return;
    }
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
