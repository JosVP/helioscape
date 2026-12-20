import { describe, expect, it } from 'vitest';
import events from '../../../../../public/data/culture-events/colonization-mars.json';
import profilesJson from '../../../../../public/data/colonization/profiles.json';
import type { CivilizationProfiles } from '../../models/colonization-contract-config.model';
import type { CultureEvent } from '../../models/culture-event.model';
import type { PlanetEconomyQuery } from '../../models/colonization-economy-query.model';
import type { PreparedRegionSizeRead } from '../../models/colonization-region-size-catalog.model';
import { isRequiredCivilizationProfiles } from '../../models/colonization-contract-definitions.validation';
import { isPlanetEconomyResult } from '../../models/colonization-economy-query-result.validation';
import { economyRow, planetQuery } from './colonization-economy-test-fixtures';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { proposeHighlyDevelopedOccurrences } from './colonization-highly-developed';
import { evaluateColonizationMilestone } from './colonization-milestone';
import { populationRegionSize } from './colonization-population-test-fixtures';
import { getSettlementTier } from './colonization-tier';

const template = events.find(event => event.trigger.milestoneId === 'highly_developed') as CultureEvent;
if (!template) throw new Error('Missing Highly Developed template');
const profiles: CivilizationProfiles = { ...profilesJson as CivilizationProfiles,
  mars: { ...profilesJson.mars as CivilizationProfiles['mars'], populationTarget: 1 } };
const empty = { years: {}, queue: [] };

function milestoneEconomy(query: PlanetEconomyQuery): PlanetEconomyQuery {
  const source = query.settlements[0], tuning = query.economyTuning;
  if (!tuning) throw new Error('Missing milestone economy tuning');
  // Canonical Mars requires all three goods, not an ordinary_development condition.
  // Coverage stays below one at Developed and above one at Highly Developed.
  const rates = tuning.consumptionPerResidentYear;
  return { ...query, economyTuning: { ...tuning, productionPerResidentYear: {
    food: rates.food * 3 / 1.1, minerals: rates.minerals * 3 / 1.1,
    components: rates.components * 3 / 1.1 } }, settlements: planetQuery(source.settlement.population)
    .settlements.map(row => ({ ...row, characteristics: source.characteristics,
      regionSize: { ...source.regionSize, read: { ...source.regionSize.read,
        regionId: row.regionSize.read.regionId } } })) };
}

function queryAt(population: number, multiplier = 1): PlanetEconomyQuery {
  const row = economyRow('agriculture', population);
  return { ...planetQuery(), year: 2050, settlements: [{ ...row,
    regionSize: populationRegionSize(multiplier, 'mars', row.regionSize.read.regionId) }] };
}

function unavailable(query: PlanetEconomyQuery): PreparedRegionSizeRead {
  const read = query.settlements[0].regionSize.read;
  return { purpose: 'real-map-unavailable', read: { status: 'unavailable', reason: 'absent-authority',
    mapId: read.mapId, planetId: read.planetId, regionId: read.regionId, groupId: read.groupId } };
}

