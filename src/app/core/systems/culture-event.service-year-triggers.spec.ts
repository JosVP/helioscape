import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EuropaState, PlacedBuilding } from '@app/core/models';
import { makeCultureEvent, processCultureYear, setup } from './culture-event.service.spec-helpers';

function authorisedEuropa(impactYear: number, impacted = false): EuropaState {
  return { missionAuthorised: true, impactYear, impacted, lifeConfirmed: false, venusSolarDayResult: 0,
    venusOceanCoverageResult: 0 };
}
function driver(commissionedYear: number): PlacedBuilding {
  return { id: 'driver', buildingId: 'mass_driver', col: 0, row: 0, status: 'operational',
    paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
    buildProgressYears: 1, totalBuildYears: 1, commissionedYear };
}

describe('CultureEventService year-driven triggers', () => {
  beforeEach(() => TestBed.resetTestingModule());
  it.each([{ coverage: 10, expected: true }, { coverage: 9, expected: false }])(
    'checks Dyson threshold at $coverage', ({ coverage, expected }) => {
      const { gameState } = setup({ dysonCoveragePercent: 0 }, [makeCultureEvent({ id: 'ce_dyson_10',
        trigger: { type: 'dyson_percent_reached', percent: 10 } })]);
      gameState._setDysonCoverage(coverage);
      TestBed.flushEffects();
      if (expected) expect(gameState.addToEventQueue)
        .toHaveBeenCalledWith(expect.objectContaining({ eventId: 'ce_dyson_10' }));
      else expect(gameState.addToEventQueue).not.toHaveBeenCalled();
    });
  it('does nothing when Europa mission not authorised', () => {
    const { gameState } = setup({ gameYear: 2085 }, [makeCultureEvent({ id: 'ce_europa_warning' })]);
    processCultureYear(2085);
    TestBed.flushEffects();
    expect(gameState.addToEventQueue).not.toHaveBeenCalled();
  });
  it.each([{ year: 2085, expected: true }, { year: 2084, expected: false }])(
    'checks Europa warning at $year', ({ year, expected }) => {
      const { gameState } = setup({ gameYear: year, europaState: authorisedEuropa(2100) },
        [makeCultureEvent({ id: 'ce_europa_warning' })]);
      processCultureYear(year);
      TestBed.flushEffects();
      if (expected) expect(gameState.addToEventQueue)
        .toHaveBeenCalledWith(expect.objectContaining({ eventId: 'ce_europa_warning' }));
      else expect(gameState.addToEventQueue).not.toHaveBeenCalledWith(
        expect.objectContaining({ eventId: 'ce_europa_warning' }));
    });
  it('does not directly queue Europa impact at impact year', () => {
    const { gameState } = setup({ gameYear: 2100, europaState: authorisedEuropa(2100) },
      [makeCultureEvent({ id: 'ce_europa_impact', priority: true })]);
    processCultureYear(2100);
    TestBed.flushEffects();
    expect(gameState.addPriorityEvent).not.toHaveBeenCalledWith('ce_europa_impact', expect.any(Number), null);
  });
  it('does nothing when Europa already impacted', () => {
    const { gameState } = setup({ gameYear: 2100, europaState: authorisedEuropa(2100, true) },
      [makeCultureEvent({ id: 'ce_europa_impact', priority: true })]);
    processCultureYear(2100);
    TestBed.flushEffects();
    expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
    expect(gameState.addToEventQueue).not.toHaveBeenCalled();
  });
  it('queues launch window once three game years after commissioning, not on Inner Worlds display', () => {
    const { gameState, eventBus } = setup({ gameYear: 2085, mercuryBuildings: [driver(2085)],
      planetUnlocks: { venus: { status: 'unlocked' } } },
      [makeCultureEvent({ id: 'ce_venus_launch_window', priority: true })]);
    eventBus.cultureEventTriggered$.next('ce_inner_worlds_unlocked');
    TestBed.flushEffects();
    expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
    gameState._setYear(2087);
    TestBed.flushEffects();
    expect(gameState.addPriorityEvent).not.toHaveBeenCalled();
    gameState._setYear(2088);
    TestBed.flushEffects();
    expect(gameState.addPriorityEvent).toHaveBeenCalledExactlyOnceWith('ce_venus_launch_window', 2088, null);
    gameState._setYear(2089);
    TestBed.flushEffects();
    expect(gameState.addPriorityEvent).toHaveBeenCalledTimes(1);
  });
  it('queues launch window after loading a commissioned driver whose delay elapsed', () => {
    const { gameState } = setup({ gameYear: 2085, mercuryBuildings: [driver(2082)],
      planetUnlocks: { venus: { status: 'unlocked' } } },
      [makeCultureEvent({ id: 'ce_venus_launch_window', priority: true })]);
    TestBed.flushEffects();
    expect(gameState.addPriorityEvent).toHaveBeenCalledExactlyOnceWith('ce_venus_launch_window', 2085, null);
  });
});