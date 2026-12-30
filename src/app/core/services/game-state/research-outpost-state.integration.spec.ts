import { TestBed } from '@angular/core/testing';
import { researchTestData } from '@app/core/testing/research-test-data';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import planetsJson from '../../../../../public/data/planets.json';
import sharedJson from '../../../../../public/data/colonization/shared.json';
import type {
  ColonizationPlanetDefinition, ColonizationSharedData, MercuryComponent, PlanetData, SerializedGameState,
} from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import type { PreparedResearchOutpostCommissionClaim } from '../../models/colonization-prepared-outpost-claim.model';
import type {
  PreparedResearchOutpostPlanetData, PreparedResearchOutpostSite,
} from '../../models/colonization-prepared-outpost.model';
import { getResearchOutpostWorldState } from '../../models/colonization-outpost-world';
import { getResearchOutpostMercuryComponent } from '../data/research-outpost-mercury-component';
import { preparedColonizationContracts, marsColonization, venusColonization } from '../../testing/colonization-test-data';
import { makeTerraformingState } from '../../systems/terraforming.service.spec-helpers';
import marsGeography from '../../../../../public/data/ai/colonization/poc-geography/mars.json';

const planets = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];
const outpostCatalogs = preparedColonizationContracts.outpostSites as readonly PreparedResearchOutpostPlanetData[];
const marsSite = getMarsSite();
let unsafeMarsSite = false;

