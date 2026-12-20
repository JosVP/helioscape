import { Injectable, inject } from '@angular/core';
import type {
  PlanetUnlockState,
  PlanetEnvironmentPatch,
  PlanetVisualParams,
  PlanetBioState,
  BioPhaseState,
  SerializedGameState,
  PendingFork,
  ResourceStore,
  PlacedBuilding,
  MercuryQueueEntry,
  MercuryComponentDelivery,
  MercuryDestinationId,
  TechEffect,
  ResearchArcLogEntry,
  MercurySlotStatus,
  PlanetTerraformingState,
  PendingPhaseEvent,
  PhysicalConditionTargets,
  PlanetBioComposerState,
  DysonShadeOrder,
  AsteroidDelivery,
  TerraformingActionDelivery,
  GameSpeed,
  JovianExportSourceId,
  JovianMoonDestinationId,
} from '@app/core/models';
import { DataService } from './data.service';
import {
  addCompletedTech,
  addResearchArcFinding,
  completeResearchTrack,
  pauseResearchTrack,
  resumeResearchTrack,
  startResearchTrack,
} from './game-state/research-state.reducer';
import { hasColonizationStateReferences, hasValidColonizationStateReferences }
  from '@app/core/models/colonization-state-references.validation';
import {
  advanceBuildQueue,
  applyComponentToBioState,
  shiftBuildQueue,
  updateBuildingProgress as reduceBuildingProgress,
  updateBuildingStatus as reduceBuildingStatus,
  updateResources,
  unlockStartingZone,
  assignMiner as reduceAssignMiner,
  addMiners,
  unassignMiner as reduceUnassignMiner,
  reassignMiner as reduceReassignMiner,
  setReservation,
  purchaseUpgrade,
  addComponentDelivery,
  removeComponentDelivery,
} from './game-state/mercury-state.reducer';
import {
  completeEuropaImpactMission, progressJovianExportNetwork,
  startEuropaImpactMission,
} from './game-state/jovian-moon-state.reducer';
import {
  unlockSlotsAdjacentToBuilding,
} from './game-state/mercury-state.selectors';
import { createInitialPlanets, createInitialPlanetUnlocks } from './game-state/game-state.factory';
import { hydrateGameState, resetGameState } from './game-state/game-state-hydration';
import { serializeGameState } from './game-state/game-state-serialization';
import { EuropaImpactOrderFacade } from './game-state/europa-impact-order.facade';
import * as terraformingState from './game-state/terraforming-state.reducer';
import * as bioState from './game-state/bio-state.reducer';
import * as planetState from './game-state/planet-state.reducer';
import * as planetUnlock from './game-state/planet-unlock.reducer';
// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

/**
 * Single source of truth for all mutable runtime game state.
 *
 * - Holds private writable signals, exposes public readonly signals.
 * - Provides typed mutation methods; no other service mutates state directly.
 * - System services react to state via effect() and call mutation methods here.
 */
@Injectable({ providedIn: 'root' })
export class GameStateService extends EuropaImpactOrderFacade {
  constructor() {
    super(inject(DataService));
  }

  // -------------------------------------------------------------------------
  // Core time / speed mutations
  // -------------------------------------------------------------------------

  advanceYear(): void {
    this._gameYear.update((y) => y + 1);
  }

  recordSimulationClock(monthProgress: number, pendingMonths: number): void {
    this._simulationMonthProgress.set(monthProgress);
    this._pendingSimulationMonths.set(pendingMonths);
  }

  advanceSimulationMonth(): void {
    if (this._pendingSimulationMonths() <= 0) return;
    this._pendingSimulationMonths.update((pending) => pending - 1);
    const month = this._simulationMonthOfYear();
    if (month === 11) {
      this._simulationMonthOfYear.set(0);
      this.advanceYear();
      return;
    }
    this._simulationMonthOfYear.set(month + 1);
  }

