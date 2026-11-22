import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { OrreryComponent } from './orrery.component';
import { OrreryShipmentService } from '@app/core/systems/orrery-shipment.service';

describe('OrreryComponent', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('starts with no focused planet', () => {
    const component = setup();
    expect(component.selectedPlanetId()).toBeNull();
  });

  it('can be destroyed before its canvas is initialised', () => {
    const component = setup();
    expect(() => component.ngOnDestroy()).not.toThrow();
  });
});

function setup(): OrreryComponent {
  TestBed.configureTestingModule({
    providers: [
      { provide: OrreryShipmentService, useValue: { dispose: () => undefined } },
      {
        provide: GameStateService,
        useValue: {
          isPaused: signal(true).asReadonly(),
          gameSpeed: signal<1 | 4 | 10>(1).asReadonly(),
          planets: signal({}).asReadonly(),
          terraforming: signal({}).asReadonly(),
          dysonCoveragePercent: signal(0).asReadonly(),
        },
      },
      {
        provide: DataService,
        useValue: { getAllPlanets: () => [], getAllMoons: () => [] },
      },
      {
        provide: EventBusService,
        useValue: {
          planetHovered$: new Subject<string | null>(),
          planetSelected$: new Subject<string>(),
        },
      },
    ],
  });
  return TestBed.runInInjectionContext(() => new OrreryComponent());
}
