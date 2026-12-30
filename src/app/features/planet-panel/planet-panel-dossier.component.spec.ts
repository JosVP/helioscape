import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { PlanetData, PlanetState } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { PlanetPanelComponent } from './planet-panel.component';

const planetState = signal<Record<string, PlanetState>>({});
const terraformingState = signal({});
const gameYear = signal(2033);
const earthFlags = signal<Record<string, boolean>>({});

const earthData: PlanetData = {
  id: 'earth',
  displayName: 'Earth',
  dossier: {
    subtitle: 'Blue Oasis',
    summary: 'Test planetary dossier.',
    systemDesignation: 'SOL-C',
    gravityEarthG: 1,
    magneticFieldPercent: 100,
    radiationLevel: 'Low',
    radiationIndex: 0.1,
    terraformingStage: 4,
    stageLabels: ['Rock', 'Air', 'Water', 'Life', 'Civilisation'],
    stageIcons: Array.from({ length: 5 }, () => '/assets/ai/svg/icons/terraforming-stage-bare.svg'),
    nextMilestone: 'Stable Biosphere',
    currentProject: {
      name: 'Polar Ice Preservation',
      description: 'Stabilise the global climate.',
      progressPercent: 52,
      remainingYears: 5,
      energyGw: 1.8,
    },
  },
  unlock: { type: 'start_unlocked' },
  initialState: {
    atmospherePressure: 1,
    temperatureCelsius: 15,
    terraformingPhase: 0,
    axisSpinSpeed: 1,
    axisRotationDirection: 'prograde',
    cloudOpacity: 1,
    cloudRotationSpeed: 0.002,
    atmosphereColor: '#4488ff',
    atmosphereDensity: 0.35,
  },
  visual: {
    baseColor: '#4a6fb3',
    layerTextures: {},
    waterSpotUvs: [],
    greenSpotUvs: [],
  },
  phases: [{ displayName: 'Industrial Age', description: 'A living world.' }],
};

function createEarthState(): PlanetState {
  return {
    id: 'earth',
    atmospherePressure: 1,
    temperatureCelsius: 15,
    terraformingPhase: 0,
    terraformingProgress: 0,
    terraformingChoices: {},
    lockedOutChoices: [],
    population: 8_000_000_000,
    waterCoveragePercent: 71,
    oxygenPercent: 21,
    carbonDioxidePercent: 0.04,
    nitrogenPercent: 78,
    windSpeedKmh: 20,
    solarDayEarthDays: 1,
    vegetationCoveragePercent: 31,
    hasBiodome: false,
    visualParams: {
      waterGrowthRadius: 1,
      waterOpacity: 1,
      greenGrowthRadius: 1,
      greenOpacity: 1,
      lavaOpacity: 0,
      lavaHueShift: 0,
      cloudOpacity: 1,
      atmosphereDensity: 0.35,
      atmosphereColor: '#4488ff',
      cloudRotationSpeed: 0.002,
      axisSpinSpeed: 1,
      axisRotationDirection: 'prograde',
      cityLightsIntensity: 1,
    },
    terraformStartYear: 2033,
    terraformEndYear: 2033,
  };
}

function setup(): ComponentFixture<PlanetPanelComponent> {
  TestBed.configureTestingModule({
    imports: [PlanetPanelComponent],
    providers: [
      {
        provide: GameStateService,
        useValue: {
          planets: planetState.asReadonly(),
          terraforming: terraformingState.asReadonly(),
          gameYear: gameYear.asReadonly(),
          timelineRevision: signal(0).asReadonly(),
          earthFlags: earthFlags.asReadonly(),
          completedTechs: () => [],
        },
      },
      {
        provide: DataService,
        useValue: { getPlanet: () => earthData, getMoonData: () => undefined,
          getAllMercuryComponents: () => [], getResearchNodesForPlanet: () => [] },
      },
    ],
  });
  const fixture = TestBed.createComponent(PlanetPanelComponent);
  fixture.componentRef.setInput('planetId', 'earth');
  fixture.detectChanges();
  return fixture;
}

describe('PlanetPanelComponent dossier', () => {
  beforeEach(() => {
    TestBed.resetTestingModule();
    planetState.set({ earth: createEarthState() });
    gameYear.set(2033);
  });

  it('switches telemetry and dossier content between overview and terraforming', () => {
    const fixture = setup();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.planet-panel__subtitle')?.textContent?.trim()).toBe('Blue Oasis');
    expect(element.querySelectorAll('.planet-panel__telemetry--floating .planet-telemetry__item')).toHaveLength(6);
    expect(element.querySelectorAll('.planet-panel__telemetry--inline .planet-telemetry__item')).toHaveLength(6);
    expect(element.querySelector('.planet-overview__gauge')?.textContent).toContain('99');
    expect(element.querySelector('.planet-project')).toBeNull();

    fixture.componentInstance.selectTab('terraforming');
    fixture.detectChanges();
    expect(element.querySelectorAll('.planet-telemetry__item')).toHaveLength(0);
    expect(element.querySelectorAll('.planet-overview__stage-step')).toHaveLength(5);
    expect(element.querySelector('.planet-project')?.textContent)
      .toContain('Polar Ice Preservation');
  });
});
