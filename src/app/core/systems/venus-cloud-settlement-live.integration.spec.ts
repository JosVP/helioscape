import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  MercuryComponent, RegionalOrCloudSettlementRecord, SerializedGameState,
} from '@app/core/models';
import { DataService } from '../services/data.service';
import { GameStateService } from '../services/game-state.service';
import { createOrdinarySettlementTestRecord } from '../testing/colonization-state-test-fixtures';
import { preparedColonizationContracts } from '../testing/colonization-test-data';
import { VenusCloudSettlementService } from './colonization/venus-cloud-settlement.service';
import { advanceMercuryMonths, drainMercuryMonths, queueMercuryMonths, setupMercuryYear }
  from './mercury-build-year.spec-fixtures';
import mercuryComponentsJson from '../../../../public/data/mercury-components.json';

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
});

describe('live Venus cloud founding', () => {
  it('allows a fresh cloud root after descent and keeps one pending root across hydration', () => {
    const { state } = setupMercuryYear(1);
    while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
    const data = TestBed.inject(DataService);
    const components = mercuryComponentsJson as unknown as MercuryComponent[];
    vi.spyOn(data, 'getMercuryComponent').mockImplementation(id =>
      components.find(item => item.id === id));
    state.updateMercuryResources({ commonOre: 2_000, rareMetals: 2_000, polarVolatiles: 200 });
    const ordinary = createOrdinarySettlementTestRecord('venus', {
      id: 'descended-cloud-citizens', name: 'Cloudfall', foundedYear: state.gameYear(),
    });
    const current = state.colonization();
    state.setColonizationState({ ...current,
      earthSettlerPool: { ...current.earthSettlerPool, availableSettlers: 20_000 },
      venus: { ...current.venus, isUnlocked: true, unlockedByPolicyId: 'test-cloud',
        unlockedSettlementTypes: ['cloud'], settlements: { [ordinary.id]: ordinary },
        cloudSettlementProjects: {} } });

    const service = TestBed.inject(VenusCloudSettlementService);
    const [first, second] = preparedColonizationContracts.cloudSites;
    if (!first || !second) throw new Error('Expected prepared atmospheric sites');
    const request = { name: 'Cloud Reborn', siteId: first.definition.id,
      primaryFocus: 'agriculture' as const, settlers: 20_000, investmentPresetId: 'standard' as const };
    expect(service.evaluateStart(request).isValid).toBe(true);
    expect(service.start(request)).toBe(true);
    expect(service.projects()).toHaveLength(1);

    const saved = state.serialise();
    state.reset();
    state.hydrate(saved);
    TestBed.tick();
    expect(service.projects()).toHaveLength(1);
    expect(state.colonization().earthSettlerPool.allocations).toHaveLength(1);
    expect(service.evaluateStart({ ...request, name: 'Second pending root', siteId: second.definition.id })
      .isValid).toBe(false);
  });

  it('matches funded delivery and arrival across stepped hydration and coalesced catch-up', () => {
    const stepped = runCloudFounding(true);
    const coalesced = runCloudFounding(false);
    expect(coalesced).toEqual(stepped);
    const settlement: RegionalOrCloudSettlementRecord | undefined =
      Object.values(stepped.colonization.venus.settlements)[0];
    expect(settlement).toMatchObject({ kind: 'cloud', siteId: preparedColonizationContracts.cloudSites[0]
      ?.definition.id, population: 20_000 });
    expect(stepped.colonization.venus.cloudSettlementProjects).toEqual({});
    expect(stepped.colonization.venus.earthSettlerTransits).toEqual([]);
    expect(stepped.colonization.venus.fundedSupportCohorts).toContainEqual(expect.objectContaining({
      source: 'founding', residentCount: 20_000,
    }));
    expect(stepped.mercuryBuildQueue).toEqual([]);
    expect(stepped.mercuryComponentDeliveries).toEqual([]);
  });
});

function runCloudFounding(hydrateEachYear: boolean): SerializedGameState {
  const { state } = setupMercuryYear(1);
  while (state.mercuryBuildQueue().length > 0) state.shiftMercuryBuildQueue();
  const data = TestBed.inject(DataService);
  const components = mercuryComponentsJson as unknown as MercuryComponent[];
  vi.spyOn(data, 'getMercuryComponent').mockImplementation(id => components.find(item => item.id === id));
  state.updateMercuryResources({ commonOre: 2_000, rareMetals: 2_000, polarVolatiles: 200 });
  const current = state.colonization();
  state.setColonizationState({ ...current,
    earthSettlerPool: { ...current.earthSettlerPool, availableSettlers: 20_000 },
    venus: { ...current.venus, isUnlocked: true, unlockedByPolicyId: 'test-cloud',
      unlockedSettlementTypes: ['cloud'] } });
  state.unlockTech('earth_fusion_drives');
  const service = TestBed.inject(VenusCloudSettlementService);
  const site = preparedColonizationContracts.cloudSites[0]?.definition;
  if (!site) throw new Error('Expected prepared cloud site');
  const request = { name: 'Cloud North', siteId: site.id, primaryFocus: 'agriculture' as const,
    settlers: 20_000, investmentPresetId: 'standard' as const };
  const evaluation = service.evaluateStart(request);
  if (!evaluation.isValid) throw new Error(evaluation.reason ?? 'Cloud project evaluation failed');
  if (!service.start(request)) throw new Error('Expected evaluated cloud project to start');
  const project = service.projects()[0];
  if (!project) throw new Error('Expected the cloud project record');
  const allocation = state.colonization().earthSettlerPool.allocations.find(item =>
    item.target.kind === 'cloud_project' && item.target.projectId === project.id);
  if (!allocation) throw new Error('Expected reserved Earth passengers');
  expect(state.launchSettlerTransport(allocation.id, state.gameYear(), 'fusion')).toBe(false);

  advanceYears(state, 8, hydrateEachYear);
  expect(state.colonization().venus.cloudSettlementProjects[project.id]?.completedComponentIds)
    .toEqual(project.requiredComponentIds);
  if (!state.launchSettlerTransport(allocation.id, state.gameYear(), 'fusion')) {
    throw new Error('Expected passengers to launch after all components arrived');
  }
  const flight = state.colonization().venus.earthSettlerTransits.find(item =>
    item.allocationId === allocation.id);
  if (!flight) throw new Error('Expected the paid cloud passenger flight');
  advanceYears(state, Math.ceil(flight.arrivalYear - state.gameYear()), hydrateEachYear);

  const city = state.colonization().venus.settlements[project.id];
  if (!city || city.kind !== 'cloud') throw new Error('Expected the cloud settlement after arrival');
  const save = { ...state.serialise(), saveTimestamp: 0 };
  TestBed.resetTestingModule();
  return save;
}

function advanceYears(state: ReturnType<typeof setupMercuryYear>['state'], years: number,
  hydrateEachYear: boolean): void {
  if (!hydrateEachYear) {
    queueMercuryMonths(state, years * 12);
    drainMercuryMonths();
    return;
  }
  for (let year = 0; year < years; year += 1) {
    advanceMercuryMonths(state, 12);
    const save = state.serialise();
    state.reset();
    state.hydrate(save);
    TestBed.tick();
  }
}
