import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson, venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from '@app/core/models';
import { createColonizationPlanetTestState, createOrdinarySettlementTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { validatePlanetIdentity } from '@app/core/models/colonization-identity.validation';
import { buildColonizationTimeline } from './colonization-identity';

const mars = marsJson as unknown as ColonizationPlanetDefinition;
const venus = venusJson as unknown as ColonizationPlanetDefinition;

describe('colonization milestone timeline', () => {
  it('shows durable civilization, terraforming and per-settlement development achievements', () => {
    const settlement = createOrdinarySettlementTestRecord('mars', {
      id: 'elysium-city', name: 'Elysium', foundedYear: 2033,
    });
    const state = createColonizationPlanetTestState('mars', {
      settlements: { [settlement.id]: settlement },
      milestoneHistory: {
        civilizationAchievement: { year: 2080, profileId: 'mars' },
        terraformingCompletionAchievement: { year: 2100, profileId: 'mars' },
        highlyDevelopedSettlementYears: { [settlement.id]: 2070 },
      },
    });

    const timeline = buildColonizationTimeline(state, mars);

    expect(timeline.map((entry) => entry.id)).toEqual([
      'terraforming-complete', 'civilization', 'highly-developed:elysium-city',
      'founded:elysium-city',
    ]);
    expect(timeline.map((entry) => entry.settlementId)).toEqual([
      null, null, 'elysium-city', 'elysium-city',
    ]);
    expect(timeline[0]?.text).toContain('2100');
    expect(timeline[1]?.text).toContain('2080');
    expect(timeline[2]?.text).toContain('Elysium');
    expect(timeline[2]?.text).toContain('2070');
  });

  it('shows canonical terraforming completion even when no settlement exists', () => {
    const state = createColonizationPlanetTestState('venus', {
      milestoneHistory: {
        civilizationAchievement: null,
        terraformingCompletionAchievement: { year: 2150, profileId: 'venus_spun' },
        highlyDevelopedSettlementYears: {},
      },
    });

    expect(buildColonizationTimeline(state, venus)).toEqual([expect.objectContaining({
      id: 'terraforming-complete',
      year: 2150,
      planetId: 'venus',
      settlementId: null,
      templateId: 'venus_terraforming_complete',
      text: expect.stringContaining('2150'),
    })]);
  });

  it('rejects milestone templates missing their year or settlement placeholders', () => {
    const definition = structuredClone(mars);
    const milestone = definition.identity.historyTemplates
      .find(template => template.kind === 'highly_developed');
    if (!milestone) throw new Error('Missing authored Highly Developed timeline template');
    const templates = definition.identity.historyTemplates.map(template => template === milestone
      ? { ...template, textTemplate: 'A settlement reached a milestone.' } : template);
    const errors: string[] = [];

    validatePlanetIdentity({ ...definition, identity: { ...definition.identity,
      historyTemplates: templates } }, new Set(definition.regions.map(region => region.id)), errors);

    expect(errors).toContain('planet "mars" has invalid history templates or event references');
  });
});
