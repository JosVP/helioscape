import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { makeTerraformingState } from '../terraforming.service.spec-helpers';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingTransitService } from './terraforming-transit.service';

describe('controlled water transit', () => {
  it('completes the water phase in the delivery year during catch-up', () => {
    let tf = makeTerraformingState({
      waterLevelKm3: 0,
      controlledWater: { capPercent: 50, initialCoveragePercent: 0, initialVolumeKm3: 0,
        targetVolumeKm3: 1000 },
      asteroidDeliveries: [{ orderedYear: 2040, arrivalYear: 2048, waterVolume: 1000, mineralCost: 10 }],
    });
    const advancePhase = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: {
        colonization: () => currentSaveFixture().colonization,
        gameYear: () => 2100, terraforming: () => ({ mars: tf }),
        deliverControlledWater: (_planet: string, volume: number) => {
          tf = { ...tf, waterLevelKm3: tf.waterLevelKm3 + volume };
          return true;
        },
        removeAsteroidArrivals: () => { tf = { ...tf, asteroidDeliveries: [] }; },
      } },
      { provide: TerraformingLookupService, useValue: {
        getPhaseData: () => ({ choices: [{ asteroidWaterConfig: {} }] }), isPhaseActive: () => true,
      } },
      { provide: TerraformingProgressionService, useValue: { advancePhase } },
    ] });
    TestBed.inject(TerraformingTransitService).processInTransitOrders('mars', 2048);
    expect(advancePhase).toHaveBeenCalledExactlyOnceWith('mars', 2048);
  });

  it('does not complete a different phase when a late asteroid reaches the cap', () => {
    let tf = makeTerraformingState({
      waterLevelKm3: 0,
      controlledWater: { capPercent: 50, initialCoveragePercent: 0, initialVolumeKm3: 0,
        targetVolumeKm3: 1000 },
      asteroidDeliveries: [{ orderedYear: 2040, arrivalYear: 2048, waterVolume: 1000, mineralCost: 10 }],
    });
    const advancePhase = vi.fn();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: {
        colonization: () => currentSaveFixture().colonization,
        terraforming: () => ({ mars: tf }),
        deliverControlledWater: (_planet: string, volume: number) => {
          tf = { ...tf, waterLevelKm3: tf.waterLevelKm3 + volume };
          return true;
        },
        removeAsteroidArrivals: () => { tf = { ...tf, asteroidDeliveries: [] }; },
      } },
      { provide: TerraformingLookupService, useValue: {
        getPhaseData: () => ({ choices: [] }), isPhaseActive: () => true,
      } },
      { provide: TerraformingProgressionService, useValue: { advancePhase } },
    ] });
    TestBed.inject(TerraformingTransitService).processInTransitOrders('mars', 2048);
    expect(tf.waterLevelKm3).toBe(1000);
    expect(advancePhase).not.toHaveBeenCalled();
  });
});
