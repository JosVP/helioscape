import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GameStateService } from '../services/game-state.service';
import { ColonizationService } from './colonization.service';
import { advanceEarthSettlerTransits } from './colonization/earth-settler-transit';
import { configureColonizationTest, tuning } from '@app/features/planet-panel/colonization/colonization-panel.spec-helpers';
import { setVenusTestImpact } from '../testing/colonization-state-test-fixtures';

const foundingPaths = [
  { environment: 'surface', phaseId: 'venus_phase_3_wild',
    regionId: 'venus_ishtar_highlands', research: 'venus_cloud_settlement_descent', type: 'surface',
    variant: 'wild' },
  { environment: 'coastal', phaseId: 'venus_phase_4_water',
    regionId: 'venus_ishtar_highlands', research: 'venus_cloud_settlement_descent', type: 'surface',
    variant: 'wild' },
  { environment: 'underwater', phaseId: 'venus_phase_3_wild',
    regionId: 'venus_aphrodite_basin', research: 'venus_marine_habitats', type: 'marine',
    variant: 'wild' },
  { environment: 'surface', phaseId: 'venus_phase_3_europa',
    regionId: 'venus_ishtar_highlands', research: 'venus_cloud_settlement_descent', type: 'surface',
    variant: 'europa_impact' },
  { environment: 'coastal', phaseId: 'venus_phase_3_europa',
    regionId: 'venus_ishtar_highlands', research: 'venus_cloud_settlement_descent', type: 'surface',
    variant: 'europa_impact' },
  { environment: 'underwater', phaseId: 'venus_phase_3_europa',
    regionId: 'venus_aphrodite_basin', research: 'venus_marine_habitats', type: 'marine',
    variant: 'europa_impact' },
] as const;

describe('live Venus ordinary founding', () => {
  it.each(foundingPaths)('funds and delivers $environment settlers on $variant path through the landing gate',
    ({ environment, phaseId, regionId, research, type, variant }) => {
      configureColonizationTest('venus', false);
      const game = TestBed.inject(GameStateService);
      const colonization = TestBed.inject(ColonizationService);
      const terraforming = game.terraforming()['venus'];
      if (!terraforming) throw new Error('Expected Venus terraforming state');
      if (variant === 'europa_impact') {
        setVenusTestImpact(game, environment === 'surface' ? 'europa' : 'callisto');
      } else if (environment !== 'surface') {
        game.updatePlanetEnvironment('venus', { waterCoveragePercent: 50 });
      }
      game.initPlanetTerraforming('venus', { ...terraforming, currentPhaseId: phaseId,
        venusOpeningDecision: variant,
        completedPhaseIds: ['venus_phase_1_cooling', 'venus_phase_2_co2_removal',
          variant === 'wild' ? 'venus_phase_3_wild' : 'venus_phase_3_europa'],
        activeAlwaysAvailableIds: variant === 'wild' ? ['venus_aa_daynight_mirrors'] : [] });
      game.unlockTech(research);
      TestBed.flushEffects();
      expect(game.colonization().venus.unlockedSettlementTypes).toContain(type);

      const request = { planetId: 'venus' as const, settlementId: `venus-founding-${environment}`,
        settlementName: 'Aphrodite Reach', regionId, environment, primaryFocus: 'agriculture' as const,
        settlers: 10_000, investmentPresetId: 'basic' as const };
      const before = game.mercuryResources();
      expect(colonization.evaluateFounding(request).isValid).toBe(true);
      expect(colonization.startFounding(request)).toBe(true);
      const allocation = game.colonization().earthSettlerPool.allocations[0];
      if (!allocation) throw new Error('Expected funded Venus founding allocation');
      expect(game.mercuryResources()).toEqual(before);
      game.hydrate(game.serialise());

      game.unlockTech('earth_fusion_drives');
      expect(game.launchSettlerTransport(allocation.id, game.gameYear(), 'fusion')).toBe(true);
      expect(game.mercuryResources()).toEqual({
        commonOre: before.commonOre - allocation.reservedCost.commonOre,
        rareMetals: before.rareMetals - allocation.reservedCost.rareMetals,
        polarVolatiles: before.polarVolatiles - allocation.reservedCost.polarVolatiles,
      });
      const state = game.colonization();
      const arrival = advanceEarthSettlerTransits(state.venus, state.earthSettlerPool,
        game.gameYear() + 1, tuning, null);
      expect(arrival.state.settlements[request.settlementId]).toMatchObject({
        kind: 'ordinary', id: request.settlementId, name: request.settlementName,
        population: request.settlers, regionId, environment, primaryFocus: 'agriculture',
      });
      expect(arrival.state.fundedSupportCohorts).toContainEqual(expect.objectContaining({
        source: 'founding', residentCount: request.settlers,
      }));
      game.setColonizationState({ ...state, venus: arrival.state });
      game.hydrate(game.serialise());
      expect(game.colonization().venus.settlements[request.settlementId])
        .toMatchObject({ kind: 'ordinary', regionId, environment });
    });
});
