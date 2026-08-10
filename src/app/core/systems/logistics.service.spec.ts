import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MercuryComponent } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { LogisticsService } from './logistics.service';
import { MercuryLogisticsCatalogService } from './mercury-logistics-catalog.service';

const flags = signal<Record<string, boolean>>({});
const components: MercuryComponent[] = [
  {
    id: 'skyhook', displayName: 'Skyhook', description: '', buildTimeYears: 5,
    cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, unlockCondition: null,
    maxInstances: 1, targetEffect: 'skyhook',
    logistics: { section: 'orbital', order: 1, operationalLabel: 'Operational' },
  },
  {
    id: 'mass_driver', displayName: 'Mass Driver', description: '', buildTimeYears: 6,
    cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, unlockCondition: null,
    maxInstances: 1, targetEffect: 'mass_driver',
    logistics: { section: 'surface', order: 1, operationalLabel: 'Operational' },
  },
];

describe('LogisticsService', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    flags.set({});
    TestBed.configureTestingModule({
      providers: [
        LogisticsService,
        { provide: GameStateService, useValue: { earthFlags: flags.asReadonly() } },
        { provide: DataService, useValue: { getMercuryDestination: (id: string) => ({
          id, displayName: id, transitYears: 1,
        }) } },
        { provide: MercuryLogisticsCatalogService, useValue: {
          getEligibleComponents: () => components,
        } },
      ],
    });
  });

  it('tracks completed destination infrastructure independently per planet', () => {
    const service = TestBed.inject(LogisticsService);
    expect(service.isOperational('mars', 'skyhook')).toBe(false);

    flags.set({ 'terraforming_infrastructure:mars:skyhook': true });

    expect(service.isOperational('mars', 'skyhook')).toBe(true);
    expect(service.isOperational('venus', 'skyhook')).toBe(false);
    expect(service.getPlanetStatus('mars').sections[0]?.items[0]?.statusLabel)
      .toBe('Operational');
  });
});
