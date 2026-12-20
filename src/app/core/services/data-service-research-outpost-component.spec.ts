import { describe, expect, it } from 'vitest';
import { DataService } from './data.service';
import { mockFetchFor } from './data-service.spec-fetch';

describe('DataService research outpost components', () => {
  it('derives project-only Mercury packages from the purpose-tagged outpost catalogs', async () => {
    const service = new DataService();
    mockFetchFor(service);
    await service.loadAll();

    expect(service.getMercuryComponent('research_outpost_supported_kit')).toEqual(expect.objectContaining({
      displayName: 'Supported Research Outpost Equipment Package',
      buildTimeYears: 6,
      cost: { commonOre: 120, rareMetals: 180, polarVolatiles: 40 },
      targetEffect: 'research_outpost_component',
      projectOnly: 'research_outpost',
      icon: '/assets/ai/svg/components/research-outpost-kit.svg',
    }));
    expect(service.getMercuryComponent('research_outpost_hostile_kit')).toEqual(expect.objectContaining({
      buildTimeYears: 9,
      cost: { commonOre: 200, rareMetals: 300, polarVolatiles: 70 },
    }));
    expect(service.getAllMercuryComponents().some(component =>
      component.id.startsWith('research_outpost_'))).toBe(false);
    expect(service.getColonizationContractDefinitions().outpostSites?.[0]?.purpose).toBe('poc');
  });
});
