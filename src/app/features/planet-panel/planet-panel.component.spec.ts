import { TestBed, ComponentFixture } from '@angular/core/testing';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { PlanetPanelComponent } from './planet-panel.component';
import { GameStateService } from '@app/core/services/game-state.service';
import { DataService } from '@app/core/services/data.service';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import type { PlanetState, PlanetData } from '@app/core/models';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makePlanetState(overrides: Partial<PlanetState> = {}): PlanetState {
  return {
    id: 'earth',
    atmospherePressure: 1.0,
    temperatureCelsius: 15,
    terraformingPhase: 0,
    terraformingProgress: 0,
    terraformingChoices: {},
    lockedOutChoices: [],
    population: 1_000_000,
    hasBiodome: false,
    visualParams: {} as PlanetState['visualParams'],
    terraformStartYear: 2033,
    terraformEndYear: 2133,
    ...overrides,
  } as PlanetState;
}

function makePlanetData(id: string, phases: { displayName: string; description: string }[]): PlanetData {
  return {
    id: id as PlanetData['id'],
    displayName: id.charAt(0).toUpperCase() + id.slice(1),
    dossier: {
      subtitle: 'Test world',
      summary: 'Test dossier.',
      systemDesignation: 'SOL-X',
      gravityEarthG: 1,
      magneticFieldPercent: 50,
      radiationLevel: 'Low',
      radiationIndex: 0.1,
      terraformingStage: 0,
      stageLabels: ['Rock', 'Air', 'Water', 'Life', 'Civilisation'],
      stageIcons: Array.from({ length: 5 }, () => '/assets/svg/icons/terraforming-stage-bare.svg'),
      nextMilestone: 'Test milestone',
      currentProject: {
        name: 'Test project',
        description: 'Test project description.',
        progressPercent: 25,
        remainingYears: 10,
        energyGw: 1,
      },
    },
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
    visual: { baseColor: '#000000', layerTextures: {}, waterSpotUvs: [], greenSpotUvs: [] },
    phases,
  };
}

const EARTH_PHASES = [
  { displayName: 'Industrial Age', description: 'We are mastering the fundamentals.' },
  { displayName: 'Space Age', description: 'We have broken free of gravity.' },
];
const MARS_PHASES = [
  { displayName: 'Barren', description: 'Mars is a frozen desert.' },
  { displayName: 'Flourishing', description: 'Life takes root.' },
];

// ---------------------------------------------------------------------------
// Mock services
// ---------------------------------------------------------------------------

const planetsSignal = signal<Record<string, PlanetState>>({});
const terraformingSignal = signal<Record<string, unknown>>({});
const gameYearSignal = signal(2033);

const planetDataMap: Record<string, PlanetData> = {
  earth: makePlanetData('earth', EARTH_PHASES),
  mars:  makePlanetData('mars',  MARS_PHASES),
  venus: makePlanetData('venus', MARS_PHASES),
};

const mockGameState = {
  gameYear: gameYearSignal.asReadonly(),
  planets: planetsSignal.asReadonly(),
  terraforming: terraformingSignal.asReadonly(),
};
const mockData = {
  getPlanet: (id: string) => {
    const p = planetDataMap[id];
    if (!p) throw new Error(`Unknown planet in test: ${id}`);
    return p;
  },
  getMoonData: () => ({
    id: 'moon' as const,
    displayName: 'Moon',
    subtitle: 'Artemis Base',
    description: 'Test moon description.',
    facilities: [],
  }),
};
const mockTerraformingService = {
  getConditions: vi.fn((_planetId: string, _year: number) => null),
};

// ---------------------------------------------------------------------------
// Test setup
// ---------------------------------------------------------------------------

function setup(): ComponentFixture<PlanetPanelComponent> {
  TestBed.configureTestingModule({
    imports: [PlanetPanelComponent],
    providers: [
      { provide: GameStateService, useValue: mockGameState },
      { provide: DataService, useValue: mockData },
      { provide: TerraformingService, useValue: mockTerraformingService },
    ],
  });
  const fixture = TestBed.createComponent(PlanetPanelComponent);
  fixture.detectChanges();
  return fixture;
}

beforeEach(() => {
  planetsSignal.set({});
  terraformingSignal.set({});
  gameYearSignal.set(2033);
  mockTerraformingService.getConditions.mockReturnValue(null);
  TestBed.resetTestingModule();
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('PlanetPanelComponent', () => {
  // ── Visibility ──────────────────────────────────────────────────────────

  it('does not have .is-open on the host when planetId is null', () => {
    const fixture = setup();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList.contains('is-open')).toBe(false);
  });

  it('adds .is-open only after the selected planet finishes focusing', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList.contains('is-open')).toBe(false);

    fixture.componentRef.setInput('contentVisible', true);
    fixture.detectChanges();
    expect(host.classList.contains('is-open')).toBe(true);
  });

  // ── Locked planet ────────────────────────────────────────────────────────

  it('shows locked message when planetId is set but no runtime state exists', () => {
    // mars not in planetsSignal → locked
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.planet-panel__locked')).not.toBeNull();
    expect(el.querySelector('.planet-panel__content--inline')).toBeNull();
  });

  it('does not show locked message when planet is unlocked', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.planet-panel__locked')).toBeNull();
    expect(el.querySelector('.planet-panel__content--inline')).not.toBeNull();
  });

  // ── Header ───────────────────────────────────────────────────────────────

  it('replaces the phase block with the active project', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth', terraformingPhase: 0 }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.planet-panel__phase')).toBeNull();
    expect(el.querySelector('.planet-project')?.textContent).toContain('Test project');
  });

  // ── Unified tabless layout ───────────────────────────────────────────────

  it('renders Mars as an inline layout without tabs', () => {
    planetsSignal.set({ mars: makePlanetState({ id: 'mars' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.planet-panel__tabs')).toBeNull();
    expect(el.querySelector('.planet-panel__content--inline')).not.toBeNull();
  });

  it('renders Earth inline without tabs and without terraforming panel', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.planet-panel__tabs')).toBeNull();
    expect(el.querySelector('.planet-panel__content--inline')).not.toBeNull();
    expect(el.querySelector('app-terraforming-panel')).toBeNull();
  });

  it('opens terraforming controls in a modal for Venus', () => {
    planetsSignal.set({ venus: makePlanetState({ id: 'venus' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-terraforming-panel')).toBeNull();
    fixture.componentInstance.openProgrammeModal();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.planet-panel__modal')).not.toBeNull();
    expect(el.querySelector('app-terraforming-panel')).not.toBeNull();
  });

  // ── Close output ─────────────────────────────────────────────────────────

  it('emits closed output when close button is clicked', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.detectChanges();

    const closedSpy = vi.fn();
    fixture.componentInstance.closed.subscribe(closedSpy);

    const closeBtn = fixture.nativeElement.querySelector('.planet-panel__close') as HTMLButtonElement;
    closeBtn.click();

    expect(closedSpy).toHaveBeenCalledOnce();
  });

  // ── initial-load class ───────────────────────────────────────────────────

  it('does not use a timer-backed initial-load class', () => {
    planetsSignal.set({ earth: makePlanetState({ id: 'earth' }) });
    const fixture = setup();
    fixture.componentRef.setInput('planetId', 'earth');
    fixture.componentRef.setInput('contentVisible', true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList.contains('initial-load')).toBe(false);
  });
});
