import type { MercuryDestinationId } from './mercury-destination.model';

export type TerraformingPlanetId = 'mars' | 'venus' | 'earth';
export type PhasePathVariant = 'default' | 'wild_venus' | 'europa_impact';
export type EventSign = 'positive' | 'negative';
export type TerraformingTag = 'naturalist' | 'architect';
export type CompletionCriteriaType = 'progress_fraction' | 'year_elapsed' | 'cross_planet_flag';
export type SliderUnit = 'percent' | 'rate' | 'count';
export type MoonId = 'europa' | 'ganymede' | 'callisto';
export type ResponseTier = 'best' | 'partial' | 'ignore';
export type PhysicalConditionField =
  | 'temperatureCelsius'
  | 'pressureAtm'
  | 'oceanCoveragePercent'
  | 'o2Percent'
  | 'co2Percent'
  | 'n2Percent';

export interface NumericRange {
  min: number;
  max: number;
}

export interface TerraformingCost {
  commonOre?: number;
  rareMetals?: number;
  polarVolatiles?: number;
  dysonPercent?: number;
  mercuryComponents?: number;
}

export interface TerraformingInfrastructureRequirement {
  readonly componentId: string;
  readonly targetId: MercuryDestinationId;
  readonly count?: number;
  readonly waivedByChoiceIds?: readonly string[];
}

export interface CompletionCriteria {
  type: CompletionCriteriaType;
  threshold?: number;
  flag?: string;
}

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
  debrisHaloOpacity?: number;
}

export interface PhysicalConditionTargets {
  temperatureCelsius: number;
  pressureAtm: number;
  oceanCoveragePercent: number;
  o2Percent: number;
  co2Percent: number;
  n2Percent: number;
  solarDayEarthDays: number;
}
