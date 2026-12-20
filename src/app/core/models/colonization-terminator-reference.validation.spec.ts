import { describe, expect, it } from 'vitest';
import economyJson from '../../../../public/data/colonization/economy.json';
import growthJson from '../../../../public/data/colonization/natural-growth.json';
import sitesJson from '../../../../public/data/ai/colonization/cloud-sites.json';
import profilesJson from '../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import { createTerminatorCityTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import type { ColonizationContractDefinitions } from './colonization-contract-definitions.model';
import type { ColonizationState } from './colonization.model';
import type { TerminatorProjectDefinition } from './colonization-special-project.model';
import { currentSaveFixture } from '../services/save.spec-fixtures';
import { hasValidColonizationStateReferences } from './colonization-state-references.validation';
import type { ColonizationReferenceCatalog } from './colonization-state-references.validation';

const catalog: ColonizationReferenceCatalog = {
  planets: [marsColonization, venusColonization] as unknown as ColonizationReferenceCatalog['planets'],
  contracts: { ...economyJson, naturalGrowth: growthJson, profiles: profilesJson,
    focuses: focusesJson, cloudSites: sitesJson } as unknown as ColonizationContractDefinitions,
};

describe('Terminator resident references', () => {
  it('validates Terminator residents only against a separate project definition', () => {
    const city = createTerminatorCityTestRecord();
    const base = currentSaveFixture().colonization;
    const state: ColonizationState = {
      ...base,
      venus: { ...base.venus, terminatorCities: { [city.id]: city } },
    };
    const projectDefinition: TerminatorProjectDefinition = {
      routeId: city.routeId,
      unlockConditionId: 'test-terminator-unlock',
      basePopulationCapacity: 300_000,
      expansionPopulationCapacity: 150_000,
      maximumExpansionModules: 2,
      expansionComponentId: 'module',
      expansionDisplayName: 'Test Module',
      expansionDescription: 'Test expansion component.',
      basePackages: [
        { id: 'route_propulsion', componentId: 'route', displayName: 'Test Route', description: 'Test route component.',
          mercuryCost: { commonOre: 4, rareMetals: 1, polarVolatiles: 0 }, durationYears: 2 },
        { id: 'habitat_support', componentId: 'habitat', displayName: 'Test Habitat', description: 'Test habitat component.',
          mercuryCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 1 }, durationYears: 1 },
        { id: 'power_controls', componentId: 'controls', displayName: 'Test Controls', description: 'Test controls component.',
          mercuryCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, durationYears: 1 },
      ],
      expansion: { mercuryCost: { commonOre: 200, rareMetals: 60, polarVolatiles: 20 },
        durationYears: 5 },
    };
    const projectCatalog: ColonizationReferenceCatalog = {
      ...catalog, contracts: { ...catalog.contracts, terminator: {
        purpose: 'poc', notice: 'Test route.', routeRegionIds: ['venus_ishtar_highlands'],
        definition: projectDefinition,
      } },
    };

    expect(hasValidColonizationStateReferences(state, catalog)).toBe(false);
    expect(hasValidColonizationStateReferences(state, projectCatalog)).toBe(true);
  });
});
