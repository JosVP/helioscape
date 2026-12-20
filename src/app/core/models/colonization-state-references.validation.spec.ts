import { describe, expect, it } from 'vitest';
import economyJson from '../../../../public/data/colonization/economy.json';
import growthJson from '../../../../public/data/colonization/natural-growth.json';
import sitesJson from '../../../../public/data/ai/colonization/cloud-sites.json';
import profilesJson from '../../../../public/data/colonization/profiles.json';
import focusesJson from '../../../../public/data/colonization/settlement-focuses.json';
import terminatorProjectJson from '../../../../public/data/ai/colonization/terminator-project.json';
import { marsColonization, venusColonization } from '../testing/colonization-test-data';
import type { ColonizationContractDefinitions } from './colonization-contract-definitions.model';
import type { ColonizationState } from './colonization.model';
import type { CloudSettlementRecord, OrdinarySettlementRecord } from './colonization-settlement.model';
import { hasColonizationStateReferences, hasValidColonizationStateReferences }
  from './colonization-state-references.validation';
import type { ColonizationReferenceCatalog } from './colonization-state-references.validation';
import { createInitialOuterResearchOutposts } from './colonization-outpost-world';

const contracts = ({ ...economyJson, naturalGrowth: growthJson, profiles: profilesJson,
  focuses: focusesJson, cloudSites: sitesJson, terminator: terminatorProjectJson }) as unknown as ColonizationContractDefinitions;
const catalog: ColonizationReferenceCatalog = {
  planets: [marsColonization, venusColonization] as unknown as ColonizationReferenceCatalog['planets'],
  contracts,
};

