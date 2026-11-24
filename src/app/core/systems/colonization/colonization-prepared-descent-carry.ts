import type { PreparedDescentCarry,
  PreparedDescentCarryResult } from '../../models/colonization-prepared-descent.model';
import { isPreparedDescentCarryQuery } from '../../models/colonization-prepared-descent-history.validation';
import { freezeColonizationContracts } from '../../services/data/colonization-contract-freeze';
import { getDescentCandidateEligibility } from './colonization-prepared-descent-candidate';

/** Revalidate candidate and exact civic facts before gates or copies. Never emits a landed
 * ordinary record, resets foundation date, chooses a role or synthesizes achievements.
 */
export function prepareDescentCarry(input: unknown): PreparedDescentCarryResult {
  if (!isPreparedDescentCarryQuery(input)) return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  const eligibility = getDescentCandidateEligibility(input.candidateQuery);
  if (eligibility.status !== 'available') return eligibility;
  const source = input.candidateQuery.currentCloudRecord;
  const proposal: PreparedDescentCarry = { destination: input.candidateQuery.destination,
    descendedYear: input.candidateQuery.requestedLandingYear, landingPolicy: 'approval_required', funding: 'unfunded',
    preservedCivic: { id: source.id, name: source.name, planetId: 'venus', population: source.population,
      foundedYear: source.foundedYear, primaryFocus: source.primaryFocus, originSiteId: source.siteId,
      historicalFacts: input.historicalFacts, historicalCapitalSettlementId: input.historicalCapitalSettlementId } };
  return freezeColonizationContracts({ status: 'proposed', proposal: structuredClone(proposal) });
}