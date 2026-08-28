import type {
  MoonId, NumericRange, TerraformingCost, TerraformingInfrastructureRequirement,
  TerraformingPlanetId, TerraformingTag,
} from './terraforming-common.model';

export interface TerraformingChoiceCrossEffect {
  type: 'flag_set' | 'duration_modifier' | 'resource_bonus';
  targetPlanet: TerraformingPlanetId;
  targetPhaseId?: string;
  description: string;
  flagId?: string;
  modifier?: number;
}

export interface MoonOption {
  moonIds: MoonId[];
  excludedBy: string[];
  commitWindowPhaseId: string;
}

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
  waterCoveragePercentAtTarget?: number;
}

export interface EuropaImpactConfig {
  redirectionYears: number;
  solarDayEarthDays: NumericRange;
  temperatureIncreaseCelsius: number;
  atmospherePressureDeltaAtm: number;
  waterCoveragePercent: number;
}

export interface TerraformingChoiceDefinition {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  durationModifier: number;
  isIrreversible: boolean;
  irreversibilityWarning?: string;
  crossPlanetEffects?: TerraformingChoiceCrossEffect[];
  moonOption?: MoonOption;
  downstreamEffects?: string[];
  availableFromYear?: number;
  prerequisiteActionIds?: string[];
  prerequisiteCrossFlags?: string[];
  requiredInfrastructure?: TerraformingInfrastructureRequirement[];
  setsFlag?: string;
  huntForLifeFlag?: boolean;
  dysonShadeConfig?: DysonShadeConfig;
  asteroidWaterConfig?: AsteroidWaterConfig;
  europaImpactConfig?: EuropaImpactConfig;
}

export interface TerraformingBoost {
  id: string;
  name: string;
  description: string;
  tag?: TerraformingTag;
  cost: TerraformingCost;
  durationAccelerationYears: number;
  applicablePhaseIds: string[];
  prerequisiteChoiceId?: string;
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
  requiredInfrastructure?: TerraformingInfrastructureRequirement[];
  effect: string;
  moonTransitYears?: number;
  isRepeatable: boolean;
  isReversible: boolean;
}
