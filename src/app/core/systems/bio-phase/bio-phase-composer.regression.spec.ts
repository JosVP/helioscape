import { TestBed } from '@angular/core/testing';
import type { BioComposerPlanetConfig, SerializedGameState } from '@app/core/models';
import { globalCultureEventRequest } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { EventBusService } from '@app/core/services/event-bus.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { currentSaveFixture } from '@app/core/services/save.spec-fixtures';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BioPhaseComposerService } from './bio-phase-composer.service';

const config: BioComposerPlanetConfig = {
  prerequisitePhaseId: 'foundation', compositionDurationYears: 20,
  compositionSlots: [{ id: 'pioneer', tier: 'producer', required: true }],
  progressionMilestones: [
    { fraction: 0.25, cultureEventId: 'ce_quarter' },
    { fraction: 0.5, cultureEventId: 'ce_half' },
    { fraction: 1, cultureEventId: 'ce_complete' },
  ],
};

function setup() {
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: {
      getBioComposerConfig: (planetId: string) => planetId === 'mars' ? config : undefined,
    } },
  ] });
  const state = TestBed.inject(GameStateService);
  const service = TestBed.inject(BioPhaseComposerService);
  const bus = TestBed.inject(EventBusService);
  const requested = vi.spyOn(bus.cultureEventRequested$, 'next');
  const triggered = vi.spyOn(bus.cultureEventTriggered$, 'next');
  service.seedInitialComposerState(['mars', 'unknown']);
  return { state, service, requested, triggered };
}

describe('BioPhaseComposerService real-state regressions', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('binds assignment, commitment, and progress mutations to actual GameStateService', () => {
    const { state, service, requested, triggered } = setup();
    expect(Object.keys(state.bioComposer())).toEqual(['mars']);
    service.assignOrganism('mars', 'pioneer', 'cyanobacteria');
    expect(state.bioComposer()['mars'].slots[0].assignedOrganismId).toBe('cyanobacteria');
    const startYear = state.gameYear();
    service.commitComposition('mars');
    expect(state.bioComposer()['mars'].committed).toBe(true);
    expect(state.bioComposer()['mars'].progressStartYear).toBe(startYear);
    service.assignOrganism('mars', 'pioneer', 'replacement');
    service.commitComposition('mars');
    service.tickComposers(startYear + 10);
    expect(state.bioComposer()['mars']).toMatchObject({
      progressFraction: 0.5, progressStartYear: startYear,
      firedMilestoneIds: ['ce_quarter', 'ce_half'],
    });
    expect(state.bioComposer()['mars'].slots[0].assignedOrganismId).toBe('cyanobacteria');
    expect(requested.mock.calls.map(([event]) => event)).toEqual([
      globalCultureEventRequest('ce_quarter'), globalCultureEventRequest('ce_half'),
    ]);
    expect(triggered).not.toHaveBeenCalled();
  });

  it('requests crossed milestones once across repeated ticks and snapshot hydration', () => {
    const { state, service, requested } = setup();
    service.commitComposition('mars');
    const startYear = state.gameYear();
    service.tickComposers(startYear + 10);
    service.tickComposers(startYear + 10);
    const snapshot: SerializedGameState = JSON.parse(JSON.stringify({ ...state.serialise(),
      colonization: currentSaveFixture().colonization }));
    state.hydrate(snapshot);
    service.tickComposers(startYear + 15);
    expect(requested).toHaveBeenCalledTimes(2);
    service.tickComposers(startYear + 30);
    service.tickComposers(startYear + 40);
    expect(requested.mock.calls.map(([event]) => event.eventId)).toEqual([
      'ce_quarter', 'ce_half', 'ce_complete',
    ]);
    expect(state.bioComposer()['mars'].progressFraction).toBe(1);
    expect(state.bioComposer()['mars'].firedMilestoneIds).toEqual([
      'ce_quarter', 'ce_half', 'ce_complete',
    ]);
  });

  it('ignores missing composers and leaves uncommitted state untouched', () => {
    const { state, service, requested } = setup();
    const before = state.bioComposer();
    service.assignOrganism('unknown', 'pioneer', 'cyanobacteria');
    service.commitComposition('unknown');
    service.tickComposers(state.gameYear() + 100);
    expect(state.bioComposer()).toBe(before);
    expect(requested).not.toHaveBeenCalled();
  });
});