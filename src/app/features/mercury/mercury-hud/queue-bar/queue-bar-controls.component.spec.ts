import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MercuryQueueEntry, PlacedBuilding } from '@app/core/models';
import type { MercuryBuilding } from '@app/core/services/data.service';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonService } from '@app/core/systems/dyson.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import components from '../../../../../../public/data/mercury-components.json';
import buildings from '../../../../../../public/data/mercury-buildings.json';
import { MercuryQueueBarComponent } from './queue-bar.component';

interface BuildActions {
  moveQueueOrder(orderId: string, direction: 'up' | 'down'): boolean;
  cancelQueueEntry(id: string): boolean;
  cancelBuilding(id: string): boolean;
}

function makeBuildActions(): BuildActions {
  return {
    moveQueueOrder: vi.fn(() => true),
    cancelQueueEntry: vi.fn(() => true),
    cancelBuilding: vi.fn(() => true),
  };
}

function configureQueue(queue: MercuryQueueEntry[], placed: PlacedBuilding[], build: BuildActions): void {
  const buildingDefinitions = buildings as unknown as MercuryBuilding[];
  TestBed.configureTestingModule({ providers: [
    { provide: DataService, useValue: {
      getMercuryComponent: (id: string) => components.find((item) => item.id === id),
      getMercuryBuilding: (id: string) => buildingDefinitions.find((item) => item.id === id),
    } },
    { provide: GameStateService, useValue: {
      mercuryBuildQueue: signal(queue), mercuryBuildings: signal(placed),
      dysonPanelsAwaitingLaunch: signal(0),
      mercuryFabricationSpeedMultiplier: () => 1,
    } },
    { provide: DysonService, useValue: {
      dysonPanelsLaunchedPerYear: () => 0, dysonLaunchCapacityPerYear: () => 0,
      dysonPanelsPerYear: () => 0, hasOperationalMassDriver: () => true,
      hasOperationalPanelFactory: () => true, dysonProductionPaused: () => false,
      isLaunchBottlenecked: () => false, dysonLaunchUtilization: () => 0,
    } },
    { provide: MercuryBuildService, useValue: build },
  ] });
}

const zeroCost = { commonOre: 0, rareMetals: 0, polarVolatiles: 0 };

