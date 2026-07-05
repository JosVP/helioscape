import { Injectable, inject, computed, signal } from '@angular/core';
import type { Signal } from '@angular/core';
import type {
  PlanetState,
  PlanetUnlockState,
  PlanetVisualParams,
  PlanetBioState,
  BioPhaseState,
  SerializedGameState,
  PendingFork,
  ResourceStore,
  PlacedBuilding,
  MercuryQueueEntry,
  EuropaState,
  ActiveResearchTrack,
  TechEffect,
  ResearchArcLogEntry,
  ResearchSlot,
  CultureEventEntry,
  CultureEventHistoryEntry,
  MercuryMinerState,
  MercurySlotStatus,
  PlanetTerraformingState,
  PendingPhaseEvent,
  PlanetBioComposerState,
  CompositionSlot,
  DysonShadeOrder,
  AsteroidDelivery,
} from '@app/core/models';
import { DataService } from './data.service';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The game year when a new campaign begins. */
const INITIAL_YEAR = 2033;

/** Default colony population threshold when a planet has no data override. */
const DEFAULT_COLONY_RESEARCH_SLOT_POPULATION_THRESHOLD = 50_000;

/** Initial Mercury resource store. */
const INITIAL_RESOURCES: Readonly<ResourceStore> = {
  commonOre: 0,
  rareMetals: 0,
  polarVolatiles: 0,
};

/** Initial Mercury miner state. */
const INITIAL_MINERS: Readonly<MercuryMinerState> = { poolCount: 3, assignments: {} };

/** Initial resource reservations (all zero). */
const INITIAL_RESERVATIONS: Readonly<ResourceStore> = {
  commonOre: 0,
  rareMetals: 0,
  polarVolatiles: 0,
};

/** Initial Europa mission state. */
const INITIAL_EUROPA: Readonly<EuropaState> = {
  missionAuthorised: false,
  impactYear: 0,
  impacted: false,
  lifeConfirmed: false,
  venusSolarDayResult: 0,
};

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
export class GameStateService {
  private readonly data = inject(DataService);

  // -------------------------------------------------------------------------
  // Private writable signals
  // -------------------------------------------------------------------------

  private readonly _gameYear = signal<number>(INITIAL_YEAR);
  private readonly _gameSpeed = signal<1 | 4>(1);
  private readonly _isPaused = signal<boolean>(false);
  private readonly _interactionLocked = signal<boolean>(false);
  private readonly _isFirstPlaythrough = signal<boolean>(true);
  private readonly _currentSaveSlot = signal<number>(0);

  private readonly _planets = signal<Record<string, PlanetState>>({});
  private readonly _completedTechs = signal<string[]>([]);
  private readonly _completedResearchYears = signal<Record<string, number>>({});
  private readonly _activeResearch = signal<ActiveResearchTrack[]>([]);
  private readonly _arcLog = signal<Record<string, ResearchArcLogEntry[]>>({});
  private readonly _pendingFork = signal<PendingFork | null>(null);
  private readonly _planetUnlocks = signal<Record<string, PlanetUnlockState>>({});

  private readonly _mercuryResources = signal<ResourceStore>({ ...INITIAL_RESOURCES });
  private readonly _mercuryBuildings = signal<PlacedBuilding[]>([]);
  private readonly _mercuryBuildQueue = signal<MercuryQueueEntry[]>([]);

  private readonly _dysonPanelCount = signal<number>(0);
  // NOTE: No public setter for dysonPanelTier — updated via hydrate() and a future
  // DysonService upgrade method. Exposed readonly for consumers that need to render it.
  private readonly _dysonPanelTier = signal<'basic' | 'mid' | 'hardened'>('basic');
  private readonly _dysonCoveragePercent = signal<number>(0);
  private readonly _dysonEnergyWatts = signal<number>(0);

  private readonly _kardashevLevel = signal<number>(0);
  private readonly _completedMilestones = signal<string[]>([]);

  private readonly _naturalistCount = signal<number>(0);
  private readonly _architectCount = signal<number>(0);
  private readonly _colonistBonuses = signal<{ denseLiving: boolean; openEnvironment: boolean }>({
    denseLiving: false,
    openEnvironment: false,
  });
  private readonly _earthFlags = signal<Record<string, boolean>>({});

  private readonly _cultureEventQueue = signal<CultureEventEntry[]>([]);
  private readonly _cultureEventHistory = signal<CultureEventHistoryEntry[]>([]);

  private readonly _bioPhases = signal<Record<string, PlanetBioState>>({});
  private readonly _bioComposer = signal<Record<string, PlanetBioComposerState>>({});
  private readonly _europaState = signal<EuropaState>({ ...INITIAL_EUROPA });

  // Terraforming engine (Block 22-1+)
  private readonly _terraforming = signal<Record<string, PlanetTerraformingState>>({});

  // Mercury RTS (Block 9.6)
  private readonly _mercurySelectedZone = signal<string | null>(null);
  private readonly _mercuryMiners = signal<MercuryMinerState>({ ...INITIAL_MINERS, assignments: {} });
  private readonly _mercurySlotStates = signal<Record<string, MercurySlotStatus>>({});
  private readonly _resourceReservations = signal<ResourceStore>({ ...INITIAL_RESERVATIONS });
  private readonly _mercuryPurchasedUpgrades = signal<string[]>([]);
  private readonly _mercuryOverdriveTier = signal<0 | 1 | 2>(0);
  private readonly _mercuryStartingBuildStep = signal<number>(0);
  private readonly _mercuryStartingBuildComplete = signal<boolean>(false);

  // -------------------------------------------------------------------------
  // Public readonly signals
  // -------------------------------------------------------------------------

  readonly gameYear: Signal<number> = this._gameYear.asReadonly();
  readonly gameSpeed: Signal<1 | 4> = this._gameSpeed.asReadonly();
  readonly isPaused: Signal<boolean> = this._isPaused.asReadonly();
  readonly isFirstPlaythrough: Signal<boolean> = this._isFirstPlaythrough.asReadonly();
  readonly currentSaveSlot: Signal<number> = this._currentSaveSlot.asReadonly();

  readonly planets: Signal<Record<string, PlanetState>> = this._planets.asReadonly();
  readonly completedTechs: Signal<string[]> = this._completedTechs.asReadonly();
  readonly completedResearchYears: Signal<Record<string, number>> =
    this._completedResearchYears.asReadonly();
  readonly activeResearch: Signal<ActiveResearchTrack[]> = this._activeResearch.asReadonly();
  readonly arcLog: Signal<Record<string, ResearchArcLogEntry[]>> = this._arcLog.asReadonly();
  readonly pendingFork: Signal<PendingFork | null> = this._pendingFork.asReadonly();
  readonly planetUnlocks: Signal<Record<string, PlanetUnlockState>> = this._planetUnlocks.asReadonly();