describe('root research outpost commissioning and delivery', () => {
  let game: GameStateService;

  beforeEach(() => {
    unsafeMarsSite = false;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [GameStateService,
      { provide: DataService, useValue: dataFake() }] });
    game = TestBed.inject(GameStateService);
    game.reset();
    game.completeMilestone('first_era_complete');
    game.unlockTech('earth_fusion_science');
    game.unlockTech('moon_closed_loop_life_support');
    game.updateMercuryResources(marsSite.project.commissioning.mercuryCost);
  });

  afterEach(() => vi.restoreAllMocks());

  it('funds one complete order and preserves its typed construction record', () => {
    expect(game.startResearchOutpostCommission(claim())).toBe(true);
    expect(game.mercuryBuildQueue()).toHaveLength(1);
    expect(game.mercuryBuildQueue()[0]).toMatchObject({
      componentId: marsSite.componentId,
      targetPlanet: 'mars',
      projectKind: 'research_outpost',
      totalYears: marsSite.project.commissioning.durationYears,
    });
    expect(game.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    expect(game.colonization().mars.researchOutpostProjects['arcadia-project']).toMatchObject({
      kind: 'outpost_construction',
      outpostId: 'arcadia-outpost',
      siteId: marsSite.definition.id,
      completedComponentIds: [],
      completedYear: null,
    });
    const saved = snapshot(game);
    expect(game.startResearchOutpostCommission(claim())).toBe(false);
    expect(snapshot(game)).toEqual(saved);
  });

  it('denies a missing global unlock without changing saved state', () => {
    game.reset();
    const before = snapshot(game);
    expect(game.startResearchOutpostCommission(claim())).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('blocks unsafe commissioning and holds a previously paid delivery during controlled imports', () => {
    const request = claim();
    expect(game.startResearchOutpostCommission(request)).toBe(true);
    unsafeMarsSite = true;
    const delivery = {
      id: 'outpost-delivery', componentId: marsSite.componentId, targetPlanet: 'mars' as const,
      launchedYear: request.claimedYear, launchedMonth: 0, arrivalYear: request.claimedYear + 8,
      arrivalMonth: 0, projectId: request.projectId, projectKind: 'research_outpost' as const,
    };
    game.addMercuryComponentDelivery(delivery);
    const save = game.serialise();
    save.terraforming['mars'] = makeTerraformingState({
      controlledWater: { capPercent: 52, initialCoveragePercent: 0, initialVolumeKm3: 0, targetVolumeKm3: 1000 },
    });
    game.hydrate(save);
    expect(game.completeResearchOutpostDelivery(delivery,
      { year: delivery.arrivalYear, month: 0 })).toBe(false);
    expect(game.mercuryComponentDeliveries()).toContainEqual(delivery);
    expect(game.colonization().mars.researchOutposts).toEqual({});

    game.hydrate(game.serialise());
    unsafeMarsSite = false;
    expect(game.completeResearchOutpostDelivery(delivery,
      { year: delivery.arrivalYear, month: 1 })).toBe(true);
    expect(game.colonization().mars.researchOutposts[request.outpostId]).toMatchObject({
      siteId: marsSite.definition.id, establishedYear: delivery.arrivalYear,
    });
    expect(game.completeResearchOutpostDelivery(delivery,
      { year: delivery.arrivalYear, month: 1 })).toBe(false);

    unsafeMarsSite = true;
    game.reset();
    game.completeMilestone('first_era_complete');
    game.unlockTech('earth_fusion_science');
    game.unlockTech('moon_closed_loop_life_support');
    game.updateMercuryResources(marsSite.project.commissioning.mercuryCost);
    const fresh = game.serialise();
    fresh.terraforming['mars'] = save.terraforming['mars'];
    game.hydrate(fresh);
    const before = snapshot(game);
    expect(game.startResearchOutpostCommission(claim())).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('rejects a Europa outpost after Europa has been committed to impact', () => {
    const site = outpostCatalogs.find(item => item.planetId === 'europa')?.sites[0];
    if (!site) throw new Error('Expected Europa outpost');
    game.updateMercuryResources(site.project.commissioning.mercuryCost);
    game.hydrate({ ...game.serialise(), terraforming: { venus: makeTerraformingState({
      planetId: 'venus', venusOpeningDecision: 'europa_impact',
    }) } });
    const request: PreparedResearchOutpostCommissionClaim = {
      kind: 'research_outpost_commission', funding: 'unfunded', projectId: 'europa-project',
      outpostId: 'europa-outpost', planetId: 'europa', siteId: site.definition.id,
      claimedYear: game.gameYear(), name: site.displayName,
    };
    const before = snapshot(game);
    expect(game.startResearchOutpostCommission(request)).toBe(false);
    expect(snapshot(game)).toEqual(before);
  });

  it('commissions fixed residents and starts authored finding dates only at actual delivery', () => {
    vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.5).mockReturnValueOnce(0.999);
    const request = claim();
    expect(game.startResearchOutpostCommission(request)).toBe(true);
    const delivery = {
      id: 'outpost-delivery',
      componentId: marsSite.componentId,
      targetPlanet: 'mars' as const,
      launchedYear: request.claimedYear,
      launchedMonth: 0,
      arrivalYear: request.claimedYear + 8,
      arrivalMonth: 0,
      projectId: request.projectId,
      projectKind: 'research_outpost' as const,
    };
    game.addMercuryComponentDelivery(delivery);
    expect(game.completeResearchOutpostDelivery(delivery, {
      year: delivery.arrivalYear, month: delivery.arrivalMonth,
    })).toBe(true);

    const planet = game.colonization().mars;
    expect(planet.researchOutposts['arcadia-outpost']).toMatchObject({
      kind: 'outpost',
      population: 100,
      establishedYear: delivery.arrivalYear,
      findings: marsSite.findings.map((finding, index) => ({
        id: finding.id,
        cultureEventId: finding.cultureEventId,
        dueYear: delivery.arrivalYear + finding.yearsAfterCommissioning + [-5, 0, 5][index],
        completedYear: null,
      })),
    });
    expect(planet.researchOutpostProjects['arcadia-project']).toMatchObject({
      completedComponentIds: [marsSite.componentId],
      completedYear: delivery.arrivalYear,
    });
    expect(game.completeResearchOutpostDelivery(delivery, {
      year: delivery.arrivalYear, month: delivery.arrivalMonth,
    })).toBe(false);
  });

  it.each(['jupiter', 'saturn', 'uranus', 'neptune', 'europa', 'enceladus'] as const)(
    'hydrates a %s commission and rejects replay of its completed delivery',
    planetId => {
      const catalog = outpostCatalogs.find(item => item.planetId === planetId);
      const site = catalog?.sites[0];
      if (!catalog || !site) throw new Error(`Expected the ${planetId} research outpost POC site`);
      const transitYears = catalog.destination?.transitYears;
      if (transitYears === undefined) throw new Error(`Expected the ${planetId} POC transit contract`);
      game.updateMercuryResources(site.project.commissioning.mercuryCost);
      const request: PreparedResearchOutpostCommissionClaim = {
        kind: 'research_outpost_commission',
        funding: 'unfunded',
        projectId: `${planetId}-project`,
        outpostId: `${planetId}-outpost`,
        planetId,
        siteId: site.definition.id,
        claimedYear: game.gameYear(),
        name: site.displayName,
      };
      const availableBefore = game.mercuryResources();
      expect(game.startResearchOutpostCommission(request)).toBe(true);
      expect(game.mercuryResources()).toEqual({
        commonOre: availableBefore.commonOre - site.project.commissioning.mercuryCost.commonOre,
        rareMetals: availableBefore.rareMetals - site.project.commissioning.mercuryCost.rareMetals,
        polarVolatiles: availableBefore.polarVolatiles - site.project.commissioning.mercuryCost.polarVolatiles,
      });
      expect(game.mercuryBuildQueue()).toHaveLength(1);
      const funded = snapshot(game);
      expect(game.startResearchOutpostCommission(request)).toBe(false);
      expect(snapshot(game)).toEqual(funded);

      const delivery = {
        id: `${planetId}-outpost-delivery`,
        componentId: site.componentId,
        targetPlanet: planetId,
        launchedYear: request.claimedYear,
        launchedMonth: 0,
        arrivalYear: request.claimedYear + transitYears,
        arrivalMonth: 0,
        projectId: request.projectId,
        projectKind: 'research_outpost' as const,
      };
      game.addMercuryComponentDelivery(delivery);
      expect(game.completeResearchOutpostDelivery(delivery, {
        year: delivery.arrivalYear, month: delivery.arrivalMonth,
      })).toBe(true);
      const saved = game.serialise();
      game.reset();
      game.hydrate(saved);

      expect(getResearchOutpostWorldState(game.colonization(), planetId)
        .researchOutposts[request.outpostId]?.establishedYear).toBe(delivery.arrivalYear);
      expect(game.completeResearchOutpostDelivery(delivery, {
        year: delivery.arrivalYear, month: delivery.arrivalMonth,
      })).toBe(false);
      expect(getResearchOutpostWorldState(game.colonization(), planetId)
        .researchOutpostProjects[request.projectId]?.completedComponentIds).toEqual([site.componentId]);
    }
  );
});

function claim(): PreparedResearchOutpostCommissionClaim {
  return {
    kind: 'research_outpost_commission',
    funding: 'unfunded',
    projectId: 'arcadia-project',
    outpostId: 'arcadia-outpost',
    planetId: 'mars',
    siteId: marsSite.definition.id,
    claimedYear: TestBed.inject(GameStateService).gameYear(),
    name: 'Arcadia Research Outpost',
  };
}

function getMarsSite(): PreparedResearchOutpostSite {
  const site = outpostCatalogs.find(catalog => catalog.planetId === 'mars')?.sites[0];
  if (!site) throw new Error('Expected the Mars research outpost POC site');
  return site;
}

function snapshot(gameState: GameStateService): SerializedGameState {
  return { ...gameState.serialise(), saveTimestamp: 0 };
}

function dataFake(): DataService {
  const fake = {
    ...researchTestData,
    getAllPlanets: () => planetsJson as unknown as PlanetData[],
    getAllColonizationPlanets: () => planets,
    getColonizationShared: () => sharedJson as unknown as ColonizationSharedData,
    getColonizationContractDefinitions: () => preparedColonizationContracts,
    getColonizationPocGeography: () => ({ ...marsGeography, oceanHeightBands: {
      ...marsGeography.oceanHeightBands,
      [marsSite.definition.regionId]: unsafeMarsSite ? 4 : 6,
    } }),
    getMercuryComponent: (id: string): MercuryComponent | undefined =>
      getResearchOutpostMercuryComponent(id, outpostCatalogs),
  };
  return fake as unknown as DataService;
}
