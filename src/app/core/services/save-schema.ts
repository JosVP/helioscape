import type { JovianExportSourceId, SerializedGameState } from '@app/core/models';
import { colonization } from './save-colonization-schema';
import { cultureQueue, cultureHistory, hasCoherentCultureOccurrences } from './save-culture-schema';
import { bio, composer, planet, terraforming, unlock } from './save-world-schema';
import { array, boolean, destination, nullable, number, oneOf, optional, record, resources,
  shape, strings, text } from './save-validation';
import type { SaveValidator } from './save-validation';

const exportNetwork = (source: JovianExportSourceId): SaveValidator => shape({
  source: oneOf(source), destination: oneOf('mars', 'venus', null), activationYear: nullable(number),
  extractionRate: number, deliveredWater: number, deliveryProgress: number,
});

const schema = shape({
  saveTimestamp: (value) => number(value) && Math.abs(value as number) <= 8.64e15,
  gameYear: number, gameSpeed: oneOf(1, 4, 10, 25), isPaused: boolean, isFirstPlaythrough: boolean,
  planets: record(planet), completedTechs: strings, completedResearchYears: record(number),
  activeResearch: array(shape({ trackId: text, planetId: text, slotId: optional(nullable(text)),
    isPaused: boolean, startYear: number, elapsedBeforeStart: number })),
  arcLog: record(array(shape({ arcId: text, findingId: text, year: number, title: text,
    summary: text, eventId: optional(text) }))),
  pendingFork: nullable(shape({ techId: text, planetId: text, forkId: text })),
  planetUnlocks: record(unlock), mercuryResources: resources,
  mercuryBuildings: array(shape({ id: text, buildingId: text, col: number, row: number,
    status: oneOf('building', 'operational'), buildProgressYears: number, totalBuildYears: number,
    commissionedYear: optional(number) })),
  mercuryBuildQueue: array(shape({ componentId: text, targetPlanet: (value) => value === 'mercury' || destination(value),
    progressYears: number, totalYears: number, projectId: optional(text) })),
  mercuryComponentDeliveries: array(shape({ id: text, componentId: text, targetPlanet: destination,
    launchedYear: number, arrivalYear: number, projectId: optional(text) })),
  europaImpactMission: shape({ moonId: oneOf('europa'), status: oneOf('native', 'in_transit', 'destroyed'),
    destinationPlanetId: oneOf('venus', null), departureYear: nullable(number), arrivalYear: nullable(number) }),
  jovianExportNetworks: shape({ ganymede: exportNetwork('ganymede'), callisto: exportNetwork('callisto') }),
  venusNitrogenExportActivationYear: nullable(number),
  dysonPanelCount: number, dysonPanelsAwaitingLaunch: number, dysonPanelTier: oneOf('basic', 'mid', 'hardened'),
  dysonCoveragePercent: number, dysonEnergyWatts: number, kardashevLevel: number,
  completedMilestones: strings, naturalistCount: number, architectCount: number,
  colonistBonuses: shape({ denseLiving: boolean, openEnvironment: boolean }), earthFlags: record(boolean),
  cultureEventQueue: cultureQueue,
  cultureEventHistory: cultureHistory,
  bioPhases: record(bio), bioComposer: record(composer),
  europaState: shape({ missionAuthorised: boolean, impactYear: number, impacted: boolean,
    lifeConfirmed: boolean, venusSolarDayResult: number }), terraforming: record(terraforming), colonization,
  currentSaveSlot: oneOf(0, 1, 2, 3), mercurySelectedZone: nullable(text),
  mercurySelectedDestination: nullable(destination),
  mercuryMiners: shape({ poolCount: number, assignments: record(number) }),
  mercurySlotStates: record(oneOf('locked', 'available', 'building', 'operational')),
  resourceReservations: resources, mercuryPurchasedUpgrades: strings, mercuryOverdriveTier: oneOf(0, 1, 2),
  mercuryStartingBuildStep: number, mercuryStartingBuildComplete: boolean,
} satisfies Record<keyof SerializedGameState, SaveValidator>);

/** The exact current contract, including nested state; no compatibility or missing-field defaults. */
export function isCurrentSerializedGameState(value: unknown): value is SerializedGameState {
  if (!schema(value)) return false;
  const state = value as SerializedGameState;
  if (!hasCoherentCultureOccurrences(state.cultureEventQueue, state.cultureEventHistory)) return false;
  // An empty unlock map makes GameStartupService treat a load as a fresh campaign.
  const planetIds = Object.keys(state.planets);
  return planetIds.length > 0 && planetIds.length === Object.keys(state.planetUnlocks).length &&
    planetIds.every((id) => state.planets[id].id === id && state.planetUnlocks[id]?.planetId === id) &&
    state.colonization.mars.planetId === 'mars' && state.colonization.venus.planetId === 'venus';
}