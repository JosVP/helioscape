import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlanetOverviewComponent } from './overview.component';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { ColonizationLiveEconomyService } from '../colonization/colonization-live-economy.service';
import { researchTestData } from '@app/core/testing/research-test-data';

describe('Earth research outcomes', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('shows completed Earth outcomes, retains both endpoints and clears them on timeline replacement', () => {
    const completedTechs = signal<readonly string[]>([]);
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: { completedTechs, planets: signal({ earth: { population: 0 } }) } },
      { provide: DataService, useValue: {
        getPlanet: () => null,
        getResearchNodesForPlanet: () => ['dense_living', 'circular_earth', 'earth_ocean_cleanup',
          'earth_co2_drawdown', 'earth_ocean_acidification_reversal', 'earth_soil_restoration', 'earth_rewilding']
          .map(id => researchTestData.getResearchNode(id)),
      } },
    ] });
    TestBed.overrideComponent(PlanetOverviewComponent, { set: { providers: [
      { provide: ColonizationLiveEconomyService, useValue: { setPlanet: vi.fn() } },
    ] } });
    const fixture = TestBed.createComponent(PlanetOverviewComponent);
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.componentRef.setInput('mode', 'overview');
    fixture.detectChanges();
    const figures = () => fixture.nativeElement.querySelectorAll('.planet-overview__research-outcome');
    expect(figures()).toHaveLength(0);
    completedTechs.set(['dense_living']);
    fixture.detectChanges();
    expect(figures()).toHaveLength(1);
    expect(figures()[0].textContent).toContain('Compact Neighbourhoods');
    completedTechs.set(['dense_living', 'circular_earth']);
    fixture.detectChanges();
    expect(figures()).toHaveLength(2);
    expect(figures()[1].textContent).toContain('The Last Quarry');
    completedTechs.set(['dense_living', 'circular_earth', 'earth_ocean_cleanup', 'earth_co2_drawdown',
      'earth_ocean_acidification_reversal', 'earth_soil_restoration', 'earth_rewilding']);
    fixture.detectChanges();
    expect([...figures()].map(figure => figure.querySelector('figcaption')?.textContent)).toEqual([
      expect.stringContaining('Compact Neighbourhoods'), expect.stringContaining('The Last Quarry'),
      expect.stringContaining('Clean Shorelines'), expect.stringContaining('The Climate Curve Bends'),
      expect.stringContaining('Reefs Return'), expect.stringContaining('Living Topsoil'),
      expect.stringContaining('Connected Wildlands'),
    ]);
    expect(new Set([...figures()].map(figure => figure.querySelector('img')?.getAttribute('src'))).size).toBe(7);
    fixture.componentRef.setInput('mode', 'terraforming');
    fixture.detectChanges();
    expect(figures()).toHaveLength(0);
    fixture.componentRef.setInput('mode', 'overview');
    completedTechs.set([]);
    fixture.detectChanges();
    expect(figures()).toHaveLength(0);
  });
});
