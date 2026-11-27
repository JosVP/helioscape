import type { PlanetColonizationState, SerializedGameState } from '@app/core/models';
import { createInitialEuropaImpactMission, createInitialJovianExportNetworks } from '@app/core/models';

const emptyColony = (planetId: 'mars' | 'venus'): PlanetColonizationState => ({
  planetId, isUnlocked: false, unlockedByPolicyId: null, unlockedSettlementTypes: [],
  availableSettlers: 0, earthSettlerReserve: 0, earthSettlerQueue: 0, earthSettlerTransits: [],
  settlements: {}, commitments: [], lastSimulatedYear: 2040, lastSettlerGrantYear: 2040,
  lastProjectionPhaseId: null, completedTransitionIds: [], cloudSettlementProjects: {},
  historicalFacts: { firstMillion: null, centennials: {}, firstSurfaceDescent: null,
    formerCapitalSettlementIds: [], capitalOvertaking: null },
});

/** Complete current-schema fixture, not an unsafe cast disguising malformed nested state. */
export function currentSaveFixture(): SerializedGameState {
  return {
    saveTimestamp: 1, gameYear: 2040, gameSpeed: 1, isPaused: true, isFirstPlaythrough: true,
    planets: { earth: {
      id: 'earth', atmospherePressure: 1, temperatureCelsius: 15, terraformingPhase: 0,
      terraformingProgress: 0, terraformingChoices: {}, lockedOutChoices: [], population: 0,
      hasBiodome: false, terraformStartYear: 2033, terraformEndYear: 2033,
      visualParams: { waterGrowthRadius: 0, waterOpacity: 0, greenGrowthRadius: 0, greenOpacity: 0,
        lavaOpacity: 0, lavaHueShift: 0, cloudOpacity: 0, atmosphereDensity: 0,
        atmosphereColor: '#ffffff', cloudRotationSpeed: 0, axisSpinSpeed: 0,
        axisRotationDirection: 'prograde', cityLightsIntensity: 0 },
    } },
    completedTechs: [], completedResearchYears: {}, activeResearch: [], arcLog: {},
    pendingFork: null, planetUnlocks: { earth: {
      planetId: 'earth', status: 'unlocked', unlockedYear: 2033, firedFlags: [],
    } },
    mercuryResources: { commonOre: 7, rareMetals: 8, polarVolatiles: 9 }, mercuryBuildings: [],
    mercuryBuildQueue: [], mercuryComponentDeliveries: [],
    europaImpactMission: createInitialEuropaImpactMission(),
    jovianExportNetworks: createInitialJovianExportNetworks(), venusNitrogenExportActivationYear: null,
    dysonPanelCount: 0, dysonPanelsAwaitingLaunch: 0, dysonPanelTier: 'basic',
    dysonCoveragePercent: 0, dysonEnergyWatts: 0, kardashevLevel: 0, completedMilestones: [],
    naturalistCount: 0, architectCount: 0, colonistBonuses: { denseLiving: false, openEnvironment: false },
    earthFlags: {}, cultureEventQueue: [], cultureEventHistory: [], bioPhases: {}, bioComposer: {},
    europaState: { missionAuthorised: false, impactYear: 0, impacted: false,
      lifeConfirmed: false, venusSolarDayResult: 0 },
    terraforming: {}, colonization: { mars: emptyColony('mars'), venus: emptyColony('venus') },
    currentSaveSlot: 2, mercurySelectedZone: null, mercurySelectedDestination: null,
    mercuryMiners: { poolCount: 0, assignments: {} }, mercurySlotStates: {},
    resourceReservations: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    mercuryPurchasedUpgrades: [], mercuryOverdriveTier: 0,
    mercuryStartingBuildStep: 0, mercuryStartingBuildComplete: false,
  };
}