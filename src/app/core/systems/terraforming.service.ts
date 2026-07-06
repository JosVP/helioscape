import { Injectable, effect, inject, untracked } from '@angular/core';
import type { PlanetVisualParams } from '@app/core/models';
import type {
  PlanetTerraformingState,
  PendingPhaseEvent,
  PhysicalConditionTargets,
  TerraformingPhase,
  TerraformingChoiceDefinition,
  TerraformingBoost,
  VisualTargetSet,
  DysonShadeOrder,
  AsteroidDelivery,
  DysonShadeConfig,
  AsteroidWaterConfig,
} from '@app/core/models';
import type { TerraformingPlanetId } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { clamp, lerp, lerpColor } from '@app/shared/utils/math.utils';

/** Planets driven by this service. */
const TERRAFORMED_PLANETS: TerraformingPlanetId[] = ['mars', 'venus'];

/**
 * TerraformingService — year-tick engine for Mars and Venus.
 *
 * Reacts to gameYear via effect() + untracked(). Progress is purely derived from
 * (phaseStartYear, effectivePhaseDuration, currentYear) — never stored as a float.
 * All canonical state lives in GameStateService._terraforming; this service holds
 * zero signals of its own.
 *
 * Public API (called by 22-2 UI):
 *   applyChoice(planetId, phaseId, choiceId)
 *   addBoost(planetId, phaseId, boostId)
 *   buildAlwaysAvailable(planetId, optionId)
 *   commitVenusOpeningDecision(decision)
 *   setSliderValue(planetId, sliderId, value)
 *   resolvePhaseEvent(planetId, responseId)
 *   getPhaseProgress(planetId, year)
 *   getConditions(planetId, year)
 *   canAffordChoice(planetId, choiceId)
 */
@Injectable({ providedIn: 'root' })
export class TerraformingService {
  private readonly gameState = inject(GameStateService);
  private readonly data = inject(DataService);
  private readonly eventBus = inject(EventBusService);

