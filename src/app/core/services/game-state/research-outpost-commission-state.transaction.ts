import type {
  ColonizationState, MercuryQueueEntry, ResourceStore, ResearchOutpostConstructionProject,
} from '@app/core/models';
import type { PreparedResearchOutpostCommissionClaim } from '../../models/colonization-prepared-outpost-claim.model';
import type { PreparedResearchOutpostSite } from '../../models/colonization-prepared-outpost.model';
import type { MercuryComponent } from '../../models/mercury-data.model';
import { isPreparedResearchOutpostCommissionClaim } from '../../models/colonization-prepared-outpost-claim.validation';
import { validateSettlementName } from '../../systems/colonization/settlement-name';
import { canAffordResources, subtractResources } from '../../systems/colonization/colonization-economy';
import type { ColonizationIdentityTuning } from '../../models/colonization-history.model';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';
import {
  getResearchOutpostWorldState, getResearchOutpostWorldStates, updateResearchOutpostWorldState,
} from '../../models/colonization-outpost-world';

const REQUIRED_TECHS = ['earth_fusion_science', 'moon_closed_loop_life_support'] as const;
import { quoteMercuryPayment } from '../../models/mercury-payment';

export interface ResearchOutpostCommissionTransactionInput {
  readonly paymentMultiplier?: number;
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly availableResources: Readonly<ResourceStore>;
  readonly queue: MercuryQueueEntry[];
  readonly claim: PreparedResearchOutpostCommissionClaim;
  readonly site: PreparedResearchOutpostSite | undefined;
  readonly component: MercuryComponent | undefined;
  readonly allSites: readonly PreparedResearchOutpostSite[];
  readonly completedMilestones: readonly string[];
  readonly completedTechs: readonly string[];
  readonly identity: ColonizationIdentityTuning;
  readonly year: number;
}

export interface ResearchOutpostCommissionTransactionResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly queue: MercuryQueueEntry[];
  readonly projectCost: Readonly<ResourceStore>;
  readonly started: boolean;
}

export function startResearchOutpostCommissionTransaction(
  input: ResearchOutpostCommissionTransactionInput,
): ResearchOutpostCommissionTransactionResult {
  const { claim, site, component, year, state } = input;
  if (!isPreparedResearchOutpostCommissionClaim(claim) || !site || !component
    || claim.claimedYear !== year || claim.siteId !== site.definition.id
    || claim.planetId !== site.definition.planetId || site.project.siteId !== site.definition.id
    || site.project.unlockConditionId !== 'first_era_complete'
    || !hasResearchOutpostUnlock(input.completedMilestones, input.completedTechs)
    || !hasUniqueOutpostSite(input) || !hasUniqueIdentifiers(input)
    || !hasUniqueName(input) || !isBoundComponent(component, site)
    || !isWholeCost(input.resources) || !isWholeCost(input.availableResources)) return unchanged(input);

  const cost = quoteMercuryPayment(site.project.commissioning.mercuryCost, input.paymentMultiplier);
  if (!isWholeCost(cost) || !canAffordResources(input.resources, cost)
    || !canAffordResources(input.availableResources, cost)) return unchanged(input);
  const queueEntryId = `research-outpost-order:${claim.projectId}`;
  if (input.queue.some(entry => entry.id === queueEntryId)) return unchanged(input);
  let annualResourceLedger: ColonizationState['annualResourceLedger'];
  try {
    annualResourceLedger = recordMercurySink(state.annualResourceLedger, year, 'oneTimePurchases', cost);
  } catch (error) {
    if (error instanceof RangeError) return unchanged(input);
    throw error;
  }

  const project: ResearchOutpostConstructionProject = {
    kind: 'outpost_construction', id: claim.projectId, outpostId: claim.outpostId,
    siteId: claim.siteId, name: claim.name, planetId: claim.planetId, startedYear: year,
    requiredComponentId: site.componentId, completedComponentIds: [], completedYear: null,
  };
  const queueEntry: MercuryQueueEntry = {
    id: queueEntryId, componentId: site.componentId, targetPlanet: claim.planetId,
    paidCost: { ...cost }, progressYears: 0, totalYears: site.project.commissioning.durationYears,
    projectId: project.id, projectKind: 'research_outpost',
  };
  const world = getResearchOutpostWorldState(state, claim.planetId);
  return {
    state: { ...updateResearchOutpostWorldState(state, claim.planetId, {
      ...world, researchOutpostProjects: { ...world.researchOutpostProjects, [project.id]: project },
    }), annualResourceLedger },
    resources: subtractResources(input.resources, cost),
    queue: [...input.queue, queueEntry],
    projectCost: cost,
    started: true,
  };
}

export function hasResearchOutpostUnlock(
  completedMilestones: readonly string[], completedTechs: readonly string[],
): boolean {
  return completedMilestones.includes('first_era_complete')
    && REQUIRED_TECHS.every(techId => completedTechs.includes(techId));
}

function isBoundComponent(component: MercuryComponent, site: PreparedResearchOutpostSite): boolean {
  const cost = site.project.commissioning.mercuryCost;
  return component.id === site.componentId && component.projectOnly === 'research_outpost'
    && component.targetEffect === 'research_outpost_component'
    && component.buildTimeYears === site.project.commissioning.durationYears
    && sameCost(component.cost, cost);
}

