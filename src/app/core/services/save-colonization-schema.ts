import { array, boolean, nullable, number, object, oneOf, record, resources, shape, strings, text } from './save-validation';
import {
  hasUniqueColonizationTransportIds, isEarthSettlerPool, isEarthSettlerTransit, isValidEarthTransitArray,
} from './save-colonization-transport-schema';
import { isColonyResourceAmounts } from '../models/colonization-economy.validation';
import {
  isCloudSettlementRecord, isOrdinarySettlementRecord,
} from '../models/colonization-settlement.validation';
import {
  isResearchOutpostRecord, isTerminatorCityRecord,
} from '../models/colonization-site.validation';
import { isTerminatorConstructionProject } from '../models/colonization-terminator-construction.validation';
import { isTerminatorRelocationPlan } from '../models/colonization-terminator-relocation.validation';
import { isResearchOutpostConstructionProject } from '../models/colonization-outpost-construction.validation';
import { isColonizationMilestoneHistory } from '../models/colonization-milestone.validation';
import { supportCohortsMatchSettlements } from './save-colonization-support-schema';
import { outerResearchOutposts } from './save-colonization-outpost-world-schema';

const planet = oneOf('mars', 'venus');
const type = oneOf('surface', 'cloud', 'marine', 'terminator');
const environment = oneOf('surface', 'coastal', 'underwater');
const focus = oneOf('agriculture', 'mining', 'city');
const preset = oneOf('basic', 'standard', 'accelerated');
const ledgerResource = (value: unknown): boolean =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const ledgerColonyAmounts = (value: unknown): boolean =>
  isColonyResourceAmounts(value) && Object.values(value).every(ledgerResource);
const ledgerResources = shape({
  commonOre: ledgerResource, rareMetals: ledgerResource, polarVolatiles: ledgerResource,
});
const ledgerRemainderResource = (value: unknown): boolean =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value < 1;
const ledgerRemainder = shape({
  commonOre: ledgerRemainderResource, rareMetals: ledgerRemainderResource,
  polarVolatiles: ledgerRemainderResource,
});
const annualResourceLedger = nullable(shape({
  year: ledgerResource,
  miningProduction: ledgerResources,
  miningProductionRemainder: ledgerRemainder,
  colonyImports: ledgerResources,
  colonyImportPaymentsByPlanet: shape({ mars: ledgerResources, venus: ledgerResources }),
  colonyImportedTonnesByPlanet: shape({ mars: ledgerColonyAmounts, venus: ledgerColonyAmounts }),
  colonyUnmetTonnesByPlanet: shape({ mars: ledgerColonyAmounts, venus: ledgerColonyAmounts }),
  settlerTransport: ledgerResources,
  dysonMaterials: ledgerResources,
  dysonMaterialsProcessed: boolean,
  oneTimePurchases: ledgerResources,
}));
const transition = shape({
  capabilityId: text, path: oneOf('terrestrial', 'marine', 'remain_aloft'),
  status: oneOf('planned', 'committed', 'completed'), destinationRegionId: nullable(text),
  destinationEnvironment: nullable(environment),
  committedYear: nullable(number), completionYear: nullable(number), completedYear: nullable(number), cost: resources,
});
const commitmentBase = {
  id: text, planetId: planet, settlementId: text, settlersCommitted: number,
  investmentPresetId: preset, mercuryCost: resources, startedYear: number, completionYear: number,
};
const founding = shape({ ...commitmentBase, kind: oneOf('founding'), settlementName: text,
  regionId: text, environment, primaryFocus: focus });
const historyFact = shape({ settlementId: text, year: number });
const fundedSupportCohort = shape({
  id: text, settlementId: text, source: oneOf('founding', 'settler_arrival'),
  arrivalYear: number, residentCount: number,
});
const planetStateShape = shape({
  planetId: planet, isUnlocked: boolean, unlockedByPolicyId: nullable(text),
  unlockedSettlementTypes: array(type),
  earthSettlerTransits: array(isEarthSettlerTransit),
  fundedSupportCohorts: array(fundedSupportCohort),
  settlements: record((value) => isOrdinarySettlementRecord(value) || isCloudSettlementRecord(value)),
  capitalSettlementId: nullable(text), terminatorCities: record(isTerminatorCityRecord),
  terminatorRelocation: nullable(isTerminatorRelocationPlan),
  terminatorProjects: record(isTerminatorConstructionProject),
  researchOutposts: record(isResearchOutpostRecord),
  researchOutpostProjects: record(isResearchOutpostConstructionProject), reserves: isColonyResourceAmounts,
  milestoneHistory: isColonizationMilestoneHistory,
  cloudSettlementOperatingStates: record(oneOf('natural_buoyancy', 'decision_required', 'active_lift',
    'descent_planned', 'submergence_planned', 'grounded', 'submerged', 'lost')),
  venusTransitions: record(transition),
  commitments: array(founding),
  lastSimulatedYear: number, lastProjectionPhaseId: nullable(text),
  completedTransitionIds: strings,
  cloudSettlementProjects: record(shape({ id: text, name: text, siteId: text,
    primaryFocus: oneOf('agriculture', 'city'),
    settlersCommitted: number, investmentPresetId: preset, investedMercuryResources: ledgerResources,
    requiredComponentIds: strings, completedComponentIds: strings, startedYear: number })),
  historicalFacts: shape({ firstMillion: nullable(historyFact), centennials: record(number),
    firstSurfaceDescent: nullable(historyFact), formerCapitalSettlementIds: strings,
    capitalOvertaking: nullable(shape({ capitalSettlementId: text, overtakingSettlementId: text, year: number })) }),
});

