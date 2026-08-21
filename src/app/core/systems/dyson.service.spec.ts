// @vitest-environment jsdom

import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { AudioService } from '@app/core/services/audio.service';
import { DebugService } from '@app/core/services/debug.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonService } from './dyson.service';
import { DYSON_ENERGY_PER_PANEL, TOTAL_PANELS_FOR_FULL_COVERAGE } from './dyson.config';
import {
  type DysonFakeOptions,
  type DysonGameStateFake,
  makeBuilding,
  makeDataFake,
  makeEventBusFake,
  makeGameStateFake,
  makeResources,
} from './dyson.service.spec-helpers';

interface DysonHarness {
  readonly service: DysonService;
  readonly gameState: DysonGameStateFake;
  readonly eventBus: ReturnType<typeof makeEventBusFake>;
}

function setup(
  options: DysonFakeOptions = {},
  panelBonus = 4e12,
  mercuryBaseAvailable = false,
): DysonHarness {
  const gameState = makeGameStateFake(options);
  const eventBus = makeEventBusFake();
  TestBed.configureTestingModule({
    providers: [
      DysonService,
      { provide: GameStateService, useValue: gameState },
      { provide: EventBusService, useValue: eventBus },
      { provide: DataService, useValue: makeDataFake(panelBonus) },
      { provide: AudioService, useValue: { isInitialised: () => false } },
      { provide: DebugService, useValue: { mercuryBaseAvailable: signal(mercuryBaseAvailable).asReadonly() } },
    ],
  });
  return { service: TestBed.inject(DysonService), gameState, eventBus };
}

describe('DysonService', () => {
  beforeEach(() => {
    vi.spyOn(Math, 'random').mockReturnValue(1);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('stays locked and produces no panels without an operational mass driver', () => {
    const { service, gameState } = setup({ hasMassDriver: false });

    service.processYear(2033);

    expect(service.hasOperationalMassDriver()).toBe(false);
    expect(gameState.setDysonState).not.toHaveBeenCalled();
  });

  it('adds panels and power after the mass driver becomes operational', () => {
    const { service, gameState, eventBus } = setup();
    const emitted: number[] = [];
    eventBus.dysonEnergyUpdated$.subscribe((watts) => emitted.push(watts));

    service.processYear(2033);

    const panels = 4e12;
    const coverage = panels / TOTAL_PANELS_FOR_FULL_COVERAGE * 100;
    const watts = panels * DYSON_ENERGY_PER_PANEL.basic;
    expect(gameState.setDysonState).toHaveBeenCalledWith(panels, coverage, watts, 0);
    expect(emitted).toEqual([watts]);
  });

  it('requires an operational factory', () => {
    const { service, gameState } = setup({ hasFactory: false });

    service.processYear(2033);

    expect(service.hasOperationalPanelFactory()).toBe(false);
    expect(gameState.setDysonState).not.toHaveBeenCalled();
  });

  it('uses one virtual factory and mass driver when the debug base is available', () => {
    const { service, gameState } = setup({ hasMassDriver: false, hasFactory: false }, 4e12, true);

    service.processYear(2033);

    expect(service.hasOperationalMassDriver()).toBe(true);
    expect(service.hasOperationalPanelFactory()).toBe(true);
    expect(gameState.setDysonState).toHaveBeenCalled();
  });

  it.each([
    ['surface construction', { buildings: [makeBuilding({ status: 'building' })] }],
    ['orbital construction', { queueBusy: true }],
  ])('pauses panel production during %s', (_label, options) => {
    const { service, gameState } = setup(options);

    service.processYear(2033);

    expect(service.dysonProductionPaused()).toBe(true);
    expect(gameState.setDysonState).not.toHaveBeenCalled();
  });

  it('scales with operational factories and the Dyson multiplier', () => {
    const { service, gameState } = setup({
      buildings: [makeBuilding()],
      multiplier: 2,
    }, 3e12);

    service.processYear(2033);

    const panels = 12e12;
    expect(gameState.setDysonState).toHaveBeenCalledWith(
      panels,
      panels / TOTAL_PANELS_FOR_FULL_COVERAGE * 100,
      panels * DYSON_ENERGY_PER_PANEL.basic, 0,
    );
  });

  it('does not multiply factory output when another mass driver is present', () => {
    const { service, gameState } = setup({
      buildings: [makeBuilding({ id: 'mass-driver-2', buildingId: 'mass_driver' })],
    });

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(
      4e12,
      4e12 / TOTAL_PANELS_FOR_FULL_COVERAGE * 100,
      4e12 * DYSON_ENERGY_PER_PANEL.basic, 0,
    );
  });

  it('caps the swarm at full coverage', () => {
    const { service, gameState } = setup({ panelCount: TOTAL_PANELS_FOR_FULL_COVERAGE - 1 });

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(
      TOTAL_PANELS_FOR_FULL_COVERAGE,
      100,
      TOTAL_PANELS_FOR_FULL_COVERAGE * DYSON_ENERGY_PER_PANEL.basic, 0,
    );
  });

  it('uses tier-specific energy output', () => {
    const { service, gameState } = setup({ panelCount: 10e12, tier: 'mid' });

    service.processYear(2033);

    const panels = 14e12;
    expect(gameState.setDysonState).toHaveBeenCalledWith(
      panels,
      panels / TOTAL_PANELS_FOR_FULL_COVERAGE * 100,
      panels * DYSON_ENERGY_PER_PANEL.mid, 0,
    );
  });

  it('applies basic-tier CME damage', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.001);
    const currentPanels = 10e12;
    const { service, gameState } = setup({ panelCount: currentPanels });

    service.processYear(2033);

    const panels = currentPanels + 4e12 - Math.round(currentPanels * 0.02);
    expect(gameState.setDysonState).toHaveBeenCalledWith(
      panels,
      panels / TOTAL_PANELS_FOR_FULL_COVERAGE * 100,
      panels * DYSON_ENERGY_PER_PANEL.basic, 0,
    );
  });

  it('emits each new coverage milestone once', () => {
    const currentPanels = Math.ceil(TOTAL_PANELS_FOR_FULL_COVERAGE * 0.1) - 4e12;
    const { service, gameState, eventBus } = setup({ panelCount: currentPanels });
    const emitted: string[] = [];
    eventBus.milestoneReached$.subscribe((id) => emitted.push(id));

    service.processYear(2033);

    expect(gameState.completeMilestone).toHaveBeenCalledWith('dyson_10_percent');
    expect(emitted).toContain('dyson_10_percent');
  });

  it('upgrades tiers, deducts resources, and recalculates existing output', () => {
    const { service, gameState } = setup({
      panelCount: 10e12,
      resources: makeResources({ rareMetals: 100 }),
    });

    service.upgradeTier('mid');

    expect(gameState.setDysonPanelTier).toHaveBeenCalledWith('mid');
    expect(gameState.updateMercuryResources).toHaveBeenCalledWith({ rareMetals: -50 });
    expect(gameState.setDysonState).toHaveBeenCalledWith(
      10e12,
      0,
      10e12 * DYSON_ENERGY_PER_PANEL.mid, 0,
    );
  });

  it('rejects skipped or unaffordable tier upgrades', () => {
    const { service, gameState } = setup({ resources: makeResources({ rareMetals: 10 }) });

    service.upgradeTier('hardened');
    service.upgradeTier('mid');

    expect(gameState.setDysonPanelTier).not.toHaveBeenCalled();
  });
});
