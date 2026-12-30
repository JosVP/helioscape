import type {
  CloudSettlementBuildProject, CloudSettlementConfig, CloudSettlementOperatingState,
  ColonizationState, MercuryQueueEntry, ResourceStore,
} from '@app/core/models';
import type { PreparedAtmosphericSiteDefinition } from '../../models/colonization-prepared-atmospheric-site.model';
import type { MercuryComponent } from '../../services/data.service';
import { getAtmosphericSiteEligibility } from '../../systems/colonization/colonization-atmospheric-reach';
import { subtractResources, canAffordResources } from '../../systems/colonization/colonization-economy';
import { commissionVenusCloudProject } from '../../systems/colonization/venus-cloud-project-commission';
import { quoteMercuryPayment } from '../../models/mercury-payment';

export interface StartCloudSettlementProjectResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly queue: MercuryQueueEntry[];
  readonly started: boolean;
}

export interface CompleteCloudSettlementComponentResult {
  readonly state: ColonizationState;
  readonly accepted: boolean;
  readonly settlementCreated: boolean;
}

export function startCloudSettlementProject(state: ColonizationState, resources: ResourceStore,
  available: Readonly<ResourceStore>, queue: MercuryQueueEntry[], project: CloudSettlementBuildProject,
  components: readonly (MercuryComponent | undefined)[], config: CloudSettlementConfig,
  sites: readonly PreparedAtmosphericSiteDefinition[], year: number,
  minimumSettlers: number, settlerStep: number, paymentMultiplier = 1): StartCloudSettlementProjectResult {
  const venus = state.venus;
  const projects = venus.cloudSettlementProjects ?? {};
  const settlements = Object.values(venus.settlements);
  const cloudSettlements = settlements.filter(item => item.kind === 'cloud');
  const site = sites.find(item => item.definition.id === project.siteId);
  const nameKey = project.name.trim().toLocaleLowerCase();
  const reach = site ? getAtmosphericSiteEligibility(sites,
    cloudSettlements.map(item => ({ id: item.id, siteId: item.siteId })),
    Object.values(projects).map(item => ({ id: item.id, siteId: item.siteId })), project.siteId)
    : { eligible: false as const, reason: 'unknown_target' as const };
  const rawCost = sumCloudComponentCosts(components);
  const totalCost = rawCost ? quoteMercuryPayment(rawCost, paymentMultiplier) : null;
  const nameTaken = [...settlements.map(item => item.name), ...Object.values(projects).map(item => item.name)]
    .some(name => name.trim().toLocaleLowerCase() === nameKey);
  if (!venus.isUnlocked || !venus.unlockedSettlementTypes.includes('cloud') ||
      cloudSettlements.length + Object.keys(projects).length >= config.maximumSettlements ||
      !Number.isSafeInteger(project.settlersCommitted) || project.settlersCommitted < minimumSettlers ||
      project.settlersCommitted % settlerStep !== 0 ||
      state.earthSettlerPool.availableSettlers < project.settlersCommitted ||
      !Number.isSafeInteger(project.startedYear) || project.startedYear !== year ||
      Object.hasOwn(projects, project.id) || Object.hasOwn(venus.settlements, project.id) ||
      project.id !== project.id.trim() || project.completedComponentIds.length !== 0 ||
      project.requiredComponentIds.length !== 3 ||
      !sameIds(project.requiredComponentIds, config.componentIds) || !totalCost ||
      !sameCost(project.investedMercuryResources, totalCost) ||
      !site?.definition.allowedFocuses.includes(project.primaryFocus) || !reach.eligible ||
      nameTaken || !canAffordResources(available, totalCost) ||
      components.some(component => !component || !Number.isSafeInteger(component.buildTimeYears)
        || component.buildTimeYears <= 0)) {
    return { state, resources, queue, started: false };
  }
  const entries = components.flatMap((component, index): MercuryQueueEntry[] => {
    if (!component) return [];
    return [{ id: `cloud-order:${project.id}:${component.id}`, componentId: component.id,
      targetPlanet: 'venus', paidCost: index === 0 ? totalCost : ZERO_COST,
      progressYears: 0, totalYears: component.buildTimeYears, projectId: project.id,
      projectKind: 'cloud_settlement' }];
  });
  if (entries.length !== 3 || entries.some(entry => queue.some(existing => existing.id === entry.id))) {
    return { state, resources, queue, started: false };
  }
  const nextState: ColonizationState = { ...state, venus: { ...venus,
    cloudSettlementProjects: { ...projects, [project.id]: structuredClone(project) } } };
  return { state: nextState, resources: subtractResources(resources, totalCost),
    queue: [...queue, ...entries.map(entry => structuredClone(entry))], started: true };
}

const ZERO_COST: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

function sumCloudComponentCosts(
  components: readonly (MercuryComponent | undefined)[],
): Readonly<ResourceStore> | null {
  if (components.length !== 3 || components.some(component => !component)) return null;
  const total = { ...ZERO_COST };
  for (const component of components) {
    if (!component || !isWholeCost(component.cost)) return null;
    total.commonOre += component.cost.commonOre;
    total.rareMetals += component.cost.rareMetals;
    total.polarVolatiles += component.cost.polarVolatiles;
  }
  return isWholeCost(total) ? total : null;
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function isWholeCost(cost: Readonly<ResourceStore>): boolean {
  return (['commonOre', 'rareMetals', 'polarVolatiles'] as const)
    .every(resource => Number.isSafeInteger(cost[resource]) && cost[resource] >= 0);
}

export function completeCloudSettlementComponent(state: ColonizationState, projectId: string,
  componentId: string, year: number): CompleteCloudSettlementComponentResult {
  const venus = state.venus;
  const projects = venus.cloudSettlementProjects ?? {};
  const project = projects[projectId];
  if (!project || !project.requiredComponentIds.includes(componentId) ||
      project.completedComponentIds.includes(componentId) || year < project.startedYear) {
    return { state, accepted: false, settlementCreated: false };
  }
  const completed = [...project.completedComponentIds, componentId];
  const updated: ColonizationState = { ...state, venus: { ...venus, cloudSettlementProjects: {
    ...projects, [projectId]: { ...project, completedComponentIds: completed },
  } } };
  const commissioned = commissionCloudSettlementProject(updated, projectId, year);
  return { state: commissioned.state, accepted: true, settlementCreated: commissioned.created };
}

export function commissionCloudSettlementProject(state: ColonizationState, projectId: string,
  year: number): { readonly state: ColonizationState; readonly created: boolean } {
  const result = commissionVenusCloudProject(state.venus, projectId, year);
  return result.created ? { state: { ...state, venus: result.state }, created: true }
    : { state, created: false };
}

export function updateCloudSettlement(state: ColonizationState, settlementId: string,
  patch: { readonly name?: string; readonly cloudSettlementState?: CloudSettlementOperatingState }): ColonizationState {
  const venus = state.venus;
  const city = venus.settlements[settlementId];
  if (!city || city.kind !== 'cloud') return state;
  const { cloudSettlementState, ...settlementPatch } = patch;
  return { ...state, venus: { ...venus, settlements: { ...venus.settlements,
    [settlementId]: { ...city, ...settlementPatch } },
    cloudSettlementOperatingStates: cloudSettlementState === undefined
      ? venus.cloudSettlementOperatingStates
      : { ...venus.cloudSettlementOperatingStates, [settlementId]: cloudSettlementState } } };
}
