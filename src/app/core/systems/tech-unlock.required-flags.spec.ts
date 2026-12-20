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
  requiredFlags: ['venus_terminator_propulsion_failure'],
  prerequisites: [],
  spilloverPrerequisites: [],
  effects: [],
  rpCost: 0,
};

describe('research required-state unlock flags', () => {
  it('authors robust propulsion as a 25-year Venus node on the research map', () => {
    const authored = researchData.find(item => item.id === node.id);
    expect(authored).toMatchObject({
      planet: 'venus', durationYears: 25,
      requiredFlags: ['venus_terminator_propulsion_failure'],
      effects: [{ type: 'complete_terminator_propulsion_research' }],
    });
    expect(layoutData.nodes.some(item => item.nodeId === node.id)).toBe(true);
  });

  it('keeps robust propulsion research locked until its first failure flag is saved', () => {
    const base = { completedTechs: [], hasPendingFork: false, naturalistCount: 0 };
    expect(canUnlockTech(node, { ...base, flags: {} })).toBe(false);
    expect(canUnlockTech(node, {
      ...base, flags: { venus_terminator_propulsion_failure: true },
    })).toBe(true);
    expect(canUnlockTech(node, {
      ...base, flags: { venus_terminator_propulsion_failure: false },
    })).toBe(false);
  });
});
