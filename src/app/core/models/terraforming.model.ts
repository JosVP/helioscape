/**
 * Terraforming data model interfaces.
 * Source: docs/GDD/terraforming-options.md v5 (two-path Venus only).
 * All imports are type-only; no runtime logic lives in this file.
 */

export type TerraformingPlanetId = 'mars' | 'venus' | 'earth';

/** Path variant for phases that diverge between Wild Venus and Europa Impact. */
export type PhasePathVariant = 'default' | 'wild_venus' | 'europa_impact';

export type EventSign = 'positive' | 'negative';

/** Design tag for choices/boosts aligned with a playstyle. */
export type TerraformingTag = 'naturalist' | 'architect';

export type CompletionCriteriaType = 'progress_fraction' | 'year_elapsed' | 'cross_planet_flag';

export type SliderUnit = 'percent' | 'rate' | 'count';

export type MoonId = 'ganymede' | 'callisto';

export type ResponseTier = 'best' | 'partial' | 'ignore';

// ---------------------------------------------------------------------------
// Cost & Criteria
// ---------------------------------------------------------------------------

export interface TerraformingCost {
  commonOre?: number;
  rareMetals?: number;
  polarVolatiles?: number;
  /** Ongoing Dyson allocation as a percentage of total output; 0 if one-time. */
  dysonPercent?: number;
  /** Abstract Mercury build queue units (matches mercury-components.json). */
  mercuryComponents?: number;
}

export interface CompletionCriteria {
  type: CompletionCriteriaType;
  /** progress_fraction: 0–1; year_elapsed: number of years into phase. */
  threshold?: number;
  /** cross_planet_flag: the flag id that must be set. */
  flag?: string;
}

// ---------------------------------------------------------------------------
// Visual targets
// ---------------------------------------------------------------------------

/**
 * Per-path end-of-phase visual parameter targets. Keys mirror PlanetVisualParams.
 * Only fields that change in this phase need to be present.
 *
 * NOTE: debrisHaloOpacity is a forward-declared field not yet in PlanetVisualParams —
 * it will be added in the orrery block. The service ignores unknown visual fields.
 */
export interface VisualTargetSet {
  waterGrowthRadius?: number;
  waterOpacity?: number;
  greenGrowthRadius?: number;
  greenOpacity?: number;
  lavaOpacity?: number;
  lavaHueShift?: number;
  cloudOpacity?: number;
  atmosphereDensity?: number;
  atmosphereColor?: string;
  cloudRotationSpeed?: number;
  axisSpinSpeed?: number;
  cityLightsIntensity?: number;
  /** Venus Europa Impact Phase 3 only. Deferred: orrery block adds to PlanetVisualParams. */
  debrisHaloOpacity?: number;
}

// ---------------------------------------------------------------------------
// Physical conditions readout
// ---------------------------------------------------------------------------

export interface PhysicalConditionTargets {
  temperatureCelsius: number;
  pressureAtm: number;
  oceanCoveragePercent: number;
  o2Percent: number;
  co2Percent: number;
  n2Percent: number;
  /** Venus: changes on europa_impact path (~10–20 days). Mars: unchanged ~1.03 days. */
  solarDayEarthDays: number;
}

// ---------------------------------------------------------------------------
// Cross-planet effects
// ---------------------------------------------------------------------------

export interface TerraformingChoiceCrossEffect {
  type: 'flag_set' | 'duration_modifier' | 'resource_bonus';
  targetPlanet: TerraformingPlanetId;
  targetPhaseId?: string;
  description: string;
  flagId?: string;
  modifier?: number;
}

// ---------------------------------------------------------------------------
// Jovian moon commitment
// ---------------------------------------------------------------------------

export interface MoonOption {
  moonIds: MoonId[];
  /** Choice IDs (on any planet) that make this moon commitment unavailable. */
  excludedBy: string[];
  /** The phase during which the commit window is open. */
  commitWindowPhaseId: string;
}

// ---------------------------------------------------------------------------
// Choice definition (data layer)
// Note: renamed from TerraformingChoice to avoid collision with
// planet.model.ts TerraformingChoice (the runtime state interface).
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Dyson Shade and Asteroid Water transit config (Block 26-4)
// ---------------------------------------------------------------------------

export interface DysonShadeConfig {
  transitYears: number;
  costPerUnit: { dysonPercent: number };
  coolingTargetPercent: number;
  boostSteps: number[];
}

export interface AsteroidWaterConfig {
  transitYears: number;
  mineralCostPerUnit: number;
  waterTargetKm3: number;
  waterCapKm3: number;
  boostSteps: number[];
}

export interface TerraformingChoiceDefinition {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  /** Multiplier on baseDurationYears midpoint. 1.0 = no change. */
  durationModifier: number;
  isIrreversible: boolean;
  irreversibilityWarning?: string;
  crossPlanetEffects?: TerraformingChoiceCrossEffect[];
  moonOption?: MoonOption;
  /** Human-readable downstream effects shown in UI tooltip. */
  downstreamEffects?: string[];
  /** Earliest game year this choice can be made. Absent = always available. */
  availableFromYear?: number;
  /** Flag set in GameStateService when this choice is committed. */
  setsFlag?: string;
  /** If true, triggers the Hunt-for-Life unresolved flag mechanic. */
  huntForLifeFlag?: boolean;
  /** Present on the Dyson shade cooling choice. Drives transit mechanics (Block 26-4). */
  dysonShadeConfig?: DysonShadeConfig;
  /** Present on asteroid belt water choices. Drives transit mechanics (Block 26-4). */
  asteroidWaterConfig?: AsteroidWaterConfig;
}

