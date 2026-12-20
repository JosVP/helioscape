// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import type { ColonizationState, TerraformingChoiceDefinition, TerraformingPhase } from '@app/core/models';
import { createInitialJovianExportNetworks } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TerraformingJovianExportService } from './terraforming-jovian-export.service';
import marsGeography from '../../../../../public/data/ai/colonization/poc-geography/mars.json';

const CHOICE = {
  id: 'mars_p4_ganymede_export', name: 'Ganymede Export', description: '', cost: {},
  durationModifier: 0.8, isIrreversible: false,
  jovianExportConfig: {
    source: 'ganymede', destination: 'mars', extractionRate: 40,
    requiredWaterTarget: 1000, safetyRating: 2, outputRating: 5,
  },
} satisfies TerraformingChoiceDefinition;

describe('TerraformingJovianExportService', () => {
  const activate = vi.fn();
  const applyDelivery = vi.fn(() => true);
  const progress = vi.fn();
  const networks = createInitialJovianExportNetworks();
  const pending: { orderedYear: number; arrivalYear: number; waterVolume: number; mineralCost: number }[] = [];
  let colony: ColonizationState;

  beforeEach(() => {
    TestBed.resetTestingModule();
    Object.assign(networks, createInitialJovianExportNetworks());
    activate.mockClear();
    applyDelivery.mockClear();
    progress.mockClear();
    pending.length = 0;
    colony = currentSaveFixture().colonization;
    TestBed.configureTestingModule({ providers: [
      TerraformingJovianExportService,
      { provide: DataService, useValue: {
        getTerraformingPlanet: () => ({ phases: [{ choices: [CHOICE] } as TerraformingPhase] }),
        getColonizationPocGeography: () => marsGeography,
      } },
      { provide: GameStateService, useValue: {
        jovianExportNetworks: () => networks,
        colonization: () => colony,
        terraforming: () => ({ mars: { waterLevelKm3: 80, asteroidDeliveries: pending,
          controlledWater: { capPercent: 50, initialCoveragePercent: 8,
            initialVolumeKm3: 0, targetVolumeKm3: 1000 } } }),
        activateJovianExportNetwork: activate,
        deliverControlledWater: applyDelivery,
        progressJovianExportNetwork: progress,
      } },
    ] });
  });

  it('activates the authored network values', () => {
    TestBed.inject(TerraformingJovianExportService).activate(CHOICE, 2140);
    expect(activate).toHaveBeenCalledWith('ganymede', 'mars', 2140, 40);
  });

  it('derives delivery from year, persists progress, and caps at the target', () => {
    networks.ganymede = {
      ...networks.ganymede, destination: 'mars', activationYear: 2140, extractionRate: 40,
      deliveredWater: 80, deliveryProgress: 0.08,
    };
    const service = TestBed.inject(TerraformingJovianExportService);

    service.processYear(2170);
    expect(applyDelivery).toHaveBeenCalledWith('mars', 920);
    expect(progress).toHaveBeenCalledWith('ganymede', 1000, 1);

    networks.ganymede = { ...networks.ganymede, deliveredWater: 1000, deliveryProgress: 1 };
    service.processYear(2170);
    expect(applyDelivery).toHaveBeenCalledTimes(1);
  });

  it('leaves room for in-transit asteroids instead of spending their reserved capacity', () => {
    pending.push({ orderedYear: 2140, arrivalYear: 2180, waterVolume: 900, mineralCost: 1 });
    networks.ganymede = { ...networks.ganymede, destination: 'mars', activationYear: 2140,
      extractionRate: 40, deliveredWater: 80, deliveryProgress: 0.08 };
    TestBed.inject(TerraformingJovianExportService).processYear(2170);
    expect(applyDelivery).toHaveBeenCalledExactlyOnceWith('mars', 20);
    expect(progress).toHaveBeenCalledExactlyOnceWith('ganymede', 100, 0.1);
  });

  it('pauses exports at unsafe sites and resumes catch-up when the blocker clears', () => {
    networks.ganymede = { ...networks.ganymede, destination: 'mars', activationYear: 2140,
      extractionRate: 40, deliveredWater: 80, deliveryProgress: 0.08 };
    colony = { ...colony, mars: { ...colony.mars, settlements: { unsafe: {
      kind: 'ordinary', id: 'unsafe', name: 'Unsafe', planetId: 'mars', regionId: 'mars_hellas',
      environment: 'surface', population: 100, primaryFocus: 'city', foundedYear: 2140,
      secondaryFocus: null, progress: { naturalGrowth: 0, production: { food: 0, minerals: 0, components: 0 } },
    } } } };
    const service = TestBed.inject(TerraformingJovianExportService);
    service.processYear(2170);
    expect(applyDelivery).not.toHaveBeenCalled();
    expect(progress).not.toHaveBeenCalled();

    colony = { ...colony, mars: { ...colony.mars, settlements: {} } };
    service.processYear(2170);
    expect(applyDelivery).toHaveBeenCalledExactlyOnceWith('mars', 920);
    expect(progress).toHaveBeenCalledExactlyOnceWith('ganymede', 1000, 1);
  });
});
