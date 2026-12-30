import type {
  ColonizationState, MercuryComponentDelivery, MercuryQueueEntry, ResourceStore, TerminatorConstructionProject,
} from '@app/core/models';
import type { PreparedTerminatorExpansionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import type { TerminatorProjectDefinition } from '../../models/colonization-special-project.model';
import type { MercuryComponent } from '../data.service';
import { isPreparedTerminatorExpansionClaim } from '../../models/colonization-prepared-terminator-claim.validation';
import { isTerminatorProjectDefinition } from '../../models/colonization-special-project.validation';
import { isTerminatorConstructionProject } from '../../models/colonization-terminator-construction.validation';
import { isTerminatorCityRecord } from '../../models/colonization-site.validation';
import { canAffordResources, subtractResources } from '../../systems/colonization/colonization-economy';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';
import { isResearchOutpostIdentityReserved } from '../../models/colonization-outpost-world';
import { quoteMercuryPayment } from '../../models/mercury-payment';

export interface TerminatorExpansionTransactionInput {
  readonly paymentMultiplier?: number;
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly availableResources: Readonly<ResourceStore>;
  readonly queue: MercuryQueueEntry[];
  readonly deliveries: readonly MercuryComponentDelivery[];
  readonly claim: PreparedTerminatorExpansionClaim;
  readonly definition: TerminatorProjectDefinition | undefined;
  readonly component: MercuryComponent | undefined;
  readonly year: number;
}

export interface TerminatorExpansionTransactionResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly queue: MercuryQueueEntry[];
  readonly projectCost: Readonly<ResourceStore>;
  readonly started: boolean;
}

export function startTerminatorExpansionTransaction(
  input: TerminatorExpansionTransactionInput,
): TerminatorExpansionTransactionResult {
  const { state, claim, definition, year } = input;
  if (!isPreparedTerminatorExpansionClaim(claim) || !isTerminatorProjectDefinition(definition)
    || claim.claimedYear !== year || claim.routeId !== definition.routeId || claim.cityId.length === 0
    || claim.projectId === claim.cityId) return unchanged(input);
  const city = state.venus.terminatorCities[claim.cityId];
  if (!city || Object.keys(state.venus.terminatorCities).length !== 1
    || city.routeId !== claim.routeId || city.commissionedYear > year
    || !isTerminatorCityRecord(city, definition)) return unchanged(input);
  const projects = getOwnedExpansionProjects(state, city.id, definition);
  if (!projects || projects.completed !== city.expansionModules
    || projects.completed + projects.pending >= definition.maximumExpansionModules
    || !hasCompletedBaseProject(state, city.id, definition)
    || !hasUniqueProjectId(input, claim.projectId, definition)) return unchanged(input);
  const cost = quoteMercuryPayment(definition.expansion.mercuryCost, input.paymentMultiplier);
  if (!matchesBoundComponent(input.component, definition)
    || !isWholeCost(input.resources) || !isWholeCost(input.availableResources)
    || !isWholeCost(cost) || !canAffordResources(input.resources, cost)
    || !canAffordResources(input.availableResources, cost)
    || !hasConsistentPendingModules(input.queue, input.deliveries, projects.all, definition)) return unchanged(input);

  let annualResourceLedger: ColonizationState['annualResourceLedger'];
  try {
    annualResourceLedger = recordMercurySink(state.annualResourceLedger, year, 'oneTimePurchases', cost);
  } catch (error) {
    if (error instanceof RangeError) return unchanged(input);
    throw error;
  }
  const projectId = claim.projectId;
  const project: TerminatorConstructionProject = {
    kind: 'terminator_expansion', id: projectId, cityId: city.id, name: city.name,
    routeId: city.routeId, startedYear: year,
    requiredComponentIds: [definition.expansionComponentId], completedComponentIds: [],
    completedYear: null,
  };
  const entry: MercuryQueueEntry = {
    id: queueId(projectId), componentId: definition.expansionComponentId, targetPlanet: 'venus',
    paidCost: { ...cost }, progressYears: 0, totalYears: definition.expansion.durationYears,
    projectId, projectKind: 'terminator',
  };
  return {
    state: { ...state, annualResourceLedger, venus: { ...state.venus,
      terminatorProjects: { ...state.venus.terminatorProjects, [projectId]: project } } },
    resources: subtractResources(input.resources, cost),
    queue: [...input.queue, entry],
    projectCost: cost,
    started: true,
  };
}

interface ExpansionProjectCounts {
  readonly all: readonly TerminatorConstructionProject[];
  readonly completed: number;
  readonly pending: number;
}