function hasUniqueOutpostSite(input: ResearchOutpostCommissionTransactionInput): boolean {
  const current = getResearchOutpostWorldState(input.state, input.claim.planetId);
  const claimed = [
    ...Object.values(current.researchOutposts).map(record => record.siteId),
    ...Object.values(current.researchOutpostProjects).map(project => project.siteId),
  ];
  return input.allSites.filter(site => site.definition.planetId === input.claim.planetId).length <= 5
    && input.allSites.some(site => site.definition.id === input.claim.siteId
      && site.definition.planetId === input.claim.planetId)
    && !claimed.includes(input.claim.siteId);
}

function hasUniqueIdentifiers(input: ResearchOutpostCommissionTransactionInput): boolean {
  const { state, claim, queue } = input;
  const outpostWorlds = getResearchOutpostWorldStates(state);
  const occupied = [
    ...Object.keys(state.mars.settlements), ...Object.keys(state.venus.settlements),
    ...Object.keys(state.mars.terminatorCities), ...Object.keys(state.venus.terminatorCities),
    ...Object.keys(state.mars.terminatorProjects), ...Object.keys(state.venus.terminatorProjects),
    ...Object.values(state.mars.terminatorProjects).map(item => item.cityId),
    ...Object.values(state.venus.terminatorProjects).map(item => item.cityId),
    ...outpostWorlds.flatMap(world => Object.keys(world.researchOutposts)),
    ...outpostWorlds.flatMap(world => Object.keys(world.researchOutpostProjects)),
    ...Object.keys(state.mars.cloudSettlementProjects), ...Object.keys(state.venus.cloudSettlementProjects),
    ...state.earthSettlerPool.allocations.map(item => item.id),
    ...state.earthSettlerPool.allocations.map(item => `settler-flight:${item.id}`),
    ...state.mars.earthSettlerTransits.map(item => item.id),
    ...state.venus.earthSettlerTransits.map(item => item.id),
    ...state.mars.earthSettlerTransits.map(item => item.allocationId),
    ...state.venus.earthSettlerTransits.map(item => item.allocationId),
    ...[...state.earthSettlerPool.allocations, ...state.mars.earthSettlerTransits,
      ...state.venus.earthSettlerTransits].flatMap(item =>
      item.target.kind === 'ordinary_founding'
        ? [item.target.projectId, item.target.settlementId] : []),
    ...(state.venus.terminatorRelocation?.allocations ?? []).flatMap(item =>
      item.target.kind === 'ordinary_founding'
        ? [item.target.projectId, item.target.settlementId] : []),
    ...queue.map(item => item.id),
    ...outpostWorlds.flatMap(world =>
      Object.values(world.researchOutpostProjects).map(item => item.outpostId)),
    ...state.mars.commitments.flatMap(item => [item.id, item.settlementId]),
    ...state.venus.commitments.flatMap(item => [item.id, item.settlementId]),
  ];
  return !occupied.includes(claim.projectId) && !occupied.includes(claim.outpostId)
    && !queue.some(entry => entry.id === `research-outpost-order:${claim.projectId}`);
}

function hasUniqueName(input: ResearchOutpostCommissionTransactionInput): boolean {
  const outpostWorlds = getResearchOutpostWorldStates(input.state);
  const usedNames = [
    ...Object.values(input.state.mars.settlements).map(item => item.name),
    ...Object.values(input.state.venus.settlements).map(item => item.name),
    ...Object.values(input.state.mars.terminatorProjects).map(item => item.name),
    ...Object.values(input.state.venus.terminatorProjects).map(item => item.name),
    ...outpostWorlds.flatMap(world => Object.values(world.researchOutposts).map(item => item.name)),
    ...outpostWorlds.flatMap(world =>
      Object.values(world.researchOutpostProjects).map(item => item.name)),
    ...Object.values(input.state.mars.cloudSettlementProjects).map(item => item.name),
    ...Object.values(input.state.venus.cloudSettlementProjects).map(item => item.name),
    ...input.state.mars.commitments.map(item => item.settlementName),
    ...input.state.venus.commitments.map(item => item.settlementName),
    ...[...input.state.earthSettlerPool.allocations,
      ...input.state.mars.earthSettlerTransits, ...input.state.venus.earthSettlerTransits]
      .flatMap(item => item.target.kind === 'ordinary_founding'
        ? [item.target.settlementName]
        : item.target.kind === 'cloud_project' ? [item.target.name] : []),
  ];
  const validation = validateSettlementName(input.claim.name, input.identity, usedNames);
  return validation.isValid && validation.normalizedName === input.claim.name;
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function isWholeCost(value: Readonly<ResourceStore>): boolean {
  return [value.commonOre, value.rareMetals, value.polarVolatiles]
    .every(amount => Number.isSafeInteger(amount) && amount >= 0);
}

function unchanged(input: ResearchOutpostCommissionTransactionInput): ResearchOutpostCommissionTransactionResult {
  return { state: input.state, resources: input.resources, queue: input.queue,
    projectCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, started: false };
}
