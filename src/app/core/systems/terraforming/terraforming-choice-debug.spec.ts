import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { TerraformingChoiceDefinition, TerraformingPhase } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LogisticsService } from '../logistics.service';
import { MercuryBuildService } from '../mercury-build.service';
import { makePlanetState, makeTerraformingState } from '../terraforming.service.spec-helpers';
import { TerraformingActionService } from './terraforming-action.service';
import { TerraformingActionTransitService } from './terraforming-action-transit.service';
import { TerraformingCostService } from './terraforming-cost.service';
import { TerraformingProgressionService } from './terraforming-progression.service';
function setup(bypass = true) {
  const enabled = signal(bypass);
  const choice: TerraformingChoiceDefinition = {
    id: 'debug_choice', name: 'Test choice', description: 'We begin.',
    cost: { commonOre: 100, rareMetals: 10, polarVolatiles: 5, dysonPercent: 2 },
    availableFromYear: 2200, prerequisiteActionIds: ['missing_action'],
    prerequisiteCrossFlags: ['missing_flag'],
    requiredInfrastructure: [{ componentId: 'test_driver', targetId: 'mars' }],
    durationModifier: 0.8, isIrreversible: false, setsFlag: 'choice_applied',
  };
  const phase: TerraformingPhase = {
    id: 'mars_phase_1_warming', name: 'Warming', order: 0, planetId: 'mars',
    type: 'standard', requiresChoice: true, narratorDescription: 'We begin.',
    baseDurationYears: { min: 10, max: 10 }, prerequisitePhaseIds: [],
    completionCriteria: { type: 'progress_fraction', threshold: 1 },
    choices: [choice], boosts: [], events: [], visualTargets: {}, conditionTargets: {},
  };
  const operational = signal(false);
  const recalcEffectiveDuration = vi.fn();
  const queueComponent = vi.fn((componentId: string): boolean => {
    const state = TestBed.inject(GameStateService);
    state.updateMercuryResources({ commonOre: -1 });
    state.enqueueMercuryComponent({ id: `debug-${componentId}`, componentId, targetPlanet: 'mars',
      paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
      progressYears: 0, totalYears: 4 });
    return true;
  });
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: {
      getTerraformingPlanet: () => ({ phases: [phase] }),
      getMercuryComponent: () => ({ displayName: 'Test driver',
        cost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 } }),
    } },
    { provide: DebugService, useValue: { bypassTerraformingRequirements: enabled } },
    { provide: TerraformingActionTransitService, useValue: {} },
    { provide: TerraformingProgressionService, useValue: { recalcEffectiveDuration } },
    { provide: LogisticsService, useValue: { isOperational: () => operational() } },
    { provide: MercuryBuildService, useValue: { queueComponent,
      countQueuedAndBuilt: () => TestBed.inject(GameStateService).mercuryBuildQueue().length,
    } },
  ] });
  const state = TestBed.inject(GameStateService);
  state.hydrate({ ...state.serialise(), gameYear: 2033, planets: { mars: makePlanetState() },
    colonization: currentSaveFixture(2033).colonization,
    mercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    terraforming: { mars: makeTerraformingState() },
  });
  const deductCost = vi.spyOn(TestBed.inject(TerraformingCostService), 'deductCost');
  const applied = vi.spyOn(TestBed.inject(EventBusService).terraformingChoiceApplied$, 'next');
  const service = TestBed.inject(TerraformingActionService);
  const apply = (): void => service.applyChoice('mars', phase.id, choice.id);
  const clearGates = (): void => {
    delete choice.availableFromYear;
    choice.prerequisiteActionIds = [];
    choice.prerequisiteCrossFlags = [];
  };
  return { state, service, choice, phase, apply, clearGates, enabled, operational,
    deductCost, applied, queueComponent, recalcEffectiveDuration };
}
describe('TerraformingActionService debug choice bypass', () => {
  beforeEach(() => TestBed.resetTestingModule());
  for (const queued of [false, true]) {
    it(`commits once cost-free without altering infrastructure (existing queue: ${queued})`, () => {
      const { state, service, choice, apply, deductCost, queueComponent,
        applied, recalcEffectiveDuration } = setup();
      if (queued) state.enqueueMercuryComponent({ id: 'existing-driver', componentId: 'test_driver',
        paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 },
        targetPlanet: 'mars', progressYears: 2, totalYears: 4 });
      const queue = state.mercuryBuildQueue();
      expect(service.canAffordChoice('mars', choice.id)).toBe(true);
      expect(service.getChoiceBlockers('mars', choice.id)).toEqual([]);
      apply();
      apply();
      expect(state.terraforming()['mars']?.activeChoiceIds).toEqual([choice.id]);
      expect(state.terraforming()['mars']?.crossPlanetFlagsSet).toEqual(['choice_applied']);
      expect(state.planets()['mars']?.terraformingChoices[choice.id]).toBeDefined();
      expect(state.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
      expect(state.mercuryBuildQueue()).toBe(queue);
      expect(queueComponent).not.toHaveBeenCalled();
      expect(deductCost).not.toHaveBeenCalled();
      expect(applied).toHaveBeenCalledExactlyOnceWith({ planetId: 'mars', choiceId: choice.id });
      expect(recalcEffectiveDuration).toHaveBeenCalledOnce();
    });
  }
  it('retains permanent locks in affordability, blockers, and application', () => {
    const { state, service, choice, apply, applied, deductCost } = setup();
    state.lockOutTerraformingChoices('mars', [choice.id]);
    expect(service.canAffordChoice('mars', choice.id)).toBe(false);
    expect(service.getChoiceBlockers('mars', choice.id)).toEqual(['This choice is permanently locked']);
    apply();
    expect(state.terraforming()['mars']?.activeChoiceIds).toEqual([]);
    expect(applied).not.toHaveBeenCalled();
    expect(deductCost).not.toHaveBeenCalled();
  });
  it('rejects unknown choices, wrong phases, and missing planet state', () => {
    const { state, service, choice, phase, apply, applied, queueComponent } = setup();
    expect(service.canAffordChoice('mars', 'unknown')).toBe(false);
    expect(service.getChoiceBlockers('mars', 'unknown')).toEqual(['Unknown choice']);
    service.applyChoice('mars', phase.id, 'unknown');
    service.applyChoice('unknown', phase.id, choice.id);
    service.applyChoice('mars', 'unknown_phase', choice.id);
    state.setTerraformingPhase('mars', 'later_phase', 2033, 10);
    apply();
    expect(service.canAffordChoice('mars', choice.id)).toBe(false);
    expect(state.terraforming()['mars']?.activeChoiceIds).toEqual([]);
    expect(applied).not.toHaveBeenCalled();
    expect(queueComponent).not.toHaveBeenCalled();
  });
  it('restores prerequisite and year blockers as soon as bypass is disabled', () => {
    const { service, choice, enabled, apply, applied, queueComponent } = setup();
    enabled.set(false);
    expect(service.canAffordChoice('mars', choice.id)).toBe(false);
    expect(service.getChoiceBlockers('mars', choice.id)).toEqual(expect.arrayContaining([
      'Complete action: missing_action', 'Required action flag not set: missing_flag',
      'Available from year 2200',
    ]));
    apply();
    expect(applied).not.toHaveBeenCalled();
    expect(queueComponent).not.toHaveBeenCalled();
  });
  it('keeps normal resource checks and deductions when bypass is false', () => {
    const { state, service, choice, clearGates, operational, apply, deductCost, applied } = setup(false);
    clearGates();
    operational.set(true);
    choice.cost = { commonOre: 100, rareMetals: 10, polarVolatiles: 5 };
    expect(service.canAffordChoice('mars', choice.id)).toBe(false);
    apply();
    expect(applied).not.toHaveBeenCalled();
    state.updateMercuryResources({ commonOre: 100, rareMetals: 10, polarVolatiles: 5 });
    expect(service.canAffordChoice('mars', choice.id)).toBe(true);
    apply();
    apply();
    expect(deductCost).toHaveBeenCalledExactlyOnceWith(choice.cost);
    expect(applied).toHaveBeenCalledOnce();
    expect(state.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  });
  it('preserves normal infrastructure queuing without committing or double-enqueuing', () => {
    const { state, service, choice, clearGates, apply, queueComponent, applied, deductCost } = setup(false);
    clearGates();
    state.updateMercuryResources({ commonOre: 100 });
    expect(service.canAffordChoice('mars', choice.id)).toBe(false);
    apply();
    apply();
    expect(queueComponent).toHaveBeenCalledExactlyOnceWith('test_driver', 'mars');
    expect(state.mercuryBuildQueue()).toHaveLength(1);
    expect(applied).not.toHaveBeenCalled();
    expect(deductCost).not.toHaveBeenCalled();
  });
  it('keeps source assignments immutable under bypass without blocking same-source reuse or Callisto', () => {
    const { state, service, choice, phase, apply, applied, deductCost,
      queueComponent, recalcEffectiveDuration } = setup();
    state.hydrate({ ...state.serialise(), planets: {
      mars: makePlanetState({ waterCoveragePercent: 0 }),
      venus: makePlanetState({ id: 'venus', waterCoveragePercent: 0 }) }, terraforming: { ...state.terraforming(),
      venus: makeTerraformingState({ planetId: 'venus', phaseStartYear: 2000, venusOpeningDecision: 'wild' }) } });
    phase.choices.push({ ...choice, id: 'asteroid_config', asteroidWaterConfig: {
      transitYears: 8, mineralCostPerUnit: 50, waterTargetKm3: 1000, waterCapKm3: 2700,
      boostSteps: [5], controlledCoverageCap: { min: 48, max: 52 },
    } });
    choice.jovianExportConfig = { source: 'ganymede', destination: 'mars', extractionRate: 40,
      requiredWaterTarget: 1000, safetyRating: 2, outputRating: 5 };
    apply();
    expect(state.jovianExportNetworks().ganymede.destination).toBe('mars');
    applied.mockClear();
    recalcEffectiveDuration.mockClear();
    choice.jovianExportConfig = { ...choice.jovianExportConfig, destination: 'venus' };
    const before = state.serialise();
    expect(service.canAffordChoice('venus', choice.id)).toBe(false);
    expect(service.getChoiceBlockers('venus', choice.id)).toEqual(['ganymede export is already assigned to mars']);
    service.applyChoice('venus', phase.id, choice.id);
    expect({ ...state.serialise(), saveTimestamp: before.saveTimestamp }).toEqual(before);
    expect(applied).not.toHaveBeenCalled();
    expect(recalcEffectiveDuration).not.toHaveBeenCalled();
    expect(deductCost).not.toHaveBeenCalled();
    expect(queueComponent).not.toHaveBeenCalled();
    const reuse: TerraformingChoiceDefinition = { ...choice, id: 'reuse_ganymede', jovianExportConfig: {
      ...choice.jovianExportConfig, destination: 'mars' } };
    phase.choices.push(reuse);
    expect(service.canAffordChoice('mars', reuse.id)).toBe(true);
    expect(service.getChoiceBlockers('mars', reuse.id)).toEqual([]);
    service.applyChoice('mars', phase.id, reuse.id);
    expect(state.terraforming()['mars']?.activeChoiceIds).toContain(reuse.id);
    choice.jovianExportConfig = { ...choice.jovianExportConfig, source: 'callisto' };
    expect(service.canAffordChoice('venus', choice.id)).toBe(true);
    expect(service.getChoiceBlockers('venus', choice.id)).toEqual([]);
    service.applyChoice('venus', phase.id, choice.id);
    expect(state.jovianExportNetworks().callisto.destination).toBe('venus');
    expect(state.terraforming()['venus']?.activeChoiceIds).toEqual([choice.id]);
    expect(state.jovianExportNetworks().ganymede).toEqual(before.jovianExportNetworks.ganymede);
    expect(deductCost).not.toHaveBeenCalled();
    expect(queueComponent).not.toHaveBeenCalled();
  });
});