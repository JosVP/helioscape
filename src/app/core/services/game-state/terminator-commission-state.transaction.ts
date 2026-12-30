import type { ColonizationState, MercuryQueueEntry, ResourceStore } from '@app/core/models';
import type { PreparedTerminatorCommissionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import type { TerminatorProjectDefinition } from '../../models/colonization-special-project.model';
import { isPreparedTerminatorCommissionClaim } from '../../models/colonization-prepared-terminator-claim.validation';
import { isTerminatorProjectDefinition } from '../../models/colonization-special-project.validation';
import { validateSettlementName } from '../../systems/colonization/settlement-name';
import { canAffordResources, subtractResources } from '../../systems/colonization/colonization-economy';
import { getTerminatorBaseProjectRequirement } from '../../systems/colonization/colonization-terminator-project';
import type { TerminatorRouteSafetyResult } from '../../systems/colonization/colonization-terminator-route-safety';
import type { ColonizationIdentityTuning } from '../../models/colonization-history.model';
import type { MercuryComponent } from '../data.service';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';
import { isResearchOutpostIdentityReserved } from '../../models/colonization-outpost-world';
import { quoteMercuryPaymentEntries } from '../../models/mercury-payment';

export interface TerminatorCommissionTransactionInput {
  readonly paymentMultiplier?: number;
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly availableResources: Readonly<ResourceStore>;
  readonly queue: MercuryQueueEntry[];
  readonly claim: PreparedTerminatorCommissionClaim;
  readonly definition: TerminatorProjectDefinition | undefined;
  readonly components: readonly (MercuryComponent | undefined)[];
  readonly identity: ColonizationIdentityTuning;
  readonly routeSafety: TerminatorRouteSafetyResult;
  readonly year: number;
}

export interface TerminatorCommissionTransactionResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly queue: MercuryQueueEntry[];
  readonly projectCost: Readonly<ResourceStore>;
  readonly started: boolean;
}