function getOwnedExpansionProjects(state: ColonizationState, cityId: string,
  definition: TerminatorProjectDefinition): ExpansionProjectCounts | null {
  const entries = Object.entries(state.venus.terminatorProjects);
  if (!entries.every(([id, project]) => project.id === id
    && isTerminatorConstructionProject(project, definition) && project.cityId === cityId
    && project.name === state.venus.terminatorCities[cityId]?.name)) return null;
  const expansions = entries.map(([, project]) => project)
    .filter(project => project.kind === 'terminator_expansion');
  const completed = expansions.filter(project => project.completedYear !== null).length;
  return { all: expansions, completed, pending: expansions.length - completed };
}

function hasCompletedBaseProject(state: ColonizationState, cityId: string,
  definition: TerminatorProjectDefinition): boolean {
  const baseProjects = Object.values(state.venus.terminatorProjects)
    .filter(project => project.kind === 'terminator_commission');
  const project = baseProjects.length === 1 ? baseProjects[0] : undefined;
  const city = state.venus.terminatorCities[cityId];
  return !!project && !!city && isTerminatorConstructionProject(project, definition)
    && project.cityId === cityId && project.name === city.name && project.routeId === city.routeId
    && project.completedYear === city.commissionedYear;
}

function hasConsistentPendingModules(queue: readonly MercuryQueueEntry[],
  deliveries: readonly MercuryComponentDelivery[],
  projects: readonly TerminatorConstructionProject[], definition: TerminatorProjectDefinition): boolean {
  const pendingIds = new Set(projects.filter(project =>
    project.kind === 'terminator_expansion' && project.completedYear === null).map(project => project.id));
  const seen = new Set<string>();
  // NOTE: Paid modules may predate research. Validate the stored whole invoice, never reprice it.
  for (const entry of queue) {
    if (entry.componentId !== definition.expansionComponentId
      && !(entry.projectId && pendingIds.has(entry.projectId))) continue;
    if (!entry.projectId || !pendingIds.has(entry.projectId) || seen.has(entry.projectId)
      || entry.id !== queueId(entry.projectId) || entry.componentId !== definition.expansionComponentId
      || entry.targetPlanet !== 'venus' || entry.projectKind !== 'terminator'
      || entry.totalYears !== definition.expansion.durationYears
      || !isWholeCost(entry.paidCost)) return false;
    seen.add(entry.projectId);
  }
  for (const delivery of deliveries) {
    if (delivery.componentId !== definition.expansionComponentId
      && !(delivery.projectId && pendingIds.has(delivery.projectId))) continue;
    if (!delivery.projectId || !pendingIds.has(delivery.projectId) || seen.has(delivery.projectId)
      || delivery.componentId !== definition.expansionComponentId
      || delivery.targetPlanet !== 'venus' || delivery.projectKind !== 'terminator') return false;
    seen.add(delivery.projectId);
  }
  return seen.size === pendingIds.size;
}

function hasUniqueProjectId(input: TerminatorExpansionTransactionInput,
  projectId: string, definition: TerminatorProjectDefinition): boolean {
  const { state, queue } = input;
  const occupied = [
    ...Object.keys(state.mars.settlements), ...Object.keys(state.venus.settlements),
    ...Object.keys(state.mars.researchOutposts), ...Object.keys(state.venus.researchOutposts),
    ...Object.keys(state.mars.cloudSettlementProjects), ...Object.keys(state.venus.cloudSettlementProjects),
    ...Object.keys(state.mars.terminatorCities), ...Object.keys(state.venus.terminatorCities),
    ...Object.keys(state.mars.terminatorProjects), ...Object.keys(state.venus.terminatorProjects),
    ...state.mars.commitments.flatMap(item => [item.id, item.settlementId]),
    ...state.venus.commitments.flatMap(item => [item.id, item.settlementId]),
  ];
  return !occupied.includes(projectId) && !isResearchOutpostIdentityReserved(state, projectId)
    && !queue.some(entry => entry.id === projectId
    || entry.id === queueId(projectId)
    || entry.componentId === definition.expansionComponentId && entry.projectId === projectId);
}

function matchesBoundComponent(component: MercuryComponent | undefined,
  definition: TerminatorProjectDefinition): boolean {
  return component?.id === definition.expansionComponentId && component.projectOnly === 'terminator'
    && component.targetEffect === 'terminator_component'
    && component.buildTimeYears === definition.expansion.durationYears
    && sameCost(component.cost, definition.expansion.mercuryCost);
}

function queueId(projectId: string): string {
  return `terminator-order:${projectId}:expansion`;
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function isWholeCost(value: Readonly<ResourceStore>): boolean {
  return [value.commonOre, value.rareMetals, value.polarVolatiles]
    .every(amount => Number.isSafeInteger(amount) && amount >= 0);
}

function unchanged(input: TerminatorExpansionTransactionInput): TerminatorExpansionTransactionResult {
  return { state: input.state, resources: input.resources, queue: input.queue,
    projectCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, started: false };
}
