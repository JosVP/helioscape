import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TerraformingData } from '@app/core/models';
import { DataService } from '../data.service';
import terraformingJson from '../../../../../public/data/terraforming.json';
import { makeTerraformingState } from '../../systems/terraforming.service.spec-helpers';
import { GameStateService } from '../game-state.service';
import { currentSaveFixture } from '../save.spec-fixtures';
import { remainingControlledWater } from './controlled-water-state.facade';

describe('controlled water transactions', () => {
  beforeEach(() => TestBed.resetTestingModule());
  afterEach(() => vi.restoreAllMocks());

  function setup() {
    const planet = (terraformingJson as TerraformingData).planets.mars;
    vi.spyOn(TestBed.inject(DataService), 'getTerraformingPlanet').mockReturnValue({
      ...planet, phases: planet.phases.map(phase => ({ ...phase,
        choices: phase.choices.map(choice => choice.asteroidWaterConfig ? { ...choice,
          asteroidWaterConfig: { ...choice.asteroidWaterConfig, mineralCostPerUnit: 0.1 },
        } : choice),
      })),
    });
    const state = TestBed.inject(GameStateService);
    const save = currentSaveFixture();
    save.planets['mars'] = { ...save.planets['mars'], waterCoveragePercent: 10 };
    save.terraforming['mars'] = makeTerraformingState({ waterLevelKm3: 20 });
    save.mercuryResources = { commonOre: 0, rareMetals: 100, polarVolatiles: 0 };
    save.resourceReservations = { commonOre: 0, rareMetals: 20, polarVolatiles: 0 };
    state.hydrate(save);
    return state;
  }

  it('reserves capacity and unreserved resources once, then updates water and visuals on delivery', () => {
    const state = setup();
    const delivery = { orderedYear: 2040, arrivalYear: 2048, waterVolume: 600, mineralCost: 60 };
    expect(state.commitControlledAsteroid('mars', delivery, 52, 1000)).toBe(true);
    expect(state.mercuryResources().rareMetals).toBe(40);
    const tf = state.terraforming()['mars'];
    expect(tf.controlledWater).toEqual({ capPercent: 52, initialCoveragePercent: 10,
      initialVolumeKm3: 20, targetVolumeKm3: 1000 });
    if (!tf.controlledWater) throw new Error('Expected controlled water state');
    expect(remainingControlledWater(tf.waterLevelKm3, tf.controlledWater, tf.asteroidDeliveries)).toBe(400);

    expect(state.commitControlledAsteroid('mars', { ...delivery, waterVolume: 401, mineralCost: 1 }, 48, 1000))
      .toBe(false);
    expect(state.commitControlledAsteroid('mars', { ...delivery, waterVolume: 1, mineralCost: 21 }, 48, 1000))
      .toBe(false);
    expect(state.mercuryResources().rareMetals).toBe(40);
    expect(state.deliverControlledWater('mars', 600)).toBe(true);
    expect(state.planets()['mars'].waterCoveragePercent).toBeCloseTo(35.2);
    expect(state.planets()['mars'].visualParams.waterGrowthRadius).toBeCloseTo(0.352);
    expect(state.planets()['mars'].visualParams.waterOpacity).toBe(1);
    expect(state.deliverControlledWater('mars', 401)).toBe(false);
    expect(state.deliverControlledWater('mars', 400)).toBe(true);
    expect(state.planets()['mars'].waterCoveragePercent).toBe(52);
  });

  it('does not debit or commit a cap for an invalid or unaffordable order', () => {
    const state = setup();
    const delivery = { orderedYear: 2040, arrivalYear: 2048, waterVolume: 1, mineralCost: 81 };
    expect(state.commitControlledAsteroid('mars', delivery, 50, 1000)).toBe(false);
    expect(state.terraforming()['mars'].controlledWater).toBeNull();
    expect(state.terraforming()['mars'].asteroidDeliveries).toEqual([]);
    expect(state.mercuryResources().rareMetals).toBe(100);
    expect(state.commitControlledAsteroid('mars', { ...delivery, mineralCost: 1, waterVolume: 0 }, 50, 1000))
      .toBe(false);
  });

  it('does not fund an order whose cap is already at or below natural coverage', () => {
    const state = setup();
    const before = state.serialise();
    const delivery = { orderedYear: 2040, arrivalYear: 2048, waterVolume: 1, mineralCost: 1 };
    expect(state.commitControlledAsteroid('mars', delivery, 10, 1000)).toBe(false);
    expect(state.commitControlledAsteroid('mars', delivery, 9, 1000)).toBe(false);
    expect(state.terraforming()['mars'].controlledWater).toBeNull();
    expect(state.mercuryResources()).toEqual(before.mercuryResources);
  });

  it('rejects a pre-research water invoice and accepts the current discounted charge', () => {
    const state = setup();
    vi.spyOn(TestBed.inject(DataService), 'getMolecularFabricationCostMultiplier').mockReturnValue(0.9);
    state.unlockTech('molecular_fabrication');
    const delivery = { orderedYear: 2040, arrivalYear: 2048, waterVolume: 600, mineralCost: 60 };
    expect(state.commitControlledAsteroid('mars', delivery, 52, 1000)).toBe(false);
    expect(state.mercuryResources().rareMetals).toBe(100);
    expect(state.commitControlledAsteroid('mars', { ...delivery, mineralCost: 54 }, 52, 1000)).toBe(true);
    expect(state.mercuryResources().rareMetals).toBe(46);
  });
});
