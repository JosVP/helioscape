import { TestBed } from '@angular/core/testing';
import type { SerializedGameState, TerraformingPhase } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makePlanetState, makeTerraformingState } from '../terraforming.service.spec-fixtures';
import { TerraformingActionService } from './terraforming-action.service';
import { TerraformingActionTransitService } from './terraforming-action-transit.service';
import { TerraformingEnvironmentService } from './terraforming-environment.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
import { TerraformingRequirementService } from './terraforming-requirement.service';

function setup() {
  const phase: TerraformingPhase = {
    id: 'warming', name: 'Warming', order: 0, planetId: 'mars', type: 'standard',
    requiresChoice: true, narratorDescription: 'We warm Mars.',
    baseDurationYears: { min: 20, max: 20 }, prerequisitePhaseIds: [],
    completionCriteria: { type: 'progress_fraction', threshold: 1 },
    choices: ['first', 'second'].map((id) => ({ id, name: id, description: 'We begin.',
      cost: {}, durationModifier: 1, isIrreversible: false })),
    boosts: [], events: [], visualTargets: {},
    conditionEffectFields: ['temperatureCelsius', 'pressureAtm', 'oceanCoveragePercent',
      'o2Percent', 'co2Percent', 'n2Percent'],
    conditionTargets: { default: {
      temperatureCelsius: 20, pressureAtm: 1, oceanCoveragePercent: 50,
      o2Percent: 20, co2Percent: 5, n2Percent: 75, solarDayEarthDays: 1,
    } },
  };
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: { getTerraformingPlanet: () => ({ phases: [phase] }) } },
    { provide: DebugService, useValue: { bypassTerraformingRequirements: () => true } },
    { provide: TerraformingActionTransitService, useValue: {} },
    { provide: TerraformingRequirementService, useValue: {} },
    { provide: TerraformingProgressionService, useValue: {
      recalcEffectiveDuration: vi.fn((planetId: string) =>
        TestBed.inject(GameStateService).updateTerraformingEffectiveDuration(planetId, 20)),
    } },
  ] });
  const state = TestBed.inject(GameStateService);
  state.hydrate({ ...state.serialise(), gameYear: 2050,
    colonization: currentSaveFixture(2050).colonization,
    planets: { mars: makePlanetState({ temperatureCelsius: -40, atmospherePressure: 0.2,
      waterCoveragePercent: 10, oxygenPercent: 2, carbonDioxidePercent: 90,
      nitrogenPercent: 8 }) },
    terraforming: { mars: makeTerraformingState({ currentPhaseId: phase.id,
      phaseStartYear: 2033, phaseStartConditions: { temperatureCelsius: -100,
        pressureAtm: 0, oceanCoveragePercent: 0, o2Percent: 0, co2Percent: 100,
        n2Percent: 0, solarDayEarthDays: 1 } }) },
  });
  const service = TestBed.inject(TerraformingActionService);
  const environment = TestBed.inject(TerraformingEnvironmentService);
  const renderYear = (year: number): void =>
    environment.applyPhase('mars', phase, state.terraforming()['mars'], year);
  return { state, service, environment, renderYear };
}

describe('TerraformingActionService stable activation conditions', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('captures canonical conditions at choice activation, not phase entry', () => {
    const { state, service, environment, renderYear } = setup();
    const current = environment.getConditions('mars');
    service.applyChoice('mars', 'first');
    expect(state.terraforming()['mars']).toMatchObject({
      phaseStartYear: 2050, effectivePhaseDuration: 20, phaseStartConditions: current,
    });
    expect(state.planets()['mars']?.terraformingChoices['first']?.startedYear).toBe(2050);

    renderYear(2060);
    expect(environment.getConditions('mars')).toMatchObject({
      temperatureCelsius: -10, pressureAtm: expect.closeTo(0.6), oceanCoveragePercent: 30,
      o2Percent: 11, co2Percent: 47.5, n2Percent: 41.5,
    });
  });

  it('dates research-triggered phase activation at its processed year', () => {
    const { state, service } = setup();
    service.applyChoice('mars', 'first', undefined, 2040);
    expect(state.terraforming()['mars']?.phaseStartYear).toBe(2040);
    expect(state.planets()['mars']?.terraformingChoices['first']?.startedYear).toBe(2040);
  });

  it('records phase completion at the supplied year and preserves the first completion', () => {
    const { state } = setup();
    state.markTerraformingPhaseComplete('mars', 'warming', 2040);
    state.markTerraformingPhaseComplete('mars', 'warming', 2050);
    expect(state.terraforming()['mars']?.completedPhaseYears['warming']).toBe(2040);
  });

  it('defaults phase completion date to the current game year', () => {
    const { state } = setup();
    state.markTerraformingPhaseComplete('mars', 'warming');
    expect(state.terraforming()['mars']?.completedPhaseYears['warming']).toBe(2050);
  });

  it('gives identical sequential, direct-year, and hydrated snapshot conditions', () => {
    const { state, service, environment, renderYear } = setup();
    service.applyChoice('mars', 'first');
    const initial: SerializedGameState = JSON.parse(JSON.stringify(state.serialise()));
    for (let year = 2051; year <= 2065; year++) renderYear(year);
    const sequential = environment.getConditions('mars');
    state.hydrate(initial);
    renderYear(2065);
    expect(environment.getConditions('mars')).toEqual(sequential);
    state.hydrate(initial);
    for (let year = 2051; year <= 2058; year++) renderYear(year);
    const midway: SerializedGameState = JSON.parse(JSON.stringify(state.serialise()));
    state.hydrate(midway);
    expect(state.terraforming()['mars'].phaseStartConditions)
      .toEqual(initial.terraforming['mars'].phaseStartConditions);
    renderYear(2065);
    expect(environment.getConditions('mars')).toEqual(sequential);
  });

  it('never rebases activation conditions on duplicates or later choices', () => {
    const { state, service, renderYear } = setup();
    service.applyChoice('mars', 'first');
    const baseline = state.terraforming()['mars'].phaseStartConditions;
    renderYear(2060);
    state.hydrate({ ...state.serialise(), gameYear: 2060 });
    service.applyChoice('mars', 'first');
    service.applyChoice('mars', 'second');
    expect(state.terraforming()['mars'].phaseStartYear).toBe(2050);
    expect(state.terraforming()['mars'].phaseStartConditions).toBe(baseline);
  });
});