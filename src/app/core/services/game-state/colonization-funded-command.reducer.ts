import type {
  ColonizationState, OrdinarySettlementRecord, ResourceStore,
} from '@app/core/models';
import type { ColonizationPopulationCostQuote } from '../../models/colonization-population-cost.model';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import { isOrdinarySettlementRecord } from '../../models/colonization-settlement.validation';

export interface FundedCommandResult {
  readonly applied: boolean;
  readonly colonization: ColonizationState;
  readonly resources: ResourceStore;
}

const CURRENCIES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;
const GOODS = ['food', 'minerals', 'components'] as const;

export function activateFundedSecondary(state: ColonizationState, resources: ResourceStore,
  available: Readonly<ResourceStore>, planetId: 'mars' | 'venus', settlementId: string,
  activated: OrdinarySettlementRecord, quote: ColonizationPopulationCostQuote): FundedCommandResult {
  const planet = state[planetId];
  const settlement = planet.settlements[settlementId];
  if (!settlement || settlement.kind !== 'ordinary' || !isValidQuote(quote, planet.reserves)
    || !isAffordable(quote.mercuryCost, available) || !isAffordable(quote.mercuryCost, resources)
    || settlement.secondaryFocus !== null
    || !isOrdinarySettlementRecord(activated) || activated.id !== settlementId
    || activated.population !== settlement.population || activated.primaryFocus !== settlement.primaryFocus
    || activated.secondaryFocus?.activationPrimaryPopulation !== settlement.population
    || activated.secondaryFocus.assignedPopulation !== 0 || activated.secondaryFocus.splitRemainder !== 0) {
    return unchanged(state, resources);
  }
  return { applied: true, colonization: { ...state, [planetId]: {
    ...planet, reserves: subtractGoods(planet.reserves, quote.localTonnes),
    settlements: { ...planet.settlements, [settlementId]: activated },
  } }, resources: subtractCurrency(resources, quote.mercuryCost) };
}

function isValidQuote(quote: ColonizationPopulationCostQuote,
  reserves: Readonly<ColonyResourceAmounts>): boolean {
  if (quote.status !== 'ready') return false;
  return GOODS.every(good => Number.isSafeInteger(quote.totalTonnes[good])
    && Number.isSafeInteger(quote.localTonnes[good]) && Number.isSafeInteger(quote.importTonnes[good])
    && quote.totalTonnes[good] >= 0 && quote.localTonnes[good] >= 0
    && quote.localTonnes[good] <= reserves[good]
    && quote.importTonnes[good] >= 0
    && quote.totalTonnes[good] === quote.localTonnes[good] + quote.importTonnes[good])
    && CURRENCIES.every(currency => Number.isSafeInteger(quote.mercuryCost[currency])
      && quote.mercuryCost[currency] >= 0);
}

function isAffordable(cost: Readonly<ResourceStore>, available: Readonly<ResourceStore>): boolean {
  return CURRENCIES.every(currency => cost[currency] <= available[currency]);
}

function subtractGoods(stock: Readonly<ColonyResourceAmounts>,
  cost: Readonly<ColonyResourceAmounts>): ColonyResourceAmounts {
  return { food: stock.food - cost.food, minerals: stock.minerals - cost.minerals,
    components: stock.components - cost.components };
}

function subtractCurrency(stock: Readonly<ResourceStore>, cost: Readonly<ResourceStore>): ResourceStore {
  return { commonOre: stock.commonOre - cost.commonOre, rareMetals: stock.rareMetals - cost.rareMetals,
    polarVolatiles: stock.polarVolatiles - cost.polarVolatiles };
}

function unchanged(state: ColonizationState, resources: ResourceStore): FundedCommandResult {
  return { applied: false, colonization: state, resources };
}
