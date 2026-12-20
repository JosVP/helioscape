import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expandMarsIntoDeficit, prepareMarsVerticalSlice } from './colonization-mars-vertical-slice.fixture';

describe('Plan12 live Mars vertical slice', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });

  it('funds founding and growth, balances local production, and retains civilization through deficit', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    vi.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
    const scenario = prepareMarsVerticalSlice();
    expect(scenario.firstFoundingValid).toBe(true);
    expect(scenario.productionCoverage.food).toBeGreaterThanOrEqual(1);
    expect(scenario.productionCoverage.minerals).toBeGreaterThanOrEqual(1);
    expect(scenario.productionCoverage.components).toBeGreaterThanOrEqual(1);
    expect(scenario.civilization).not.toBeNull();
    expect(scenario.terraformingCompletion).toBeNull();

    scenario.game.reset();
    scenario.game.hydrate(scenario.saved);
    expect(scenario.game.serialise()).toEqual(scenario.saved);

    const deficit = expandMarsIntoDeficit(scenario);
    expect(deficit.unmet).not.toEqual({ food: 0, minerals: 0, components: 0 });
    expect(deficit.population).toBeGreaterThan(scenario.miningPopulation);
    expect(deficit.civilization).toEqual(scenario.civilization);
  });
});
