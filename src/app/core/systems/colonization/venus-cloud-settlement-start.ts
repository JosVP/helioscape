import type {
  CloudSettlementConfig, ColonizationSharedData, ColonizationState, ResourceStore,
} from '@app/core/models';
import type { ColonizationContractDefinitions } from '../../models/colonization-contract-definitions.model';
import type { PreparedAtmosphericSiteDefinition } from '../../models/colonization-prepared-atmospheric-site.model';
import type { MercuryComponent } from '../../services/data.service';
import type { CloudSettlementStartEvaluation, CloudSettlementStartRequest }
  from './venus-cloud-settlement.service';
import { getAtmosphericSiteEligibility } from './colonization-atmospheric-reach';
import { getFundedFoundingCost } from './colonization-founding-support';
import { getCloudSettlementTier } from './colonization-tier';
import { validateSettlementName } from './settlement-name';
import { quoteMercuryPayment } from '../../models/mercury-payment';

export interface CloudSettlementStartContext {
  readonly paymentMultiplier?: number;
  readonly request: CloudSettlementStartRequest;
  readonly state: ColonizationState;
  readonly config: CloudSettlementConfig;
  readonly shared: ColonizationSharedData;
  readonly contracts: ColonizationContractDefinitions;
  readonly cloudSites: readonly PreparedAtmosphericSiteDefinition[];
  readonly components: readonly (MercuryComponent | undefined)[];
  readonly availableResources: Readonly<ResourceStore>;
  readonly completedTechs: readonly string[];
  readonly usedNames: readonly string[];
}

const ZERO_COST: Readonly<ResourceStore> = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

export function evaluateCloudSettlementStart(input: CloudSettlementStartContext):
CloudSettlementStartEvaluation {
  const { request, state, config, shared, contracts } = input;
  const rawCost = sumCloudComponentCosts(input.components);
  if (!rawCost) return invalid('Our cloud project components are unavailable.');
  const totalCost = quoteMercuryPayment(rawCost, input.paymentMultiplier);
  const validation = validateSettlementName(request.name, shared.identity, input.usedNames);
  if (!validation.isValid) return invalid('We need a unique, valid settlement name.');
  if (!Number.isSafeInteger(request.settlers) || request.settlers < shared.minimumFoundingSettlers ||
      request.settlers % shared.settlerStep !== 0 || request.settlers > config.population.hardCapacity ||
      state.earthSettlerPool.availableSettlers < request.settlers) {
    return invalid('We reserve at least 10,000 Earth settlers for our cloud settlement.');
  }
  if (!state.venus.isUnlocked || !state.venus.unlockedSettlementTypes.includes('cloud')) {
    return invalid('We need the Venus cloud-settlement capability before we begin.');
  }
  const focus = contracts.focuses.find(item => item.id === request.primaryFocus);
  const preset = shared.investmentPresets.find(item => item.id === request.investmentPresetId);
  const site = input.cloudSites.find(item => item.definition.id === request.siteId);
  if (!focus?.cloudAllowed || !site?.definition.allowedFocuses.includes(request.primaryFocus) || !preset) {
    return invalid('We need a valid cloud site, focus and investment preset.');
  }
  const settlements = Object.values(state.venus.settlements)
    .filter((record) => record.kind === 'cloud');
  const projects = Object.values(state.venus.cloudSettlementProjects);
  if (settlements.length + projects.length >= config.maximumSettlements) {
    return invalid('We have reached the authored cloud-settlement limit.');
  }
  const reach = getAtmosphericSiteEligibility(input.cloudSites,
    settlements.map(city => ({ id: city.id, siteId: city.siteId })),
    projects.map(project => ({ id: project.id, siteId: project.siteId })), request.siteId);
  if (!reach.eligible) return invalid(`We cannot claim this cloud site: ${reach.reason}.`);

  const tier = getCloudSettlementTier({ population: request.settlers,
    populationConfig: config.population });
  if (tier.status !== 'ready') return invalid('We cannot resolve the cloud passenger support tier.');
  const passengerCost = getFundedFoundingCost({
    residentCount: request.settlers, settlementTier: tier.tier,
    supportTuning: contracts.foundingSupport, importConversions: contracts.importConversions,
    fusionDrivesUnlocked: input.completedTechs.includes('earth_fusion_drives'),
    paymentMultiplier: input.paymentMultiplier,
  });
  if (!passengerCost) return invalid('We cannot fund the cloud passengers’ first-year support.');
  const projectTotal = sumCosts(totalCost, passengerCost);
  if (!projectTotal) return invalid('We cannot represent the combined project and passenger costs safely.');
  if (!canAffordAfterProject(input.availableResources, totalCost, passengerCost)) {
    return invalid('We need enough Mercury resources for the project and its reserved passenger support.');
  }
  return { isValid: true, reason: null, componentCost: totalCost, passengerSupportCost: passengerCost,
    totalCost: projectTotal, estimatedCompletionYear: null };
}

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

function canAffordAfterProject(available: Readonly<ResourceStore>, project: Readonly<ResourceStore>,
  passengers: Readonly<ResourceStore>): boolean {
  return (['commonOre', 'rareMetals', 'polarVolatiles'] as const).every(resource => {
    const required = project[resource] + passengers[resource];
    return Number.isSafeInteger(required) && available[resource] >= required;
  });
}

function sumCosts(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): Readonly<ResourceStore> | null {
  const total = {
    commonOre: left.commonOre + right.commonOre,
    rareMetals: left.rareMetals + right.rareMetals,
    polarVolatiles: left.polarVolatiles + right.polarVolatiles,
  };
  return (['commonOre', 'rareMetals', 'polarVolatiles'] as const)
    .every(resource => Number.isSafeInteger(total[resource]) && total[resource] >= 0) ? total : null;
}

function isWholeCost(cost: Readonly<ResourceStore>): boolean {
  return (['commonOre', 'rareMetals', 'polarVolatiles'] as const)
    .every(resource => Number.isSafeInteger(cost[resource]) && cost[resource] >= 0);
}

function invalid(reason: string): CloudSettlementStartEvaluation {
  return { isValid: false, reason, componentCost: ZERO_COST, passengerSupportCost: ZERO_COST,
    totalCost: ZERO_COST, estimatedCompletionYear: null };
}
