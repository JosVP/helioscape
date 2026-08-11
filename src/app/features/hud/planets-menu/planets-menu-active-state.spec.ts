import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type {
  MoonData,
  PlanetData,
  PlanetId,
  PlanetState,
  PlanetUnlockState,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { describe, expect, it } from 'vitest';
import { PlanetsMenuRowsService } from './planets-menu-rows.service';

const moon: MoonData = {
  id: 'moon', displayName: 'Moon', nativeParentId: 'earth', nativeParentDisplayName: 'Earth',
  systemDesignation: 'SOL-C I', subtitle: 'Lunar satellite', description: 'Test moon.',
  meanDiameterKm: 3474, dimensionsKm: [3474, 3474, 3474], composition: 'Rock',
  isRelocatable: false, facilities: [], visual: {
    visualRadius: 0.1, orbitRadius: 1.35, orbitSpeed: 0.01, inclinationDegrees: 5,
    initialAngle: 0, color: '#cccccc', shape: 'sphere', axisScale: [1, 1, 1],
    nativeOrreryPosition: [0, 0, 0],
  },
};

describe('PlanetsMenuRowsService active moon system', () => {
  it('marks the selected moon and parent active while omitting Pluto', () => {
    const earthState = { id: 'earth', terraformingPhase: 0 } as PlanetState;
    const earthUnlock: PlanetUnlockState = {
      planetId: 'earth', status: 'unlocked', unlockedYear: 2033, firedFlags: [],
    };
    TestBed.configureTestingModule({ providers: [
      PlanetsMenuRowsService,
      { provide: GameStateService, useValue: {
        planets: signal({ earth: earthState }).asReadonly(),
        planetUnlocks: signal({ earth: earthUnlock }).asReadonly(),
      } },
      { provide: DataService, useValue: {
        getAllMoons: () => [moon], getPlanet: (id: PlanetId) => makePlanet(id),
      } },
      { provide: MoonSystemService, useValue: { getState: () => ({
        moonId: 'moon', parentId: 'earth', parentDisplayName: 'Earth',
        status: 'native_orbit', statusLabel: 'Native orbit of Earth',
      }) } },
    ] });

    const rows = TestBed.inject(PlanetsMenuRowsService).build('moon');
    expect(rows.find((row) => row.id === 'moon')?.isActive).toBe(true);
    expect(rows.find((row) => row.id === 'earth')?.isActive).toBe(true);
    expect(rows.some((row) => row.id === 'pluto')).toBe(false);
  });
});

function makePlanet(id: PlanetId): PlanetData {
  return {
    id, displayName: id, unlock: { type: 'start_unlocked' }, phases: [],
    initialState: {
      atmospherePressure: 0, temperatureCelsius: 0, terraformingPhase: 0, axisSpinSpeed: 1,
      axisRotationDirection: 'prograde', cloudOpacity: 0, cloudRotationSpeed: 0,
      atmosphereColor: '#000000', atmosphereDensity: 0,
    },
    visual: { baseColor: '#000000', layerTextures: {}, waterSpotUvs: [], greenSpotUvs: [] },
  };
}
