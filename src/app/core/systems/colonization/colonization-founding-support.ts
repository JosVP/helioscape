import type { ResourceStore } from '../../models/mercury-state.model';
import type { ColonizationFoundingSupportTuning } from '../../models/colonization-support.model';
import type { ColonizationImportConversionTuning } from '../../models/colonization-imports.model';
import type { ColonizationPlanetId, FoundingCommitment } from '../../models/colonization.model';
import type { PlanetTerraformingState } from '../../models/terraforming-state.model';
import type {
  OrdinarySettlementEnvironment, SettlementFocus, SettlementTier,
} from '../../models/colonization-settlement.model';
import type { OrdinarySettlementRecord } from '../../models/colonization-settlement.model';
import type { DataService } from '../../services/data.service';
import type { FoundingEconomy } from './colonization-economy';
import { getCurrentSettlementTier } from './colonization-current-tier';
import { getFirstYearSupportCost } from './colonization-support';
import { molecularFabricationMultiplier } from '../../models/mercury-payment';
import { getColonizationImportCost } from './colonization-imports';

export interface FoundingSupportCandidateInput {
  readonly id: string;
  readonly name: string;
  readonly planetId: ColonizationPlanetId;
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly primaryFocus: SettlementFocus;
  readonly population: number;
  readonly foundedYear: number;
}

export interface FoundingSupportQuoteInput {
  readonly residentCount: number;
  readonly settlementTier: SettlementTier;
  readonly supportTuning: ColonizationFoundingSupportTuning;
  readonly importConversions: ColonizationImportConversionTuning;
  readonly fusionDrivesUnlocked: boolean;
  readonly paymentMultiplier?: number;
}

export function createFoundingSupportCandidate(input: FoundingSupportCandidateInput): OrdinarySettlementRecord {
  return {
    kind: 'ordinary',
    id: input.id,
    name: input.name,
    planetId: input.planetId,
    regionId: input.regionId,
    environment: input.environment,
    primaryFocus: input.primaryFocus,
    foundedYear: input.foundedYear,
    population: input.population,
    secondaryFocus: null,
    progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
  };
}

/** Replaces prototype discounts with the approved first-year, whole-tonne support invoice. */
export function quoteFundedFoundingEconomy(
  economy: FoundingEconomy,
  input: FoundingSupportQuoteInput,
): FoundingEconomy | null {
  const invoice = getFundedFoundingCost(input);
  return invoice ? { ...economy, mercuryCost: invoice, baseMercuryCost: invoice,
    isAdjacent: false } : null;
}

/** Shared quote used again at the root mutation boundary; displayed costs never authorize spending. */
export function getFundedFoundingCost(input: FoundingSupportQuoteInput): Readonly<ResourceStore> | null {
  const { paymentMultiplier, ...query } = input;
  const result = getFirstYearSupportCost(query, paymentMultiplier);
  return result.status === 'ready' ? result.mercuryCost : null;
}

/** A relocation pays one half-price support invoice, not separately rounded passenger invoices. */
export function getGroupedFoundingSupportCost(inputs: readonly FoundingSupportQuoteInput[],
  paymentMultiplier: number): Readonly<ResourceStore> | null {
  const first = inputs[0];
  if (!first) return null;
  const tonnes = { food: 0, minerals: 0, components: 0 };
  for (const input of inputs) {
    const { paymentMultiplier: ignored, ...query } = input;
    const support = getFirstYearSupportCost(query);
    if (support.status !== 'ready') return null;
    for (const good of ['food', 'minerals', 'components'] as const) {
      tonnes[good] += support.firstYearTonnes[good];
    }
  }
  const invoice = getColonizationImportCost({ deficitsTonnes: tonnes,
    conversions: first.importConversions, fusionDrivesUnlocked: first.fusionDrivesUnlocked }, paymentMultiplier);
  return invoice.status === 'ready' ? invoice.cost : null;
}

export function matchesCurrentFoundingInvoice(commitment: FoundingCommitment, data: DataService,
  terraforming: PlanetTerraformingState | undefined, completedTechs: readonly string[]): boolean {
  const contracts = data.getColonizationContractDefinitions();
  const candidate = createFoundingSupportCandidate({
    id: commitment.settlementId, name: commitment.settlementName,
    planetId: commitment.planetId, regionId: commitment.regionId,
    environment: commitment.environment, primaryFocus: commitment.primaryFocus,
    population: commitment.settlersCommitted, foundedYear: commitment.startedYear,
  });
  const tier = getCurrentSettlementTier(candidate, data.getColonizationPlanet(commitment.planetId),
    terraforming, data);
  if (!tier || tier.status !== 'ready') return false;
  const cost = getFundedFoundingCost({ residentCount: commitment.settlersCommitted,
    settlementTier: tier.tier, supportTuning: contracts.foundingSupport,
    importConversions: contracts.importConversions,
    fusionDrivesUnlocked: completedTechs.includes('earth_fusion_drives'),
    paymentMultiplier: molecularFabricationMultiplier(completedTechs, data) });
  return cost !== null && cost.commonOre === commitment.mercuryCost.commonOre
    && cost.rareMetals === commitment.mercuryCost.rareMetals
    && cost.polarVolatiles === commitment.mercuryCost.polarVolatiles;
}