  readonly mercuryResources: Signal<ResourceStore> = this._mercuryResources.asReadonly();
  readonly mercuryBuildings: Signal<PlacedBuilding[]> = this._mercuryBuildings.asReadonly();
  readonly mercuryBuildQueue: Signal<MercuryQueueEntry[]> = this._mercuryBuildQueue.asReadonly();

  readonly dysonPanelCount: Signal<number> = this._dysonPanelCount.asReadonly();
  readonly dysonPanelTier: Signal<'basic' | 'mid' | 'hardened'> = this._dysonPanelTier.asReadonly();
  readonly dysonCoveragePercent: Signal<number> = this._dysonCoveragePercent.asReadonly();
  readonly dysonEnergyWatts: Signal<number> = this._dysonEnergyWatts.asReadonly();

  readonly kardashevLevel: Signal<number> = this._kardashevLevel.asReadonly();
  readonly completedMilestones: Signal<string[]> = this._completedMilestones.asReadonly();

  readonly naturalistCount: Signal<number> = this._naturalistCount.asReadonly();
  readonly architectCount: Signal<number> = this._architectCount.asReadonly();
  readonly colonistBonuses: Signal<{ denseLiving: boolean; openEnvironment: boolean }> =
    this._colonistBonuses.asReadonly();
  readonly earthFlags: Signal<Record<string, boolean>> = this._earthFlags.asReadonly();

  readonly cultureEventQueue: Signal<CultureEventEntry[]> = this._cultureEventQueue.asReadonly();
  readonly cultureEventHistory: Signal<CultureEventHistoryEntry[]> =
    this._cultureEventHistory.asReadonly();

  readonly bioPhases: Signal<Record<string, PlanetBioState>> = this._bioPhases.asReadonly();
  /** Bio Ecosystem Composer state (Block 22-5). Defaults to {} for old saves. */
  readonly bioComposer: Signal<Record<string, PlanetBioComposerState>> = this._bioComposer.asReadonly();
  readonly europaState: Signal<EuropaState> = this._europaState.asReadonly();

  // Terraforming engine (Block 22-1+)
  readonly terraforming: Signal<Record<string, PlanetTerraformingState>> =
    this._terraforming.asReadonly();

  // Mercury RTS (Block 9.6)
  readonly mercurySelectedZone: Signal<string | null> = this._mercurySelectedZone.asReadonly();
  readonly mercuryMiners: Signal<MercuryMinerState> = this._mercuryMiners.asReadonly();
  readonly mercurySlotStates: Signal<Record<string, MercurySlotStatus>> = this._mercurySlotStates.asReadonly();
  readonly resourceReservations: Signal<ResourceStore> = this._resourceReservations.asReadonly();
  readonly mercuryPurchasedUpgrades: Signal<string[]> = this._mercuryPurchasedUpgrades.asReadonly();
  readonly mercuryOverdriveTier: Signal<0 | 1 | 2> = this._mercuryOverdriveTier.asReadonly();
  readonly mercuryStartingBuildStep: Signal<number> = this._mercuryStartingBuildStep.asReadonly();
  readonly mercuryStartingBuildComplete: Signal<boolean> = this._mercuryStartingBuildComplete.asReadonly();

  // -------------------------------------------------------------------------
  // Computed signals
  // -------------------------------------------------------------------------

  readonly visibleResearchSlots = computed<ResearchSlot[]>(() => {
    const planets = this._planets();
    const slots: ResearchSlot[] = [
      { id: 'earth_core_1', displayName: 'Earth Research I', planetId: 'earth', kind: 'default' },
      { id: 'earth_core_2', displayName: 'Earth Research II', planetId: 'earth', kind: 'default' },
    ];

    for (const planetId of ['mars', 'venus']) {
      const planet = planets[planetId];
      const threshold =
        this.data.getPlanet(planetId).researchSlotPopulationThreshold ??
        DEFAULT_COLONY_RESEARCH_SLOT_POPULATION_THRESHOLD;
      if (planet && planet.population >= threshold) {
        slots.push({
          id: `${planetId}_colony`,
          displayName: `${this.data.getPlanet(planetId).displayName} Research`,
          planetId,
          kind: 'colony',
          populationThreshold: threshold,
        });
      }
    }

    return slots;
  });

  readonly occupiedResearchSlotIds = computed<Set<string>>(() => {
    const occupied = new Set<string>();
    const active = this._activeResearch().filter((track) => !track.isPaused);
    const hasCollaborative = active.some((track) => track.slotId === 'collaborative');
    if (hasCollaborative) {
      for (const slot of this.visibleResearchSlots()) {
        occupied.add(slot.id);
      }
      return occupied;
    }
    for (const track of active) {
      if (track.slotId) occupied.add(track.slotId);
    }
    return occupied;
  });

  readonly availableResearchSlots = computed<ResearchSlot[]>(() => {
    const occupied = this.occupiedResearchSlotIds();
    return this.visibleResearchSlots().filter((slot) => !occupied.has(slot.id));
  });

  /** @deprecated Research V2 uses visibleResearchSlots/availableResearchSlots. */
  readonly totalRpCapacity = computed<number>(() => this.visibleResearchSlots().length);

  /** @deprecated Research V2 uses occupiedResearchSlotIds. */
  readonly usedRpCapacity = computed<number>(() => this.occupiedResearchSlotIds().size);

  /** True when in-game surfaces must ignore player interaction. */
  readonly interactionLocked: Signal<boolean> = this._interactionLocked.asReadonly();

  /**
   * Power balance for all operational Mercury grid buildings.
   * energyDrawGw < 0 = produced; energyDrawGw > 0 = consumed.
   */
  readonly mercuryLocalPower = computed<{ producedGw: number; consumedGw: number }>(
    () => this._computeMercuryLocalPower(),
  );

  /** Mercury resources available for spending after reservations are applied. */
  readonly mercuryAvailableResources = computed<ResourceStore>(() => {
    const total = this._mercuryResources();
    const reserved = this._resourceReservations();

    return {
      commonOre: Math.max(0, total.commonOre - reserved.commonOre),
      rareMetals: Math.max(0, total.rareMetals - reserved.rareMetals),
      polarVolatiles: Math.max(0, total.polarVolatiles - reserved.polarVolatiles),
    };
  });

