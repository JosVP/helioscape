import type {
  JovianExportSourceId, MercuryComponentDelivery, MercuryQueueEntry, SerializedGameState,
} from '@app/core/models';
import type { ResourceStore } from '@app/core/models/mercury-state.model';
import economyJson from '../../../../public/data/colonization/economy.json';
import mercuryComponents from '../../../../public/data/mercury-components.json';
import { colonization } from './save-colonization-schema';
import { cultureQueue, cultureHistory, hasCoherentCultureOccurrences } from './save-culture-schema';
import { bio, composer, planet, terraforming, unlock } from './save-world-schema';
import { array, boolean, destination, nullable, number, oneOf, optional, record, resources,
  shape, strings, text } from './save-validation';
import type { SaveValidator } from './save-validation';
import { isResearchOutpostPlanetId } from '../models/colonization-outpost-world';
import { hasValidColonizationAggregatePopulation } from '../models/colonization-state-references.validation';
import { hasValidResearchState } from './game-state/research-state.validation';

const exportNetwork = (source: JovianExportSourceId): SaveValidator => shape({
  source: oneOf(source), destination: oneOf('mars', 'venus', null), activationYear: nullable(number),
  extractionRate: number, deliveredWater: number, deliveryProgress: number,
});

const month = (value: unknown): boolean => Number.isInteger(value) &&
  (value as number) >= 0 && (value as number) < 12;

const monthAlignedYears = (value: unknown): boolean => number(value) &&
  Math.abs((value as number) * 12 - Math.round((value as number) * 12)) < 1e-8;
const nonNegativeYears = (value: unknown): boolean => number(value) && (value as number) >= 0;

const replenishmentTargets = (value: unknown): boolean => resources(value) &&
  (Object.keys(economyJson.dysonFunding.replenishmentTargets) as (keyof ResourceStore)[])
    .every((resource) => {
      const target = (value as ResourceStore)[resource];
      return Number.isSafeInteger(target)
        && target >= economyJson.dysonFunding.replenishmentTargets[resource];
    });

const wholeResources: SaveValidator = shape({
  commonOre: (value) => Number.isSafeInteger(value) && (value as number) >= 0,
  rareMetals: (value) => Number.isSafeInteger(value) && (value as number) >= 0,
  polarVolatiles: (value) => Number.isSafeInteger(value) && (value as number) >= 0,
});
const mercuryQueueEntry = shape({
  id: text, componentId: text, targetPlanet: (value) => value === 'mercury' || destination(value),
  paidCost: wholeResources, progressYears: nonNegativeYears, totalYears: number, projectId: optional(text),
  orderId: optional(text), orderStarted: optional(oneOf(true)),
  projectKind: optional(oneOf('cloud_settlement', 'terminator', 'research_outpost', 'terminator_propulsion')),
});

function isValidMercuryBuildQueue(value: unknown): boolean {
  if (!array(mercuryQueueEntry)(value)) return false;
  const entries = value as MercuryQueueEntry[];
  const ids = new Set<string>();
  const closedOrders = new Set<string>();
  let currentOrderId: string | null = null;
  let currentOrderStarted: boolean | null = null;
  for (const entry of entries) {
    if (ids.has(entry.id)) return false;
    ids.add(entry.id);
    if ((entry.projectId === undefined) !== (entry.projectKind === undefined)
      || (entry.projectId !== undefined && !isValidProjectTarget(entry.projectKind, entry.targetPlanet))) return false;
    if (entry.orderId !== undefined && (!entry.orderId.trim() || entry.projectId !== undefined
      || entry.projectKind !== undefined)) return false;
    if (entry.orderStarted !== undefined && entry.orderId === undefined) return false;
    if (entry.orderId !== undefined && entry.progressYears > 0 && entry.orderStarted !== true) return false;
    const orderId = entry.orderId === undefined ? null : `order:${entry.orderId}`;
    const projectId = entry.projectId === undefined ? null : `${entry.projectKind}:${entry.projectId}`;
    const groupId = orderId ?? projectId;
    if (groupId !== currentOrderId) {
      if (currentOrderId !== null) closedOrders.add(currentOrderId);
      if (groupId !== null && closedOrders.has(groupId)) return false;
      currentOrderId = groupId;
      currentOrderStarted = entry.orderId === undefined ? null : entry.orderStarted === true;
    } else if (entry.orderId !== undefined && currentOrderStarted !== (entry.orderStarted === true)) {
      return false;
    }
  }
  return true;
}

const mercuryComponentDelivery = shape({ id: text, componentId: text, targetPlanet: destination,
  launchedYear: number, launchedMonth: month, arrivalYear: number, arrivalMonth: month,
  projectId: optional(text), projectKind: optional(oneOf('cloud_settlement', 'terminator', 'research_outpost',
    'terminator_propulsion')) });

