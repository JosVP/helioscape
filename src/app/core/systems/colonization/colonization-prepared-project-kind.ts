import type { PreparedProjectLookupResult } from '../../models/colonization-prepared-project-reference.model';
import { getPreparedProjectReferenceId, isPreparedProjectLookupQuery } from '../../models/colonization-prepared-project-reference.validation';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';

/** Isolated lookup only. Not wired to MercuryBuildYearProcessorService delivery dispatch. */
export function resolvePreparedProjectKind(input: unknown): PreparedProjectLookupResult {
  if (!isPreparedProjectLookupQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const reference = input.references.find(item => getPreparedProjectReferenceId(item) === input.projectId);
  if (!reference) return Object.freeze({ status: 'unknown' });
  return freezeColonizationContracts({ status: 'resolved', kind: reference.kind, reference: structuredClone(reference) });
}