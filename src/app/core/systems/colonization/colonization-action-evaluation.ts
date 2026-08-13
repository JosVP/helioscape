import type {
  ColonizationActionBlockReason, ColonizationActionEvaluation, InvestmentPreset, ResourceStore,
} from '@app/core/models';

const ZERO_RESOURCES: Readonly<ResourceStore> = {
  commonOre: 0, rareMetals: 0, polarVolatiles: 0,
};

const REASON_LABELS: Readonly<Record<ColonizationActionBlockReason, string>> = {
  colonization_locked: 'Colonization prerequisites are not complete.',
  settlement_type_locked: 'This settlement type is not unlocked.',
  unknown_region: 'Selected region is unavailable.',
  region_occupied: 'Region already has a settlement or active commitment.',
  strategic_leap_blocked: 'Region must be reached through connected expansion.',
  invalid_settlers: 'Choose a valid settler allocation.',
  invalid_investment_preset: 'Choose a valid Mercury investment preset.',
  insufficient_settlers: 'Not enough settlers are available.',
  insufficient_mercury_resources: 'Mercury lacks one or more required resources.',
  duplicate_commitment: 'This settlement already has an active commitment.',
  unknown_settlement: 'Selected settlement is unavailable.',
  invalid_development_stage: 'Settlement cannot consolidate to that stage.',
  invalid_settlement_name: 'Choose a valid settlement name.',
  duplicate_settlement_name: 'Choose a name not already used on this planet.',
  threshold_not_reached: 'Allocate enough settlers to reach the next threshold.',
};

export type EvaluationBase = Pick<ColonizationActionEvaluation,
  'mercuryCost' | 'baseMercuryCost' | 'durationYears' | 'isAdjacent' |
  'isStrategicLeap' | 'connectionCostMultiplier' | 'industryDiscountRate'>;

export function fallbackEconomy(preset: InvestmentPreset): EvaluationBase {
  return { mercuryCost: preset.mercuryCost, baseMercuryCost: preset.mercuryCost,
    durationYears: 0, isAdjacent: false, isStrategicLeap: false,
    connectionCostMultiplier: 1, industryDiscountRate: 0 };
}

export function blocked(reason: ColonizationActionBlockReason,
  base: EvaluationBase = { mercuryCost: ZERO_RESOURCES, baseMercuryCost: ZERO_RESOURCES,
    durationYears: 0, isAdjacent: false, isStrategicLeap: false,
    connectionCostMultiplier: 1, industryDiscountRate: 0 },
  customLabel?: string): ColonizationActionEvaluation {
  return { ...base, isValid: false, reason, reasonLabel: customLabel ?? REASON_LABELS[reason] };
}

export function valid(base: EvaluationBase): ColonizationActionEvaluation {
  return { ...base, isValid: true, reason: null, reasonLabel: null };
}
