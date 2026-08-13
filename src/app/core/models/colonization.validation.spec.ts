import { describe, expect, it } from 'vitest';
import marsJson from '../../../../public/data/colonization/mars.json';
import sharedJson from '../../../../public/data/colonization/shared.json';
import venusJson from '../../../../public/data/colonization/venus.json';
import terraformingJson from '../../../../public/data/terraforming.json';
import type {
  ColonizationPlanetDefinition, ColonizationSettlementSeed, ColonizationSharedData, TerraformingData,
} from '@app/core/models';
import { validateColonizationData } from './colonization.validation';
import { ColonizationDataCatalog } from '@app/core/services/data/colonization-data.catalog';

const terraforming = terraformingJson as unknown as TerraformingData;
const planets = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const shared = sharedJson as unknown as ColonizationSharedData;

describe('colonization data validation', () => {
  it('accepts authored colonization projection data', () => {
    expect(() => validateColonizationData(shared, planets, terraforming)).not.toThrow();
  });

  it('rejects duplicate IDs and invalid settlement region references', () => {
    const mars = structuredClone(marsJson);
    mars.regions[1].id = mars.regions[0].id;
    (mars.startingSettlements as unknown as ColonizationSettlementSeed[]).push({
      id: 'seed', name: 'Seed', type: 'surface', regionId: 'missing', population: 1,
      isCapital: true,
    });
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/duplicate region id|unknown region/);
  });

  it('rejects invalid neighbor references and asymmetric adjacency', () => {
    const mars = structuredClone(marsJson);
    mars.regions[0].neighborRegionIds = ['missing'];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/unknown neighbor/);

    mars.regions[0].neighborRegionIds = [];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/not symmetric/);
  });

  it('rejects unknown projection phases and out-of-range stars', () => {
    const mars = structuredClone(marsJson);
    mars.regions[0].projections[0].phaseId = 'missing_phase';
    mars.regions[0].projections[0].livabilityStars = 6;
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/unknown projection phase|invalid livability stars/);
  });

  it('rejects invalid projection path variants and phase order', () => {
    const mars = structuredClone(marsJson);
    const projection = mars.regions[0].projections[0] as
      typeof mars.regions[0]['projections'][number] & { pathVariant?: string };
    projection.pathVariant = 'wild_venus';
    const first = mars.regions[1].projections[0];
    mars.regions[1].projections[0] = mars.regions[1].projections[1];
    mars.regions[1].projections[1] = first;
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/wrong path variant|out of order/);
  });

  it('rejects inconsistent coastline and submergence flags', () => {
    const mars = structuredClone(marsJson);
    mars.regions[1].projections[2].flags = [];
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/requires flag/);
  });

  it('rejects invalid stage thresholds and Mercury resource costs', () => {
    const tuning = structuredClone(sharedJson);
    tuning.developmentStages[1].minimumPopulation = 0;
    const costs = tuning.investmentPresets[0].mercuryCost as Record<string, number>;
    costs['unobtainium'] = 1;
    expect(() => validateColonizationData(tuning as unknown as ColonizationSharedData,
      planets, terraforming)).toThrow(/population threshold|Mercury resource keys/);
  });

  it('rejects unlock policies that reference unknown authored IDs', () => {
    const mars = structuredClone(marsJson);
    mars.unlockPolicies[0].requirements[0] = { type: 'choice_active', choiceId: 'missing_choice' };
    expect(() => validateColonizationData(shared,
      [mars, venusJson] as unknown as ColonizationPlanetDefinition[], terraforming))
      .toThrow(/unknown choice/);
  });

  it('freezes projection lookup data without touching runtime state', () => {
    const catalog = new ColonizationDataCatalog();
    catalog.load(shared, planets, terraforming);
    const runtimeState = { currentPhaseId: 'mars_phase_1_warming' };
    const projection = catalog.getProjection('mars', 'mars_arcadia', runtimeState.currentPhaseId);
    expect(Object.isFrozen(projection)).toBe(true);
    expect(() => Object.assign(projection ?? {}, { livabilityStars: 0 })).toThrow();
    expect(runtimeState.currentPhaseId).toBe('mars_phase_1_warming');
  });
});
