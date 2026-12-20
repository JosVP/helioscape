import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { TerraformingChoiceDefinition, TerraformingPhase } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { DebugService } from '@app/core/services/debug.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { TerraformingService } from '@app/core/systems/terraforming.service';
import { makeTerraformingState } from '@app/core/systems/terraforming.service.spec-helpers';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TerraformingChoicePanelComponent, formatCost, formatDurationImpact,
  hasQueueableInfrastructureBlocker,
} from './terraforming-choice-panel.component';

function mount(bypass = true, oneSecond = true) {
  const bypassEnabled = signal(bypass);
  const timingEnabled = signal(oneSecond);
  const affordable = signal(bypass);
  const blockers = signal<string[]>([]);
  const choice: TerraformingChoiceDefinition = {
    id: 'test_choice', name: 'Test choice', description: 'We warm our world.',
    cost: { commonOre: 100, rareMetals: 10, polarVolatiles: 5, dysonPercent: 2 },
    availableFromYear: 2200, durationModifier: 0.8, isIrreversible: false,
    requiredInfrastructure: [{ componentId: 'test_driver', targetId: 'mars' }],
  };
  const phase: TerraformingPhase = {
    id: 'mars_phase_1_warming', name: 'Warming', order: 0, planetId: 'mars',
    type: 'standard', narratorDescription: 'We begin.', baseDurationYears: { min: 10, max: 10 },
    completionCriteria: { type: 'progress_fraction', threshold: 1 }, prerequisitePhaseIds: [],
    choices: [choice], boosts: [], events: [], visualTargets: {}, conditionTargets: {},
  };
  const facade = {
    canAffordChoice: vi.fn(() => affordable()), getChoiceBlockers: vi.fn(() => blockers()),
    applyChoice: vi.fn(), queueChoiceInfrastructure: vi.fn(),
  };
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: {
      getTerraformingPlanet: () => ({ phases: [phase] }),
      getMercuryComponent: () => ({ displayName: 'Test driver', buildTimeYears: 4 }),
      getMercuryDestination: () => ({ displayName: 'Mars' }),
    } },
    { provide: DebugService, useValue: {
      bypassTerraformingRequirements: bypassEnabled, oneSecondTerraforming: timingEnabled,
    } },
    { provide: TerraformingService, useValue: facade },
  ] });
  const state = TestBed.inject(GameStateService);
  state.hydrate({ ...state.serialise(), gameYear: 2033,
    colonization: currentSaveFixture(2033).colonization,
    mercuryResources: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    terraforming: { mars: makeTerraformingState() },
  });
  const fixture = TestBed.createComponent(TerraformingChoicePanelComponent);
  fixture.componentRef.setInput('planetId', 'mars');
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const button = (): HTMLButtonElement => {
    const element = host.querySelector<HTMLButtonElement>('.choice-panel__commit-btn');
    if (!element) throw new Error('Expected choice Commit button');
    return element;
  };
  return { fixture, host, button, state, facade, blockers, affordable,
    bypassEnabled, timingEnabled, choice };
}

