import { signal } from '@angular/core';
import { vi } from 'vitest';
import type { CultureEventEntry, CultureEventHistoryEntry, EuropaState, PlacedBuilding, PlanetTerraformingState } from '@app/core/models';
import { makeGameLoopStateMock } from '@app/core/services/game-loop.spec-fixtures';
import { enqueueCultureOccurrence } from '@app/core/services/game-state/culture-queue.reducer';

export interface CultureStateOptions {
  gameYear?: number;
  queue?: CultureEventEntry[];
  history?: CultureEventHistoryEntry[];
  europaState?: EuropaState;
  dysonCoveragePercent?: number;
  planetUnlocks?: Record<string, { status: 'locked' | 'in_transit' | 'unlocked' }>;
  terraforming?: Record<string, PlanetTerraformingState>;
  mercuryBuildings?: PlacedBuilding[];
}

export function makeGameStateFake(opts: CultureStateOptions = {}) {
  const year = signal(opts.gameYear ?? 2033);
  const queue = signal(opts.queue ?? []);
  const history = signal(opts.history ?? []);
  const europa = signal<EuropaState>(opts.europaState ?? { missionAuthorised: false, impactYear: 0,
    impacted: false, lifeConfirmed: false, venusSolarDayResult: 0, venusOceanCoverageResult: 0 });
  const coverage = signal(opts.dysonCoveragePercent ?? 0);
  const unlocks = signal(opts.planetUnlocks ?? {});
  const terraforming = signal(opts.terraforming ?? {});
  const buildings = signal(opts.mercuryBuildings ?? []);
  const revision = signal(0);
  const originYear = signal(opts.gameYear ?? 2033);
  const fake = {
    ...makeGameLoopStateMock().state,
    timelineRevision: revision.asReadonly(), timelineOriginYear: originYear.asReadonly(),
    completedResearchYears: signal<Record<string, number>>({}).asReadonly(),
    _replaceTimeline: () => revision.update(value => value + 1),
    mercuryBuildings: buildings.asReadonly(), _setMercuryBuildings: (value: PlacedBuilding[]) => buildings.set(value),
    gameYear: year.asReadonly(), _setYear: (value: number) => year.set(value),
    cultureEventQueue: queue.asReadonly(), _setQueue: (value: CultureEventEntry[]) => queue.set(value),
    cultureEventHistory: history.asReadonly(), _setHistory: (value: CultureEventHistoryEntry[]) => history.set(value),
    europaState: europa.asReadonly(), europaImpactMission: () => ({ moonId: 'europa' as const }),
    _setEuropa: (value: EuropaState) => europa.set(value),
    dysonCoveragePercent: coverage.asReadonly(), _setDysonCoverage: (value: number) => coverage.set(value),
    planetUnlocks: unlocks.asReadonly(), _setPlanetUnlocks: (value: NonNullable<CultureStateOptions['planetUnlocks']>) => unlocks.set(value),
    terraforming: terraforming.asReadonly(), _setTerraforming: (value: Record<string, PlanetTerraformingState>) => terraforming.set(value),
    addToEventQueue: vi.fn((entry: CultureEventEntry, displacedOccurrenceId: string | null = null) =>
      queue.update(items => enqueueCultureOccurrence(items, history(), entry, displacedOccurrenceId))),
    addPriorityEvent: vi.fn((eventId: string, queuedAtYear: number, displacedOccurrenceId: string | null) =>
      queue.update(items => enqueueCultureOccurrence(items, history(),
        { eventId, occurrenceId: eventId, context: { kind: 'global' }, queuedAtYear, priority: true, wasInterrupted: false }, displacedOccurrenceId))),
    shiftEventQueue: vi.fn(() => queue.update(items => items.slice(1))),
    removeEventFromQueue: vi.fn((id: string) => queue.update(items => items.filter(item => item.occurrenceId !== id))),
    recordEventHistory: vi.fn((entry: CultureEventHistoryEntry) => history.update(items =>
      items.some(item => item.occurrenceId === entry.occurrenceId) ? items : [...items, entry])),
    completeCultureEvent: vi.fn((id: string) => {
      if (!queue().some(item => item.occurrenceId === id) || history().some(item => item.occurrenceId === id && item.resolved)) return false;
      history.update(items => items.map(item => item.occurrenceId === id ? { ...item, resolved: true } : item));
      fake.removeEventFromQueue(id);
      return true;
    }),
    incrementNaturalist: vi.fn(), incrementArchitect: vi.fn(),
  };
  return fake;
}