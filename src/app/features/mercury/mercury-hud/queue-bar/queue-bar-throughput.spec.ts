import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { DysonService } from '@app/core/systems/dyson.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { beforeEach, describe, expect, it } from 'vitest';
import { MercuryQueueBarComponent } from './queue-bar.component';

describe('Mercury Dyson throughput feedback', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function setup() {
    const capacity = signal(32e12);
    const launched = signal(32e12);
    const backlog = signal(16e12);
    const paused = signal(false);
    const bottleneck = signal(true);
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {} },
      { provide: GameStateService, useValue: {
        mercuryBuildings: signal([]), mercuryBuildQueue: signal([]), dysonPanelsAwaitingLaunch: backlog,
        mercuryFabricationSpeedMultiplier: () => 1,
      } },
      { provide: DysonService, useValue: {
        dysonPanelsPerYear: signal(48e12), dysonPanelsLaunchedPerYear: launched,
        dysonLaunchCapacityPerYear: capacity, dysonProductionPaused: paused,
        hasOperationalMassDriver: signal(true), hasOperationalPanelFactory: signal(true),
        isLaunchBottlenecked: bottleneck, dysonLaunchUtilization: () => launched() / capacity(),
      } },
      { provide: MercuryBuildService, useValue: {
        moveQueueOrder: () => undefined, cancelQueueEntry: () => undefined,
        cancelBuilding: () => undefined,
      } },
    ] });
    const fixture = TestBed.createComponent(MercuryQueueBarComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, capacity, launched, backlog, paused, bottleneck };
  }

  it('shows factory output separately from launch capacity and backlog', () => {
    const { host } = setup();
    const item = host.querySelector('.queue-bar__item--dyson');
    expect(item?.textContent).toContain('Factory output: 48T/yr');
    expect(item?.textContent).toContain('Launch capacity: 32T/yr');
    expect(item?.textContent).toContain('32T panels/yr launched');
    expect(item?.textContent).toContain('16T queued');
    expect(item?.textContent).toContain('surplus panels wait in the backlog');
    expect(item?.getAttribute('aria-label')).toContain('factory output 48 trillion per year');
    expect(item?.getAttribute('aria-label')).toContain('launch capacity 32 trillion per year');
  });

  it('updates the displayed rate above 32T when a second driver has capacity', () => {
    const { fixture, host, capacity, launched, backlog, bottleneck } = setup();
    capacity.set(64e12);
    launched.set(48e12);
    backlog.set(0);
    bottleneck.set(false);
    fixture.detectChanges();
    const item = host.querySelector('.queue-bar__item--dyson');
    expect(item?.textContent).toContain('48T panels/yr launched');
    expect(item?.textContent).toContain('Launch capacity: 64T/yr');
    expect(item?.textContent).not.toContain('Launch bottleneck');
  });

  it('explains construction pauses instead of calling a paused queue shipping', () => {
    const { fixture, host, paused, launched } = setup();
    paused.set(true);
    launched.set(0);
    fixture.detectChanges();
    const item = host.querySelector('.queue-bar__item--dyson');
    expect(item?.textContent).toContain('Construction / fabrication priority');
    expect(item?.textContent).toContain('pause panel production and launch');
    expect(item?.getAttribute('aria-label')).toContain('construction or fabrication');
  });
});