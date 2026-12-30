import { Injectable, inject } from '@angular/core';
import type { TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingActionTransitService } from './terraforming-action-transit.service';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingJovianExportService } from './terraforming-jovian-export.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';
import { rollControlledWaterCap } from './terraforming-controlled-water';
import { getExportBlocker } from './terraforming-export-eligibility';

@Injectable({ providedIn: 'root' })
export class TerraformingActionService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly debug = inject(DebugService);
  private readonly eventBus = inject(EventBusService);
  private readonly costs = inject(TerraformingCostService);
  private readonly actionTransit = inject(TerraformingActionTransitService);
  private readonly environment = inject(TerraformingEnvironmentService);
  private readonly lookup = inject(TerraformingLookupService);
  private readonly progression = inject(TerraformingProgressionService);
  private readonly requirements = inject(TerraformingRequirementService);
  private readonly jovianExports = inject(TerraformingJovianExportService);

  applyChoice(planetId: string, phaseIdOrChoiceId: string, choiceId?: string,
    processingYear = this.gameState.gameYear()): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const resolvedChoiceId = choiceId ?? phaseIdOrChoiceId;
    const resolvedPhaseId = choiceId === undefined
      ? (this.lookup.findPhaseForChoice(planetId, resolvedChoiceId) ?? '')
      : phaseIdOrChoiceId;
    const phaseData = this.lookup.getPhaseData(planetId, resolvedPhaseId);
    const choice = phaseData?.choices.find((item) => item.id === resolvedChoiceId);
    if (!phaseData || !choice) return;
    if (resolvedPhaseId !== tf.currentPhaseId) return;

    const shouldStartPhaseClock =
      resolvedPhaseId === tf.currentPhaseId && !this.lookup.isPhaseActive(tf, phaseData);
    if (tf.activeChoiceIds.includes(resolvedChoiceId)) return;
    if (this.gameState.planets()[planetId]?.lockedOutChoices.includes(resolvedChoiceId)) return;
    if (getExportBlocker(this.gameState, planetId, choice, this.lookup.getAsteroidWaterConfig(planetId), this.data)) return;
    if (!this.debug.bypassTerraformingRequirements()) {
      if (this.requirements.hasNonInfrastructureChoiceBlockers(planetId, choice)) return;
      if (!this.requirements.ensureChoiceInfrastructure(planetId, choice)) return;
      if (!this.canAffordChoice(planetId, resolvedChoiceId)) return;
    }
    if (choice.jovianExportConfig && !tf.controlledWater) {
      const waterConfig = this.lookup.getAsteroidWaterConfig(planetId);
      const coverage = this.gameState.planets()[planetId]?.waterCoveragePercent;
      if (!waterConfig || coverage === undefined || !this.gameState.startControlledWater(
        planetId, rollControlledWaterCap(waterConfig, coverage), waterConfig.waterTargetKm3,
      )) return;
    }
    if (!this.debug.bypassTerraformingRequirements()) {
      if (!this.costs.deductCost(choice.cost)) return;
    }
    this.gameState.addTerraformingChoiceNew(planetId, resolvedChoiceId);
    this.gameState.applyTerraformingChoice(
      planetId, resolvedChoiceId, choice.isIrreversible, processingYear);
    this.jovianExports.activate(choice, processingYear);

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
          processingYear,
          updatedTf.effectivePhaseDuration,
          this.environment.getConditions(planetId) ?? undefined,
        );
      }
    }

    this.eventBus.terraformingChoiceApplied$.next({ planetId, choiceId: resolvedChoiceId });
  }

  addBoost(planetId: string, phaseId: string, boostId: string): void {
    this.actionTransit.queueBoost(planetId, phaseId, boostId);
  }

  buildAlwaysAvailable(planetId: string, optionId: string): void {
    this.actionTransit.queueOption(planetId, optionId);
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

    const phase = this.lookup.getPhaseData(planetId, tf.currentPhaseId);
    const choice = phase?.choices.find((item) => item.id === choiceId);
    if (!choice) return false;
    if (this.gameState.planets()[planetId]?.lockedOutChoices.includes(choiceId)) return false;
    if (getExportBlocker(this.gameState, planetId, choice, this.lookup.getAsteroidWaterConfig(planetId), this.data)) return false;
    if (this.debug.bypassTerraformingRequirements()) return true;
    return !this.requirements.hasNonInfrastructureChoiceBlockers(planetId, choice) &&
      this.requirements.getChoiceBlockers(planetId, choice).length === 0 &&
      this.costs.canAffordCost(choice.cost);
  }

  getChoiceBlockers(planetId: string, choiceId: string): string[] {
    const phaseId = this.lookup.findPhaseForChoice(planetId, choiceId);
    const choice = phaseId
      ? this.lookup.getPhaseData(planetId, phaseId)?.choices.find((item) => item.id === choiceId)
      : undefined;
    if (!choice) return ['Unknown choice'];
    if (this.gameState.planets()[planetId]?.lockedOutChoices.includes(choiceId)) {
      return ['This choice is permanently locked'];
    }
    const exportBlocker = getExportBlocker(this.gameState, planetId, choice,
      this.lookup.getAsteroidWaterConfig(planetId), this.data);
    if (this.debug.bypassTerraformingRequirements()) return exportBlocker ? [exportBlocker] : [];
    return this.requirements.getChoiceBlockers(planetId, choice);
  }

  queueChoiceInfrastructure(planetId: string, choiceId: string): void {
    const phaseId = this.lookup.findPhaseForChoice(planetId, choiceId);
    const choice = phaseId
      ? this.lookup.getPhaseData(planetId, phaseId)?.choices.find((item) => item.id === choiceId)
      : undefined;
    if (choice && !getExportBlocker(this.gameState, planetId, choice, this.lookup.getAsteroidWaterConfig(planetId), this.data)) {
      this.requirements.ensureChoiceInfrastructure(planetId, choice);
    }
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

}
