// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { marsColonization, venusColonization } from '@app/core/testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';

const definitions = [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[];

describe('Mercury destination persistence', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        GameStateService,
        { provide: DataService, useValue: {
          getAllPlanets: () => [], getAllColonizationPlanets: () => definitions,
          getColonizationShared: () => ({ developmentStages: [] }),
        } },
      ],
    });
  });

  it('starts blank and survives serialise/hydrate', () => {
    const gameState = TestBed.inject(GameStateService);
    gameState.reset();
    expect(gameState.mercurySelectedDestination()).toBeNull();

    gameState.setMercurySelectedDestination('titan');
    const saved = gameState.serialise();
    gameState.reset();
    expect(gameState.mercurySelectedDestination()).toBeNull();

    gameState.hydrate(saved);
    expect(gameState.mercurySelectedDestination()).toBe('titan');
  });
});
