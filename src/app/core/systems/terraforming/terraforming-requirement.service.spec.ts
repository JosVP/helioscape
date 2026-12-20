// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import type {
  AlwaysAvailableOption, MercuryQueueEntry, PlanetTerraformingState, TerraformingChoiceDefinition,
} from '@app/core/models';
import {
  createInitialEuropaImpactMission, createInitialJovianExportNetworks, JovianExportNetworkState, JovianExportSourceId,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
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
    completedPhaseYears: {},
    stateFlags: {},
    dysonShadeInTransit: [],
    asteroidDeliveries: [],
    actionDeliveries: [],
    waterLevelKm3: 0, controlledWater: null,
  };
}

describe('TerraformingRequirementService', () => {
  const queueComponent = vi.fn(() => true);
  let completed = false;
  let flags = new Set<string>();
  let buildQueue: MercuryQueueEntry[] = [];
  let exportNetworks: Record<JovianExportSourceId, JovianExportNetworkState>;
  let venusChoices: string[] = [];
  let venusSolarDay = 117;
  let europaImpacted = false;

  beforeEach(() => {
    TestBed.resetTestingModule();
    completed = false;
    flags = new Set<string>();
    buildQueue = [];
    exportNetworks = createInitialJovianExportNetworks();
    venusChoices = [];
    venusSolarDay = 117;
    europaImpacted = false;
    queueComponent.mockClear();
    TestBed.configureTestingModule({
      providers: [
        TerraformingRequirementService,
        {
          provide: GameStateService,
          useValue: {
            colonization: () => currentSaveFixture().colonization,
            terraforming: () => ({
              mars: makeTerraformingState(),
              venus: {
                ...makeTerraformingState(),
                planetId: 'venus',
                venusOpeningDecision: 'wild',
                activeChoiceIds: venusChoices,
                completedPhaseIds: ['venus_phase_2_co2_removal'],
                completedPhaseYears: { venus_phase_2_co2_removal: 2033 },
              },
            }),
            planets: () => ({ venus: { solarDayEarthDays: venusSolarDay } }),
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
            europaState: () => ({ missionAuthorised: false, impacted: europaImpacted }),
            europaImpactMission: () => createInitialEuropaImpactMission(),
            jovianMoonMissions: () => ({
              ganymede: { status: 'native' },
              callisto: { status: 'native' },
            }),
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
          useValue: { collectAllCrossPlanetFlags: () => flags, getAsteroidWaterConfig: () => null },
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
    expect(service.ensureChoiceInfrastructure('mars', CHOICE)).toBe(false);
    expect(queueComponent).toHaveBeenCalledWith('mass_driver', 'venus');
    completed = true;
    expect(service.getChoiceBlockers('mars', CHOICE)).toEqual([]);
    expect(service.ensureChoiceInfrastructure('mars', CHOICE)).toBe(true);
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

    expect(service.ensureChoiceInfrastructure('mars', exportChoice)).toBe(false);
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

    expect(service.getChoiceBlockers('venus', choice)).toContain(
      'ganymede export is already assigned to mars');
  });

  it('waives new mirror hardware only when Venus can reuse its dedicated shade', () => {
    const service = TestBed.inject(TerraformingRequirementService);
    const option: AlwaysAvailableOption = {
      id: 'venus_aa_daynight_mirrors',
      name: 'Orbital Day/Night Regulator',
      description: 'Test',
      cost: {},
      prerequisitePhaseIds: ['venus_phase_2_co2_removal'],
      requiresUnspunVenus: true,
      requiredInfrastructure: [{
        componentId: 'venus_daynight_mirror',
        targetId: 'venus',
        waivedByChoiceIds: ['venus_p1_dedicated_mirror'],
      }],
      effect: 'venus_daynight_mirrors',
      isRepeatable: false,
      isReversible: true,
    };

    expect(service.getOptionBlockers('venus', option)).toContain(
      'Requires Mass Driver for venus (build and dispatch it from Mercury)'
    );
    expect(service.ensureOptionInfrastructure('venus', option)).toBe(false);
    expect(queueComponent).toHaveBeenCalledWith('venus_daynight_mirror', 'venus');

    venusChoices = ['venus_p1_dedicated_mirror'];
    expect(service.getOptionBlockers('venus', option)).toEqual([]);
    expect(service.ensureOptionInfrastructure('venus', option)).toBe(true);

    venusSolarDay = 8;
    expect(service.getOptionBlockers('venus', option)).toEqual([]);
    europaImpacted = true;
    expect(service.getOptionBlockers('venus', option)).toContain(
      'Available only before Venus is spun up by impact'
    );
  });
});
