import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryStartingBuildService } from './mercury-starting-build.service';

describe('MercuryStartingBuildService', () => {
  const setupDisabled = signal(false);
  const step = signal(0);
  const complete = signal(false);
  const setMercuryStartingBuildStep = vi.fn((value: number) => step.set(value));
  const sequence = [{
    order: 1,
    buildingId: 'launch_pad',
    instruction: 'Place a launch pad.',
    free: true,
  }];

  function setup(): MercuryStartingBuildService {
    TestBed.configureTestingModule({
      providers: [
        MercuryStartingBuildService,
        { provide: DebugService, useValue: { disableMercurySetup: setupDisabled.asReadonly() } },
        { provide: DataService, useValue: { getMercuryStartingBuildSequence: () => sequence } },
        {
          provide: GameStateService,
          useValue: {
            mercuryStartingBuildStep: step.asReadonly(),
            mercuryStartingBuildComplete: complete.asReadonly(),
            setMercuryStartingBuildStep,
            completeMercuryStartingBuild: vi.fn(),
          },
        },
        {
          provide: EventBusService,
          useValue: { cultureEventRequested$: new Subject<unknown>() },
        },
      ],
    });
    return TestBed.inject(MercuryStartingBuildService);
  }

  beforeEach(() => {
    TestBed.resetTestingModule();
    setupDisabled.set(false);
    step.set(0);
    complete.set(false);
    vi.clearAllMocks();
  });

  it('starts normal onboarding when debug bypass is disabled', () => {
    const service = setup();

    service.beginFlow();

    expect(setMercuryStartingBuildStep).toHaveBeenCalledWith(1);
    expect(service.isActive()).toBe(true);
    expect(service.currentStepDef()?.buildingId).toBe('launch_pad');
  });

  it('suppresses onboarding when debug bypass is enabled', () => {
    setupDisabled.set(true);
    const service = setup();

    service.beginFlow();

    expect(setMercuryStartingBuildStep).not.toHaveBeenCalled();
    expect(service.isActive()).toBe(false);
    expect(service.currentStepDef()).toBeNull();
  });
});
