import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type {
  PlanetTerraformingState, TerraformingActionDelivery, TerraformingBoost,
} from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TerraformingActionTransitService } from './terraforming-action-transit.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingLookupService } from './terraforming-lookup.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';

const BOOST: TerraformingBoost = {
  id: 'mars_boost', name: 'Boost', description: 'Test', cost: { rareMetals: 3 },
  durationAccelerationYears: 2, applicablePhaseIds: ['mars_phase'],
};

function makeState(): PlanetTerraformingState {
  return {
    planetId: 'mars', currentPhaseId: 'mars_phase', phaseStartYear: 2033,
    effectivePhaseDuration: 10, activeChoiceIds: [], activeBoostIds: [],
    activeAlwaysAvailableIds: [], venusOpeningDecision: null, sliderValues: {},
    pendingPhaseEvent: null, firedPhaseEventIds: [], crossPlanetFlagsSet: [],
    completedPhaseIds: [], stateFlags: {}, dysonShadeInTransit: [], asteroidDeliveries: [],
    actionDeliveries: [], waterLevelKm3: 0,
  };
}

describe('TerraformingActionTransitService', () => {
  const tf = signal<Record<string, PlanetTerraformingState>>({ mars: makeState() });
  const year = signal(2033);
  const deductCost = vi.fn();
  const recalcEffectiveDuration = vi.fn();
  const addTerraformingBoostNew = vi.fn();

  beforeEach(() => {
    TestBed.resetTestingModule();
    tf.set({ mars: makeState() });
    year.set(2033);
    deductCost.mockClear();
    recalcEffectiveDuration.mockClear();
    addTerraformingBoostNew.mockClear();
    TestBed.configureTestingModule({ providers: [
      TerraformingActionTransitService,
      { provide: GameStateService, useValue: {
        terraforming: tf.asReadonly(), gameYear: year.asReadonly(), addTerraformingBoostNew,
        queueTerraformingActionDelivery: (planetId: string, delivery: TerraformingActionDelivery) =>
          tf.update((state) => ({ ...state, [planetId]: {
            ...state[planetId], actionDeliveries: [...(state[planetId]?.actionDeliveries ?? []), delivery],
          } })),
        removeTerraformingActionDelivery: (planetId: string, delivery: TerraformingActionDelivery) =>
          tf.update((state) => ({ ...state, [planetId]: {
            ...state[planetId], actionDeliveries: state[planetId]?.actionDeliveries
              .filter((item) => item !== delivery) ?? [],
          } })),
      } },
      { provide: DataService, useValue: {
        getMercuryDestination: () => ({ id: 'mars', displayName: 'Mars', transitYears: 1 }),
      } },
      { provide: TerraformingCostService, useValue: {
        canAffordCost: () => true, deductCost,
      } },
      { provide: TerraformingLookupService, useValue: {
        getPhaseData: () => ({ boosts: [BOOST] }),
      } },
      { provide: TerraformingProgressionService, useValue: { recalcEffectiveDuration } },
      { provide: TerraformingRequirementService, useValue: {} },
    ] });
  });

  it('queues a boost for delivery without applying it immediately', () => {
    TestBed.inject(TerraformingActionTransitService).queueBoost('mars', 'mars_phase', BOOST.id);

    expect(tf()['mars']?.actionDeliveries).toEqual([{
      actionId: BOOST.id, kind: 'boost', phaseId: 'mars_phase',
      orderedYear: 2033, arrivalYear: 2034,
    }]);
    expect(deductCost).toHaveBeenCalledWith(BOOST.cost);
    expect(addTerraformingBoostNew).not.toHaveBeenCalled();
  });

  it('applies and removes the boost when its delivery year arrives', () => {
    const service = TestBed.inject(TerraformingActionTransitService);
    service.queueBoost('mars', 'mars_phase', BOOST.id);
    service.process('mars', 2034);

    expect(addTerraformingBoostNew).toHaveBeenCalledWith('mars', BOOST.id);
    expect(recalcEffectiveDuration).toHaveBeenCalledWith('mars');
    expect(tf()['mars']?.actionDeliveries).toEqual([]);
  });
});
