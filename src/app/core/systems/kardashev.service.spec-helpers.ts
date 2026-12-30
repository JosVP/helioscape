import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import type { ColonizationState, PlanetState, TechEffect } from '@app/core/models';
import type { KardashevMilestone } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';
import { KardashevService } from './kardashev.service';
import { TechTreeService } from './tech-tree.service';
import { createInitialColonization } from '../services/game-state/colonization-state.reducer';
import { marsColonization, venusColonization } from '../testing/colonization-test-data';
import type { ColonizationPlanetDefinition } from '../models/colonization.model';

export interface KardashevGameStateOptions {
  readonly gameYear?: number;
  readonly dysonCoveragePercent?: number;
  readonly completedTechs?: string[];
  readonly completedMilestones?: string[];
  readonly planets?: Record<string, PlanetState>;
  readonly colonization?: ColonizationState;
}

export function makeKardashevPlanet(overrides: Partial<PlanetState> = {}): PlanetState {
  return {
    id: 'mars', atmospherePressure: 0.006, temperatureCelsius: -60,
    terraformingPhase: 0, terraformingProgress: 0, terraformingChoices: {},
    lockedOutChoices: [], population: 0, hasBiodome: false,
    visualParams: { waterGrowthRadius: 0, waterOpacity: 0, greenGrowthRadius: 0,
      greenOpacity: 0, lavaOpacity: 0.8, lavaHueShift: 0, cloudOpacity: 0.3,
      atmosphereDensity: 0.1, atmosphereColor: '#c1440e', cloudRotationSpeed: 0.001,
      axisSpinSpeed: 0.002, axisRotationDirection: 'prograde', cityLightsIntensity: 0 },
    terraformStartYear: 2033, terraformEndYear: 2033, ...overrides,
  };
}

export function makeKardashevMilestone(
  overrides: Partial<KardashevMilestone> = {}): KardashevMilestone {
  return { id: 'type_1', displayName: 'Type I Civilisation',
    description: 'We have learned to draw on our star.',
    conditions: ['fusion_science_completed', 'dyson_15_percent'],
    approximateYearRange: 'Year 80-120',
    effects: [{ type: 'emit_event', eventId: 'ce_type1_reached' } as TechEffect],
    ...overrides };
}

export function createKardashevTestContext(options: KardashevGameStateOptions = {},
  milestones: KardashevMilestone[] = []) {
  const year = signal(options.gameYear ?? 2033);
  const coverage = signal(options.dysonCoveragePercent ?? 0);
  const techs = signal(options.completedTechs ?? []);
  const completed = signal(options.completedMilestones ?? []);
  const planets = signal(options.planets ?? {});
  const colonization = signal(options.colonization ?? createInitialColonization(
    [marsColonization, venusColonization] as unknown as ColonizationPlanetDefinition[], year()));
  const gameState = {
    gameYear: year.asReadonly(), dysonCoveragePercent: coverage.asReadonly(),
    completedTechs: techs.asReadonly(), completedMilestones: completed.asReadonly(),
    planets: planets.asReadonly(), colonization: colonization.asReadonly(), setKardashevLevel: vi.fn(),
    completeMilestone: vi.fn((id: string) => completed.update((values) => [...values, id])),
  };
  const data = { getAllMilestones: vi.fn(() => milestones) };
  const eventBus = { milestoneReached$: new Subject<string>() };
  const techTree = { applyEffects: vi.fn() };
  const coordinator = { registerYearProcessor: vi.fn() };
  TestBed.configureTestingModule({ providers: [KardashevService,
    { provide: GameStateService, useValue: gameState },
    { provide: DataService, useValue: data },
    { provide: EventBusService, useValue: eventBus },
    { provide: SimulationYearCoordinatorService, useValue: coordinator },
    { provide: TechTreeService, useValue: techTree }] });
  return { service: TestBed.inject(KardashevService), gameState, data, eventBus, techTree };
}
