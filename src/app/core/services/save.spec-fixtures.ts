import type { PlanetColonizationState, PlanetId, PlanetState, PlanetUnlockState,
  SerializedGameState } from '@app/core/models';
import { createInitialEuropaImpactMission, createInitialJovianExportNetworks } from '@app/core/models';
import economyJson from '../../../../public/data/colonization/economy.json';
import { createInitialOuterResearchOutposts } from '../models/colonization-outpost-world';
import { MERCURY_OPENING_MISSION_ID } from '../models/mercury-opening.model';

export function mercuryOpeningFixture(departureYear?: number): PlanetUnlockState {
  const mission = { planetId: 'mercury', missionId: MERCURY_OPENING_MISSION_ID } as const;
  return departureYear === undefined
    ? { ...mission, firedFlags: [], status: 'mission_available' }
    : { ...mission, firedFlags: [], status: 'in_transit', committedYear: departureYear,
      transitStartYear: departureYear, arrivalYear: departureYear + 4 };
}

const emptyColony = (planetId: 'mars' | 'venus', year: number): PlanetColonizationState => ({
  planetId, isUnlocked: false, unlockedByPolicyId: null, unlockedSettlementTypes: [],
  earthSettlerTransits: [], fundedSupportCohorts: [],
  settlements: {}, capitalSettlementId: null, terminatorCities: {}, terminatorProjects: {},
  terminatorRelocation: null,
  researchOutposts: {},
  researchOutpostProjects: {},
  reserves: { food: 0, minerals: 0, components: 0 },
  milestoneHistory: {
    civilizationAchievement: null, terraformingCompletionAchievement: null,
    highlyDevelopedSettlementYears: {},
  },
  cloudSettlementOperatingStates: {}, venusTransitions: {}, commitments: [],
  lastSimulatedYear: year,
  lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
  historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null },
});

const planetIds: readonly PlanetId[] = [
  'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto',
];

/** Complete current-schema fixture, not an unsafe cast disguising malformed nested state. */
export function currentSaveFixture(gameYear = 2040): SerializedGameState {
  return {
    saveTimestamp: 1, gameYear, gameSpeed: 1, simulationMonthOfYear: 0,
    simulationMonthProgress: 0, pendingSimulationMonths: 0, isPaused: true, isFirstPlaythrough: true,
    planets: Object.fromEntries(planetIds.map(id => [id, createPlanetState(id)])),
    completedTechs: [], completedResearchYears: {}, activeResearch: [], arcLog: {},
    pendingFork: null, planetUnlocks: Object.fromEntries(planetIds.map(id => [id,
      createPlanetUnlockState(id)])),
    mercuryResources: { commonOre: 7, rareMetals: 8, polarVolatiles: 9 },
    mercuryReplenishmentTargets: { ...economyJson.dysonFunding.replenishmentTargets },
    mercuryBuildings: [],
    mercuryBuildQueue: [], mercuryComponentDeliveries: [],
    europaImpactMission: createInitialEuropaImpactMission(),
    jovianExportNetworks: createInitialJovianExportNetworks(), venusNitrogenExportActivationYear: null,
    dysonPanelCount: 0, dysonPanelsAwaitingLaunch: 0, dysonPanelTier: 'basic',
    dysonCoveragePercent: 0, dysonEnergyWatts: 0, kardashevLevel: 0, completedMilestones: [],
    naturalistCount: 0, architectCount: 0, colonistBonuses: { denseLiving: false, openEnvironment: false },
    earthFlags: {}, cultureEventQueue: [], cultureEventHistory: [], bioPhases: {}, bioComposer: {},
    europaState: { missionAuthorised: false, impactYear: 0, impacted: false,
      lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 },
    terraforming: {}, colonization: { mars: emptyColony('mars', gameYear),
      venus: emptyColony('venus', gameYear),
    earthSettlerPool: { availableSettlers: 0, allocations: [],
        firstUnlockYear: null, lastGrantYear: null }, annualResourceLedger: null,
      outerWorldResearchOutposts: createInitialOuterResearchOutposts() },
    currentSaveSlot: 2, mercurySelectedZone: null, mercurySelectedDestination: null,
    mercuryMiners: { poolCount: 0, assignments: {} }, mercurySlotStates: {},
    resourceReservations: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    mercuryPurchasedUpgrades: [], mercuryBuildingOverdriveTiers: {},
    mercuryStartingBuildStep: 0, mercuryStartingBuildComplete: false,
  };
}

function createPlanetState(id: PlanetId): PlanetState {
  return {
    id, atmospherePressure: 0, temperatureCelsius: 0, terraformingPhase: 0,
    terraformingProgress: 0, terraformingChoices: {}, lockedOutChoices: [], population: 0,
    hasBiodome: false, terraformStartYear: 2033, terraformEndYear: 2033,
    visualParams: { waterGrowthRadius: 0, waterOpacity: 0, greenGrowthRadius: 0, greenOpacity: 0,
      lavaOpacity: 0, lavaHueShift: 0, cloudOpacity: 0, atmosphereDensity: 0,
      atmosphereColor: '#ffffff', cloudRotationSpeed: 0, axisSpinSpeed: 0,
      axisRotationDirection: 'prograde', cityLightsIntensity: 0 },
  };
}

function createPlanetUnlockState(id: PlanetId): PlanetUnlockState {
  return id === 'earth'
    ? { planetId: id, status: 'unlocked', unlockedYear: 2033, firedFlags: [] }
    : { planetId: id, status: 'locked', firedFlags: [] };
}