  constructor() {
    effect(() => {
      const year = this.gameState.gameYear();
      untracked(() => this.processYear(year));
    });
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /**
   * Applies a terraforming choice to a planet for a given phase.
   * Validates availability, deducts cost, updates state, recalculates effective duration.
   */
  applyChoice(planetId: string, phaseIdOrChoiceId: string, choiceId?: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    // Support legacy call signature: applyChoice(planetId, phaseId, choiceId)
    // and new tech-tree call: applyChoice(planetId, choiceId) with phaseId omitted.
    let resolvedPhaseId: string;
    let resolvedChoiceId: string;
    if (choiceId === undefined) {
      // Called as applyChoice(planetId, choiceId) — search for the phase
      resolvedChoiceId = phaseIdOrChoiceId;
      resolvedPhaseId = this.findPhaseForChoice(planetId, resolvedChoiceId) ?? '';
    } else {
      resolvedPhaseId = phaseIdOrChoiceId;
      resolvedChoiceId = choiceId;
    }

    const phaseData = this.getPhaseData(planetId, resolvedPhaseId);
    if (!phaseData) return;

    const choice = phaseData.choices.find((c) => c.id === resolvedChoiceId);
    if (!choice) return;

    const shouldStartPhaseClock =
      resolvedPhaseId === tf.currentPhaseId && !this.isPhaseActive(tf, phaseData);

    // Guards
    if (tf.activeChoiceIds.includes(resolvedChoiceId)) return;
    const planet = this.gameState.planets()[planetId];
    if (planet?.lockedOutChoices.includes(resolvedChoiceId)) return;
    if (!this.canAffordChoice(planetId, resolvedChoiceId)) return;

    // Deduct cost
    this.deductCost(choice.cost);

    // Add to active choices
    this.gameState.addTerraformingChoiceNew(planetId, resolvedChoiceId);
    // Backwards-compat projection: keep old terraformingChoices map in sync
    this.gameState.applyTerraformingChoice(planetId, resolvedChoiceId, choice.isIrreversible);

    // Irreversibility
    if (choice.isIrreversible) {
      this.gameState.lockOutTerraformingChoices(planetId, [resolvedChoiceId]);
    }

    // Cross-planet flags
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

    // Recalculate effective duration for current phase
    this.recalcEffectiveDuration(planetId);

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

  /**
   * Applies a boost to a planet for a given phase.
   */
  addBoost(planetId: string, phaseId: string, boostId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const phaseData = this.getPhaseData(planetId, phaseId);
    if (!phaseData) return;

    const boost = phaseData.boosts.find((b) => b.id === boostId);
    if (!boost) return;

    if (tf.activeBoostIds.includes(boostId)) return;
    if (!this.canAffordCost(boost.cost)) return;

    // Check prerequisite choice if any
    if (boost.prerequisiteChoiceId && !tf.activeChoiceIds.includes(boost.prerequisiteChoiceId)) {
      return;
    }

    this.deductCost(boost.cost);
    this.gameState.addTerraformingBoostNew(planetId, boostId);
    this.recalcEffectiveDuration(planetId);
  }

  /**
   * Activates an always-available infrastructure option.
   */
  buildAlwaysAvailable(planetId: string, optionId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const planet = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
    const option = planet.alwaysAvailable.find((o) => o.id === optionId);
    if (!option) return;

    if (!option.isRepeatable && tf.activeAlwaysAvailableIds.includes(optionId)) return;

    // Check prerequisites
    const allFlags = this.collectAllCrossPlanetFlags();
    for (const flag of option.prerequisiteCrossFlags ?? []) {
      if (!allFlags.has(flag)) return;
    }
    for (const phaseId of option.prerequisitePhaseIds ?? []) {
      if (!tf.completedPhaseIds.includes(phaseId)) return;
    }
    for (const choiceId of option.prerequisiteChoiceIds ?? []) {
      if (!tf.activeChoiceIds.includes(choiceId)) return;
    }

    if (!this.canAffordCost(option.cost)) return;

    this.deductCost(option.cost);
    this.gameState.addAlwaysAvailableOption(planetId, optionId);
  }

  /**
   * Commits the Venus Opening Decision (spin choice).
   * Wild Venus unlocks Phase 1 choice selection immediately, but does not start cooling.
   * Europa Impact queues the mission and keeps Venus blocked until the impact arrives.
   */
  commitVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    const year = this.gameState.gameYear();
    this.ensurePlanetStateSeeded(year);

    const tf = this.gameState.terraforming()['venus'];
    if (!tf || tf.venusOpeningDecision !== null) return; // already decided

    if (decision === 'europa_impact') {
      this.gameState.setVenusOpeningDecision('europa_impact');
      this.gameState.setCrossPlanetFlag('venus', 'europa_impact_committed');
      this.gameState.setCrossPlanetFlag('venus', 'venus_hunt_for_life_unresolved');
      this.gameState.setTerraformingStateFlag('venus', 'europaTransitStartYear', year);

      const arrivalYear = year + Math.floor(Math.random() * 21) + 20; // 20–40 years
      this.gameState.authoriseEuropa(arrivalYear);

      // Roll RNG solar day: prograde 2–8 Earth days.
      const venusSolarDay = 2 + Math.random() * 6; // [2.0, 8.0)
      this.gameState.setEuropaSolarDayResult(venusSolarDay);
      return;
    } else {
      this.gameState.setVenusOpeningDecision('wild');
      this.gameState.setCrossPlanetFlag('venus', 'venus_wild_committed');
      this.unlockVenusCoolingPhase(year);
    }
  }

  /** Updates a slider value (extraction rate, shade allocation, etc.). */
  setSliderValue(planetId: string, sliderId: string, value: number): void {
    this.gameState.setTerraformingSlider(planetId, sliderId, value);
  }

  /**
   * Resolves the pending phase event with a player-chosen response.
   */
  resolvePhaseEvent(planetId: string, responseId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf?.pendingPhaseEvent) return;

    const phaseData = this.getPhaseData(planetId, tf.pendingPhaseEvent.phaseId);
    if (!phaseData) return;

    const event = phaseData.events.find((e) => e.id === tf.pendingPhaseEvent!.eventId);
    if (!event) return;

    const response = event.responseOptions.find((r) => r.id === responseId);
    if (!response) return;

    const year = this.gameState.gameYear();

    // Check availableForFirstYears gate
    if (response.availableForFirstYears !== undefined) {
      const elapsed = year - tf.pendingPhaseEvent.firedYear;
      if (elapsed > response.availableForFirstYears) return;
    }

    // Deduct cost
    if (response.cost) {
      this.deductCost(response.cost);
    }

    // Apply timeline extension
    if (response.timelineExtensionPercent && response.timelineExtensionPercent !== 0) {
      this.applyEventExtension(planetId, response.timelineExtensionPercent);
    }

    // Apply stateEffect flags
    for (const [key, value] of Object.entries(response.stateEffect ?? {})) {
      this.gameState.setTerraformingStateFlag(planetId, key, value);
    }

    this.gameState.resolvePhaseEventNew(planetId, responseId);
  }

