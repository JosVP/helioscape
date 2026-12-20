import type { ColonizationPlanetId, ResourceStore } from '@app/core/models';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type {
  ColonizationAnnualPlanetAmounts, MercuryAnnualResourceLedger, MercuryAnnualResourceSink,
} from '../../models/mercury-annual-resource-ledger.model';

const zero: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
const zeroColony: ColonyResourceAmounts = { food: 0, minerals: 0, components: 0 };
const resourceKeys: (keyof ResourceStore)[] = ['commonOre', 'rareMetals', 'polarVolatiles'];

export function createMercuryAnnualResourceLedger(year: number): MercuryAnnualResourceLedger {
  if (!Number.isSafeInteger(year) || year < 0) throw new RangeError('Invalid Mercury ledger year');
  return { year, miningProduction: { ...zero }, miningProductionRemainder: { ...zero },
    colonyImports: { ...zero },
    colonyImportPaymentsByPlanet: { mars: { ...zero }, venus: { ...zero } },
    colonyImportedTonnesByPlanet: { mars: { ...zeroColony }, venus: { ...zeroColony } },
    colonyUnmetTonnesByPlanet: { mars: { ...zeroColony }, venus: { ...zeroColony } },
    settlerTransport: { ...zero }, dysonMaterials: { ...zero },
    dysonMaterialsProcessed: false, oneTimePurchases: { ...zero } };
}

export function recordMercuryMining(current: MercuryAnnualResourceLedger | null, year: number,
  production: Readonly<ResourceStore>,
  remainder: Readonly<ResourceStore>): MercuryAnnualResourceLedger {
  const ledger = forYear(current, year);
  validateRemainder(remainder);
  return { ...ledger, miningProduction: add(ledger.miningProduction, production),
    miningProductionRemainder: { ...remainder } };
}

export interface MercuryMiningProductionSettlement {
  readonly production: ResourceStore;
  readonly remainder: ResourceStore;
}

export function settleMercuryMiningProduction(
  rates: Readonly<ResourceStore>,
  previousRemainder: Readonly<ResourceStore>,
): MercuryMiningProductionSettlement {
  validateRemainder(previousRemainder);
  const production: ResourceStore = { ...zero };
  const remainder: ResourceStore = { ...zero };
  for (const resource of resourceKeys) {
    const rate = rates[resource];
    if (!Number.isFinite(rate) || rate < 0) throw new RangeError('Invalid Mercury mining rate');
    const total = rate + previousRemainder[resource];
    const whole = Math.floor(total);
    if (!Number.isSafeInteger(whole)) throw new RangeError('Mercury mining output exceeds safe accounting');
    production[resource] = whole;
    remainder[resource] = total - whole;
  }
  return { production, remainder };
}

export function recordMercuryColonizationImports(current: MercuryAnnualResourceLedger | null, year: number,
  payments: Readonly<Record<ColonizationPlanetId, Readonly<ResourceStore>>>,
  importedTonnes: ColonizationAnnualPlanetAmounts,
  unmetTonnes: ColonizationAnnualPlanetAmounts): MercuryAnnualResourceLedger {
  const ledger = forYear(current, year);
  return { ...ledger, colonyImports: add(ledger.colonyImports, add(payments.mars, payments.venus)),
    colonyImportPaymentsByPlanet: {
      mars: add(ledger.colonyImportPaymentsByPlanet.mars, payments.mars),
      venus: add(ledger.colonyImportPaymentsByPlanet.venus, payments.venus),
    }, colonyImportedTonnesByPlanet: {
      mars: addColony(ledger.colonyImportedTonnesByPlanet.mars, importedTonnes.mars),
      venus: addColony(ledger.colonyImportedTonnesByPlanet.venus, importedTonnes.venus),
    }, colonyUnmetTonnesByPlanet: {
      mars: addColony(ledger.colonyUnmetTonnesByPlanet.mars, unmetTonnes.mars),
      venus: addColony(ledger.colonyUnmetTonnesByPlanet.venus, unmetTonnes.venus),
    } };
}

export function recordMercurySink(current: MercuryAnnualResourceLedger | null, year: number,
  sink: MercuryAnnualResourceSink, payment: Readonly<ResourceStore>): MercuryAnnualResourceLedger {
  const ledger = forYear(current, year);
  return { ...ledger, [sink]: add(ledger[sink], payment),
    ...(sink === 'dysonMaterials' ? { dysonMaterialsProcessed: true } : {}) };
}

export function beginMercuryAnnualLedger(current: MercuryAnnualResourceLedger | null,
  year: number): MercuryAnnualResourceLedger {
  if (current?.year === year) return current;
  return { ...createMercuryAnnualResourceLedger(year),
    miningProductionRemainder: current && current.year < year
      ? current.miningProductionRemainder
      : { ...zero } };
}

function forYear(current: MercuryAnnualResourceLedger | null, year: number): MercuryAnnualResourceLedger {
  if (!Number.isSafeInteger(year) || year < 0) throw new RangeError('Invalid Mercury ledger year');
  return beginMercuryAnnualLedger(current, year);
}

function add(left: Readonly<ResourceStore>, right: Readonly<ResourceStore>): ResourceStore {
  if ([...Object.values(left), ...Object.values(right)]
    .some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError('Mercury annual resource flow must use nonnegative whole units');
  }
  const result = { commonOre: left.commonOre + right.commonOre,
    rareMetals: left.rareMetals + right.rareMetals,
    polarVolatiles: left.polarVolatiles + right.polarVolatiles };
  if (Object.values(result).some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError('Mercury annual resource ledger exceeds safe accounting');
  }
  return result;
}

function validateRemainder(remainder: Readonly<ResourceStore>): void {
  if (Object.values(remainder).some(value => !Number.isFinite(value) || value < 0 || value >= 1)) {
    throw new RangeError('Mercury mining remainder must be between zero and one');
  }
}

function addColony(left: Readonly<ColonyResourceAmounts>,
  right: Readonly<ColonyResourceAmounts>): ColonyResourceAmounts {
  if ([...Object.values(left), ...Object.values(right)]
    .some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError('Annual colony resource flow must use nonnegative whole tonnes');
  }
  const result = { food: left.food + right.food, minerals: left.minerals + right.minerals,
    components: left.components + right.components };
  if (Object.values(result).some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new RangeError('Annual colony resource ledger exceeds safe accounting');
  }
  return result;
}
