// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import type { GameStateService } from '@app/core/services/game-state.service';
import { PlanetsMenuRowsService } from '@app/features/hud/planets-menu/planets-menu-rows.service';
import { MercurySidebarSpaceTabComponent } from '@app/features/mercury/mercury-hud/sidebar/sidebar-space-tab.component';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureConsumedMoonTest } from './consumed-moon.spec-fixtures';
import { MercuryBuildService } from './mercury-build.service';
import { MercuryLogisticsCatalogService } from './mercury-logistics-catalog.service';
import { MoonSystemService } from './moon-system.service';

describe('Consumed moon navigation and logistics', () => {
  let state: GameStateService;
  beforeEach(() => {
    TestBed.resetTestingModule();
    state = configureConsumedMoonTest();
  });

  it('removes impacted Europa from all navigation expansions, not a disabled Venus child', () => {
    const rows = TestBed.inject(PlanetsMenuRowsService);
    expect(rows.build('jupiter').some(row => row.id === 'europa')).toBe(true);
    state.setEuropaImpacted();
    for (const selection of ['venus', 'jupiter', 'europa', null]) {
      expect(rows.build(selection).some(row => row.id === 'europa')).toBe(false);
    }
  });

  it('removes any destroyed mission moon, retaining captured and native moons', () => {
    // Synthetic future outcome: current rules permit Europa's Venus impact only.
    const saved = state.serialise();
    state.hydrate({ ...saved, jovianMoonMissions: { ...saved.jovianMoonMissions,
      ganymede: { moonId: 'ganymede', status: 'destroyed', destinationPlanetId: 'mars',
        outcome: 'impact', departureYear: 2033, arrivalYear: 2040 },
    } });
    state.startJovianMoonMission('callisto', 'venus', 'capture', 2033, 2040);
    state.completeDueJovianMoonMissions(2040);
    const moons = TestBed.inject(MoonSystemService);
    expect(moons.getState('ganymede')).toMatchObject({ parentId: 'mars', status: 'destroyed' });
    const rows = TestBed.inject(PlanetsMenuRowsService);
    expect(rows.build('mars').some(row => row.id === 'ganymede')).toBe(false);
    expect(rows.build('venus').some(row => row.id === 'callisto' && !row.isLocked)).toBe(true);
    const destinations = TestBed.inject(MercuryLogisticsCatalogService).getEligibleDestinations();
    expect(destinations.some(item => item.id === 'ganymede')).toBe(false);
    expect(destinations.some(item => item.id === 'callisto')).toBe(true);
  });

  it('reactively removes Europa and clears the previously selected Mercury destination', () => {
    state.setMercurySelectedDestination('europa');
    const fixture = TestBed.createComponent(MercurySidebarSpaceTabComponent);
    fixture.detectChanges();
    const options = (): string[] => Array.from(
      fixture.nativeElement.querySelectorAll('option') as NodeListOf<HTMLOptionElement>,
      option => option.value);
    expect(options()).toContain('europa');
    expect(fixture.nativeElement.querySelectorAll('.mercury-sidebar__card').length).toBeGreaterThan(0);
    state.setEuropaImpacted();
    fixture.detectChanges();
    fixture.detectChanges();
    expect(options()).not.toContain('europa');
    expect(state.mercurySelectedDestination()).toBeNull();
    expect(fixture.nativeElement.querySelector('select').value).toBe('');
    expect(fixture.nativeElement.querySelectorAll('.mercury-sidebar__card').length).toBe(0);
  });

  it('rejects stale queue commands before spending resources or adding fabrication', () => {
    const build = TestBed.inject(MercuryBuildService);
    expect(build.canBuildComponent('moon_relocation_fleet', 'europa')).toBe(true);
    state.setEuropaImpacted();
    const before = state.mercuryResources();
    expect(build.canBuildComponent('moon_relocation_fleet', 'europa')).toBe(false);
    expect(build.queueComponent('moon_relocation_fleet', 'europa')).toBe(false);
    expect(state.mercuryResources()).toEqual(before);
    expect(state.mercuryBuildQueue()).toEqual([]);
    expect(TestBed.inject(MercuryLogisticsCatalogService).getEligibleComponents('europa')).toEqual([]);
  });

  it('restores only current-schema moon availability on hydration', () => {
    const catalog = TestBed.inject(MercuryLogisticsCatalogService);
    const original = state.serialise();
    state.setEuropaImpacted();
    expect(catalog.getEligibleDestinations().some(item => item.id === 'europa')).toBe(false);
    const impacted = state.serialise();
    state.hydrate(original);
    expect(catalog.getEligibleDestinations().some(item => item.id === 'europa')).toBe(true);
    state.hydrate(impacted);
    expect(catalog.getEligibleDestinations().some(item => item.id === 'europa')).toBe(false);
  });
});