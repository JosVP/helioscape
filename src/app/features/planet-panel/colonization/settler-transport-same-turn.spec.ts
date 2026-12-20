import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ordinarySettlerResident } from '@app/core/systems/colonization/colonization-settler-test-fixtures';
import { setupSettlerTransportTest as setup } from './settler-transport.spec-helpers';

describe('transport submissions before effect reconciliation', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('does not open a founding confirmation using the previous region draft', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    const first = t.component.target();
    t.region.set({ id: 'c', displayName: 'Another region' });
    t.component.reserve();
    expect(t.component.confirmation.pending()).toBeNull();
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.fixture.detectChanges();
    expect(t.component.name()).toBe('');
    expect(t.fixture.nativeElement.textContent).toContain('selection or timeline changed');
    t.region.set({ id: 'b', displayName: 'First region' }); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(first);
  });

  it('does not reserve settlers for a newly selected settlement with the old draft ID', () => {
    const t = setup(), second = { ...ordinarySettlerResident(), id: 'second' };
    t.residents.set({ home: ordinarySettlerResident(), second });
    t.selected.set(second);
    t.component.reserve();
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.fixture.detectChanges();
    t.component.reserve();
    expect(t.transport.commit).toHaveBeenCalledOnce();
    expect(t.transport.commit.mock.calls[0]?.[1]).toMatchObject({ settlementId: 'second' });
  });

  it('blocks an old draft immediately after timeline replacement', () => {
    const t = setup();
    t.revision.update(value => value + 1);
    t.component.reserve();
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.fixture.detectChanges();
    t.component.reserve();
    expect(t.transport.commit).toHaveBeenCalledOnce();
  });

  it.each(['selection', 'timeline'] as const)(
    'closes pending confirmation immediately after %s changes', change => {
      const t = setup();
      t.selected.set(null); t.fixture.detectChanges();
      t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
      t.component.reserve();
      expect(t.component.confirmation.pending()).not.toBeNull();
      if (change === 'selection') t.region.set({ id: 'c', displayName: 'Another region' });
      else t.revision.update(value => value + 1);
      t.component.confirmFounding();
      expect(t.component.confirmation.pending()).toBeNull();
      expect(t.transport.commit).not.toHaveBeenCalled();
      t.fixture.detectChanges();
      expect(t.fixture.nativeElement.textContent).toContain('selection or timeline changed');
    });

  it('retains explicit paid-allocation retargeting after reconciliation', () => {
    const t = setup(), allocation = t.allocation(), second = { ...ordinarySettlerResident(), id: 'second' };
    t.residents.set({ home: ordinarySettlerResident(), second });
    t.component.edit(allocation);
    t.selected.set(second);
    t.component.reserve();
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.fixture.detectChanges();
    t.component.reserve();
    expect(t.transport.commit).toHaveBeenCalledExactlyOnceWith(allocation.id, {
      kind: 'existing_settlement', planetId: 'mars', settlementId: 'second',
    }, allocation.settlers, t.cost);
  });
});
