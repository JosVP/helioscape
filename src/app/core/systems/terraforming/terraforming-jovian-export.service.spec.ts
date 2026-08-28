// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import type { TerraformingChoiceDefinition, TerraformingPhase } from '@app/core/models';
import { createInitialJovianExportNetworks } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TerraformingJovianExportService } from './terraforming-jovian-export.service';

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
  const applyDelivery = vi.fn();
  const progress = vi.fn();
  const networks = createInitialJovianExportNetworks();

  beforeEach(() => {
    TestBed.resetTestingModule();
    Object.assign(networks, createInitialJovianExportNetworks());
    activate.mockClear();
    applyDelivery.mockClear();
    progress.mockClear();
    TestBed.configureTestingModule({ providers: [
      TerraformingJovianExportService,
      { provide: DataService, useValue: {
        getTerraformingPlanet: () => ({ phases: [{ choices: [CHOICE] } as TerraformingPhase] }),
      } },
      { provide: GameStateService, useValue: {
        jovianExportNetworks: () => networks,
        activateJovianExportNetwork: activate,
        applyJovianExportDelivery: applyDelivery,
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
});
