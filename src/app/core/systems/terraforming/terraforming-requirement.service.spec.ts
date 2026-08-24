import { TestBed } from '@angular/core/testing';
import type {
  MercuryQueueEntry, PlanetTerraformingState, TerraformingChoiceDefinition,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MercuryBuildService } from '../mercury-build.service';
import { createInitialJovianMoonMissions } from '@app/core/models/jovian-moon-state.model';
import { completedInfrastructureFlag } from './terraforming-infrastructure';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';

const CHOICE: TerraformingChoiceDefinition = {
  id: 'mars_test_import',
  name: 'Test import',
  description: 'Test',
  cost: {},
  durationModifier: 1,
  isIrreversible: false,
  prerequisiteCrossFlags: ['export_ready'],
  requiredInfrastructure: [{ componentId: 'mass_driver', targetId: 'venus' }],
};

function makeTerraformingState(): PlanetTerraformingState {
  return {
    planetId: 'mars',
    currentPhaseId: 'mars_phase_2_nitrogen',
    phaseStartYear: 2033,
    effectivePhaseDuration: 20,
    activeChoiceIds: [],
    activeBoostIds: [],
    activeAlwaysAvailableIds: [],
    venusOpeningDecision: null,
    sliderValues: {},
    pendingPhaseEvent: null,
    firedPhaseEventIds: [],
    crossPlanetFlagsSet: [],
    completedPhaseIds: [],
    stateFlags: {},
    dysonShadeInTransit: [],
    asteroidDeliveries: [],
    actionDeliveries: [],
    waterLevelKm3: 0,
  };
}

describe('TerraformingRequirementService', () => {
  const queueComponent = vi.fn(() => true);
  let completed = false;
  let flags = new Set<string>();
  let buildQueue: MercuryQueueEntry[] = [];

  beforeEach(() => {
    TestBed.resetTestingModule();
    completed = false;
    flags = new Set<string>();
    buildQueue = [];
    queueComponent.mockClear();
    TestBed.configureTestingModule({
      providers: [
        TerraformingRequirementService,
        {
          provide: GameStateService,
          useValue: {
            terraforming: () => ({ mars: makeTerraformingState() }),
            gameYear: () => 2040,
            earthFlags: () => completed
              ? { [completedInfrastructureFlag('venus', 'mass_driver')]: true }
              : {},
            mercuryBuildQueue: () => buildQueue,
            jovianMoonMissions: () => createInitialJovianMoonMissions(),
            mercuryAvailableResources: () => ({
              commonOre: 100,
              rareMetals: 100,
              polarVolatiles: 100,
            }),
            europaState: () => ({ missionAuthorised: false }),
          },
        },
        {
          provide: DataService,
          useValue: {
            getMercuryComponent: () => ({
              displayName: 'Mass Driver',
              cost: { commonOre: 10, rareMetals: 10, polarVolatiles: 0 },
            }),
          },
        },
        {
          provide: TerraformingLookupService,
          useValue: { collectAllCrossPlanetFlags: () => flags },
        },
        {
          provide: MercuryBuildService,
          useValue: {
            countQueuedAndBuilt: () => 0,
            queueComponent,
          },
        },
      ],
    });
  });

  it('reports missing action flags and destination infrastructure', () => {
    const service = TestBed.inject(TerraformingRequirementService);
    expect(service.getChoiceBlockers('mars', CHOICE)).toEqual([
      'Required action flag not set: export_ready',
      'Requires Mass Driver for venus (build and dispatch it from Mercury)',
    ]);
  });

  it('queues infrastructure, then clears blockers only after build completion', () => {
    const service = TestBed.inject(TerraformingRequirementService);
    flags.add('export_ready');
    expect(service.ensureChoiceInfrastructure(CHOICE)).toBe(false);
    expect(queueComponent).toHaveBeenCalledWith('mass_driver', 'venus');
    completed = true;
    expect(service.getChoiceBlockers('mars', CHOICE)).toEqual([]);
    expect(service.ensureChoiceInfrastructure(CHOICE)).toBe(true);
  });

  it('uses the icy moon where relocation infrastructure has started', () => {
    buildQueue = [{
      componentId: 'mass_driver',
      targetPlanet: 'callisto',
      progressYears: 1,
      totalYears: 6,
    }];
    const service = TestBed.inject(TerraformingRequirementService);
    expect(service.findAvailableIcyMoon([
      'mass_driver', 'dyson_energy_relay', 'moon_relocation_fleet',
    ])).toBe('callisto');
  });
});
