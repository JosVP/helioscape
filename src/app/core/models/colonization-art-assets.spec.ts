import { describe, expect, it } from 'vitest';
import marsEvents from '../../../../public/data/culture-events/colonization-mars.json';
import venusEvents from '../../../../public/data/culture-events/colonization-venus.json';

describe('colonization production art references', () => {
  it('gives every settlement-history event a dedicated non-placeholder portrait', () => {
    const events = [...marsEvents, ...venusEvents];
    expect(events.map((event) => event.portrait)).toEqual([
      '/assets/ai/portraits/ce-mars-first-million.png',
      '/assets/ai/portraits/ce-mars-capital-overtaken.png',
      '/assets/ai/portraits/ce-venus-cloud-centennial.png',
      '/assets/ai/portraits/ce-venus-first-surface-descent.png',
    ]);
    expect(events.every((event) => !event.portrait.toLocaleLowerCase()
      .includes('placeholder'))).toBe(true);
  });
});
