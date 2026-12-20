// @vitest-environment jsdom

import { ElementRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MercuryStartingZone } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from '@app/core/systems/simulation-command-boundary.service';
import { afterEach, describe, expect, it } from 'vitest';
import { MercuryZoneSelectComponent } from './zone-select.component';

describe('MercuryZoneSelectComponent', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('synchronizes before selection and aborts when catch-up reaches a phase choice', () => {
    const calls: string[] = [];
    let maySynchronize = true;
    const zone: MercuryStartingZone = {
      id: 'north',
      displayName: 'North',
      tagline: '',
      description: '',
      seedArea: { colMin: 2, colMax: 4, rowMin: 6, rowMax: 8 },
      seedSlots: [],
    };
    const blockedZone = { ...zone, id: 'south' };
    TestBed.configureTestingModule({
      providers: [
        { provide: DataService, useValue: {
          getAllMercuryStartingZones: () => [zone, blockedZone],
          getMercuryStartingZone: (id: string) => id === blockedZone.id ? blockedZone : zone,
        } },
        { provide: GameStateService, useValue: { selectMercuryZone: () => calls.push('select') } },
        { provide: SimulationCommandBoundaryService, useValue: {
          synchronize: () => { calls.push('sync'); return maySynchronize; },
        } },
        { provide: ElementRef, useValue: { nativeElement: { querySelector: () => null } } },
      ],
    });

    const component = TestBed.runInInjectionContext(() => new MercuryZoneSelectComponent());
    component.selectZone(zone.id);
    maySynchronize = false;
    component.selectZone(blockedZone.id);

    expect(calls).toEqual(['sync', 'select', 'sync']);
    expect(component.selectedZoneId()).toBe(zone.id);
  });
});
