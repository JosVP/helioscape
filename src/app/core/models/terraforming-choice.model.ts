import type {
  NumericRange, TerraformingCost, TerraformingInfrastructureRequirement,
  TerraformingPlanetId, TerraformingTag,
} from './terraforming-common.model';
import type { JovianExportSourceId, JovianMoonDestinationId } from './jovian-moon-state.model';

export interface TerraformingChoiceCrossEffect {
  type: 'flag_set' | 'duration_modifier' | 'resource_bonus';
  targetPlanet: TerraformingPlanetId;
  targetPhaseId?: string;
  description: string;
  flagId?: string;
  modifier?: number;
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
  controlledCoverageCap: { min: number; max: number };
}

export interface EuropaImpactConfig {
  moonId: JovianExportSourceId;
  costMultiplier: number;
  lifeAssessment: string;
  redirectionYears: number;
  solarDayEarthDays: NumericRange;
  coolingExtensionYears: number;
  temperatureIncreaseCelsius: number;
  atmospherePressureDeltaAtm: number;
  waterCoveragePercent: NumericRange;
}

export interface JovianExportConfig {
  readonly source: JovianExportSourceId;
  readonly destination: JovianMoonDestinationId;
  readonly extractionRate: number;
  readonly requiredWaterTarget: number;
  readonly safetyRating: number;
  readonly outputRating: number;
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
  jovianExportConfig?: JovianExportConfig;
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
  requiresUnspunVenus?: boolean;
  requiredInfrastructure?: TerraformingInfrastructureRequirement[];
  effect: string;
  isRepeatable: boolean;
  isReversible: boolean;
}