  readonly mercuryUpgradeMultipliers = computed<Record<string, number>>(() => {
    const purchased = this._mercuryPurchasedUpgrades();
    const upgrades = this.data.getAllMercuryUpgrades();

    const multipliers: Record<string, number> = {
      mining_rate_multiplier: 1,
      refinery_yield_multiplier: 1,
      dyson_multiplier: 1,
    };

    for (const upgrade of upgrades) {
      if (!purchased.includes(upgrade.id)) continue;
      multipliers[upgrade.effectType] *= upgrade.effectValue;
    }

    return multipliers;
  });

  readonly effectiveDysonMultiplier = computed<number>(() => {
    const base = this.mercuryUpgradeMultipliers()['dyson_multiplier'] ?? 1;
    const tier = this._mercuryOverdriveTier();
    if (tier === 0) return base;
    const overdrive = this.data.getMercuryOverdriveTier(tier as 1 | 2);
    return base * (overdrive?.dysonMultiplier ?? 1);
  });

  // -------------------------------------------------------------------------
  // Core time / speed mutations
  // -------------------------------------------------------------------------

  advanceYear(): void {
    this._gameYear.update((y) => y + 1);
  }

  setSpeed(speed: 1 | 4): void {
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
    this._completedTechs.update((techs) => (techs.includes(techId) ? techs : [...techs, techId]));
  }

  /** Starts a new research node. `startYear` is the current game year. */
  startResearch(trackId: string, planetId: string, startYear: number, slotId: string | null = null): void {
    this._activeResearch.update((tracks) => [
      ...tracks,
      { trackId, planetId, slotId, isPaused: false, startYear, elapsedBeforeStart: 0 },
    ]);
  }

  /**
   * Pauses a running research track.
   * Snapshots elapsed years so progress is not lost; resets startYear to now.
   */
  pauseResearch(trackId: string): void {
    const currentYear = this._gameYear();
    this._activeResearch.update((tracks) =>
      tracks.map((t) => {
        if (t.trackId !== trackId || t.isPaused) return t;
        const elapsed = t.elapsedBeforeStart + (currentYear - t.startYear);
        return {
          ...t,
          slotId: null,
          isPaused: true,
          elapsedBeforeStart: elapsed,
          startYear: currentYear,
        };
      })
    );
  }

  /** Resumes a paused research track from the current year. */
  resumeResearch(trackId: string, slotId: string | null = null): void {
    const currentYear = this._gameYear();
    this._activeResearch.update((tracks) =>
      tracks.map((t) =>
        t.trackId === trackId && t.isPaused
          ? { ...t, slotId, isPaused: false, startYear: currentYear }
          : t
      )
    );
  }

  /** Removes the track from active research and adds its id to completedTechs. */
  completeResearch(trackId: string, completedYear: number = this._gameYear()): void {
    this._activeResearch.update((tracks) => tracks.filter((t) => t.trackId !== trackId));
    this.unlockTech(trackId);
    this._completedResearchYears.update((years) =>
      years[trackId] === completedYear ? years : { ...years, [trackId]: completedYear }
    );
  }

  addArcFinding(entry: ResearchArcLogEntry): void {
    this._arcLog.update((log) => {
      const entries = log[entry.arcId] ?? [];
      if (entries.some((existing) => existing.findingId === entry.findingId)) return log;
      return { ...log, [entry.arcId]: [...entries, entry] };
    });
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
    this._planetUnlocks.update((states) => {
      const current = states[planetId];
      if (!current || current.status === 'in_transit' || current.status === 'unlocked') {
        return states;
      }
      if (current.missionId !== undefined && current.missionId !== missionId) {
        return states;
      }

      return {
        ...states,
        [planetId]: {
          ...current,
          status: 'in_transit',
          missionId,
          committedYear: transitStartYear,
          transitStartYear,
          arrivalYear,
        },
      };
    });
  }

  unlockPlanet(planetId: string, unlockedYear: number): void {
    this._planetUnlocks.update((states) => {
      const current = states[planetId];
      if (!current || current.status === 'unlocked') return states;
      return {
        ...states,
        [planetId]: {
          ...current,
          status: 'unlocked',
          unlockedYear,
        },
      };
    });
  }

  markPlanetUnlockFlagFired(planetId: string, flagOrEventId: string): void {
    this._planetUnlocks.update((states) => {
      const current = states[planetId];
      if (!current || current.firedFlags.includes(flagOrEventId)) return states;
      return {
        ...states,
        [planetId]: {
          ...current,
          firedFlags: [...current.firedFlags, flagOrEventId],
        },
      };
    });
  }

  // -------------------------------------------------------------------------
  // Terraforming mutations
  // -------------------------------------------------------------------------

