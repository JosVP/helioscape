// @vitest-environment jsdom
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MoonData } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MoonSystemService } from '@app/core/systems/moon-system.service';
import { describe, expect, it } from 'vitest';
import moonsJson from '../../../../public/data/moon.json';
import { PlanetPanelComponent } from './planet-panel.component';

describe('PlanetPanelComponent moon dossier', () => {
  it('shows only Overview and Logistics tabs for a selected moon', () => {
    const moons = moonsJson as unknown as MoonData[];
    const europa = moons.find((moon) => moon.id === 'europa');
    TestBed.configureTestingModule({
      imports: [PlanetPanelComponent],
      providers: [
        { provide: DataService, useValue: {
          getMoonData: (id: string) => moons.find((moon) => moon.id === id),
          getPlanet: () => { throw new Error('not a planet'); },
        } },
        { provide: GameStateService, useValue: { planets: signal({}).asReadonly(),
          timelineRevision: signal(0).asReadonly() } },
        { provide: MoonSystemService, useValue: { getState: () => ({
          moonId: 'europa', parentId: 'jupiter', parentDisplayName: 'Jupiter',
          status: 'native_orbit', statusLabel: 'Native orbit of Jupiter',
        }) } },
      ],
    });
    expect(europa).toBeDefined();
    const fixture = TestBed.createComponent(PlanetPanelComponent);
    fixture.componentRef.setInput('planetId', 'europa');
    fixture.componentRef.setInput('contentVisible', true);
    fixture.detectChanges();
    const tabText = [...fixture.nativeElement.querySelectorAll('[role="tab"]')]
      .map((element: Element) => element.textContent?.trim());
    expect(tabText).toEqual(['Overview', 'Logistics']);
    expect(fixture.nativeElement.querySelector('.planet-panel__tabs--two')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-radial-planet-label')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-moon-overview')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-planet-telemetry')).toBeNull();
  });
});