  setSpeed(speed: GameSpeed): void {
    this._gameSpeed.set(speed);
  }

  togglePause(): void {
    this._isPaused.update((p) => !p);
  }

  setPaused(paused: boolean): void {
    this._isPaused.set(paused);
  }

  setInteractionLocked(locked: boolean): void {
    this._interactionLocked.set(locked);
  }

  // -------------------------------------------------------------------------
  // Tech & research mutations
  // -------------------------------------------------------------------------

  /** Adds techId to completedTechs (idempotent). */
  unlockTech(techId: string): void {
    this._completedTechs.update((techs) => addCompletedTech(techs, techId));
  }

  /** Starts a new research node. `startYear` is the current game year. */
  startResearch(trackId: string, planetId: string, startYear: number, slotId: string | null = null): void {
    this._activeResearch.update((tracks) =>
      startResearchTrack(tracks, trackId, planetId, startYear, slotId));
  }

  /**
   * Pauses a running research track.
   * Snapshots elapsed years so progress is not lost; resets startYear to now.
   */
  pauseResearch(trackId: string): void {
    this._activeResearch.update((tracks) => pauseResearchTrack(tracks, trackId, this._gameYear()));
  }

  /** Resumes a paused research track from the current year. */
  resumeResearch(trackId: string, slotId: string | null = null): void {
    this._activeResearch.update((tracks) =>
      resumeResearchTrack(tracks, trackId, this._gameYear(), slotId));
  }

  /** Removes the track from active research and adds its id to completedTechs. */
  completeResearch(trackId: string, completedYear: number = this._gameYear()): void {
    const state = completeResearchTrack(this._activeResearch(), this._completedTechs(),
      this._completedResearchYears(), trackId, completedYear);
    this._activeResearch.set(state.active);
    this._completedTechs.set(state.completed);
    this._completedResearchYears.set(state.completedYears);
  }

  addArcFinding(entry: ResearchArcLogEntry): void {
    this._arcLog.update((log) => addResearchArcFinding(log, entry));
  }

  // -------------------------------------------------------------------------
  // Fork mutations
  // -------------------------------------------------------------------------

  setPendingFork(fork: PendingFork | null): void {
    this._pendingFork.set(fork);
  }

  /**
   * Validates that the techId/choiceId pair is known, then clears the pending fork.
   *
   * NOTE: Effect processing (tag, choice effects, unlockTech) is owned by
   * TechTreeService.completeForkChoice() — this method is a pure state-clear.
   * TechTreeService calls this AFTER applying all effects so that the pendingFork
   * gate in canUnlock() is still active while effects are being processed.
   */
  completeFork(techId: string, choiceId: string): void {
    const techNode = this.data.getTechNode(techId);
    if (!techNode) return;

    const forkEffect = techNode.effects.find(
      (e): e is Extract<TechEffect, { type: 'present_fork' }> => e.type === 'present_fork'
    );
    if (!forkEffect?.choices.find((c) => c.id === choiceId)) return;

    this._pendingFork.set(null);
  }

  // -------------------------------------------------------------------------
  // Planet unlock mutations
  // -------------------------------------------------------------------------

  getPlanetUnlockState(planetId: string): PlanetUnlockState | null {
    return this._planetUnlocks()[planetId] ?? null;
  }

  isPlanetUnlocked(planetId: string): boolean {
    return this._planetUnlocks()[planetId]?.status === 'unlocked';
  }

  isPlanetInTransit(planetId: string): boolean {
    return this._planetUnlocks()[planetId]?.status === 'in_transit';
  }

  getPlanetArrivalYear(planetId: string): number | null {
    return this._planetUnlocks()[planetId]?.arrivalYear ?? null;
  }

  commitPlanetMission(
    planetId: string,
    missionId: string,
    transitStartYear: number,
    arrivalYear: number
  ): void {
    this._planetUnlocks.update((states) =>
      planetUnlock.commitMission(states, planetId, missionId, transitStartYear, arrivalYear));
  }

