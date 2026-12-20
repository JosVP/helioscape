import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ordinarySettlerResident } from '@app/core/systems/colonization/colonization-settler-test-fixtures';
import shared from '../../../../../public/data/colonization/shared.json';
import { setupSettlerTransportTest as setup } from './settler-transport.spec-helpers';

describe('funded transport per-target drafts', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('restores independent founding inputs and IDs across selection and ticks', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('First'); t.component.focus.set('agriculture');
    t.component.preset.set('standard'); t.component.settlers.set(shared.minimumFoundingSettlers * 2);
    const first = t.component.target();
    t.year.update(year => year + 1);
    t.region.set({ id: 'b', displayName: 'Updated region object' }); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(first);
    t.region.set({ id: 'c', displayName: 'Another region' }); t.fixture.detectChanges();
    expect(t.component.name()).toBe('');
    t.component.name.set('Second'); t.component.focus.set('city'); t.component.preset.set('standard');
    const second = t.component.target();
    expect(second).not.toEqual(first);
    t.year.update(year => year + 1);
    t.region.set({ id: 'b', displayName: 'Replaced region object' }); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(first);
    expect(t.component.settlers()).toBe(shared.minimumFoundingSettlers * 2);
    t.region.set({ id: 'c', displayName: 'Another region' }); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(second);
    expect(t.component.settlers()).toBe(shared.minimumFoundingSettlers);
  });

  it('keeps a successful existing-settlement allocation consumed across selections', () => {
    const t = setup();
    t.component.reserve();
    t.selected.set(null); t.fixture.detectChanges();
    t.selected.set({ ...ordinarySettlerResident() }); t.fixture.detectChanges();
    expect(t.component.saved()).toBe(true);
    t.component.reserve();
    expect(t.transport.commit).toHaveBeenCalledOnce();
    t.component.newDraft();
    t.component.reserve();
    expect(t.transport.commit).toHaveBeenCalledTimes(2);
    expect(t.transport.commit.mock.calls[0]?.[0]).not.toBe(t.transport.commit.mock.calls[1]?.[0]);
  });

  it('keeps a successful draft consumed on return until explicit New', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    const first = t.component.target();
    t.component.reserve(); t.component.confirmFounding();
    expect(t.transport.commit).toHaveBeenCalledOnce();
    t.region.set({ id: 'c', displayName: 'Another region' }); t.fixture.detectChanges();
    t.region.set({ id: 'b', displayName: 'Candidate region' }); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(first);
    expect(t.component.saved()).toBe(true);
    expect(t.component.quote()).toBeNull();
    t.component.reserve(); t.component.confirmFounding();
    expect(t.transport.commit).toHaveBeenCalledOnce();
    expect(t.component.saved()).toBe(true);
    t.component.newDraft();
    expect(t.component.saved()).toBe(false);
    t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    expect(t.component.target()).not.toEqual(first);
    t.component.reserve(); t.component.confirmFounding();
    expect(t.transport.commit).toHaveBeenCalledTimes(2);
    expect(t.transport.commit.mock.calls[0]?.[0]).not.toBe(t.transport.commit.mock.calls[1]?.[0]);
  });

  it('closes confirmation on selection change and cannot confirm the old draft', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    t.component.reserve();
    expect(t.component.confirmation.pending()).not.toBeNull();
    t.region.set({ id: 'c', displayName: 'Another region' }); t.fixture.detectChanges();
    expect(t.component.confirmation.pending()).toBeNull();
    t.component.confirmFounding();
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.region.set({ id: 'b', displayName: 'Candidate region' }); t.fixture.detectChanges();
    expect(t.component.name()).toBe('First');
  });

  it('preserves new drafts while paid editing retargets atomically and reports rejection', () => {
    const t = setup(), allocation = t.allocation();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('Draft'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    const draft = t.component.target();
    t.component.edit(allocation);
    t.component.name.set('Edited');
    t.region.set({ id: 'c', displayName: 'Another region' }); t.fixture.detectChanges();
    t.transport.commit.mockReturnValue(false);
    t.component.reserve(); t.component.confirmFounding();
    expect(t.transport.commit).toHaveBeenCalledWith(allocation.id, {
      ...allocation.target, regionId: 'c', settlementName: 'Edited',
    }, allocation.settlers, t.cost);
    expect(t.component.saved()).toBe(false);
    expect(t.component.editing()).toEqual(allocation);
    t.component.newDraft();
    t.region.set({ id: 'b', displayName: 'Candidate region' }); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(draft);
  });

  it('clears all saved and unsaved drafts on timeline replacement', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    const old = t.component.target();
    t.component.reserve(); t.component.confirmFounding();
    t.region.set({ id: 'c', displayName: 'Another region' }); t.fixture.detectChanges();
    t.component.name.set('Second');
    t.revision.update(value => value + 1); t.fixture.detectChanges();
    expect(t.component.name()).toBe('');
    expect(t.component.saved()).toBe(false);
    t.region.set({ id: 'b', displayName: 'Candidate region' }); t.fixture.detectChanges();
    expect(t.component.name()).toBe('');
    expect(t.component.saved()).toBe(false);
    t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    expect(t.component.target()).not.toEqual(old);
  });

  it('closes an open confirmation when the timeline is replaced', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('First'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    t.component.reserve();
    t.revision.update(value => value + 1); t.fixture.detectChanges();
    expect(t.component.confirmation.pending()).toBeNull();
    t.component.confirmFounding();
    expect(t.transport.commit).not.toHaveBeenCalled();
  });

  it('distinguishes region and settlement IDs and restores drafts across planets', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('Region'); t.component.focus.set('agriculture'); t.component.preset.set('standard');
    const regionDraft = t.component.target();
    t.selected.set({ ...ordinarySettlerResident(), id: 'b' }); t.fixture.detectChanges();
    expect(t.component.settlers()).toBe(shared.settlerStep);
    t.component.settlers.set(shared.settlerStep * 2);
    t.selected.set(null); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(regionDraft);
    t.planetId.set('venus'); t.fixture.detectChanges();
    expect(t.component.name()).toBe('');
    t.planetId.set('mars'); t.fixture.detectChanges();
    expect(t.component.target()).toEqual(regionDraft);
  });
});
