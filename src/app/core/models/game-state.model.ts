import type { PlanetId, PlanetState } from './planet.model';
import type { ActiveResearchTrack } from './tech-tree.model';
import type { ResearchArcLogEntry } from './research-track.model';
import type { CultureEventEntry, CultureEventHistoryEntry } from './culture-event.model';
import type { PlanetBioComposerState } from './bio-phase.model';

// ---------------------------------------------------------------------------
// Mercury RTS types
// ---------------------------------------------------------------------------

export type MercurySlotStatus = 'locked' | 'available' | 'building' | 'operational';

export interface MercuryMinerState {
  poolCount: number;
  assignments: Record<string, number>;
}

/** Infrastructure path (empty for playtest; drawn in a future block). */
export interface MercuryPath {
  id: string;
  segments: { col: number; row: number }[];
}

// ---------------------------------------------------------------------------

/**
 * The full serializable game state — what gets saved/loaded.
 * This is the shape of a complete save file.
 */
export interface SerializedGameState {
  version: number;
  saveTimestamp: number;
  gameYear: number;
  gameSpeed: 1 | 4;
  isPaused: boolean;
  isFirstPlaythrough: boolean;
  planets: Record<string, PlanetState>;
  completedTechs: string[];
  completedResearchYears: Record<string, number>;
  activeResearch: ActiveResearchTrack[];
  arcLog: Record<string, ResearchArcLogEntry[]>;
  pendingFork: PendingFork | null;
  planetUnlocks: Record<string, PlanetUnlockState>;
  mercuryResources: ResourceStore;
  mercuryBuildings: PlacedBuilding[];
  mercuryBuildQueue: MercuryQueueEntry[];
  dysonPanelCount: number;
  dysonPanelTier: 'basic' | 'mid' | 'hardened';
  dysonCoveragePercent: number;
  dysonEnergyWatts: number;
  kardashevLevel: number;
  completedMilestones: string[];
  naturalistCount: number;
  architectCount: number;
  colonistBonuses: {
    denseLiving: boolean;
    openEnvironment: boolean;
  };
  earthFlags: Record<string, boolean>;
  cultureEventQueue: CultureEventEntry[];
  cultureEventHistory: CultureEventHistoryEntry[];
  bioPhases: Record<string, PlanetBioState>;
  /** Per-planet ecosystem composer state. Block 22-5. Defaults to {} for old saves. */
  bioComposer: Record<string, PlanetBioComposerState>;
  europaState: EuropaState;
  /** Per-planet terraforming engine state. Block 22-1+. Defaults to {} for old saves. */
  terraforming: Record<string, PlanetTerraformingState>;
  currentSaveSlot: number;
  // Mercury RTS (Block 9.6)
  mercurySelectedZone: string | null;
  mercuryMiners: MercuryMinerState;
  mercurySlotStates: Record<string, MercurySlotStatus>;
  resourceReservations: ResourceStore;
  mercuryPurchasedUpgrades: string[];
  mercuryOverdriveTier: 0 | 1 | 2;
  mercuryStartingBuildStep: number;
  mercuryStartingBuildComplete: boolean;
}

/**
 * Represents a pending fork choice that must be resolved before unlocking more techs.
 */
export interface PendingFork {
  techId: string;
  planetId: string;
  forkId: string;
}

export type PlanetUnlockStatus = 'locked' | 'mission_available' | 'in_transit' | 'unlocked';

export interface PlanetUnlockState {
  planetId: PlanetId;
  status: PlanetUnlockStatus;
  missionId?: string;
  committedYear?: number;
  transitStartYear?: number;
  arrivalYear?: number;
  unlockedYear?: number;
  firedFlags: string[];
}

/**
 * Mercury resource inventory.
 */
export interface ResourceStore {
  commonOre: number;
  rareMetals: number;
  polarVolatiles: number;
}

/**
 * A building placed on the Mercury grid.
 */
export interface PlacedBuilding {
  id: string;
  buildingId: string;
  col: number;
  row: number;
  status: 'building' | 'operational';
  buildProgressYears: number;
  totalBuildYears: number;
}

/**
 * An orbital component in the Mercury build queue.
 */
export interface MercuryQueueEntry {
  componentId: string;
  targetPlanet: string;
  progressYears: number;
  totalYears: number;
}

/**
 * Bio phase state for a planet.
 */
export interface PlanetBioState {
  currentPhaseIndex: number;
  phases: BioPhaseState[];
  odnBuilt: boolean;
  bioreactorBatchesActive: number;
  precipitationEnginesBuilt: number;
  atmosphericCatalystShipsBuilt: number;
  requestsSent: string[];
  discoveredOrganisms: string[];
}

/**
 * State of a single bio phase.
 */
export interface BioPhaseState {
  status: 'locked' | 'available' | 'running' | 'complete' | 'collapsed';
  actionsTaken: string[];
  progressYears: number;
  durationYears: number;
  startedYear: number;
  completedYear: number;
}

