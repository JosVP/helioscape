import { describe, expect, it } from 'vitest';
import marsEvents from '../../../../../public/data/culture-events/colonization-mars.json';
import venusEvents from '../../../../../public/data/culture-events/colonization-venus.json';
import type { CultureEvent } from '../../models/culture-event.model';
import type { PlanetEconomyQuery } from '../../models/colonization-economy-query.model';
import { economyRow, planetOutpost, planetQuery } from './colonization-economy-test-fixtures';
import { proposeHighlyDevelopedOccurrences } from './colonization-highly-developed';
import type { PreparedHighlyDevelopedHistory } from './colonization-highly-developed';
import { cloudRecord, cloudTraits, freezeData, populationTuning } from './colonization-production-consumption-test-fixtures';
import { populationRegionSize } from './colonization-population-test-fixtures';

function templateFor(planet: 'mars' | 'venus'): CultureEvent {
  const template = (planet === 'mars' ? marsEvents : venusEvents)
    .find(event => event.trigger.milestoneId === 'highly_developed');
  if (!template) throw new Error('Missing authored Highly Developed template');
  return template as CultureEvent;
}

const marsTemplate = templateFor('mars');
const empty: PreparedHighlyDevelopedHistory = { years: {}, queue: [] };
const threshold = (stars: number): number => Math.ceil(stars * populationTuning.softCapacityPerHabitabilityStar
  * populationTuning.tierThresholds.highly_developed);

function queryAt(population = threshold(3), year = 2050, planetId: 'mars' | 'venus' = 'mars'): PlanetEconomyQuery {
  return { ...planetQuery(), planetId, year, settlements: (['agriculture', 'city'] as const).map(focus => {
    const row = economyRow(focus, population);
    if (row.settlement.kind !== 'ordinary') throw new Error('Expected ordinary fixture');
    return { ...row, settlement: { ...row.settlement, planetId, name: `Test ${focus}` },
      regionSize: populationRegionSize(1, planetId, row.settlement.regionId) };
  }) };
}

function propose(query = queryAt(), previous = empty, template = marsTemplate): PreparedHighlyDevelopedHistory {
  const result = proposeHighlyDevelopedOccurrences(query, previous, template);
  if (!result) throw new Error('Expected prepared proposal');
  return result;
}

