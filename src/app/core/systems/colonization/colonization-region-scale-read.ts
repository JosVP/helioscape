import { hasContractKeys, isContractId, isContractObject } from '../../models/colonization-contract-validation';
import type { OrdinaryPopulationCapacityResult } from '../../models/colonization-population-capacity.model';
import type { PreparedRegionScaleRead } from '../../models/colonization-region-scale.model';
import { isPreparedRegionScaleFacts } from '../../models/colonization-region-scale.validation';
import { resolveOrdinaryPopulationCapacity } from './colonization-population-capacity';

function invalidRead(): PreparedRegionScaleRead {
  return Object.freeze({ regionSize: null,
    current: Object.freeze({ status: 'rejected', reason: 'invalid_input' }), forecast: null });
}

function freezeCapacity(result: OrdinaryPopulationCapacityResult): OrdinaryPopulationCapacityResult {
  return result.status === 'ready'
    ? Object.freeze({ ...result, factors: Object.freeze({ ...result.factors }) })
    : Object.freeze({ ...result });
}

/** Pure prepared read. No focus, inferred forecast, extra size factor or live permission. */
export function getPreparedRegionScaleRead(input: unknown): PreparedRegionScaleRead {
  try {
    if (!isContractObject(input) || !hasContractKeys(input, ['planetId', 'regionId', 'regionScale',
      'currentHabitabilityStars', 'forecastHabitabilityStars'])
      || (input['planetId'] !== 'mars' && input['planetId'] !== 'venus')
      || !isContractId(input['regionId']) || !isPreparedRegionScaleFacts(input['regionScale'])) return invalidRead();
    const facts = input['regionScale'];
    if (facts.regionSize.read.planetId !== input['planetId']
      || facts.regionSize.read.regionId !== input['regionId']) return invalidRead();
    const regionSize = Object.freeze({ purpose: facts.regionSize.purpose,
      read: Object.freeze({ ...facts.regionSize.read }) });
    const populationTuning = facts.populationTuning === null ? null : Object.freeze({
      ...facts.populationTuning,
      tierThresholds: Object.freeze({ ...facts.populationTuning.tierThresholds }),
      regionSize: Object.freeze({ ...facts.populationTuning.regionSize }),
    });
    const common = { planetId: input['planetId'], regionId: input['regionId'], regionSize, populationTuning };
    // Stars intentionally bypass the base guard: each C invocation owns its own invalid-input gate.
    const current = freezeCapacity(resolveOrdinaryPopulationCapacity({ ...common,
      habitabilityStars: input['currentHabitabilityStars'] }));
    const forecast = input['forecastHabitabilityStars'] === null ? null
      : freezeCapacity(resolveOrdinaryPopulationCapacity({ ...common,
        habitabilityStars: input['forecastHabitabilityStars'] }));
    return Object.freeze({ regionSize, current, forecast });
  } catch {
    return invalidRead();
  }
}