describe('TerraformingChoicePanelComponent debug requirements', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('enables a cost-free debug Commit with zero resources and a future year', () => {
    const { fixture, host, button, facade, state } = mount();
    expect(button().disabled).toBe(false);
    expect(fixture.componentInstance.choiceVMs()[0]?.missingLines).toEqual([]);
    expect(host.textContent).toContain('bypass terraforming requirements');
    expect(host.textContent).toContain('cost-free');
    expect(host.textContent).toContain('one second of active play');
    button().click();
    expect(facade.applyChoice).toHaveBeenCalledExactlyOnceWith(
      'mars', 'mars_phase_1_warming', 'test_choice',
    );
    expect(facade.queueChoiceInfrastructure).not.toHaveBeenCalled();
    expect(state.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  });

  it('retains the permanent lock and its explanation during bypass', () => {
    const { fixture, host, button, blockers, affordable, facade } = mount();
    blockers.set(['This choice is permanently locked']);
    affordable.set(false);
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
    expect(host.textContent).toContain('This choice is permanently locked');
    button().click();
    expect(facade.applyChoice).not.toHaveBeenCalled();
  });

  it('requires authoritative affordability even when no missing lines remain', () => {
    const { fixture, button, affordable } = mount();
    affordable.set(false);
    fixture.detectChanges();
    expect(fixture.componentInstance.choiceVMs()[0]?.missingLines).toEqual([]);
    expect(button().disabled).toBe(true);
  });

  it('does not mask facade blockers even when affordability is true', () => {
    const { fixture, button, blockers } = mount();
    blockers.set(['This choice is permanently locked']);
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
  });

  it('restores resource/year checks when bypass switches off independently of timing', () => {
    const { fixture, host, button, bypassEnabled } = mount();
    bypassEnabled.set(false);
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
    expect(host.textContent).toContain('100 ore required (0 available)');
    expect(host.textContent).toContain('10 rare metals required (0 available)');
    expect(host.textContent).toContain('5 volatiles required (0 available)');
    expect(host.textContent).toContain('2% Dyson coverage required (0% available)');
    expect(host.textContent).toContain('Available from year 2200');
    expect(host.textContent).not.toContain('cost-free');
    expect(host.textContent).toContain('one second of active play');
  });

  it('shows no debug notice with both flags off and commits a normally affordable choice', () => {
    const { fixture, host, button, choice, state, affordable, facade } = mount(false, false);
    state.updateMercuryResources({ commonOre: 100, rareMetals: 10, polarVolatiles: 5 });
    choice.cost = { commonOre: 100, rareMetals: 10, polarVolatiles: 5 };
    choice.availableFromYear = 2033;
    affordable.set(true);
    fixture.detectChanges();
    expect(host.textContent).not.toContain('Debug:');
    expect(button().disabled).toBe(false);
    button().click();
    expect(facade.applyChoice).toHaveBeenCalledOnce();
  });

  it('requires confirmation before activating water harvesting', () => {
    const { fixture, host, button, choice, facade } = mount();
    choice.jovianExportConfig = {
      source: 'europa', destination: 'mars', extractionRate: 30,
      requiredWaterTarget: 1000, safetyRating: 3, outputRating: 4,
    };
    button().click();
    fixture.detectChanges();
    expect(facade.applyChoice).not.toHaveBeenCalled();
    expect(host.textContent).toContain('could threaten possible life or compromise evidence');
    const cancel = host.querySelector<HTMLButtonElement>('.choice-panel__requirement-commit');
    if (!cancel) throw new Error('Expected cancel button');
    cancel.click();
    fixture.detectChanges();
    expect(facade.applyChoice).not.toHaveBeenCalled();
    button().click();
    fixture.detectChanges();
    button().click();
    expect(facade.applyChoice).toHaveBeenCalledExactlyOnceWith(
      'mars', 'mars_phase_1_warming', 'test_choice',
    );
  });

  it('preserves existing delivery display without queuing infrastructure during bypass', () => {
    const { fixture, host, state, facade } = mount(true, false);
    state.enqueueMercuryComponent({
      id: 'test-driver-queue', componentId: 'test_driver', targetPlanet: 'mars',
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      progressYears: 2, totalYears: 4,
    });
    fixture.detectChanges();
    expect(host.textContent).toContain('Building Test driver on Mercury');
    expect(host.textContent).not.toContain('one second of active play');
    expect(host.querySelector('.choice-panel__requirement-commit')).toBeNull();
    fixture.componentInstance.queueRequirements('test_choice');
    expect(facade.queueChoiceInfrastructure).not.toHaveBeenCalled();
    expect(state.mercuryBuildQueue()).toHaveLength(1);
    state.addTerraformingChoiceNew('mars', 'test_choice');
    fixture.detectChanges();
    expect(host.querySelector('.choice-panel__commit-btn')).toBeNull();
    expect(host.textContent).toContain('Active ✓');
  });

  it('keeps existing formatter exports available through the component', () => {
    expect(formatCost({})).toBe('Free');
    expect(formatCost({ rareMetals: 5 })).toBe('5 rare metals');
    expect(formatDurationImpact(0.8)).toBe('−20% duration');
    expect(formatDurationImpact(1)).toBe('');
  });
});

describe('hasQueueableInfrastructureBlocker', () => {
  it('enables the one-click queue action for real infrastructure blockers', () => {
    expect(hasQueueableInfrastructureBlocker([
      'Requires Ice Extraction Complex for ganymede (build and dispatch it from Mercury)',
      'Requires Mass Driver Package for ganymede (build and dispatch it from Mercury)',
    ])).toBe(true);
  });

  it('does not treat resource or assignment blockers as queueable equipment', () => {
    expect(hasQueueableInfrastructureBlocker([
      '6% Dyson coverage required (4% available)',
      'ganymede export is already assigned to venus',
    ])).toBe(false);
  });
});