  /**
   * Applies the ignored outcome for the active phase event and clears it.
   * Called by TerraformingPhaseEventComponent when the deadline countdown reaches 0
   * while the game is paused (so the normal tick handler cannot fire).
   */
  expirePhaseEvent(planetId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf?.pendingPhaseEvent || tf.pendingPhaseEvent.resolvedResponseId !== null) return;
    this.applyIgnoredOutcome(planetId, tf.pendingPhaseEvent);
    this.gameState.setPendingPhaseEvent(planetId, null);
  }

  /**
   * Returns the progress fraction [0, 1] within the current phase.
   * Pure derivation — safe to call from templates.
   */
  getPhaseProgress(planetId: string, year: number): number {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf || tf.effectivePhaseDuration <= 0) return 0;

    const phaseData = this.getPhaseData(planetId, tf.currentPhaseId);
    if (!phaseData || !this.isPhaseActive(tf, phaseData)) return 0;

    return clamp((year - tf.phaseStartYear) / tf.effectivePhaseDuration, 0, 1);
  }

  isCurrentPhaseActive(planetId: string): boolean {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return false;

    const phaseData = this.getPhaseData(planetId, tf.currentPhaseId);
    return phaseData !== null && this.isPhaseActive(tf, phaseData);
  }

  /**
   * Returns the interpolated physical conditions at the given year.
   * Pure derivation — safe to call from templates.
   */
  getConditions(planetId: string, year: number): PhysicalConditionTargets | null {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return null;

    const phaseData = this.getPhaseData(planetId, tf.currentPhaseId);
    if (!phaseData) return null;

    const variant = this.resolveVariant(tf);
    const currTargets =
      phaseData.conditionTargets[variant] ?? phaseData.conditionTargets['default'];
    if (!currTargets) return null;

    const prevTargets = this.getPreviousConditionTargets(planetId, phaseData, variant);

    const t = this.getPhaseProgress(planetId, year);
    return {
      temperatureCelsius: lerp(prevTargets.temperatureCelsius, currTargets.temperatureCelsius, t),
      pressureAtm: lerp(prevTargets.pressureAtm, currTargets.pressureAtm, t),
      oceanCoveragePercent: lerp(
        prevTargets.oceanCoveragePercent,
        currTargets.oceanCoveragePercent,
        t,
      ),
      o2Percent: lerp(prevTargets.o2Percent, currTargets.o2Percent, t),
      co2Percent: lerp(prevTargets.co2Percent, currTargets.co2Percent, t),
      n2Percent: lerp(prevTargets.n2Percent, currTargets.n2Percent, t),
      solarDayEarthDays: lerp(
        prevTargets.solarDayEarthDays,
        currTargets.solarDayEarthDays,
        t,
      ),
    };
  }

  /**
   * Returns true if the player can currently afford the cost of a boost.
   */
  canAffordBoost(planetId: string, phaseId: string, boostId: string): boolean {
    const phaseData = this.getPhaseData(planetId, phaseId);
    if (!phaseData) return false;
    const boost = phaseData.boosts.find((b) => b.id === boostId);
    if (!boost) return false;
    return this.canAffordCost(boost.cost);
  }

  /**
   * Returns true if the player can currently afford the cost of an always-available option.
   */
  canAffordAlwaysAvailable(planetId: string, optionId: string): boolean {
    let planetData;
    try {
      planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
    } catch {
      return false;
    }
    const option = planetData.alwaysAvailable.find((o) => o.id === optionId);
    if (!option) return false;
    return this.canAffordCost(option.cost);
  }

  /**
   * Returns true if the player can currently afford the cost of a choice.
   */
  canAffordChoice(planetId: string, choiceId: string): boolean {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return false;

    // Find the choice across all phases
    const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
    const allChoices = [
      ...planetData.phases.flatMap((p) => p.choices),
      ...(planetData.openingDecision?.choices ?? []),
    ];
    const choice = allChoices.find((c) => c.id === choiceId);
    if (!choice) return false;

    // Special gate: Mars P2 Titan requires Dyson relay station queued
    if (choiceId === 'mars_p2_titan_nitrogen') {
      const allFlags = this.collectAllCrossPlanetFlags();
      if (!allFlags.has('dyson_relay_station_queued')) return false;
    }

    return this.canAffordCost(choice.cost);
  }

  // ---------------------------------------------------------------------------
  // Year tick
  // ---------------------------------------------------------------------------

  private processYear(year: number): void {
    // Ensure terraforming state is seeded for any planet that now has data but no state
    this.ensurePlanetStateSeeded(year);

    for (const planetId of TERRAFORMED_PLANETS) {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf) continue;

      // Skip locked planets
      if (!this.gameState.isPlanetUnlocked(planetId)) continue;

      // Skip Venus until Opening Decision is committed
      if (planetId === 'venus' && tf.venusOpeningDecision === null) continue;

      const phaseData = this.getPhaseData(planetId, tf.currentPhaseId);
      if (!phaseData) continue;
      const phaseActive = this.isPhaseActive(tf, phaseData);

      if (!phaseActive && tf.pendingPhaseEvent) {
        this.gameState.setPendingPhaseEvent(planetId, null);
      }

      // 1. Check pending event deadline (phase-active only)
      if (phaseActive && tf.pendingPhaseEvent && tf.pendingPhaseEvent.resolvedResponseId === null) {
        if (year >= tf.pendingPhaseEvent.deadlineYear) {
          this.applyIgnoredOutcome(planetId, tf.pendingPhaseEvent);
          this.gameState.setPendingPhaseEvent(planetId, null);
        }
      }

      if (phaseActive) {
        // 2. Check phase completion — re-read tf after potential mutations
        const tfNow = this.gameState.terraforming()[planetId];
        if (!tfNow) continue;
        if (this.getPhaseProgress(planetId, year) >= 1.0) {
          this.advancePhase(planetId, year);
          continue; // visual params will be updated on the next tick
        }
      }

      // 3. Roll for phase event (phase-active only)
      const tfAfterCheck = this.gameState.terraforming()[planetId];
      if (!tfAfterCheck) continue;
      if (phaseActive && !tfAfterCheck.pendingPhaseEvent) {
        this.rollPhaseEvent(planetId, year);
      }

      // 4. Update visual params
      const params = this.computeVisualParams(planetId, year);
      if (params) {
        this.gameState.updatePlanetVisualParams(planetId, params);
      }
    }

    // 5. Process in-transit orders
    for (const pid of TERRAFORMED_PLANETS) {
      this.processInTransitOrders(pid, year);
    }

    // 6. Cross-planet flows
    this.checkCrossPlanetFlows(year);
  }

  // ---------------------------------------------------------------------------
  // Phase advancement
  // ---------------------------------------------------------------------------

  private advancePhase(planetId: string, year: number): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const justCompletedPhaseId = tf.currentPhaseId;

    // Mark current phase complete
    this.gameState.markTerraformingPhaseComplete(planetId, justCompletedPhaseId);
    // Sync the backwards-compat integer counter on PlanetState
    this.gameState.advanceTerraformingPhase(planetId);

    // Get updated completedPhaseIds
    const updatedTf = this.gameState.terraforming()[planetId];
    if (!updatedTf) return;

    // Find next phase
    const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
    const allFlags = this.collectAllCrossPlanetFlags();

    const nextPhase = planetData.phases
      .slice()
      .sort((a, b) => a.order - b.order)
      .find((phase) => {
        if (updatedTf.completedPhaseIds.includes(phase.id)) return false;
        if (!phase.prerequisitePhaseIds.every((id) => updatedTf.completedPhaseIds.includes(id))) {
          return false;
        }
        if (phase.prerequisiteCrossFlags?.some((f) => !allFlags.has(f))) return false;
        if (phase.pathVariant) {
          const decision = updatedTf.venusOpeningDecision;
          if (phase.pathVariant === 'wild_venus' && decision !== 'wild') return false;
          if (phase.pathVariant === 'europa_impact' && decision !== 'europa_impact') return false;
        }
        return true;
      });

    // Fire completion CE for the just-completed phase
    const justCompleted = planetData.phases.find((p) => p.id === justCompletedPhaseId);
    if (justCompleted?.completionCultureEventId) {
      const ceId = justCompleted.completionCultureEventId;
      if (this.data.getCultureEvent(ceId)) {
        this.gameState.addPriorityEvent(ceId, year);
      }
    }

    if (!nextPhase) {
      // Planet fully terraformed
      return;
    }

    const effectiveDuration = this.computeEffectiveDuration(nextPhase, updatedTf);
    this.gameState.setTerraformingPhase(planetId, nextPhase.id, year, effectiveDuration);
    this.eventBus.terraformingPhaseChanged$.next({ planetId, phase: nextPhase.order });
  }

  private computeEffectiveDuration(phase: TerraformingPhase, tf: PlanetTerraformingState): number {
    const base = (phase.baseDurationYears.min + phase.baseDurationYears.max) / 2;

    // Product of durationModifiers for active choices in this phase
    let choiceMod = 1.0;
    for (const choiceId of tf.activeChoiceIds) {
      const choice = phase.choices.find((c) => c.id === choiceId);
      if (choice) choiceMod *= choice.durationModifier;
    }

    // Sum of durationAccelerationYears for active boosts applicable to this phase
    let boostReduction = 0;
    for (const boostId of tf.activeBoostIds) {
      const boost = phase.boosts.find((b) => b.id === boostId && b.applicablePhaseIds.includes(phase.id));
      if (boost) boostReduction += boost.durationAccelerationYears;
    }

    const europaImpactHeatPenaltyYears =
      phase.planetId === 'venus' &&
      phase.id === 'venus_phase_1_cooling' &&
      tf.venusOpeningDecision === 'europa_impact'
        ? 25
        : 0;

    return Math.max(1, base * choiceMod - boostReduction + europaImpactHeatPenaltyYears);
  }

  private recalcEffectiveDuration(planetId: string): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;
    const phaseData = this.getPhaseData(planetId, tf.currentPhaseId);
    if (!phaseData) return;
    const newDuration = this.computeEffectiveDuration(phaseData, tf);
    this.gameState.updateTerraformingEffectiveDuration(planetId, newDuration);
  }

  unlockVenusCoolingAfterEuropaImpactReveal(): void {
    const year = this.gameState.gameYear();
    const europa = this.gameState.europaState();
    const venusTf = this.gameState.terraforming()['venus'];

    if (!europa.impacted || venusTf?.venusOpeningDecision !== 'europa_impact') return;

    this.unlockVenusCoolingPhase(year);
  }

  private unlockVenusCoolingPhase(year: number): void {
    const venusTf = this.gameState.terraforming()['venus'];
    if (!venusTf) return;

    const venusData = this.data.getTerraformingPlanet('venus');
    const coolingPhase = venusData.phases.find((phase) => phase.id === 'venus_phase_1_cooling');
    if (!coolingPhase) return;

    if (!venusTf.completedPhaseIds.includes('venus_opening_decision')) {
      this.gameState.markTerraformingPhaseComplete('venus', 'venus_opening_decision');
      this.gameState.advanceTerraformingPhase('venus');
    }

    if (venusTf.currentPhaseId === coolingPhase.id) return;

    const updatedVenusTf = this.gameState.terraforming()['venus'] ?? venusTf;
    const effectiveDuration = this.computeEffectiveDuration(coolingPhase, updatedVenusTf);
    this.gameState.setTerraformingPhase('venus', coolingPhase.id, year, effectiveDuration);
    this.eventBus.terraformingPhaseChanged$.next({ planetId: 'venus', phase: coolingPhase.order });
  }

  // ---------------------------------------------------------------------------
  // Phase events
  // ---------------------------------------------------------------------------

  private rollPhaseEvent(planetId: string, year: number): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;

    const phaseData = this.getPhaseData(planetId, tf.currentPhaseId);
    if (!phaseData?.events?.length) return;

    // Only one event per phase — skip if any event from this phase pool already fired
    const phaseEventIds = new Set(phaseData.events.map((e) => e.id));
    if (tf.firedPhaseEventIds.some((id) => phaseEventIds.has(id))) return;

    const progress = this.getPhaseProgress(planetId, year);

    // Build candidate list
    const candidates = phaseData.events.filter((ev) => {
      if (tf.firedPhaseEventIds.includes(ev.id)) return false;
      // Fire only once the phase has reached the triggerWindowFraction
      if (progress < ev.triggerWindowFraction) return false;
      // Check applicable choices
      if (ev.applicableChoiceIds.includes('all')) return true;
      return ev.applicableChoiceIds.some((id) => tf.activeChoiceIds.includes(id));
    });

    if (!candidates.length) return;

    // Probability from data (not hardcoded)
    const probability: number = (phaseData as unknown as { eventTriggerProbability?: number })
      .eventTriggerProbability ?? 0.65;
    if (Math.random() >= probability) return;

    // Weighted pick
    const totalWeight = candidates.reduce((s, e) => s + e.triggerWeight, 0);
    let r = Math.random() * totalWeight;
    const chosen = candidates.find((e) => (r -= e.triggerWeight) <= 0) ?? candidates[0];

    const pending: PendingPhaseEvent = {
      eventId: chosen.id,
      phaseId: tf.currentPhaseId,
      firedYear: year,
      deadlineYear: year + chosen.deadlineYears,
      resolvedResponseId: null,
    };

    this.gameState.setPendingPhaseEvent(planetId, pending);
    this.gameState.addFiredPhaseEventId(planetId, chosen.id);

    if (chosen.cultureEventId && this.data.getCultureEvent(chosen.cultureEventId)) {
      this.gameState.addPriorityEvent(chosen.cultureEventId, year);
    }
  }

  private applyIgnoredOutcome(planetId: string, event: PendingPhaseEvent): void {
    const phaseData = this.getPhaseData(planetId, event.phaseId);
    if (!phaseData) return;
    const eventDef = phaseData.events.find((e) => e.id === event.eventId);
    if (!eventDef) return;

    const extensionPercent = eventDef.ignoredEffect.extensionPercent;
    if (extensionPercent > 0) {
      this.applyEventExtension(planetId, extensionPercent);
    }

    if (eventDef.cultureEventId && this.data.getCultureEvent(eventDef.cultureEventId)) {
      const year = this.gameState.gameYear();
      this.gameState.addPriorityEvent(eventDef.cultureEventId, year);
    }
  }

  private applyEventExtension(planetId: string, extensionPercent: number): void {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return;
    const newDuration = tf.effectivePhaseDuration * (1 + extensionPercent / 100);
    this.gameState.updateTerraformingEffectiveDuration(planetId, newDuration);
  }

  // ---------------------------------------------------------------------------
  // Cross-planet flows

    // ---------------------------------------------------------------------------
    // Transit tick processing (Block 26-4)
    // ---------------------------------------------------------------------------

    private processInTransitOrders(planetId: string, year: number): void {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf) return;

      // Process arrived Dyson shade orders
      const arrivedShade = tf.dysonShadeInTransit.filter((o) => o.arrivalYear <= year);
      for (const order of arrivedShade) {
        this.gameState.applyDysonShadeArrival(planetId, order.panelCount);
      }
      if (arrivedShade.length > 0) {
        this.gameState.removeDysonShadeArrivals(planetId, year);
        this.checkDysonShadeCoolingComplete(planetId);
      }

      // Process arrived asteroid deliveries
      const arrivedWater = tf.asteroidDeliveries.filter((d) => d.arrivalYear <= year);
      for (const delivery of arrivedWater) {
        this.gameState.applyAsteroidArrival(planetId, delivery.waterVolume);
      }
      if (arrivedWater.length > 0) {
        this.gameState.removeAsteroidArrivals(planetId, year);
        this.checkAsteroidWaterComplete(planetId);
      }
    }

    private checkDysonShadeCoolingComplete(planetId: string): void {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf) return;
      const config = this.getDysonShadeConfig(planetId);
      if (!config) return;
      const current = tf.sliderValues['dyson_shade'] ?? 0;
      if (current >= config.coolingTargetPercent) {
        this.advancePhase(planetId, this.gameState.gameYear());
      }
    }

    private checkAsteroidWaterComplete(planetId: string): void {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf) return;
      const config = this.getAsteroidWaterConfig(planetId);
      if (!config) return;
      if (tf.waterLevelKm3 >= config.waterTargetKm3) {
        this.advancePhase(planetId, this.gameState.gameYear());
      }
    }

    private getDysonShadeConfig(planetId: string): DysonShadeConfig | null {
      try {
        const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
        for (const phase of planetData.phases) {
          for (const choice of phase.choices) {
            if (choice.dysonShadeConfig) return choice.dysonShadeConfig;
          }
        }
      } catch {
        // unknown planet
      }
      return null;
    }

    private getAsteroidWaterConfig(planetId: string): AsteroidWaterConfig | null {
      try {
        const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
        const tf = this.gameState.terraforming()[planetId];
        for (const phase of planetData.phases) {
          for (const choice of phase.choices) {
            if (
              choice.asteroidWaterConfig &&
              tf?.activeChoiceIds.includes(choice.id)
            ) {
              return choice.asteroidWaterConfig;
            }
          }
        }
        // Fall back to first available config if none is active yet
        for (const phase of planetData.phases) {
          for (const choice of phase.choices) {
            if (choice.asteroidWaterConfig) return choice.asteroidWaterConfig;
          }
        }
      } catch {
        // unknown planet
      }
      return null;
    }

    // ---------------------------------------------------------------------------
    // Public transit order API (Block 26-4)
    // ---------------------------------------------------------------------------

    /**
     * Orders panelCount Dyson shade panels toward Venus.
     * Deducts Dyson% cost immediately; panels arrive after transitYears.
     */
    orderDysonShadeAllocation(planetId: string, panelCount: number): void {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf) return;
      const config = this.getDysonShadeConfig(planetId);
      if (!config) return;

      const cost = config.costPerUnit.dysonPercent * panelCount;
      if (!this.canAffordCost({ dysonPercent: cost })) return;

      this.deductCost({ dysonPercent: cost });

      const year = this.gameState.gameYear();
      const order: DysonShadeOrder = {
        orderedYear: year,
        panelCount,
        arrivalYear: year + config.transitYears,
      };
      this.gameState.queueDysonShadeOrder(order);
    }

    /**
     * Redirects units of asteroid water toward a planet.
     * Deducts mineral cost immediately (using rareMetals as mineral proxy);
     * water arrives after transitYears.
     * Caps to remaining capacity automatically.
     */
    orderAsteroidWater(planetId: string, units: number): void {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf) return;
      const config = this.getAsteroidWaterConfig(planetId);
      if (!config) return;

      const remaining = this.asteroidWaterRemainingCapacity(planetId);
      if (remaining <= 0) return;

      const effectiveUnits = Math.min(units, remaining);
      const waterVolume = effectiveUnits; // 1 unit = 1 km³ for display simplicity
      const mineralCost = config.mineralCostPerUnit * effectiveUnits;

      if (!this.canAffordCost({ rareMetals: mineralCost })) return;

      this.deductCost({ rareMetals: mineralCost });

      const year = this.gameState.gameYear();
      const delivery: AsteroidDelivery = {
        orderedYear: year,
        waterVolume,
        mineralCost,
        arrivalYear: year + config.transitYears,
      };
      this.gameState.queueAsteroidDelivery(planetId, delivery);
    }

    /** Returns how much more water (km³) can be committed before hitting the cap. */
    asteroidWaterRemainingCapacity(planetId: string): number {
      const tf = this.gameState.terraforming()[planetId];
      if (!tf) return 0;
      const config = this.getAsteroidWaterConfig(planetId);
      if (!config) return 0;
      const committed =
        tf.waterLevelKm3 +
        tf.asteroidDeliveries.reduce((sum, d) => sum + d.waterVolume, 0);
      return Math.max(0, config.waterCapKm3 - committed);
    }

  // ---------------------------------------------------------------------------

  private checkCrossPlanetFlows(year: number): void {
    const europa = this.gameState.europaState();
    if (europa.missionAuthorised && !europa.impacted && year >= europa.impactYear) {
      this.gameState.setEuropaImpacted();
      this.gameState.setCrossPlanetFlag('venus', 'venus_europa_impacted');

      // Apply all physical effects of the Europa impact on Venus.
      const updatedEuropa = this.gameState.europaState();
      this._applyEuropaImpactEffects(updatedEuropa.venusSolarDayResult);

      if (this.data.getCultureEvent('ce_venus_europa_impact')) {
        this.eventBus.cultureEventRequested$.next({
          eventId: 'ce_venus_europa_impact',
          priority: true,
        });
      }
    }
  }

  /**
   * Applies the immediate physical changes to Venus when Europa impacts.
   * Temperature, solar day, water coverage, and orrery spin are stepped on impact year.
   */
  private _applyEuropaImpactEffects(solarDayEarthDays: number): void {
    const currentVenus = this.gameState.planets()['venus'];
    if (!currentVenus) return;

    const venusData = this.data.getTerraformingPlanet('venus');

    // Physical baseline deltas from data where possible, then plan fallbacks.
    const phase1 = venusData.phases.find((phase) => phase.id === 'venus_phase_1_cooling');
    const phase1Default = phase1?.conditionTargets['default'];
    const phase1Europa = phase1?.conditionTargets['europa_impact'];
    const pressureDelta =
      phase1Default && phase1Europa
        ? Math.max(0, phase1Europa.pressureAtm - phase1Default.pressureAtm)
        : 5;

    // Initial impact plume heat spike.
    const impactTempSpike = currentVenus.temperatureCelsius + 60;
    this.gameState.setPlanetTemperature('venus', impactTempSpike);

    // Solar day stored on PlanetState for the planetary data panel.
    this.gameState.setVenusSolarDay(solarDayEarthDays);

    // Orrery spin flip and speed scaling based on the rolled solar day.
    const spinSpeed = 0.8 - ((solarDayEarthDays - 2) / 6) * 0.4; // 0.8 at 2d, 0.4 at 8d

    // Prefer europa_impact visual targets from data; fallback to plan values.
    const europaVisualTargets = venusData.phases
      .map((phase) => phase.visualTargets['europa_impact'])
      .find(
        (targets) =>
          (targets?.waterOpacity ?? 0) > 0 ||
          (targets?.waterGrowthRadius ?? 0) > 0,
      );

    const waterOpacity = europaVisualTargets?.waterOpacity ?? 0.42;
    const waterGrowthRadius = europaVisualTargets?.waterGrowthRadius ?? 0.35;

    const europaConditionTargets = venusData.phases
      .map((phase) => phase.conditionTargets['europa_impact'])
      .find((targets) => targets !== undefined && targets.oceanCoveragePercent > 0);
    const oceanCoveragePercent = europaConditionTargets?.oceanCoveragePercent ?? 42;

    this.gameState.updatePlanetVisualParams('venus', {
      axisSpinSpeed: spinSpeed,
      axisRotationDirection: 'prograde',
      waterOpacity,
      waterGrowthRadius,
    });

    this.gameState.setVenusWaterCoverage(oceanCoveragePercent);
    this.gameState.setPlanetAtmosphere('venus', currentVenus.atmospherePressure + pressureDelta);
  }

  // ---------------------------------------------------------------------------
  // Visual params
  // ---------------------------------------------------------------------------

  private computeVisualParams(planetId: string, year: number): Partial<PlanetVisualParams> | null {
    const tf = this.gameState.terraforming()[planetId];
    if (!tf) return null;

    const phaseData = this.getPhaseData(planetId, tf.currentPhaseId);
    if (!phaseData) return null;

    const variant = this.resolveVariant(tf);
    const currTargets: VisualTargetSet =
      phaseData.visualTargets[variant] ?? phaseData.visualTargets['default'] ?? {};

    const prevPhaseData = this.getPreviousPhaseData(planetId, phaseData.order);
    const prevTargets: VisualTargetSet = prevPhaseData
      ? (prevPhaseData.visualTargets[variant] ?? prevPhaseData.visualTargets['default'] ?? {})
      : {};

    const t = this.getPhaseProgress(planetId, year);

    const result: Partial<PlanetVisualParams> = {
      waterGrowthRadius: lerp(prevTargets.waterGrowthRadius ?? 0, currTargets.waterGrowthRadius ?? 0, t),
      waterOpacity: lerp(prevTargets.waterOpacity ?? 0, currTargets.waterOpacity ?? 0, t),
      greenGrowthRadius: lerp(prevTargets.greenGrowthRadius ?? 0, currTargets.greenGrowthRadius ?? 0, t),
      greenOpacity: lerp(prevTargets.greenOpacity ?? 0, currTargets.greenOpacity ?? 0, t),
      lavaOpacity: lerp(prevTargets.lavaOpacity ?? 0, currTargets.lavaOpacity ?? 0, t),
      lavaHueShift: lerp(prevTargets.lavaHueShift ?? 0, currTargets.lavaHueShift ?? 0, t),
      cloudOpacity: lerp(prevTargets.cloudOpacity ?? 0, currTargets.cloudOpacity ?? 0, t),
      atmosphereDensity: lerp(
        prevTargets.atmosphereDensity ?? 0,
        currTargets.atmosphereDensity ?? 0,
        t,
      ),
      cloudRotationSpeed: lerp(
        prevTargets.cloudRotationSpeed ?? 0,
        currTargets.cloudRotationSpeed ?? 0,
        t,
      ),
    };

    // atmosphereColor requires hex lerp
    if (prevTargets.atmosphereColor || currTargets.atmosphereColor) {
      result.atmosphereColor = lerpColor(
        prevTargets.atmosphereColor ?? '#000000',
        currTargets.atmosphereColor ?? '#000000',
        t,
      );
    }

    // NOTE: debrisHaloOpacity is declared in VisualTargetSet but not yet in PlanetVisualParams.
    // It will be added in the orrery block. Skip here to avoid TypeScript errors.

    return result;
  }

  // ---------------------------------------------------------------------------
  // State seeding
  // ---------------------------------------------------------------------------

  /**
   * Seeds PlanetTerraformingState for any planet that is unlocked but has no state yet.
   * Runs on the first tick for new games (since reset() sets _terraforming to {}).
   */
  private ensurePlanetStateSeeded(year: number): void {
    const terraforming = this.gameState.terraforming();

    for (const planetId of TERRAFORMED_PLANETS) {
      if (terraforming[planetId]) continue;
      if (!this.gameState.isPlanetUnlocked(planetId)) continue;

      const planetData = this.data.getTerraformingPlanet(planetId);
      const phases = planetData.phases.slice().sort((a, b) => a.order - b.order);

      // For Venus: start at opening_decision phase; for Mars: start at first standard phase
      const firstPhase =
        planetId === 'venus'
          ? (planetData.openingDecision ?? phases[0])
          : phases[0];

      if (!firstPhase) continue;

      const effectiveDuration = (firstPhase.baseDurationYears.min + firstPhase.baseDurationYears.max) / 2;

      const initialState: PlanetTerraformingState = {
        planetId,
        currentPhaseId: firstPhase.id,
        phaseStartYear: year,
        effectivePhaseDuration: effectiveDuration,
        activeChoiceIds: [],
        activeBoostIds: [],
        activeAlwaysAvailableIds: [],
        venusOpeningDecision: planetId === 'venus' ? null : null,
        sliderValues: {},
        pendingPhaseEvent: null,
        firedPhaseEventIds: [],
        crossPlanetFlagsSet: [],
        completedPhaseIds: [],
        stateFlags: {},
        dysonShadeInTransit: [],
        asteroidDeliveries: [],
        waterLevelKm3: 0,
      };

      this.gameState.initPlanetTerraforming(planetId, initialState);
    }
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /** Finds the phase that contains a given choice ID. Used for legacy call sites. */
  private findPhaseForChoice(planetId: string, choiceId: string): string | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      if (planetData.openingDecision?.choices.some((c) => c.id === choiceId)) {
        return planetData.openingDecision.id;
      }
      return planetData.phases.find((p) => p.choices.some((c) => c.id === choiceId))?.id ?? null;
    } catch {
      return null;
    }
  }

  private getPhaseData(planetId: string, phaseId: string): TerraformingPhase | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      // Check opening decision phase too
      if (planetData.openingDecision?.id === phaseId) return planetData.openingDecision;
      return planetData.phases.find((p) => p.id === phaseId) ?? null;
    } catch {
      return null;
    }
  }

  private getPreviousPhaseData(planetId: string, currentOrder: number): TerraformingPhase | null {
    try {
      const planetData = this.data.getTerraformingPlanet(planetId as TerraformingPlanetId);
      const phases = planetData.phases.slice().sort((a, b) => a.order - b.order);
      // Find the highest-order completed phase below currentOrder
      return (
        phases
          .filter((p) => p.order < currentOrder)
          .sort((a, b) => b.order - a.order)[0] ?? null
      );
    } catch {
      return null;
    }
  }

  private getPreviousConditionTargets(
    planetId: string,
    phaseData: TerraformingPhase,
    variant: 'default' | 'wild_venus' | 'europa_impact',
  ): PhysicalConditionTargets {
    const prevPhaseData = this.getPreviousPhaseData(planetId, phaseData.order);
    const previousTargets = prevPhaseData
      ? (prevPhaseData.conditionTargets[variant] ?? prevPhaseData.conditionTargets['default'])
      : null;

    if (previousTargets) return previousTargets;

    const planet = this.gameState.planets()[planetId];
    const currentTargets =
      phaseData.conditionTargets[variant] ??
      phaseData.conditionTargets['default'] ?? {
        temperatureCelsius: planet?.temperatureCelsius ?? 0,
        pressureAtm: planet?.atmospherePressure ?? 0,
        oceanCoveragePercent: planet?.waterCoveragePercent ?? 0,
        o2Percent: planet?.oxygenPercent ?? 0,
        co2Percent: 0,
        n2Percent: 0,
        solarDayEarthDays: planet?.solarDayEarthDays ?? 1,
      };

    return {
      temperatureCelsius: planet?.temperatureCelsius ?? currentTargets.temperatureCelsius,
      pressureAtm: planet?.atmospherePressure ?? currentTargets.pressureAtm,
      oceanCoveragePercent: planet?.waterCoveragePercent ?? currentTargets.oceanCoveragePercent,
      o2Percent: planet?.oxygenPercent ?? currentTargets.o2Percent,
      co2Percent: currentTargets.co2Percent,
      n2Percent: currentTargets.n2Percent,
      solarDayEarthDays: planet?.solarDayEarthDays ?? currentTargets.solarDayEarthDays,
    };
  }

  private resolveVariant(
    tf: PlanetTerraformingState,
  ): 'default' | 'wild_venus' | 'europa_impact' {
    if (tf.venusOpeningDecision === 'europa_impact') return 'europa_impact';
    if (tf.venusOpeningDecision === 'wild') return 'wild_venus';
    return 'default';
  }

  private collectAllCrossPlanetFlags(): Set<string> {
    const flags = new Set<string>();
    for (const tf of Object.values(this.gameState.terraforming())) {
      for (const f of tf.crossPlanetFlagsSet) flags.add(f);
    }
    return flags;
  }

  private canAffordCost(cost: TerraformingChoiceDefinition['cost'] | TerraformingBoost['cost']): boolean {
    const resources = this.gameState.mercuryResources();
    const dyson = this.gameState.dysonCoveragePercent();

    if (cost.commonOre && resources.commonOre < cost.commonOre) return false;
    if (cost.rareMetals && resources.rareMetals < cost.rareMetals) return false;
    if (cost.polarVolatiles && resources.polarVolatiles < cost.polarVolatiles) return false;
    if (cost.dysonPercent && dyson < cost.dysonPercent) return false;
    // mercuryComponents is a build-queue abstraction — always allowed if resources allow
    return true;
  }

  private isPhaseActive(tf: PlanetTerraformingState, phaseData: TerraformingPhase): boolean {
    const requiresChoice = phaseData.requiresChoice ?? false;
    if (!requiresChoice) return true;
    return phaseData.choices.some((choice) => tf.activeChoiceIds.includes(choice.id));
  }

  private deductCost(cost: TerraformingChoiceDefinition['cost'] | TerraformingBoost['cost']): void {
    this.gameState.updateMercuryResources({
      commonOre: -(cost.commonOre ?? 0),
      rareMetals: -(cost.rareMetals ?? 0),
      polarVolatiles: -(cost.polarVolatiles ?? 0),
    });
  }
}
