import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { cloudSettlerResident, cloudSettlerTarget, ordinarySettlerResident,
  ordinarySettlerTarget } from '@app/core/systems/colonization/colonization-settler-test-fixtures';
import shared from '../../../../../public/data/colonization/shared.json';
import { setupSettlerTransportTest as setup } from './settler-transport.spec-helpers';

describe('Plan06 settler transport UI contract', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows the shared unallocated remainder and sums reservations across both worlds', () => {
    const t = setup(), allocation = t.allocation();
    t.pool.update(pool => ({ ...pool, allocations: [allocation,
      { ...allocation, id: 'venus-allocation', target: cloudSettlerTarget() }] }));
    t.fixture.detectChanges();
    expect(t.component.reserved()).toBe(allocation.settlers * 2);
    expect(t.component.allocations()).toHaveLength(1);
    expect(t.host.textContent).toContain((63_000).toLocaleString());
    expect(t.host.textContent).toContain('Reservations are not paid flights');
    expect(t.host.querySelectorAll('article')).toHaveLength(1);
  });

  it('submits the displayed quote and selected ordinary settlement only on explicit reserve', () => {
    const t = setup();
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.component.reserve();
    expect(t.transport.commit).toHaveBeenCalledWith(expect.any(String), {
      kind: 'existing_settlement', planetId: 'mars', settlementId: 'home',
    }, shared.settlerStep, t.cost);
    expect(t.transport.commit.mock.calls[0]?.[3]).toBe(t.cost);
    t.component.reserve();
    expect(t.transport.commit).toHaveBeenCalledTimes(1);
    expect(t.transport.launchFusion).not.toHaveBeenCalled();
    expect(t.pool().availableSettlers).toBe(63_000);
    expect(t.flights()).toEqual([]);
  });

  it('requires explicit name, permitted focus and preset for an ordinary founding target', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    expect(t.component.target()).toBeNull();
    t.component.name.set('Our foothold'); t.component.focus.set('agriculture');
    expect(t.component.target()).toBeNull();
    t.component.preset.set('standard');
    t.component.reserve();
    t.fixture.detectChanges();
    expect(t.transport.commit).not.toHaveBeenCalled();
    const back = t.host.querySelector<HTMLButtonElement>('.confirm-dialog__button--cancel');
    if (!back) throw new Error('Expected Back button');
    back.click();
    expect(t.component.name()).toBe('Our foothold');
    expect(t.component.focus()).toBe('agriculture');
    expect(t.component.preset()).toBe('standard');
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.component.reserve();
    t.fixture.detectChanges();
    const confirm = t.host.querySelector<HTMLButtonElement>('.confirm-dialog__button--confirm');
    if (!confirm) throw new Error('Expected Confirm button');
    confirm.click();
    expect(t.transport.commit.mock.calls[0]?.[1]).toMatchObject({
      kind: 'ordinary_founding', regionId: 'b', environment: 'surface', settlementName: 'Our foothold',
      primaryFocus: 'agriculture', investmentPresetId: 'standard',
      projectId: expect.any(String), settlementId: expect.any(String),
    });
  });

  it('lets Venus founders choose a safe local environment independent of the current regional projection', () => {
    const t = setup();
    t.planetId.set('venus'); t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('Aphrodite Reach'); t.component.focus.set('agriculture');
    t.component.preset.set('standard');

    expect(t.component.environment()).toBe('surface');
    expect(t.host.textContent).toContain('Our Venus landing environment');
    t.component.selectedEnvironment.set('underwater');
    expect(t.component.environment()).toBe('underwater');
    expect(t.component.target()).toMatchObject({
      kind: 'ordinary_founding', regionId: 'b', environment: 'underwater',
    });
    expect(t.colonization.getVenusLandingEligibility).toHaveBeenCalledWith('b', 'underwater');
  });

  it('rejects a changed founding draft at confirmation without reserving settlers', () => {
    const t = setup();
    t.selected.set(null); t.fixture.detectChanges();
    t.component.name.set('Our foothold'); t.component.focus.set('agriculture');
    t.component.preset.set('standard'); t.component.reserve();
    t.component.focus.set('city'); t.component.confirmFounding();
    expect(t.transport.commit).not.toHaveBeenCalled();
    expect(t.component.status()).toContain('draft or quote changed');
    expect(t.component.name()).toBe('Our foothold');
  });

  it('retains failed submissions without fabricating a payment or flight', () => {
    const t = setup();
    t.transport.commit.mockReturnValue(false);
    t.component.reserve();
    expect(t.component.saved()).toBe(false);
    expect(t.component.status()).toContain('cannot reserve');
    expect(t.component.settlers()).toBe(shared.settlerStep);
    expect(t.flights()).toEqual([]);
    t.component.reserve();
    expect(t.transport.commit.mock.calls[1]?.[0]).toBe(t.transport.commit.mock.calls[0]?.[0]);
  });

  it('blocks null quotes, invalid numbers and off-step quantities without clamping the Earth pool', () => {
    const t = setup();
    for (const settlers of [0, -1, NaN, 1.5, shared.settlerStep + 1, Number.MAX_SAFE_INTEGER + 1]) {
      t.component.settlers.set(settlers); t.component.reserve();
    }
    expect(t.transport.commit).not.toHaveBeenCalled();
    t.component.settlers.set(shared.settlerStep);
    t.transport.quote.mockReturnValue(null);
    t.year.update(value => value + 1);
    t.component.reserve();
    expect(t.component.quote()).toBeNull();
    expect(t.transport.commit).not.toHaveBeenCalled();
  });

  it('edits the same allocation and immutable target IDs; ticks do not erase the draft', () => {
    const t = setup(), allocation = t.allocation();
    t.component.edit(allocation);
    t.component.name.set('Revised name');
    t.component.settlers.set(shared.settlerStep * 2);
    t.year.update(value => value + 1); t.fixture.detectChanges();
    t.component.reserve(); t.component.confirmFounding();
    expect(t.transport.commit).toHaveBeenCalledWith(allocation.id, {
      ...allocation.target, settlementName: 'Revised name',
    }, shared.settlerStep * 2, t.cost);
  });

  it('lets an edited allocation move atomically to the currently selected ordinary settlement', () => {
    const t = setup(), allocation = t.allocation();
    const second = { ...ordinarySettlerResident(), id: 'second', name: 'Second' };
    t.residents.set({ home: ordinarySettlerResident(), second });
    t.component.edit(allocation);
    t.selected.set(second);
    t.fixture.detectChanges();
    t.component.reserve();

    expect(t.transport.commit).toHaveBeenCalledWith(allocation.id, {
      kind: 'existing_settlement', planetId: 'mars', settlementId: 'second',
    }, allocation.settlers, t.cost);
  });

  it('delegates cancellation without optimistically removing a retained reservation', () => {
    const t = setup(), allocation = t.allocation();
    t.pool.update(pool => ({ ...pool, allocations: [allocation] }));
    t.transport.cancel.mockReturnValue(false);
    t.component.cancel(allocation);
    expect(t.transport.cancel).toHaveBeenCalledWith(allocation.id);
    expect(t.pool().allocations).toEqual([allocation]);
    expect(t.component.status()).toContain('cannot cancel');
  });

  it('never auto-launches on fusion unlock; launches only the explicit saved allocation ID', () => {
    const t = setup(), allocation = t.allocation();
    t.component.launch(allocation);
    expect(t.transport.launchFusion).not.toHaveBeenCalled();
    t.techs.set(['fusion']); t.fixture.detectChanges();
    expect(t.transport.launchFusion).not.toHaveBeenCalled();
    t.component.launch(allocation);
    expect(t.transport.launchFusion).toHaveBeenCalledExactlyOnceWith(allocation.id);
  });

  it('holds a cloud project flight on Earth until all components arrive', () => {
    const t = setup();
    t.planetId.set('venus'); t.selected.set(cloudSettlerResident());
    t.residents.set({ home: cloudSettlerResident() }); t.techs.set(['fusion']); t.fixture.detectChanges();
    const cloud = { ...t.allocation(), target: cloudSettlerTarget() };
    const project = {
      id: cloud.target.settlementId, name: cloud.target.name, siteId: cloud.target.siteId,
      primaryFocus: cloud.target.primaryFocus, settlersCommitted: cloud.settlers,
      investmentPresetId: cloud.target.investmentPresetId, investedMercuryResources: t.cost,
      requiredComponentIds: ['venus_vat', 'venus_life_support'], completedComponentIds: [],
      startedYear: t.year(),
    };
    t.pool.update(pool => ({ ...pool, allocations: [cloud] }));
    t.cloudProjects.set({ [cloud.target.projectId]: project });
    t.fixture.detectChanges();
    expect(t.component.cloudProjectReady(cloud.target)).toBe(false);
    expect(t.host.textContent).toContain('hold this flight');
    expect(t.host.textContent).not.toContain('We launch our funded cloud flight by fusion');
    t.component.edit(cloud); t.component.cancel(cloud); t.component.launch(cloud);
    expect(t.transport.commit).not.toHaveBeenCalled();
    expect(t.transport.cancel).not.toHaveBeenCalled();
    expect(t.transport.launchFusion).not.toHaveBeenCalled();

    t.cloudProjects.set({ [cloud.target.projectId]: { ...project,
      completedComponentIds: project.requiredComponentIds } });
    t.fixture.detectChanges();
    expect(t.component.cloudProjectReady(cloud.target)).toBe(true);
    expect(t.host.textContent).toContain('We launch our funded cloud flight by fusion');
    t.component.launch(cloud);
    expect(t.transport.launchFusion).toHaveBeenCalledExactlyOnceWith(cloud.id);
  });

  it('renders only genuine paid flights and clears draft identity after timeline replacement', () => {
    const t = setup();
    expect(t.host.textContent).toContain('no paid flights');
    t.flights.set([{ id: 'flight', allocationId: 'paid-allocation', target: ordinarySettlerTarget(),
      settlers: 10_000, paidCost: t.cost, launchedYear: 2101.25, arrivalYear: 2105.25,
      propulsionMode: 'chemical' }]);
    t.component.edit(t.allocation()); t.component.name.set('Unsaved');
    t.revision.update(value => value + 1); t.fixture.detectChanges();
    expect(t.component.editing()).toBeNull();
    expect(t.component.name()).toBe('');
    expect(t.host.textContent).toContain('arrive by year 2106');
    expect(t.host.textContent).toContain(`We paid ${t.component.formatCost(t.cost)}`);
  });
});