  unlockPlanet(planetId: string, unlockedYear: number): void {
    this._planetUnlocks.update((states) => planetUnlock.unlockPlanet(states, planetId, unlockedYear));
  }

  markPlanetUnlockFlagFired(planetId: string, flagOrEventId: string): void {
    this._planetUnlocks.update((states) =>
      planetUnlock.addFiredUnlockFlag(states, planetId, flagOrEventId));
  }

  // -------------------------------------------------------------------------
  // Terraforming mutations
  // -------------------------------------------------------------------------

  applyTerraformingChoice(planetId: string, choiceId: string, permanent: boolean, appliedYear = this._gameYear()): void {
    this._planets.update((planets) =>
      planetState.applyChoice(planets, planetId, choiceId, permanent, appliedYear));
  }

  updatePlanetVisualParams(planetId: string, params: Partial<PlanetVisualParams>): void {
    this._planets.update((planets) => planetState.updateVisuals(planets, planetId, params));
  }

  /** Applies atmosphere deltas from one year of active choices. Pressure is clamped >= 0. */
  updatePlanetAtmosphere(planetId: string, pressureDelta: number, tempDelta: number): void {
    this._planets.update((planets) =>
      planetState.updateAtmosphere(planets, planetId, pressureDelta, tempDelta));
  }

  /** Directly sets terraforming progress [0–1]. Use to avoid float drift from incremental updates. */
  setTerraformingProgress(planetId: string, progress: number): void {
    this._planets.update((planets) => planetState.setProgress(planets, planetId, progress));
  }

  /** Increments terraformingPhase by 1 and resets progress to 0. */
  advanceTerraformingPhase(planetId: string): void {
    this._planets.update((planets) => planetState.advancePhase(planets, planetId));
  }

  /** Extends lockedOutChoices with new IDs (deduplicates). */
  lockOutTerraformingChoices(planetId: string, choiceIds: string[]): void {
    this._planets.update((planets) => planetState.lockChoices(planets, planetId, choiceIds));
  }

  /** Sets the visual transition window. Call on phase advance: startYear=now, endYear=now+N. */
  setTerraformTransitionYears(planetId: string, startYear: number, endYear: number): void {
    this._planets.update((planets) => planetState.setTransition(planets, planetId, startYear, endYear));
  }

  /** Sets Mars radiation clear year (0 = no active hazard). */
  setMarsRadiationClearYear(planetId: string, year: number): void {
    this._planets.update((planets) => planetState.setRadiationYear(planets, planetId, year));
  }

  /** Applies an explicit patch to canonical planetary environment data. */
  updatePlanetEnvironment(planetId: string, patch: PlanetEnvironmentPatch): void {
    this._planets.update((planets) => planetState.updateEnvironment(planets, planetId, patch));
  }

  // -------------------------------------------------------------------------
  // Europa state mutations
  // -------------------------------------------------------------------------

  /**
   * Authorises a Europa impact mission with the given arrival year.
   * Called by TerraformingService when the Venus Opening Decision is committed to the impact path.
   */
  authoriseEuropa(impactYear: number): void {
    this._europaState.update((state) => ({
      ...state,
      missionAuthorised: true,
      impactYear,
      impacted: false,
    }));
  }

  setEuropaSolarDayResult(solarDay: number, oceanCoverage: number): void {
    this._europaState.update((e) => ({ ...e, venusSolarDayResult: solarDay,
      venusOceanCoverageResult: oceanCoverage }));
  }

  /** Marks the Europa impact as having occurred. Called by TerraformingService. */
  setEuropaImpacted(): void {
    this._europaState.update((e) => ({ ...e, impacted: true }));
  }

  // -------------------------------------------------------------------------
  // Terraforming engine mutations (Block 22-1+)
  // -------------------------------------------------------------------------

