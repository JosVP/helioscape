import type { PreparedTerminatorReservationQuery } from './colonization-prepared-terminator-reservation.model';
import { hasContractKeys, isContractArray, isContractObject, isIdentityPopulation } from './colonization-contract-validation';
import { isPreparedProjectReferenceRoster } from './colonization-prepared-project-reference.validation';
import { isPreparedTerminatorClaim } from './colonization-prepared-terminator-claim.validation';
import { isTerminatorCityRecord } from './colonization-site.validation';
import { isTerminatorProjectDefinition } from './colonization-special-project.validation';

/** Validate every supplied fact before missing-approval/command checks, including unrelated rows. */
export function isPreparedTerminatorReservationQuery(value: unknown): value is PreparedTerminatorReservationQuery {
  if (!isContractObject(value) || !hasContractKeys(value, ['definition', 'city', 'references', 'identities', 'claim'])
    || !isPreparedTerminatorClaim(value['claim']) || !isPreparedProjectReferenceRoster(value['references'])
    || !isContractArray(value['identities']) || !value['identities'].every(identity =>
      isContractObject(identity) && hasContractKeys(identity,
        ['id', 'name', 'planetId', 'population', 'progress'])
      && isIdentityPopulation(identity))
    || (value['definition'] !== null && !isTerminatorProjectDefinition(value['definition']))
    || (value['city'] !== null && !isTerminatorCityRecord(value['city']))) return false;
  // Array callbacks above validate unknown projections; re-narrow through an explicit local.
  const identities = value['identities'];
  const ids = identities.map(identity => isContractObject(identity) ? identity['id'] : undefined);
  if (new Set(ids).size !== ids.length) return false;
  return value['city'] === null || (isTerminatorCityRecord(value['city'])
    && !ids.includes(value['city'].id)
    && (value['definition'] === null || isTerminatorCityRecord(value['city'], value['definition'])));
}