import { describe, expect, it } from 'vitest';
import profilesJson from '../../../../../public/data/colonization/profiles.json';
import type { CivilizationProfiles } from '../../models/colonization-contract-config.model';
import type { ColonizationMilestoneHistory } from '../../models/colonization-milestone.model';
import { evaluateColonizationMilestone } from '../../systems/colonization/colonization-milestone';
import { planetQuery } from '../../systems/colonization/colonization-economy-test-fixtures';
import { proposeCivilizationOccurrence, proposeTerraformingOccurrence } from './colonization-milestone-proposal.reducer';

const empty: ColonizationMilestoneHistory = {
  civilizationAchievement: null, terraformingCompletionAchievement: null, highlyDevelopedSettlementYears: {},
};
function read() {
  const result = evaluateColonizationMilestone({ economy: planetQuery(4_000_000), isUnlocked: true,
    venusMirrorsOperational: false, venusSpin: 'unresolved', terminators: [], achievement: null }, profilesJson as CivilizationProfiles);
  if (result.status !== 'evaluated') throw new Error(result.status);
  return result;
}

describe('prepared atomic milestone proposals (not live annual mutations)', () => {
  it('proposes achievement and durable occurrence together without a subscriber', () => {
    const result = proposeCivilizationOccurrence(empty, [], read(), 2050, 'ce_mars_civilization');
    expect(result?.status).toBe('proposed');
    expect(result?.history.civilizationAchievement).toEqual({ year: 2050, profileId: 'mars' });
    expect(result?.history.terraformingCompletionAchievement).toBeNull();
    expect(result?.queue).toEqual([expect.objectContaining({ eventId: 'ce_mars_civilization',
      context: { kind: 'planet', planetId: 'mars' }, queuedAtYear: 2050 })]);
    expect(empty.civilizationAchievement).toBeNull();
  });

  it('preserves historical achievement and event through deficits, profile changes and checkpoints', () => {
    const first = proposeCivilizationOccurrence(empty, [], read(), 2050, 'ce_mars_civilization');
    if (!first) throw new Error('Missing proposal');
    const saved = JSON.parse(JSON.stringify(first)) as typeof first;
    const again = proposeCivilizationOccurrence(saved.history, saved.queue,
      { ...read(), isEligible: false, profileId: 'venus_unspun' }, 2100, 'ce_venus_civilization');
    expect(again?.status).toBe('unchanged');
    expect(again?.history).toEqual(first.history);
    expect(again?.queue).toEqual(first.queue);
  });

  it('permits terraform completion before civilization and never repeats either occurrence', () => {
    const terraformed = proposeTerraformingOccurrence(empty, [], 'mars', true, 2040, 'ce_mars_terraforming_complete');
    if (!terraformed) throw new Error('Missing proposal');
    const civilization = proposeCivilizationOccurrence(terraformed.history, terraformed.queue, read(), 2050, 'ce_mars_civilization');
    if (!civilization) throw new Error('Missing proposal');
    expect(civilization.queue).toHaveLength(2);
    const replay = proposeTerraformingOccurrence(civilization.history, civilization.queue, 'mars', true, 2200, 'ce_mars_terraforming_complete');
    expect(replay?.status).toBe('unchanged');
    expect(replay?.history.terraformingCompletionAchievement?.year).toBe(2040);
    expect(replay?.queue).toHaveLength(2);
  });

  it('cannot award ineligible proposals or invalid dates', () => {
    expect(proposeCivilizationOccurrence(empty, [], { ...read(), isEligible: false }, 2050, 'event')?.status).toBe('unchanged');
    expect(proposeTerraformingOccurrence(empty, [], 'mars', true, Number.NaN, 'event')).toBeNull();
  });
});