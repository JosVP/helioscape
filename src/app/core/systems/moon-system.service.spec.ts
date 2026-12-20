// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MoonData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import moonsJson from '../../../../public/data/moon.json';
import { MoonSystemService } from './moon-system.service';

const moons = moonsJson as unknown as MoonData[];
const europaState = signal({
  missionAuthorised: false, impactYear: 0, impacted: false,
  lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0,
});

describe('MoonSystemService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    europaState.set({
      missionAuthorised: false, impactYear: 0, impacted: false,
      lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0,
    });
    TestBed.configureTestingModule({ providers: [
      MoonSystemService,
      { provide: DataService, useValue: {
        getMoonData: (id: string) => moons.find((moon) => moon.id === id),
      } },
      { provide: GameStateService, useValue: {
        europaImpactMission: () => ({
          moonId: 'europa', status: 'native', destinationPlanetId: null,
          departureYear: null, arrivalYear: null,
        }),
        europaState: europaState.asReadonly(),
      } },
    ] });
  });

  it('keeps Ganymede and Callisto in native Jupiter orbit', () => {
    const service = TestBed.inject(MoonSystemService);
    expect(service.getState('ganymede')).toMatchObject({ parentId: 'jupiter', status: 'native_orbit' });
    expect(service.getState('callisto')).toMatchObject({ parentId: 'jupiter', status: 'native_orbit' });
  });

  it('marks Europa destroyed after the Venus impact', () => {
    europaState.update((state) => ({ ...state, impacted: true }));
    expect(TestBed.inject(MoonSystemService).getState('europa').status).toBe('destroyed');
  });
});
