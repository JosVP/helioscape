import type { SerializedGameState } from '@app/core/models';
import { createInitialJovianExportNetworks } from '@app/core/models';
import { createInitialOuterResearchOutposts } from '../models/colonization-outpost-world';
import { createColonizationPlanetTestState, createOrdinarySettlementTestRecord }
  from '@app/core/testing/colonization-state-test-fixtures';

export function makeShipmentState(overrides: Partial<SerializedGameState> = {}): Pick<SerializedGameState,
  'gameYear' | 'simulationMonthOfYear' | 'completedTechs' | 'planetUnlocks' | 'terraforming' | 'mercuryBuildQueue' |
  'mercuryComponentDeliveries' | 'jovianExportNetworks' | 'venusNitrogenExportActivationYear' |
  'colonization'> {
  return {
    gameYear: 2033, simulationMonthOfYear: 0, completedTechs: [],
    planetUnlocks: {
      earth: { planetId: 'earth', status: 'unlocked', firedFlags: [] },
      mercury: { planetId: 'mercury', status: 'locked', firedFlags: [] },
      mars: { planetId: 'mars', status: 'unlocked', firedFlags: [] },
      venus: { planetId: 'venus', status: 'unlocked', firedFlags: [] },
    },
    terraforming: Object.fromEntries(['earth', 'mars', 'venus'].map((planetId) => [planetId, {
      planetId, currentPhaseId: '', phaseStartYear: 2033, effectivePhaseDuration: 1,
      activeChoiceIds: [], activeBoostIds: [], activeAlwaysAvailableIds: [], venusOpeningDecision: null,
      sliderValues: {}, pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
      completedPhaseIds: [], completedPhaseYears: {}, stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [],
      actionDeliveries: [], waterLevelKm3: 0, controlledWater: null,
    }])),
    mercuryBuildQueue: [], mercuryComponentDeliveries: [],
    colonization: makeShipmentColonization(false),
    jovianExportNetworks: createInitialJovianExportNetworks(),
    venusNitrogenExportActivationYear: null,
    ...overrides,
  };
}

export function makeShipmentColonization(hasPopulation: boolean): SerializedGameState['colonization'] {
  const settlement = createOrdinarySettlementTestRecord('mars', {
    id: 'mars_city', name: 'Mars City', population: 1,
  });
  const transitTarget = hasPopulation
    ? { kind: 'existing_settlement' as const, planetId: 'mars' as const, settlementId: settlement.id }
    : { kind: 'ordinary_founding' as const, planetId: 'mars' as const,
      projectId: 'founding:mars_city', settlementId: settlement.id, settlementName: settlement.name,
      regionId: settlement.regionId, environment: settlement.environment,
      primaryFocus: settlement.primaryFocus, investmentPresetId: 'basic' as const };
  const mars = createColonizationPlanetTestState('mars', {
    isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'],
    earthSettlerTransits: [{ id: 'earth-settlers:mars:2043',
      allocationId: 'earth-settlers:mars:allocation:2043',
      target: transitTarget,
      settlers: 60_000, paidCost: { commonOre: 6, rareMetals: 2, polarVolatiles: 0 },
      launchedYear: 2043, arrivalYear: 2047, propulsionMode: 'chemical' }],
    settlements: hasPopulation ? { [settlement.id]: settlement } : {}, lastSimulatedYear: 2044,
  });
  const venus = createColonizationPlanetTestState('venus', {
    isUnlocked: true, unlockedByPolicyId: 'test', unlockedSettlementTypes: ['surface'],
    lastSimulatedYear: 2044,
  });
  return { mars, venus, earthSettlerPool: { availableSettlers: 0,
    allocations: [], firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
  outerWorldResearchOutposts: createInitialOuterResearchOutposts() };
}
