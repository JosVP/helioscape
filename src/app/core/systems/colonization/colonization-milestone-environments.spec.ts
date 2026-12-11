import { describe, expect, it } from 'vitest';
import profilesJson from '../../../../../public/data/colonization/profiles.json';
import type { CivilizationProfiles } from '../../models/colonization-contract-config.model';
import type { ColonizationMilestoneQuery } from '../../models/colonization-milestone-query.model';
import type { PlanetEconomySettlementRow } from '../../models/colonization-economy-query.model';
import { evaluateColonizationMilestone } from './colonization-milestone';
import { planetQuery, planetOutpost } from './colonization-economy-test-fixtures';
import { cloudRecord, cloudTraits, underwaterRecord, underwaterTraits } from './colonization-production-consumption-test-fixtures';
import { populationRegionSize } from './colonization-population-test-fixtures';

const profiles = profilesJson as CivilizationProfiles;
function query(environments: readonly string[], underwaterPopulation = 1_000_000): ColonizationMilestoneQuery {
  const rows = environments.flatMap<PlanetEconomySettlementRow>((environment, index) => environment === 'underwater'
    ? [{ settlement: { ...underwaterRecord, id: `underwater-${index}`, regionId: `region-${index}`, population: underwaterPopulation },
      characteristics: underwaterTraits, regionSize: populationRegionSize(1, 'venus', `region-${index}`) }]
    : environment === 'cloud' ? [{ settlement: { ...cloudRecord, id: `cloud-${index}`, siteId: `site-${index}` },
      characteristics: cloudTraits, regionSize: populationRegionSize(1, 'venus', `site-${index}`) }] : []);
  return { economy: { ...planetQuery(), planetId: 'venus', settlements: rows }, isUnlocked: true, venusSpin: 'unspun', achievement: null,
    terminators: environments.includes('terminator') ? [{ id: 'terminator', population: 600_000 }] : [] };
}
function statuses(input: ColonizationMilestoneQuery) {
  const read = evaluateColonizationMilestone(input, profiles);
  if (read.status !== 'evaluated') throw new Error(read.status);
  return read.conditions;
}

describe('unspun civilization environments', () => {
  it.each([['cloud', 'underwater'], ['cloud', 'terminator'], ['underwater', 'terminator'], ['cloud', 'underwater', 'terminator']])
    ('accepts distinct set %j without approving Terminator development or economics', (...environments) => {
      const result = statuses(query(environments));
      expect(result.find(entry => entry.condition.kind === 'environment_diversity')?.status).toBe('met');
      expect(result.find(entry => entry.condition.kind === 'ordinary_development')?.status).toBe(environments.includes('underwater') ? 'met' : 'unmet');
      expect(result.filter(entry => entry.condition.kind === 'production_coverage').every(entry => entry.status === 'approval_required')).toBe(true);
    });

  it('multiple clouds alone never count as diversity or meaningful development', () => {
    const result = statuses(query(['cloud', 'cloud', 'cloud']));
    expect(result.find(entry => entry.condition.kind === 'environment_diversity')?.current).toBe(1);
    expect(result.find(entry => entry.condition.kind === 'environment_diversity')?.status).toBe('unmet');
    expect(result.find(entry => entry.condition.kind === 'ordinary_development')?.status).toBe('unmet');
  });

  it.each([1, 899_999, 900_000])('requires real Developed underwater population %s, not a token', population => {
    const result = statuses(query(['cloud', 'underwater'], population));
    expect(result.find(entry => entry.condition.kind === 'ordinary_development')?.status).toBe(population >= 900_000 ? 'met' : 'unmet');
  });

  it('outposts contribute population, but never an environment or local production', () => {
    const input = query([]);
    const result = evaluateColonizationMilestone({ ...input, economy: { ...input.economy,
      outposts: [{ ...planetOutpost, outpost: { ...planetOutpost.outpost, planetId: 'venus', population: 8_000_000 } }] } }, profiles);
    expect(result.status).toBe('evaluated');
    if (result.status === 'evaluated') {
      expect(result.population).toBe(8_000_000);
      expect(result.conditions.find(entry => entry.condition.kind === 'environment_diversity')?.status).toBe('unmet');
      expect(result.conditions.find(entry => entry.condition.kind === 'ordinary_development')?.status).toBe('unmet');
      expect(result.conditions.filter(entry => entry.condition.kind === 'production_coverage')
        .every(entry => entry.current === null && entry.status === 'unmet')).toBe(true);
    }
  });

  it('protects D5: underwater Minerals0 cannot become viable mineral production', () => {
    const input = query(['underwater']);
    // Underwater Mining is forbidden by the contract; valid underwater residents still need minerals.
    const result = statuses(input);
    expect(result.find(entry => entry.condition.kind === 'production_coverage' && entry.condition.resource === 'minerals')?.current).toBe(0);
    expect(result.find(entry => entry.condition.kind === 'production_coverage' && entry.condition.resource === 'minerals')?.status).toBe('unmet');
  });

  it('rejects a Terminator identity colliding with an outpost', () => {
    const input = query(['terminator']);
    expect(evaluateColonizationMilestone({ ...input, economy: { ...input.economy,
      outposts: [{ ...planetOutpost, outpost: { ...planetOutpost.outpost, planetId: 'venus', id: 'terminator' } }] } }, profiles))
      .toEqual({ status: 'rejected', reason: 'invalid_input' });
  });
});