/**
 * Europa mission state.
 */
export interface EuropaState {
  missionAuthorised: boolean;
  impactYear: number;
  impacted: boolean;
  lifeConfirmed: boolean;
  /** Resulting Venus solar day in Earth days, decided at commitment (2–8, RNG). */
  venusSolarDayResult: number;
}

// ---------------------------------------------------------------------------
// Terraforming engine state (Block 22-1+)
// ---------------------------------------------------------------------------

/**
 * A Dyson shade panel batch ordered and in transit to Venus. (Block 26-4)
 */
export interface DysonShadeOrder {
  readonly orderedYear: number;
  readonly panelCount: number;
  readonly arrivalYear: number;
}

/**
 * An asteroid water delivery ordered and in transit to a planet. (Block 26-4)
 */
export interface AsteroidDelivery {
  readonly orderedYear: number;
  readonly waterVolume: number;
  readonly mineralCost: number;
  readonly arrivalYear: number;
}

/**
 * Per-planet runtime state for the new terraforming engine.
 * Lives in GameStateService._terraforming; serialised as SerializedGameState.terraforming.
 * Progress is NOT stored — always derived from (phaseStartYear, effectivePhaseDuration, gameYear).
 */
export interface PlanetTerraformingState {
  planetId: string;
  currentPhaseId: string;
  phaseStartYear: number;
  /**
   * Effective phase duration in game years. Computed once on phase entry from
   * baseDuration × choiceModifier − boostReduction. Stored so in-flight playthroughs
   * are not affected by data edits. Re-computed when a choice or boost is applied.
   */
  effectivePhaseDuration: number;
  activeChoiceIds: string[];
  activeBoostIds: string[];
  activeAlwaysAvailableIds: string[];
  /** Venus only. Null until the Opening Decision is committed. */
  venusOpeningDecision: 'wild' | 'europa_impact' | null;
  /** Slider values keyed by sliderId (extraction rate, shade allocation, etc.). */
  sliderValues: Record<string, number>;
  /** At most one pending phase event per planet at a time. */
  pendingPhaseEvent: PendingPhaseEvent | null;
  /** Event IDs already rolled this playthrough — prevents re-rolling the same event. */
  firedPhaseEventIds: string[];
  /** Cross-planet flags set by this planet's choices and phases. */
  crossPlanetFlagsSet: string[];
  completedPhaseIds: string[];
  /**
   * Arbitrary state flags set by phase-event response outcomes.
   * E.g. 'mars_phase2_sulphur_penalty', 'mars_colony_site_unstable'.
   */
  stateFlags: Record<string, unknown>;
  /** Dyson shade batches currently in transit toward Venus. (Block 26-4) */
  dysonShadeInTransit: DysonShadeOrder[];
  /** Asteroid water deliveries currently in transit toward this planet. (Block 26-4) */
  asteroidDeliveries: AsteroidDelivery[];
  /** Cumulative water delivered to this planet in km³. (Block 26-4) */
  waterLevelKm3: number;
}

/**
 * A phase event currently waiting for a player response.
 * Serialised as part of PlanetTerraformingState.
 */
export interface PendingPhaseEvent {
  eventId: string;
  phaseId: string;
  firedYear: number;
  deadlineYear: number;
  /** null until the player responds (or the deadline auto-applies the ignore outcome). */
  resolvedResponseId: string | null;
}

// ---------------------------------------------------------------------------
// EventBusService payload types
// ---------------------------------------------------------------------------

/** Emitted when a tech node is unlocked on a planet. */
export interface TechUnlockedEvent {
  planetId: string;
  nodeId: string;
}

/** Emitted when a research track starts or resumes on a planet. */
export interface ResearchTrackStartedEvent {
  trackId: string;
  planetId: string;
}

/** Emitted when a terraforming choice is applied on a planet. */
export interface TerraformChoiceEvent {
  planetId: string;
  choiceId: string;
}

/** Emitted when a terraforming phase advances on a planet. */
export interface TerraformPhaseEvent {
  planetId: string;
  phase: number;
}

/** Emitted for bio-phase lifecycle events (started / completed / collapsed). */
export interface BioPhaseEvent {
  planetId: string;
  phaseId: string;
}

/** Emitted when a fork choice is presented to the player. */
export interface ForkPresentedEvent {
  planetId: string;
  techId: string;
}

export interface ResearchHubFocusRequestEvent {
  nodeId?: string;
}

export interface PlanetTransitEvent {
  planetId: string;
  missionId: string;
  departureYear: number;
  arrivalYear: number;
}

export interface PlanetUnlockEvent {
  planetId: string;
  unlockedYear: number;
}

export interface LockedPlanetSelectedEvent {
  planetId: string;
  status: PlanetUnlockStatus;
  arrivalYear?: number;
}
