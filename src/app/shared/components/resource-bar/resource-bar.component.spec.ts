import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ResourceStore } from '@app/core/models';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ResourceBarComponent } from './resource-bar.component';

const empty: ResourceStore = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

function makeGameStateFake() {
  return {
    mercuryResources: signal<ResourceStore>({ ...empty }).asReadonly(),
    mercuryResourceRates: signal<ResourceStore>({ ...empty, commonOre: 10 }).asReadonly(),
    resourceReservations: signal<ResourceStore>({ ...empty }).asReadonly(),
    setResourceReservation: vi.fn(),
  };
}

describe('ResourceBarComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows resource rates and updates reservation input', () => {
    const gameState = makeGameStateFake();
    TestBed.configureTestingModule({ providers: [{ provide: GameStateService, useValue: gameState }] });
    const component = TestBed.runInInjectionContext(() => new ResourceBarComponent());
    const input = document.createElement('input');
    input.value = '500';
    expect(component.resourceRates().commonOre).toBe(10);
    component.onReservationChange('commonOre', { target: input } as unknown as Event);
    expect(gameState.setResourceReservation).toHaveBeenCalledWith('commonOre', 500);
  });
});
