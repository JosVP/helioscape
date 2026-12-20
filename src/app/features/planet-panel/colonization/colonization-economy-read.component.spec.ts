import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { planetQuery } from '@app/core/systems/colonization/colonization-economy-test-fixtures';
import { getPlanetEconomy } from '@app/core/systems/colonization/colonization-economy-snapshot';
import { ColonizationEconomyReadComponent } from './colonization-economy-read.component';
import { preparation } from './colonization-preparation.spec-helpers';

describe('three-resource supplied economy presentation', () => {
  it('replaces scaled economy reads without stale output, and hides totals for missing size', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationEconomyReadComponent);
    for (const [multiplier, coverage] of [[1, 1.92], [1.5, 1.6]]) {
      fixture.componentRef.setInput('query', preparation(multiplier).economy);
      fixture.detectChanges();
      expect(fixture.componentInstance.ready()?.snapshot.productionCoverage.food).toBe(coverage);
      expect(fixture.componentInstance.rows()[0].coverage).toBe(coverage);
      expect((fixture.nativeElement as HTMLElement).textContent).toContain(`${Math.round(coverage * 100)}%`);
    }
    const economy = preparation().economy;
    if (!economy) throw new Error('Missing fixture economy');
    fixture.componentRef.setInput('query', { ...economy, settlements: economy.settlements.map(row => ({ ...row,
      regionSize: undefined })) });
    fixture.detectChanges();
    expect(fixture.componentInstance.result()).toEqual({ status: 'rejected', reason: 'invalid_input' });
    expect(fixture.componentInstance.ready()).toBeNull();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.colonization-preparation__resource')).toHaveLength(0);
  });
  it('does not adapt prototype output or show fictional imported goods when facts are absent', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationEconomyReadComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('authoritative annual economy is not active');
    expect(host.textContent).toContain('Import costs unavailable');
    expect(host.querySelectorAll('.colonization-preparation__resource')).toHaveLength(0);
  });
  it('explains which residents contribute to the live annual forecast', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationEconomyReadComponent);
    fixture.componentRef.setInput('query', planetQuery());
    fixture.componentRef.setInput('live', true);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('ordinary and cloud residents before prepaid arrival support');
    expect(text).toContain('Terminator cities and outposts are excluded');
  });
  it('matches the real service model, retains stock above capacity and leaves coverage uncapped', () => {
    TestBed.resetTestingModule();
    const query = { ...planetQuery(4_000_000, 5), reserveStock: { food: 9e9, minerals: 8e9, components: 7e9 } };
    const before = structuredClone(query), result = getPlanetEconomy(query);
    if (result.status !== 'ready') throw new Error(result.status);
    const fixture = TestBed.createComponent(ColonizationEconomyReadComponent);
    fixture.componentRef.setInput('query', query);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.colonization-preparation__resource')).toHaveLength(3);
    expect(host.textContent).toContain('192%');
    expect(host.textContent).toContain(Math.floor(result.snapshot.annualProduction.food).toLocaleString());
    expect(host.textContent).toContain('Storage full');
    expect(host.textContent).toContain('Forecast needs are not funded imports');
    expect(query).toEqual(before);
    expect(host.textContent).not.toContain('Supplied funded payment:');
  });
  it('handles zero demand and approval-required results without bogus ratios', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationEconomyReadComponent);
    fixture.componentRef.setInput('query', { ...planetQuery(), settlements: [] });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No annual need');
    fixture.componentRef.setInput('query', { ...planetQuery(), economyTuning: null });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('economy tuning');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('NaN');
  });
  it('reconciles fractional planetary forecasts into need, completed production, surplus, coverage and capacity', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationEconomyReadComponent);
    const query = planetQuery(1, 5), before = structuredClone(query);
    fixture.componentRef.setInput('query', query);
    fixture.detectChanges();
    const rows = fixture.componentInstance.rows();
    for (const row of rows) {
      expect(Number.isInteger(row.need)).toBe(true);
      expect(Number.isInteger(row.production)).toBe(true);
      expect(row.surplus).toBe(row.production - row.need);
      expect(row.coverage).toBe(row.need === 0 ? null : row.production / row.need);
      expect(row.capacity).toBe(Math.floor(row.need * (query.economyTuning?.reserveCapacityConsumptionRatio ?? 0)));
    }
    expect(rows[0]).toMatchObject({ need: 2, production: 1, surplus: -1, coverage: 0.5, capacity: 2 });
    expect(rows[2]).toMatchObject({ need: 1, production: 0, surplus: -1, coverage: 0, capacity: 1 });
    const resources = (fixture.nativeElement as HTMLElement).querySelectorAll('.colonization-preparation__resource');
    expect(resources[0].textContent).toContain('50%');
    expect(resources[2].textContent).toContain('0%');
    expect(query).toEqual(before);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Supplied funded payment');
  });
  it('rounds once per planetary total, keeps uncapped coverage and does not change supplied payment or retained stock', () => {
    TestBed.resetTestingModule();
    const query = { ...planetQuery(1, 5), reserveStock: { food: 10, minerals: 20, components: 30 } };
    const fixture = TestBed.createComponent(ColonizationEconomyReadComponent);
    fixture.componentRef.setInput('query', query);
    const payment = Object.freeze({ commonOre: 3, rareMetals: 2, polarVolatiles: 1 });
    fixture.componentRef.setInput('importPayment', payment);
    fixture.detectChanges();
    expect(fixture.componentInstance.rows()[0].need).toBe(2); // ceil(3 * 0.5), not 3 * ceil(0.5).
    expect(fixture.componentInstance.rows().map(row => row.reserves)).toEqual([10, 20, 30]);
    expect(fixture.componentInstance.importPayment()).toBe(payment);
    fixture.componentRef.setInput('query', planetQuery(4_000_000, 5));
    fixture.detectChanges();
    expect(fixture.componentInstance.rows()[0].coverage).toBe(1.92);
  });
});