  /** Initialises per-planet terraforming state. Called by TerraformingService on new game. */
  initPlanetTerraforming(planetId: string, state: PlanetTerraformingState): void {
    this._terraforming.update((tf) => ({ ...tf, [planetId]: state }));
  }

  /** Updates the current phase ID, start year, and effective duration for a planet. */
  setTerraformingPhase(
    planetId: string,
    phaseId: string,
    startYear: number,
    duration: number,
    startConditions?: PhysicalConditionTargets,
  ): void {
    this._terraforming.update((state) =>
      terraformingState.setPhase(state, planetId, phaseId, startYear, duration, startConditions));
  }

  /** Adds a choice ID to the active list for a planet (idempotent). */
  addTerraformingChoiceNew(planetId: string, choiceId: string): void {
    this._terraforming.update((state) => terraformingState.addChoice(state, planetId, choiceId));
  }

  /** Adds a boost ID to the active list for a planet (idempotent). */
  addTerraformingBoostNew(planetId: string, boostId: string): void {
    this._terraforming.update((state) => terraformingState.addBoost(state, planetId, boostId));
  }

  /** Adds an always-available option ID to the active list for a planet (idempotent). */
  addAlwaysAvailableOption(planetId: string, optionId: string): void {
    this._terraforming.update((state) => terraformingState.addAlwaysOption(state, planetId, optionId));
  }

  queueTerraformingActionDelivery(planetId: string, delivery: TerraformingActionDelivery): void {
    this._terraforming.update((state) =>
      terraformingState.queueActionDelivery(state, planetId, delivery));
  }

  removeTerraformingActionDelivery(planetId: string, delivery: TerraformingActionDelivery): void {
    this._terraforming.update((state) =>
      terraformingState.removeActionDelivery(state, planetId, delivery));
  }

