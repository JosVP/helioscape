import { TestBed } from '@angular/core/testing';
import { DataService } from './data.service';
import { GameStateService } from './game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';

describe('GameStateService Jovian export persistence', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [GameStateService, { provide: DataService, useValue: {} }],
    });
  });

  it('serialises and hydrates the exact export network state', () => {
    const gameState = TestBed.inject(GameStateService);
    const initial = gameState.serialise();
    gameState.activateJovianExportNetwork('ganymede', 'mars', 2140, 40);
    gameState.progressJovianExportNetwork('ganymede', 320, 0.32);
    gameState.activateVenusNitrogenExport(2144);
    const saved = gameState.serialise();

    gameState.hydrate(initial);
    expect(gameState.jovianExportNetworks().ganymede.destination).toBeNull();
    gameState.hydrate(saved);

    expect(gameState.jovianExportNetworks()).toEqual(saved.jovianExportNetworks);
    expect(gameState.venusNitrogenExportActivationYear()).toBe(2144);
    expect(gameState.jovianExportNetworks().ganymede).toEqual({
      source: 'ganymede', destination: 'mars', activationYear: 2140,
      extractionRate: 40, deliveredWater: 320, deliveryProgress: 0.32,
    });
  });
});
