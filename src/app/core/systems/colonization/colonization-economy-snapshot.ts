import type { ColonyResourceAmounts, ColonyResourceCoverage } from '../../models/colonization-economy.model';
import type { PlanetEconomyFailure, PlanetEconomyQuery, PlanetEconomyResult } from '../../models/colonization-economy-query.model';
import { isPlanetEconomyResult } from '../../models/colonization-economy-query-result.validation';
import { isPlanetEconomyQuery } from '../../models/colonization-economy-query.validation';
import { getOutpostConsumption, getSettlementConsumption } from './colonization-consumption';
import { getCloudSettlementProduction, getSettlementProduction } from './colonization-production';
import { addEconomyAmounts, divideEconomyAmounts, multiplyEconomyAmounts, subtractEconomyAmounts,
  withEconomyArithmetic } from '../../models/colonization-economy-arithmetic';

const resources = ['food', 'minerals', 'components'] as const;

function zeroAmounts(): ColonyResourceAmounts {
  return { food: 0, minerals: 0, components: 0 };
}

function sumAmounts(left: ColonyResourceAmounts, right: ColonyResourceAmounts): ColonyResourceAmounts {
  return { food: addEconomyAmounts(left.food, right.food), minerals: addEconomyAmounts(left.minerals, right.minerals),
    components: addEconomyAmounts(left.components, right.components) };
}

function roundUpAmounts(amounts: ColonyResourceAmounts): ColonyResourceAmounts {
  return { food: Math.ceil(amounts.food), minerals: Math.ceil(amounts.minerals),
    components: Math.ceil(amounts.components) };
}

/** Derived current view only: never settle storage, fund anything, or process elapsed years.
 * Production for a preceding interval must come from its separately supplied pre-arrival facts.
 * No implicit old-root focus conversion, cloud config, secondary potential or imported coverage.
 */
export function getPlanetEconomy(input: unknown): PlanetEconomyResult {
  return Object.freeze(withEconomyArithmetic(() => resolvePlanetEconomy(input)));
}

function resolvePlanetEconomy(input: unknown): PlanetEconomyResult {
  if (!isPlanetEconomyQuery(input)) return { status: 'rejected', reason: 'invalid_input' };
  let approval: PlanetEconomyFailure | null = input.economyTuning == null
    ? { status: 'approval_required', reason: 'economy_tuning' }
    : input.populationTuning == null ? { status: 'approval_required', reason: 'population_tuning' } : null;
  let completeProduction = true;
  let annualProduction = zeroAmounts();
  let annualConsumption = zeroAmounts();
  let isolatedOutpostImports = zeroAmounts();
  for (const row of input.settlements) {
    const produced = row.settlement.kind === 'cloud' && input.cloudPopulationConfig != null
      && input.economyTuning != null
      ? getCloudSettlementProduction(row.settlement, input.cloudPopulationConfig, input.economyTuning)
      : getSettlementProduction({ settlement: row.settlement, characteristics: row.characteristics,
        regionSize: row.regionSize,
        economyTuning: row.settlement.kind === 'ordinary'
          ? input.ordinaryEconomyTuning ?? input.economyTuning ?? null : input.economyTuning ?? null,
        populationTuning: input.populationTuning ?? null });
    if (produced === null) return { status: 'rejected', reason: 'invalid_input' };
    if ('status' in produced) {
      if (produced.status === 'rejected') return produced;
      if (produced.status === 'approval_required') {
        approval ??= produced;
        completeProduction = false;
      } else annualProduction = sumAmounts(annualProduction, produced.annualProduction);
    } else annualProduction = sumAmounts(annualProduction, produced);
    const consumed = getSettlementConsumption({ settlement: row.settlement, economyTuning: input.economyTuning ?? null });
    if (consumed.status === 'rejected') return consumed;
    if (consumed.status === 'approval_required') approval ??= consumed;
    else annualConsumption = sumAmounts(annualConsumption, consumed.annualConsumption);
    if (![annualProduction, annualConsumption].every(amounts => Object.values(amounts).every(Number.isFinite))) {
      return { status: 'rejected', reason: 'arithmetic_overflow' };
    }
  }
  for (const settlement of input.cloudSettlements ?? []) {
    if (input.cloudPopulationConfig == null || input.economyTuning == null) {
      approval ??= { status: 'approval_required', reason: 'cloud_development' };
      completeProduction = false;
    } else {
      const produced = getCloudSettlementProduction(settlement, input.cloudPopulationConfig, input.economyTuning);
      if (produced === null) return { status: 'rejected', reason: 'invalid_input' };
      annualProduction = sumAmounts(annualProduction, produced);
    }
    const consumed = getSettlementConsumption({ settlement, economyTuning: input.economyTuning ?? null });
    if (consumed.status === 'rejected') return consumed;
    if (consumed.status === 'approval_required') approval ??= consumed;
    else annualConsumption = sumAmounts(annualConsumption, consumed.annualConsumption);
    if (![annualProduction, annualConsumption].every(amounts => Object.values(amounts).every(Number.isFinite))) {
      return { status: 'rejected', reason: 'arithmetic_overflow' };
    }
  }
  annualConsumption = roundUpAmounts(annualConsumption);
  for (const row of input.outposts) {
    const imported = getOutpostConsumption(row);
    if (imported.status === 'rejected') return imported;
    if (imported.status === 'approval_required') {
      approval ??= imported;
      continue;
    }
    isolatedOutpostImports = sumAmounts(isolatedOutpostImports, imported.annualImports);
    if (!Object.values(isolatedOutpostImports).every(Number.isFinite)) {
      return { status: 'rejected', reason: 'arithmetic_overflow' };
    }
  }
  // Capacity remains evaluable when production is gated. Never infer a cloud tier without
  // its supplied configuration or evaluate coverage from a partial production total.
  if (input.economyTuning != null) {
    for (const resource of resources) {
      multiplyEconomyAmounts(annualConsumption[resource], input.economyTuning.reserveCapacityConsumptionRatio);
    }
  }
  if (!completeProduction || input.economyTuning == null) {
    return approval ?? { status: 'approval_required', reason: 'economy_tuning' };
  }
  const result = buildSnapshot(input, annualProduction, annualConsumption, isolatedOutpostImports);
  return result.status === 'rejected' ? result : approval ?? result;
}

