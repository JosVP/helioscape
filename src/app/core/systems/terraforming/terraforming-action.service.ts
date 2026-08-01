import { Injectable, inject } from '@angular/core';
import type { TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';

@Injectable({ providedIn: 'root' })
export class TerraformingActionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);
  private readonly costs = inject(TerraformingCostService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly requirements = inject(TerraformingRequirementService);

  applyChoice(planetId: string, phaseIdOrChoiceId: string, choiceId?: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const resolvedChoiceId = choiceId ?? phaseIdOrChoiceId;
    const resolvedPhaseId = choiceId === undefined
      ? (this.lookup.findPhaseForChoice(planetId, resolvedChoiceId) ?? '')
      : phaseIdOrChoiceId;
    const phaseData = this.lookup.getPhaseData(planetId, resolvedPhaseId);
    const choice = phaseData?.choices.find((item) => item.id === resolvedChoiceId);
    if (!phaseData || !choice) return;

    const shouldStartPhaseClock =
      resolvedPhaseId === tf.currentPhaseId && !this.lookup.isPhaseActive(tf, phaseData);
    if (tf.activeChoiceIds.includes(resolvedChoiceId)) return;
    if (this.gameState.planets()[planetId]?.lockedOutChoices.includes(resolvedChoiceId)) return;
    if (this.requirements.hasNonInfrastructureChoiceBlockers(planetId, choice)) return;
    if (!this.requirements.ensureChoiceInfrastructure(choice)) return;
    if (!this.canAffordChoice(planetId, resolvedChoiceId)) return;

    this.costs.deductCost(choice.cost);
    this.gameState.addTerraformingChoiceNew(planetId, resolvedChoiceId);
    this.gameState.applyTerraformingChoice(planetId, resolvedChoiceId, choice.isIrreversible);

    if (choice.isIrreversible) {
      this.gameState.lockOutTerraformingChoices(planetId, [resolvedChoiceId]);
    }
    if (choice.setsFlag) {
      this.gameState.setCrossPlanetFlag(planetId, choice.setsFlag);
    }
    if (choice.huntForLifeFlag) {
      this.gameState.setCrossPlanetFlag(planetId, 'venus_hunt_for_life_unresolved');
    }
    for (const effect of choice.crossPlanetEffects ?? []) {
      if (effect.type === 'flag_set' && effect.flagId) {
        this.gameState.setCrossPlanetFlag(planetId, effect.flagId);
      }
    }

    this.progression.recalcEffectiveDuration(planetId);

    if (shouldStartPhaseClock) {
      const updatedTf = this.gameState.terraforming()[planetId];
      if (updatedTf) {
        this.gameState.setTerraformingPhase(
          planetId,
          updatedTf.currentPhaseId,
          this.gameState.gameYear(),
          updatedTf.effectivePhaseDuration,
        );
      }
    }

    this.eventBus.terraformingChoiceApplied$.next({ planetId, choiceId: resolvedChoiceId });
  }

  addBoost(planetId: string, phaseId: string, boostId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    const phaseData = this.lookup.getPhaseData(planetId, phaseId);
    const boost = phaseData?.boosts.find((item) => item.id === boostId);
    if (!tf || !phaseData || !boost) return;
    if (tf.activeBoostIds.includes(boostId) || !this.costs.canAffordCost(boost.cost)) return;
    if (boost.prerequisiteChoiceId && !tf.activeChoiceIds.includes(boost.prerequisiteChoiceId)) return;

    this.costs.deductCost(boost.cost);
    this.gameState.addTerraformingBoostNew(planetId, boostId);
    this.progression.recalcEffectiveDuration(planetId);
  }

  buildAlwaysAvailable(planetId: string, optionId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const option = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId)
      .alwaysAvailable.find((item) => item.id === optionId);
    if (!option) return;
    if (!option.isRepeatable && tf.activeAlwaysAvailableIds.includes(optionId)) return;
    if (this.requirements.hasNonInfrastructureOptionBlockers(planetId, option)) return;
    if (!this.requirements.ensureOptionInfrastructure(option)) return;
    if (!this.costs.canAffordCost(option.cost)) return;

    this.costs.deductCost(option.cost);
    this.gameState.addAlwaysAvailableOption(planetId, optionId);
    this.applyOptionEffect(planetId, option.effect);
  }

  canAffordBoost(planetId: string, phaseId: string, boostId: string): boolean {
    return this.costs.canAffordCost(
      this.lookup.getPhaseData(planetId, phaseId)?.boosts.find((boost) => boost.id === boostId)?.cost ?? {},
    );
  }

  canAffordAlwaysAvailable(planetId: string, optionId: string): boolean {
    try {
      const option = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId)
        .alwaysAvailable.find((item) => item.id === optionId);
      return option ? this.costs.canAffordCost(option.cost) : false;
    } catch {
      return false;
    }
  }

  canAffordChoice(planetId: string, choiceId: string): boolean {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return false;

    const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
    const allChoices = [...planetData.phases.flatMap((phase) => phase.choices), ...(planetData.openingDecision?.choices ?? [])];
    const choice = allChoices.find((item) => item.id === choiceId);
    if (!choice) return false;
    return !this.requirements.hasNonInfrastructureChoiceBlockers(planetId, choice) &&
      this.requirements.getChoiceBlockers(planetId, choice).length === 0 &&
      this.costs.canAffordCost(choice.cost);
  }

  getChoiceBlockers(planetId: string, choiceId: string): string[] {
    const phaseId = this.lookup.findPhaseForChoice(planetId, choiceId);
    const choice = phaseId
      ? this.lookup.getPhaseData(planetId, phaseId)?.choices.find((item) => item.id === choiceId)
      : undefined;
    return choice ? this.requirements.getChoiceBlockers(planetId, choice) : ['Unknown choice'];
  }

  getOptionBlockers(planetId: string, optionId: string): string[] {
    try {
      const option = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId)
        .alwaysAvailable.find((item) => item.id === optionId);
      return option ? this.requirements.getOptionBlockers(planetId, option) : ['Unknown action'];
    } catch {
      return ['Unknown action'];
    }
  }

  private applyOptionEffect(planetId: string, effect: string): void {
    if (effect === 'activate_venus_nitrogen_export') {
      this.gameState.setCrossPlanetFlag(planetId, 'venus_nitrogen_export_active');
      return;
    }
    if (!effect.startsWith('relocate_icy_moon_to_')) return;
    const moonId = this.requirements.findAvailableIcyMoon();
    if (!moonId) return;
    this.gameState.setCrossPlanetFlag(planetId, `moon_relocated_${moonId}`);
    this.gameState.setCrossPlanetFlag(planetId, `moon_captured_${planetId}_orbit`);
    this.gameState.setTerraformingStateFlag(planetId, 'capturedMoonId', moonId);
  }
}
