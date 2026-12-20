import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ResourceStore } from '@app/core/models';
import type { DysonAllocationRow, DysonComposition } from '@app/core/systems/dyson-coverage.model';
import { DysonCoverageService } from '@app/core/systems/dyson-coverage.service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DysonCoverageComponent } from './dyson-coverage.component';

describe('DysonCoverageComponent', () => {
  const allocationRows = signal<DysonAllocationRow[]>([]);
  const composition = signal<DysonComposition>({ basic: 100, mid: 0, hardened: 0 });
  const targets = signal<ResourceStore>({ commonOre: 1000, rareMetals: 300, polarVolatiles: 100 });
  const minimumTargets = signal<ResourceStore>({ commonOre: 1000, rareMetals: 300, polarVolatiles: 100 });
  const updateTarget = vi.fn((_resource: keyof ResourceStore, _target: number) => true);

  beforeEach(() => {
    allocationRows.set([]);
    composition.set({ basic: 100, mid: 0, hardened: 0 });
    targets.set({ commonOre: 1000, rareMetals: 300, polarVolatiles: 100 });
    updateTarget.mockClear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{
      provide: DysonCoverageService,
      useValue: {
        coveragePercent: signal(0).asReadonly(),
        totalOutputWatts: signal(0).asReadonly(),
        panelGrowthPerYear: signal(0).asReadonly(),
        allocationRows: allocationRows.asReadonly(),
        composition: composition.asReadonly(),
        replenishmentTargets: targets.asReadonly(),
        replenishmentTargetMinimums: minimumTargets.asReadonly(),
        setReplenishmentTarget: updateTarget,
      },
    }] });
  });

  it('hides allocation rows with no tasked panels', () => {
    allocationRows.set([
      row('swarm_growth', 100),
      row('venus_shade', 0),
      row('stellar_engine', 0),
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

  it('commits whole-unit target edits and rejects values below the authored floor', () => {
    const component = TestBed.runInInjectionContext(() => new DysonCoverageComponent());
    const valid = document.createElement('input');
    valid.type = 'number';
    valid.value = '1250';
    component.changeReplenishmentTarget('commonOre', valid);
    expect(updateTarget).toHaveBeenCalledWith('commonOre', 1250);
    expect(component.targetUpdateError()).toBeNull();

    const invalid = document.createElement('input');
    invalid.type = 'number';
    invalid.value = '999';
    component.changeReplenishmentTarget('commonOre', invalid);
    expect(updateTarget).toHaveBeenCalledOnce();
    expect(invalid.value).toBe('1000');
    expect(component.targetUpdateError()).toContain('minimum of 1000');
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
