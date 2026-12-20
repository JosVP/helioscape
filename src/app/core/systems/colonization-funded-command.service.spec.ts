import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '@app/core/services/game-state.service';
import { ColonizationService } from './colonization.service';
import { createOrdinarySettlementTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';

describe('atomic funded population commands', () => {
  it('requires funded transport before ordinary development can add residents', () => {
    configureColonizationTest('mars');
    const gameState = TestBed.inject(GameStateService);
    const commands = TestBed.inject(ColonizationService);
    const settlement = createOrdinarySettlementTestRecord('mars', { id: 'mature',
      population: 1_200_000 });
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars,
      reserves: { food: 10, minerals: 50, components: 50 }, settlements: { mature: settlement } } });
    const beforeResources = gameState.mercuryResources();
    const beforeColonization = gameState.colonization();
    const quote = commands.evaluateDevelopment({ planetId: 'mars', settlementId: 'mature',
      settlers: 300_000, investmentPresetId: 'standard', targetStage: 'highly_developed' });
    expect(quote).toMatchObject({ isValid: false, reason: 'settlers_require_transport' });
    expect(commands.startDevelopment({ planetId: 'mars', settlementId: 'mature',
      settlers: 300_000, investmentPresetId: 'standard', targetStage: 'highly_developed' })).toBe(false);
    expect(gameState.colonization()).toBe(beforeColonization);
    expect(gameState.mercuryResources()).toBe(beforeResources);
  });

  it('rejects an unaffordable paid investment without negative balances or reserved settlers', () => {
    configureColonizationTest('mars');
    const gameState = TestBed.inject(GameStateService);
    const commands = TestBed.inject(ColonizationService);
    const settlement = createOrdinarySettlementTestRecord('mars', { id: 'mature',
      population: 1_200_000 });
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars, settlements: { mature: settlement } } });
    const stock = gameState.mercuryResources();
    gameState.updateMercuryResources({ commonOre: -stock.commonOre,
      rareMetals: -stock.rareMetals, polarVolatiles: -stock.polarVolatiles });
    const before = gameState.colonization();
    expect(commands.startDevelopment({ planetId: 'mars', settlementId: 'mature',
      settlers: 300_000, investmentPresetId: 'standard', targetStage: 'highly_developed' })).toBe(false);
    expect(gameState.colonization()).toBe(before);
    expect(gameState.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  });

  it('activates secondary focus for the half-primary benchmark, keeps residents fixed and charges local stock first', () => {
    configureColonizationTest('mars');
    const gameState = TestBed.inject(GameStateService);
    const commands = TestBed.inject(ColonizationService);
    const settlement = createOrdinarySettlementTestRecord('mars', { id: 'mature',
      population: 1_200_000 });
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars,
      reserves: { food: 0, minerals: 100_000, components: 2_000 },
      settlements: { mature: settlement } } });
    const beforeResources = gameState.mercuryResources();
    const evaluation = commands.evaluateSecondaryFocusActivation('mars', 'mature', 'city');
    expect(evaluation.status).toBe('ready');
    if (evaluation.status !== 'ready') return;
    expect(evaluation.quote).toMatchObject({
      totalTonnes: { food: 0, minerals: 600_000, components: 180_000 },
      localTonnes: { food: 0, minerals: 100_000, components: 2_000 },
    });
    const beforeStaleAttempt = gameState.mercuryResources();
    expect(gameState.commitSecondaryFocusActivation('mars', 'mature', 'city',
      evaluation.quote, gameState.gameYear() - 1)).toBe(false);
    expect(gameState.mercuryResources()).toBe(beforeStaleAttempt);
    expect(commands.activateSecondaryFocus('mars', 'mature', 'city')).toBe(true);
    const activated = gameState.colonization().mars.settlements['mature'];
    expect(activated).toMatchObject({ population: 1_200_000, secondaryFocus: {
      focus: 'city', activationPrimaryPopulation: 1_200_000, assignedPopulation: 0,
    } });
    expect(gameState.colonization().mars.reserves).toEqual({ food: 0, minerals: 0, components: 0 });
    expect(gameState.mercuryResources().commonOre).toBe(beforeResources.commonOre
      - evaluation.quote.mercuryCost.commonOre);
    expect(commands.activateSecondaryFocus('mars', 'mature', 'city')).toBe(false);
  });

  it('rejects an unaffordable secondary activation without changing focus or ledgers', () => {
    configureColonizationTest('mars');
    const gameState = TestBed.inject(GameStateService);
    const commands = TestBed.inject(ColonizationService);
    const settlement = createOrdinarySettlementTestRecord('mars', { id: 'mature',
      population: 1_200_000 });
    const state = gameState.colonization();
    gameState.setColonizationState({ ...state, mars: { ...state.mars,
      settlements: { mature: settlement } } });
    const stock = gameState.mercuryResources();
    gameState.updateMercuryResources({ commonOre: -stock.commonOre,
      rareMetals: -stock.rareMetals, polarVolatiles: -stock.polarVolatiles });
    const before = gameState.colonization();
    expect(commands.activateSecondaryFocus('mars', 'mature', 'city')).toBe(false);
    expect(gameState.colonization()).toBe(before);
    expect(gameState.colonization().mars.settlements['mature']).toMatchObject({
      kind: 'ordinary', secondaryFocus: null,
    });
    expect(gameState.colonization().mars.reserves).toEqual({ food: 0, minerals: 0, components: 0 });
    expect(gameState.mercuryResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
  });
});
