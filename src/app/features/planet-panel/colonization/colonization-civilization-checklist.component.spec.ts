import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import profiles from '../../../../../public/data/colonization/profiles.json';
import { DataService } from '@app/core/services/data.service';
import { planetQuery } from '@app/core/systems/colonization/colonization-economy-test-fixtures';
import { ColonizationCivilizationChecklistComponent } from './colonization-civilization-checklist.component';

describe('independent civilization history and current conditions', () => {
  it('preserves supplied historical achievements through current deficits, without awarding facts', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DataService, useValue: {
      getColonizationContractDefinitions: () => ({ profiles }),
    } }] });
    const fixture = TestBed.createComponent(ColonizationCivilizationChecklistComponent);
    const history = Object.freeze({ civilizationAchievement: Object.freeze({ year: 9, profileId: 'mars' }),
      terraformingCompletionAchievement: Object.freeze({ year: 8, profileId: 'mars' }),
      highlyDevelopedSettlementYears: Object.freeze({}) });
    fixture.componentRef.setInput('history', history);
    fixture.componentRef.setInput('query', { economy: planetQuery(100_000), isUnlocked: true,
      venusMirrorsOperational: false, venusSpin: 'unresolved', terminators: [], achievement: null });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Historical civilization achieved · year 9');
    expect(host.textContent).toContain('Historical terraforming completion · year 8');
    expect(host.textContent).toContain('Food coverage: 100% — unmet');
    expect(host.textContent).toContain('not all met');
    expect(history.civilizationAchievement.year).toBe(9);
    expect(host.textContent).toContain('No achievement is awarded');
  });
  it('distinguishes absent history from a supplied not-yet-achieved fact', () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(ColonizationCivilizationChecklistComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('achievement unavailable');
    fixture.componentRef.setInput('history', {
      civilizationAchievement: null, terraformingCompletionAchievement: null, highlyDevelopedSettlementYears: {},
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('achievement not yet recorded');
  });
  it.each([[100_000, '96%'], [4_000_000, '192%']])('renders coverage by kind, not raw ratios at %s residents', (population, expected) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: DataService, useValue: {
      getColonizationContractDefinitions: () => ({ profiles }),
    } }] });
    const fixture = TestBed.createComponent(ColonizationCivilizationChecklistComponent);
    fixture.componentRef.setInput('query', { economy: planetQuery(Number(population), 5), isUnlocked: true,
      venusMirrorsOperational: false, venusSpin: 'unresolved', terminators: [], achievement: null });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain(`current: ${expected}`);
    expect(host.textContent).toContain('current: Yes');
    expect(host.textContent).not.toMatch(/current: (0\.96|1\.92|true)/);
  });
});