function buildSnapshot(input: PlanetEconomyQuery, annualProduction: ColonyResourceAmounts,
  annualConsumption: ColonyResourceAmounts, isolatedOutpostImports: ColonyResourceAmounts): PlanetEconomyResult {
  const ratio = input.economyTuning?.reserveCapacityConsumptionRatio;
  if (ratio === undefined) return { status: 'approval_required', reason: 'economy_tuning' };
  const coverage = (resource: keyof ColonyResourceAmounts): number | null => annualConsumption[resource] === 0
    ? null : divideEconomyAmounts(annualProduction[resource], annualConsumption[resource]);
  const productionCoverage: ColonyResourceCoverage = Object.freeze({ food: coverage('food'),
    minerals: coverage('minerals'), components: coverage('components') });
  const annualSurplus = Object.freeze({ food: subtractEconomyAmounts(annualProduction.food, annualConsumption.food),
    minerals: subtractEconomyAmounts(annualProduction.minerals, annualConsumption.minerals),
    components: subtractEconomyAmounts(annualProduction.components, annualConsumption.components) });
  const reserveCapacity = Object.freeze({ food: multiplyEconomyAmounts(annualConsumption.food, ratio),
    minerals: multiplyEconomyAmounts(annualConsumption.minerals, ratio),
    components: multiplyEconomyAmounts(annualConsumption.components, ratio) });
  const wholeReserveCapacity = Object.freeze({ food: Math.floor(reserveCapacity.food),
    minerals: Math.floor(reserveCapacity.minerals), components: Math.floor(reserveCapacity.components) });
  const reserveStock = Object.freeze({ food: input.reserveStock.food, minerals: input.reserveStock.minerals,
    components: input.reserveStock.components });
  const snapshot = Object.freeze({ planetId: input.planetId, year: input.year,
    annualProduction: Object.freeze(annualProduction), annualConsumption: Object.freeze(annualConsumption),
    annualSurplus, productionCoverage, reserveCapacity: wholeReserveCapacity });
  const result: PlanetEconomyResult = { status: 'ready', snapshot, reserveStock,
    isolatedOutpostImports: Object.freeze(isolatedOutpostImports) };
  // New result semantics extend, but do not change, the legacy snapshot shape guard.
  return isPlanetEconomyResult(result) && resources.every(resource => Number.isFinite(annualSurplus[resource]))
    ? result : { status: 'rejected', reason: 'arithmetic_overflow' };
}