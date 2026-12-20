import type {
  CloudSettlementRecord, OrdinarySettlementRecord, PlanetColonizationState, TerminatorCityRecord,
} from '../models';
import { createTerminatorPropulsionState } from '../systems/colonization/terminator-propulsion.reducer';
import type { GameStateService } from '../services/game-state.service';

export function setVenusTestImpact(game: GameStateService, moon: 'europa' | 'callisto'): void {
  const year = game.gameYear();
  const coverage = moon === 'europa' ? 40 : 50;
  game.authoriseEuropa(year);
  game.setEuropaSolarDayResult(4, coverage);
  game.setEuropaImpacted();
  game.updatePlanetEnvironment('venus', { waterCoveragePercent: coverage });
  const save = game.serialise();
  game.hydrate({ ...save, europaImpactMission: {
    moonId: moon, status: 'destroyed', destinationPlanetId: 'venus',
    departureYear: year - (moon === 'europa' ? 60 : 65), arrivalYear: year,
  } });
}

export function createColonizationPlanetTestState(
  planetId: 'mars' | 'venus', overrides: Partial<PlanetColonizationState> = {},
): PlanetColonizationState {
  return {
    planetId,
    isUnlocked: false,
    unlockedByPolicyId: null,
    unlockedSettlementTypes: [],
    earthSettlerTransits: [],
    fundedSupportCohorts: [],
    settlements: {},
    capitalSettlementId: null,
    terminatorCities: {},
    terminatorProjects: {},
    terminatorRelocation: null,
    researchOutposts: {}, researchOutpostProjects: {},
    reserves: { food: 0, minerals: 0, components: 0 },
    milestoneHistory: {
      civilizationAchievement: null, terraformingCompletionAchievement: null,
      highlyDevelopedSettlementYears: {},
    },
    cloudSettlementOperatingStates: {},
    venusTransitions: {},
    commitments: [],
    lastSimulatedYear: 0,
    lastProjectionPhaseId: null,
    completedTransitionIds: [],
    cloudSettlementProjects: {},
    historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
      formerCapitalSettlementIds: [], capitalOvertaking: null },
    ...overrides,
  };
}

export function createOrdinarySettlementTestRecord(
  planetId: 'mars' | 'venus',
  overrides: Partial<OrdinarySettlementRecord> = {},
): OrdinarySettlementRecord {
  return {
    kind: 'ordinary',
    id: `${planetId}-test-settlement`,
    name: 'Test settlement',
    planetId,
    regionId: planetId === 'mars' ? 'mars_elysium' : 'venus_ishtar_highlands',
    environment: 'surface',
    primaryFocus: 'agriculture',
    foundedYear: 2033,
    population: 120_000,
    secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    ...overrides,
  };
}

export function createCloudSettlementTestRecord(
  overrides: Partial<CloudSettlementRecord> = {},
): CloudSettlementRecord {
  return {
    kind: 'cloud',
    id: 'venus-test-cloud',
    name: 'Test cloud settlement',
    planetId: 'venus',
    siteId: 'venus-cloud-site-north',
    primaryFocus: 'agriculture',
    foundedYear: 2033,
    population: 120_000,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    ...overrides,
  };
}

export function createTerminatorCityTestRecord(
  overrides: Partial<TerminatorCityRecord> = {},
): TerminatorCityRecord {
  return {
    kind: 'terminator',
    id: 'venus-test-terminator',
    name: 'Test Terminator city',
    planetId: 'venus',
    routeId: 'test-route',
    commissionedYear: 2033,
    propulsion: createTerminatorPropulsionState(2033, () => 0.5),
    population: 120_000,
    expansionModules: 0,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    ...overrides,
  };
}
