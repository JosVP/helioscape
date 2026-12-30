import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { mockFetchFor } from '@app/core/services/data-service.spec-fetch';
import { DEBUG_MODE_AVAILABLE } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { globalCultureEventRequest } from '@app/core/models';
import { RESEARCH_SLOT } from '@app/core/services/game-state/research-state.selectors';
import { buildResearchArcPanelViews } from '@app/features/research-hub/research-arc-panel.presenter';
import { buildResearchHubEntries } from '@app/features/research-hub/research-hub-entries';
import { ResearchService } from './research.service';
import { TechTreeService } from './tech-tree.service';
import { BioPhaseProgressionService } from './bio-phase/bio-phase-progression.service';
import { TerraformingActionService } from './terraforming/terraforming-action.service';
import { TerraformingTransitService } from './terraforming/terraforming-transit.service';
import { makeTerraformingState } from './terraforming.service.spec-fixtures';
import planets from '../../../../public/data/planets.json';
import researchNodes from '../../../../public/data/research-tracks.json';
import researchLayout from '../../../../public/data/research-layout.json';
import researchArcs from '../../../../public/data/research-arcs.json';
import cultureEvents from '../../../../public/data/culture-events.json';
import bioPhases from '../../../../public/data/bio-phases.json';
import terraforming from '../../../../public/data/terraforming.json';

