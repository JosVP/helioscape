import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { mockFetchFor } from '@app/core/services/data-service.spec-fetch';
import { DEBUG_MODE_AVAILABLE } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { prerequisitesFor } from '@app/features/research-hub/research-hub-details.presenter';
import { TOTAL_PANELS_FOR_FULL_COVERAGE } from './dyson.config';
import { MercuryUpgradeService } from './mercury-upgrade.service';
import { ResearchService } from './research.service';
import { TechTreeService } from './tech-tree.service';
import planets from '../../../../public/data/planets.json';
import researchNodes from '../../../../public/data/research-tracks.json';
import researchLayout from '../../../../public/data/research-layout.json';
import researchArcs from '../../../../public/data/research-arcs.json';
import cultureEvents from '../../../../public/data/culture-events.json';
import mercuryBuildings from '../../../../public/data/mercury-buildings.json';
import mercuryUpgrades from '../../../../public/data/mercury-upgrades.json';
import terraforming from '../../../../public/data/terraforming.json';

const researchId = 'overdrive';
const factoryId = 'factory-1';
const thresholdPanels = TOTAL_PANELS_FOR_FULL_COVERAGE / 5;

describe('Mercury Overdrive from research to paid installation', () => {
  let data: DataService;
  let game: GameStateService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: DEBUG_MODE_AVAILABLE, useValue: false }] });
    data = TestBed.inject(DataService);
    mockFetchFor(data, {
      '/data/planets.json': planets,
      '/data/research-tracks.json': researchNodes,
      '/data/research-layout.json': researchLayout,
      '/data/research-arcs.json': researchArcs,
      '/data/culture-events.json': cultureEvents,
      '/data/mercury-buildings.json': mercuryBuildings,
      '/data/mercury-upgrades.json': mercuryUpgrades,
      '/data/terraforming.json': terraforming,
    });
    await data.loadAll();
    game = TestBed.inject(GameStateService);
    game.reset();
    game.setPaused(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  function launchAndPlaceFactory(): void {
    expect(game.commitMercuryOpeningMission(game.timelineRevision())).not.toBeNull();
    expect(game.placeMercuryBuilding({
      id: factoryId, buildingId: 'factory', col: 0, row: 0,
      status: 'operational', buildProgressYears: 1, totalBuildYears: 1,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    }, true)).toBe(true);
    game.updateMercuryResources({ commonOre: 60, rareMetals: 30 });
  }

  it('rejects upgrade data that still gates Tier 1 on a Dyson milestone', async () => {
    mockFetchFor(data, {
      '/data/mercury-upgrades.json': {
        ...mercuryUpgrades,
        overdrive: { tiers: mercuryUpgrades.overdrive.tiers.map(tier => tier.tier === 1 ? {
          ...tier, coveragePercent: 25, coverageMilestoneId: 'dyson_25_percent',
        } : tier) },
      },
    });
    await expect(data.loadAll()).rejects.toThrow('Invalid Mercury upgrade catalogue');
  });

  it('uses the same exact live coverage gate for the Hub and research admission', () => {
    const tree = TestBed.inject(TechTreeService);
    const research = TestBed.inject(ResearchService);
    const node = data.getResearchNode(researchId);
    if (!node) throw new Error('Missing authored Overdrive research');
    const nodesById = new Map(data.getAllResearchNodes().map(item => [item.id, item]));
    const details = () => prerequisitesFor(node, nodesById, tree.getResearchGateChecks(node));
    const canStart = () => research.canStartTechTrack(researchId, 'mercury');

    game.setDysonState(thresholdPanels, 0, 0, 0);
    expect(canStart()).toBe(false);
    expect(details()).toMatchObject([
      { label: 'Launch Mercury Mission', met: false },
      { label: 'Reach 20% Dyson coverage', met: true },
    ]);

    launchAndPlaceFactory();
    game.completeMilestone('dyson_15_percent');
    game.setDysonState(thresholdPanels - 1, 25, 0, 0);
    research.startTechTrack(researchId, 'mercury');
    expect(game.activeResearch()).toEqual([]);
    expect(canStart()).toBe(false);
    expect(details()).toMatchObject([{ met: true }, { label: 'Reach 20% Dyson coverage', met: false }]);

    game.setDysonState(thresholdPanels, 0, 0, 0);
    expect(canStart()).toBe(true);
    expect(details()).toMatchObject([{ met: true }, { label: 'Reach 20% Dyson coverage', met: true }]);
  });

  it('requires 25 research years and charges each tier once, using the saved 50% milestone', () => {
    launchAndPlaceFactory();
    game.setDysonState(thresholdPanels, 0, 0, 0);
    const research = TestBed.inject(ResearchService);
    const upgrades = TestBed.inject(MercuryUpgradeService);
    const startYear = game.gameYear();
    research.startTechTrack(researchId, 'mercury');
    for (let i = 0; i < 24; i++) game.advanceYear();
    research.processYear(game.gameYear());
    expect(upgrades.evaluateBuildingOverdrivePurchase(factoryId)).toMatchObject({ reason: 'research_required' });
    expect(upgrades.purchaseBuildingOverdrive(factoryId, 1)).toBe(false);

    game.advanceYear();
    research.processYear(game.gameYear());
    expect(game.completedResearchYears()[researchId]).toBe(startYear + 25);
    expect(game.mercuryBuildingOverdriveTiers()).toEqual({});
    expect(game.mercuryFabricationSpeedMultiplier()).toBe(1);
    expect(game.mercuryResources()).toEqual({ commonOre: 60, rareMetals: 30, polarVolatiles: 0 });
    expect(game.completedMilestones()).not.toContain('dyson_25_percent');
    expect(upgrades.purchaseBuildingOverdrive(factoryId, 1)).toBe(true);
    expect(game.mercuryFabricationSpeedMultiplier()).toBe(1.25);
    expect(game.mercuryResources()).toEqual({ commonOre: 40, rareMetals: 20, polarVolatiles: 0 });

    game.setDysonState(TOTAL_PANELS_FOR_FULL_COVERAGE / 2, 0, 0, 0);
    expect(game.dysonCoveragePercent()).toBe(50);
    expect(upgrades.purchaseBuildingOverdrive(factoryId, 2)).toBe(false);
    game.completeMilestone('dyson_50_percent');
    game.setDysonState(thresholdPanels, 0, 0, 0);
    game.hydrate(structuredClone(game.serialise()));
    expect(game.mercuryBuildingOverdriveTiers()).toEqual({ [factoryId]: 1 });
    expect(upgrades.purchaseBuildingOverdrive(factoryId, 1)).toBe(false);
    expect(upgrades.evaluateBuildingOverdrivePurchase(factoryId)).toMatchObject({
      status: 'ready', tier: { tier: 2, cost: { commonOre: 40, rareMetals: 20, polarVolatiles: 0 } },
    });
    expect(upgrades.purchaseBuildingOverdrive(factoryId, 2)).toBe(true);
    expect(game.mercuryFabricationSpeedMultiplier()).toBe(1.5);
    expect(game.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  });
});
