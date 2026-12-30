import { describe, expect, it } from 'vitest';
import type { TechNode } from '@app/core/models';
import { canUnlockTech } from './tech-unlock.rules';
import researchData from '../../../../public/data/research-tracks.json';
import layoutData from '../../../../public/data/research-layout.json';

const node: TechNode = {
  id: 'venus_robust_terminator_propulsion',
  planet: 'venus',
  displayName: 'Robust Terminator Propulsion',
  category: 'capability',
  tier: 2,
  durationYears: 25,
  description: 'We research redundant drive systems.',
  outcomeSummary: [],
  unlockCondition: 'A drive unit must fail.',
  requiredWorldFacts: ['venus_terminator_propulsion_failure'],
  prerequisites: [],
  spilloverPrerequisites: [],
  effects: [],
  rpCost: 0,
};

describe('research world gates', () => {
  it('authors robust propulsion as a 25-year Venus node on the research map', () => {
    const authored = researchData.find(item => item.id === node.id);
    expect(authored).toMatchObject({
      planet: 'venus', durationYears: 25,
      requiredWorldFacts: ['venus_terminator_propulsion_failure'],
      effects: [{ type: 'complete_terminator_propulsion_research' }],
    });
    expect(layoutData.nodes.some(item => item.nodeId === node.id)).toBe(true);
  });

  it('keeps robust propulsion research locked until its first failure is saved', () => {
    const base = { completedTechs: [], hasPendingFork: false };
    expect(canUnlockTech(node, base)).toBe(false);
    expect(canUnlockTech(node, {
      ...base, hasWorldFact: id => id === 'venus_terminator_propulsion_failure',
    })).toBe(true);
  });

  it.each([
    [false, false], [false, true], [true, false], [true, true],
  ])('applies the shielding truth table with Mercury=%s and Dyson=%s', (mercury, dyson) => {
    const shielding = {
      ...node, id: 'active_radiation_shielding',
      prerequisites: ['earth_fusion_science'],
      anyOfPrerequisites: ['mercury_industrial_hardening', 'dyson_panel_hardening'],
      requiredWorldFacts: ['first_era_complete'] as const,
    };
    for (const science of [false, true]) {
      for (const era of [false, true]) {
        expect(canUnlockTech(shielding, {
          completedTechs: [
            ...(science ? ['earth_fusion_science'] : []),
            ...(mercury ? ['mercury_industrial_hardening'] : []),
            ...(dyson ? ['dyson_panel_hardening'] : []),
          ],
          hasPendingFork: false,
          hasWorldFact: id => era && id === 'first_era_complete',
        })).toBe(science && era && (mercury || dyson));
      }
    }
  });
});
