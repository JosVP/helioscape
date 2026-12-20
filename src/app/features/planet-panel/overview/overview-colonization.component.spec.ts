import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { configureColonizationTest, seedOrdinarySettlement } from '../colonization/colonization-panel.spec-helpers';
import { preparation, preparedRegion } from '../colonization/colonization-preparation.spec-helpers';
import { getSelectedColonizationPreparation } from '../colonization/colonization-preparation-guard';
import { PlanetOverviewComponent } from './overview.component';

describe('overview supplied colonization model', () => {
  it('hides the optional preparation disclosure when no coherent model is supplied', () => {
    configureColonizationTest('mars');
    const fixture = TestBed.createComponent(PlanetOverviewComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('mode', 'overview');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.planet-overview__colonization')).toHaveLength(1);
    expect(host.querySelector('app-colonization-prepared-panel')).toBeNull();
    expect(host.textContent).not.toContain('read-only preparation');
  });

  it.each([1, 1.5])('reuses coherent scale %s economics without granting actual import authority', multiplier => {
    configureColonizationTest('mars');
    const fixture = TestBed.createComponent(PlanetOverviewComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('mode', 'overview');
    const model = preparation(multiplier);
    fixture.componentRef.setInput('colonizationPreparation', model);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('app-colonization-economy-read')).toHaveLength(2);
    expect(host.querySelectorAll('app-colonization-civilization-checklist')).toHaveLength(2);
    const coverage = multiplier === 1 ? '192%' : '160%';
    expect(fixture.componentInstance.preparedColonization()).toBe(model);
    expect(host.textContent).toContain(coverage);
    expect(host.textContent).toContain('Import costs unavailable');
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    expect(host.textContent).not.toContain(coverage);
    expect(host.querySelectorAll('.planet-overview__colonization')).toHaveLength(1);
    expect(host.querySelectorAll('app-colonization-economy-read')).toHaveLength(1);
  });
  it('keeps planet economics when local detail is absent or selected elsewhere', () => {
    configureColonizationTest('mars');
    const fixture = TestBed.createComponent(PlanetOverviewComponent), model = preparation(1.5);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('mode', 'overview');
    for (const selected of [{ ...model, detail: null, founding: null },
      getSelectedColonizationPreparation(model, 'mars_arcadia')]) {
      fixture.componentRef.setInput('colonizationPreparation', selected);
      fixture.detectChanges();
      expect(fixture.componentInstance.preparedColonization()?.economy).toBe(model.economy);
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('160%');
      expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-colonization-economy-read')).toHaveLength(2);
    }
  });
  it('rejects foreign scale maps in overview even when outer and inner map IDs agree', () => {
    configureColonizationTest('mars');
    const fixture = TestBed.createComponent(PlanetOverviewComponent), detail = preparedRegion();
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('mode', 'overview');
    fixture.componentRef.setInput('colonizationPreparation', { ...preparation(), detail: { ...detail,
      regionScale: { ...detail.regionScale, mapId: 'foreign-map', regionSize: { ...detail.regionScale.regionSize,
        read: { ...detail.regionScale.regionSize.read, mapId: 'foreign-map' } } } } });
    fixture.detectChanges();
    expect(fixture.componentInstance.preparedColonization()).toBeNull();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.planet-overview__colonization')).toHaveLength(1);
    expect(host.textContent).not.toContain('192%');
    expect(host.querySelector('app-colonization-prepared-panel')).toBeNull();
  });

  it('updates live facts independently of supplied preparation and selected planet', () => {
    configureColonizationTest('mars');
    const city = seedOrdinarySettlement('mars', { population: 10_000 });
    const game = TestBed.inject(GameStateService);
    const fixture = TestBed.createComponent(PlanetOverviewComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('mode', 'overview');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Current population: 10,000');
    game.setColonizationSettlementPopulation('mars', city.id, 50_000);
    fixture.detectChanges();
    expect(host.textContent).toContain('Current population: 50,000');
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    expect(fixture.componentInstance.liveEconomy.economy()?.planetId).toBe('venus');
    expect(host.textContent).not.toContain('Current population: 50,000');
  });
});