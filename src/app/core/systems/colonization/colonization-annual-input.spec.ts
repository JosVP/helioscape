import { beforeEach, describe, expect, it } from 'vitest';
import type {
  ColonizationPlanetDefinition, ColonizationState, OrdinarySettlementRecord, TerraformingData,
} from '@app/core/models';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { marsColonization, preparedColonizationContracts, venusColonization } from '../../testing/colonization-test-data';
import type { PlanetTerraformingState } from '../../models/terraforming-state.model';
import { DataService } from '../../services/data.service';
import { createInitialColonization } from '../../services/game-state/colonization-state.reducer';
import { applyColonizationAnnualSettlement } from '../../services/game-state/colonization-annual-settlement.reducer';
import { settleColonizationAnnualEconomy } from './colonization-annual-economy';
import { getTerminatorAnnualGrowthCandidate } from './colonization-annual-growth-input';
import { buildColonizationAnnualInput } from './colonization-annual-input';
import { productionRegionSize } from './colonization-production-consumption-test-fixtures';
import { createCloudSettlementTestRecord, createTerminatorCityTestRecord }
  from '../../testing/colonization-state-test-fixtures';

describe('buildColonizationAnnualInput', () => {
  let data: DataService;
  let definitions: readonly ColonizationPlanetDefinition[];

  beforeEach(() => {
    definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
    const terraforming = terraformingJson as unknown as TerraformingData;
    data = {
      getColonizationContractDefinitions: () => preparedColonizationContracts,
      getColonizationPlanet: (id: 'mars' | 'venus') =>
        definitions.find(definition => definition.planetId === id),
      getAllColonizationPlanets: () => definitions,
      getTerraformingPlanet: (id: 'mars' | 'venus') => terraforming.planets[id],
      getColonizationMockRegionSize: (planetId: 'mars' | 'venus', regionId: string) =>
        productionRegionSize(1, planetId, regionId),
    } as unknown as DataService;
  });

  it('uses matching region projections and persisted fractional output', () => {
    const definition = data.getColonizationPlanet('mars');
    const region = definition.regions.find(candidate =>
      candidate.projections.some(projection => projection.fertilityStars > 0
        && (projection.requiredChoiceIds?.length ?? 0) === 0));
    expect(region).toBeDefined();
    if (!region) return;
    const projection = region.projections.find(item => item.fertilityStars > 0
      && (item.requiredChoiceIds?.length ?? 0) === 0);
    expect(projection).toBeDefined();
    if (!projection) return;
    const population = 1_000_001;
    const settlement: OrdinarySettlementRecord = {
      kind: 'ordinary', id: 'annual-mars', name: 'Annual', planetId: 'mars',
      regionId: region.id, environment: 'surface', population, primaryFocus: 'agriculture',
      foundedYear: 2033, secondaryFocus: null,
      progress: { naturalGrowth: 0, production: { food: 0.75, minerals: 0.25, components: 0.5 } },
    };
    const initial = createInitialColonization(definitions, 2033);
    const state: ColonizationState = { ...initial,
      mars: { ...initial.mars, settlements: { [settlement.id]: settlement },
        fundedSupportCohorts: [{ id: 'founding:annual-mars:2033',
          settlementId: settlement.id, source: 'founding', arrivalYear: 2033, residentCount: 10_000 }] } };
    const phase = data.getTerraformingPlanet('mars').phases.find(item => item.id === projection.phaseId);
    expect(phase).toBeDefined();
    if (!phase) return;
    const tf = { planetId: 'mars', currentPhaseId: phase.id, phaseStartYear: 2033,
      effectivePhaseDuration: 1, activeChoiceIds: [], activeBoostIds: [],
      activeAlwaysAvailableIds: [], venusOpeningDecision: null, sliderValues: {},
      pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
      completedPhaseIds: [], completedPhaseYears: {}, stateFlags: {}, dysonShadeInTransit: [],
      asteroidDeliveries: [], actionDeliveries: [], waterLevelKm3: 0, controlledWater: null } as PlanetTerraformingState;
    const resources = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
    const result = buildColonizationAnnualInput(state, 2034, data, { mars: tf }, resources,
      { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, false);
    expect(result).not.toBeNull();
    if (!result) return;
    expect(result.query.planets[0].annualProduction.food).toBeGreaterThan(0);
    expect(result.stateAfterProductionCredit.mars.settlements[settlement.id].progress.production.food)
      .toBeGreaterThanOrEqual(0);
    expect(result.stateAfterProductionCredit.mars.settlements[settlement.id].progress.production.food)
      .toBeLessThan(1);
    expect(result.query.planets[0].annualConsumption.food).toBe(
      Math.ceil((population - 10_000)
        * preparedColonizationContracts.economy.consumptionPerResidentYear.food));
    expect(result.query.planets[1].annualProduction).toEqual({ food: 0, minerals: 0, components: 0 });
    expect(result.growthCandidates).toEqual([expect.objectContaining({
      planetId: 'mars', settlementId: settlement.id,
    })]);
    expect(result.growthCandidates[0]?.wholeResidents).toBeGreaterThan(0);

    const arrivalState = { ...state, mars: { ...state.mars, fundedSupportCohorts: [{
      id: 'arrival', settlementId: settlement.id, source: 'settler_arrival' as const,
      arrivalYear: 2033.25, residentCount: 10_000,
    }] } };
    const boundary = buildColonizationAnnualInput(arrivalState, 2034, data, { mars: tf },
      resources, resources, false);
    const firstFullYear = buildColonizationAnnualInput(arrivalState, 2035, data, { mars: tf },
      resources, resources, false);
    const rate = preparedColonizationContracts.economy.consumptionPerResidentYear.food;
    expect(boundary?.query.planets[0].annualConsumption.food).toBe(Math.ceil(population * rate));
    expect(firstFullYear?.query.planets[0].annualConsumption.food)
      .toBe(Math.ceil((population - 10_000) * rate));
  });

  it('does not infer production when map-size authority is unavailable', () => {
    const initial = createInitialColonization(definitions, 2033);
    const resources = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
    const result = buildColonizationAnnualInput(initial, 2034, data, {}, resources,
      { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, false);
    expect(result).not.toBeNull();
  });

  it('caps cloud natural growth against funded allocations and in-flight resident reservations', () => {
    const initial = createInitialColonization(definitions, 2033);
    const cloud = createCloudSettlementTestRecord({ population: 972_000,
      progress: { naturalGrowth: 0.25, production: { food: 0, minerals: 0, components: 0 } } });
    const target = { kind: 'existing_settlement' as const, planetId: 'venus' as const, settlementId: cloud.id };
    const allocation = { id: 'reserved-allocation', target, settlers: 400,
      reservedCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, createdYear: 2033 };
    const transit = { id: 'reserved-transit', allocationId: 'launched-allocation', target, settlers: 600,
      paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, launchedYear: 2033, arrivalYear: 2040,
      propulsionMode: 'chemical' as const };
    const state: ColonizationState = { ...initial,
      venus: { ...initial.venus, settlements: { [cloud.id]: cloud }, earthSettlerTransits: [transit] },
      earthSettlerPool: { ...initial.earthSettlerPool, allocations: [allocation] } };
    const resources = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
    const input = buildColonizationAnnualInput(state, 2034, data, {}, resources, resources, false);
    expect(input).not.toBeNull();
    if (!input) return;
    const candidate = input.growthCandidates.find(item => item.settlementId === cloud.id);
    const venus = input.query.planets.find(planet => planet.planetId === 'venus');
    expect(venus?.annualProduction.food).toBeGreaterThan(0);
    expect(venus?.annualProduction.minerals).toBe(0);
    expect(venus?.annualProduction.components).toBe(0);
    expect(candidate).toMatchObject({ kind: 'cloud', wholeResidents: 750,
      hardCapacity: 973_750, incomingResidents: 1_000 });
    const economy = settleColonizationAnnualEconomy(input.query);
    const applied = applyColonizationAnnualSettlement(state, resources, resources, input, economy);
    expect(applied.applied).toBe(true);
    expect(applied.colonization.venus.settlements[cloud.id]?.population).toBe(972_750);

    if (!candidate) throw new Error('Expected cloud growth candidate');
    const forged = { ...input, growthCandidates: [{ ...candidate, wholeResidents: 751 }] };
    expect(applyColonizationAnnualSettlement(state, resources, resources, forged, economy).applied).toBe(false);
    const overCapacity = { ...state, venus: { ...state.venus, settlements: {
      [cloud.id]: { ...cloud, population: 973_751 },
    } } };
    expect(buildColonizationAnnualInput(overCapacity, 2034, data, {}, resources, resources, false)).toBeNull();
  });

  it('uses the cloud role, fixed matching traits and authored population tier for production', () => {
    const initial = createInitialColonization(definitions, 2033);
    const cloud = createCloudSettlementTestRecord({ population: 381_250, primaryFocus: 'city' });
    const state: ColonizationState = { ...initial,
      venus: { ...initial.venus, settlements: { [cloud.id]: cloud } } };
    const resources = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };
    const input = buildColonizationAnnualInput(state, 2034, data, {}, resources, resources, false);
    expect(input).not.toBeNull();
    if (!input) return;
    const venus = input.query.planets.find(planet => planet.planetId === 'venus');
    expect(venus?.annualProduction).toEqual({
      food: 0,
      minerals: 0,
      components: Math.floor(381_250
        * preparedColonizationContracts.economy.productionPerResidentYear.components
        * preparedColonizationContracts.economy.starModifiers[3]
        * preparedColonizationContracts.economy.tierModifiers.developed),
    });

  });

  it('excludes self-contained Terminator residents from annual consumption and imports', () => {
    const initial = createInitialColonization(definitions, 2033);
    const cloud = createCloudSettlementTestRecord({ population: 120_000 });
    const routeId = preparedColonizationContracts.terminator?.definition.routeId;
    if (!routeId) throw new Error('Expected prepared Terminator route');
    const city = createTerminatorCityTestRecord({ routeId,
      population: 899_999, expansionModules: 2,
      progress: { naturalGrowth: 0.9, production: { food: 0, minerals: 0, components: 0 } } });
    const baseline = { ...initial, venus: { ...initial.venus, settlements: { [cloud.id]: cloud } } };
    const state = { ...baseline, venus: { ...baseline.venus, terminatorCities: { [city.id]: city } } };
    const resources = { commonOre: 100_000, rareMetals: 100_000, polarVolatiles: 100_000 };
    const without = buildColonizationAnnualInput(baseline, 2034, data, {}, resources, resources, false);
    const withCity = buildColonizationAnnualInput(state, 2034, data, {}, resources, resources, false);
    if (!without || !withCity) throw new Error('Expected annual inputs');
    expect(withCity.query.planets).toEqual(without.query.planets);
    expect(settleColonizationAnnualEconomy(withCity.query))
      .toEqual(settleColonizationAnnualEconomy(without.query));
    expect(withCity.growthCandidates).toContainEqual(expect.objectContaining({
      kind: 'terminator', settlementId: city.id, wholeResidents: 1,
      capacity: 900_000, incomingResidents: 0,
    }));
    const blockedByReservation = getTerminatorAnnualGrowthCandidate(city, 900_000, 1,
      preparedColonizationContracts.naturalGrowth);
    expect(blockedByReservation).toMatchObject({ wholeResidents: 0, fractionalProgress: 0.9 });
    const settlement = settleColonizationAnnualEconomy(withCity.query);
    const applied = applyColonizationAnnualSettlement(state, resources, resources, withCity, settlement);
    expect(applied.applied).toBe(true);
    expect(applied.colonization.venus.terminatorCities[city.id]?.population).toBe(900_000);
  });
});