function hasSafeColonyReserves(value: unknown): boolean {
  if (!isColonyResourceAmounts(value)) return false;
  return Object.values(value).every(amount => Number.isSafeInteger(amount) && amount >= 0);
}

function isPlanetState(value: unknown, expectedPlanet: 'mars' | 'venus'): boolean {
  if (!object(value) || !planetStateShape(value)) return false;
  const state = value as Record<string, unknown>;
  if (state['planetId'] !== expectedPlanet) return false;
  const settlements = state['settlements'] as Record<string, unknown>;
  const terminatorCities = state['terminatorCities'] as Record<string, unknown>;
  const terminatorProjects = state['terminatorProjects'] as Record<string, unknown>;
  const researchOutposts = state['researchOutposts'] as Record<string, unknown>;
  const researchOutpostProjects = state['researchOutpostProjects'] as Record<string, unknown>;
  const operatingStates = state['cloudSettlementOperatingStates'] as Record<string, unknown>;
  const transitions = state['venusTransitions'] as Record<string, unknown>;
  const projects = state['cloudSettlementProjects'] as Record<string, unknown>;
  const commitments = state['commitments'] as readonly unknown[];
  const supportCohorts = state['fundedSupportCohorts'] as readonly Record<string, unknown>[];
  const transits = state['earthSettlerTransits'] as readonly Record<string, unknown>[];
  const residents = { ...settlements, ...terminatorCities, ...researchOutposts };
  if (!hasSafeColonyReserves(state['reserves']) || !isValidEarthTransitArray(transits)) return false;
  if (commitments.length !== 0 || !hasValidCloudProjectRecords(projects, expectedPlanet)) return false;
  const capitalId = state['capitalSettlementId'];
  if (capitalId !== null && (typeof capitalId !== 'string' || !Object.hasOwn(settlements, capitalId))) return false;
  if (!recordsMatchOwner(settlements, expectedPlanet) ||
      !recordsMatchOwner(terminatorCities, expectedPlanet) ||
      !recordsMatchIds(terminatorProjects) ||
      !recordsMatchOwner(researchOutposts, expectedPlanet) ||
      !recordsMatchIds(researchOutpostProjects)) return false;
  if (!supportCohortsMatchSettlements(supportCohorts, residents)) return false;
  if (!Object.entries(operatingStates).every(([id]) =>
    (settlements[id] as { kind?: string } | undefined)?.kind === 'cloud')) return false;
  if (!Object.entries(transitions).every(([id]) => Object.hasOwn(settlements, id))) return false;
  return recordsMatchIds(projects);
}

function hasValidCloudProjectRecords(
  projects: Record<string, unknown>,
  expectedPlanet: 'mars' | 'venus',
): boolean {
  return Object.entries(projects).every(([id, value]) => {
    if (expectedPlanet !== 'venus' || !object(value)) return false;
    const project = value as Record<string, unknown>;
    const required = project['requiredComponentIds'];
    const completed = project['completedComponentIds'];
    if (project['id'] !== id || !Number.isSafeInteger(project['settlersCommitted']) ||
        typeof project['settlersCommitted'] !== 'number' || project['settlersCommitted'] < 10_000 ||
        !Number.isSafeInteger(project['startedYear']) || typeof project['startedYear'] !== 'number' ||
        project['startedYear'] < 0 || !Array.isArray(required) || required.length !== 3 ||
        !Array.isArray(completed)) return false;
    const requiredIds = required as unknown[];
    const completedIds = completed as unknown[];
    return requiredIds.every(componentId =>
      typeof componentId === 'string' && componentId.length > 0) &&
      new Set(requiredIds).size === requiredIds.length &&
      completedIds.every(componentId =>
        typeof componentId === 'string' && requiredIds.includes(componentId)) &&
      new Set(completedIds).size === completedIds.length;
  });
}

function recordsMatchOwner(records: Record<string, unknown>, expectedPlanet: string): boolean {
  return Object.entries(records).every(([id, item]) => {
    if (!object(item)) return false;
    const record = item as Record<string, unknown>;
    return record['id'] === id && record['planetId'] === expectedPlanet;
  });
}

function recordsMatchIds(records: Record<string, unknown>): boolean {
  return Object.entries(records).every(([id, item]) =>
    object(item) && (item as Record<string, unknown>)['id'] === id);
}

const colonizationShape = shape({
  mars: (value) => isPlanetState(value, 'mars'),
  venus: (value) => isPlanetState(value, 'venus'),
  earthSettlerPool: (value) => isEarthSettlerPool(value),
  annualResourceLedger: (value) => annualResourceLedger(value),
  outerWorldResearchOutposts: outerResearchOutposts,
});

export const colonization = (value: unknown): boolean => colonizationShape(value)
  && hasUniqueColonizationTransportIds(value);
