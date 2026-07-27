import type {
  CompletionCriteria, PhasePathVariant, PhysicalConditionField, PhysicalConditionTargets, SliderUnit,
  TerraformingPlanetId, VisualTargetSet,
} from './terraforming-common.model';
import type {
  AlwaysAvailableOption, TerraformingBoost, TerraformingChoiceDefinition,
} from './terraforming-choice.model';
import type { TerraformingPhaseEvent } from './terraforming-event.model';

export interface TerraformingPhase {
  id: string;
  name: string;
  order: number;
  planetId: TerraformingPlanetId;
  type: 'standard' | 'opening_decision' | 'bio_hook';
  pathVariant?: PhasePathVariant;
  requiresChoice?: boolean;
  narratorDescription: string;
  baseDurationYears: { min: number; max: number };
  completionCriteria: CompletionCriteria;
  completionCultureEventId?: string;
  prerequisitePhaseIds: string[];
  prerequisiteAnyPhaseIds?: string[];
  prerequisiteCrossFlags?: string[];
  choices: TerraformingChoiceDefinition[];
  boosts: TerraformingBoost[];
  events: TerraformingPhaseEvent[];
  visualTargets: Partial<Record<PhasePathVariant, VisualTargetSet>>;
  conditionTargets: Partial<Record<PhasePathVariant, PhysicalConditionTargets>>;
  conditionEffectFields?: PhysicalConditionField[];
}

export interface SliderParam {
  id: string;
  label: string;
  unit: SliderUnit;
  min: number;
  max: number;
  defaultValue: number;
  step: number;
  affectsPhaseId: string;
  description: string;
}

export interface TerraformingPlanetData {
  planetId: TerraformingPlanetId;
  openingDecision: TerraformingPhase | null;
  phases: TerraformingPhase[];
  alwaysAvailable: AlwaysAvailableOption[];
  sliders: SliderParam[];
}

export interface TerraformingData {
  planets: Record<TerraformingPlanetId, TerraformingPlanetData>;
}
