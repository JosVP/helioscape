// @vitest-environment jsdom

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationUiStateService } from '@app/core/services/colonization-ui-state.service';
import { OrreryShipmentService } from '@app/core/systems/orrery-shipment.service';
import { OrreryComponent } from './orrery.component';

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
      {
        provide: GameStateService,
        useValue: {
          isPaused: signal(true).asReadonly(),
          gameSpeed: signal<1 | 4 | 10 | 25>(1).asReadonly(),
          planets: signal({}).asReadonly(),
          terraforming: signal({}).asReadonly(),
          dysonCoveragePercent: signal(0).asReadonly(),
        },
      },
      { provide: DataService, useValue: { getAllPlanets: () => [], getAllMoons: () => [],
        getOrreryInfrastructure: () => [] } },
      {
        provide: OrreryShipmentService,
        useValue: {
          activeShipmentDots: signal([]).asReadonly(),
          launchWindows: signal([]).asReadonly(),
          dispose: () => undefined,
        },
      },
      {
        provide: ColonizationUiStateService,
        useValue: {
          activePlanetId: signal(null).asReadonly(),
          selectedRegionId: signal(null).asReadonly(),
          selectedSettlementId: signal(null).asReadonly(),
          selectedProjectionPhaseId: signal(null).asReadonly(),
          projectionPathVariant: signal('default').asReadonly(),
          suggestionSelected$: new Subject(),
        },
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
