import { describe, expect, it } from 'vitest';
import marsGeography from '../../../../../public/data/ai/colonization/poc-geography/mars.json';
import type { DataService } from '@app/core/services/data.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import type { OrdinarySettlementRecord } from '@app/core/models/colonization-settlement.model';
import type { OrdinaryFoundingSettlerTarget } from '@app/core/models/colonization-settler.model';
import { preparedColonizationContracts } from '@app/core/testing/colonization-test-data';
import { controlledWaterOutpostBlocker, controlledWaterSiteBlocker } from './controlled-water-site-safety';

const data = {
  getColonizationPocGeography: () => marsGeography,
  getColonizationContractDefinitions: () => preparedColonizationContracts,
} as unknown as DataService;

const settlement: OrdinarySettlementRecord = {
  kind: 'ordinary', id: 'one', name: 'One', planetId: 'mars', regionId: 'mars_hellas',
  environment: 'surface', primaryFocus: 'city', population: 100, foundedYear: 2040,
  secondaryFocus: null,
  progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
};

const target: OrdinaryFoundingSettlerTarget = {
  kind: 'ordinary_founding', planetId: 'mars', projectId: 'project', settlementId: 'two',
  settlementName: 'Two', regionId: 'mars_hellas', environment: 'surface',
  primaryFocus: 'city', investmentPresetId: 'basic',
};

describe('controlled water occupied-site safety', () => {
  it('distinguishes submerged, coastal and underwater sites at the 50% artwork tier', () => {
    const state = currentSaveFixture().colonization;
    const withSite = (record: OrdinarySettlementRecord) => ({
      ...state, mars: { ...state.mars, settlements: { [record.id]: record } },
    });
    expect(controlledWaterSiteBlocker(data, withSite(settlement), 'mars')).toContain('could flood');
    expect(controlledWaterSiteBlocker(data, withSite({ ...settlement, regionId: 'mars_arcadia' }), 'mars')).toBeNull();
    expect(controlledWaterSiteBlocker(data, withSite({ ...settlement, environment: 'underwater' }), 'mars')).toBeNull();
    expect(controlledWaterSiteBlocker(data, withSite({ ...settlement, regionId: 'unknown' }), 'mars')).toContain('could flood');
  });

  it('checks funded allocations, transit, founding commitments and relocation targets', () => {
    const state = currentSaveFixture().colonization;
    const allocation = { id: 'allocation', target, settlers: 100,
      reservedCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, createdYear: 2040 };
    expect(controlledWaterSiteBlocker(data, { ...state, earthSettlerPool: {
      ...state.earthSettlerPool, allocations: [allocation],
    } }, 'mars')).toContain('could flood');
    expect(controlledWaterSiteBlocker(data, { ...state, mars: { ...state.mars,
      earthSettlerTransits: [{ id: 'flight', allocationId: allocation.id, target, settlers: 100,
        paidCost: allocation.reservedCost, launchedYear: 2040, arrivalYear: 2050, propulsionMode: 'chemical' }],
    } }, 'mars')).toContain('could flood');
    expect(controlledWaterSiteBlocker(data, { ...state, mars: { ...state.mars,
      commitments: [{ kind: 'founding', id: 'project', planetId: 'mars', settlementId: 'two',
        settlementName: 'Two', regionId: target.regionId, environment: 'surface', primaryFocus: 'city',
        settlersCommitted: 100, investmentPresetId: 'basic', mercuryCost: allocation.reservedCost,
        startedYear: 2040, completionYear: 2050 }],
    } }, 'mars')).toContain('could flood');
    expect(controlledWaterSiteBlocker(data, { ...state, venus: { ...state.venus,
      terminatorRelocation: { id: 'relocation', cityId: 'city', startedYear: 2040, sourcePopulation: 100,
        paidCost: allocation.reservedCost, completedYear: null, allocations: [{
          target: { ...target, planetId: 'venus' }, residents: 100, arrived: 0,
        }] },
    } }, 'venus')).toContain('could flood');
  });

  it('checks commissioned and constructing surface outposts, but not route infrastructure', () => {
    const state = currentSaveFixture().colonization;
    const site = preparedColonizationContracts.outpostSites?.find(item => item.planetId === 'mars')?.sites[0];
    if (!site) throw new Error('Missing Mars site');
    const unsafe = { ...site, definition: { ...site.definition, regionId: 'mars_hellas' } };
    const localData = { ...data, getColonizationPocGeography: () => marsGeography,
      getColonizationContractDefinitions: () => ({ ...preparedColonizationContracts,
        outpostSites: [{ planetId: 'mars', sites: [unsafe] }] }) } as unknown as DataService;
    const project = { kind: 'outpost_construction' as const, id: 'project', outpostId: 'outpost',
      siteId: site.definition.id, name: 'Outpost', planetId: 'mars' as const, startedYear: 2040,
      requiredComponentId: site.componentId, completedComponentIds: [], completedYear: null };
    expect(controlledWaterSiteBlocker(localData, { ...state, mars: { ...state.mars,
      researchOutpostProjects: { project } } }, 'mars')).toContain('could flood');
    expect(controlledWaterSiteBlocker(localData, { ...state, mars: { ...state.mars,
      researchOutposts: { outpost: { kind: 'outpost', id: 'outpost', name: 'Outpost',
        planetId: 'mars', siteId: site.definition.id, population: 100, establishedYear: 2040,
        findings: [], progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } } },
    } }, 'mars')).toContain('could flood');
    expect(controlledWaterOutpostBlocker(data, unsafe, true)).toContain('could flood');
    expect(controlledWaterOutpostBlocker(data, { ...unsafe,
      definition: { ...unsafe.definition, regionId: 'mars_arcadia' } }, true)).toContain('could flood');
    expect(controlledWaterOutpostBlocker(data, { ...unsafe,
      definition: { ...unsafe.definition, regionId: 'mars_valles' } }, true)).toBeNull();
    expect(controlledWaterOutpostBlocker(data, unsafe, false)).toBeNull();
    expect(controlledWaterOutpostBlocker(data, { ...unsafe, deploymentPlatform: 'orbital_station' }, true)).toBeNull();
  });
});
