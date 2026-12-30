import type {
  ColonizationAnnualEconomyQuery, ColonizationAnnualGrowthCandidate, ColonizationAnnualPlanetInput,
} from '../../models/colonization-annual-economy.model';
import type { ColonizationState, PlanetColonizationState } from '../../models/colonization.model';
import type { ColonyResourceAmounts } from '../../models/colonization-economy.model';
import type { ResourceStore } from '../../models/mercury-state.model';
import type { DataService } from '../../services/data.service';
import type { PlanetTerraformingState } from '../../models/terraforming-state.model';
import { getActiveProjectionContext, lookupRegionProjection } from './colonization-projection';
import { resolveRegionCharacteristics } from './colonization-characteristics';
import { getCloudSettlementProduction, getSettlementProduction } from './colonization-production';
import { getFirstYearSupportOffset } from './colonization-support';
import { multiplyEconomyAmounts } from '../../models/colonization-economy-arithmetic';
import { getCloudAnnualGrowthCandidate, getColonizationAnnualGrowthCandidate } from './colonization-annual-growth-input';
import { getReservedIncomingResidents } from './colonization-cloud-growth-reservations';
import { getTerminatorAnnualGrowthCandidates } from './colonization-terminator-annual-growth';
import { getOceanGeographyInput, type OceanWorldSnapshot } from './colonization-ocean-geography';
import { getResearchedColonyEconomy, getResearchedColonyGrowth } from './colonization-research-improvements';
import { molecularFabricationMultiplier } from '../../models/mercury-payment';

const EMPTY: ColonyResourceAmounts = Object.freeze({ food: 0, minerals: 0, components: 0 });

export interface ColonizationAnnualInput {
  readonly basisState: ColonizationState;
  readonly basisResources: Readonly<ResourceStore>;
  readonly basisAvailableResources: Readonly<ResourceStore>;
  readonly query: ColonizationAnnualEconomyQuery;
  readonly stateAfterProductionCredit: ColonizationState;
  readonly growthCandidates: readonly ColonizationAnnualGrowthCandidate[];
}

/** Builds one complete two-planet budget from the exact current residents and prepared POC map data. */
export function buildColonizationAnnualInput(
  state: ColonizationState,
  year: number,
  data: DataService,
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  resources: Readonly<ResourceStore>,
  availableResources: ColonizationAnnualEconomyQuery['availableResources'],
  fusionDrivesUnlocked: boolean,
  oceanWorld?: OceanWorldSnapshot,
  completedTechs: readonly string[] = [],
): ColonizationAnnualInput | null {
  const contracts = data.getColonizationContractDefinitions();
  const planetResults = (['mars', 'venus'] as const).map(planetId =>
    buildPlanetInput(state, state[planetId], year, data, terraforming[planetId], oceanWorld, completedTechs));
  const resolved = planetResults.filter(isPlanetInputResult);
  if (resolved.length !== 2) return null;
  const [mars, venus] = resolved;
  if (!mars || !venus) return null;
  const planetInputs = resolved.map(result => result.input);
  const growthCandidates = resolved.flatMap(result => result.growthCandidates);
  const planets = { ...state, mars: mars.state, venus: venus.state };
  return {
    basisState: state,
    basisResources: resources,
    basisAvailableResources: availableResources,
    stateAfterProductionCredit: planets,
    growthCandidates,
    query: {
      paymentMultiplier: molecularFabricationMultiplier(completedTechs, data),
      year,
      planets: planetInputs,
      availableResources,
      reserveCapacityConsumptionRatio: contracts.economy.reserveCapacityConsumptionRatio,
      conversions: contracts.importConversions,
      fusionDrivesUnlocked,
    },
  };
}

function isPlanetInputResult(value: PlanetInputResult | null): value is PlanetInputResult {
  return value !== null;
}

interface PlanetInputResult {
  readonly input: ColonizationAnnualPlanetInput;
  readonly state: PlanetColonizationState;
  readonly growthCandidates: readonly ColonizationAnnualGrowthCandidate[];
}

