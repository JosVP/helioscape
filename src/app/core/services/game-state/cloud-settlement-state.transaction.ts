import type {
  CloudSettlementBuildProject, CloudSettlementConfig, ColonizationSharedData, ColonizationState,
  MercuryQueueEntry, ResourceStore,
} from '@app/core/models';
import type { ColonizationContractDefinitions } from '../../models/colonization-contract-definitions.model';
import type { PreparedAtmosphericSiteDefinition } from '../../models/colonization-prepared-atmospheric-site.model';
import type { DataService, MercuryComponent } from '../data.service';
import type { PlanetTerraformingState } from '../../models/terraforming-state.model';
import type { PreparedSettlerTarget } from '../../models/colonization-settler.model';
import type { FundedCommandContext } from './colonization-funded-command';
import { isContractId } from '../../models/colonization-contract-validation';
import { evaluateCloudSettlementStart } from '../../systems/colonization/venus-cloud-settlement-start';
import { validateSettlementName } from '../../systems/colonization/settlement-name';
import { quoteTransport } from '../../systems/colonization/settler-transport-target';
import { subtractResources } from '../../systems/colonization/colonization-economy';
import { startCloudSettlementProject } from './cloud-settlement-state.reducer';
import { reserveTransport } from './settler-transport.reducer';
import { isResearchOutpostIdentityReserved } from '../../models/colonization-outpost-world';
import { molecularFabricationMultiplier } from '../../models/mercury-payment';

export interface CloudSettlementStartTransactionInput {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly availableResources: Readonly<ResourceStore>;
  readonly queue: MercuryQueueEntry[];
  readonly project: CloudSettlementBuildProject;
  readonly config: CloudSettlementConfig;
  readonly shared: ColonizationSharedData;
  readonly contracts: ColonizationContractDefinitions;
  readonly data: DataService;
  readonly terraforming: Readonly<Record<string, PlanetTerraformingState>>;
  readonly europaImpacted: boolean;
  readonly cloudSites: readonly PreparedAtmosphericSiteDefinition[];
  readonly components: readonly (MercuryComponent | undefined)[];
  readonly completedTechs: readonly string[];
  readonly year: number;
}

export interface CloudSettlementStartTransactionResult {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly queue: MercuryQueueEntry[];
  readonly projectCost: Readonly<ResourceStore>;
  readonly started: boolean;
}

export function startCloudSettlementTransaction(input: CloudSettlementStartTransactionInput):
CloudSettlementStartTransactionResult {
  const { state, project, config, shared, contracts, year } = input;
  const usedNames = [...Object.values(state.venus.settlements).map(item => item.name),
    ...Object.values(state.venus.cloudSettlementProjects).map(item => item.name)];
  const name = validateSettlementName(project.name, shared.identity, usedNames);
  if (!isContractId(project.id) || project.startedYear !== year || !name.isValid ||
      name.normalizedName !== project.name || project.completedComponentIds.length !== 0 ||
      !sameIds(project.requiredComponentIds, config.componentIds) ||
      !hasNoIdCollision(state, project.id)) return unchanged(input);
  const evaluation = evaluateCloudSettlementStart({
    paymentMultiplier: molecularFabricationMultiplier(input.completedTechs, input.data),
    request: { name: project.name, siteId: project.siteId, primaryFocus: project.primaryFocus,
      settlers: project.settlersCommitted, investmentPresetId: project.investmentPresetId },
    state, config, shared, contracts, cloudSites: input.cloudSites, components: input.components,
    availableResources: input.availableResources, completedTechs: input.completedTechs, usedNames,
  });
  if (!evaluation.isValid || !sameCost(project.investedMercuryResources, evaluation.componentCost)) {
    return unchanged(input);
  }
  const order = startCloudSettlementProject(state, input.resources, input.availableResources,
    input.queue, project, input.components, config, input.cloudSites, year,
    shared.minimumFoundingSettlers, shared.settlerStep,
    molecularFabricationMultiplier(input.completedTechs, input.data));
  if (!order.started) return unchanged(input);

  const target = { kind: 'cloud_project' as const, planetId: 'venus' as const,
    projectId: project.id, settlementId: project.id, name: project.name,
    siteId: project.siteId, primaryFocus: project.primaryFocus,
    investmentPresetId: project.investmentPresetId };
  const allocationId = `cloud-passengers-${project.id}`;
  if (state.earthSettlerPool.allocations.some(item => item.id === allocationId) ||
      (['mars', 'venus'] as const).some(id =>
        state[id].earthSettlerTransits.some(item => item.allocationId === allocationId))) {
    return unchanged(input);
  }
  return reserveCloudPassengers(input, order.state, order.resources, order.queue,
    target, allocationId, evaluation.componentCost);
}

function reserveCloudPassengers(input: CloudSettlementStartTransactionInput,
  state: ColonizationState, resources: ResourceStore, queue: MercuryQueueEntry[],
  target: Extract<PreparedSettlerTarget, { kind: 'cloud_project' }>, allocationId: string,
  projectCost: Readonly<ResourceStore>): CloudSettlementStartTransactionResult {
  const context: FundedCommandContext = { state, resources,
    available: subtractResources(input.availableResources, projectCost), data: input.data,
    terraforming: input.terraforming, europaImpacted: input.europaImpacted,
    completedTechs: input.completedTechs, year: input.year };
  const quote = quoteTransport(context, target, input.project.settlersCommitted);
  if (!quote) return unchanged(input);
  const reservation = reserveTransport(context, allocationId, target,
    input.project.settlersCommitted, quote);
  return reservation.applied
    ? { state: reservation.state, resources: reservation.resources, queue, projectCost, started: true }
    : unchanged(input);
}

function unchanged(input: CloudSettlementStartTransactionInput): CloudSettlementStartTransactionResult {
  return { state: input.state, resources: input.resources, queue: input.queue,
    projectCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, started: false };
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function sameCost(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function hasNoIdCollision(state: ColonizationState, id: string): boolean {
  return !isResearchOutpostIdentityReserved(state, id)
    && !Object.hasOwn(state.mars.settlements, id) && !Object.hasOwn(state.mars.terminatorCities, id)
    && !Object.hasOwn(state.mars.researchOutposts, id)
    && !Object.hasOwn(state.venus.settlements, id) && !Object.hasOwn(state.venus.terminatorCities, id)
    && !Object.hasOwn(state.venus.researchOutposts, id);
}
