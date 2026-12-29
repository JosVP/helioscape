// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PlanetsMenuComponent } from './planets-menu.component';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import type { MoonData, PlanetState, PlanetData, PlanetUnlockState } from '@app/core/models';
import { MoonSystemService } from '@app/core/systems/moon-system.service';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makePlanetState(overrides: Partial<PlanetState> = {}): PlanetState {
  return {
    id: 'mars',
    atmospherePressure: 0.006,
    temperatureCelsius: -60,
    terraformingPhase: 0,
    terraformingProgress: 0,
    terraformingChoices: {},
    lockedOutChoices: [],
    population: 0,
    hasBiodome: false,
    visualParams: {
      waterGrowthRadius: 0,
      waterOpacity: 0,
      greenGrowthRadius: 0,
      greenOpacity: 0,
      lavaOpacity: 0,
      lavaHueShift: 0,
      cloudOpacity: 0,
      atmosphereDensity: 0,
      atmosphereColor: '#000000',
      cloudRotationSpeed: 0,
      axisSpinSpeed: 1,
      axisRotationDirection: 'prograde',
      cityLightsIntensity: 0,
    },
    terraformStartYear: 2033,
    terraformEndYear: 2333,
    ...overrides,
  } as PlanetState;
}

function makePlanetData(id: string, phases: { displayName: string; description: string }[]): PlanetData {
  return {
    id: id as PlanetData['id'],
    displayName: id.charAt(0).toUpperCase() + id.slice(1),
    unlock: id === 'earth' ? { type: 'start_unlocked' } : { type: 'year', year: 2100 },
    initialState: {
      atmospherePressure: 0,
      temperatureCelsius: 0,
      terraformingPhase: 0,
      axisSpinSpeed: 1,
      axisRotationDirection: 'prograde',
      cloudOpacity: 0,
      cloudRotationSpeed: 0,
      atmosphereColor: '#000000',
      atmosphereDensity: 0,
    },
    visual: {
      baseColor: '#000000',
      layerTextures: {},
      waterSpotUvs: [],
      greenSpotUvs: [],
    },
    phases,
  };
}

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

