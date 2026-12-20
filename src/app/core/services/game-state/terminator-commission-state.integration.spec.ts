import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import venusMapJson from '../../../../../public/data/ai/colonization/poc-geography/venus.json';
import terraformingJson from '../../../../../public/data/terraforming.json';
import type {
  CloudSettlementBuildProject, ColonizationPlanetDefinition, ColonizationSharedData,
  MercuryComponent, PlanetData, PlanetTerraformingState, SerializedGameState, TerraformingPlanetData,
} from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import type { PreparedTerminatorCommissionClaim } from '../../models/colonization-prepared-terminator-claim.model';
import { parsePocGeographyMap } from '../../models/colonization-poc-geography.validation';
import { getTerminatorMercuryComponent } from '../data/terminator-mercury-component';
import { marsColonization, preparedColonizationContracts, venusColonization }
  from '../../testing/colonization-test-data';
import { makeTerraformingState } from '../../systems/terraforming.service.spec-helpers';
import { TerminatorCommissionService } from '../../systems/colonization/terminator-commission.service';
import { SimulationCommandBoundaryService } from '../../systems/simulation-command-boundary.service';

const planets = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
const venusDefinition = venusColonization as unknown as ColonizationPlanetDefinition;
const geography = parsePocGeographyMap(venusMapJson, venusDefinition);
const venusTerraformingData = (terraformingJson as unknown as {
  planets: Record<string, TerraformingPlanetData>;
}).planets['venus'];

