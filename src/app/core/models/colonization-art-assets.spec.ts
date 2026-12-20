import { describe, expect, it } from 'vitest';
import marsEvents from '../../../../public/data/culture-events/colonization-mars.json';
import venusEvents from '../../../../public/data/culture-events/colonization-venus.json';

describe('colonization production art references', () => {
  it('retains original dedicated portraits and reuses compatible art for independent celebrations', () => {
    const events = [...marsEvents, ...venusEvents];
    const portraits = [
      '/assets/ai/portraits/ce-mars-first-million.png',
      '/assets/ai/portraits/ce-mars-capital-overtaken.png',
      '/assets/ai/portraits/colonization/mars-outpost-discovery.svg',
      '/assets/ai/portraits/ce-venus-cloud-centennial.png',
      '/assets/ai/portraits/ce-venus-first-surface-descent.png',
      '/assets/ai/portraits/colonization/venus-outpost-discovery.svg',
    ];
    expect([...new Set(events.map((event) => event.portrait))]).toEqual(portraits);
    expect(events).toHaveLength(16);
    expect(events.every((event) => !event.portrait.toLocaleLowerCase()
      .includes('placeholder'))).toBe(true);
  });
});
