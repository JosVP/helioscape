import { describe, expect, it } from 'vitest';
import marsEvents from '../../../../public/data/culture-events/colonization-mars.json';
import venusEvents from '../../../../public/data/culture-events/colonization-venus.json';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';

describe('independent colonization celebration authoring', () => {
  it('authors exactly one civilization, terraform and reusable settlement development template per world', () => {
    for (const [planetId, events] of [['mars', marsEvents], ['venus', venusEvents]] as const) {
      for (const milestoneId of ['civilization', 'terraforming_complete', 'highly_developed']) {
        const matches = events.filter(event => event.trigger.type === 'colonization_milestone'
          && event.trigger.planet === planetId && event.trigger.milestoneId === milestoneId);
        expect(matches).toHaveLength(1);
        expect(matches[0].choices).toEqual([]);
        expect(matches[0].portrait).toMatch(/^\/assets\/ai\/portraits\//);
      }
    }
    expect(new Set([...marsEvents, ...venusEvents].map(event => event.id)).size).toBe(10);
  });

  it('resolves all existing settlement-history template references without relocation content', () => {
    for (const [planet, events] of [[marsColonization, marsEvents], [venusColonization, venusEvents]] as const) {
      for (const template of planet.identity.historyTemplates) {
        if (template.cultureEventId) expect(events.some(event => event.id === template.cultureEventId)).toBe(true);
      }
      expect(planet.identity.historyTemplates.some(template => String(template.kind).includes('relocat'))).toBe(false);
    }
  });
});