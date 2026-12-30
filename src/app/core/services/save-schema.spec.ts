import { describe, expect, it } from 'vitest';
import type { PlanetData } from '@app/core/models';
import { MERCURY_OPENING_MISSION_ID } from '../models/mercury-opening.model';
import planetsJson from '../../../../public/data/planets.json';
import jupiterPlanetJson from '../../../../public/data/planets/jupiter.json';
import saturnPlanetJson from '../../../../public/data/planets/saturn.json';
import uranusJson from '../../../../public/data/planets/uranus.json';
import neptunePlanetJson from '../../../../public/data/planets/neptune.json';
import plutoPlanetJson from '../../../../public/data/planets/pluto.json';
import terminatorProjectJson from '../../../../public/data/ai/colonization/terminator-project.json';
import { createInitialPlanets, createInitialPlanetUnlocks } from './game-state/game-state.factory';
import { isCurrentSerializedGameState } from './save-schema';
import { RESEARCH_SLOT } from './game-state/research-state.selectors';
import { currentSaveFixture, mercuryOpeningFixture } from './save.spec-fixtures';

describe('current save schema', () => {
  it('accepts a complete current-schema JSON round trip', () => {
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(currentSaveFixture())))).toBe(true);
  });

  it('requires installed overdrive tiers to reference current Mercury buildings', () => {
    const building = { id: 'factory-1', buildingId: 'factory', col: 0, row: 0,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'operational' as const, buildProgressYears: 1, totalBuildYears: 1 };
    const withBuilding = { ...currentSaveFixture(), mercuryBuildings: [building] };
    expect(isCurrentSerializedGameState({
      ...withBuilding, mercuryBuildingOverdriveTiers: { missing: 1 },
    })).toBe(false);
    expect(isCurrentSerializedGameState({
      ...withBuilding, mercuryBuildingOverdriveTiers: { 'factory-1': 0 },
    })).toBe(false);
    expect(isCurrentSerializedGameState({
      ...withBuilding, mercuryBuildingOverdriveTiers: { 'factory-1': 2 },
    })).toBe(true);
  });

  it('accepts fractional-month fabrication progress from factory overdrive', () => {
    const entry = { id: 'fabrication', componentId: 'odn', targetPlanet: 'mars',
      paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      progressYears: 1.25 / 12, totalYears: 24 };
    expect(isCurrentSerializedGameState({
      ...currentSaveFixture(), mercuryBuildQueue: [entry],
    })).toBe(true);
    expect(isCurrentSerializedGameState({
      ...currentSaveFixture(), mercuryBuildQueue: [{ ...entry, progressYears: -1 }],
    })).toBe(false);
  });

  it('requires explicit project kind on project-bound Mercury fabrication and deliveries', () => {
    const base = currentSaveFixture();
    const queueEntry = { id: 'term-order', componentId: 'term-part', targetPlanet: 'venus' as const,
      paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      progressYears: 0, totalYears: 2, projectId: 'term-project' };
    const delivery = { id: 'term-delivery', componentId: 'term-part', targetPlanet: 'venus' as const,
      launchedYear: 2040, launchedMonth: 0, arrivalYear: 2042, arrivalMonth: 0,
      projectId: 'term-project' };
    expect(isCurrentSerializedGameState({ ...base, mercuryBuildQueue: [queueEntry] })).toBe(false);
    expect(isCurrentSerializedGameState({ ...base, mercuryComponentDeliveries: [delivery] })).toBe(false);
    expect(isCurrentSerializedGameState({
      ...base, mercuryBuildQueue: [{ ...queueEntry, projectKind: 'terminator' }],
      mercuryComponentDeliveries: [{ ...delivery, projectKind: 'terminator' }],
    })).toBe(true);
  });

  it('persists normal package-order identity and its irreversible start marker coherently', () => {
    const base = currentSaveFixture();
    const packages = [
      { id: 'normal-a', componentId: 'odn', targetPlanet: 'mars' as const,
        paidCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 },
        progressYears: 1 / 12, totalYears: 2, orderId: 'normal-order', orderStarted: true as const },
      { id: 'normal-b', componentId: 'odn', targetPlanet: 'mars' as const,
        paidCost: { commonOre: 3, rareMetals: 0, polarVolatiles: 1 },
        progressYears: 0, totalYears: 2, orderId: 'normal-order', orderStarted: true as const },
    ];
    expect(isCurrentSerializedGameState({ ...base, mercuryBuildQueue: packages })).toBe(true);
    expect(isCurrentSerializedGameState({ ...base, mercuryBuildQueue: [
      packages[0], { ...packages[1], orderStarted: undefined },
    ] })).toBe(false);
    expect(isCurrentSerializedGameState({ ...base, mercuryBuildQueue: [
      { ...packages[0], projectId: 'special', projectKind: 'terminator' },
    ] })).toBe(false);
    expect(isCurrentSerializedGameState({ ...base, mercuryBuildQueue: [
      { ...packages[0], orderStarted: undefined },
    ] })).toBe(false);
  });

  it('requires propulsion fabrication and transit records to match their saved order stage', () => {
    const base = currentSaveFixture();
    const definition = terminatorProjectJson.definition;
    const project = {
      kind: 'terminator_commission' as const, id: 'term-commission', cityId: 'term-city',
      name: 'Twilight', routeId: definition.routeId, startedYear: 2040,
      requiredComponentIds: definition.basePackages.map(item => item.componentId),
      completedComponentIds: definition.basePackages.map(item => item.componentId), completedYear: 2044,
    };
    const cost = { commonOre: 100, rareMetals: 40, polarVolatiles: 10 };
    const order = { id: 'repair-order', kind: 'repair' as const, stage: 'fabricating' as const,
      cost, paid: cost, debt: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      orderedYear: 2045, completedYear: null };
    const city = {
      kind: 'terminator' as const, id: 'term-city', name: 'Twilight', planetId: 'venus' as const,
      routeId: definition.routeId, commissionedYear: 2044, expansionModules: 0, population: 0,
      propulsion: { unitCount: 3 as const, failedUnit: 0 as const, failureCount: 1,
        firstFailureYear: 2045, nextFailureYear: null, robustResearchAvailableYear: 2045,
        robustResearchCompletedYear: null, upgraded: false, orders: [order] },
      progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    };
    const queueEntry = { id: 'propulsion-fabrication', componentId: 'venus_terminator_repair',
      targetPlanet: 'venus' as const, paidCost: cost, progressYears: 0, totalYears: 4,
      projectId: order.id, projectKind: 'terminator_propulsion' as const };
    const state = { ...base,
      colonization: { ...base.colonization, venus: { ...base.colonization.venus,
        terminatorCities: { [city.id]: city }, terminatorProjects: { [project.id]: project } } },
      mercuryBuildQueue: [queueEntry],
    };
    expect(isCurrentSerializedGameState(state)).toBe(true);
    expect(isCurrentSerializedGameState({ ...state, mercuryBuildQueue: [] })).toBe(false);
    expect(isCurrentSerializedGameState({ ...state, mercuryBuildQueue: [{
      ...queueEntry, componentId: 'unrelated-package',
    }] })).toBe(false);
    expect(isCurrentSerializedGameState({ ...state, mercuryBuildQueue: [{
      ...queueEntry, paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    }] })).toBe(false);
    expect(isCurrentSerializedGameState({ ...state, colonization: { ...state.colonization,
      venus: { ...state.colonization.venus, terminatorCities: { [city.id]: {
        ...city, propulsion: { ...city.propulsion, orders: [] },
      } } } } })).toBe(false);
    const underpricedOrder = { ...order, stage: 'funding' as const,
      cost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      paid: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      debt: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 } };
    expect(isCurrentSerializedGameState({ ...state, mercuryBuildQueue: [],
      colonization: { ...state.colonization, venus: { ...state.colonization.venus,
        terminatorCities: { [city.id]: { ...city, propulsion: {
          ...city.propulsion, orders: [underpricedOrder],
        } } },
      } },
    })).toBe(false);
  });

  it('round-trips a completed Terminator project and city growth progress', () => {
    const base = currentSaveFixture();
    const definition = terminatorProjectJson.definition;
    const project = {
      kind: 'terminator_commission' as const,
      id: 'terminator-project',
      cityId: 'terminator-city',
      name: 'Twilight City',
      routeId: definition.routeId,
      startedYear: 2038,
      requiredComponentIds: definition.basePackages.map(item => item.componentId),
      completedComponentIds: definition.basePackages.map(item => item.componentId),
      completedYear: 2040,
    };
    const city = {
      kind: 'terminator' as const, id: project.cityId, name: project.name, planetId: 'venus' as const,
      routeId: project.routeId, commissionedYear: 2040, expansionModules: 0, population: 599_999,
      propulsion: { unitCount: 3, failedUnit: null, failureCount: 0, firstFailureYear: null,
        nextFailureYear: 2190, robustResearchAvailableYear: null, robustResearchCompletedYear: null,
        upgraded: false, orders: [] },
      progress: { naturalGrowth: 0.875, production: { food: 0, minerals: 0, components: 0 } },
    };
    const state = { ...base, colonization: { ...base.colonization,
      venus: { ...base.colonization.venus, terminatorCities: { [city.id]: city },
        terminatorProjects: { [project.id]: project } } } };
    state.planets = { ...state.planets, venus: { ...state.planets['venus'], population: city.population } };
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
    expect(isCurrentSerializedGameState({ ...state, planets: { ...state.planets,
      venus: { ...state.planets['venus'], population: city.population - 1 } } })).toBe(false);
    expect(isCurrentSerializedGameState({ ...state, colonization: { ...state.colonization,
      venus: { ...state.colonization.venus, terminatorProjects: {} } } })).toBe(true);
    const invalid = {
      ...state,
      colonization: {
        ...state.colonization,
        venus: {
          ...state.colonization.venus,
          terminatorProjects: { [project.id]: { ...project, completedComponentIds: ['unknown'] } },
        },
      },
    };
    expect(isCurrentSerializedGameState(invalid)).toBe(false);
  });

  it('validates exact persisted annual Mercury resource accounting', () => {
    const ledger = {
      year: 2040,
      miningProduction: { commonOre: 2, rareMetals: 0, polarVolatiles: 0 },
      miningProductionRemainder: { commonOre: 0.25, rareMetals: 0, polarVolatiles: 0.75 },
      colonyImports: { commonOre: 1, rareMetals: 0, polarVolatiles: 1 },
      colonyImportPaymentsByPlanet: {
        mars: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
        venus: { commonOre: 0, rareMetals: 0, polarVolatiles: 1 },
      },
      colonyImportedTonnesByPlanet: {
        mars: { food: 20, minerals: 10, components: 2 },
        venus: { food: 0, minerals: 8, components: 1 },
      },
      colonyUnmetTonnesByPlanet: {
        mars: { food: 0, minerals: 2, components: 0 },
        venus: { food: 4, minerals: 0, components: 0 },
      },
      settlerTransport: { commonOre: 0, rareMetals: 1, polarVolatiles: 0 },
      dysonMaterials: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      dysonMaterialsProcessed: false,
      oneTimePurchases: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    };
    const base = currentSaveFixture();
    const withLedger = (annualResourceLedger: typeof ledger) => ({
      ...base, colonization: { ...base.colonization, annualResourceLedger },
    });
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(withLedger(ledger))))).toBe(true);
    expect(isCurrentSerializedGameState(withLedger({ ...ledger, year: 2040.5 }))).toBe(false);
    expect(isCurrentSerializedGameState(withLedger({
      ...ledger, miningProduction: { ...ledger.miningProduction, commonOre: -1 },
    }))).toBe(false);
    expect(isCurrentSerializedGameState(withLedger({
      ...ledger, miningProductionRemainder: { ...ledger.miningProductionRemainder,
        commonOre: 1 },
    }))).toBe(false);
    expect(isCurrentSerializedGameState(withLedger({
      ...ledger, colonyUnmetTonnesByPlanet: {
        ...ledger.colonyUnmetTonnesByPlanet, mars: { food: 1.5, minerals: 0, components: 0 },
      },
    }))).toBe(false);
  });

  it('accepts the real initial planet catalog, including retrograde Venus and Uranus', () => {
    const catalog = [...planetsJson, jupiterPlanetJson, saturnPlanetJson, uranusJson,
      neptunePlanetJson, plutoPlanetJson] as unknown as PlanetData[];
    const state = { ...currentSaveFixture(), planets: createInitialPlanets(catalog),
      planetUnlocks: createInitialPlanetUnlocks(catalog) };
    expect(state.planets['venus'].visualParams.axisRotationDirection).toBe('retrograde');
    expect(state.planets['uranus'].visualParams.axisRotationDirection).toBe('retrograde');
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
  });

  it.each(['colonization', 'mercuryComponentDeliveries', 'europaImpactMission',
    'jovianExportNetworks', 'venusNitrogenExportActivationYear', 'mercuryReplenishmentTargets', 'gameYear',
    'simulationMonthOfYear', 'simulationMonthProgress', 'pendingSimulationMonths'])(
    'rejects missing %s instead of supplying defaults', (key) => {
      const state: Record<string, unknown> = { ...currentSaveFixture() };
      delete state[key];
      expect(isCurrentSerializedGameState(state)).toBe(false);
    });

  it.each([
    { commonOre: 999, rareMetals: 300, polarVolatiles: 100 },
    { commonOre: 1000, rareMetals: 300.5, polarVolatiles: 100 },
    { commonOre: 1000, rareMetals: 300, polarVolatiles: Number.MAX_SAFE_INTEGER + 1 },
  ])('rejects invalid Mercury replenishment targets %#', (mercuryReplenishmentTargets) => {
    expect(isCurrentSerializedGameState({
      ...currentSaveFixture(), mercuryReplenishmentTargets,
    })).toBe(false);
  });

  it('requires exact funded-support receipts to reference current residents', () => {
    expect(isCurrentSerializedGameState(supportReceiptSave([
      { id: 'founding:pioneer:2039', settlementId: 'pioneer',
        source: 'founding', arrivalYear: 2039, residentCount: 100 },
    ]))).toBe(true);

    const state = JSON.parse(JSON.stringify(currentSaveFixture())) as Record<string, unknown>;
    const colonization = state['colonization'] as Record<string, unknown>;
    const mars = colonization['mars'] as Record<string, unknown>;
    const { fundedSupportCohorts: _receipts, ...missingField } = mars;
    state['colonization'] = { ...colonization, mars: missingField };
    expect(isCurrentSerializedGameState(state)).toBe(false);
  });

  it('rejects local settlers, unfunded commitments and pending cloud cohorts in saves', () => {
    const base = currentSaveFixture();
    const mars = base.colonization.mars;
    expect(isCurrentSerializedGameState({ ...base, colonization: {
      ...base.colonization, mars: { ...mars, availableSettlers: 0 },
    } })).toBe(false);
    expect(isCurrentSerializedGameState({ ...base, colonization: {
      ...base.colonization, mars: { ...mars, commitments: [{
        id: 'founding', kind: 'founding', planetId: 'mars', settlementId: 'new',
        settlementName: 'New', regionId: 'mars_elysium', environment: 'surface',
        primaryFocus: 'agriculture', settlersCommitted: 10_000, investmentPresetId: 'basic',
        mercuryCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
        startedYear: 2033, completionYear: 2040,
      }] },
    } })).toBe(false);
    expect(isCurrentSerializedGameState({ ...base, colonization: {
      ...base.colonization, venus: { ...base.colonization.venus, cloudSettlementProjects: {
        project: { id: 'project', name: 'Cloud', siteId: 'site', primaryFocus: 'city',
          settlersCommitted: 10_000, investmentPresetId: 'basic',
          investedMercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
          requiredComponentIds: ['frame'], completedComponentIds: [], startedYear: 2033 },
      } },
    } })).toBe(false);
  });

  it('round-trips actual fractional support arrival dates', () => {
    const state = supportReceiptSave([{ id: 'arrival', settlementId: 'pioneer',
      source: 'settler_arrival', arrivalYear: 2040.25, residentCount: 100 }]);
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
    const bad = supportReceiptSave([{ id: 'arrival', settlementId: 'pioneer',
      source: 'settler_arrival', arrivalYear: -1, residentCount: 100 }]);
    expect(isCurrentSerializedGameState(bad)).toBe(false);
  });

  it.each([
    { receipts: [{ id: 'receipt', settlementId: 'missing', source: 'founding', arrivalYear: 2039, residentCount: 1 }] },
    { receipts: [{ id: 'receipt', settlementId: 'pioneer', source: 'founding', arrivalYear: 2039, residentCount: 101 }] },
    { receipts: [{ id: 'receipt', settlementId: 'pioneer', source: 'founding', arrivalYear: 2039, residentCount: 0 }] },
    { receipts: [
      { id: 'receipt', settlementId: 'pioneer', source: 'founding', arrivalYear: 2039, residentCount: 50 },
      { id: 'receipt', settlementId: 'pioneer', source: 'settler_arrival', arrivalYear: 2040, residentCount: 50 },
    ] },
    { receipts: [
      { id: 'receipt-a', settlementId: 'pioneer', source: 'founding', arrivalYear: 2039, residentCount: 60 },
      { id: 'receipt-b', settlementId: 'pioneer', source: 'settler_arrival', arrivalYear: 2040, residentCount: 60 },
    ] },
  ])('rejects invalid funded-support receipts %o', ({ receipts }) => {
    expect(isCurrentSerializedGameState(supportReceiptSave(receipts))).toBe(false);
  });

  it.each([
    { simulationMonthOfYear: 12 },
    { simulationMonthOfYear: -1 },
    { simulationMonthProgress: 1 },
    { simulationMonthProgress: -0.01 },
    { pendingSimulationMonths: -1 },
    { pendingSimulationMonths: 0.5 },
  ])('rejects invalid simulation clock state %o', (clock) => {
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), ...clock })).toBe(false);
  });

  it.each([
    { launchedMonth: 12, arrivalMonth: 0 },
    { launchedMonth: 0, arrivalMonth: -1 },
  ])('rejects Mercury delivery dates without valid month fields %o', (dateFields) => {
    const state: Record<string, unknown> = {
      ...currentSaveFixture(),
      mercuryComponentDeliveries: [{
        id: 'delivery-1', componentId: 'odn', targetPlanet: 'mars', launchedYear: 2040,
        arrivalYear: 2041, ...dateFields,
      }],
    };
    expect(isCurrentSerializedGameState(state)).toBe(false);
  });

  it.each(['launchedMonth', 'arrivalMonth'])('requires Mercury delivery %s', (field) => {
    const delivery: Record<string, unknown> = {
      id: 'delivery-1', componentId: 'odn', targetPlanet: 'mars', launchedYear: 2040,
      launchedMonth: 0, arrivalYear: 2041, arrivalMonth: 0,
    };
    delete delivery[field];
    expect(isCurrentSerializedGameState({
      ...currentSaveFixture(), mercuryComponentDeliveries: [delivery],
    })).toBe(false);
  });

  it.each([null, [], '2040', Number.NaN, Number.POSITIVE_INFINITY])('rejects invalid year %s', (gameYear) => {
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), gameYear })).toBe(false);
  });

  it('rejects malformed nested state even when all top-level keys exist', () => {
    for (const patch of [
      { colonization: {} }, { mercuryResources: {} }, { mercuryMiners: null },
      { colonization: { ...currentSaveFixture().colonization, mars: { settlements: null } } },
      { activeResearch: [null] }, { planets: { mars: {} } },
      { mercuryBuildQueue: [{ componentId: 'test', targetPlanet: 'venus' }] },
      { cultureEventQueue: [{ eventId: 'test' }] }, { gameSpeed: 3 },
      { planets: {} }, { planetUnlocks: {} },
      { terraforming: { mars: { currentPhaseId: 'test' } } },
    ]) expect(isCurrentSerializedGameState({ ...currentSaveFixture(), ...patch })).toBe(false);
  });

  it('rejects unknown persisted keys, including save versions', () => {
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), version: 1 })).toBe(false);
    expect(isCurrentSerializedGameState({ ...currentSaveFixture(), jovianMoonMissions: {} })).toBe(false);
  });

  it('round-trips accelerated speed and active impact/export state', () => {
    const state = currentSaveFixture();
    state.gameSpeed = 25;
    state.europaImpactMission = { moonId: 'europa', status: 'in_transit',
      destinationPlanetId: 'venus', departureYear: 2039, arrivalYear: 2045 };
    state.jovianExportNetworks.ganymede = { ...state.jovianExportNetworks.ganymede,
      destination: 'mars', activationYear: 2039, extractionRate: 10,
      deliveredWater: 5, deliveryProgress: 0.5 };
    state.venusNitrogenExportActivationYear = 2040;
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
  });

  it('accepts active research, construction, transport and settlement state without dropping fields', () => {
    const state = currentSaveFixture();
    state.planetUnlocks['mercury'] = mercuryOpeningFixture(2039);
    state.activeResearch = [{ trackId: 'test', planetId: 'earth', slotId: RESEARCH_SLOT.id,
      isPaused: false, startYear: 2040, elapsedBeforeStart: 2 }];
    state.mercuryBuildings = [{ id: 'building-1', buildingId: 'test', col: 1, row: 2,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: 'operational', buildProgressYears: 3, totalBuildYears: 3, commissionedYear: 2039 }];
    state.mercuryBuildQueue = [{ id: 'queue-1', componentId: 'test', targetPlanet: 'venus',
      paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      progressYears: 1, totalYears: 3, projectId: 'city-1', projectKind: 'cloud_settlement' }];
    state.mercuryComponentDeliveries = [{ id: 'delivery-1', componentId: 'test',
      targetPlanet: 'venus', launchedYear: 2039, launchedMonth: 0,
      arrivalYear: 2042, arrivalMonth: 0, projectId: 'city-1', projectKind: 'cloud_settlement' }];
    state.cultureEventQueue = [{ eventId: 'test', occurrenceId: 'test', context: { kind: 'global' }, queuedAtYear: 2040, priority: true, wasInterrupted: false }];
    state.colonization = { ...state.colonization, venus: { ...state.colonization.venus,
      earthSettlerTransits: [{ id: 'transit-1', allocationId: 'allocation-1',
        target: { kind: 'existing_settlement', planetId: 'venus', settlementId: 'city-1' },
        settlers: 100, paidCost: { commonOre: 3, rareMetals: 1, polarVolatiles: 0 },
        launchedYear: 2039, arrivalYear: 2042, propulsionMode: 'chemical' }],
      settlements: { 'city-1': { id: 'city-1', name: 'Test city', planetId: 'venus',
        kind: 'cloud', siteId: 'venus-cloud-site-north', primaryFocus: 'city',
        foundedYear: 2039, population: 100,
        progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } } } },
      capitalSettlementId: null,
      cloudSettlementOperatingStates: { 'city-1': 'natural_buoyancy' },
    } };
    state.planets = { ...state.planets, venus: { ...state.planets['venus'], population: 100 } };
    expect(isCurrentSerializedGameState(state)).toBe(true);
    expect(isCurrentSerializedGameState(JSON.parse(JSON.stringify(state)))).toBe(true);
  });

  it('accepts one running project and paused progress, but rejects forged research state', () => {
    const state = currentSaveFixture();
    state.planetUnlocks['mercury'] = mercuryOpeningFixture(2039);
    const running = { trackId: 'running', planetId: 'earth', slotId: RESEARCH_SLOT.id,
      isPaused: false, startYear: 2040, elapsedBeforeStart: 2 };
    const paused = { ...running, trackId: 'paused', isPaused: true, slotId: null };
    state.activeResearch = [running, paused];
    expect(isCurrentSerializedGameState(state)).toBe(true);
    for (const bad of [
      { activeResearch: [running, { ...running, trackId: 'second' }] },
      { activeResearch: [running, { ...paused, trackId: running.trackId }] },
      { activeResearch: [{ ...paused, slotId: undefined }] },
      { activeResearch: [{ ...paused, slotId: RESEARCH_SLOT.id }] },
      { activeResearch: [{ ...running, slotId: 'collaborative' }] },
      { activeResearch: [{ ...running, trackId: MERCURY_OPENING_MISSION_ID }] },
      { completedTechs: [MERCURY_OPENING_MISSION_ID] },
      { completedResearchYears: { [MERCURY_OPENING_MISSION_ID]: 2040 } },
      { pendingFork: { techId: MERCURY_OPENING_MISSION_ID, planetId: 'earth', forkId: 'test' } },
      { planetUnlocks: { ...state.planetUnlocks, mercury: mercuryOpeningFixture() } },
    ]) {
      expect(isCurrentSerializedGameState({ ...state, ...bad }), JSON.stringify(bad)).toBe(false);
    }
  });
});

function supportReceiptSave(receipts: unknown): Record<string, unknown> {
  const state = JSON.parse(JSON.stringify(currentSaveFixture())) as Record<string, unknown>;
  const colonization = state['colonization'] as Record<string, unknown>;
  const mars = colonization['mars'] as Record<string, unknown>;
  const planets = state['planets'] as Record<string, Record<string, unknown>>;
  state['colonization'] = { ...colonization, mars: { ...mars,
    settlements: { pioneer: { kind: 'ordinary', id: 'pioneer', name: 'Pioneer',
      planetId: 'mars', population: 100, progress: { naturalGrowth: 0,
        production: { food: 0, minerals: 0, components: 0 } }, regionId: 'mars-region',
      environment: 'surface', primaryFocus: 'agriculture', foundedYear: 2039,
      secondaryFocus: null } },
    fundedSupportCohorts: receipts,
  } };
  state['planets'] = { ...planets, mars: { ...planets['mars'], population: 100 } };
  return state;
}