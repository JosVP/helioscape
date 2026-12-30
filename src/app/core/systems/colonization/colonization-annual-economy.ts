import type {
  ColonizationAnnualEconomyQuery, ColonizationAnnualEconomyResult,
  ColonizationAnnualPlanetInput, ColonizationAnnualPlanetResult,
} from '../../models/colonization-annual-economy.model';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type { ResourceStore } from '../../models/mercury-state.model';
import { hasContractKeys, isContractArray, isContractObject } from '../../models/colonization-contract-validation';
import { isColonizationImportConversionTuning } from '../../models/colonization-imports.validation';
import { allocateColonizationRoutineImports } from './colonization-import-funding';

const PLANETS = ['mars', 'venus'] as const;
const GOODS = ['food', 'minerals', 'components'] as const;
const CURRENCIES = ['commonOre', 'rareMetals', 'polarVolatiles'] as const;

/** Settles one actual year from whole local goods, then funds both import invoices together. */
export function settleColonizationAnnualEconomy(input: unknown): ColonizationAnnualEconomyResult {
  if (!isQuery(input)) return rejected('invalid_input');
  const query = input;
  const local = query.planets.map(planet => settleLocalResources(
    planet, query.reserveCapacityConsumptionRatio));
  const bills = local.map(result => ({
    planetId: result.planetId,
    requestedTonnes: result.requestedImports,
  }));
  const funding = allocateColonizationRoutineImports({
    year: query.year,
    bills,
    availableResources: query.availableResources,
    fusionDrivesUnlocked: query.fusionDrivesUnlocked,
    conversions: query.conversions,
    paymentMultiplier: query.paymentMultiplier,
  });
  if (funding.status !== 'ready') return funding;
  const planets: ColonizationAnnualPlanetResult[] = local.map(result => {
    const invoice = funding.invoices.find(item => item.planetId === result.planetId);
    if (!invoice) throw new Error('Colonization annual invoice missing planet');
    return Object.freeze({ ...result, imported: invoice.importedTonnes,
      unmet: invoice.unmetTonnes, payment: invoice.payment });
  });
  return Object.freeze({
    status: 'ready',
    year: query.year,
    planets: Object.freeze(planets),
    payment: funding.payment,
    remainingResources: funding.remainingResources,
  });
}

function settleLocalResources(input: ColonizationAnnualPlanetInput,
  capacityRatio: number): Omit<
ColonizationAnnualPlanetResult, 'imported' | 'unmet' | 'payment'> {
  const ending: { food: number; minerals: number; components: number } = {
    food: 0, minerals: 0, components: 0,
  };
  const imports: { food: number; minerals: number; components: number } = {
    food: 0, minerals: 0, components: 0,
  };
  for (const good of GOODS) {
    const supply = BigInt(input.reserveStock[good]) + BigInt(input.annualProduction[good]);
    const need = BigInt(input.annualConsumption[good]);
    if (supply >= need) {
      const remainder = supply - need;
      const capacity = Math.floor(input.annualConsumption[good] * capacityRatio);
      const retainedLimit = Math.max(input.reserveStock[good], capacity);
      ending[good] = Number(remainder < BigInt(retainedLimit) ? remainder : BigInt(retainedLimit));
    } else {
      imports[good] = Number(need - supply);
    }
  }
  return Object.freeze({ planetId: input.planetId, endingReserves: Object.freeze(ending),
    requestedImports: Object.freeze(imports) });
}

function isQuery(value: unknown): value is ColonizationAnnualEconomyQuery {
  const resources = isContractObject(value) ? value['availableResources'] : null;
  if (!isContractObject(value) || !hasContractKeys(value, [
    'year', 'planets', 'availableResources', 'reserveCapacityConsumptionRatio',
    'conversions', 'fusionDrivesUnlocked',
  ], ['paymentMultiplier']) || value['paymentMultiplier'] !== undefined &&
    (typeof value['paymentMultiplier'] !== 'number' || !Number.isFinite(value['paymentMultiplier'])
      || value['paymentMultiplier'] <= 0 || value['paymentMultiplier'] > 1)
    || !Number.isSafeInteger(value['year']) || (value['year'] as number) < 0
    || !isContractArray(value['planets']) || value['planets'].length !== 2
    || !isResourceStore(resources) || !isColonizationImportConversionTuning(value['conversions'])
    || typeof value['fusionDrivesUnlocked'] !== 'boolean'
    || typeof value['reserveCapacityConsumptionRatio'] !== 'number'
    || !Number.isFinite(value['reserveCapacityConsumptionRatio'])
    || value['reserveCapacityConsumptionRatio'] <= 0) return false;
  const planets = value['planets'];
  const capacityRatio = value['reserveCapacityConsumptionRatio'];
  return planets.every(isPlanetInput) && planets.every(planet =>
    GOODS.every(good => Number.isFinite(planet.annualConsumption[good] * capacityRatio)
      && planet.annualConsumption[good] * capacityRatio
        <= Number.MAX_SAFE_INTEGER)) && PLANETS.every(planetId =>
    planets.filter(item => item.planetId === planetId).length === 1);
}

function isResourceStore(value: unknown): value is Readonly<ResourceStore> {
  return isContractObject(value) && CURRENCIES.every(key =>
    Number.isSafeInteger(value[key]) && typeof value[key] === 'number' && value[key] >= 0);
}

function isPlanetInput(value: unknown): value is ColonizationAnnualPlanetInput {
  if (!isContractObject(value) || !hasContractKeys(value, [
    'planetId', 'annualProduction', 'annualConsumption', 'reserveStock',
  ]) || (value['planetId'] !== 'mars' && value['planetId'] !== 'venus')) return false;
  return [value['annualProduction'], value['annualConsumption'], value['reserveStock']]
    .every(isWholeGoods);
}

function isWholeGoods(value: unknown): value is ColonyResourceAmounts {
  return isContractObject(value) && GOODS.every(key =>
    Number.isSafeInteger(value[key]) && typeof value[key] === 'number' && value[key] >= 0);
}

function rejected(reason: 'invalid_input' | 'arithmetic_overflow' | 'arithmetic_precision'):
ColonizationAnnualEconomyResult {
  return Object.freeze({ status: 'rejected', reason });
}