  applyTerraformingChoice(planetId: string, choiceId: string, permanent: boolean): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: {
          ...planet,
          terraformingChoices: {
            ...planet.terraformingChoices,
            [choiceId]: {
              active: true,
              startedYear: this._gameYear(),
              permanent,
            },
          },
        },
      };
    });
  }

  updatePlanetVisualParams(planetId: string, params: Partial<PlanetVisualParams>): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: {
          ...planet,
          visualParams: { ...planet.visualParams, ...params },
        },
      };
    });
  }

  /** Applies atmosphere deltas from one year of active choices. Pressure is clamped >= 0. */
  updatePlanetAtmosphere(planetId: string, pressureDelta: number, tempDelta: number): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: {
          ...planet,
          atmospherePressure: Math.max(0, planet.atmospherePressure + pressureDelta),
          temperatureCelsius: planet.temperatureCelsius + tempDelta,
        },
      };
    });
  }

  /** Directly sets terraforming progress [0–1]. Use to avoid float drift from incremental updates. */
  setTerraformingProgress(planetId: string, progress: number): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: { ...planet, terraformingProgress: progress },
      };
    });
  }

  /** Increments terraformingPhase by 1 and resets progress to 0. */
  advanceTerraformingPhase(planetId: string): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: {
          ...planet,
          terraformingPhase: planet.terraformingPhase + 1,
          terraformingProgress: 0,
        },
      };
    });
  }

  /** Extends lockedOutChoices with new IDs (deduplicates). */
  lockOutTerraformingChoices(planetId: string, choiceIds: string[]): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      const merged = [...new Set([...planet.lockedOutChoices, ...choiceIds])];
      return {
        ...planets,
        [planetId]: { ...planet, lockedOutChoices: merged },
      };
    });
  }

  /** Sets the visual transition window. Call on phase advance: startYear=now, endYear=now+N. */
  setTerraformTransitionYears(planetId: string, startYear: number, endYear: number): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: { ...planet, terraformStartYear: startYear, terraformEndYear: endYear },
      };
    });
  }

  /** Sets Mars radiation clear year (0 = no active hazard). */
  setMarsRadiationClearYear(planetId: string, year: number): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: { ...planet, marsRadiationClearYear: year },
      };
    });
  }

  /** Sets Venus water coverage percentage [0-100]. */
  setVenusWaterCoverage(value: number): void {
    this._planets.update((planets) => {
      const venus = planets['venus'];
      if (!venus) return planets;
      return {
        ...planets,
        venus: {
          ...venus,
          waterCoveragePercent: Math.max(0, Math.min(100, value)),
        },
      };
    });
  }

  // -------------------------------------------------------------------------
  // Europa state mutations
  // -------------------------------------------------------------------------

  /**
   * Authorises a Europa impact mission with the given arrival year.
   * Called by TerraformingService when the Venus Opening Decision is committed to the impact path.
   */
  authoriseEuropa(impactYear: number): void {
    this._europaState.set({
      missionAuthorised: true,
      impactYear,
      impacted: false,
      lifeConfirmed: false,
      venusSolarDayResult: 0,
    });
  }

  setEuropaSolarDayResult(solarDay: number): void {
    this._europaState.update((e) => ({ ...e, venusSolarDayResult: solarDay }));
  }

  /** Marks the Europa impact as having occurred. Called by TerraformingService. */
  setEuropaImpacted(): void {
    this._europaState.update((e) => ({ ...e, impacted: true }));
  }

  /** Sets Venus post-Europa solar day length. Stored for the planetary data panel. */
  setVenusSolarDay(earthDays: number): void {
    this._planets.update((planets) => {
      const venus = planets['venus'];
      if (!venus) return planets;
      return { ...planets, venus: { ...venus, solarDayEarthDays: earthDays } };
    });
  }

  /** Sets a planet's surface temperature directly. */
  setPlanetTemperature(planetId: string, celsius: number): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return { ...planets, [planetId]: { ...planet, temperatureCelsius: celsius } };
    });
  }

  /** Sets a planet's atmosphere pressure directly. */
  setPlanetAtmosphere(planetId: string, atm: number): void {
    this._planets.update((planets) => {
      const planet = planets[planetId];
      if (!planet) return planets;
      return {
        ...planets,
        [planetId]: { ...planet, atmospherePressure: Math.max(0, atm) },
      };
    });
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
  ): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          currentPhaseId: phaseId,
          phaseStartYear: startYear,
          effectivePhaseDuration: duration,
        },
      };
    });
  }

  /** Adds a choice ID to the active list for a planet (idempotent). */
  addTerraformingChoiceNew(planetId: string, choiceId: string): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet || planet.activeChoiceIds.includes(choiceId)) return tf;
      return {
        ...tf,
        [planetId]: { ...planet, activeChoiceIds: [...planet.activeChoiceIds, choiceId] },
      };
    });
  }

  /** Adds a boost ID to the active list for a planet (idempotent). */
  addTerraformingBoostNew(planetId: string, boostId: string): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet || planet.activeBoostIds.includes(boostId)) return tf;
      return {
        ...tf,
        [planetId]: { ...planet, activeBoostIds: [...planet.activeBoostIds, boostId] },
      };
    });
  }

  /** Adds an always-available option ID to the active list for a planet (idempotent). */
  addAlwaysAvailableOption(planetId: string, optionId: string): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet || planet.activeAlwaysAvailableIds.includes(optionId)) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          activeAlwaysAvailableIds: [...planet.activeAlwaysAvailableIds, optionId],
        },
      };
    });
  }

  /** Sets the Venus Opening Decision. Only meaningful for Venus. */
  setVenusOpeningDecision(decision: 'wild' | 'europa_impact'): void {
    this._terraforming.update((tf) => {
      const planet = tf['venus'];
      if (!planet) return tf;
      return { ...tf, venus: { ...planet, venusOpeningDecision: decision } };
    });
  }

  /** Updates a slider value for a planet (extraction rate, shade allocation, etc.). */
  setTerraformingSlider(planetId: string, sliderId: string, value: number): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return {
        ...tf,
        [planetId]: { ...planet, sliderValues: { ...planet.sliderValues, [sliderId]: value } },
      };
    });
  }

  /** Sets or clears the pending phase event for a planet. */
  setPendingPhaseEvent(planetId: string, event: PendingPhaseEvent | null): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return { ...tf, [planetId]: { ...planet, pendingPhaseEvent: event } };
    });
  }

  /** Records a player response to the pending phase event. */
  resolvePhaseEventNew(planetId: string, responseId: string): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet?.pendingPhaseEvent) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          pendingPhaseEvent: { ...planet.pendingPhaseEvent, resolvedResponseId: responseId },
        },
      };
    });

    this.setPendingPhaseEvent(planetId, null);
  }

  /** Adds a cross-planet flag set by this planet's choices or phases (idempotent). */
  setCrossPlanetFlag(planetId: string, flag: string): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet || planet.crossPlanetFlagsSet.includes(flag)) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          crossPlanetFlagsSet: [...planet.crossPlanetFlagsSet, flag],
        },
      };
    });
  }

  /** Marks a phase as completed for a planet (idempotent). */
  markTerraformingPhaseComplete(planetId: string, phaseId: string): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet || planet.completedPhaseIds.includes(phaseId)) return tf;
      return {
        ...tf,
        [planetId]: { ...planet, completedPhaseIds: [...planet.completedPhaseIds, phaseId] },
      };
    });
  }

  /** Adds an event ID to the fired-events list to prevent re-rolling. */
  addFiredPhaseEventId(planetId: string, eventId: string): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet || planet.firedPhaseEventIds.includes(eventId)) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          firedPhaseEventIds: [...planet.firedPhaseEventIds, eventId],
        },
      };
    });
  }

  /** Sets an arbitrary state flag keyed by string (from event response stateEffect). */
  setTerraformingStateFlag(planetId: string, key: string, value: unknown): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return {
        ...tf,
        [planetId]: { ...planet, stateFlags: { ...planet.stateFlags, [key]: value } },
      };
    });
  }

  /** Updates the effective phase duration in-place (after a choice/boost changes it). */
  updateTerraformingEffectiveDuration(planetId: string, duration: number): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return { ...tf, [planetId]: { ...planet, effectivePhaseDuration: Math.max(1, duration) } };
    });
  }

  // -------------------------------------------------------------------------
  // Culture event mutations
  // -------------------------------------------------------------------------

  addToEventQueue(entry: CultureEventEntry): void {
    this._cultureEventQueue.update((q) => [...q, entry]);
  }

  /**
   * Inserts a priority event at the front of the queue (index 0 = current event).
   * If a current event is already showing it is flagged wasInterrupted and moved to index 1.
   */
  addPriorityEvent(eventId: string, queuedAtYear: number): void {
    this._cultureEventQueue.update((queue) => {
      if (queue.some((entry) => entry.eventId === eventId)) {
        return queue;
      }

      const priorityEntry: CultureEventEntry = {
        eventId,
        queuedAtYear,
        priority: true,
        wasInterrupted: false,
      };
      if (queue.length === 0) {
        return [priorityEntry];
      }
      const [current, ...rest] = queue;
      const interrupted: CultureEventEntry = { ...current, wasInterrupted: true };
      return [priorityEntry, interrupted, ...rest];
    });
  }

  /** Removes and returns the front of the culture event queue (the current event). */
  shiftEventQueue(): CultureEventEntry | undefined {
    let shifted: CultureEventEntry | undefined;
    this._cultureEventQueue.update((queue) => {
      if (queue.length === 0) return queue;
      const [first, ...tail] = queue;
      shifted = first;
      return tail;
    });
    return shifted;
  }

  /** Removes the first queue entry whose eventId matches. No-op if not found. */
  removeEventFromQueue(eventId: string): void {
    this._cultureEventQueue.update((q) => {
      const idx = q.findIndex((e) => e.eventId === eventId);
      if (idx === -1) return q;
      return [...q.slice(0, idx), ...q.slice(idx + 1)];
    });
  }

  recordEventHistory(entry: CultureEventHistoryEntry): void {
    this._cultureEventHistory.update((h) => [...h, entry]);
  }

  // -------------------------------------------------------------------------
  // Mercury / Dyson mutations
  // -------------------------------------------------------------------------

  /**
   * Applies a resource delta to the Mercury inventory.
   * Pass positive values to add, negative values to consume.
   */
  updateMercuryResources(delta: Partial<ResourceStore>): void {
    this._mercuryResources.update((res) => ({
      commonOre: res.commonOre + (delta.commonOre ?? 0),
      rareMetals: res.rareMetals + (delta.rareMetals ?? 0),
      polarVolatiles: res.polarVolatiles + (delta.polarVolatiles ?? 0),
    }));
  }

  placeMercuryBuilding(building: PlacedBuilding): void {
    this._mercuryBuildings.update((buildings) => [...buildings, building]);
  }

  /** Updates the status of a building instance by its unique id. */
  updateBuildingStatus(buildingId: string, status: 'building' | 'operational'): void {
    this._mercuryBuildings.update((buildings) =>
      buildings.map((b) => (b.id === buildingId ? { ...b, status } : b))
    );
    if (status === 'operational') {
      const building = this._mercuryBuildings().find((b) => b.id === buildingId);
      if (building) {
        this._unlockAdjacentSlots(building);
      }
    }
  }

  /** Updates the build progress (years) of a building instance by its unique id. */
  updateBuildingProgress(id: string, progress: number): void {
    this._mercuryBuildings.update((buildings) =>
      buildings.map((b) => (b.id === id ? { ...b, buildProgressYears: progress } : b))
    );
  }

  // -------------------------------------------------------------------------
  // Mercury orbital component queue mutations
  // -------------------------------------------------------------------------

  /** Appends an orbital component entry to the Mercury build queue. */
  enqueueMercuryComponent(entry: MercuryQueueEntry): void {
    this._mercuryBuildQueue.update((q) => [...q, entry]);
  }

  /**
   * Increments progressYears of the first queue entry by 1.
   * No-op if the queue is empty.
   */
  advanceMercuryBuildProgress(): void {
    this._mercuryBuildQueue.update((q) => {
      if (q.length === 0) return q;
      const [first, ...rest] = q;
      return [{ ...first, progressYears: first.progressYears + 1 }, ...rest];
    });
  }

  /**
   * Removes the first entry from the Mercury build queue (the completed build).
   * Returns the removed entry, or undefined if the queue is empty.
   */
  shiftMercuryBuildQueue(): MercuryQueueEntry | undefined {
    let shifted: MercuryQueueEntry | undefined;
    this._mercuryBuildQueue.update((q) => {
      if (q.length === 0) return q;
      const [first, ...rest] = q;
      shifted = first;
      return rest;
    });
    return shifted;
  }

  /**
   * Applies a completed orbital component's arrival effect to a planet's PlanetBioState.
   * Silent no-op for an unknown planetId or unrecognised componentId.
   */
  applyComponentArrival(planetId: string, componentId: string): void {
    this._bioPhases.update((phases) => {
      const planet = phases[planetId];
      if (!planet) return phases;

      switch (componentId) {
        case 'odn':
          return { ...phases, [planetId]: { ...planet, odnBuilt: true } };
        case 'precipitationEngine':
          return {
            ...phases,
            [planetId]: {
              ...planet,
              precipitationEnginesBuilt: planet.precipitationEnginesBuilt + 1,
            },
          };
        case 'atmosphericCatalystShip':
          return {
            ...phases,
            [planetId]: {
              ...planet,
              atmosphericCatalystShipsBuilt: planet.atmosphericCatalystShipsBuilt + 1,
            },
          };
        case 'bioreactor':
          return {
            ...phases,
            [planetId]: {
              ...planet,
              bioreactorBatchesActive: planet.bioreactorBatchesActive + 1,
            },
          };
        default:
          return phases;
      }
    });
  }

  setDysonState(panelCount: number, coveragePercent: number, energyWatts: number): void {
    this._dysonPanelCount.set(panelCount);
    this._dysonCoveragePercent.set(coveragePercent);
    this._dysonEnergyWatts.set(energyWatts);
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
    this._bioPhases.update((bioPhases) => {
      const planet = bioPhases[planetId];
      if (!planet) return bioPhases;
      if (phaseIndex < 0 || phaseIndex >= planet.phases.length) return bioPhases;
      const phases = [...planet.phases];
      // Safe cast: spreading a complete BioPhaseState with a Partial produces a BioPhaseState.
      phases[phaseIndex] = { ...phases[phaseIndex], ...update } as BioPhaseState;
      return { ...bioPhases, [planetId]: { ...planet, phases } };
    });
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
    this._bioPhases.update((bioPhases) => {
      const planet = bioPhases[planetId];
      if (!planet || planet.requestsSent.includes(requestId)) return bioPhases;
      return {
        ...bioPhases,
        [planetId]: { ...planet, requestsSent: [...planet.requestsSent, requestId] },
      };
    });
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
    this._bioComposer.update((composers) => {
      const composer = composers[planetId];
      if (!composer || composer.committed) return composers;
      const slotIndex = composer.slots.findIndex((s) => s.id === slotId);
      if (slotIndex === -1) return composers;
      const updatedSlots: CompositionSlot[] = composer.slots.map((s, i) =>
        i === slotIndex ? { ...s, assignedOrganismId: organismId } : s,
      );
      return { ...composers, [planetId]: { ...composer, slots: updatedSlots } };
    });
  }

  /** Commits the composition for a planet. Starts progress tracking from the given year. */
  commitBioComposition(planetId: string, startYear: number): void {
    this._bioComposer.update((composers) => {
      const composer = composers[planetId];
      if (!composer || composer.committed) return composers;
      return {
        ...composers,
        [planetId]: { ...composer, committed: true, progressStartYear: startYear },
      };
    });
  }

  /** Updates progress fraction and fired milestones for a committed composer. */
  updateBioComposerProgress(
    planetId: string,
    progressFraction: number,
    firedMilestoneIds: string[],
  ): void {
    this._bioComposer.update((composers) => {
      const composer = composers[planetId];
      if (!composer) return composers;
      return {
        ...composers,
        [planetId]: { ...composer, progressFraction, firedMilestoneIds },
      };
    });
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

    this._mercurySlotStates.update((states) => {
      const next = { ...states };
      for (const slotId of zone.seedSlots) {
        next[slotId] = 'available';
      }
      const { colMin, colMax, rowMin, rowMax } = zone.seedArea;
      const allSlots = this.data.getMercuryMapData()?.slots ?? [];
      for (const slot of allSlots) {
        if (
          slot.col >= colMin &&
          slot.col <= colMax &&
          slot.row >= rowMin &&
          slot.row <= rowMax
        ) {
          next[slot.id] = 'available';
        }
      }
      return next;
    });
  }

  /** Moves one miner from the pool to the given slot. No-op if pool is empty. */
  assignMiner(slotId: string): void {
    this._mercuryMiners.update((m) => {
      if (m.poolCount <= 0) return m;
      return {
        poolCount: m.poolCount - 1,
        assignments: { ...m.assignments, [slotId]: (m.assignments[slotId] ?? 0) + 1 },
      };
    });
  }

  /** Adds miners to the available pool. No-op for non-positive counts. */
  addMinerToPool(count = 1): void {
    if (count <= 0) return;
    this._mercuryMiners.update((m) => ({ ...m, poolCount: m.poolCount + count }));
  }

  /** Returns one miner from the given slot to the pool. No-op if slot has no miners. */
  unassignMiner(slotId: string): void {
    this._mercuryMiners.update((m) => {
      const current = m.assignments[slotId] ?? 0;
      if (current <= 0) return m;
      return {
        poolCount: m.poolCount + 1,
        assignments: { ...m.assignments, [slotId]: current - 1 },
      };
    });
  }

  /** Moves one miner directly from one slot to another. No-op if source has no miners. */
  reassignMiner(fromSlotId: string, toSlotId: string): void {
    this._mercuryMiners.update((m) => {
      const from = m.assignments[fromSlotId] ?? 0;
      if (from <= 0) return m;
      return {
        poolCount: m.poolCount,
        assignments: {
          ...m.assignments,
          [fromSlotId]: from - 1,
          [toSlotId]: (m.assignments[toSlotId] ?? 0) + 1,
        },
      };
    });
  }

  /** Sets a resource reservation amount (clamped ≥ 0). */
  setResourceReservation(resource: keyof ResourceStore, amount: number): void {
    const total = this._mercuryResources();
    const maxAllowed = total[resource] ?? 0;
    const clamped = Math.max(0, Math.min(maxAllowed, amount));
    this._resourceReservations.update((r) => ({ ...r, [resource]: clamped }));
  }

  purchaseMercuryUpgrade(upgradeId: string): void {
    this._mercuryPurchasedUpgrades.update((current) =>
      current.includes(upgradeId) ? current : [...current, upgradeId],
    );
  }

  setMercuryOverdriveTier(tier: 0 | 1 | 2): void {
    this._mercuryOverdriveTier.set(tier);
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

  /**
   * Resets all signals to new-game defaults.
   * currentSaveSlot is intentionally NOT reset — it persists across new games.
   */
  reset(): void {
    this._gameYear.set(INITIAL_YEAR);
    this._gameSpeed.set(1);
    this._isPaused.set(false);
    this._interactionLocked.set(false);
    this._isFirstPlaythrough.set(true);
    this._planets.set(this.buildInitialPlanetsRecord());
    this._completedTechs.set([]);
    this._completedResearchYears.set({});
    this._activeResearch.set([]);
    this._arcLog.set({});
    this._pendingFork.set(null);
    this._planetUnlocks.set(this.buildInitialPlanetUnlocksRecord());
    this._mercuryResources.set({ ...INITIAL_RESOURCES });
    this._mercuryBuildings.set([]);
    this._mercuryBuildQueue.set([]);
    this._dysonPanelCount.set(0);
    this._dysonPanelTier.set('basic');
    this._dysonCoveragePercent.set(0);
    this._dysonEnergyWatts.set(0);
    this._kardashevLevel.set(0);
    this._completedMilestones.set([]);
    this._naturalistCount.set(0);
    this._architectCount.set(0);
    this._colonistBonuses.set({ denseLiving: false, openEnvironment: false });
    this._earthFlags.set({});
    this._cultureEventQueue.set([]);
    this._cultureEventHistory.set([]);
    this._bioPhases.set({});
    this._bioComposer.set({});
    this._europaState.set({ ...INITIAL_EUROPA });
    this._mercurySelectedZone.set(null);
    this._mercuryMiners.set({ ...INITIAL_MINERS, assignments: {} });
    this._mercurySlotStates.set({});
    this._resourceReservations.set({ ...INITIAL_RESERVATIONS });
    this._mercuryPurchasedUpgrades.set([]);
    this._mercuryOverdriveTier.set(0);
    this._mercuryStartingBuildStep.set(0);
    this._mercuryStartingBuildComplete.set(false);
    // Block 22-1: _terraforming is seeded by TerraformingService.initPlanets() on the first tick.
    this._terraforming.set({});
    // _currentSaveSlot intentionally NOT reset — see docstring above.
  }

  ensureInitialised(): void {
    if (Object.keys(this._planetUnlocks()).length > 0) return;
    this.reset();
  }

  /** Restores all signals from a loaded save file. */
  hydrate(state: SerializedGameState): void {
    this._gameYear.set(state.gameYear);
    this._gameSpeed.set(state.gameSpeed);
    this._isPaused.set(state.isPaused);
    this._interactionLocked.set(false);
    this._isFirstPlaythrough.set(state.isFirstPlaythrough);
    this._currentSaveSlot.set(state.currentSaveSlot);
    this._planets.set(state.planets);
    this._completedTechs.set(state.completedTechs);
    this._completedResearchYears.set(state.completedResearchYears ?? {});
    this._activeResearch.set(state.activeResearch);
    this._arcLog.set(state.arcLog ?? {});
    this._pendingFork.set(state.pendingFork);
    this._planetUnlocks.set(state.planetUnlocks ?? this.buildInitialPlanetUnlocksRecord());
    this._mercuryResources.set(state.mercuryResources);
    this._mercuryBuildings.set(state.mercuryBuildings);
    this._mercuryBuildQueue.set(state.mercuryBuildQueue);
    this._dysonPanelCount.set(state.dysonPanelCount);
    this._dysonPanelTier.set(state.dysonPanelTier);
    this._dysonCoveragePercent.set(state.dysonCoveragePercent);
    this._dysonEnergyWatts.set(state.dysonEnergyWatts);
    this._kardashevLevel.set(state.kardashevLevel);
    this._completedMilestones.set(state.completedMilestones);
    this._naturalistCount.set(state.naturalistCount);
    this._architectCount.set(state.architectCount);
    this._colonistBonuses.set(state.colonistBonuses);
    this._earthFlags.set(state.earthFlags);
    this._cultureEventQueue.set(state.cultureEventQueue);
    this._cultureEventHistory.set(state.cultureEventHistory);
    this._bioPhases.set(state.bioPhases);
    this._bioComposer.set(state.bioComposer ?? {});
    const europaState = state.europaState;
    this._europaState.set({
      missionAuthorised: europaState.missionAuthorised,
      impactYear: europaState.impactYear,
      impacted: europaState.impacted,
      lifeConfirmed: europaState.lifeConfirmed,
      venusSolarDayResult: europaState.venusSolarDayResult ?? 0,
    });
    this._mercurySelectedZone.set(state.mercurySelectedZone ?? null);
    this._mercuryMiners.set(state.mercuryMiners ?? { ...INITIAL_MINERS, assignments: {} });
    this._mercurySlotStates.set(state.mercurySlotStates ?? {});
    this._resourceReservations.set(state.resourceReservations ?? { ...INITIAL_RESERVATIONS });
    this._mercuryPurchasedUpgrades.set(state.mercuryPurchasedUpgrades ?? []);
    this._mercuryOverdriveTier.set(state.mercuryOverdriveTier ?? 0);
    this._mercuryStartingBuildStep.set(state.mercuryStartingBuildStep ?? 0);
    this._mercuryStartingBuildComplete.set(state.mercuryStartingBuildComplete ?? false);
    // Block 22-1: defaults to {} for old saves; TerraformingService seeds fresh state on first tick
    // Block 26-4: normalise old saves that lack dysonShadeInTransit / asteroidDeliveries / waterLevelKm3
    const rawTerraforming = state.terraforming ?? {};
    const normalisedTerraforming: Record<string, PlanetTerraformingState> = {};
    for (const [id, tf] of Object.entries(rawTerraforming)) {
      // Cast to unknown first so TypeScript allows the defaults-before-spread pattern
      // needed to backfill fields that are absent in old saves.
      const legacy = tf as unknown as Partial<PlanetTerraformingState>;
      normalisedTerraforming[id] = {
        ...tf,
        dysonShadeInTransit: legacy.dysonShadeInTransit ?? [],
        asteroidDeliveries: legacy.asteroidDeliveries ?? [],
        waterLevelKm3: legacy.waterLevelKm3 ?? 0,
      };
    }
    this._terraforming.set(normalisedTerraforming);
  }

  /** Snapshots all signal values into a serialisable plain object. */
  serialise(): SerializedGameState {
    return {
      version: 1,
      saveTimestamp: Date.now(),
      gameYear: this._gameYear(),
      gameSpeed: this._gameSpeed(),
      isPaused: this._isPaused(),
      isFirstPlaythrough: this._isFirstPlaythrough(),
      currentSaveSlot: this._currentSaveSlot(),
      planets: this._planets(),
      completedTechs: this._completedTechs(),
      completedResearchYears: this._completedResearchYears(),
      activeResearch: this._activeResearch(),
      arcLog: this._arcLog(),
      pendingFork: this._pendingFork(),
      planetUnlocks: this._planetUnlocks(),
      mercuryResources: this._mercuryResources(),
      mercuryBuildings: this._mercuryBuildings(),
      mercuryBuildQueue: this._mercuryBuildQueue(),
      dysonPanelCount: this._dysonPanelCount(),
      dysonPanelTier: this._dysonPanelTier(),
      dysonCoveragePercent: this._dysonCoveragePercent(),
      dysonEnergyWatts: this._dysonEnergyWatts(),
      kardashevLevel: this._kardashevLevel(),
      completedMilestones: this._completedMilestones(),
      naturalistCount: this._naturalistCount(),
      architectCount: this._architectCount(),
      colonistBonuses: this._colonistBonuses(),
      earthFlags: this._earthFlags(),
      cultureEventQueue: this._cultureEventQueue(),
      cultureEventHistory: this._cultureEventHistory(),
      bioPhases: this._bioPhases(),
      bioComposer: this._bioComposer(),
      europaState: this._europaState(),
      mercurySelectedZone: this._mercurySelectedZone(),
      mercuryMiners: this._mercuryMiners(),
      mercurySlotStates: this._mercurySlotStates(),
      resourceReservations: this._resourceReservations(),
      mercuryPurchasedUpgrades: this._mercuryPurchasedUpgrades(),
      mercuryOverdriveTier: this._mercuryOverdriveTier(),
      mercuryStartingBuildStep: this._mercuryStartingBuildStep(),
      mercuryStartingBuildComplete: this._mercuryStartingBuildComplete(),
      terraforming: this._terraforming(),
    };
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  /**
   * Builds the initial PlanetState record from DataService static data.
   * Called by reset() — DataService.loadAll() must have completed before this is called.
   */
  private buildInitialPlanetsRecord(): Record<string, PlanetState> {
    return this.data.getAllPlanets().reduce(
      (acc, planet) => {
        acc[planet.id] = {
          id: planet.id,
          atmospherePressure: planet.initialState.atmospherePressure,
          temperatureCelsius: planet.initialState.temperatureCelsius,
          terraformingPhase: planet.initialState.terraformingPhase,
          terraformingProgress: 0,
          terraformingChoices: {},
          lockedOutChoices: [],
          population: 0,
          waterCoveragePercent: planet.initialState.waterCoveragePercent,
          oxygenPercent: planet.initialState.oxygenPercent,
          windSpeedKmh: planet.initialState.windSpeedKmh,
          solarDayEarthDays: planet.initialState.solarDayEarthDays,
          hasBiodome: false,
          visualParams: {
            waterGrowthRadius: 0,
            waterOpacity: 0,
            greenGrowthRadius: 0,
            greenOpacity: 0,
            lavaOpacity: 0,
            lavaHueShift: 0,
            cloudOpacity: planet.id === 'earth' ? 1 : 0,
            atmosphereDensity: planet.initialState.atmosphereDensity,
            atmosphereColor: planet.initialState.atmosphereColor,
            cloudRotationSpeed: planet.initialState.cloudRotationSpeed,
            axisSpinSpeed: planet.initialState.axisSpinSpeed,
            axisRotationDirection: planet.initialState.axisRotationDirection,
            cityLightsIntensity: planet.visual.layerTextures['cityLights'] ? 1 : 0,
          },
          terraformStartYear: INITIAL_YEAR,
          terraformEndYear: INITIAL_YEAR,
          marsRadiationClearYear: 0,
        };
        return acc;
      },
      {} as Record<string, PlanetState>
    );
  }

  private buildInitialPlanetUnlocksRecord(): Record<string, PlanetUnlockState> {
    return this.data.getAllPlanets().reduce(
      (acc, planet) => {
        const unlock = planet.unlock;
        if (unlock.type === 'start_unlocked') {
          acc[planet.id] = {
            planetId: planet.id,
            status: 'unlocked',
            unlockedYear: INITIAL_YEAR,
            firedFlags: [],
          };
          return acc;
        }

        acc[planet.id] = {
          planetId: planet.id,
          status: unlock.type === 'mission' ? 'mission_available' : 'locked',
          missionId: unlock.type === 'mission' ? unlock.missionId : undefined,
          firedFlags: [],
        };
        return acc;
      },
      {} as Record<string, PlanetUnlockState>
    );
  }

  /**
   * Computes Mercury local power from operational grid buildings.
   * Called by the `mercuryLocalPower` computed — uses `this.data` injected at construction.
   */
  private _computeMercuryLocalPower(): { producedGw: number; consumedGw: number } {
    const operationalBuildings = this._mercuryBuildings().filter(
      (b) => b.status === 'operational',
    );
    let producedGw = 0;
    let consumedGw = 0;
    for (const placed of operationalBuildings) {
      const def = this.data.getMercuryBuilding(placed.buildingId);
      if (!def) continue;
      if (def.energyDrawGw < 0) {
        producedGw += Math.abs(def.energyDrawGw);
      } else {
        consumedGw += def.energyDrawGw;
      }
    }
    return { producedGw, consumedGw };
  }

  /**
   * Transitions every 'locked' slot adjacent to the given placed building to 'available'.
   * Called by `updateBuildingStatus()` when a building becomes operational.
   */
  private _unlockAdjacentSlots(building: PlacedBuilding): void {
    const slot = this.data
      .getMercuryMapData()
      ?.slots.find((s) => s.col === building.col && s.row === building.row);
    if (!slot || slot.adjacentTo.length === 0) return;

    this._mercurySlotStates.update((states) => {
      const next = { ...states };
      for (const adjId of slot.adjacentTo) {
        if ((next[adjId] ?? 'locked') === 'locked') {
          next[adjId] = 'available';
        }
      }
      return next;
    });
  }

  // -------------------------------------------------------------------------
  // Dyson Shade and Asteroid Water transit mutations (Block 26-4)
  // -------------------------------------------------------------------------

  /** Appends a Dyson shade order to the in-transit queue for Venus. */
  queueDysonShadeOrder(order: DysonShadeOrder): void {
    this._terraforming.update((tf) => {
      const planet = tf['venus'];
      if (!planet) return tf;
      return {
        ...tf,
        venus: { ...planet, dysonShadeInTransit: [...planet.dysonShadeInTransit, order] },
      };
    });
  }

  /**
   * Increases the dysonShadeAllocation slider value for Venus by panelCount.
   * Uses the existing sliderValues map with key 'dyson_shade'.
   */
  applyDysonShadeArrival(planetId: string, panelCount: number): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      const current = planet.sliderValues['dyson_shade'] ?? 0;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          sliderValues: { ...planet.sliderValues, dyson_shade: current + panelCount },
        },
      };
    });
  }

  /** Removes all arrived Dyson shade orders (those with arrivalYear <= year). */
  removeDysonShadeArrivals(planetId: string, arrivedYear: number): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          dysonShadeInTransit: planet.dysonShadeInTransit.filter(
            (o) => o.arrivalYear > arrivedYear,
          ),
        },
      };
    });
  }

  /** Appends an asteroid water delivery to the in-transit queue for a planet. */
  queueAsteroidDelivery(planetId: string, delivery: AsteroidDelivery): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          asteroidDeliveries: [...planet.asteroidDeliveries, delivery],
        },
      };
    });
  }

  /** Increases the waterLevelKm3 for a planet. */
  applyAsteroidArrival(planetId: string, waterVolume: number): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return {
        ...tf,
        [planetId]: { ...planet, waterLevelKm3: planet.waterLevelKm3 + waterVolume },
      };
    });
  }

  /** Removes all arrived asteroid deliveries (those with arrivalYear <= year). */
  removeAsteroidArrivals(planetId: string, arrivedYear: number): void {
    this._terraforming.update((tf) => {
      const planet = tf[planetId];
      if (!planet) return tf;
      return {
        ...tf,
        [planetId]: {
          ...planet,
          asteroidDeliveries: planet.asteroidDeliveries.filter(
            (d) => d.arrivalYear > arrivedYear,
          ),
        },
      };
    });
  }
}
