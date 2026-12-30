import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type { EconomyArithmeticFailure } from '../../models/colonization-economy-arithmetic';
import type {
  FirstYearSupportCostResult, FirstYearSupportOffsetResult,
} from '../../models/colonization-support.model';
import { isFirstYearSupportCostQuery, isFirstYearSupportOffsetQuery } from '../../models/colonization-support.validation';
import { multiplyEconomyAmounts, withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';
import { getColonizationImportCost } from './colonization-imports';

export function getFirstYearSupportCost(query: unknown, paymentMultiplier = 1): FirstYearSupportCostResult {
  if (!isFirstYearSupportCostQuery(query)) return rejected('invalid_input');
  const tonnes = withEconomyArithmetic(() => {
    const multiplier = query.supportTuning.tierCostMultipliers[query.settlementTier];
    return {
      food: multiplyEconomyAmounts(query.supportTuning.firstYearTonnesPerResident.food,
        query.residentCount, multiplier),
      minerals: multiplyEconomyAmounts(query.supportTuning.firstYearTonnesPerResident.minerals,
        query.residentCount, multiplier),
      components: multiplyEconomyAmounts(query.supportTuning.firstYearTonnesPerResident.components,
        query.residentCount, multiplier),
    };
  });
  if (isArithmeticFailure(tonnes)) return tonnes;
  const invoice = getColonizationImportCost({ deficitsTonnes: tonnes,
    fusionDrivesUnlocked: query.fusionDrivesUnlocked, conversions: query.importConversions }, paymentMultiplier);
  if (invoice.status === 'rejected') return invoice;
  return Object.freeze({ status: 'ready', firstYearTonnes: Object.freeze(tonnes),
    mercuryCost: invoice.cost });
}

/** Only founding and funded settler arrivals carry support through their first full active year. */
export function getFirstYearSupportOffset(query: unknown): FirstYearSupportOffsetResult {
  if (!isFirstYearSupportOffsetQuery(query)) {
    return Object.freeze({ status: 'rejected', reason: 'invalid_input' });
  }
  const isSupportedSource = query.source === 'founding' || query.source === 'settler_arrival';
  // Fractional arrivals are applied at the next closing boundary, after that interval is settled.
  const isFirstActiveYear = query.annualSettlementYear === Math.ceil(query.arrivalYear) + 1;
  return Object.freeze({
    status: 'ready',
    supportedResidents: isSupportedSource && isFirstActiveYear ? query.residentCount : 0,
  });
}

function isArithmeticFailure(
  value: ColonyResourceAmounts | EconomyArithmeticFailure,
): value is EconomyArithmeticFailure {
  return 'status' in value && value.status === 'rejected';
}

function rejected(
  reason: Extract<FirstYearSupportCostResult, { readonly status: 'rejected' }>['reason'],
): FirstYearSupportCostResult {
  return Object.freeze({ status: 'rejected', reason });
}
