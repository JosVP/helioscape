import type { CloudNaturalGrowthResult, NaturalGrowthResult } from '../../models/colonization-natural-growth.model';
import type { CloudAnnualGrowthCandidate, OrdinaryAnnualGrowthCandidate,
  TerminatorAnnualGrowthCandidate } from '../../models/colonization-annual-economy.model';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from '../../models/colonization-settlement.model';
import type { TerminatorCityRecord } from '../../models/colonization-site.model';
import type { ColonyNaturalGrowthTuning } from '../../models/colonization-natural-growth.model';
import type { ColonyPopulationTuning } from '../../models/colonization-population-tuning.model';
import type { PreparedRegionSizeRead } from '../../models/colonization-region-size-catalog.model';
import type { RegionCharacteristicSnapshot } from '../../models/colonization-characteristics.model';
import { getCloudNaturalGrowthIncrement, getNaturalGrowthIncrement,
  getTerminatorNaturalGrowthIncrement } from './colonization-natural-growth';

/** Builds an unpaid proposal; annual settlement decides whether whole residents can be credited. */
export function getColonizationAnnualGrowthCandidate(
  settlement: OrdinarySettlementRecord,
  characteristics: RegionCharacteristicSnapshot,
  regionSize: PreparedRegionSizeRead,
  populationTuning: ColonyPopulationTuning,
  growthTuning: ColonyNaturalGrowthTuning,
): OrdinaryAnnualGrowthCandidate | null {
  const proposal: NaturalGrowthResult = getNaturalGrowthIncrement({
    kind: 'ordinary',
    planetId: settlement.planetId,
    regionId: settlement.regionId,
    regionSize,
    population: settlement.population,
    habitabilityStars: characteristics.habitabilityStars,
    primaryFocus: settlement.primaryFocus,
    populationTuning,
    growthTuning,
  });
  if (proposal.status !== 'proposed') return null;
  const total = settlement.progress.naturalGrowth + proposal.increment;
  if (!Number.isFinite(total) || total < 0 || total > Number.MAX_SAFE_INTEGER) return null;
  const wholeResidents = Math.floor(total);
  return {
    kind: 'ordinary',
    planetId: settlement.planetId,
    settlementId: settlement.id,
    wholeResidents,
    fractionalProgress: total - wholeResidents,
  };
}

export function getCloudAnnualGrowthCandidate(
  settlement: CloudSettlementRecord,
  hardCapacity: number,
  incomingResidents: number,
  growthTuning: ColonyNaturalGrowthTuning,
): CloudAnnualGrowthCandidate | null {
  const proposal: CloudNaturalGrowthResult = getCloudNaturalGrowthIncrement({
    kind: 'cloud', population: settlement.population, incomingResidents, hardCapacity, growthTuning,
  });
  if (proposal.status !== 'proposed') return null;
  const availableCapacity = hardCapacity - settlement.population - incomingResidents;
  if (availableCapacity < 0) return null;
  if (availableCapacity === 0) {
    return { kind: 'cloud', planetId: settlement.planetId, settlementId: settlement.id,
      wholeResidents: 0, fractionalProgress: settlement.progress.naturalGrowth,
      hardCapacity, incomingResidents };
  }
  const total = settlement.progress.naturalGrowth + proposal.increment;
  if (!Number.isFinite(total) || total < 0 || total > Number.MAX_SAFE_INTEGER) return null;
  const proposedWhole = Math.floor(total);
  return {
    kind: 'cloud',
    planetId: settlement.planetId,
    settlementId: settlement.id,
    wholeResidents: Math.min(proposedWhole, availableCapacity),
    fractionalProgress: total - proposedWhole,
    hardCapacity,
    incomingResidents,
  };
}

export function getTerminatorAnnualGrowthCandidate(
  city: TerminatorCityRecord,
  capacity: number,
  incomingResidents: number,
  growthTuning: ColonyNaturalGrowthTuning,
): TerminatorAnnualGrowthCandidate | null {
  if (!Number.isSafeInteger(capacity) || capacity <= 0 || !Number.isSafeInteger(incomingResidents)
    || incomingResidents < 0 || city.population > capacity
    || incomingResidents > capacity - city.population) return null;
  const availableCapacity = capacity - city.population - incomingResidents;
  if (availableCapacity === 0) {
    return { kind: 'terminator', planetId: 'venus', settlementId: city.id, wholeResidents: 0,
      fractionalProgress: city.progress.naturalGrowth, capacity, incomingResidents };
  }
  const proposal = getTerminatorNaturalGrowthIncrement({
    kind: 'terminator', population: city.population, incomingResidents, capacity, growthTuning,
  });
  if (proposal.status !== 'proposed') return null;
  const total = city.progress.naturalGrowth + proposal.increment;
  if (!Number.isFinite(total) || total < 0 || total > Number.MAX_SAFE_INTEGER) return null;
  const proposedWhole = Math.floor(total);
  return {
    kind: 'terminator',
    planetId: 'venus',
    settlementId: city.id,
    wholeResidents: Math.min(proposedWhole, availableCapacity),
    fractionalProgress: total - proposedWhole,
    capacity,
    incomingResidents,
  };
}
