import { TestBed } from '@angular/core/testing';
import type { TerraformingChoiceDefinition } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { getExportBlocker } from './terraforming-export-eligibility';

const choice: TerraformingChoiceDefinition = {
  id: 'europa_export', name: 'Europa', description: '', cost: {}, durationModifier: 1,
  isIrreversible: false, jovianExportConfig: { source: 'europa', destination: 'mars',
    extractionRate: 40, requiredWaterTarget: 1000, safetyRating: 2, outputRating: 5 },
};

describe('water export eligibility', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('blocks new equipment when asteroid deliveries reserve the remaining capacity', () => {
    const state = TestBed.inject(GameStateService);
    const save = currentSaveFixture();
    save.terraforming['mars'] = makeTerraformingState({
      waterLevelKm3: 200,
      controlledWater: { capPercent: 50, initialCoveragePercent: 0, initialVolumeKm3: 0,
        targetVolumeKm3: 1000 },
      asteroidDeliveries: [{ orderedYear: 2040, arrivalYear: 2048, waterVolume: 800, mineralCost: 1 }],
    });
    state.hydrate(save);
    expect(getExportBlocker(state, 'mars', choice)).toBe(
      'All available water capacity is already filled or reserved');
    expect(getExportBlocker(state, 'venus', choice)).toBe('Export destination does not match this planet');
  });

  it('explains why exports cannot begin above the largest possible controlled cap', () => {
    const state = TestBed.inject(GameStateService);
    const save = currentSaveFixture();
    save.terraforming['mars'] = makeTerraformingState();
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 52 };
    state.hydrate(save);
    expect(getExportBlocker(state, 'mars', choice, { transitYears: 20, mineralCostPerUnit: 10,
      waterTargetKm3: 1000, waterCapKm3: 2700, boostSteps: [5], controlledCoverageCap: { min: 48, max: 52 } }))
      .toBe('Current ocean coverage leaves no room for controlled imports');
    expect(getExportBlocker(state, 'mars', choice, null))
      .toBe('Controlled water configuration is unavailable');
  });
});
