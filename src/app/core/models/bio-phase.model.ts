/**
 * Bio Ecosystem Composer data model interfaces.
 * Describes organisms, composition slots, and per-planet composer runtime state.
 */

// ---------------------------------------------------------------------------
// Data-layer types (mirrors JSON shapes)
// ---------------------------------------------------------------------------

export type OrganismTier =
  | 'producer'
  | 'decomposer'
  | 'consumer_herbivore'
  | 'consumer_omnivore'
  | 'apex';

export type OrganismUnlockKind = 'always' | 'tech_completed' | 'phase_id_complete';

export interface OrganismUnlockCondition {
  kind: OrganismUnlockKind;
  /** tech_completed: tech id; phase_id_complete: phase id */
  phaseId?: string;
  techId?: string;
}

export interface OrganismTolerances {
  temperatureCelsiusMin: number;
  temperatureCelsiusMax: number;
  pressureAtmMin: number;
  o2PercentMin: number;
  moistureRequired: boolean;
}

export interface Organism {
  id: string;
  name: string;
  tier: OrganismTier;
  description: string;
  tolerances: OrganismTolerances;
  /** 0–1 added to total stability when organism is in tolerance. */
  stabilityContribution: number;
  unlockCondition: OrganismUnlockCondition;
  narratorLine: string;
}

// ---------------------------------------------------------------------------
// Composer config (comes from bio-phases.json composerConfig section)
// ---------------------------------------------------------------------------

export interface CompositionSlotDef {
  id: string;
  tier: OrganismTier;
  required: boolean;
}

export interface ProgressionMilestoneDef {
  fraction: number;
  cultureEventId: string;
}

export interface BioComposerPlanetConfig {
  prerequisitePhaseId: string;
  compositionDurationYears: number;
  compositionSlots: CompositionSlotDef[];
  progressionMilestones: ProgressionMilestoneDef[];
}

// ---------------------------------------------------------------------------
// Runtime state (serialised into SerializedGameState.bioComposer)
// ---------------------------------------------------------------------------

export interface CompositionSlot {
  id: string;
  tier: OrganismTier;
  required: boolean;
  /** null = empty slot */
  assignedOrganismId: string | null;
}

export interface PlanetBioComposerState {
  planetId: string;
  slots: CompositionSlot[];
  committed: boolean;
  progressFraction: number;
  progressStartYear: number;
  progressDurationYears: number;
  firedMilestoneIds: string[];
}
