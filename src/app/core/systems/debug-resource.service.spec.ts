import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResourceStore } from '@app/core/models';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DEBUG_RESOURCE_AMOUNT, DebugResourceService } from './debug-resource.service';
import { NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER } from './simulation-test-providers';

describe('DebugResourceService', () => {
  const mercuryUnlimitedResources = signal(false);
  const resources = signal<ResourceStore>({
    commonOre: 10,
    rareMetals: 20,
    polarVolatiles: 30,
  });
  const updateMercuryResources = vi.fn((delta: Partial<ResourceStore>) => {
    resources.update((current) => ({
      commonOre: current.commonOre + (delta.commonOre ?? 0),
      rareMetals: current.rareMetals + (delta.rareMetals ?? 0),
      polarVolatiles: current.polarVolatiles + (delta.polarVolatiles ?? 0),
    }));
  });

  function setup(): void {
    TestBed.configureTestingModule({
      providers: [
        DebugResourceService,
        { provide: DebugService, useValue: { mercuryUnlimitedResources: mercuryUnlimitedResources.asReadonly() } },
        {
          provide: GameStateService,
          useValue: {
            isPaused: signal(false).asReadonly(),
            mercuryResources: resources.asReadonly(),
            updateMercuryResources,
          },
        },
        NOOP_SIMULATION_COMMAND_BOUNDARY_PROVIDER,
      ],
    });
    TestBed.inject(DebugResourceService);
    TestBed.flushEffects();
  }

  beforeEach(() => {
    TestBed.resetTestingModule();
    mercuryUnlimitedResources.set(false);
    resources.set({ commonOre: 10, rareMetals: 20, polarVolatiles: 30 });
    vi.clearAllMocks();
  });

  it('leaves resources unchanged when disabled', () => {
    setup();

    expect(resources()).toEqual({ commonOre: 10, rareMetals: 20, polarVolatiles: 30 });
    expect(updateMercuryResources).not.toHaveBeenCalled();
  });

  it('sets and restores all resources to 9999 when enabled', () => {
    mercuryUnlimitedResources.set(true);
    setup();
    expect(resources()).toEqual({
      commonOre: DEBUG_RESOURCE_AMOUNT,
      rareMetals: DEBUG_RESOURCE_AMOUNT,
      polarVolatiles: DEBUG_RESOURCE_AMOUNT,
    });

    resources.set({ commonOre: 9000, rareMetals: 8000, polarVolatiles: 7000 });
    TestBed.flushEffects();

    expect(resources()).toEqual({
      commonOre: DEBUG_RESOURCE_AMOUNT,
      rareMetals: DEBUG_RESOURCE_AMOUNT,
      polarVolatiles: DEBUG_RESOURCE_AMOUNT,
    });
  });
});
