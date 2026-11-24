import type { PreparedTerminatorCountResult } from '../../models/colonization-prepared-terminator-capacity.model';
import { isPreparedTerminatorCapacityQuery } from '../../models/colonization-prepared-terminator-capacity.validation';

/** Completed modules alone supply capacity; pending claims only reserve module slots. */
export function getPreparedTerminatorCapacity(input: unknown): PreparedTerminatorCountResult {
  if (!isPreparedTerminatorCapacityQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  if (input.definition === null) return Object.freeze({ status: 'approval_required', reason: 'terminator_definition' });
  return Object.freeze({ status: 'ready', value: input.definition.basePopulationCapacity
    + input.city.expansionModules * input.definition.expansionPopulationCapacity });
}

export function getPreparedTerminatorExpansionSlots(input: unknown): PreparedTerminatorCountResult {
  if (!isPreparedTerminatorCapacityQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  if (input.definition === null) return Object.freeze({ status: 'approval_required', reason: 'terminator_definition' });
  return Object.freeze({ status: 'ready', value: input.definition.maximumExpansionModules
    - input.city.expansionModules - input.pendingExpansions.length });
}