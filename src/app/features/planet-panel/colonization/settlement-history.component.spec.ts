import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettlementIdentityService } from '@app/core/systems/settlement-identity.service';
import { configureColonizationTest, seedSettlement } from './colonization-panel.spec-helpers';
import { SettlementHistoryComponent } from './settlement-history.component';

describe('settlement rename draft', () => {
  for (const planetId of ['mars', 'venus'] as const) {
    it(`preserves ${planetId} edits and validation status through year and population updates`, () => {
      configureColonizationTest(planetId);
      const city = seedSettlement(planetId), gameState = TestBed.inject(GameStateService);
      const fixture = TestBed.createComponent(SettlementHistoryComponent);
      fixture.componentRef.setInput('planetId', planetId);
      fixture.componentRef.setInput('settlementId', city.id);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input');
      if (!input) throw new Error('Expected rename input');
      input.value = ' ';
      input.dispatchEvent(new Event('input'));
      component.rename();
      const status = component.status();
      expect(status).not.toBe('');
      input.value = 'Our unfinished rename';
      input.dispatchEvent(new Event('input'));
      gameState.advanceYear();
      gameState.setColonizationSettlementPopulation(planetId, city.id, city.population + 10_000);
      fixture.detectChanges();
      expect(component.renameValue()).toBe('Our unfinished rename');
      expect(input.value).toBe('Our unfinished rename');
      expect(component.status()).toBe(status);
      expect(gameState.colonization()[planetId].settlements[city.id]?.name).toBe(city.name);
    });

    it(`resets for ${planetId} city selection even when persisted names match`, () => {
      configureColonizationTest(planetId);
      const first = seedSettlement(planetId), second = seedSettlement(planetId, { id: 'second_city' });
      const fixture = TestBed.createComponent(SettlementHistoryComponent);
      fixture.componentRef.setInput('planetId', planetId);
      fixture.componentRef.setInput('settlementId', first.id);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      component.renameValue.set('Uncommitted rename');
      component.status.set('Previous status');
      fixture.componentRef.setInput('settlementId', second.id);
      fixture.detectChanges();
      expect(component.renameValue()).toBe(second.name);
      expect(component.status()).toBe('');
      fixture.componentRef.setInput('settlementId', null);
      fixture.detectChanges();
      expect(component.renameValue()).toBe('');
    });

    it(`syncs a successful ${planetId} normalized rename and keeps feedback on later ticks`, () => {
      configureColonizationTest(planetId);
      const city = seedSettlement(planetId), gameState = TestBed.inject(GameStateService);
      const fixture = TestBed.createComponent(SettlementHistoryComponent);
      fixture.componentRef.setInput('planetId', planetId);
      fixture.componentRef.setInput('settlementId', city.id);
      fixture.detectChanges();
      const component = fixture.componentInstance;
      component.renameValue.set('  Our new name  ');
      component.rename();
      fixture.detectChanges();
      expect(gameState.colonization()[planetId].settlements[city.id]?.name).toBe('Our new name');
      expect(component.renameValue()).toBe('Our new name');
      expect(component.status()).toBe('Settlement name updated.');
      gameState.advanceYear();
      gameState.setColonizationSettlementPopulation(planetId, city.id, city.population + 20_000);
      fixture.detectChanges();
      expect(component.status()).toBe('Settlement name updated.');
      expect(component.renameValue()).toBe('Our new name');
      component.renameValue.set('Another unfinished name');
      TestBed.inject(SettlementIdentityService).rename(planetId, city.id, 'Externally changed name');
      fixture.detectChanges();
      expect(component.renameValue()).toBe('Externally changed name');
      expect(component.status()).toBe('');
    });
  }

  it('resets on planet selection even for matching city IDs and names', () => {
    configureColonizationTest('mars');
    const city = seedSettlement('mars', { id: 'shared_city' });
    seedSettlement('venus', { id: city.id, name: city.name });
    const fixture = TestBed.createComponent(SettlementHistoryComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('settlementId', city.id);
    fixture.detectChanges();
    fixture.componentInstance.renameValue.set('Uncommitted name');
    fixture.componentInstance.status.set('Previous status');
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.detectChanges();
    expect(fixture.componentInstance.renameValue()).toBe(city.name);
    expect(fixture.componentInstance.status()).toBe('');
  });
});