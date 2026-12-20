import { describe, expect, it } from 'vitest';
import profilesJson from '../../../../../public/data/colonization/profiles.json';
import type { CivilizationProfiles } from '../../models/colonization-contract-config.model';
import type { ColonizationMilestoneQuery, ColonizationMilestoneRead } from '../../models/colonization-milestone-query.model';
import { evaluateColonizationMilestone } from './colonization-milestone';
import { planetQuery, planetOutpost } from './colonization-economy-test-fixtures';
import { populationRegionSize } from './colonization-population-test-fixtures';

const profiles = profilesJson as CivilizationProfiles;
export function milestoneQuery(): ColonizationMilestoneQuery {
  const economy = planetQuery(4_000_000);
  return { economy, isUnlocked: true, venusMirrorsOperational: false, venusSpin: 'unresolved', terminators: [], achievement: null };
}

function venusMilestoneQuery(): ColonizationMilestoneQuery {
  const query = milestoneQuery();
  const economy = { ...query.economy, planetId: 'venus' as const, settlements: query.economy.settlements.map(row =>
    ({ ...row, settlement: { ...row.settlement, planetId: 'venus' as const },
      regionSize: populationRegionSize(1, 'venus', row.regionSize.read.regionId) })) };
  return { ...query, economy, venusMirrorsOperational: false, venusSpin: 'spun' };
}

function read(query: ColonizationMilestoneQuery, definitions = profiles): ColonizationMilestoneRead {
  const result = evaluateColonizationMilestone(query, definitions);
  if (result.status !== 'evaluated') throw new Error(result.status);
  return result;
}

describe('prepared civilization checklist', () => {
  it('requires actual colonization and reports unmet unlock immediately', () => {
    const result = read({ ...milestoneQuery(), isUnlocked: false });
    expect(result.conditions.find(entry => entry.condition.kind === 'colonization_unlocked')?.status).toBe('unmet');
    expect(result.isEligible).toBe(false);
  });

  it.each([0, 9_999_999, 10_000_000, 10_000_001])('checks exact population %s independently of coverage', population => {
    const query = milestoneQuery();
    const settlements = query.economy.settlements.map((row, index) => ({ ...row,
      settlement: { ...row.settlement, population: Math.floor(population / 3) + (index < population % 3 ? 1 : 0) } }));
    const result = read({ ...query, economy: { ...query.economy, settlements } });
    expect(result.conditions[0].status).toBe(population >= 10_000_000 ? 'met' : 'unmet');
    expect(result.population).toBe(population);
  });

  it.each(['food', 'minerals', 'components'] as const)('checks %s coverage just below and at one', resource => {
    for (const ratio of [0.999999, 1]) {
      const query = milestoneQuery();
      const tuning = query.economy.economyTuning;
      if (!tuning) throw new Error('Missing test tuning');
      const production = { ...tuning.productionPerResidentYear,
        [resource]: tuning.productionPerResidentYear[resource] * ratio / 1.2 };
      const result = read({ ...query, economy: { ...query.economy, economyTuning: { ...tuning, productionPerResidentYear: production } } });
      const coverage = result.conditions.find(entry => entry.condition.kind === 'production_coverage' && entry.condition.resource === resource);
      expect(coverage?.status).toBe(ratio === 1 ? 'met' : 'unmet');
      expect(result.conditions.filter(entry => entry.condition.kind === 'production_coverage' && entry.condition.resource !== resource)
        .every(entry => entry.status === 'met')).toBe(true);
    }
  });

  it('ignores reserves as production', () => {
    const query = milestoneQuery();
    const result = read({ ...query, economy: { ...query.economy,
      reserveStock: { food: 1e10, minerals: 1e10, components: 1e10 } } });
    expect(result).toEqual(read(query));
  });

  it('excludes Terminator residents from ordinary coverage demand and production credit', () => {
    const query = venusMilestoneQuery();
    const baseline = read(query);
    const withTerminator = read({ ...query, terminators: [{ id: 'rail-city', population: 1_000_000 }] });
    const coverage = (result: ColonizationMilestoneRead) => result.conditions
      .filter(entry => entry.condition.kind === 'production_coverage');

    expect(withTerminator.population).toBe(baseline.population + 1_000_000);
    expect(coverage(withTerminator)).toEqual(coverage(baseline));
  });

  it('counts outpost residents once without gating ordinary coverage on isolated import approval', () => {
    const query = milestoneQuery();
    const baseline = read(query);
    const result = read({ ...query, economy: { ...query.economy,
      outposts: [{ ...planetOutpost, importRates: null }] } });
    expect(result.population).toBe(baseline.population + planetOutpost.outpost.population);
    expect(result.conditions.filter(entry => entry.condition.kind === 'production_coverage'))
      .toEqual(baseline.conditions.filter(entry => entry.condition.kind === 'production_coverage'));
    expect(result.isEligible).toBe(true);
  });

  it('independently tunes population targets and preserves historical achievement through deficits/profile changes', () => {
    const query = milestoneQuery();
    const result = read({ ...query, isUnlocked: false, achievement: { year: 5, profileId: 'mars' } },
      { ...profiles, mars: { ...profiles.mars, populationTarget: 20_000_000 } });
    expect(result.isEligible).toBe(false);
    expect(result.populationTarget).toBe(20_000_000);
    expect(result.achievement).toEqual({ year: 5, profileId: 'mars' });
    expect(profiles.venus_unspun.populationTarget).toBe(7_000_000);
  });

  it.each(['spun', 'unspun', 'unresolved'] as const)('resolves Venus from physical %s facts, not opening labels', venusSpin => {
    const query = venusMilestoneQuery();
    const result = evaluateColonizationMilestone({ ...query, venusSpin }, profiles);
    if (venusSpin === 'unresolved') expect(result).toEqual({ status: 'approval_required', reason: 'venus_spin' });
    else {
      expect(result.status).toBe('evaluated');
      if (result.status === 'evaluated') expect(result.profileId).toBe(venusSpin === 'spun' ? 'venus_spun' : 'venus_unspun');
    }
  });

  it('switches an unspun world to the spun profile only after mirrors are operational', () => {
    const query = { ...venusMilestoneQuery(), venusSpin: 'unspun' as const,
      achievement: { year: 12, profileId: 'venus_unspun' as const } };
    const before = read(query), after = read({ ...query, venusMirrorsOperational: true });
    expect(before).toMatchObject({ profileId: 'venus_unspun', populationTarget: 7_000_000 });
    expect(after).toMatchObject({ profileId: 'venus_spun', populationTarget: 10_000_000,
      achievement: { year: 12, profileId: 'venus_unspun' } });
    expect(after.conditions.find(entry => entry.condition.kind === 'venus_profile'))
      .toMatchObject({ status: 'met', current: 'mirrors operational' });
    expect(after.conditions.some(entry => entry.condition.kind === 'environment_diversity')).toBe(false);
    expect(after.conditions.some(entry => entry.condition.kind === 'production_coverage'
      && entry.condition.resource === 'minerals')).toBe(true);
  });

  it('rejects incoherent identity, missing facts and foreign history', () => {
    for (const query of [{}, { ...milestoneQuery(), terminators: [{ id: 'x', population: 1 }] },
      { ...milestoneQuery(), achievement: { year: 5, profileId: 'venus_spun' } }]) {
      expect(evaluateColonizationMilestone(query, profiles)).toEqual({ status: 'rejected', reason: 'invalid_input' });
    }
  });
});