function buildPlanetInput(state: ColonizationState, planet: PlanetColonizationState, year: number, data: DataService,
  terraforming: PlanetTerraformingState | undefined, oceanWorld: OceanWorldSnapshot | undefined,
  completedTechs: readonly string[]): PlanetInputResult | null {
  const contracts = data.getColonizationContractDefinitions();
  const ordinaryEconomy = getResearchedColonyEconomy(contracts.economy, completedTechs);
  const ordinaryGrowth = getResearchedColonyGrowth(contracts.naturalGrowth, contracts.economy, completedTechs);
  const definition = data.getColonizationPlanet(planet.planetId);
  const projectionContext = getActiveProjectionContext(terraforming);
  const activePhaseId = terraforming?.currentPhaseId ?? null;
  const phases = data.getTerraformingPlanet(planet.planetId).phases;
  const phase = phases.find(item => item.id === activePhaseId) ?? null;
  let production = { ...EMPTY };
  let settlements = planet.settlements;
  let consumption = { ...EMPTY };
  const growthCandidates: ColonizationAnnualGrowthCandidate[] = [];
  for (const settlement of Object.values(planet.settlements)) {
    const supported = getSupportedResidents(planet, settlement.id, year);
    if (supported === null || supported > settlement.population) return null;
    const rates = contracts.economy.consumptionPerResidentYear;
    consumption = addAmounts(consumption, {
      food: multiplyEconomyAmounts(settlement.population - supported, rates.food),
      minerals: multiplyEconomyAmounts(settlement.population - supported, rates.minerals),
      components: multiplyEconomyAmounts(settlement.population - supported, rates.components),
    });
    if (settlement.kind === 'cloud') {
      const population = definition.cloudSettlements?.population;
      const incomingResidents = getReservedIncomingResidents(state, planet.planetId, settlement.id);
      if (!population || incomingResidents === null) return null;
      const growth = getCloudAnnualGrowthCandidate(settlement, population.hardCapacity,
        incomingResidents, contracts.naturalGrowth);
      if (!growth) return null;
      growthCandidates.push(growth);
      const output = getCloudSettlementProduction(settlement, population, contracts.economy);
      if (!output) return null;
      const credited = wholeAndRemainder(addAmounts(output, settlement.progress.production));
      production = addAmounts(production, credited.whole);
      settlements = { ...settlements, [settlement.id]: { ...settlement,
        progress: { ...settlement.progress, production: credited.remainder } } };
      continue;
    }
    const region = definition.regions.find(item => item.id === settlement.regionId);
    const regionSize = data.getColonizationMockRegionSize(planet.planetId, settlement.regionId);
    if (!region || !regionSize) return null;
    const ocean = oceanWorld ? getOceanGeographyInput(data, planet.planetId, terraforming, oceanWorld) : undefined;
    const lookup = lookupRegionProjection(region, { phase, phaseId: activePhaseId,
      activeVariant: projectionContext.activeVariant,
      activeChoiceIds: projectionContext.activeChoiceIds, isProjected: false }, ocean);
    if (lookup.status !== 'available') return null;
    const traits = resolveRegionCharacteristics(region, { phase, phaseId: activePhaseId,
      activeVariant: projectionContext.activeVariant,
      activeChoiceIds: projectionContext.activeChoiceIds, isProjected: false }, ocean);
    if (traits.status !== 'available') return null;
    const output = getSettlementProduction({ settlement, characteristics: traits.characteristics,
      regionSize, economyTuning: ordinaryEconomy, populationTuning: contracts.population });
    if (output.status !== 'ready') return null;
    const growth = getColonizationAnnualGrowthCandidate(settlement, traits.characteristics, regionSize,
      contracts.population, ordinaryGrowth);
    if (!growth) return null;
    growthCandidates.push(growth);
    const raw = addAmounts(output.annualProduction, settlement.progress.production);
    const credited = wholeAndRemainder(raw);
    production = addAmounts(production, credited.whole);
    settlements = { ...settlements, [settlement.id]: { ...settlement,
      progress: { ...settlement.progress, production: credited.remainder } } };
  }
  const terminatorGrowth = getTerminatorAnnualGrowthCandidates(state, planet, contracts);
  if (!terminatorGrowth) return null;
  growthCandidates.push(...terminatorGrowth);
  const roundedConsumption = {
    food: Math.ceil(consumption.food),
    minerals: Math.ceil(consumption.minerals),
    components: Math.ceil(consumption.components),
  };
  if (![...Object.values(production), ...Object.values(roundedConsumption)]
    .every(value => Number.isSafeInteger(value) && value >= 0)) return null;
  return {
    input: { planetId: planet.planetId, annualProduction: production,
      annualConsumption: roundedConsumption, reserveStock: planet.reserves },
    state: { ...planet, settlements },
    growthCandidates,
  };
}

function getSupportedResidents(planet: PlanetColonizationState, settlementId: string,
  annualSettlementYear: number): number | null {
  let count = 0;
  for (const cohort of planet.fundedSupportCohorts) {
    if (cohort.settlementId !== settlementId) continue;
    const offset = getFirstYearSupportOffset({ source: cohort.source, residentCount: cohort.residentCount,
      arrivalYear: cohort.arrivalYear, annualSettlementYear });
    if (offset.status !== 'ready') return null;
    count += offset.supportedResidents;
    if (!Number.isSafeInteger(count)) return null;
  }
  return count;
}

function addAmounts(left: ColonyResourceAmounts,
  right: ColonyResourceAmounts): ColonyResourceAmounts {
  return { food: left.food + right.food, minerals: left.minerals + right.minerals,
    components: left.components + right.components };
}

function wholeAndRemainder(amounts: ColonyResourceAmounts): {
  readonly whole: ColonyResourceAmounts;
  readonly remainder: ColonyResourceAmounts;
} {
  const whole = { food: Math.floor(amounts.food), minerals: Math.floor(amounts.minerals),
    components: Math.floor(amounts.components) };
  return { whole, remainder: { food: amounts.food - whole.food,
    minerals: amounts.minerals - whole.minerals, components: amounts.components - whole.components } };
}