function isValidMercuryComponentDeliveries(value: unknown): boolean {
  if (!array(mercuryComponentDelivery)(value)) return false;
  return (value as MercuryComponentDelivery[]).every(delivery =>
    (delivery.projectId === undefined) === (delivery.projectKind === undefined)
    && (delivery.projectId === undefined || isValidProjectTarget(delivery.projectKind, delivery.targetPlanet)));
}

function isValidProjectTarget(
  kind: MercuryComponentDelivery['projectKind'], target: MercuryComponentDelivery['targetPlanet'] | 'mercury',
): boolean {
  return kind === 'research_outpost' ? isResearchOutpostPlanetId(target)
    : (kind === 'cloud_settlement' || kind === 'terminator' || kind === 'terminator_propulsion')
      && target === 'venus';
}

function hasValidControlledWater(state: SerializedGameState): boolean {
  return Object.entries(state.terraforming).every(([id, tf]) => {
    const water = tf.controlledWater;
    if (tf.planetId !== id || !state.planets[id]) return false;
    if (!water) return tf.asteroidDeliveries.length === 0;
    if ((id !== 'mars' && id !== 'venus') || (id === 'venus' && tf.venusOpeningDecision !== 'wild')
      || !Number.isSafeInteger(water.capPercent) || water.capPercent < 0 || water.capPercent > 100
      || water.initialCoveragePercent < 0 || water.initialCoveragePercent >= water.capPercent
      || !Number.isSafeInteger(water.initialVolumeKm3) || water.initialVolumeKm3 < 0
      || !Number.isSafeInteger(water.targetVolumeKm3) || water.targetVolumeKm3 <= 0
      || !Number.isSafeInteger(tf.waterLevelKm3) || tf.waterLevelKm3 < water.initialVolumeKm3) return false;
    let committed = tf.waterLevelKm3 - water.initialVolumeKm3;
    for (const delivery of tf.asteroidDeliveries) {
      if (!Number.isSafeInteger(delivery.waterVolume) || delivery.waterVolume <= 0
        || !Number.isSafeInteger(delivery.mineralCost) || delivery.mineralCost < 0
        || delivery.arrivalYear < delivery.orderedYear) return false;
      committed += delivery.waterVolume;
    }
    const coverage = water.initialCoveragePercent + (water.capPercent - water.initialCoveragePercent)
      * (tf.waterLevelKm3 - water.initialVolumeKm3) / water.targetVolumeKm3;
    return committed <= water.targetVolumeKm3 && state.planets[id].waterCoveragePercent !== undefined
      && Math.abs(state.planets[id].waterCoveragePercent - coverage) < 1e-8;
  });
}

function hasValidTerminatorPropulsionOrderReferences(state: SerializedGameState): boolean {
  const orders = Object.values(state.colonization.venus.terminatorCities)
    .flatMap(city => city.propulsion.orders);
  const componentForOrder = (order: (typeof orders)[number]) =>
    mercuryComponents.find(component => component.id === (order.kind === 'repair'
      ? 'venus_terminator_repair' : 'venus_terminator_robust_upgrade'));
  if (orders.some(order => {
    const component = componentForOrder(order);
    return !component || !sameWholeResourceCost(order.cost, component.cost);
  })) return false;
  const queueEntries = state.mercuryBuildQueue.filter(entry =>
    entry.projectKind === 'terminator_propulsion');
  const deliveries = state.mercuryComponentDeliveries.filter(delivery =>
    delivery.projectKind === 'terminator_propulsion');
  const allIds = [...queueEntries.map(entry => entry.projectId), ...deliveries.map(item => item.projectId)];
  if (new Set(allIds).size !== allIds.length) return false;
  for (const entry of queueEntries) {
    const order = orders.find(candidate => candidate.id === entry.projectId);
    const component = order ? componentForOrder(order) : undefined;
    if (entry.targetPlanet !== 'venus' || !orders.some(order =>
      order.id === entry.projectId && order.stage === 'fabricating') ||
      !component || entry.componentId !== component.id ||
      !sameWholeResourceCost(entry.paidCost, component.cost) ||
      entry.totalYears !== component.buildTimeYears) return false;
  }
  for (const delivery of deliveries) {
    const order = orders.find(candidate => candidate.id === delivery.projectId);
    const component = order ? componentForOrder(order) : undefined;
    if (delivery.targetPlanet !== 'venus' || !orders.some(order =>
      order.id === delivery.projectId && order.stage === 'in_transit') ||
      !component || delivery.componentId !== component.id) return false;
  }
  return orders.every(order => {
    const queueCount = queueEntries.filter(entry => entry.projectId === order.id).length;
    const deliveryCount = deliveries.filter(entry => entry.projectId === order.id).length;
    if (order.stage === 'fabricating') return queueCount === 1 && deliveryCount === 0;
    if (order.stage === 'in_transit') return queueCount === 0 && deliveryCount === 1;
    return queueCount === 0 && deliveryCount === 0;
  });
}

