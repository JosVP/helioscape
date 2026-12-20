import type {
  ColonizationState, PreparedTerminatorRelocationClaim, ResourceStore,
} from '@app/core/models';
import type { FundedCommandContext } from './colonization-funded-command';
import { canAffordResources, subtractResources } from '../../systems/colonization/colonization-economy';
import { getTerminatorRelocationQuote } from '../../systems/colonization/terminator-relocation-quote';
import { isPreparedTerminatorRelocationClaim } from '../../models/colonization-terminator-relocation.validation';
import { recordMercurySink } from './mercury-annual-resource-ledger.reducer';

const RESOURCES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;

export interface TerminatorRelocationMutation {
  readonly applied: boolean;
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
}

export function startTerminatorRelocationTransaction(context: FundedCommandContext,
  claim: PreparedTerminatorRelocationClaim): TerminatorRelocationMutation {
  const { state, resources, available } = context;
  if (!isPreparedTerminatorRelocationClaim(claim) || claim.claimedYear !== context.year
    || state.venus.terminatorRelocation !== null) return unchanged(context);
  const existingIds = [
    ...Object.keys(state.venus.settlements), ...Object.keys(state.venus.terminatorCities),
    ...Object.keys(state.venus.terminatorProjects), ...Object.keys(state.venus.researchOutposts),
    ...Object.keys(state.venus.researchOutpostProjects), ...Object.keys(state.venus.cloudSettlementProjects),
    ...state.venus.commitments.flatMap(item => [item.id, item.settlementId]),
  ];
  if (existingIds.includes(claim.id) || [claim.cityId, ...claim.allocations.flatMap(allocation => [
    allocation.target.settlementId,
    allocation.target.kind === 'ordinary_founding' ? allocation.target.projectId : '',
  ])].includes(claim.id)) return unchanged(context);
  const city = state.venus.terminatorCities[claim.cityId];
  const cost = getTerminatorRelocationQuote(context, claim.cityId, claim.allocations);
  if (!city || !cost || !sameCost(cost, claim.expectedCost)
    || !canAffordResources(available, cost) || !canAffordResources(resources, cost)
    || !canRecordRelocationSink(state, context.year, cost)) return unchanged(context);
  const annualResourceLedger = recordMercurySink(state.annualResourceLedger, context.year,
    'oneTimePurchases', cost);
  const plan = {
    id: claim.id,
    cityId: city.id,
    startedYear: context.year,
    sourcePopulation: city.population,
    paidCost: { ...cost },
    allocations: claim.allocations.map(allocation => ({
      target: structuredClone(allocation.target), residents: allocation.residents, arrived: 0,
    })),
    completedYear: null,
  };
  return {
    applied: true,
    state: { ...state, venus: { ...state.venus, terminatorRelocation: plan }, annualResourceLedger },
    resources: subtractResources(resources, cost),
  };
}

function canRecordRelocationSink(state: ColonizationState, year: number,
  cost: Readonly<ResourceStore>): boolean {
  const current = state.annualResourceLedger;
  const currentCost = current?.year === year
    ? current.oneTimePurchases : { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
  return RESOURCES.every(resource => Number.isSafeInteger(currentCost[resource])
    && currentCost[resource] >= 0 && Number.isSafeInteger(cost[resource]) && cost[resource] >= 0
    && Number.isSafeInteger(currentCost[resource] + cost[resource]));
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function unchanged(context: FundedCommandContext): TerminatorRelocationMutation {
  return { applied: false, state: context.state, resources: context.resources };
}
