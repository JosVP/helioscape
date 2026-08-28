// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import type {
  MercuryQueueEntry, PlanetTerraformingState, TerraformingChoiceDefinition,
} from '@app/core/models';
import {
  createInitialJovianExportNetworks, JovianExportNetworkState, JovianExportSourceId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MercuryBuildService } from '../mercury-build.service';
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
  let exportNetworks: Record<JovianExportSourceId, JovianExportNetworkState>;

  beforeEach(() => {
    TestBed.resetTestingModule();
    completed = false;
    flags = new Set<string>();
    buildQueue = [];
    exportNetworks = createInitialJovianExportNetworks();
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
            jovianExportNetworks: () => exportNetworks,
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

  it('queues every missing component for an explicitly selected moon', () => {
    const service = TestBed.inject(TerraformingRequirementService);
    const exportChoice: TerraformingChoiceDefinition = {
      ...CHOICE,
      requiredInfrastructure: [
        { componentId: 'ice_extraction_complex', targetId: 'callisto' },
        { componentId: 'mass_driver', targetId: 'callisto' },
        { componentId: 'dyson_energy_relay', targetId: 'callisto' },
      ],
    };

    expect(service.ensureChoiceInfrastructure(exportChoice)).toBe(false);
    expect(queueComponent).toHaveBeenCalledTimes(3);
    expect(queueComponent).toHaveBeenNthCalledWith(1, 'ice_extraction_complex', 'callisto');
    expect(queueComponent).toHaveBeenNthCalledWith(2, 'mass_driver', 'callisto');
    expect(queueComponent).toHaveBeenNthCalledWith(3, 'dyson_energy_relay', 'callisto');
  });

  it('blocks assigning one export source to a second destination', () => {
    exportNetworks.ganymede = {
      ...exportNetworks.ganymede, destination: 'mars', activationYear: 2140, extractionRate: 40,
    };
    const service = TestBed.inject(TerraformingRequirementService);
    const choice: TerraformingChoiceDefinition = {
      ...CHOICE,
      jovianExportConfig: {
        source: 'ganymede', destination: 'venus', extractionRate: 40,
        requiredWaterTarget: 1000, safetyRating: 2, outputRating: 5,
      },
    };

    expect(service.getChoiceBlockers('mars', choice)).toContain(
      'ganymede export is already assigned to mars');
  });
});
