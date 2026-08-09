import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { DysonAllocationRow, DysonComposition } from '@app/core/systems/dyson-coverage.model';
import { DysonCoverageService } from '@app/core/systems/dyson-coverage.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { DysonCoverageComponent } from './dyson-coverage.component';

describe('DysonCoverageComponent', () => {
  const allocationRows = signal<DysonAllocationRow[]>([]);
  const composition = signal<DysonComposition>({ basic: 100, mid: 0, hardened: 0 });

  beforeEach(() => {
    allocationRows.set([]);
    composition.set({ basic: 100, mid: 0, hardened: 0 });
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{
      provide: DysonCoverageService,
      useValue: {
        coveragePercent: signal(0).asReadonly(),
        totalOutputWatts: signal(0).asReadonly(),
        panelGrowthPerYear: signal(0).asReadonly(),
        allocationRows: allocationRows.asReadonly(),
        composition: composition.asReadonly(),
      },
    }] });
  });

  it('hides allocation rows with no tasked panels', () => {
    allocationRows.set([
      row('swarm_growth', 100),
      row('venus_shade', 0),
      row('sky_city_active_lift', 0),
    ]);
    const component = TestBed.runInInjectionContext(() => new DysonCoverageComponent());
    expect(component.visibleAllocationRows().map((allocation) => allocation.id)).toEqual([
      'swarm_growth',
    ]);
  });

  it('hides composition until panels are no longer all basic', () => {
    const component = TestBed.runInInjectionContext(() => new DysonCoverageComponent());
    expect(component.showComposition()).toBe(false);
    composition.set({ basic: 80, mid: 20, hardened: 0 });
    expect(component.showComposition()).toBe(true);
  });
});

function row(id: DysonAllocationRow['id'], panelCount: number): DysonAllocationRow {
  return {
    id,
    label: id,
    detail: '',
    panelCount,
    percentOfCurrentSwarm: 0,
    status: panelCount > 0 ? 'active' : 'reserved',
  };
}
