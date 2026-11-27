import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { MercuryQueueEntry } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonService } from '@app/core/systems/dyson.service';
import components from '../../../../../../public/data/mercury-components.json';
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
        mercuryBuildQueue: signal<MercuryQueueEntry[]>([{ componentId: 'cloud_settlement_frame',
          targetPlanet: 'venus', ...timing }]),
        mercuryBuildings: signal([]), dysonPanelsAwaitingLaunch: signal(0),
      } },
      { provide: DysonService, useValue: {
        dysonPanelsLaunchedPerYear: () => 0, dysonLaunchCapacityPerYear: () => 0,
        dysonPanelsPerYear: () => 0,
        hasOperationalMassDriver: () => true, hasOperationalPanelFactory: () => true,
        dysonProductionPaused: () => false, isLaunchBottlenecked: () => false,
        dysonLaunchUtilization: () => 0,
      } },
    ] });
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const item = host.querySelector('.queue-bar__item');
    expect(item?.textContent).toContain('Building for Venus');
    expect(item?.textContent).not.toContain('On its way');
    const progress = item?.querySelector('[role="progressbar"]');
    expect(progress?.getAttribute('aria-label')).toContain('fabrication progress');
    expect(progress?.getAttribute('aria-valuetext'))
      .toBe(`${timing.progressYears} of ${timing.totalYears} fabrication years complete`);
    expect(progress?.getAttribute('aria-valuemax')).toBe(String(timing.totalYears));
    expect(item?.querySelector('img')?.getAttribute('src'))
      .toBe(components.find((definition) => definition.id === 'cloud_settlement_frame')?.icon);
  });
});