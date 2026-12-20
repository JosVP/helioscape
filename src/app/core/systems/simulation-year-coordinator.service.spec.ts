import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameLoopService } from '@app/core/services/game-loop.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { SimulationCommandBoundaryService } from './simulation-command-boundary.service';
import { SimulationYearCoordinatorService } from './simulation-year-coordinator.service';

function createStateMock() {
  const gameYear = signal(2033);
  const timelineRevision = signal(0);
  const timelineOriginYear = signal(2033);
  const simulationMonthOfYear = signal(0);
  const pendingSimulationMonths = signal(0);
  const state = {
    gameYear: gameYear.asReadonly(),
    timelineRevision: timelineRevision.asReadonly(),
    timelineOriginYear: timelineOriginYear.asReadonly(),
    simulationMonthOfYear: simulationMonthOfYear.asReadonly(),
    pendingSimulationMonths: pendingSimulationMonths.asReadonly(),
    advanceSimulationMonth: vi.fn(() => {
      if (pendingSimulationMonths() === 0) return;
      pendingSimulationMonths.update((count) => count - 1);
      if (simulationMonthOfYear() === 11) {
        simulationMonthOfYear.set(0);
        gameYear.update((year) => year + 1);
      } else {
        simulationMonthOfYear.update((month) => month + 1);
      }
    }),
  };
  return { state, gameYear, timelineRevision, timelineOriginYear, simulationMonthOfYear,
    pendingSimulationMonths };
}

afterEach(() => TestBed.resetTestingModule());