export function startTerminatorCommissionTransaction(
  input: TerminatorCommissionTransactionInput,
): TerminatorCommissionTransactionResult {
  const { state, claim, definition, year } = input;
  if (!isPreparedTerminatorCommissionClaim(claim) || !isTerminatorProjectDefinition(definition)
    || input.routeSafety.status !== 'safe' || claim.claimedYear !== year
    || claim.routeId !== definition.routeId || claim.projectId === claim.cityId
    || !hasUniqueTerminatorSlots(state) || !hasUniqueIds(input, definition)
    || !hasUniqueName(input, claim.name)) return unchanged(input);

  const requirement = getTerminatorBaseProjectRequirement(definition, input.paymentMultiplier);
  if (!requirement || !matchesBoundComponents(definition, input.components)
    || !isWholeCost(input.resources) || !isWholeCost(input.availableResources)
    || !canAffordResources(input.resources, requirement.mercuryCost)
    || !canAffordResources(input.availableResources, requirement.mercuryCost)) return unchanged(input);
  let annualResourceLedger: ColonizationState['annualResourceLedger'];
  try {
    annualResourceLedger = recordMercurySink(
      state.annualResourceLedger, year, 'oneTimePurchases', requirement.mercuryCost);
  } catch (error) {
    if (error instanceof RangeError) return unchanged(input);
    throw error;
  }

  const project: ColonizationState['venus']['terminatorProjects'][string] = {
    kind: 'terminator_commission',
    id: claim.projectId,
    cityId: claim.cityId,
    name: claim.name,
    routeId: definition.routeId,
    startedYear: year,
    requiredComponentIds: definition.basePackages.map(item => item.componentId),
    completedComponentIds: [],
    completedYear: null,
  };
  const payments = quoteMercuryPaymentEntries(definition.basePackages.map(item => item.mercuryCost),
    input.paymentMultiplier);
  const entries = definition.basePackages.map((projectPackage, index): MercuryQueueEntry => ({
    id: `terminator-order:${claim.projectId}:${projectPackage.id}`,
    componentId: projectPackage.componentId,
    targetPlanet: 'venus',
    paidCost: payments[index] ?? { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    progressYears: 0,
    totalYears: projectPackage.durationYears,
    projectId: claim.projectId,
    projectKind: 'terminator',
  }));
  if (entries.some(entry => input.queue.some(existing => existing.id === entry.id))) return unchanged(input);

  return {
    state: { ...state, annualResourceLedger, venus: { ...state.venus,
      terminatorProjects: { ...state.venus.terminatorProjects, [project.id]: project } } },
    resources: subtractResources(input.resources, requirement.mercuryCost),
    queue: [...input.queue, ...entries],
    projectCost: requirement.mercuryCost,
    started: true,
  };
}

function hasUniqueTerminatorSlots(state: ColonizationState): boolean {
  return Object.keys(state.mars.terminatorCities).length === 0
    && Object.keys(state.venus.terminatorCities).length === 0
    && Object.keys(state.mars.terminatorProjects).length === 0
    && Object.keys(state.venus.terminatorProjects).length === 0;
}

function hasUniqueIds(input: TerminatorCommissionTransactionInput,
  definition: TerminatorProjectDefinition): boolean {
  const { state, claim, queue } = input;
  const occupied = [
    ...Object.keys(state.mars.settlements), ...Object.keys(state.venus.settlements),
    ...Object.keys(state.mars.researchOutposts), ...Object.keys(state.venus.researchOutposts),
    ...Object.keys(state.mars.cloudSettlementProjects), ...Object.keys(state.venus.cloudSettlementProjects),
    ...Object.keys(state.mars.terminatorCities), ...Object.keys(state.venus.terminatorCities),
    ...Object.keys(state.mars.terminatorProjects), ...Object.keys(state.venus.terminatorProjects),
    ...state.mars.commitments.flatMap(item => [item.id, item.settlementId]),
    ...state.venus.commitments.flatMap(item => [item.id, item.settlementId]),
  ];
  return !occupied.includes(claim.projectId) && !occupied.includes(claim.cityId)
    && !isResearchOutpostIdentityReserved(state, claim.projectId)
    && !isResearchOutpostIdentityReserved(state, claim.cityId)
    && !queue.some(entry => entry.id === `terminator-order:${claim.projectId}:route_propulsion`
      || definition.basePackages.some(item => entry.id === `terminator-order:${claim.projectId}:${item.id}`));
}

function hasUniqueName(input: TerminatorCommissionTransactionInput, name: string): boolean {
  const usedNames = [
    ...Object.values(input.state.venus.settlements).map(item => item.name),
    ...Object.values(input.state.venus.cloudSettlementProjects).map(item => item.name),
    ...Object.values(input.state.venus.terminatorProjects).map(item => item.name),
    ...Object.values(input.state.venus.researchOutposts).map(item => item.name),
  ];
  const validation = validateSettlementName(name, input.identity, usedNames);
  return validation.isValid && validation.normalizedName === name;
}

function matchesBoundComponents(definition: TerminatorProjectDefinition,
  components: readonly (MercuryComponent | undefined)[]): boolean {
  return components.length === definition.basePackages.length
    && definition.basePackages.every((item, index) => {
      const component = components[index];
      return component?.id === item.componentId && component.projectOnly === 'terminator'
        && component.targetEffect === 'terminator_component'
        && component.buildTimeYears === item.durationYears
        && sameCost(component.cost, item.mercuryCost);
    });
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function isWholeCost(value: Readonly<ResourceStore>): boolean {
  return [value.commonOre, value.rareMetals, value.polarVolatiles]
    .every(amount => Number.isSafeInteger(amount) && amount >= 0);
}

function unchanged(input: TerminatorCommissionTransactionInput): TerminatorCommissionTransactionResult {
  return { state: input.state, resources: input.resources, queue: input.queue,
    projectCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, started: false };
}
