import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import type { MercuryComponentDelivery, MercuryQueueEntry } from '@app/core/models';
import { AudioService } from '@app/core/services/audio.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryPlacementService } from './mercury-placement.service';
import { MercuryRefineryService } from './mercury-refinery.service';
import { MoonSystemService } from './moon-system.service';
import { advanceMercuryWorkMonth } from '@app/core/models/mercury-work-progress';
import { DebugService } from '@app/core/services/debug.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER, NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER }
  from './simulation-test-providers';

describe('Mercury cloud-settlement component completion', () => {
  it('routes fabricated components to their project only after transit arrives', () => {
    const queue = signal<MercuryQueueEntry[]>([{ id: 'cloud-frame',
      componentId: 'cloud_settlement_frame', targetPlanet: 'venus',
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      projectId: 'venus-cloud-1', projectKind: 'cloud_settlement',
      progressYears: 2, totalYears: 3 }]);
    const complete = vi.fn((_delivery: MercuryComponentDelivery, _date: { year: number; month: number }) =>
      ({ accepted: true, settlementCreated: false }));
    const deliveries = signal<MercuryComponentDelivery[]>([]);
    const year = signal(2050);
    const gameState = {
      gameYear: year.asReadonly(), mercuryBuildings: () => [],
      timelineRevision: signal(0).asReadonly(),
      timelineOriginYear: signal(2050).asReadonly(),
      mercuryComponentDeliveries: deliveries.asReadonly(),
      addMercuryComponentDelivery: (delivery: MercuryComponentDelivery) =>
        deliveries.update((entries) => [...entries, delivery]),
      removeMercuryComponentDelivery: (id: string) =>
        deliveries.update((entries) => entries.filter((entry) => entry.id !== id)),
      mercuryResourceRates: () => ({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 }),
      mercuryBuildQueue: queue.asReadonly(),
      advanceMercuryBuildProgress: () => queue.update(([head, ...rest]) =>
        head ? [{ ...head, progressYears: advanceMercuryWorkMonth(head.progressYears, head.totalYears) },
          ...rest] : []),
      shiftMercuryBuildQueue: () => queue.update((entries) => entries.slice(1)),
      completeVenusCloudSettlementComponent: complete,
      setCrossPlanetFlag: vi.fn(),
    };
    TestBed.configureTestingModule({ providers: [MercuryBuildService,
      { provide: GameStateService, useValue: gameState },
      { provide: DataService, useValue: { getMercuryDestination: () => ({ transitYears: 2 }) } },
      { provide: MercuryPlacementService, useValue: {} },
      { provide: MercuryRefineryService, useValue: {} },
      { provide: MoonSystemService, useValue: { isDestroyed: () => false, isUnavailableForNewOrders: () => false } },
      { provide: DebugService, useValue: { mercuryBaseAvailable: () => false } },
      { provide: AudioService, useValue: { isInitialised: () => false } },
      { provide: EventBusService, useValue: { mercuryBuildCompleted$: new Subject<string>() } },
      NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
      NOOP_SIMULATION_YEAR_COORDINATOR_PROVIDER] });
    const service = TestBed.inject(MercuryBuildService);
      for (let month = 1; month <= 12; month += 1) service.processMonth(2050, month);
    expect(complete).not.toHaveBeenCalled();
    expect(queue()).toEqual([]);
    expect(deliveries()).toEqual([expect.objectContaining({ projectId: 'venus-cloud-1',
        targetPlanet: 'venus', componentId: 'cloud_settlement_frame', launchedYear: 2051,
        launchedMonth: 0, arrivalYear: 2053, arrivalMonth: 0 })]);
      year.set(2052);
      service.processMonth(2051, 12);
    expect(complete).not.toHaveBeenCalled();
      year.set(2053);
      service.processMonth(2052, 12);
    expect(complete).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      projectId: 'venus-cloud-1', componentId: 'cloud_settlement_frame', targetPlanet: 'venus',
      arrivalYear: 2053, arrivalMonth: 0,
    }), { year: 2053, month: 0 });
    expect(deliveries()).toEqual([]);
  });
});