describe('colonization save references', () => {
  it('handles an uninitialized test catalog without treating it as referenced state', () => {
    expect(hasColonizationStateReferences({})).toBe(false);
  });

  it('accepts empty current state and valid ordinary/cloud records', () => {
    const state = withSettlement(emptyState(), 'mars', ordinarySettlement());
    const valid = withSettlement(state, 'venus', cloudSettlement());
    expect(hasValidColonizationStateReferences(valid, catalog)).toBe(true);
  });

  it('validates pending and completed Terminator project references against the prepared contract', () => {
    const definition = terminatorProjectJson.definition;
    const requiredComponentIds = definition.basePackages.map(item => item.componentId);
    const project = {
      kind: 'terminator_commission' as const, id: 'term-build', cityId: 'term-city',
      name: 'Twilight City', routeId: definition.routeId, startedYear: 2040,
      requiredComponentIds, completedComponentIds: [], completedYear: null,
    };
    const pending = { ...emptyState(), venus: { ...emptyState().venus,
      terminatorProjects: { [project.id]: project } } };
    expect(hasColonizationStateReferences(pending)).toBe(true);
    expect(hasValidColonizationStateReferences(pending, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...pending, venus: { ...pending.venus,
      terminatorProjects: { [project.id]: { ...project, routeId: 'unknown-route' } } } }, catalog)).toBe(false);

    const city = { kind: 'terminator' as const, id: project.cityId, name: project.name, planetId: 'venus' as const,
      routeId: project.routeId, commissionedYear: 2044, expansionModules: 0, population: 0,
      propulsion: { unitCount: 3 as const, failedUnit: null, failureCount: 0, firstFailureYear: null,
        nextFailureYear: 2194, robustResearchAvailableYear: null, robustResearchCompletedYear: null,
        upgraded: false, orders: [] },
      progress: emptyProgress() };
    const completedProject = { ...project, completedComponentIds: requiredComponentIds, completedYear: 2044 };
    const completed = { ...pending, venus: { ...pending.venus,
      terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: completedProject } } };
    expect(hasValidColonizationStateReferences(completed, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...completed, venus: { ...completed.venus,
      terminatorProjects: { [project.id]: { ...completedProject, completedYear: 2043 } } } }, catalog)).toBe(false);
  });

  it('rejects unknown regions, sites and focus/site mismatches', () => {
    const unknownRegion = withSettlement(emptyState(), 'mars',
      ordinarySettlement({ regionId: 'missing-region' }));
    const unknownSite = withSettlement(emptyState(), 'venus',
      cloudSettlement({ siteId: 'missing-site' }));
    const invalidCloud = { ...cloudSettlement(), primaryFocus: 'mining' } as unknown as CloudSettlementRecord;
    const disallowedCloudFocus = withSettlement(emptyState(), 'venus', invalidCloud);
    expect(hasValidColonizationStateReferences(unknownRegion, catalog)).toBe(false);
    expect(hasValidColonizationStateReferences(unknownSite, catalog)).toBe(false);
    expect(hasValidColonizationStateReferences(disallowedCloudFocus, catalog)).toBe(false);
  });

  it('rejects saved cloud populations above the authored atmospheric hard capacity', () => {
    const overCapacity = withSettlement(emptyState(), 'venus',
      cloudSettlement({ population: 973_751 }));
    expect(hasValidColonizationStateReferences(overCapacity, catalog)).toBe(false);
  });

  it('rejects funded support receipts whose aggregate exceeds settlement population', () => {
    const state = withSettlement(emptyState(), 'mars', ordinarySettlement({ population: 100 }));
    const overfunded = { ...state, mars: { ...state.mars, fundedSupportCohorts: [
      { id: 'founding', settlementId: 'mars-city', source: 'founding' as const,
        arrivalYear: 2040, residentCount: 60 },
      { id: 'arrival', settlementId: 'mars-city', source: 'settler_arrival' as const,
        arrivalYear: 2041, residentCount: 60 },
    ] } };
    expect(hasValidColonizationStateReferences(overfunded, catalog)).toBe(false);
  });

  it('accepts a fractional arrival receipt only for its actual resident owner', () => {
    const state = withSettlement(emptyState(), 'mars', ordinarySettlement({ population: 100 }));
    const receipt = { id: 'arrival', settlementId: 'mars-city', source: 'settler_arrival' as const,
      arrivalYear: 2040.25, residentCount: 100 };
    const saved = { ...state, mars: { ...state.mars, fundedSupportCohorts: [receipt] } };
    expect(hasValidColonizationStateReferences(saved, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...state, mars: { ...state.mars,
      fundedSupportCohorts: [{ ...receipt, settlementId: 'other' }] } }, catalog)).toBe(false);
  });

  it('validates funded targets and transit ownership against current settlement catalogs', () => {
    const resident = ordinarySettlement();
    const state = withSettlement(emptyState(), 'mars', resident);
    const existingTarget = { kind: 'existing_settlement' as const, planetId: 'mars' as const,
      settlementId: resident.id };
    const allocation = { id: 'allocation-1', target: existingTarget, settlers: 10_000,
      reservedCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 }, createdYear: 2040 };
    const withAllocation = { ...state, earthSettlerPool: {
      ...state.earthSettlerPool, allocations: [allocation], firstUnlockYear: 2033, lastGrantYear: 2033,
    } };
    expect(hasColonizationStateReferences(withAllocation)).toBe(true);
    expect(hasValidColonizationStateReferences(withAllocation, catalog)).toBe(true);

    const foundingTarget = { kind: 'ordinary_founding' as const, planetId: 'mars' as const,
      projectId: 'founding-1', settlementId: 'future-city', settlementName: 'Future City',
      regionId: 'mars_elysium', environment: 'surface' as const, primaryFocus: 'agriculture' as const,
      investmentPresetId: 'basic' as const };
    expect(hasValidColonizationStateReferences({ ...state, earthSettlerPool: {
      ...state.earthSettlerPool, allocations: [{ ...allocation, target: foundingTarget }],
      firstUnlockYear: 2033, lastGrantYear: 2033,
    } }, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...state, earthSettlerPool: {
      ...state.earthSettlerPool, allocations: [{ ...allocation, target: {
        ...foundingTarget, planetId: 'venus' as const,
      } }], firstUnlockYear: 2033, lastGrantYear: 2033,
    } }, catalog)).toBe(false);

    const cloudProject = { id: 'cloud-project', name: 'Cloud One',
      siteId: 'venus-cloud-site-north', primaryFocus: 'agriculture' as const,
      settlersCommitted: 10_000, investmentPresetId: 'basic' as const, startedYear: 2040,
      investedMercuryResources: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 },
      requiredComponentIds: ['cloud_settlement_frame', 'cloud_settlement_life_support',
        'cloud_settlement_power_cell'], completedComponentIds: [] };
    const cloudTarget = { kind: 'cloud_project' as const, planetId: 'venus' as const,
      projectId: cloudProject.id, settlementId: cloudProject.id, name: cloudProject.name,
      siteId: cloudProject.siteId, primaryFocus: cloudProject.primaryFocus,
      investmentPresetId: cloudProject.investmentPresetId };
    const withProject = { ...state, venus: { ...state.venus,
      cloudSettlementProjects: { [cloudProject.id]: cloudProject } } };
    expect(hasValidColonizationStateReferences({ ...withProject, earthSettlerPool: {
      ...withProject.earthSettlerPool, allocations: [{ ...allocation, target: cloudTarget }],
      firstUnlockYear: 2033, lastGrantYear: 2033,
    } }, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...withProject, earthSettlerPool: {
      ...withProject.earthSettlerPool, allocations: [{ ...allocation, target: {
        ...cloudTarget, projectId: 'missing-project',
      } }], firstUnlockYear: 2033, lastGrantYear: 2033,
    } }, catalog)).toBe(false);

    const transit = { id: 'flight-1', allocationId: 'allocation-1', target: existingTarget,
      settlers: 10_000, paidCost: allocation.reservedCost, launchedYear: 2040,
      arrivalYear: 2044, propulsionMode: 'chemical' as const };
    const withTransit = { ...state, mars: { ...state.mars, earthSettlerTransits: [transit] } };
    expect(hasValidColonizationStateReferences(withTransit, catalog)).toBe(true);
    expect(hasValidColonizationStateReferences({ ...state, mars: { ...state.mars,
      earthSettlerTransits: [{ ...transit, target: { ...existingTarget, planetId: 'venus' as const } }],
    } }, catalog)).toBe(false);
  });

  it('rejects invalid pending targets, duplicate occupied regions and unlisted outpost sites', () => {
    const duplicateRegion = withSettlement(withSettlement(emptyState(), 'mars',
      ordinarySettlement({ id: 'first' })), 'mars', ordinarySettlement({ id: 'second' }));
    const stateWithUnknownOutpost = { ...emptyState(), mars: { ...emptyState().mars,
      researchOutposts: { outpost: { kind: 'outpost' as const, id: 'outpost',
        name: 'Outpost', planetId: 'mars' as const,
        siteId: 'unlisted-site', population: 100, progress: emptyProgress(),
        establishedYear: 2040, findings: [
          { id: 'initial-finding', cultureEventId: 'initial-event', dueYear: 2100, completedYear: null },
          { id: 'follow-up', cultureEventId: 'follow-up-event', dueYear: 2130, completedYear: null },
        ] } } } };
    expect(hasValidColonizationStateReferences(duplicateRegion, catalog)).toBe(false);
    expect(hasValidColonizationStateReferences(stateWithUnknownOutpost, catalog)).toBe(false);
  });

});

