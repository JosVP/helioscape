import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { SimulationYearOrder } from './simulation-year-processor';

describe('SimulationYearOrder', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('runs the approved annual owners in order regardless of registration order', () => {
    const gameYear = signal(2034);
    const state = {
      gameYear: gameYear.asReadonly(),
      timelineRevision: signal(0).asReadonly(),
      timelineOriginYear: signal(2033).asReadonly(),
      simulationMonthOfYear: signal(0).asReadonly(),
      pendingSimulationMonths: signal(0).asReadonly(),
      advanceSimulationMonth: () => undefined,
    };
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: state },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const executed: string[] = [];
    const owners = [
      { id: 'culture-event-triggers', order: SimulationYearOrder.CultureEvents },
      { id: 'kardashev', order: SimulationYearOrder.Kardashev },
      { id: 'colonization', order: SimulationYearOrder.Colonization },
      { id: 'dyson-production', order: SimulationYearOrder.DysonProduction },
      { id: 'mercury-production', order: SimulationYearOrder.MercuryProduction },
      { id: 'bio-progression', order: SimulationYearOrder.BioProgression },
      { id: 'terraforming', order: SimulationYearOrder.Terraforming },
      { id: 'planet-unlocks', order: SimulationYearOrder.PlanetUnlock },
      { id: 'research', order: SimulationYearOrder.Research },
    ];
    for (const owner of owners) {
      coordinator.registerYearProcessor({
        ...owner,
        processYear: () => { executed.push(owner.id); },
      });
    }

    coordinator.activate();
    TestBed.tick();

    expect(executed).toEqual([
      'research', 'planet-unlocks', 'terraforming', 'bio-progression', 'mercury-production',
      'colonization', 'dyson-production', 'kardashev', 'culture-event-triggers',
    ]);
  });
});