function sameWholeResourceCost(
  left: Readonly<ResourceStore>, right: Readonly<ResourceStore>,
): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals &&
    left.polarVolatiles === right.polarVolatiles;
}

const schema = shape({
  saveTimestamp: (value) => number(value) && Math.abs(value as number) <= 8.64e15,
  gameYear: number, gameSpeed: oneOf(1, 4, 10, 25), isPaused: boolean, isFirstPlaythrough: boolean,
  simulationMonthOfYear: (value) => Number.isInteger(value) && (value as number) >= 0 &&
    (value as number) < 12,
  simulationMonthProgress: (value) => number(value) && (value as number) >= 0 && (value as number) < 1,
  pendingSimulationMonths: (value) => Number.isSafeInteger(value) && (value as number) >= 0,
  planets: record(planet), completedTechs: strings, completedResearchYears: record(number),
  activeResearch: array(shape({ trackId: text, planetId: text, slotId: nullable(text),
    isPaused: boolean, startYear: number, elapsedBeforeStart: number })),
  arcLog: record(array(shape({ arcId: text, findingId: text, year: number, title: text,
    summary: text, eventId: optional(text) }))),
  pendingFork: nullable(shape({ techId: text, planetId: text, forkId: text })),
  planetUnlocks: record(unlock), mercuryResources: resources,
  mercuryReplenishmentTargets: replenishmentTargets,
  mercuryBuildings: array(shape({ id: text, buildingId: text, col: number, row: number, paidCost: wholeResources,
    status: oneOf('building', 'operational'), buildProgressYears: monthAlignedYears, totalBuildYears: number,
    commissionedYear: optional(number) })),
  mercuryBuildQueue: isValidMercuryBuildQueue,
  mercuryComponentDeliveries: isValidMercuryComponentDeliveries,
  europaImpactMission: shape({ moonId: oneOf('europa', 'callisto', 'ganymede'), status: oneOf('native', 'in_transit', 'destroyed'),
    destinationPlanetId: oneOf('venus', null), departureYear: nullable(number), arrivalYear: nullable(number) }),
  jovianExportNetworks: shape({ europa: exportNetwork('europa'), ganymede: exportNetwork('ganymede'),
    callisto: exportNetwork('callisto') }),
  venusNitrogenExportActivationYear: nullable(number),
  dysonPanelCount: number, dysonPanelsAwaitingLaunch: number, dysonPanelTier: oneOf('basic', 'mid', 'hardened'),
  dysonCoveragePercent: number, dysonEnergyWatts: number, kardashevLevel: number,
  completedMilestones: strings, naturalistCount: number, architectCount: number,
  colonistBonuses: shape({ denseLiving: boolean, openEnvironment: boolean }), earthFlags: record(boolean),
  cultureEventQueue: cultureQueue,
  cultureEventHistory: cultureHistory,
  bioPhases: record(bio), bioComposer: record(composer),
  europaState: shape({ missionAuthorised: boolean, impactYear: number, impacted: boolean,
    lifeConfirmed: boolean, venusSolarDayResult: number, venusOceanCoverageResult: number }),
  terraforming: record(terraforming), colonization,
  currentSaveSlot: oneOf(0, 1, 2, 3), mercurySelectedZone: nullable(text),
  mercurySelectedDestination: nullable(destination),
  mercuryMiners: shape({ poolCount: number, assignments: record(number) }),
  mercurySlotStates: record(oneOf('locked', 'available', 'building', 'operational')),
  resourceReservations: resources, mercuryPurchasedUpgrades: strings,
  mercuryBuildingOverdriveTiers: record(oneOf(1, 2)),
  mercuryStartingBuildStep: number, mercuryStartingBuildComplete: boolean,
} satisfies Record<keyof SerializedGameState, SaveValidator>);

/** The exact current contract, including nested state; no compatibility or missing-field defaults. */
export function isCurrentSerializedGameState(value: unknown): value is SerializedGameState {
  if (!schema(value)) return false;
  const state = value as SerializedGameState;
  if (!hasValidResearchState(state)) return false;
  if (!hasCoherentCultureOccurrences(state.cultureEventQueue, state.cultureEventHistory)) return false;
  if (!hasValidColonizationAggregatePopulation(state.colonization, state.planets)) return false;
  if (!hasValidControlledWater(state)) return false;
  if (!hasValidTerminatorPropulsionOrderReferences(state)) return false;
  // An empty unlock map makes GameStartupService treat a load as a fresh campaign.
  const planetIds = Object.keys(state.planets);
  return planetIds.length > 0 && planetIds.length === Object.keys(state.planetUnlocks).length &&
    planetIds.every((id) => state.planets[id].id === id && state.planetUnlocks[id]?.planetId === id) &&
    Object.keys(state.mercuryBuildingOverdriveTiers).every((buildingId) =>
      state.mercuryBuildings.some((building) => building.id === buildingId)) &&
    state.colonization.mars.planetId === 'mars' && state.colonization.venus.planetId === 'venus';
}