describe('Mercury queue order controls', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('moves complete waiting project groups and cancels unstarted standalone orders', () => {
    const queue: MercuryQueueEntry[] = [
      { id: 'active', componentId: 'cloud_settlement_frame', targetPlanet: 'venus',
        paidCost: zeroCost, progressYears: 1, totalYears: 3 },
      { id: 'package-1', componentId: 'cloud_settlement_life_support', targetPlanet: 'venus',
        paidCost: { commonOre: 1, rareMetals: 0, polarVolatiles: 0 }, progressYears: 0, totalYears: 3,
        projectId: 'cloud-project', projectKind: 'cloud_settlement' },
      { id: 'package-2', componentId: 'cloud_settlement_power_cell', targetPlanet: 'venus',
        paidCost: { commonOre: 0, rareMetals: 1, polarVolatiles: 0 }, progressYears: 0, totalYears: 3,
        projectId: 'cloud-project', projectKind: 'cloud_settlement' },
      { id: 'standalone', componentId: 'cloud_settlement_frame', targetPlanet: 'mars',
        paidCost: { commonOre: 2, rareMetals: 0, polarVolatiles: 0 }, progressYears: 0, totalYears: 3 },
    ];
    const build = makeBuildActions();
    configureQueue(queue, [], build);
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();
    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('.queue-bar__item');

    const activeUp = items[0]?.querySelector<HTMLButtonElement>('.queue-bar__action');
    expect(activeUp?.disabled).toBe(true);
    activeUp?.click();
    items[1]?.querySelectorAll<HTMLButtonElement>('.queue-bar__action')[1]?.click();
    expect(items[2]?.querySelectorAll('button')).toHaveLength(0);
    items[3]?.querySelectorAll<HTMLButtonElement>('.queue-bar__action')[2]?.click();

    expect(build.moveQueueOrder).toHaveBeenCalledOnce();
    expect(build.moveQueueOrder).toHaveBeenCalledWith('project:cloud-project', 'down');
    expect(build.cancelQueueEntry).toHaveBeenCalledOnce();
    expect(build.cancelQueueEntry).toHaveBeenCalledWith('standalone');
  });

  it('offers building cancellation only before its first construction month', () => {
    const placed: PlacedBuilding[] = [
      { id: 'waiting-building', buildingId: 'factory', col: 0, row: 0,
        paidCost: { commonOre: 4, rareMetals: 2, polarVolatiles: 0 },
        status: 'building', buildProgressYears: 0, totalBuildYears: 2 },
      { id: 'started-building', buildingId: 'factory', col: 2, row: 0,
        paidCost: { commonOre: 4, rareMetals: 2, polarVolatiles: 0 },
        status: 'building', buildProgressYears: 1 / 12, totalBuildYears: 2 },
    ];
    const build = makeBuildActions();
    configureQueue([], placed, build);
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();
    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('.queue-bar__item');

    items[0]?.querySelector<HTMLButtonElement>('.queue-bar__action')?.click();
    expect(items[1]?.querySelector('.queue-bar__action')).toBeNull();
    expect(build.cancelBuilding).toHaveBeenCalledOnce();
    expect(build.cancelBuilding).toHaveBeenCalledWith('waiting-building');
  });

  it('offers one whole-order cancellation only while every normal package is unstarted', () => {
    const queue: MercuryQueueEntry[] = [
      { id: 'active', componentId: 'odn', targetPlanet: 'mars', paidCost: zeroCost,
        progressYears: 1 / 12, totalYears: 3 },
      { id: 'order-a', componentId: 'odn', targetPlanet: 'mars', paidCost: zeroCost,
        progressYears: 0, totalYears: 3, orderId: 'normal-order' },
      { id: 'order-b', componentId: 'odn', targetPlanet: 'mars', paidCost: zeroCost,
        progressYears: 0, totalYears: 3, orderId: 'normal-order' },
    ];
    const build = makeBuildActions();
    configureQueue(queue, [], build);
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();
    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('.queue-bar__item');
    const firstPackageButtons = items[1]?.querySelectorAll<HTMLButtonElement>('.queue-bar__action');
    const secondPackageButtons = items[2]?.querySelectorAll<HTMLButtonElement>('.queue-bar__action');

    expect(firstPackageButtons).toHaveLength(3);
    expect(secondPackageButtons).toHaveLength(0);
    firstPackageButtons?.[2]?.click();
    expect(build.cancelQueueEntry).toHaveBeenCalledOnce();
    expect(build.cancelQueueEntry).toHaveBeenCalledWith('order-a');
  });

  it('hides cancellation after any package in a normal order has started', () => {
    const queue: MercuryQueueEntry[] = [
      { id: 'order-a', componentId: 'odn', targetPlanet: 'mars', paidCost: zeroCost,
        progressYears: 1 / 12, totalYears: 3, orderId: 'normal-order', orderStarted: true },
      { id: 'order-b', componentId: 'odn', targetPlanet: 'mars', paidCost: zeroCost,
        progressYears: 0, totalYears: 3, orderId: 'normal-order', orderStarted: true },
    ];
    const build = makeBuildActions();
    configureQueue(queue, [], build);
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();
    const item = (fixture.nativeElement as HTMLElement).querySelector('.queue-bar__item');
    const buttons = item?.querySelectorAll<HTMLButtonElement>('.queue-bar__action');

    expect(buttons).toHaveLength(2);
    expect(Array.from(buttons ?? []).some(button => button.textContent?.trim() === 'Cancel')).toBe(false);
    buttons?.[1]?.click();
    expect(build.cancelQueueEntry).not.toHaveBeenCalled();
  });
});
