import { TestBed } from '@angular/core/testing';
import { DataService } from './data.service';
import { GameStateService } from './game-state.service';
import { currentSaveFixture } from './save.spec-fixtures';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeTerraformingState } from '../systems/terraforming.service.spec-helpers';

describe('GameStateService Jovian export persistence', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [GameStateService, { provide: DataService, useValue: {} }],
    });
  });

  it('serialises and hydrates the exact export network state', () => {
    const gameState = TestBed.inject(GameStateService);
    const save = currentSaveFixture();
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 0 };
    save.terraforming['mars'] = makeTerraformingState({ controlledWater: {
      capPercent: 50, initialCoveragePercent: 0, initialVolumeKm3: 0, targetVolumeKm3: 1000,
    } });
    const initial = { ...gameState.serialise(), colonization: save.colonization,
      terraforming: save.terraforming, planets: save.planets };
    gameState.hydrate(initial);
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

  it('rejects activation without a cap or with all remaining capacity reserved', () => {
    const game = TestBed.inject(GameStateService);
    const save = currentSaveFixture();
    save.terraforming['mars'] = makeTerraformingState();
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 0 };
    game.hydrate(save);
    expect(game.activateJovianExportNetwork('ganymede', 'mars', 2040, 40)).toBe(false);
    expect(game.startControlledWater('mars', 50, 1000)).toBe(true);
    const current = game.terraforming()['mars'];
    game.initPlanetTerraforming('mars', { ...current, asteroidDeliveries: [{
      orderedYear: 2040, arrivalYear: 2060, waterVolume: 1000, mineralCost: 0,
    }] });
    expect(game.activateJovianExportNetwork('ganymede', 'mars', 2040, 40)).toBe(false);
    expect(game.jovianExportNetworks().ganymede.destination).toBeNull();
  });
});
