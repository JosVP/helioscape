import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setupTimeline } from './timeline-reconciliation.spec-fixtures';

beforeEach(() => {
  TestBed.resetTestingModule();
  vi.useFakeTimers();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
});
afterEach(() => { TestBed.resetTestingModule(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe('Real state incremental timeline reconciliation', () => {
  it('destroys an integrated real clock before the next timeline handles visibility', () => {
    const old = setupTimeline();
    old.loop.start();
    TestBed.tick();
    const oldPause = vi.spyOn(old.state, 'setPaused');
    TestBed.resetTestingModule();
    expect(old.loop.runId()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);

    const live = setupTimeline();
    live.loop.start();
    TestBed.tick();
    const livePause = vi.spyOn(live.state, 'setPaused');
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(livePause).toHaveBeenCalledExactlyOnceWith(true);
    expect(live.state.isPaused()).toBe(true);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(livePause).toHaveBeenCalledTimes(2);
    expect(live.state.isPaused()).toBe(false);
    expect(oldPause).not.toHaveBeenCalled();
    expect(old.state.gameYear()).toBe(old.saved.gameYear);
  });

  for (const busy of [true, false]) {
    it(`does not spend work on construction/load, then advances exactly once (busy=${busy})`, () => {
      const random = vi.spyOn(Math, 'random').mockReturnValue(1);
      const { state, saved, loop, dyson } = setupTimeline(busy);
      const work = () => ({ resources: state.mercuryResources(), buildings: state.mercuryBuildings(),
        queue: state.mercuryBuildQueue(), bio: state.bioPhases(), panels: state.dysonPanelCount(),
        backlog: state.dysonPanelsAwaitingLaunch(), overdrive: state.mercuryOverdriveTier() });
      const original = structuredClone(work());
      loop.start();
      TestBed.tick();
      expect(work()).toEqual(original);
      expect(random).not.toHaveBeenCalled();

      state.advanceYear();
      TestBed.tick();
      const revision = state.timelineRevision();
      state.hydrate(structuredClone(saved)); // Backward load.
      TestBed.tick();
      expect(state.timelineRevision()).toBe(revision + 1);
      expect(work()).toEqual(original);
      random.mockClear();

      state.hydrate({ ...structuredClone(saved), mercuryResources: {
        commonOre: 200, rareMetals: 200, polarVolatiles: 200 } }); // Same-year load.
      TestBed.tick();
      expect(state.timelineRevision()).toBe(revision + 2);
      expect(state.mercuryResources().rareMetals).toBe(200);
      expect(state.bioPhases()).toEqual(original.bio);
      expect(state.mercuryBuildings()).toEqual(original.buildings);
      expect(state.mercuryBuildQueue()).toEqual(original.queue);
      expect(state.dysonPanelCount()).toBe(original.panels);
      expect(random).not.toHaveBeenCalled();
      vi.advanceTimersByTime(loop.tickMs() * 3);
      TestBed.tick();
      expect(state.gameYear()).toBe(saved.gameYear);
      expect(state.mercuryResources().rareMetals).toBe(200);

      const rates = state.mercuryResourceRates();
      const launched = dyson.dysonPanelsLaunchedPerYear();
      loop.resume();
      TestBed.tick();
      vi.advanceTimersByTime(loop.tickMs());
      TestBed.tick();
      expect(state.gameYear()).toBe(saved.gameYear + 1);
      expect(state.timelineRevision()).toBe(revision + 2);
      expect(state.mercuryResources().commonOre).toBe(200 + rates.commonOre);
      expect(state.mercuryResources().rareMetals).toBe(200 + rates.rareMetals);
      expect(state.mercuryResources().polarVolatiles).toBe(200 + rates.polarVolatiles);
      expect(state.bioPhases()['mars'].phases[0].progressYears).toBe(3);
      expect(state.dysonPanelCount()).toBe(original.panels + launched);
      expect(random).toHaveBeenCalledTimes(busy ? 0 : 1);
      if (busy) {
        expect(state.mercuryBuildings().find(building => building.id === 'solar_array')?.buildProgressYears).toBe(2);
        expect(state.mercuryBuildQueue()[0].progressYears).toBe(3);
      }
      TestBed.tick();
      expect(state.bioPhases()['mars'].phases[0].progressYears).toBe(3);
    });
  }

  it('rebases a same-year new campaign reset, without an initialization tick', () => {
    const { state, loop, build, dyson, progression } = setupTimeline();
    TestBed.tick();
    const buildTick = vi.spyOn(build, 'processYear');
    const swarmTick = vi.spyOn(dyson, 'processYear');
    const bioTick = vi.spyOn(progression, 'processYear');
    const year = state.gameYear();
    const revision = state.timelineRevision();
    state.reset();
    state.setPaused(true);
    loop.start();
    TestBed.tick();
    expect(state.gameYear()).toBe(year);
    expect(state.timelineRevision()).toBe(revision + 1);
    expect(state.timelineOriginYear()).toBe(year);
    expect(buildTick).not.toHaveBeenCalled();
    expect(swarmTick).not.toHaveBeenCalled();
    expect(bioTick).not.toHaveBeenCalled();
    expect(state.serialise()).not.toHaveProperty('timelineRevision');
    expect(state.serialise()).not.toHaveProperty('timelineOriginYear');
    loop.resume();
    TestBed.tick();
    vi.advanceTimersByTime(loop.tickMs());
    TestBed.tick();
    expect(buildTick).toHaveBeenCalledExactlyOnceWith(year + 1);
    expect(swarmTick).toHaveBeenCalledExactlyOnceWith(year + 1);
    expect(bioTick).toHaveBeenCalledExactlyOnceWith(year + 1);
  });

  it('keeps a real tick coalesced with hydration before the next effect flush', () => {
    const { state, saved } = setupTimeline();
    state.hydrate({ ...structuredClone(saved), gameYear: saved.gameYear + 10 });
    state.advanceYear();
    TestBed.tick();
    expect(state.mercuryBuildQueue()[0].progressYears).toBe(3);
    expect(state.bioPhases()['mars'].phases[0].progressYears).toBe(3);
  });

  it('still reconciles due arrivals on a paused load without spending construction or bio work', () => {
    const { state, saved } = setupTimeline();
    TestBed.tick();
    state.hydrate({ ...structuredClone(saved), mercuryComponentDeliveries: [{
      id: 'loaded-arrival', componentId: 'bioreactor', targetPlanet: 'mars',
      launchedYear: saved.gameYear - 2, arrivalYear: saved.gameYear,
    }] });
    TestBed.tick();
    expect(state.mercuryComponentDeliveries()).toEqual([]);
    expect(state.bioPhases()['mars'].bioreactorBatchesActive).toBe(1);
    expect(state.bioPhases()['mars'].phases[0].progressYears).toBe(2);
    expect(state.mercuryBuildQueue()[0].progressYears).toBe(2);
    expect(state.mercuryResources()).toEqual(saved.mercuryResources);
  });

  for (const tier of [0, 1, 2] as const) {
    it(`preserves tier ${tier} without upkeep across empty-stock loads and skipped years`, () => {
      const { state, saved } = setupTimeline();
      TestBed.tick();
      state.hydrate({ ...structuredClone(saved), mercuryOverdriveTier: tier,
        mercuryBuildings: [], mercuryBuildQueue: [], mercuryResources: {
        commonOre: 0, rareMetals: 0, polarVolatiles: 0 } });
      TestBed.tick();
      expect(state.mercuryOverdriveTier()).toBe(tier);
      for (let year = 0; year < 10; year += 1) state.advanceYear();
      TestBed.tick();
      expect(state.mercuryOverdriveTier()).toBe(tier);
      expect(state.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
      expect(state.serialise().mercuryOverdriveTier).toBe(tier);
    });
  }
});