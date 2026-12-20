import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { PlanetBioComposerState, PlanetTerraformingState } from '@app/core/models';
import { DataService } from '../data.service';
import { GameStateService } from '../game-state.service';
import { buildColonizationAnnualInput } from '../../systems/colonization/colonization-annual-input';
import { settleColonizationAnnualEconomy } from '../../systems/colonization/colonization-annual-economy';
import { getActiveProjectionContext } from '../../systems/colonization/colonization-projection';
import { resolveRegionCharacteristics } from '../../systems/colonization/colonization-characteristics';
import { projectionMatchesPath } from '../../systems/colonization/colonization-projection';
import { createOrdinarySettlementTestRecord } from '../../testing/colonization-state-test-fixtures';
import { configureColonizationTest } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';

describe('live Highly Developed culture occurrence', () => {
  it('records canonical Mars terraforming completion in the annual root commit', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const definition = data.getTerraformingPlanet('mars');
    const phases = definition.phases.filter(phase => projectionMatchesPath(phase.pathVariant, 'default'));
    const final = [...phases].sort((left, right) => right.order - left.order)[0];
    if (!final) throw new Error('Missing final Mars phase');
    const current = game.terraforming()['mars'];
    const completed: PlanetTerraformingState = { ...current, currentPhaseId: final.id,
      completedPhaseIds: [...(definition.openingDecision ? [definition.openingDecision.id] : []),
        ...phases.filter(phase => phase.id !== final.id).map(phase => phase.id)] };
    const composer: PlanetBioComposerState = { planetId: 'mars', committed: true, slots: [],
      progressFraction: 1, progressStartYear: game.gameYear(), progressDurationYears: 20,
      firedMilestoneIds: [] };
    game.initPlanetTerraforming('mars', completed);
    game.setBioComposer({ mars: composer });
    const year = game.gameYear() + 1;
    const input = buildColonizationAnnualInput(game.colonization(), year, data,
      game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
    if (!input) throw new Error('Expected canonical annual input');
    const result = settleColonizationAnnualEconomy(input.query);
    if (result.status !== 'ready') throw new Error('Expected annual funding result');
    expect(game.commitColonizationAnnualSettlement(input, result)).toBe(true);

    expect(game.colonization().mars.milestoneHistory.terraformingCompletionAchievement).toEqual({
      year, profileId: 'mars',
    });
    expect(game.cultureEventQueue().some(entry => entry.eventId === 'ce_mars_terraforming_complete')).toBe(true);
  });

  it('records an eligible Mars civilization achievement in the annual root commit', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const definition = data.getColonizationPlanet('mars');
    const terraforming = game.terraforming()['mars'];
    const phaseId = terraforming.currentPhaseId;
    const phase = data.getTerraformingPlanet('mars').phases.find(item => item.id === phaseId);
    if (!phase) throw new Error('Missing active Mars phase');
    const projection = getActiveProjectionContext(terraforming);
    const roles = [
      { focus: 'agriculture' as const, population: 40_000_000,
        matches: (fertility: number, minerals: number, habitability: number) => fertility >= 2 },
      { focus: 'mining' as const, population: 30_000_000,
        matches: (_fertility: number, minerals: number) => minerals >= 3 },
      { focus: 'city' as const, population: 30_000_000,
        matches: (_fertility: number, _minerals: number, habitability: number) => habitability >= 3 },
    ];
    const usedRegions = new Set<string>();
    const settlements = Object.fromEntries(roles.map((role, index) => {
      const region = definition.regions.find(candidate => {
        if (usedRegions.has(candidate.id)) return false;
        const traits = resolveRegionCharacteristics(candidate, { phase, phaseId,
          activeVariant: projection.activeVariant, activeChoiceIds: projection.activeChoiceIds,
          isProjected: false });
        return traits.status === 'available' && role.matches(traits.characteristics.fertilityStars,
          traits.characteristics.effectiveMineralsStars, traits.characteristics.habitabilityStars);
      });
      if (!region) throw new Error(`Missing suitable Mars region for ${role.focus}`);
      usedRegions.add(region.id);
      const settlement = createOrdinarySettlementTestRecord('mars', {
        id: `balanced-${role.focus}-${index}`, regionId: region.id,
        primaryFocus: role.focus, population: role.population,
      });
      return [settlement.id, settlement];
    }));
    const state = game.colonization();
    game.setColonizationState({ ...state, mars: { ...state.mars, isUnlocked: true, settlements } });
    game.updateMercuryResources({ commonOre: 1_000_000_000, rareMetals: 1_000_000_000,
      polarVolatiles: 1_000_000_000 });
    const year = game.gameYear() + 1;
    const input = buildColonizationAnnualInput(game.colonization(), year, data,
      game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
    if (!input) throw new Error('Expected canonical annual input');
    const result = settleColonizationAnnualEconomy(input.query);
    if (result.status !== 'ready') throw new Error('Expected annual funding result');
    expect(game.commitColonizationAnnualSettlement(input, result)).toBe(true);

    expect(game.colonization().mars.milestoneHistory.civilizationAchievement).toEqual({
      year, profileId: 'mars',
    });
    expect(game.colonization().mars.milestoneHistory.terraformingCompletionAchievement).toBeNull();
    expect(game.cultureEventQueue().filter(entry => entry.eventId === 'ce_mars_civilization')).toHaveLength(1);

    const earned = game.colonization().mars.milestoneHistory.civilizationAchievement;
    const available = game.mercuryAvailableResources();
    game.updateMercuryResources({ commonOre: -available.commonOre, rareMetals: -available.rareMetals,
      polarVolatiles: -available.polarVolatiles });
    expect(game.mercuryAvailableResources()).toEqual({ commonOre: 0, rareMetals: 0, polarVolatiles: 0 });
    const populationBeforeDeficit = Object.values(game.colonization().mars.settlements)
      .reduce((total, settlement) => total + settlement.population, 0);
    const deficitInput = buildColonizationAnnualInput(game.colonization(), year + 1, data,
      game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
    if (!deficitInput) throw new Error('Expected annual input during resource deficit');
    const deficitResult = settleColonizationAnnualEconomy(deficitInput.query);
    if (deficitResult.status !== 'ready') throw new Error('Expected deficit settlement result');
    expect(game.commitColonizationAnnualSettlement(deficitInput, deficitResult)).toBe(true);
    expect(game.colonization().mars.milestoneHistory.civilizationAchievement).toEqual(earned);
    expect(Object.values(game.colonization().mars.settlements)
      .reduce((total, settlement) => total + settlement.population, 0)).toBeGreaterThan(populationBeforeDeficit);
  });

  it('records each ordinary settlement milestone once across annual commits and hydration', () => {
    configureColonizationTest('mars');
    const game = TestBed.inject(GameStateService);
    const data = TestBed.inject(DataService);
    const template = data.getAllCultureEvents().find(event =>
      event.trigger.type === 'colonization_milestone' &&
      event.trigger.milestoneId === 'highly_developed' && event.trigger.planet === 'mars');
    if (!template) throw new Error('Missing Mars Highly Developed culture event');
    const settlement = createOrdinarySettlementTestRecord('mars', {
      id: 'mature-city', population: 100_000_000,
    });
    const secondRegion = data.getColonizationPlanet('mars').regions.find(region =>
      region.id !== settlement.regionId && region.projections.length > 0);
    if (!secondRegion) throw new Error('Missing second projected Mars region');
    const secondSettlement = createOrdinarySettlementTestRecord('mars', {
      id: 'mature-city-two', regionId: secondRegion.id, population: 100_000_000,
    });
    const current = game.colonization();
    game.setColonizationState({ ...current, mars: { ...current.mars,
      settlements: { [settlement.id]: settlement, [secondSettlement.id]: secondSettlement } } });
    game.updateMercuryResources({ commonOre: 1_000_000, rareMetals: 1_000_000,
      polarVolatiles: 1_000_000 });
    const firstYear = game.gameYear() + 1;

    for (const year of [firstYear, firstYear + 1]) {
      const input = buildColonizationAnnualInput(game.colonization(), year, data,
        game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
      if (!input) throw new Error('Expected canonical annual input');
      const result = settleColonizationAnnualEconomy(input.query);
      if (result.status !== 'ready') throw new Error('Expected annual funding result');
      expect(game.commitColonizationAnnualSettlement(input, result)).toBe(true);

      const snapshot = game.serialise();
      game.reset();
      game.hydrate(snapshot);
    }

    const occurrences = game.cultureEventQueue().filter(entry => entry.eventId === template.id);
    expect(occurrences).toHaveLength(2);
    const occurrence = occurrences.find(entry => entry.context.kind === 'settlement'
      && entry.context.settlementId === settlement.id);
    if (!occurrence) throw new Error('Expected first queued Highly Developed occurrence');
    expect(new Set(occurrences.map(entry => entry.occurrenceId)).size).toBe(2);
    expect(game.colonization().mars.milestoneHistory.highlyDevelopedSettlementYears[settlement.id]).toBe(firstYear);
    expect(game.colonization().mars.milestoneHistory.highlyDevelopedSettlementYears[secondSettlement.id]).toBe(firstYear);
    expect(occurrence.context).toMatchObject({
      kind: 'settlement', planetId: 'mars', settlementId: settlement.id,
    });

    game.removeEventFromQueue(occurrence.occurrenceId);
    const snapshot = game.serialise();
    game.reset();
    game.hydrate(snapshot);
    const year = firstYear + 2;
    const input = buildColonizationAnnualInput(game.colonization(), year, data,
      game.terraforming(), game.mercuryResources(), game.mercuryAvailableResources(), false);
    if (!input) throw new Error('Expected canonical annual input after hydration');
    const result = settleColonizationAnnualEconomy(input.query);
    if (result.status !== 'ready') throw new Error('Expected annual funding result after hydration');
    expect(game.commitColonizationAnnualSettlement(input, result)).toBe(true);
    const remaining = game.cultureEventQueue().filter(entry => entry.eventId === template.id);
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.context).toMatchObject({
      kind: 'settlement', planetId: 'mars', settlementId: secondSettlement.id,
    });
    expect(game.colonization().mars.milestoneHistory.highlyDevelopedSettlementYears[settlement.id]).toBe(firstYear);
  });
});