describe('root Terminator commissioning transaction', () => {
  let game: GameStateService;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService,
      { provide: SimulationCommandBoundaryService, useValue: { synchronize: () => true } },
      { provide: DataService, useValue: dataFake() }] });
    game = TestBed.inject(GameStateService);
    game.reset();
    game.initPlanetTerraforming('venus', safeTerraforming());
    game.updateMercuryResources({ commonOre: 800, rareMetals: 300, polarVolatiles: 100 });
  });

  it('funds the whole base once and creates three paid, typed Mercury package entries', () => {
    expect(game.startVenusTerminatorCommission(claim())).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    expect(game.mercuryBuildQueue()).toHaveLength(3);
    expect(game.colonization().venus.terminatorCities).toEqual({});
    expect(game.mercuryBuildQueue()).toEqual(expect.arrayContaining([
      expect.objectContaining({ componentId: 'venus_terminator_route_propulsion', projectKind: 'terminator',
        targetPlanet: 'venus', paidCost: { commonOre: 400, rareMetals: 120, polarVolatiles: 20 },
        totalYears: 12 }),
      expect.objectContaining({ componentId: 'venus_terminator_habitat_support', projectKind: 'terminator',
        paidCost: { commonOre: 250, rareMetals: 100, polarVolatiles: 60 }, totalYears: 8 }),
      expect.objectContaining({ componentId: 'venus_terminator_power_controls', projectKind: 'terminator',
        paidCost: { commonOre: 150, rareMetals: 80, polarVolatiles: 20 }, totalYears: 4 }),
    ]));
    expect(game.colonization().annualResourceLedger?.oneTimePurchases)
      .toEqual({ commonOre: 800, rareMetals: 300, polarVolatiles: 100 });
    const saved = game.serialise();
    expect(saved.colonization.venus.terminatorProjects['route-city-project']).toMatchObject({
      kind: 'terminator_commission', cityId: 'route-city', routeId: 'poc-venus-terminator-route',
      startedYear: game.gameYear(), completedComponentIds: [], completedYear: null,
    });

    expect(Object.keys(saved.colonization.venus.terminatorProjects['route-city-project'] ?? {}).sort())
      .toEqual(['cityId', 'completedComponentIds', 'completedYear', 'id', 'kind', 'name',
        'requiredComponentIds', 'routeId', 'startedYear'].sort());
  });

  it('starts the paid base through the player command in a safe provisional route', () => {
    const service = TestBed.inject(TerminatorCommissionService);
    expect(service.start('ui-project', 'ui-city', 'Twilight')).toBe(true);
    expect(game.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    expect(game.mercuryBuildQueue()).toHaveLength(3);
    expect(game.colonization().venus.terminatorProjects['ui-project']).toMatchObject({
      cityId: 'ui-city', name: 'Twilight',
    });
    expect(service.start('another-project', 'another-city', 'Twilight Two')).toBe(false);
    expect(game.mercuryBuildQueue()).toHaveLength(3);
  });

  it('rejects insufficient funding without changing any persisted state', () => {
    game.updateMercuryResources({ commonOre: -1 });
    const before = snapshot(game);
    expect(game.startVenusTerminatorCommission(claim())).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('rejects a route-safety denial and leaves resources, project and queue untouched', () => {
    game.initPlanetTerraforming('venus', { ...safeTerraforming(),
      activeAlwaysAvailableIds: ['venus_aa_daynight_mirrors'] });
    const before = snapshot(game);
    expect(game.startVenusTerminatorCommission(claim())).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('rejects duplicate and replayed claims without a second debit or queue append', () => {
    const request = claim();
    expect(game.startVenusTerminatorCommission(request)).toBe(true);
    const afterFirst = snapshot(game);
    expect(game.startVenusTerminatorCommission(request)).toBe(false);
    expect(game.startVenusTerminatorCommission({ ...request, projectId: 'other-project' })).toBe(false);
    expect(snapshot(game)).toEqual(afterFirst);
  });

  it('rejects a name used by a pending cloud project without mutating state or funds', () => {
    const cloudProject: CloudSettlementBuildProject = {
      id: 'pending-cloud', name: 'Terminus', siteId: 'test-site',
      primaryFocus: 'agriculture', settlersCommitted: 10_000, investmentPresetId: 'basic',
      investedMercuryResources: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      requiredComponentIds: ['cloud-component'], completedComponentIds: [], startedYear: game.gameYear(),
    };
    const state = game.colonization();
    game.setColonizationState({ ...state, venus: { ...state.venus,
      cloudSettlementProjects: { ...state.venus.cloudSettlementProjects, [cloudProject.id]: cloudProject } } });
    const before = snapshot(game);
    expect(game.startVenusTerminatorCommission(claim())).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('preflights annual-ledger overflow before any commissioning mutation', () => {
    game.beginAnnualMercuryAccounting(game.gameYear());
    const state = game.colonization();
    const ledger = state.annualResourceLedger;
    if (!ledger) throw new Error('Expected the current annual Mercury ledger');
    game.setColonizationState({ ...state, annualResourceLedger: { ...ledger,
      oneTimePurchases: { ...ledger.oneTimePurchases, commonOre: Number.MAX_SAFE_INTEGER } } });
    const before = snapshot(game);
    expect(game.startVenusTerminatorCommission(claim())).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('rejects project and city IDs reserved by a pending outer-world outpost', () => {
    const site = preparedColonizationContracts.outpostSites
      ?.find(catalog => catalog.planetId === 'jupiter')?.sites[0];
    if (!site) throw new Error('Expected Jupiter outpost site');
    const state = game.colonization();
    const project = { kind: 'outpost_construction' as const, id: 'outer-project',
      outpostId: 'outer-city', siteId: site.definition.id, name: site.displayName,
      planetId: 'jupiter' as const, startedYear: game.gameYear(), requiredComponentId: site.componentId,
      completedComponentIds: [], completedYear: null };
    game.setColonizationState({ ...state, outerWorldResearchOutposts: {
      ...state.outerWorldResearchOutposts, jupiter: { ...state.outerWorldResearchOutposts.jupiter,
        researchOutpostProjects: { [project.id]: project } } } });
    const before = snapshot(game);
    for (const id of [project.id, project.outpostId]) {
      expect(game.startVenusTerminatorCommission({ ...claim(), projectId: id })).toBe(false);
      expect(game.startVenusTerminatorCommission({ ...claim(), cityId: id })).toBe(false);
      expect(snapshot(game)).toEqual(before);
    }
  });
});

function claim(): PreparedTerminatorCommissionClaim {
  const prepared = preparedColonizationContracts.terminator;
  if (!prepared) throw new Error('Expected the prepared POC Terminator contract');
  return { kind: 'terminator_commission', funding: 'unfunded',
    projectId: 'route-city-project', cityId: 'route-city', name: 'Terminus',
    planetId: 'venus', routeId: prepared.definition.routeId, claimedYear: gameYear() };
}

function gameYear(): number {
  return TestBed.inject(GameStateService).gameYear();
}

function snapshot(gameState: GameStateService): SerializedGameState {
  return { ...gameState.serialise(), saveTimestamp: 0 };
}

function safeTerraforming(): PlanetTerraformingState {
  return { ...makeTerraformingState(), planetId: 'venus',
    currentPhaseId: 'venus_phase_2_co2_removal', venusOpeningDecision: 'wild',
    completedPhaseIds: ['venus_phase_1_cooling'] };
}

function dataFake(): DataService {
  const terminator = preparedColonizationContracts.terminator;
  if (!venusTerraformingData) throw new Error('Expected Venus terraforming phase definitions');
  const fake = {
    getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => planets,
    getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
    getColonizationContractDefinitions: () => preparedColonizationContracts,
    getColonizationPocGeography: () => geography,
    getTerraformingPlanet: () => venusTerraformingData,
    getMercuryComponent: (id: string): MercuryComponent | undefined =>
      getTerminatorMercuryComponent(id, terminator),
  };
  return fake as unknown as DataService;
}
