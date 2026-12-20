import { describe, expect, it } from 'vitest';
import { isPlanetEconomyQuery, isPlanetEconomySettlementRow } from './colonization-economy-query.validation';
import { economyRow, planetOutpost, planetQuery } from '../systems/colonization/colonization-economy-test-fixtures';
import { getPlanetEconomy } from '../systems/colonization/colonization-economy-snapshot';
import { cloudRecord, cloudTraits, hostileData, secondaryRecord, productionRegionSize } from
  '../systems/colonization/colonization-production-consumption-test-fixtures';

describe('strict planet economy query guard', () => {
  const query = planetQuery();
  const row = economyRow('agriculture');
  const cloudRow = { settlement: cloudRecord, characteristics: cloudTraits,
    regionSize: productionRegionSize(1, 'venus') };

  it('accepts plain/null-prototype full query and readonly rows with missing/null dependencies', () => {
    expect(isPlanetEconomyQuery(query)).toBe(true);
    expect(isPlanetEconomyQuery(Object.assign(Object.create(null), query))).toBe(true);
    expect(isPlanetEconomyQuery({ ...query, economyTuning: null, populationTuning: null })).toBe(true);
    expect(isPlanetEconomySettlementRow(Object.assign(Object.create(null), row))).toBe(true);
    expect(isPlanetEconomyQuery({ ...query, settlements: Object.freeze([row]), outposts: Object.freeze([]) })).toBe(true);
  });

  it.each(['planetId', 'year', 'settlements', 'reserveStock', 'outposts'])('requires own enumerable %s data', key => {
    const omitted: Record<string, unknown> = { ...query };
    delete omitted[key];
    for (const value of [omitted, hostileData(query, key), hostileData(query, key, false), { ...query, [key]: undefined }]) {
      expect(isPlanetEconomyQuery(value)).toBe(false);
    }
  });

  it.each([null, [], new Date(), Object.create(query), { ...query, extra: 0 },
    { ...query, [Symbol('extra')]: 0 }, { ...query, planetId: 'earth' }, { ...query, year: -1 },
    { ...query, year: Infinity }, { ...query, year: NaN }, { ...query, reserveStock: { food: 0 } },
    { ...query, reserveStock: { food: 0, minerals: -1, components: 0 } }])
  ('rejects noncontract/invalid query %j', value => expect(isPlanetEconomyQuery(value)).toBe(false));

  it('fractional current years are valid; future founding/establishment/completion facts are not', () => {
    expect(isPlanetEconomyQuery({ ...query, year: 10.5 })).toBe(true);
    expect(isPlanetEconomyQuery({ ...query, settlements: [{ ...row,
      settlement: { ...row.settlement, foundedYear: 11 } }] })).toBe(false);
    expect(isPlanetEconomyQuery({ ...query, year: 0, outposts: [planetOutpost] })).toBe(false);
    expect(isPlanetEconomyQuery({ ...query, outposts: [{ ...planetOutpost,
      outpost: { ...planetOutpost.outpost, findings: [
        { ...planetOutpost.outpost.findings[0], completedYear: 11 },
        ...planetOutpost.outpost.findings.slice(1),
      ] } }] })).toBe(false);
  });

  it('checks all planet ownership, duplicate IDs and ordinary region occupancy', () => {
    for (const settlement of [{ ...row.settlement, planetId: 'venus' },
      { ...economyRow('mining').settlement, id: row.settlement.id },
      { ...economyRow('mining').settlement, regionId: 'test-region-agriculture' }]) {
      expect(isPlanetEconomyQuery({ ...query, settlements: [row, { ...row, settlement }] })).toBe(false);
    }
    expect(isPlanetEconomyQuery({ ...query, outposts: [{ ...planetOutpost,
      outpost: { ...planetOutpost.outpost, planetId: 'pluto' } }] })).toBe(false);
    expect(isPlanetEconomyQuery({ ...query, settlements: [cloudRow] })).toBe(false);
  });

  it('checks cloud/outpost site occupancy and ID overlap before cloud or import gates', () => {
    const venus = { ...query, planetId: 'venus', settlements: [cloudRow] };
    expect(isPlanetEconomyQuery({ ...venus, settlements: [cloudRow, { ...cloudRow,
      settlement: { ...cloudRecord, id: 'different-cloud' } }] })).toBe(false);
    for (const outpost of [{ ...planetOutpost.outpost, planetId: 'venus', id: cloudRecord.id },
      { ...planetOutpost.outpost, planetId: 'venus', siteId: cloudRecord.siteId }]) {
      expect(getPlanetEconomy({ ...venus, outposts: [{ outpost }] }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(isPlanetEconomyQuery({ ...query, outposts: [planetOutpost, planetOutpost] })).toBe(false);
    expect(isPlanetEconomyQuery({ ...query, outposts: [planetOutpost, { ...planetOutpost,
      outpost: { ...planetOutpost.outpost, id: 'different-outpost' } }] })).toBe(false);
    expect(isPlanetEconomyQuery({ ...query, outposts: [{ ...planetOutpost,
      outpost: { ...planetOutpost.outpost, id: row.settlement.id } }] })).toBe(false);
  });

  it('rejects unsafe aggregate residents across ordinary records and isolated outposts', () => {
    const largest = { ...row, settlement: { ...row.settlement, population: Number.MAX_SAFE_INTEGER } };
    expect(isPlanetEconomyQuery({ ...query, settlements: [largest] })).toBe(true);
    expect(isPlanetEconomyQuery({ ...query, settlements: [largest, economyRow('mining', 1)] })).toBe(false);
    expect(isPlanetEconomyQuery({ ...query, settlements: [largest], outposts: [planetOutpost] })).toBe(false);
  });

  it('rejects sparse/accessor/extra/subclass data arrays without executing slot getters', () => {
    const accessor = [row];
    Object.defineProperty(accessor, '0', { enumerable: true, get: (): never => { throw new Error('Do not read'); } });
    const inherited = [row];
    Object.setPrototypeOf(inherited, Object.create(Array.prototype));
    for (const settlements of [new Array(2), [row, undefined], accessor, inherited,
      Object.assign([row], { extra: 1 }), Object.assign([row], { [Symbol('extra')]: 1 })]) {
      expect(isPlanetEconomyQuery({ ...query, settlements })).toBe(false);
    }
    expect(isPlanetEconomyQuery({ ...query, outposts: new Array(1) })).toBe(false);
  });

  it('rejects hostile nested values and malformed later rows before any gate', () => {
    const gated = { ...query, economyTuning: null, populationTuning: null };
    for (const invalid of [undefined, hostileData(row, 'settlement'), hostileData(row, 'characteristics', false),
      { ...row, characteristics: hostileData(row.characteristics, 'fertilityStars') },
      { ...row, secondaryRegionalPotential: undefined }, { ...row, economyTuning: null },
      { ...row, settlement: { ...row.settlement, foundedYear: 11 } }]) {
      expect(getPlanetEconomy({ ...gated, settlements: [row, invalid] }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    for (const invalid of [undefined, { ...planetOutpost, importRates: undefined },
      { ...planetOutpost, importRates: hostileData(planetOutpost.importRates ?? {}, 'food') },
      { ...planetOutpost, outpost: hostileData(planetOutpost.outpost, 'population') }]) {
      expect(getPlanetEconomy({ ...gated, outposts: [planetOutpost, invalid] }))
        .toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
    expect(getPlanetEconomy({ ...query, planetId: 'venus', settlements: [cloudRow, undefined] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(getPlanetEconomy({ ...query, settlements: [{ ...row, settlement: secondaryRecord }, undefined] }))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });

  it('rejects malformed supplied configs before row gates including future/cloud records', () => {
    for (const key of ['economyTuning', 'populationTuning']) {
      for (const value of [undefined, {}, hostileData(query[key === 'economyTuning' ? 'economyTuning' : 'populationTuning'] ?? {}, 'bad')]) {
        expect(getPlanetEconomy({ ...query, planetId: 'venus', settlements: [cloudRow], [key]: value }))
          .toEqual({ status: 'rejected', reason: 'invalid_input' });
      }
    }
  });
});