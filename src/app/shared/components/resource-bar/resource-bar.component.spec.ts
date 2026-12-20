import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ResourceStore } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryAnnualResourceOverviewService } from '@app/core/systems/mercury-annual-resource-overview.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResourceBarComponent } from './resource-bar.component';

const empty: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

function makeGameStateFake() {
  return {
    mercuryResources: signal<ResourceStore>({ ...empty }).asReadonly(),
    resourceReservations: signal<ResourceStore>({ ...empty }).asReadonly(),
    setResourceReservation: vi.fn(),
  };
}

describe('ResourceBarComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows resource rates and updates reservation input', () => {
    const gameState = makeGameStateFake();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: gameState },
      { provide: MercuryAnnualResourceOverviewService, useValue: {
        result: signal({ status: 'unavailable', reason: 'test' }).asReadonly(),
      } },
    ] });
    const component = TestBed.runInInjectionContext(() => new ResourceBarComponent());
    const input = document.createElement('input');
    input.value = '500';
    expect(component.resourceRates()).toBeNull();
    component.onReservationChange('commonOre', { target: input } as unknown as Event);
    expect(gameState.setResourceReservation).toHaveBeenCalledWith('commonOre', 500);
  });

  it('shows projected source, sinks, net, and separate one-time purchases on hover', () => {
    const gameState = makeGameStateFake();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: gameState },
      { provide: MercuryAnnualResourceOverviewService, useValue: {
        result: signal({ status: 'ready', overview: {
          year: 2035,
          lastYearActuals: {
            year: 2034,
            miningProduction: { commonOre: 18, rareMetals: 0, polarVolatiles: 0 },
            colonyImports: { commonOre: 4, rareMetals: 0, polarVolatiles: 0 },
            colonyImportPaymentsByPlanet: {
              mars: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
              venus: { commonOre: 3, rareMetals: 0, polarVolatiles: 0 },
            },
            colonyImportedTonnesByPlanet: {
              mars: { food: 2, minerals: 1, components: 0 },
              venus: { food: 3, minerals: 2, components: 1 },
            },
            colonyUnmetTonnesByPlanet: {
              mars: { food: 0, minerals: 0, components: 0 },
              venus: { food: 1, minerals: 0, components: 0 },
            },
            settlerTransport: { commonOre: 2, rareMetals: 0, polarVolatiles: 0 },
            dysonMaterials: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
            oneTimePurchases: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
          },
          resources: {
            commonOre: { stock: 100, projectedProduction: 20, propulsionRepairs: 0, colonyImports: 5,
              dysonMaterials: 3, projectedNet: 12 },
            rareMetals: { stock: 40, projectedProduction: 0, propulsionRepairs: 0, colonyImports: 0,
              dysonMaterials: 0, projectedNet: 0 },
            polarVolatiles: { stock: 10, projectedProduction: 0, propulsionRepairs: 0, colonyImports: 0,
              dysonMaterials: 0, projectedNet: 0 },
          },
        } }).asReadonly(),
      } },
    ] });
    const component = TestBed.runInInjectionContext(() => new ResourceBarComponent());

    expect(component.resourceRates()).toEqual({ commonOre: 20, rareMetals: 0, polarVolatiles: 0 });
    expect(component.resourceTooltip('commonOre', 'Ore')).toContain(
      'Annual: +20 mining, -0 propulsion repairs, -5 colony imports, -3 Dyson materials, net +12',
    );
    expect(component.resourceTooltip('commonOre', 'Ore')).toContain(
      'Last processed year 2034: +18 mining, -4 colony imports, -2 settler transport, -1 Dyson materials, -1 one-time purchases, net +10',
    );
    expect(component.resourceTooltip('commonOre', 'Ore')).toContain(
      'One-time purchases are separate from annual flows.',
    );
  });
});
