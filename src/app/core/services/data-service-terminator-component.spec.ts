import { describe, expect, it } from 'vitest';
import { DataService } from './data.service';
import { mockFetchFor } from './data-service.spec-fetch';

describe('DataService Terminator components', () => {
  it('resolves components from prepared project data without exposing them as standalone catalog entries', async () => {
    const service = new DataService();
    mockFetchFor(service);
    await service.loadAll();

    expect(service.getMercuryComponent('venus_terminator_route_propulsion')).toEqual(expect.objectContaining({
      displayName: 'Terminator Route Propulsion',
      buildTimeYears: 12,
      cost: { commonOre: 400, rareMetals: 120, polarVolatiles: 20 },
      targetEffect: 'terminator_component',
      projectOnly: 'terminator',
    }));
    expect(service.getAllMercuryComponents().some(component =>
      component.id === 'venus_terminator_route_propulsion')).toBe(false);
  });
});