describe('prepared Highly Developed occurrences (no live annual activation)', () => {
  it.each(['mars', 'venus'] as const)('queues both %s settlements sharing one authored template with distinct context', planet => {
    const query = queryAt(threshold(3), 2050, planet);
    const template = templateFor(planet);
    const result = propose(query, empty, template);
    expect(result.years).toEqual({ 'test-agriculture': 2050, 'test-city': 2050 });
    expect(result.queue).toEqual(query.settlements.map(({ settlement }) => ({ eventId: template.id,
      occurrenceId: `${template.id}:${planet}:${settlement.id}:highly_developed`,
      context: { kind: 'settlement', planetId: planet, settlementId: settlement.id, settlementName: settlement.name },
      queuedAtYear: 2050, priority: template.priority, wasInterrupted: false })));
    expect(new Set(result.queue.map(entry => entry.occurrenceId)).size).toBe(2);
  });

  it('records exactly once through same/subsequent/skipped years, decrease and regrowth after queue resolution', () => {
    const first = propose();
    let history = first;
    for (const [population, year] of [[threshold(3), 2050], [threshold(3), 2051], [1, 2100], [threshold(3), 2200]]) {
      history = propose(queryAt(population, year), history);
      expect(history).toEqual(first);
    }
    const resolved = { years: first.years, queue: [] };
    expect(propose(queryAt(threshold(3), 2300), resolved)).toEqual(resolved);
  });

  it('keeps prototype-like settlement IDs as own permanent history facts', () => {
    const base = queryAt();
    const row = base.settlements[0];
    const query = { ...base, settlements: [{ ...row, settlement: { ...row.settlement, id: '__proto__' } }] };
    const first = propose(query);
    expect(Object.hasOwn(first.years, '__proto__')).toBe(true);
    expect(first.years['__proto__']).toBe(2050);
    expect(propose({ ...query, year: 2100 }, { years: first.years, queue: [] }).queue).toEqual([]);
  });

  it.each([1, 3, 5])('does not award just below the authored %i-star threshold, awards at exactly it', stars => {
    const below = { ...planetQuery(threshold(stars) - 1, stars), year: 2050 };
    expect(propose(below)).toEqual(empty);
    const exact = propose({ ...planetQuery(threshold(stars), stars), year: 2051 });
    expect(exact.queue).toHaveLength(3);
    expect(Object.values(exact.years)).toEqual([2051, 2051, 2051]);
  });

  it('excludes a large cloud while still awarding ordinary Venus settlements', () => {
    const query = queryAt(threshold(3), 2050, 'venus');
    const result = propose({ ...query, settlements: [...query.settlements,
      { settlement: { ...cloudRecord, population: threshold(5) * 10 }, characteristics: cloudTraits,
        regionSize: populationRegionSize(1, 'venus', 'cloud-site') }] },
    empty, templateFor('venus'));
    expect(result.queue).toHaveLength(2);
    expect(Object.hasOwn(result.years, cloudRecord.id)).toBe(false);
    expect(result.queue.some(entry => entry.context.kind === 'settlement'
      && entry.context.settlementId === cloudRecord.id)).toBe(false);
  });

  it('never awards a populous isolated outpost, even without ordinary settlements', () => {
    const result = propose({ ...queryAt(), settlements: [],
      outposts: [{ ...planetOutpost, outpost: { ...planetOutpost.outpost, population: threshold(5) * 10 } }] });
    expect(result).toEqual(empty);
  });

  it('awards zero-star settlements at the sealed-pioneer threshold', () => {
    const sealedThreshold = Math.ceil(populationTuning.zeroHabitabilitySealedCapacity
      * populationTuning.tierThresholds.highly_developed);
    expect(propose(planetQuery(sealedThreshold - 1, 0))).toEqual(empty);
    expect(propose(planetQuery(sealedThreshold, 0)).queue).toHaveLength(3);
  });

  it.each(['missing population tuning', 'missing economy tuning'])('leaves %s approval gated', gate => {
    expect(propose({ ...queryAt(), ...(gate === 'missing population tuning' ? { populationTuning: null } : {}),
      ...(gate === 'missing economy tuning' ? { economyTuning: null } : {}) })).toEqual(empty);
  });

  it('does not mutate or retain aliases to caller query, nested history, queue or authored template', () => {
    const query = freezeData(queryAt());
    const previous = freezeData(propose({ ...queryAt(), settlements: [queryAt().settlements[0]] }));
    const template = freezeData(structuredClone(marsTemplate));
    const before = structuredClone({ query, previous, template });
    const result = propose(query, previous, template);
    expect({ query, previous, template }).toEqual(before);
    expect(result.queue).toHaveLength(2);
    expect(result.years).not.toBe(previous.years);
    expect(result.queue).not.toBe(previous.queue);
    expect(result.queue[0]).not.toBe(previous.queue[0]);
    expect(result.queue[0].context).not.toBe(previous.queue[0].context);
    result.queue[0].queuedAtYear = 9999;
    expect(previous.queue[0].queuedAtYear).toBe(2050);
  });

  it('round-trips both pending occurrences and achievement years through JSON without replay or context refresh', () => {
    const first = propose();
    const saved = JSON.parse(JSON.stringify(first)) as PreparedHighlyDevelopedHistory;
    expect(saved).toEqual(first);
    const renamed = queryAt(threshold(3), 2400);
    const result = propose({ ...renamed, settlements: renamed.settlements.map(row => ({ ...row,
      settlement: { ...row.settlement, name: 'Renamed after achievement' } })) }, saved);
    expect(result).toEqual(first);
    expect(propose(queryAt(1, 2401), result)).toEqual(first);
    expect(propose(queryAt(threshold(3), 2500), result)).toEqual(first);
    expect(propose(queryAt(threshold(3), 2501), { ...saved, queue: [] }).queue).toEqual([]);
  });

  it.each([
    { name: 'nonfinite year', patch: { year: Number.NaN } },
    { name: 'negative reserves', patch: { reserveStock: { food: -1, minerals: 0, components: 0 } } },
    { name: 'duplicate settlements', patch: { settlements: [economyRow('city'), economyRow('city')] } },
    { name: 'wrong planet', patch: { planetId: 'venus' } },
    { name: 'invalid tuning', patch: { populationTuning: { ...populationTuning, softCapacityPerHabitabilityStar: -1 } } },
  ])('rejects supplied query: $name without mutating history', ({ patch }) => {
    const previous = freezeData(propose());
    const before = structuredClone(previous);
    expect(proposeHighlyDevelopedOccurrences({ ...queryAt(), ...patch } as PlanetEconomyQuery,
      previous, marsTemplate)).toBeNull();
    expect(previous).toEqual(before);
  });

  it.each([
    { type: 'scripted' } as const,
    { type: 'colonization_milestone', planet: 'mars', milestoneId: 'civilization' } as const,
    { type: 'colonization_milestone', planet: 'venus', milestoneId: 'highly_developed' } as const,
  ])('rejects incompatible supplied template trigger: %j', trigger => {
    expect(proposeHighlyDevelopedOccurrences(queryAt(), empty, { ...marsTemplate, trigger })).toBeNull();
    expect(empty).toEqual({ years: {}, queue: [] });
  });
});