function emptyState(): ColonizationState {
  const state = structuredClone(currentState);
  return {
    ...state,
    mars: { ...state.mars, earthSettlerTransits: [] },
    venus: { ...state.venus, earthSettlerTransits: [] },
    earthSettlerPool: { availableSettlers: 0, allocations: [],
      firstUnlockYear: null, lastGrantYear: null },
  };
}

function withSettlement(state: ColonizationState, planetId: 'mars' | 'venus',
  settlement: ColonizationState['mars']['settlements'][string]): ColonizationState {
  return { ...state, [planetId]: { ...state[planetId],
    settlements: { ...state[planetId].settlements, [settlement.id]: settlement } } };
}

function ordinarySettlement(overrides: Partial<OrdinarySettlementRecord> = {}): OrdinarySettlementRecord {
  return { kind: 'ordinary', id: 'mars-city', name: 'Mars City', planetId: 'mars',
    regionId: 'mars_elysium', environment: 'surface', primaryFocus: 'agriculture',
    foundedYear: 2040, population: 1, secondaryFocus: null, progress: emptyProgress(), ...overrides };
}

function cloudSettlement(overrides: Partial<CloudSettlementRecord> = {}): CloudSettlementRecord {
  return { kind: 'cloud', id: 'venus-city', name: 'Venus City', planetId: 'venus',
    siteId: 'venus-cloud-site-north', primaryFocus: 'agriculture', foundedYear: 2040,
    population: 1, progress: emptyProgress(), ...overrides };
}

function emptyProgress() {
  return { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } };
}

const currentState = {
  outerWorldResearchOutposts: createInitialOuterResearchOutposts(),
  mars: { planetId: 'mars', settlements: {}, terminatorCities: {}, terminatorProjects: {},
    terminatorRelocation: null, researchOutposts: {},
    researchOutpostProjects: {},
    fundedSupportCohorts: [], commitments: [], cloudSettlementProjects: {}, venusTransitions: {}, milestoneHistory: {
      civilizationAchievement: null, terraformingCompletionAchievement: null, highlyDevelopedSettlementYears: {},
    }, historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null } },
  venus: { planetId: 'venus', settlements: {}, terminatorCities: {}, terminatorProjects: {},
    terminatorRelocation: null, researchOutposts: {},
    researchOutpostProjects: {},
    fundedSupportCohorts: [], commitments: [], cloudSettlementProjects: {}, venusTransitions: {}, milestoneHistory: {
      civilizationAchievement: null, terraformingCompletionAchievement: null, highlyDevelopedSettlementYears: {},
    }, historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null } },
} as unknown as ColonizationState;
