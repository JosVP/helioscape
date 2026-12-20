import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MercuryQueueEntry } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonService } from '@app/core/systems/dyson.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import type { MercuryBuilding } from '@app/core/services/data.service';
import components from '../../../../../../public/data/mercury-components.json';
import buildings from '../../../../../../public/data/mercury-buildings.json';
import { MercuryQueueBarComponent } from './queue-bar.component';

describe('Mercury production queue component icons', () => {
  let component: MercuryQueueBarComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getMercuryComponent: (id: string) => components.find((item) => item.id === id),
      } },
      { provide: GameStateService, useValue: {} },
      { provide: DysonService, useValue: {} },
      { provide: MercuryBuildService, useValue: {
        moveQueueOrder: vi.fn(), cancelQueueEntry: vi.fn(), cancelBuilding: vi.fn(),
      } },
    ] });
    component = TestBed.runInInjectionContext(() => new MercuryQueueBarComponent());
  });

  it.each(['cloud_settlement_frame', 'cloud_settlement_life_support', 'cloud_settlement_power_cell'])(
    'uses the authored asset path for %s instead of requesting a missing snake_case asset', (id) => {
      const definition = components.find((item) => item.id === id);
      expect(component.getComponentIconPath(id)).toBe(definition?.icon);
      expect(component.getComponentIconPath(id)).not.toContain('_');
    },
  );

  it('retains a kebab-case fallback for components without authored icons', () => {
    expect(component.getComponentIconPath('testComponent')).toBe('assets/ai/svg/components/test-component.svg');
    expect(component.getComponentIconPath('test_component')).toBe('assets/ai/svg/components/test-component.svg');
  });
});

describe('Mercury fabrication queue labels', () => {
  it.each([
    { totalYears: 3, progressYears: 2 }, // Basic exceeds the unscaled definition's build time.
    { totalYears: 1, progressYears: 0 }, // Accelerated uses the shorter queue-entry duration.
  ])('labels $progressYears/$totalYears as fabrication, never transit', (timing) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getMercuryComponent: (id: string) => components.find((item) => item.id === id),
      } },
      { provide: GameStateService, useValue: {
        mercuryBuildQueue: signal<MercuryQueueEntry[]>([{ id: 'queue-entry-1',
          componentId: 'cloud_settlement_frame', targetPlanet: 'venus',
          paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 }, ...timing }]),
        mercuryBuildings: signal([]), dysonPanelsAwaitingLaunch: signal(0),
        mercuryFabricationSpeedMultiplier: () => 1,
      } },
      { provide: DysonService, useValue: {
        dysonPanelsLaunchedPerYear: () => 0, dysonLaunchCapacityPerYear: () => 0,
        dysonPanelsPerYear: () => 0,
        hasOperationalMassDriver: () => true, hasOperationalPanelFactory: () => true,
        dysonProductionPaused: () => false, isLaunchBottlenecked: () => false,
        dysonLaunchUtilization: () => 0,
      } },
      { provide: MercuryBuildService, useValue: {
        moveQueueOrder: vi.fn(), cancelQueueEntry: vi.fn(), cancelBuilding: vi.fn(),
      } },
    ] });
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const item = host.querySelector('.queue-bar__item');
    expect(item?.textContent).toContain('Building for Venus');
    expect(item?.textContent).not.toContain('On its way');
    const completedMonths = Math.round(timing.progressYears * 12);
    const totalMonths = Math.max(1, Math.ceil(timing.totalYears * 12));
    expect(item?.textContent).toContain(`${totalMonths - completedMonths}mo`);
    const progress = item?.querySelector('[role="progressbar"]');
    expect(progress?.getAttribute('aria-label')).toContain('fabrication progress');
    expect(progress?.getAttribute('aria-valuetext'))
      .toBe(`${completedMonths} of ${totalMonths} fabrication months complete`);
    expect(progress?.getAttribute('aria-valuemax')).toBe(String(totalMonths));
    expect(item?.querySelector('img')?.getAttribute('src'))
      .toBe(components.find((definition) => definition.id === 'cloud_settlement_frame')?.icon);
  });

  it('projects fabrication months at the current factory speed', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getMercuryComponent: (id: string) => components.find((item) => item.id === id),
      } },
      { provide: GameStateService, useValue: {
        mercuryBuildQueue: signal<MercuryQueueEntry[]>([{ id: 'queue-entry-1',
          componentId: 'cloud_settlement_frame', targetPlanet: 'venus',
          paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
          progressYears: 0, totalYears: 24 }]),
        mercuryBuildings: signal([]), dysonPanelsAwaitingLaunch: signal(0),
        mercuryFabricationSpeedMultiplier: () => 1.5,
      } },
      { provide: DysonService, useValue: {
        dysonPanelsLaunchedPerYear: () => 0, dysonLaunchCapacityPerYear: () => 0,
        dysonPanelsPerYear: () => 0, hasOperationalMassDriver: () => true,
        hasOperationalPanelFactory: () => true, dysonProductionPaused: () => false,
        isLaunchBottlenecked: () => false, dysonLaunchUtilization: () => 0,
      } },
      { provide: MercuryBuildService, useValue: {
        moveQueueOrder: vi.fn(), cancelQueueEntry: vi.fn(), cancelBuilding: vi.fn(),
      } },
    ] });
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();

    const item = (fixture.nativeElement as HTMLElement).querySelector('.queue-bar__item');
    const progress = item?.querySelector('[role="progressbar"]');
    expect(item?.textContent).toContain('192mo');
    expect(progress?.getAttribute('aria-valuemax')).toBe('288');
    expect(progress?.getAttribute('aria-valuetext')).toBe('0 of 288 fabrication months complete');
  });

  it('renders monthly construction progress and remaining time', () => {
    TestBed.resetTestingModule();
    const definitions = buildings as unknown as MercuryBuilding[];
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getMercuryComponent: () => undefined,
        getMercuryBuilding: (id: string) => definitions.find((item) => item.id === id),
      } },
      { provide: GameStateService, useValue: {
        mercuryBuildQueue: signal([]),
        mercuryBuildings: signal([{ id: 'rig', buildingId: 'mining_outpost', col: 0, row: 0,
          paidCost: { commonOre: 2, rareMetals: 1, polarVolatiles: 0 },
          status: 'building', buildProgressYears: 1.5, totalBuildYears: 2 }]),
        dysonPanelsAwaitingLaunch: signal(0),
      } },
      { provide: DysonService, useValue: {
        dysonPanelsLaunchedPerYear: () => 0, dysonLaunchCapacityPerYear: () => 0,
        dysonPanelsPerYear: () => 0, hasOperationalMassDriver: () => true,
        hasOperationalPanelFactory: () => true, dysonProductionPaused: () => false,
        isLaunchBottlenecked: () => false, dysonLaunchUtilization: () => 0,
      } },
      { provide: MercuryBuildService, useValue: {
        moveQueueOrder: vi.fn(), cancelQueueEntry: vi.fn(), cancelBuilding: vi.fn(),
      } },
    ] });
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();

    const item = (fixture.nativeElement as HTMLElement).querySelector('.queue-bar__item');
    const progress = item?.querySelector('[role="progressbar"]');
    expect(item?.textContent).toContain('6mo');
    expect(progress?.getAttribute('aria-valuenow')).toBe('18');
    expect(progress?.getAttribute('aria-valuemax')).toBe('24');
    expect(progress?.getAttribute('aria-valuetext')).toBe('18 of 24 construction months complete');
  });

});