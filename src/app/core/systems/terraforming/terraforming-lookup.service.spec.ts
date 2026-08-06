import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { TerraformingPlanetData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { TerraformingLookupService } from './terraforming-lookup.service';

describe('TerraformingLookupService', () => {
  const activeChoiceIds = signal<string[]>(['venus_p1_dedicated_mirror']);
  const planetData = {
    phases: [{
      choices: [
        { id: 'venus_p1_dedicated_mirror' },
        {
          id: 'venus_p1_dyson_redeploy',
          dysonShadeConfig: {
            coolingTargetPercent: 30,
            transitYears: 5,
            costPerUnit: { dysonPercent: 1 },
            boostSteps: [5, 10, 20],
          },
        },
      ],
    }],
  } as unknown as TerraformingPlanetData;

  beforeEach(() => {
    activeChoiceIds.set(['venus_p1_dedicated_mirror']);
    TestBed.configureTestingModule({
      providers: [
        TerraformingLookupService,
        { provide: DataService, useValue: { getTerraformingPlanet: () => planetData } },
        {
          provide: GameStateService,
          useValue: {
            terraforming: () => ({ venus: { activeChoiceIds: activeChoiceIds() } }),
          },
        },
      ],
    });
  });

  it('does not expose Dyson shade allocation after choosing the cooling mirror', () => {
    expect(TestBed.inject(TerraformingLookupService).getDysonShadeConfig('venus')).toBeNull();
  });

  it('exposes Dyson shade allocation after choosing panel redeployment', () => {
    activeChoiceIds.set(['venus_p1_dyson_redeploy']);
    expect(TestBed.inject(TerraformingLookupService).getDysonShadeConfig('venus')).not.toBeNull();
  });
});
