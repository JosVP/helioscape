// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MoonData, PlanetTerraformingState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import moonsJson from '../../../../public/data/moon.json';
import { MoonSystemService } from './moon-system.service';

const moons = moonsJson as unknown as MoonData[];
const terraforming = signal<Record<string, PlanetTerraformingState>>({});
const europaState = signal({
  missionAuthorised: false, impactYear: 0, impacted: false,
  lifeConfirmed: false, venusSolarDayResult: 0,
});

describe('MoonSystemService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    terraforming.set({});
    europaState.set({
      missionAuthorised: false, impactYear: 0, impacted: false,
      lifeConfirmed: false, venusSolarDayResult: 0,
    });
    TestBed.configureTestingModule({ providers: [
      MoonSystemService,
      { provide: DataService, useValue: {
        getMoonData: (id: string) => moons.find((moon) => moon.id === id),
      } },
      { provide: GameStateService, useValue: {
        terraforming: terraforming.asReadonly(), europaState: europaState.asReadonly(),
      } },
    ] });
  });

  it('moves a captured icy moon to its persisted destination orbit', () => {
    terraforming.set({ mars: {
      stateFlags: { capturedMoonId: 'ganymede' },
      crossPlanetFlagsSet: ['moon_captured_mars_orbit'],
    } as unknown as PlanetTerraformingState });
    expect(TestBed.inject(MoonSystemService).getState('ganymede')).toMatchObject({
      parentId: 'mars', status: 'relocated_orbit',
      statusLabel: 'Relocated to Mars orbit',
    });
  });

  it('marks Europa destroyed after the Venus impact', () => {
    europaState.update((state) => ({ ...state, impacted: true }));
    expect(TestBed.inject(MoonSystemService).getState('europa').status).toBe('destroyed');
  });
});