describe('SimulationYearCoordinatorService', () => {
  it('reconciles at the initial origin before catching up years elapsed before first flush', () => {
    const fixture = createStateMock();
    fixture.gameYear.set(2036);
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    TestBed.tick();
    const processed: number[] = [];
    const reconciled: number[] = [];
    coordinator.registerYearProcessor({
      id: 'years', order: 1, processYear: (year) => processed.push(year),
    });
    coordinator.registerTimelineReconciler({
      id: 'origin', order: 1, reconcileDate: (year) => reconciled.push(year),
    });
    coordinator.activate();

    TestBed.tick();

    expect(reconciled).toEqual([2033]);
    expect(processed).toEqual([2034, 2035, 2036]);
  });

  it('drains month backlog and runs annual processors in explicit order once', () => {
    const fixture = createStateMock();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const order: string[] = [];
    coordinator.registerYearProcessor({
      id: 'later', order: 20, processYear: (year) => order.push(`later:${year}`),
    });
    coordinator.registerYearProcessor({
      id: 'first', order: 10, processYear: (year) => order.push(`first:${year}`),
    });
    const completedMonths: number[] = [];
    coordinator.registerMonthProcessor({
      id: 'month-count', order: 10, processMonth: (_year, month) => completedMonths.push(month),
    });
    coordinator.activate();
    fixture.pendingSimulationMonths.set(12);

    coordinator.drainPendingMonths();
    TestBed.tick();

    expect(fixture.gameYear()).toBe(2034);
    expect(fixture.simulationMonthOfYear()).toBe(0);
    expect(fixture.pendingSimulationMonths()).toBe(0);
    expect(completedMonths).toEqual(Array.from({ length: 12 }, (_, index) => index + 1));
    expect(order).toEqual(['first:2034', 'later:2034']);
  });

  it('retains later months when a year processor raises a chronology blocker', () => {
    const fixture = createStateMock();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    let blocked = false;
    const processed = vi.fn(() => { blocked = true; });
    coordinator.registerYearProcessor({ id: 'year', order: 1, processYear: processed });
    coordinator.activate();
    fixture.pendingSimulationMonths.set(24);

    coordinator.drainPendingMonths(() => blocked);

    expect(processed).toHaveBeenCalledExactlyOnceWith(2034);
    expect(fixture.gameYear()).toBe(2034);
    expect(fixture.pendingSimulationMonths()).toBe(12);
  });

  it('reconciles at a loaded origin without replaying years before it', () => {
    const fixture = createStateMock();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const processed: number[] = [];
    const reconciled: number[] = [];
    coordinator.registerYearProcessor({
      id: 'years', order: 1, processYear: (year) => processed.push(year),
    });
    coordinator.registerTimelineReconciler({
      id: 'origin', order: 1, reconcileDate: (year) => reconciled.push(year),
    });
    coordinator.activate();
    fixture.gameYear.set(2040);
    fixture.timelineOriginYear.set(2040);
    fixture.timelineRevision.set(1);
    TestBed.tick();

    expect(reconciled).toEqual([2040]);
    expect(processed).toEqual([]);
    fixture.pendingSimulationMonths.set(12);
    coordinator.drainPendingMonths();
    expect(processed).toEqual([2041]);
  });

  it('synchronizes elapsed clock time before a command runs', () => {
    const fixture = createStateMock();
    const flushClock = vi.fn(() => fixture.pendingSimulationMonths.set(12));
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
      { provide: GameLoopService, useValue: { flushClock, isPauseReasonActive: () => false } },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const boundary = TestBed.inject(SimulationCommandBoundaryService);
    const processed = vi.fn();
    coordinator.registerYearProcessor({ id: 'year', order: 1, processYear: processed });

    boundary.synchronize();

    expect(flushClock).toHaveBeenCalledOnce();
    expect(processed).toHaveBeenCalledExactlyOnceWith(2034);
    expect(fixture.pendingSimulationMonths()).toBe(0);
  });

  it('catches up a changed timeline before a command, without waiting for effect flush', () => {
    const fixture = createStateMock();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
      { provide: GameLoopService, useValue: {
        flushClock: vi.fn(), isPauseReasonActive: () => false,
      } },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const boundary = TestBed.inject(SimulationCommandBoundaryService);
    const processed: number[] = [];
    const reconciled: number[] = [];
    coordinator.registerYearProcessor({
      id: 'years', order: 1, processYear: (year) => processed.push(year),
    });
    coordinator.registerTimelineReconciler({
      id: 'origin', order: 1, reconcileDate: (year) => reconciled.push(year),
    });
    fixture.gameYear.set(2042);
    fixture.timelineRevision.set(1);
    fixture.timelineOriginYear.set(2040);
    coordinator.activate();

    boundary.synchronize();

    expect(reconciled).toEqual([2040]);
    expect(processed).toEqual([2041, 2042]);
  });

  it('blocks command reentry from an annual processor', () => {
    const fixture = createStateMock();
    const flushClock = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
      { provide: GameLoopService, useValue: { flushClock, isPauseReasonActive: () => false } },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const boundary = TestBed.inject(SimulationCommandBoundaryService);
    coordinator.registerYearProcessor({
      id: 'callback',
      order: 1,
      processYear: () => boundary.synchronize(),
    });
    coordinator.activate();

    TestBed.tick();

    expect(flushClock).not.toHaveBeenCalled();
  });

  it('does not reenter clock processing from a timeline reconciliation callback', () => {
    const fixture = createStateMock();
    const flushClock = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
      { provide: GameLoopService, useValue: { flushClock, isPauseReasonActive: () => false } },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const boundary = TestBed.inject(SimulationCommandBoundaryService);
    coordinator.registerTimelineReconciler({
      id: 'callback',
      order: 1,
      reconcileDate: () => boundary.synchronize(),
    });
    coordinator.activate();

    TestBed.tick();

    expect(flushClock).not.toHaveBeenCalled();
  });

  it('does not flush a command boundary while a phase-choice pause is active', () => {
    const fixture = createStateMock();
    const flushClock = vi.fn();
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
      { provide: GameLoopService, useValue: {
        flushClock, isPauseReasonActive: (reason: string) => reason === 'phase-choice',
      } },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const boundary = TestBed.inject(SimulationCommandBoundaryService);
    const processed = vi.fn();
    coordinator.registerYearProcessor({ id: 'year', order: 1, processYear: processed });
    coordinator.activate();

    expect(boundary.synchronize()).toBe(false);
    expect(flushClock).not.toHaveBeenCalled();
    expect(processed).not.toHaveBeenCalled();
  });

  it('stops command catch-up and rejects the triggering command at a phase-choice boundary', () => {
    const fixture = createStateMock();
    let blocked = false;
    const flushClock = vi.fn(() => fixture.pendingSimulationMonths.set(24));
    TestBed.configureTestingModule({ providers: [
      { provide: GameStateService, useValue: fixture.state },
      { provide: GameLoopService, useValue: {
        flushClock, isPauseReasonActive: (reason: string) => blocked && reason === 'phase-choice',
      } },
    ] });
    const coordinator = TestBed.inject(SimulationYearCoordinatorService);
    const boundary = TestBed.inject(SimulationCommandBoundaryService);
    const processed = vi.fn(() => { blocked = true; });
    coordinator.registerYearProcessor({ id: 'year', order: 1, processYear: processed });
    coordinator.activate();

    expect(boundary.synchronize()).toBe(false);
    expect(fixture.gameYear()).toBe(2034);
    expect(fixture.pendingSimulationMonths()).toBe(12);
    expect(processed).toHaveBeenCalledExactlyOnceWith(2034);
  });
});
