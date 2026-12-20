import { isContractArray, isPopulationCount } from './colonization-contract-validation';
import type { PlanetEconomyQuery } from './colonization-economy-query.model';

/** Reject subclass/prototype-supplied array behaviour as well as sparse/accessor/extra slots. */
export function isEconomyDataArray(value: unknown): value is readonly unknown[] {
  return isContractArray(value) && Object.getPrototypeOf(value) === Array.prototype;
}

/** Called only after every row, record and dependency passed structural data guards. */
export function hasCoherentPlanetEconomyFacts(query: PlanetEconomyQuery): boolean {
  if (query.cloudPopulationConfig != null && query.planetId !== 'venus') return false;
  const identities = new Set<string>();
  const locations = new Set<string>();
  let population = 0;
  for (const record of [...query.settlements.map(row => row.settlement), ...query.cloudSettlements ?? []]) {
    const location = record.kind === 'ordinary' ? `region:${record.regionId}` : `site:${record.siteId}`;
    if (record.planetId !== query.planetId || record.foundedYear > query.year
      || identities.has(record.id) || locations.has(location)) return false;
    identities.add(record.id);
    locations.add(location);
    population += record.population;
    if (!isPopulationCount(population)) return false;
  }
  for (const row of query.outposts) {
    const record = row.outpost;
    const location = `site:${record.siteId}`;
    if (record.planetId !== query.planetId || record.establishedYear > query.year
      || record.findings.some(finding => finding.completedYear !== null && finding.completedYear > query.year)
      || identities.has(record.id) || locations.has(location)) return false;
    identities.add(record.id);
    locations.add(location);
    population += record.population;
    if (!isPopulationCount(population)) return false;
  }
  return true;
}