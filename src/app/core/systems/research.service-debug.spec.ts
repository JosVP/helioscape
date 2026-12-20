import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ResearchService } from './research.service';
import {
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
  makeTechNode,
  makeTechTreeFake,
  makeTrackDef,
} from './research.service.spec-helpers';
import { TechTreeService } from './tech-tree.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';

describe('ResearchService researchHubInstantResearch debug flag', () => {
  const researchHubInstantResearch = signal(false);

  function setup(useTechNode = false): {
    service: ResearchService;
    gameState: ReturnType<typeof makeGameStateFake>;
    techTree: ReturnType<typeof makeTechTreeFake>;
  } {
    const track = makeTrackDef();
    const techNode = makeTechNode();
    const gameState = makeGameStateFake({ completedTechs: ['prereq_tech'] });
    const data = makeDataFake(useTechNode ? [] : [track], useTechNode ? [techNode] : []);
    const eventBus = makeEventBusFake();
    const techTree = makeTechTreeFake();
    techTree.canUnlock.mockReturnValue(true);

    TestBed.configureTestingModule({
      providers: [
        ResearchService,
        { provide: DebugService, useValue: { researchHubInstantResearch: researchHubInstantResearch.asReadonly() } },
        { provide: DataService, useValue: data },
        { provide: GameStateService, useValue: gameState },
        { provide: EventBusService, useValue: eventBus },
        { provide: TechTreeService, useValue: techTree },
        NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
      ],
    });
    return {
      service: TestBed.inject(ResearchService),
      gameState,
      techTree,
    };
  }

  afterEach(() => {
    researchHubInstantResearch.set(false);
    TestBed.resetTestingModule();
  });

  it('keeps normal timed research when disabled', () => {
    const { service, gameState } = setup();

    service.startTrack('test_track', 'mars');

    expect(gameState.startResearch).toHaveBeenCalled();
    expect(gameState.completeResearch).not.toHaveBeenCalled();
  });

  it('completes a research track synchronously when enabled', () => {
    researchHubInstantResearch.set(true);
    const { service, gameState, techTree } = setup();

    service.startTrack('test_track', 'mars');

    expect(gameState.completeResearch).toHaveBeenCalledWith('test_track', 2033);
    expect(techTree.completeNodeResearch).toHaveBeenCalledWith('mars', 'test_track', 2033);
  });

  it('completes a tech-node research synchronously when enabled', () => {
    researchHubInstantResearch.set(true);
    const { service, gameState, techTree } = setup(true);

    service.startTechTrack('test_node', 'earth');

    expect(gameState.completeResearch).toHaveBeenCalledWith('test_node', 2033);
    expect(techTree.completeNodeResearch).toHaveBeenCalledWith('earth', 'test_node', 2033);
  });
});
