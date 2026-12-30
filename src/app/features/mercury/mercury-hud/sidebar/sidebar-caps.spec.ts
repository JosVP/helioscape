import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { MercuryBuilding, PlacedBuilding } from '@app/core/models';
import { DataService } from '@app/core/services/data.service';
import { GameStateService } from '@app/core/services/game-state.service';
import { MercuryBuildService } from '@app/core/systems/mercury-build.service';
import { beforeEach, describe, expect, it } from 'vitest';
import definitions from '../../../../../../public/data/mercury-buildings.json';
import { MercurySidebarComponent } from './sidebar.component';
import { quoteMercuryPayment } from '@app/core/models/mercury-payment';

describe('Mercury capped build entries', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function setup(id: string) {
    const buildings = (definitions as unknown as MercuryBuilding[])
      .filter((definition) => definition.id === id);
    const definition = buildings[0];
    const placed = signal<PlacedBuilding[]>([]);
    const resources = signal({ commonOre: 1000, rareMetals: 1000, polarVolatiles: 1000 });
    const setCount = (count: number): void => placed.set(Array.from({ length: count }, (_, index) => ({
      id: `${id}-${index}`, buildingId: id, col: index * 3, row: 0,
      paidCost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 },
      status: index === 0 ? 'operational' : 'building', buildProgressYears: 0, totalBuildYears: 4,
    })));
    TestBed.configureTestingModule({ providers: [
      { provide: DataService, useValue: {
        getAllMercuryBuildings: () => buildings,
        getMercuryBuilding: (buildingId: string) => buildings.find((building) => building.id === buildingId),
      } },
      { provide: GameStateService, useValue: {
        quoteMercuryPayment,
        completedTechs: signal([]), mercuryBuildings: placed, mercuryAvailableResources: resources,
        mercuryMiners: signal({ poolCount: 0, assignments: {} }),
      } },
      { provide: MercuryBuildService, useValue: {} },
    ] });
    // Keep these tests on the build palette, without instantiating the canvas or unrelated tabs.
    TestBed.overrideComponent(MercurySidebarComponent, { set: { imports: [], schemas: [NO_ERRORS_SCHEMA] } });
    const fixture = TestBed.createComponent(MercurySidebarComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, definition, setCount, resources };
  }

  it.each(['factory', 'volatiles_extractor'])(
    'keeps %s visible, disabled and explained when capped', (id) => {
      const { fixture, component, definition, setCount } = setup(id);
      setCount(definition.maxInstances ?? 0);
      fixture.detectChanges();
      expect(component.filteredBuildings().map((building) => building.id)).toEqual([id]);
      const host = fixture.nativeElement as HTMLElement;
      const card = host.querySelector<HTMLElement>('.mercury-sidebar__card');
      expect(card?.getAttribute('aria-disabled')).toBe('true');
      expect(card?.textContent).toContain(`${definition.maxInstances}/${definition.maxInstances}`);
      expect(card?.textContent).toContain('including construction');
      card?.click();
      card?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      expect(component.selectedBuildingId()).toBeNull();
    },
  );

  it('clears stale placement selection when construction reaches the cap', () => {
    const { fixture, component, definition, setCount } = setup('factory');
    const selected: (string | null)[] = [];
    component.buildingSelected.subscribe((id) => selected.push(id));
    setCount((definition.maxInstances ?? 0) - 1);
    component.selectBuilding('factory');
    fixture.detectChanges();
    expect(component.selectedBuildingId()).toBe('factory');
    setCount(definition.maxInstances ?? 0);
    fixture.detectChanges();
    expect(component.selectedBuildingId()).toBeNull();
    expect(selected).toEqual(['factory', null]);
  });

  it('keeps insufficient-resource feedback distinct from a reached cap', () => {
    const { fixture, resources } = setup('factory');
    resources.set({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.mercury-sidebar__blocked-reason')?.textContent).toContain('more resources');
  });
});