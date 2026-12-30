import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResearchNode } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { mockFetchFor } from '@app/core/services/data-service.spec-fetch';
import { DEBUG_MODE_AVAILABLE } from '@app/core/services/debug.service';
import { ResearchService } from './research.service';
import { ResearchArcService } from './research-arc.service';
import { TechTreeService } from './tech-tree.service';
import nodes from '../../../../public/data/research-tracks.json';
import layout from '../../../../public/data/research-layout.json';
import arcs from '../../../../public/data/research-arcs.json';
import events from '../../../../public/data/culture-events.json';
import terraforming from '../../../../public/data/terraforming.json';
import planets from '../../../../public/data/planets.json';

describe('Earth and ongoing science research', () => {
  let game: GameStateService;
  let data: DataService;
  let research: ResearchService;
  let tree: TechTreeService;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [{ provide: DEBUG_MODE_AVAILABLE, useValue: false }] });
    data = TestBed.inject(DataService);
    mockFetchFor(data, { '/data/planets.json': planets, '/data/research-tracks.json': nodes, '/data/research-layout.json': layout,
      '/data/research-arcs.json': arcs, '/data/culture-events.json': events, '/data/terraforming.json': terraforming });
    await data.loadAll();
    game = TestBed.inject(GameStateService);
    game.reset();
    game.setPaused(false);
    expect(game.commitMercuryOpeningMission(game.timelineRevision())).not.toBeNull();
    tree = TestBed.inject(TechTreeService);
    research = TestBed.inject(ResearchService);
    TestBed.inject(ResearchArcService);
  });

  afterEach(() => { vi.unstubAllGlobals(); TestBed.resetTestingModule(); });

  function finish(id: string, catchUpYears = 0): number {
    const node = data.getResearchNode(id);
    if (!node || node.automaticMilestone || node.openingAction) throw new Error(`Missing timed node ${id}`);
    const due = game.gameYear() + node.durationYears;
    research.startTechTrack(id, node.planet);
    expect(game.activeResearch()).toMatchObject([{ trackId: id }]);
    game.hydrate({ ...game.serialise(), gameYear: due + catchUpYears });
    research.processYear(game.gameYear());
    TestBed.flushEffects();
    expect(game.completedResearchYears()[id]).toBe(due);
    return due;
  }

  it('requires a real forty-year Hadal programme after Fusion and persists its finding once at the due year', () => {
    expect(research.canStartTechTrack('earth_hadal_exploration', 'earth')).toBe(false);
    finish('earth_fusion_science');
    expect(game.arcLog()['deep_ocean_exploration']).toBeUndefined();
    expect(game.arcLog()['understanding_the_universe']).toBeUndefined();
    const start = game.gameYear();
    const due = finish('earth_hadal_exploration', 5);
    expect(due - start).toBe(40);
    expect(game.arcLog()['deep_ocean_exploration']).toMatchObject([
      { findingId: 'earth_hadal_baseline', year: due },
    ]);
    expect(game.cultureEventQueue().filter(event => event.eventId === 'ce_earth_hadal_survey'))
      .toMatchObject([{ queuedAtYear: due }]);
    const saved = game.serialise();
    game.reset();
    game.hydrate(saved);
    TestBed.flushEffects();
    TestBed.inject(EventBusService).researchCompleted$.next('earth_hadal_exploration');
    expect(game.arcLog()['deep_ocean_exploration']).toHaveLength(1);
    expect(game.cultureEventQueue().filter(event => event.eventId === 'ce_earth_hadal_survey')).toHaveLength(1);
  });

  it.each(['rewild_freed_land', 'develop_freed_land'])(
    'keeps recovery endpoints independent of unread events and the %s land-use choice', choice => {
      finish('earth_automated_food_systems');
      tree.completeForkChoice('earth', 'earth_automated_food_systems', choice);
      const identity = [game.naturalistCount(), game.architectCount()];
      const due = finish('earth_ocean_cleanup', 5);
      const outcomes = (): ResearchNode[] => data.getResearchNodesForPlanet('earth')
        .filter(node => node.earthOutcome && game.completedTechs().includes(node.id));
      expect(outcomes().map(node => node.earthOutcome?.title)).toContain('Clean Shorelines');
      expect(game.cultureEventHistory()).toEqual([]);
      expect(game.cultureEventQueue().filter(event => event.eventId === 'ce_earth_ocean_cleanup'))
        .toMatchObject([{ queuedAtYear: due }]);
      expect([game.naturalistCount(), game.architectCount()]).toEqual(identity);
      const saved = game.serialise();
      game.reset();
      game.hydrate(saved);
      TestBed.flushEffects();
      expect(outcomes().map(node => node.earthOutcome?.title)).toContain('Clean Shorelines');
      expect(game.completedTechs()).toContain('earth_automated_food_systems');
      expect([game.naturalistCount(), game.architectCount()]).toEqual(identity);
    });
});