// ---------------------------------------------------------------------------
// Boost definition
// ---------------------------------------------------------------------------

export interface TerraformingBoost {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  /** Years subtracted from effective phase duration when active. */
  durationAccelerationYears: number;
  /** Explicit phase IDs this boost applies to. Never 'all' — always explicit. */
  applicablePhaseIds: string[];
  /** Boost is only available if this choice has been committed. */
  prerequisiteChoiceId?: string;
}

// ---------------------------------------------------------------------------
// Phase events
// ---------------------------------------------------------------------------

export interface EventResponseOption {
  id: string;
  tier: ResponseTier;
  label: string;
  cost?: TerraformingCost;
  /** Positive = phase extends; negative = phase shortens. */
  timelineExtensionPercent?: number;
  /** Ongoing Dyson % required while this response is resolving. */
  dysonCostOngoing?: number;
  /** Freeform effect record; service interprets by event+option id. */
  stateEffect?: Record<string, unknown>;
  /** Option greys out and becomes unavailable after this many game years into the deadline. */
  availableForFirstYears?: number;
  description: string;
}

export interface TerraformingPhaseEvent {
  id: string;
  name: string;
  description: string;
  sign: EventSign;
  /** Choice IDs this event applies to. Use ['all'] for path-agnostic events. */
  applicableChoiceIds: string[];
  /** Relative weight in the phase event pool. Higher = more likely if pool sampled. */
  triggerWeight: number;
  /** Event fires only within this fraction of phase progress (e.g. 0.65 = first 65%). */
  triggerWindowFraction: number;
  /** Game years player has to respond before the ignore outcome applies. */
  deadlineYears: number;
  responseOptions: EventResponseOption[];
  ignoredEffect: {
    extensionPercent: number;
    description: string;
  };
  /** Culture event ID to queue when this event fires. Authored in Block 22-4. */
  cultureEventId?: string;
}

// ---------------------------------------------------------------------------
// Phase definition
// ---------------------------------------------------------------------------

export interface TerraformingPhase {
  id: string;
  name: string;
  /** 0-based. Opening Decision = 0 on Venus; standard phases follow. */
  order: number;
  planetId: TerraformingPlanetId;
  type: 'standard' | 'opening_decision' | 'bio_hook';
  /** Set only when a phase exists on one path variant only. Absent = both paths. */
  pathVariant?: PhasePathVariant;
  /** If true, phase progression/event rolling is frozen until at least one choice is committed. */
  requiresChoice?: boolean;
  narratorDescription: string;
  baseDurationYears: { min: number; max: number };
  completionCriteria: CompletionCriteria;
  /** Culture event ID fired when this phase completes. Authored in Block 22-4. */
  completionCultureEventId?: string;
  /** Phase IDs that must be complete before this phase can begin. */
  prerequisitePhaseIds: string[];
  /** Cross-planet state flags that must be set before this phase can begin. */
  prerequisiteCrossFlags?: string[];
  choices: TerraformingChoiceDefinition[];
  boosts: TerraformingBoost[];
  events: TerraformingPhaseEvent[];
  /**
   * End-of-phase visual parameter targets, keyed by path variant.
   * Use 'default' for values that apply to all paths.
   */
  visualTargets: Partial<Record<PhasePathVariant, VisualTargetSet>>;
  /**
   * Physical condition values at end of phase, keyed by path variant.
   * Used by the planet-panel conditions readout and getValueAtYear() derivation.
   */
  conditionTargets: Partial<Record<PhasePathVariant, PhysicalConditionTargets>>;
}

// ---------------------------------------------------------------------------
// Sliders & always-available options
// ---------------------------------------------------------------------------

export interface SliderParam {
  id: string;
  label: string;
  unit: SliderUnit;
  min: number;
  max: number;
  defaultValue: number;
  step: number;
  /** Which phase's cost/duration this slider drives. */
  affectsPhaseId: string;
  /** Shown as tooltip in the UI. */
  description: string;
}

export interface AlwaysAvailableOption {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  prerequisitePhaseIds?: string[];
  prerequisiteChoiceIds?: string[];
  prerequisiteCrossFlags?: string[];
  /** Human-readable effect description; service interprets by id. */
  effect: string;
  isRepeatable: boolean;
  isReversible: boolean;
}

// ---------------------------------------------------------------------------
// Top-level data shape
// ---------------------------------------------------------------------------

export interface TerraformingPlanetData {
  planetId: TerraformingPlanetId;
  /** Venus only: the Opening Decision (spin choice). Null for Mars and Earth. */
  openingDecision: TerraformingPhase | null;
  phases: TerraformingPhase[];
  alwaysAvailable: AlwaysAvailableOption[];
  sliders: SliderParam[];
}

export interface TerraformingData {
  planets: Record<TerraformingPlanetId, TerraformingPlanetData>;
}
