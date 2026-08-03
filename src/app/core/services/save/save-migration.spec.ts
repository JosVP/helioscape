import type { SerializedGameState } from '@app/core/models';
import {
  DYSON_ENERGY_PER_PANEL,
  TOTAL_PANELS_FOR_FULL_COVERAGE,
} from '@app/core/systems/dyson.config';
import { describe, expect, it } from 'vitest';
import { migrateSave } from './save-migration';

describe('migrateSave Dyson physics migration', () => {
  it('keeps physical panel count while recalculating derived Dyson values', () => {
    const legacy: Partial<SerializedGameState> = {
      version: 5,
      dysonPanelCount: 1_000,
      dysonPanelTier: 'basic',
      dysonCoveragePercent: 100,
      dysonEnergyWatts: 1e15,
      completedMilestones: ['dyson_10_percent', 'type_1', 'unrelated'],
      cultureEventQueue: [
        { eventId: 'ce_dyson_10_percent', queuedAtYear: 2040, priority: false, wasInterrupted: false },
        { eventId: 'unrelated', queuedAtYear: 2040, priority: false, wasInterrupted: false },
      ],
      cultureEventHistory: [
        { eventId: 'ce_type2_reached', year: 2040, planetContext: '' },
        { eventId: 'unrelated', year: 2040, planetContext: '' },
      ],
    };

    const migrated = migrateSave(legacy, 5, 8);

    expect(migrated.version).toBe(8);
    expect(migrated.dysonPanelCount).toBe(1_000);
    expect(migrated.dysonCoveragePercent).toBe(1_000 / TOTAL_PANELS_FOR_FULL_COVERAGE * 100);
    expect(migrated.dysonEnergyWatts).toBe(1_000 * DYSON_ENERGY_PER_PANEL.basic);
    expect(migrated.dysonPanelsAwaitingLaunch).toBe(0);
    expect(migrated.completedMilestones).toEqual(['unrelated']);
    expect(migrated.cultureEventQueue.map((event) => event.eventId)).toEqual(['unrelated']);
    expect(migrated.cultureEventHistory.map((event) => event.eventId)).toEqual(['unrelated']);
  });

  it('removes three legacy free miners while preserving trained idle miners', () => {
    const migrated = migrateSave({
      version: 7,
      mercuryMiners: { poolCount: 5, assignments: { refinery_a: 1 } },
    }, 7, 8);

    expect(migrated.mercuryMiners).toEqual({
      poolCount: 2,
      assignments: { refinery_a: 1 },
    });
  });
});
