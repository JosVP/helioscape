// @vitest-environment jsdom
import { TestBed } from '@angular/core/testing';
import type { GameStateService } from '@app/core/services/game-state.service';
import { PlanetsMenuRowsService } from '@app/features/hud/planets-menu/planets-menu-rows.service';
import { MercurySidebarSpaceTabComponent } from '@app/features/mercury/mercury-hud/sidebar/sidebar-space-tab.component';
import { beforeEach, describe, expect, it } from 'vitest';
import { configureConsumedMoonTest, europaImpactComponentIds,
  jovianExportConfigs } from './consumed-moon.spec-fixtures';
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

  it('keeps exporting moons native, selectable, and logistics-eligible', () => {
    const configs = jovianExportConfigs();
    expect(configs.map(config => config.source).sort()).toEqual(['callisto', 'europa', 'ganymede']);
    const original = state.serialise();
    for (const config of configs) {
      state.activateJovianExportNetwork(config.source, config.destination, 2033, config.extractionRate);
      state.progressJovianExportNetwork(config.source, config.extractionRate, 0.1);
    }
    const exporting = state.serialise();
    const moons = TestBed.inject(MoonSystemService);
    const rows = TestBed.inject(PlanetsMenuRowsService);
    const catalog = TestBed.inject(MercuryLogisticsCatalogService);
    for (const snapshot of [exporting, original, exporting]) {
      state.hydrate(snapshot);
      expect(state.jovianExportNetworks()).toEqual(snapshot.jovianExportNetworks);
      for (const config of configs) {
        expect(moons.getState(config.source)).toMatchObject({ parentId: 'jupiter', status: 'native_orbit' });
        expect(moons.isDestroyed(config.source)).toBe(false);
        expect(rows.build('jupiter').find(row => row.id === config.source)).toMatchObject({ isLocked: false });
        expect(rows.build(config.source).find(row => row.id === config.source))
          .toMatchObject({ isLocked: false, isSelected: true, isActive: true });
        expect(rows.build(config.destination).some(row => row.id === config.source)).toBe(false);
        expect(catalog.getEligibleDestinations().some(item => item.id === config.source)).toBe(true);
        expect(catalog.getEligibleComponents(config.source).map(item => item.id)).toContain('ice_extraction_complex');
      }
    }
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
    const catalog = TestBed.inject(MercuryLogisticsCatalogService);
    const componentIds = europaImpactComponentIds();
    expect(componentIds).toEqual([
      'europa_anchoring_network', 'europa_redirection_array', 'europa_guidance_fleet',
    ]);
    expect(catalog.getEligibleComponents('europa').map(item => item.id)).toEqual(expect.arrayContaining(componentIds));
    for (const componentId of componentIds) {
      expect(build.canBuildComponent(componentId, 'europa')).toBe(true);
    }
    state.setEuropaImpacted();
    const before = state.mercuryResources();
    for (const componentId of componentIds) {
      expect(build.canBuildComponent(componentId, 'europa')).toBe(false);
      expect(build.queueComponent(componentId, 'europa')).toBe(false);
    }
    expect(state.mercuryResources()).toEqual(before);
    expect(state.mercuryBuildQueue()).toEqual([]);
    expect(catalog.getEligibleComponents('europa')).toEqual([]);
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