  /** Sets the Venus Opening Decision. Only meaningful for Venus. */
  setVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    this._terraforming.update((state) => terraformingState.setOpeningDecision(state, decision));
  }

  /** Updates a slider value for a planet (extraction rate, shade allocation, etc.). */
  setTerraformingSlider(planetId: string, sliderId: string, value: number): void {
    this._terraforming.update((state) => terraformingState.setSlider(state, planetId, sliderId, value));
  }

  /** Sets or clears the pending phase event for a planet. */
  setPendingPhaseEvent(planetId: string, event: PendingPhaseEvent | null): void {
    this._terraforming.update((state) => terraformingState.setPhaseEvent(state, planetId, event));
  }

  /** Records a player response to the pending phase event. */
  resolvePhaseEventNew(planetId: string, responseId: string): void {
    this._terraforming.update((state) => terraformingState.resolvePhaseEvent(state, planetId, responseId));
    this.setPendingPhaseEvent(planetId, null);
  }

  /** Adds a cross-planet flag set by this planet's choices or phases (idempotent). */
  setCrossPlanetFlag(planetId: string, flag: string): void {
    this._terraforming.update((state) => terraformingState.addCrossPlanetFlag(state, planetId, flag));
  }

  /** Marks a phase as completed for a planet (idempotent). */
  markTerraformingPhaseComplete(planetId: string, phaseId: string, completedYear = this._gameYear()): void {
    this._terraforming.update((state) => terraformingState.completePhase(state, planetId, phaseId, completedYear));
  }

  /** Adds an event ID to the fired-events list to prevent re-rolling. */
  addFiredPhaseEventId(planetId: string, eventId: string): void {
    this._terraforming.update((state) => terraformingState.addFiredEvent(state, planetId, eventId));
  }

  /** Sets an arbitrary state flag keyed by string (from event response stateEffect). */
  setTerraformingStateFlag(planetId: string, key: string, value: unknown): void {
    this._terraforming.update((state) => terraformingState.setStateFlag(state, planetId, key, value));
  }

  /** Updates the effective phase duration in-place (after a choice/boost changes it). */
  updateTerraformingEffectiveDuration(planetId: string, duration: number): void {
    this._terraforming.update((state) =>
      terraformingState.setEffectiveDuration(state, planetId, duration));
  }

  // -------------------------------------------------------------------------
  // Mercury / Dyson mutations
  // -------------------------------------------------------------------------

  /**
   * Applies a resource delta to the Mercury inventory.
   * Pass positive values to add, negative values to consume.
   */
  updateMercuryResources(delta: Partial<ResourceStore>): void {
    const available = this.mercuryAvailableResources();
    if ((['commonOre', 'rareMetals', 'polarVolatiles'] as const).some(key =>
      (delta[key] ?? 0) < -available[key])) return;
    const hasDebit = (['commonOre', 'rareMetals', 'polarVolatiles'] as const)
      .some(key => (delta[key] ?? 0) < 0);
    if (!hasDebit && (['commonOre', 'rareMetals', 'polarVolatiles'] as const)
      .some(key => (delta[key] ?? 0) > 0)) {
      const credit: ResourceStore = {
        commonOre: delta.commonOre ?? 0,
        rareMetals: delta.rareMetals ?? 0,
        polarVolatiles: delta.polarVolatiles ?? 0,
      };
      this.creditMercuryResources(credit);
      return;
    }
    this._mercuryResources.update((resources) => updateResources(resources, delta));
    const purchase: ResourceStore = {
      commonOre: Math.max(0, -(delta.commonOre ?? 0)),
      rareMetals: Math.max(0, -(delta.rareMetals ?? 0)),
      polarVolatiles: Math.max(0, -(delta.polarVolatiles ?? 0)),
    };
    if (purchase.commonOre > 0 || purchase.rareMetals > 0 || purchase.polarVolatiles > 0) {
      this.recordAnnualMercurySink(this.gameYear(), 'oneTimePurchases', purchase);
    }
  }

  /** Updates the status of a building instance by its unique id. */
  updateBuildingStatus(buildingId: string, status: 'building' | 'operational', commissionedYear = this._gameYear()): void {
    this._mercuryBuildings.update((buildings) =>
      reduceBuildingStatus(buildings, buildingId, status, commissionedYear));
    if (status === 'operational') {
      const building = this._mercuryBuildings().find((b) => b.id === buildingId);
      if (building) {
        this._unlockAdjacentSlots(building);
      }
    }
  }

  /** Updates the build progress (years) of a building instance by its unique id. */
  updateBuildingProgress(id: string, progress: number): void {
    this._mercuryBuildings.update((buildings) => reduceBuildingProgress(buildings, id, progress));
  }

  // -------------------------------------------------------------------------
  // Mercury orbital component queue mutations
  // -------------------------------------------------------------------------

  /** Appends an orbital component entry to the Mercury build queue. */
  enqueueMercuryComponent(entry: MercuryQueueEntry): void {
    this._mercuryBuildQueue.update((q) => [...q, entry]);
  }

  /** Advances the first queue entry by the current shared factory work rate. */
  advanceMercuryBuildProgress(): void {
    this._mercuryBuildQueue.update(queue =>
      advanceBuildQueue(queue, this.mercuryFabricationSpeedMultiplier()));
  }

  /**
   * Removes the first entry from the Mercury build queue (the completed build).
   * Returns the removed entry, or undefined if the queue is empty.
   */
  shiftMercuryBuildQueue(): MercuryQueueEntry | undefined {
    const result = shiftBuildQueue(this._mercuryBuildQueue());
    this._mercuryBuildQueue.set(result.queue);
    return result.shifted;
  }

  addMercuryComponentDelivery(delivery: MercuryComponentDelivery): void {
    this._mercuryComponentDeliveries.update((deliveries) => addComponentDelivery(deliveries, delivery));
  }

  removeMercuryComponentDelivery(deliveryId: string): void {
    this._mercuryComponentDeliveries.update((deliveries) =>
      removeComponentDelivery(deliveries, deliveryId));
  }

  startEuropaImpactMission(departureYear: number, arrivalYear: number): void {
    this._europaImpactMission.update((mission) =>
      startEuropaImpactMission(mission, departureYear, arrivalYear));
  }

  completeDueEuropaImpactMission(year: number): void {
    this._europaImpactMission.update((mission) => completeEuropaImpactMission(mission, year));
  }

  progressJovianExportNetwork(
    source: JovianExportSourceId,
    deliveredWater: number,
    deliveryProgress: number,
  ): void {
    this._jovianExportNetworks.update((networks) => progressJovianExportNetwork(
      networks, source, deliveredWater, deliveryProgress));
  }

  activateVenusNitrogenExport(year: number): void {
    if (this._venusNitrogenExportActivationYear() !== null) return;
    this._venusNitrogenExportActivationYear.set(year);
  }

  applyJovianExportDelivery(planetId: JovianMoonDestinationId, waterVolume: number): void {
    this._terraforming.update((state) => terraformingState.applyWaterDelivery(
      state, planetId, waterVolume));
  }

  /**
   * Applies a completed orbital component's arrival effect to a planet's PlanetBioState.
   * Silent no-op for an unknown planetId or unrecognised componentId.
   */
  applyComponentArrival(planetId: string, componentId: string): void {
    this._bioPhases.update((phases) => applyComponentToBioState(phases, planetId, componentId));
  }

  setDysonState(panelCount: number, coveragePercent: number, energyWatts: number,
    panelsAwaitingLaunch: number): void {
    this._dysonPanelCount.set(panelCount);
    this._dysonCoveragePercent.set(coveragePercent);
    this._dysonEnergyWatts.set(energyWatts);
    this._dysonPanelsAwaitingLaunch.set(panelsAwaitingLaunch);
  }

  setDysonPanelTier(tier: 'basic' | 'mid' | 'hardened'): void {
    this._dysonPanelTier.set(tier);
  }

  // -------------------------------------------------------------------------
  // Kardashev / milestone mutations
  // -------------------------------------------------------------------------

  setKardashevLevel(level: number): void {
    this._kardashevLevel.set(level);
  }

  /** Marks a milestone complete (idempotent). */
  completeMilestone(milestoneId: string): void {
    this._completedMilestones.update((m) => (m.includes(milestoneId) ? m : [...m, milestoneId]));
  }

  // -------------------------------------------------------------------------
  // Colonist / Earth mutations
  // -------------------------------------------------------------------------

  incrementNaturalist(): void {
    this._naturalistCount.update((n) => n + 1);
  }

  incrementArchitect(): void {
    this._architectCount.update((n) => n + 1);
  }

  setColonistBonus(bonus: 'denseLiving' | 'openEnvironment', value: boolean): void {
    this._colonistBonuses.update((b) => ({ ...b, [bonus]: value }));
  }

  setEarthFlag(flag: string, value: boolean): void {
    this._earthFlags.update((flags) => ({ ...flags, [flag]: value }));
  }

  // -------------------------------------------------------------------------
  // Bio-phase mutations
  // -------------------------------------------------------------------------

  updateBioPhase(planetId: string, phaseIndex: number, update: Partial<BioPhaseState>): void {
    this._bioPhases.update((phases) => bioState.updateBioPhase(phases, planetId, phaseIndex, update));
  }

  /**
   * Replaces the entire bio-phases map.
   * Used by BioPhaseService.initNewGame() to seed a fresh campaign.
   * hydrate() already writes _bioPhases directly — this is the equivalent
   * public method for new-game initialisation.
   */
  setBioPhases(phases: Record<string, PlanetBioState>): void {
    this._bioPhases.set(phases);
  }

  /** Adds requestId to a planet's requestsSent list (idempotent). */
  addBioRequest(planetId: string, requestId: string): void {
    this._bioPhases.update((phases) => bioState.addBioRequest(phases, planetId, requestId));
  }

  // -------------------------------------------------------------------------
  // Bio Composer mutations (Block 22-5)
  // -------------------------------------------------------------------------

  /** Seeds initial composer state for all bio planets. Called by BioPhaseService.initNewGame(). */
  setBioComposer(state: Record<string, PlanetBioComposerState>): void {
    this._bioComposer.set(state);
  }

  /** Assigns an organism to a slot. No-op if slot or composer state not found. */
  assignOrganismToSlot(planetId: string, slotId: string, organismId: string): void {
    this._bioComposer.update((state) => bioState.assignOrganism(state, planetId, slotId, organismId));
  }

  /** Commits the composition for a planet. Starts progress tracking from the given year. */
  commitBioComposition(planetId: string, startYear: number): void {
    this._bioComposer.update((state) => bioState.commitComposition(state, planetId, startYear));
  }

  /** Updates progress fraction and fired milestones for a committed composer. */
  updateBioComposerProgress(
    planetId: string,
    progressFraction: number,
    firedMilestoneIds: string[],
  ): void {
    this._bioComposer.update((state) =>
      bioState.updateCompositionProgress(state, planetId, progressFraction, firedMilestoneIds));
  }

  // -------------------------------------------------------------------------
  // Mercury RTS mutations (Block 9.6)
  // -------------------------------------------------------------------------

  /**
   * Sets the active starting zone and marks all slots belonging to that zone as 'available'.
   * Slots in seedSlots and those whose col/row falls inside seedArea are unlocked.
   */
  selectMercuryZone(zoneId: string): void {
    this._mercurySelectedZone.set(zoneId);
    const zone = this.data.getMercuryStartingZone(zoneId);
    if (!zone) return;

    const slots = this.data.getMercuryMapData()?.slots ?? [];
    this._mercurySlotStates.update((states) => unlockStartingZone(states, zone, slots));
  }

  /** Moves one miner from the pool to the given slot. No-op if pool is empty. */
  assignMiner(slotId: string): void {
    this._mercuryMiners.update((miners) => reduceAssignMiner(miners, slotId));
  }

  /** Adds miners to the available pool. No-op for non-positive counts. */
  addMinerToPool(count = 1): void {
    this._mercuryMiners.update((miners) => addMiners(miners, count));
  }

  /** Returns one miner from the given slot to the pool. No-op if slot has no miners. */
  unassignMiner(slotId: string): void {
    this._mercuryMiners.update((miners) => reduceUnassignMiner(miners, slotId));
  }

  /** Moves one miner directly from one slot to another. No-op if source has no miners. */
  reassignMiner(fromSlotId: string, toSlotId: string): void {
    this._mercuryMiners.update((miners) => reduceReassignMiner(miners, fromSlotId, toSlotId));
  }

  /** Sets a resource reservation amount (clamped ≥ 0). */
  setResourceReservation(resource: keyof ResourceStore, amount: number): void {
    const transportReserved = this._colonization().earthSettlerPool.allocations
      .reduce((sum, item) => sum + item.reservedCost[resource], 0);
    const totals = { ...this._mercuryResources(),
      [resource]: Math.max(0, this._mercuryResources()[resource] - transportReserved) };
    this._resourceReservations.update((reservations) =>
      setReservation(reservations, totals, resource, amount));
  }

  purchaseMercuryUpgrade(upgradeId: string): void {
    this._mercuryPurchasedUpgrades.update((upgrades) => purchaseUpgrade(upgrades, upgradeId));
  }

  setMercuryStartingBuildStep(step: number): void {
    this._mercuryStartingBuildStep.set(Math.max(0, step));
  }

  completeMercuryStartingBuild(): void {
    this._mercuryStartingBuildComplete.set(true);
    this._mercuryStartingBuildStep.set(0);
  }

  /** Directly sets a slot's status. */
  setMercurySlotState(slotId: string, status: MercurySlotStatus): void {
    this._mercurySlotStates.update((s) => ({ ...s, [slotId]: status }));
  }

  // -------------------------------------------------------------------------
  // Save / load / reset
  // -------------------------------------------------------------------------

  setCurrentSaveSlot(slot: number): void {
    this._currentSaveSlot.set(slot);
  }

  setMercurySelectedDestination(destinationId: MercuryDestinationId | null): void {
    this._mercurySelectedDestination.set(destinationId);
  }

  /**
   * Resets all signals to new-game defaults.
   * currentSaveSlot is intentionally NOT reset — it persists across new games.
   */
  reset(): void {
    const planets = this.data.getAllPlanets();
    resetGameState(this.stateSignals, createInitialPlanets(planets), createInitialPlanetUnlocks(planets),
      this.createInitialColonizationState());
  }

  ensureInitialised(): void {
    if (Object.keys(this._planetUnlocks()).length > 0) return;
    this.reset();
  }

  /** Restores all signals from a loaded save file. */
  hydrate(state: SerializedGameState): void {
    if (hasColonizationStateReferences(state.colonization) &&
        !hasValidColonizationStateReferences(state.colonization, {
          planets: this.data.getAllColonizationPlanets(),
          contracts: this.data.getColonizationContractDefinitions(),
        })) {
      throw new Error('Cannot hydrate colonization state with unknown current catalog references.');
    }
    hydrateGameState(this.stateSignals, state);
  }

  /** Snapshots all signal values into a serialisable plain object. */
  serialise(): SerializedGameState {
    return serializeGameState(this.stateSignals);
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  /**
   * Builds the initial PlanetState record from DataService static data.
   * Called by reset() — DataService.loadAll() must have completed before this is called.
   */
  private _unlockAdjacentSlots(building: PlacedBuilding): void {
    this._mercurySlotStates.update((states) => unlockSlotsAdjacentToBuilding(states, building, this.data));
  }

  // -------------------------------------------------------------------------
  // Dyson Shade and Asteroid Water transit mutations (Block 26-4)
  // -------------------------------------------------------------------------

  /** Appends a Dyson shade order to the in-transit queue for Venus. */
  queueDysonShadeOrder(order: DysonShadeOrder): void {
    this._terraforming.update((state) => terraformingState.queueShade(state, order));
  }

  /**
   * Increases the dysonShadeAllocation slider value for Venus by panelCount.
   * Uses the existing sliderValues map with key 'dyson_shade'.
   */
  applyDysonShadeArrival(planetId: string, panelCount: number): void {
    this._terraforming.update((state) => terraformingState.applyShade(state, planetId, panelCount));
  }

  /** Removes all arrived Dyson shade orders (those with arrivalYear <= year). */
  removeDysonShadeArrivals(planetId: string, arrivedYear: number): void {
    this._terraforming.update((state) => terraformingState.removeShades(state, planetId, arrivedYear));
  }

  /** Appends an asteroid water delivery to the in-transit queue for a planet. */
  queueAsteroidDelivery(planetId: string, delivery: AsteroidDelivery): void {
    this._terraforming.update((state) => terraformingState.queueAsteroid(state, planetId, delivery));
  }

  /** Increases the waterLevelKm3 for a planet. */
  applyAsteroidArrival(planetId: string, waterVolume: number): void {
    this._terraforming.update((state) => terraformingState.applyAsteroid(state, planetId, waterVolume));
  }

  /** Removes all arrived asteroid deliveries (those with arrivalYear <= year). */
  removeAsteroidArrivals(planetId: string, arrivedYear: number): void {
    this._terraforming.update((state) => terraformingState.removeAsteroids(state, planetId, arrivedYear));
  }
}