describe('C3 scaled economy / tier / Highly Developed consumers', () => {
  it('retains the required reference-profile checklist', () => {
    expect(isRequiredCivilizationProfiles(profiles)).toBe(true);
  });

  it.each([0.7, 1, 1.5])('agrees below, at and above size %s threshold', multiplier => {
    const capacity = 2_250_000 * multiplier;
    const threshold = Math.ceil(capacity * 0.75);
    for (const population of [threshold - 1, threshold, threshold + 1]) {
      const query = queryAt(population, multiplier), row = query.settlements[0];
      const tier = getSettlementTier({ settlement: row.settlement, regionSize: row.regionSize,
        habitabilityStars: row.characteristics.habitabilityStars,
        populationTuning: query.populationTuning, economyTuning: query.economyTuning });
      expect(tier).toMatchObject({ status: 'ready', softCapacity: capacity,
        capacityFactors: { sizeMultiplier: multiplier },
        tier: population < threshold ? 'developed' : 'highly_developed' });
      const economy = getPlanetEconomy(query);
      expect(isPlanetEconomyResult(economy)).toBe(true);
      if (economy.status !== 'ready' || tier.status !== 'ready') throw new Error('Expected scaled readiness');
      expect(economy.snapshot.annualProduction.food).toBeCloseTo(population * 1.2 * tier.outputModifier, 6);
      expect(economy.snapshot.annualConsumption.food).toBe(Math.ceil(population * 0.4));
      const history = proposeHighlyDevelopedOccurrences(query, empty, template);
      expect(history?.queue).toHaveLength(population < threshold ? 0 : 1);
      const milestone = evaluateColonizationMilestone({ economy: milestoneEconomy(query), isUnlocked: true,
        venusMirrorsOperational: false, venusSpin: 'unresolved', terminators: [], achievement: null }, profiles);
      expect(milestone).toMatchObject({ status: 'evaluated', isEligible: population >= threshold });
    }
  });

  it('unavailable size gates economy and milestone; existing occurrence history stays permanent', () => {
    const query = queryAt(4_000_000);
    const history = proposeHighlyDevelopedOccurrences(query, empty, template);
    if (!history) throw new Error('Expected initial history');
    const gated = { ...query, year: 2100, settlements: query.settlements.map(row => ({ ...row,
      regionSize: unavailable(query) })) };
    expect(getPlanetEconomy(gated)).toEqual({ status: 'approval_required', reason: 'region_size' });
    expect(proposeHighlyDevelopedOccurrences(gated, empty, template)).toEqual(empty);
    expect(proposeHighlyDevelopedOccurrences(gated, history, template)).toEqual(history);
    expect(evaluateColonizationMilestone({ economy: milestoneEconomy(gated), isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'unresolved',
      terminators: [], achievement: { year: 2050, profileId: 'mars' } }, profiles))
      .toMatchObject({ status: 'evaluated', isEligible: false,
        achievement: { year: 2050, profileId: 'mars' },
        conditions: [{ status: 'met' }, { status: 'met' }, { status: 'approval_required' },
          { status: 'approval_required' }, { status: 'approval_required' }] });
  });

  it('zero-star settlements use fixed thresholds; later size downgrades do not erase history', () => {
    const query = queryAt(1_700_000);
    const history = proposeHighlyDevelopedOccurrences(query, empty, template);
    expect(history?.queue).toHaveLength(1);
    if (!history) throw new Error('Expected initial history');
    const larger = { ...queryAt(1_700_000, 1.5), year: 2100 };
    expect(proposeHighlyDevelopedOccurrences(larger, empty, template)).toEqual(empty);
    expect(proposeHighlyDevelopedOccurrences(larger, history, template)).toEqual(history);
    const zero = { ...query, settlements: query.settlements.map(row => ({ ...row,
      characteristics: { ...row.characteristics, habitabilityStars: 0 } })) };
    for (const multiplier of [0.7, 1, 1.5]) {
      for (const [population, expectedTier] of [[187_499, 'developed'], [187_500, 'highly_developed']] as const) {
        const base = queryAt(population, multiplier);
        const zeroAtThreshold = { ...base, settlements: base.settlements.map(row => ({ ...row,
          characteristics: { ...row.characteristics, habitabilityStars: 0 } })) };
        const row = zeroAtThreshold.settlements[0];
        expect(getSettlementTier({ settlement: row.settlement, regionSize: row.regionSize,
          habitabilityStars: 0, populationTuning: zeroAtThreshold.populationTuning,
          economyTuning: zeroAtThreshold.economyTuning }))
          .toMatchObject({ status: 'ready', tier: expectedTier, softCapacity: 250_000 });
        expect(getPlanetEconomy(zeroAtThreshold)).toMatchObject({ status: 'ready' });
        expect(proposeHighlyDevelopedOccurrences(zeroAtThreshold, empty, template)?.queue)
          .toHaveLength(expectedTier === 'highly_developed' ? 1 : 0);
      }
    }
    expect(evaluateColonizationMilestone({ economy: milestoneEconomy(zero), isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'unresolved',
      terminators: [], achievement: null }, profiles)).toMatchObject({ status: 'evaluated', isEligible: false });
  });

  it('missing, malformed and foreign size cannot award or hide behind tuning gates', () => {
    const query = queryAt(4_000_000), row = query.settlements[0];
    const { regionSize: removed, ...missing } = row;
    expect(removed).toBeDefined();
    const invalidRows = [missing, { ...row, regionSize: undefined }, { ...row, regionSize: {} },
      { ...row, regionSize: populationRegionSize(1, 'venus', row.regionSize.read.regionId) },
      { ...row, regionSize: populationRegionSize(1, 'mars', 'foreign') },
      { ...row, regionSize: populationRegionSize(0, 'mars', row.regionSize.read.regionId) }];
    for (const invalid of invalidRows) {
      const input = { ...query, populationTuning: null, settlements: [invalid] };
      expect(getPlanetEconomy(input)).toEqual({ status: 'rejected', reason: 'invalid_input' });
      expect(proposeHighlyDevelopedOccurrences(input as PlanetEconomyQuery, empty, template)).toBeNull();
      expect(evaluateColonizationMilestone({ economy: input, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'unresolved',
        terminators: [], achievement: null }, profiles)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });

  it('closing births/arrivals and size forecasts cannot rewrite preceding interval facts', () => {
    const previous = queryAt(1_000_000, 1.5), before = getPlanetEconomy(previous);
    const closing = getPlanetEconomy({ ...queryAt(2_000_000, 0.7), year: 2051 });
    expect(before).toMatchObject({ status: 'ready', snapshot: {
      annualProduction: { food: 960_000 }, annualConsumption: { food: 400_000 } } });
    expect(closing).toMatchObject({ status: 'ready', snapshot: {
      annualProduction: { food: 2_880_000 }, annualConsumption: { food: 800_000 } } });
    expect(getPlanetEconomy(previous)).toEqual(before);
  });
});