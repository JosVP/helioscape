import { describe, expect, it } from 'vitest';
import { marsColonization as marsJson } from '@app/core/testing/colonization-test-data';
import sharedJson from '../../../../public/data/colonization/shared.json';
import { venusColonization as venusJson } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition, ColonizationSharedData } from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { DebugService } from '@app/core/services/debug.service';
import type { EventBusService } from '@app/core/services/event-bus.service';
import { createInitialColonization } from '@app/core/services/game-state/colonization-state.reducer';
import {
  processColonizationYear,
  type ColonizationYearGameState,
} from './colonization/colonization-year-processor';

const definitions = [marsJson, venusJson] as unknown as ColonizationPlanetDefinition[];
const tuning = sharedJson as unknown as ColonizationSharedData;

describe('ColonizationService fusion transport dispatch', () => {
  it('dispatches held Earth settlers in the year Fusion Drives completes', () => {
    let state = createInitialColonization(definitions, 2033, tuning.developmentStages);
    state = { ...state, mars: { ...state.mars, isUnlocked: true, unlockedByPolicyId: 'test',
      unlockedSettlementTypes: ['surface'], earthSettlerReserve: 20_000, earthSettlerQueue: 40_000 } };
    const gameState: ColonizationYearGameState = {
      colonization: () => state,
      timelineRevision: () => 0,
      setColonizationState: (next) => { state = next; },
      recordColonizationWithCulture: (next) => { state = next; },
    };

    processColonizationYear(gameState, createDataService() as DataService,
      { enableColonization: () => false } as DebugService, {} as EventBusService,
      2033, {}, { missionAuthorised: false, impacted: false, impactYear: 0,
        lifeConfirmed: false, venusSolarDayResult: 0 }, ['earth_fusion_drives']);

    expect(state.mars.earthSettlerTransits).toEqual([expect.objectContaining({
      settlers: 60_000, launchedYear: 2033, arrivalYear: 2034, propulsionMode: 'fusion',
    })]);
  });
});

function createDataService(): Pick<DataService, 'getAllColonizationPlanets' |
  'getColonizationShared' | 'getTransportUnlockNodeIds'> {
  return {
    getAllColonizationPlanets: () => definitions,
    getColonizationShared: () => tuning,
    getTransportUnlockNodeIds: () => ['earth_fusion_drives'],
  };
}
