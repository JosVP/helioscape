import type {
  ColonizationPlanetId, ColonizationPopulationCostQuote,
  ColonizationState, ResourceStore, SettlementFocus,
} from '@app/core/models';
import type { DataService } from '../data.service';
import type { PlanetTerraformingState } from '../../models/terraforming-state.model';
import { getCurrentColonizationProjection } from '../../systems/colonization/colonization-service-lookups';
import { getCurrentSettlementTier } from '../../systems/colonization/colonization-current-tier';
import { getSecondaryFocusEligibility, activateSecondaryFocus } from '../../systems/colonization/colonization-secondary-focus';
import {
  getSecondaryActivationBenchmark, quoteColonyPopulationCost,
} from '../../systems/colonization/colonization-population-cost';
import {
  activateFundedSecondary, type FundedCommandResult,
} from './colonization-funded-command.reducer';
import { getOceanGeographyInput, type OceanWorldSnapshot } from '../../systems/colonization/colonization-ocean-geography';
import { molecularFabricationMultiplier } from '../../models/mercury-payment';

export interface FundedCommandContext {
  readonly state: ColonizationState;
  readonly resources: ResourceStore;
  readonly available: Readonly<ResourceStore>;
  readonly data: DataService;
  readonly terraforming: Readonly<Record<string, PlanetTerraformingState>>;
  readonly europaImpacted: boolean;
  readonly completedTechs: readonly string[];
  readonly year: number;
  readonly oceanWorld?: OceanWorldSnapshot;
}

const GOODS = ['food', 'minerals', 'components'] as const;

export function commitSecondaryActivation(context: FundedCommandContext, planetId: ColonizationPlanetId,
  settlementId: string, focus: SettlementFocus,
  expected: ColonizationPopulationCostQuote, expectedYear: number): FundedCommandResult {
  const planet = context.state[planetId];
  const settlement = planet.settlements[settlementId];
  if (!planet.isUnlocked || expectedYear !== context.year
    || !settlement || settlement.kind !== 'ordinary') return unchanged(context);
  const data = context.data;
  const ocean = context.oceanWorld
    ? getOceanGeographyInput(data, planetId, context.terraforming[planetId], context.oceanWorld) : undefined;
  const projection = getCurrentColonizationProjection(data, context.terraforming[planetId],
    planetId, settlement.regionId, ocean);
  const regionSize = data.getColonizationMockRegionSize(planetId, settlement.regionId);
  if (!projection || !regionSize) return unchanged(context);
  const query = { settlement, focus, habitabilityStars: projection.habitabilityStars,
    mineralsStars: projection.mineralsStars, regionSize,
    populationTuning: data.getColonizationPopulationTuning(),
    economyTuning: data.getColonizationEconomyTuning(), fundingConfirmed: true };
  if (getSecondaryFocusEligibility(query).status !== 'eligible') return unchanged(context);
  const tier = getCurrentSettlementTier(settlement, data.getColonizationPlanet(planetId),
    context.terraforming[planetId], data, ocean);
  if (!tier || tier.status !== 'ready') return unchanged(context);
  const contracts = data.getColonizationContractDefinitions();
  const quote = quoteColonyPopulationCost({ kind: 'secondary_activation',
    residentCount: getSecondaryActivationBenchmark(settlement.population), settlementTier: tier.tier,
    localReserves: planet.reserves, supportTuning: contracts.foundingSupport,
    importConversions: contracts.importConversions,
    fusionDrivesUnlocked: context.completedTechs.includes('earth_fusion_drives') },
  molecularFabricationMultiplier(context.completedTechs, context.data));
  if (quote.status !== 'ready' || !samePopulationCost(quote, expected)) return unchanged(context);
  const activated = activateSecondaryFocus(query);
  if (activated.status !== 'applied') return unchanged(context);
  return activateFundedSecondary(context.state, context.resources, context.available,
    planetId, settlementId, activated.settlement, quote);
}

export function samePopulationCost(left: ColonizationPopulationCostQuote,
  right: ColonizationPopulationCostQuote): boolean {
  return left.status === 'ready' && right.status === 'ready'
    && GOODS.every(good =>
      left.totalTonnes[good] === right.totalTonnes[good]
      && left.localTonnes[good] === right.localTonnes[good]
      && left.importTonnes[good] === right.importTonnes[good])
    && sameResources(left.mercuryCost, right.mercuryCost);
}

function sameResources(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): boolean {
  return left.commonOre === right.commonOre && left.rareMetals === right.rareMetals
    && left.polarVolatiles === right.polarVolatiles;
}

function unchanged(context: FundedCommandContext): FundedCommandResult {
  return { applied: false, colonization: context.state, resources: context.resources };
}