describe('live research world milestones', () => {
  let game: GameStateService;
  let tree: TechTreeService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: DEBUG_MODE_AVAILABLE, useValue: false }] });
    const data = TestBed.inject(DataService);
    mockFetchFor(data, {
      '/data/planets.json': planets,
      '/data/research-tracks.json': researchNodes,
      '/data/research-layout.json': researchLayout,
      '/data/research-arcs.json': researchArcs,
      '/data/culture-events.json': cultureEvents,
      '/data/bio-phases.json': bioPhases,
      '/data/terraforming.json': terraforming,
    });
    await data.loadAll();
    game = TestBed.inject(GameStateService);
    game.reset();
    game.setPaused(false);
    expect(game.commitMercuryOpeningMission(game.timelineRevision())).not.toBeNull();
    tree = TestBed.inject(TechTreeService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  it('records the actual paid carbonate start without spending the research slot', () => {
    const carbonate = 'venus_p2_carbonate_seeding';
    const phase = 'venus_phase_2_co2_removal';
    const id = 'venus_carbonate_processing_underway';
    const facts = () => tree.getWorldMilestoneYear(id);
    const tile = () => buildResearchHubEntries(TestBed.inject(DataService).getAllResearchNodes(),
      game.completedTechs(), game.activeResearch(), game.gameYear(), tree, game.mercuryMissionLaunched())
      .find(entry => entry.node.id === id);
    const tryCarbonate = () => TestBed.inject(TerraformingActionService).applyChoice('venus', phase, carbonate);
    const research = TestBed.inject(ResearchService);
    research.startTechTrack('earth_fusion_science', 'earth');
    expect(game.activeResearch()).toMatchObject([{ trackId: 'earth_fusion_science', slotId: RESEARCH_SLOT.id }]);
    game.initPlanetTerraforming('venus', makeTerraformingState({
      planetId: 'venus', currentPhaseId: phase, venusOpeningDecision: 'wild',
      activeChoiceIds: ['venus_p2_co2_tank_depot'],
    }));
    tryCarbonate();
    expect(facts()).toBeUndefined();
    expect(tile()).toMatchObject({ visibility: 'locked', milestoneYear: undefined });
    expect(tree.canUnlock('earth', 'earth_co2_drawdown')).toBe(false);

    game.updateMercuryResources({ commonOre: 0, rareMetals: 10, polarVolatiles: 0 });
    const year = game.gameYear();
    tryCarbonate();
    expect(game.mercuryResources().rareMetals).toBe(0);
    expect(facts()).toBe(year);
    expect(tile()).toMatchObject({ visibility: 'completed', milestoneYear: year });
    expect(tile()?.progressPercent).toBeUndefined();
    expect(tree.canUnlock('earth', 'earth_co2_drawdown')).toBe(true);
    expect(research.canStartTechTrack(id, 'venus')).toBe(false);
    game.unlockTech(id);
    expect(game.completedTechs()).not.toContain(id);
    expect(game.activeResearch()).toMatchObject([{ trackId: 'earth_fusion_science' }]);
    game.advanceYear();
    tryCarbonate();
    game.hydrate(structuredClone(game.serialise()));
    expect(facts()).toBe(year);
    game.reset();
    expect(facts()).toBeUndefined();
  });

  it('dates Mars water and bio findings at delivery and completion rather than forecasts', () => {
    const ocean = 'mars_ocean_confirmed';
    const coastal = 'mars_coastal_ecosystems_established';
    const phaseId = 'mars_phase_4_water';
    const year = game.gameYear();
    game.initPlanetTerraforming('mars', makeTerraformingState({
      currentPhaseId: phaseId, activeChoiceIds: ['mars_p4_asteroid_belt'],
      completedPhaseIds: ['mars_phase_1_warming', 'mars_phase_2_nitrogen', 'mars_phase_3_magnetic'],
      completedPhaseYears: {
        mars_phase_1_warming: year - 80, mars_phase_2_nitrogen: year - 50, mars_phase_3_magnetic: year - 25,
      },
      controlledWater: { capPercent: 50, initialCoveragePercent: 0, initialVolumeKm3: 0, targetVolumeKm3: 1000 },
      asteroidDeliveries: [{ orderedYear: year - 8, arrivalYear: year, mineralCost: 50000, waterVolume: 1000 }],
    }));
    game.updatePlanetEnvironment('mars', { waterCoveragePercent: 20 });
    expect(tree.getWorldMilestoneYear(ocean)).toBeUndefined();
    const transit = TestBed.inject(TerraformingTransitService);
    transit.processInTransitOrders('mars', year);
    expect(tree.getWorldMilestoneYear(ocean)).toBe(year);
    expect(game.terraforming()['mars'].currentPhaseId).toBe('mars_phase_bio');

    const bio = TestBed.inject(BioPhaseProgressionService);
    const initial = bio.createInitialPlanetState('mars');
    game.setBioPhases({ mars: { ...initial, phases: initial.phases.map((phase, index) =>
      index === 1 || index === 2 ? {
        ...phase, status: 'running', actionsTaken: [bioPhases.mars[index].actions[0]],
        durationYears: index, startedYear: year,
      } : phase) } });
    expect(tree.canUnlock('earth', 'earth_soil_restoration')).toBe(false);
    expect(tree.getWorldMilestoneYear(coastal)).toBeUndefined();
    bio.processYear(year + 1);
    expect(tree.canUnlock('earth', 'earth_soil_restoration')).toBe(true);
    expect(tree.getWorldMilestoneYear(coastal)).toBeUndefined();
    game.advanceYear();
    game.advanceYear();
    bio.processYear(year + 2);
    game.hydrate(structuredClone(game.serialise()));
    expect(game.completedTechs()).toEqual(['mars_early_biosphere']);
    expect(game.activeResearch()).toEqual([]);
    const coastalYear = tree.getWorldMilestoneYear(coastal);
    expect(coastalYear).toBe(year + 2);
    if (coastalYear === undefined) throw new Error('Expected coastal milestone');
    const arcs = buildResearchArcPanelViews({
      arcs: TestBed.inject(DataService).getAllResearchArcs(),
      completedTechs: game.completedTechs(), arcLog: game.arcLog(),
      milestoneYears: new Map([[ocean, year], [coastal, coastalYear]]),
    });
    expect(arcs[0]?.findings.map(finding => [finding.findingId, finding.year])).toEqual([
      ['mars_ocean_context', year], ['mars_bio_context', year + 2],
    ]);
    expect(game.arcLog()).toEqual({});
  });

  it('rejects retired, automatic and mismatched research references before mutating a save', () => {
    const save = game.serialise();
    const fork = { planetId: 'earth', techId: 'earth_automated_food_systems', forkId: 'food_systems_fork' };
    game.hydrate({ ...save, pendingFork: fork });
    const valid = { ...game.serialise(), saveTimestamp: 0 };
    for (const invalid of [
      { completedTechs: ['earth_advanced_renewables'] },
      { completedTechs: ['mars_early_biosphere'] },
      { completedTechs: ['mars_ocean_confirmed'] },
      { pendingFork: { ...fork, forkId: 'removed_choice' } },
      { activeResearch: [{ trackId: 'earth_fusion_science', planetId: 'mars', isPaused: false,
        startYear: save.gameYear, elapsedBeforeStart: 0, slotId: RESEARCH_SLOT.id }] },
      { arcLog: { hunt_for_life: [{ arcId: 'hunt_for_life', findingId: 'mars_ocean_context',
        year: save.gameYear, title: 'Guessed ocean', summary: 'node:mars_ocean_confirmed' }] } },
    ]) {
      expect(() => game.hydrate({ ...valid, ...invalid })).toThrow('invalid research state');
      expect({ ...game.serialise(), saveTimestamp: 0 }).toEqual(valid);
    }
  });

  it.each([
    ['rewild_freed_land', 'ce_food_fork_naturalist', 1, 0],
    ['develop_freed_land', 'ce_food_fork_architect', 0, 1],
  ] as const)('resolves the saved food research choice %s without locking shared studies',
    (choiceId, eventId, naturalists, architects) => {
      const id = 'earth_automated_food_systems';
      const research = TestBed.inject(ResearchService);
      const events = vi.spyOn(TestBed.inject(EventBusService).cultureEventRequested$, 'next');
      const startYear = game.gameYear();
      research.startTechTrack(id, 'earth');
      for (let i = 0; i < 24; i++) game.advanceYear();
      research.processYear(game.gameYear());
      expect(game.pendingFork()).toBeNull();
      expect(game.activeResearch()).toHaveLength(1);

      game.advanceYear();
      research.processYear(game.gameYear());
      const save = structuredClone(game.serialise());
      expect(save.completedResearchYears[id]).toBe(startYear + 25);
      expect(save.activeResearch).toEqual([]);
      expect(save.pendingFork).toEqual({ planetId: 'earth', techId: id, forkId: 'food_systems_fork' });
      game.reset();
      game.hydrate(save);
      tree.completeForkChoice('earth', id, choiceId);
      tree.completeForkChoice('earth', id, choiceId);
      expect(game.pendingFork()).toBeNull();
      expect([game.naturalistCount(), game.architectCount()]).toEqual([naturalists, architects]);
      expect(events).toHaveBeenCalledExactlyOnceWith({ ...globalCultureEventRequest(eventId), queuedAtYear: startYear + 25 });
      expect(research.canStartTechTrack('earth_fusion_science', 'earth')).toBe(true);
      expect(research.canStartTechTrack('moon_closed_loop_life_support', 'moon')).toBe(true);
    });
});
