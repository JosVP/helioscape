import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { SettlementIdentityService } from '@app/core/systems/settlement-identity.service';
import { configureColonizationTest, seedSettlement } from './colonization-panel.spec-helpers';
import { SettlementHistoryComponent } from './settlement-history.component';

describe('settlement rename draft', () => {
  it('renders the authored cloud subtitle without placeholder-site geography', () => {
    configureColonizationTest('venus');
    const city = seedSettlement('venus');
    const fixture = TestBed.createComponent(SettlementHistoryComponent);
    fixture.componentRef.setInput('planetId', 'venus');
    fixture.componentRef.setInput('settlementId', city.id);
    fixture.detectChanges();
    const subtitle = (fixture.nativeElement as HTMLElement)
      .querySelector('.settlement-history__subtitle');
    expect(subtitle?.textContent).toContain(city.name);
    expect(subtitle?.textContent).toContain('Agricultural Hub');
    expect(subtitle?.textContent).toContain('2033');
    expect(subtitle?.textContent).not.toContain('placeholder');
  });

  it('restores ordinary settlement identity from an exact save', () => {
    configureColonizationTest('mars');
    const city = seedSettlement('mars', {
      population: 600_000,
      secondaryFocus: { focus: 'mining', activationPrimaryPopulation: 400_000,
        assignedPopulation: 200_000, splitRemainder: 0 },
    });
    const gameState = TestBed.inject(GameStateService);
    const identity = TestBed.inject(SettlementIdentityService);
    const expectedSubtitle = identity.subtitle('mars', city.id);
    const expectedTags = identity.tags('mars', city.id);
    if (!expectedSubtitle) throw new Error('Expected an authored ordinary settlement subtitle');
    expect(expectedSubtitle).toContain(city.name);
    expect(expectedSubtitle).toContain('Agricultural Hub');
    expect(expectedSubtitle).toContain('Mining Facility');
    expect(expectedSubtitle).toContain(String(city.foundedYear));
    expect(expectedTags.map((tag) => tag.id)).toEqual(expect.arrayContaining([
      'primary_agriculture_focus', 'secondary_mining_focus',
    ]));

    const snapshot = JSON.parse(JSON.stringify(gameState.serialise())) as ReturnType<GameStateService['serialise']>;
    gameState.reset();
    gameState.hydrate(snapshot);
    expect(gameState.serialise().colonization).toEqual(snapshot.colonization);

    const fixture = TestBed.createComponent(SettlementHistoryComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('settlementId', city.id);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.settlement-history__subtitle')?.textContent).toBe(expectedSubtitle);
    expect([...root.querySelectorAll('.settlement-history__tags li')]
      .map((tag) => tag.textContent?.trim())).toEqual(expectedTags.map((tag) => tag.label));
  });

  it('renders durable civilization and terraforming achievements in the planetary record', () => {
    configureColonizationTest('mars');
    const city = seedSettlement('mars'), gameState = TestBed.inject(GameStateService);
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars, milestoneHistory: {
      civilizationAchievement: { year: 2080, profileId: 'mars' },
      terraformingCompletionAchievement: { year: 2100, profileId: 'mars' },
      highlyDevelopedSettlementYears: {},
    } } });
    const snapshot = gameState.serialise();
    gameState.reset();
    gameState.hydrate(snapshot);
    const fixture = TestBed.createComponent(SettlementHistoryComponent);
    fixture.componentRef.setInput('planetId', 'mars');
    fixture.componentRef.setInput('settlementId', city.id);
    fixture.detectChanges();

    const timeline = (fixture.nativeElement as HTMLElement)
      .querySelector('.settlement-history__timeline')?.textContent ?? '';
    expect(timeline).toContain('A Martian civilization');
    expect(timeline).toContain('Mars met its authored civilization conditions');
    expect(timeline).toContain('Terraforming complete');
    expect(timeline).toContain('2100');
  });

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