const planetsSignal = signal<Record<string, PlanetState>>({
  earth: makePlanetState({ id: 'earth', terraformingPhase: 0 }),
});
const planetUnlocksSignal = signal<Record<string, PlanetUnlockState>>({
  earth: { planetId: 'earth', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
  mercury: { planetId: 'mercury', status: 'mission_available', missionId: 'earth_launch_mercury_mission', firedFlags: [] },
  mars: { planetId: 'mars', status: 'locked', firedFlags: [] },
  venus: { planetId: 'venus', status: 'locked', firedFlags: [] },
  jupiter: { planetId: 'jupiter', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
  saturn: { planetId: 'saturn', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
  uranus: { planetId: 'uranus', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
  neptune: { planetId: 'neptune', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
  pluto: { planetId: 'pluto', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
});

const planetDataMap: Record<string, PlanetData> = {
  earth:   makePlanetData('earth',   [{ displayName: 'Industrial Age', description: '' }, { displayName: 'Space Age', description: '' }]),
  mercury: makePlanetData('mercury', [{ displayName: 'Operational Base', description: '' }, { displayName: 'Industrial Hub', description: '' }, { displayName: 'Ring City', description: '' }]),
  mars:    makePlanetData('mars',    [{ displayName: 'Barren', description: '' }, { displayName: 'Thin Atmosphere', description: '' }, { displayName: 'Warming', description: '' }, { displayName: 'Wetting', description: '' }, { displayName: 'Flourishing', description: '' }]),
  venus:   makePlanetData('venus',   [{ displayName: 'Hellish', description: '' }, { displayName: 'Cooling', description: '' }, { displayName: 'Thinning', description: '' }, { displayName: 'Temperate', description: '' }, { displayName: 'Flourishing', description: '' }]),
  jupiter: makePlanetData('jupiter', [{ displayName: 'Jovian System', description: '' }]),
  saturn: makePlanetData('saturn', [{ displayName: 'Saturnian System', description: '' }]),
  uranus: makePlanetData('uranus', [{ displayName: 'Ice Giant', description: '' }]),
  neptune: makePlanetData('neptune', [{ displayName: 'Outer Ice Giant', description: '' }]),
  pluto: makePlanetData('pluto', [{ displayName: 'Kuiper Frontier', description: '' }]),
};

const mockGameState = {
  planets: planetsSignal.asReadonly(),
  planetUnlocks: planetUnlocksSignal.asReadonly(),
};

const mockData = {
  getPlanet: (id: string) => {
    const p = planetDataMap[id];
    if (!p) throw new Error(`Unknown planet: ${id}`);
    return p;
  },
  getAllMoons: (): MoonData[] => [{
    id: 'moon', displayName: 'Moon', nativeParentId: 'earth', nativeParentDisplayName: 'Earth',
    systemDesignation: 'SOL-C I', subtitle: 'Lunar base', description: 'Test moon.',
    meanDiameterKm: 3474.8, dimensionsKm: [3474.8, 3474.8, 3474.8],
    composition: 'Rock', facilities: [],
    visual: { visualRadius: 0.1, orbitRadius: 1.35, orbitSpeed: 0.008,
      inclinationDegrees: 5.145, initialAngle: 0.4, color: '#cccccc', shape: 'sphere',
      axisScale: [1, 1, 1], nativeOrreryPosition: [0, 0, 0] },
  }],
};

const planetSelected$ = new Subject<string>();
const lockedPlanetSelected$ = new Subject<unknown>();
const planetHovered$ = new Subject<string | null>();
const mockEventBus = { planetSelected$, lockedPlanetSelected$, planetHovered$ };

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

function setup(selectedPlanetId: string | null = null, orreryPresentation = false): PlanetsMenuComponent {
  TestBed.configureTestingModule({
    providers: [
      { provide: GameStateService, useValue: mockGameState },
      { provide: DataService, useValue: mockData },
      { provide: EventBusService, useValue: mockEventBus },
      { provide: MoonSystemService, useValue: { getState: () => ({
        moonId: 'moon', parentId: 'earth', parentDisplayName: 'Earth',
        status: 'native_orbit', statusLabel: 'Native orbit of Earth',
      }) } },
    ],
  });
  TestBed.overrideComponent(PlanetsMenuComponent, { set: { template: '' } });
  const fixture = TestBed.createComponent(PlanetsMenuComponent);
  fixture.componentRef.setInput('selectedPlanetId', selectedPlanetId);
  fixture.componentRef.setInput('orreryPresentation', orreryPresentation);
  fixture.detectChanges();
  return fixture.componentInstance;
}

beforeEach(() => {
  planetsSignal.set({
    earth: makePlanetState({ id: 'earth', terraformingPhase: 0 }),
    mercury: makePlanetState({ id: 'mercury', terraformingPhase: 0 }),
    mars: makePlanetState({ id: 'mars', terraformingPhase: 0 }),
    venus: makePlanetState({ id: 'venus', terraformingPhase: 0 }),
    jupiter: makePlanetState({ id: 'jupiter', terraformingPhase: 0 }),
    saturn: makePlanetState({ id: 'saturn', terraformingPhase: 0 }),
    uranus: makePlanetState({ id: 'uranus', terraformingPhase: 0 }),
    neptune: makePlanetState({ id: 'neptune', terraformingPhase: 0 }),
    pluto: makePlanetState({ id: 'pluto', terraformingPhase: 0 }),
  });
  planetUnlocksSignal.set({
    earth: { planetId: 'earth', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
    mercury: { planetId: 'mercury', status: 'mission_available', missionId: 'earth_launch_mercury_mission', firedFlags: [] },
    mars: { planetId: 'mars', status: 'locked', firedFlags: [] },
    venus: { planetId: 'venus', status: 'locked', firedFlags: [] },
    jupiter: { planetId: 'jupiter', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
    saturn: { planetId: 'saturn', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
    uranus: { planetId: 'uranus', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
    neptune: { planetId: 'neptune', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
    pluto: { planetId: 'pluto', status: 'unlocked', unlockedYear: 2033, firedFlags: [] },
  });
  TestBed.resetTestingModule();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('PlanetsMenuComponent', () => {
  it('renders the Moon as a child of Earth', () => {
    const component = setup('earth');
    const rows = component.rows();
    expect(rows.map((r) => r.id)).toEqual([
      'mercury', 'venus', 'earth', 'moon', 'mars',
      'jupiter', 'saturn', 'uranus', 'neptune',
    ]);
  });

  it('groups the orrery rows while keeping the selected Moon under Earth', () => {
    const component = setup('earth', true);
    expect(component.rows().map((row) => row.id)).toEqual([
      'inner-system', 'mercury', 'venus', 'earth', 'moon', 'mars',
      'outer-system', 'jupiter', 'saturn', 'uranus', 'neptune',
    ]);
    expect(component.rows().filter((row) => row.kind === 'group').map((row) => row.displayName))
      .toEqual(['Inner System', 'Outer System']);
  });

  it('hides moons until their parent planet is selected', () => {
    const component = setup();
    expect(component.rows().some((row) => row.kind === 'moon')).toBe(false);
  });

  it('Mercury row is mission available before transit starts', () => {
    const component = setup();
    const mercury = component.rows().find((r) => r.id === 'mercury')!;
    expect(mercury.status).toBe('mission');
    expect(mercury.phaseName).toBe('Mission available');
  });

  it('Mercury row shows arrival year while in transit', () => {
    planetUnlocksSignal.update((states) => ({
      ...states,
      mercury: { ...states['mercury'], status: 'in_transit', arrivalYear: 2037 },
    }));
    const component = setup();
    const mercury = component.rows().find((r) => r.id === 'mercury')!;
    expect(mercury.status).toBe('in_transit');
    expect(mercury.phaseName).toBe('En route - arrives Year 2037');
  });

  it('Mars phaseName is "Warming" when terraformingPhase = 2', () => {
    planetsSignal.set({
      earth: makePlanetState({ id: 'earth' }),
      mars: makePlanetState({ id: 'mars', terraformingPhase: 2 }),
      mercury: makePlanetState({ id: 'mercury' }),
      venus: makePlanetState({ id: 'venus' }),
    });
    planetUnlocksSignal.update((states) => ({
      ...states,
      mars: { ...states['mars'], status: 'unlocked', unlockedYear: 2057 },
    }));
    const component = setup();
    const mars = component.rows().find((r) => r.id === 'mars')!;
    expect(mars.phaseName).toBe('Warming');
  });

  it('Mars status is "flourishing" when terraformingPhase = 4 (last phase)', () => {
    planetsSignal.set({
      earth: makePlanetState({ id: 'earth' }),
      mars: makePlanetState({ id: 'mars', terraformingPhase: 4 }),
      mercury: makePlanetState({ id: 'mercury' }),
      venus: makePlanetState({ id: 'venus' }),
    });
    planetUnlocksSignal.update((states) => ({
      ...states,
      mars: { ...states['mars'], status: 'unlocked', unlockedYear: 2057 },
    }));
    const component = setup();
    const mars = component.rows().find((r) => r.id === 'mars')!;
    expect(mars.status).toBe('flourishing');
  });

  it('Earth status is "active" when terraformingPhase = 0 (never flourishing at phase 0)', () => {
    const component = setup();
    const earth = component.rows().find((r) => r.id === 'earth')!;
    expect(earth.status).toBe('active');
  });

  it('clicking Earth row selects Earth', () => {
    const component = setup();
    const selectedSpy = vi.fn<(v: string) => void>();
    planetSelected$.subscribe((v) => selectedSpy(v));

    component.onRowClick('earth');

    expect(selectedSpy).toHaveBeenCalledWith('earth');
  });

  it('clicking Moon row selects the Moon directly', () => {
    const component = setup('earth');
    const selectedSpy = vi.fn<(v: string) => void>();
    planetSelected$.subscribe((v) => selectedSpy(v));

    component.onRowClick('moon');

    expect(selectedSpy).toHaveBeenCalledWith('moon');
  });

  it('clicking locked Mercury row emits a locked cue instead of normal selection', () => {
    const component = setup();
    const selectedSpy = vi.fn<(v: string) => void>();
    const lockedSpy = vi.fn<(v: unknown) => void>();
    planetSelected$.subscribe((v) => selectedSpy(v));
    lockedPlanetSelected$.subscribe((v) => lockedSpy(v));

    component.onRowClick('mercury');

    expect(selectedSpy).not.toHaveBeenCalled();
    expect(lockedSpy).toHaveBeenCalledWith({
      planetId: 'mercury',
      status: 'mission_available',
      arrivalYear: undefined,
    });
  });

});
