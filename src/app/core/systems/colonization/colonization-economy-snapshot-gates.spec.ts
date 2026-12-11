import { describe, expect, it } from 'vitest';
import { getPlanetEconomy } from './colonization-economy-snapshot';
import { economyRow, planetOutpost, planetQuery } from './colonization-economy-test-fixtures';
import { cloudRecord, cloudTraits, economyTuning, secondaryRecord, terminatorRecord, productionRegionSize } from
  './colonization-production-consumption-test-fixtures';

describe('snapshot approvals and finite arithmetic', () => {
  it.each(['economyTuning', 'populationTuning'] as const)('missing/null %s gates even empty worlds; undefined rejects', key => {
    const omitted = { ...planetQuery(), settlements: [] };
    delete omitted[key];
    const reason = key === 'economyTuning' ? 'economy_tuning' : 'population_tuning';
    expect(getPlanetEconomy(omitted)).toEqual({ status: 'approval_required', reason });
    expect(getPlanetEconomy({ ...omitted, [key]: null })).toEqual({ status: 'approval_required', reason });
    expect(getPlanetEconomy({ ...omitted, [key]: undefined })).toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('outpost missing/null import tuning gates, never substitutes ordinary tuning', () => {
    const outpost = { outpost: planetOutpost.outpost };
    for (const row of [outpost, { ...outpost, importRates: null }]) {
      expect(getPlanetEconomy({ ...planetQuery(), outposts: [row] }))
        .toEqual({ status: 'approval_required', reason: 'outpost_import_tuning' });
    }
  });

  it('D3 derives secondary potential without a caller dependency', () => {
    expect(getPlanetEconomy({ ...planetQuery(), settlements: [economyRow('city'),
      { ...economyRow('agriculture'), settlement: secondaryRecord, regionSize: productionRegionSize() }] }).status)
      .toBe('ready');
  });

  it('zero Fertility produces zero; zero Habitability needs size policy', () => {
    const row = economyRow('agriculture');
    expect(getPlanetEconomy({ ...planetQuery(), settlements: [{ ...row,
      characteristics: { ...row.characteristics, fertilityStars: 0 } }] }))
      .toMatchObject({ status: 'ready', snapshot: { annualProduction: { food: 0 } } });
    expect(getPlanetEconomy({ ...planetQuery(), settlements: [{ ...row,
      characteristics: { ...row.characteristics, habitabilityStars: 0 } }] }))
      .toEqual({ status: 'approval_required', reason: 'zero_star_size_policy' });
  });

  it('cloud development gates entire Venus pool; never invents a tier or import penalty', () => {
    expect(getPlanetEconomy({ ...planetQuery(), planetId: 'venus', settlements: [
      { settlement: cloudRecord, characteristics: cloudTraits, regionSize: productionRegionSize(1, 'venus') }] }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
  });

  it('Terminator is unsupported, never counted as ordinary', () => {
    expect(getPlanetEconomy({ ...planetQuery(), planetId: 'venus', settlements: [
      { settlement: terminatorRecord, characteristics: cloudTraits }] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it.each([
    { productionPerResidentYear: { food: 1e302, minerals: 0, components: 0 } },
    { consumptionPerResidentYear: { food: 1e302, minerals: 0, components: 0 } },
    { reserveCapacityConsumptionRatio: Number.MAX_VALUE },
    { consumptionPerResidentYear: { food: 1e-310, minerals: 1, components: 0.1 } },
  ])('rejects finite-input aggregate/capacity/coverage overflow %j', changes => {
    const rows = Array.from({ length: 3 }, (_, index) => {
      const row = economyRow('agriculture');
      return { ...row, settlement: { ...row.settlement, id: `overflow-${index}`, regionId: `overflow-${index}` },
        regionSize: productionRegionSize(1, 'mars', `overflow-${index}`) };
    });
    expect(getPlanetEconomy({ ...planetQuery(), settlements: rows, economyTuning: { ...economyTuning, ...changes } }))
      .toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });

  it('outpost aggregate overflow rejects instead of leaking infinite import costs', () => {
    const outposts = Array.from({ length: 3 }, (_, index) => ({ ...planetOutpost,
      outpost: { ...planetOutpost.outpost, id: `outpost-${index}`, siteId: `outpost-site-${index}`, population: 1 },
      importRates: { food: 1e308, components: 0 } }));
    expect(getPlanetEconomy({ ...planetQuery(), outposts })).toEqual({ status: 'rejected', reason: 'arithmetic_overflow' });
  });
});