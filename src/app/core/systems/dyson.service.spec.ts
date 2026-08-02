import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonService } from './dyson.service';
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

function setup(options: DysonFakeOptions = {}, panelBonus = 0): DysonHarness {
  const gameState = makeGameStateFake(options);
  const eventBus = makeEventBusFake();
  TestBed.configureTestingModule({
    providers: [
      DysonService,
      { provide: GameStateService, useValue: gameState },
      { provide: EventBusService, useValue: eventBus },
      { provide: DataService, useValue: makeDataFake(panelBonus) },
    ],
  });
  return { service: TestBed.inject(DysonService), gameState, eventBus };
}

describe('DysonService', () => {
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

    expect(gameState.setDysonState).toHaveBeenCalledWith(2, 0.2, 2e12);
    expect(emitted).toEqual([2e12]);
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

  it('applies operational building bonuses and the Dyson multiplier', () => {
    const { service, gameState } = setup({
      buildings: [makeBuilding()],
      multiplier: 2,
    }, 3);

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(10, 1, 1e13);
    expect(gameState.updateMercuryResources).toHaveBeenCalledWith({ commonOre: -10 });
  });

  it('limits production to available ore', () => {
    const { service, gameState } = setup({ resources: makeResources({ commonOre: 1 }) });

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(1, 0.1, 1e12);
  });

  it('caps the swarm at full coverage', () => {
    const { service, gameState } = setup({ panelCount: 999 });

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(1000, 100, 1e15);
  });

  it('uses tier-specific energy output', () => {
    const { service, gameState } = setup({ panelCount: 10, tier: 'mid' });

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(12, 1.2, 3e13);
  });

  it('applies basic-tier CME damage', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.001);
    const { service, gameState } = setup({ panelCount: 100 });

    service.processYear(2033);

    expect(gameState.setDysonState).toHaveBeenCalledWith(100, 10, 1e14);
  });

  it('emits each new coverage milestone once', () => {
    const { service, gameState, eventBus } = setup({ panelCount: 99 });
    const emitted: string[] = [];
    eventBus.milestoneReached$.subscribe((id) => emitted.push(id));

    service.processYear(2033);

    expect(gameState.completeMilestone).toHaveBeenCalledWith('dyson_10_percent');
    expect(emitted).toContain('dyson_10_percent');
  });

  it('upgrades tiers, deducts resources, and recalculates existing output', () => {
    const { service, gameState } = setup({
      panelCount: 10,
      resources: makeResources({ rareMetals: 100 }),
    });

    service.upgradeTier('mid');

    expect(gameState.setDysonPanelTier).toHaveBeenCalledWith('mid');
    expect(gameState.updateMercuryResources).toHaveBeenCalledWith({ rareMetals: -50 });
    expect(gameState.setDysonState).toHaveBeenCalledWith(10, 0, 2.5e13);
  });

  it('rejects skipped or unaffordable tier upgrades', () => {
    const { service, gameState } = setup({ resources: makeResources({ rareMetals: 10 }) });

    service.upgradeTier('hardened');
    service.upgradeTier('mid');

    expect(gameState.setDysonPanelTier).not.toHaveBeenCalled();
  });
});
