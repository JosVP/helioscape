import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { CloudSettlementBuildProject, EarthSettlerTransit, ResourceStore } from '@app/core/models';
import type { CloudProjectSettlerTarget } from '@app/core/models/colonization-settler.model';
import type { FundedSettlerAllocation } from '@app/core/models/colonization-settler-pool.model';
import { GameStateService } from '@app/core/services/game-state.service';
import { getCloudProjectRosterReads } from './colonization-cloud-project-read';

describe('cloud project roster support costs', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService] });
  });

  it('distinguishes reserved support from support already paid at launch', () => {
    const state = TestBed.inject(GameStateService);
    state.reset();
    const initial = state.colonization(), project = cloudProject(), target = cloudTarget(project);
    const cost: Readonly<ResourceStore> = { commonOre: 17, rareMetals: 3, polarVolatiles: 1 };
    const allocation: FundedSettlerAllocation = { id: 'allocation', target, settlers: 10_000,
      reservedCost: cost, createdYear: 2101 };
    const reservedState = { ...initial,
      earthSettlerPool: { ...initial.earthSettlerPool, allocations: [allocation] },
      venus: { ...initial.venus, cloudSettlementProjects: { [project.id]: project } } };
    const reserved = getCloudProjectRosterReads([project], reservedState, () => null)[0];
    expect(reserved?.passengerSupportCost).toEqual(cost);
    expect(reserved?.passengerSupportStatus).toBe('reserved');

    const flight: EarthSettlerTransit = { id: 'flight', allocationId: allocation.id, target,
      settlers: allocation.settlers, paidCost: cost, launchedYear: 2101, arrivalYear: 2102,
      propulsionMode: 'fusion' };
    const inTransitState = { ...reservedState,
      earthSettlerPool: { ...reservedState.earthSettlerPool, allocations: [] },
      venus: { ...reservedState.venus, earthSettlerTransits: [flight] } };
    const inTransit = getCloudProjectRosterReads([project], inTransitState, () => null)[0];
    expect(inTransit?.passengerSupportCost).toEqual(cost);
    expect(inTransit?.passengerSupportStatus).toBe('paid');
  });
});

function cloudProject(): CloudSettlementBuildProject {
  return { id: 'cloud-project', name: 'Cloud North', siteId: 'venus-cloud-site-north',
    primaryFocus: 'agriculture', settlersCommitted: 10_000, investmentPresetId: 'standard',
    investedMercuryResources: { commonOre: 170, rareMetals: 160, polarVolatiles: 40 },
    requiredComponentIds: ['frame'], completedComponentIds: [], startedYear: 2100 };
}

function cloudTarget(project: CloudSettlementBuildProject): CloudProjectSettlerTarget {
  return { kind: 'cloud_project', planetId: 'venus', projectId: project.id, settlementId: project.id,
    name: project.name, siteId: project.siteId, primaryFocus: project.primaryFocus,
    investmentPresetId: project.investmentPresetId };
}
