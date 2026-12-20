import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { OrdinarySettlementEnvironment, SettlementFocus, SettlementTier } from '@app/core/models';
import { createOrdinarySettlementTestRecord } from '@app/core/testing/colonization-state-test-fixtures';
import { DataService } from '@app/core/services/data.service';
import { getSettlementTierThreshold } from '@app/core/systems/colonization/colonization-tier';
import { getCurrentSettlementTier } from '@app/core/systems/colonization/colonization-current-tier';
import { makeTerraformingState } from '@app/core/systems/terraforming.service.spec-helpers';
import { populationRegionSize } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { configureColonizationTest } from './colonization-panel.spec-helpers';

interface RuntimeTierCase {
  readonly planetId: 'mars' | 'venus';
  readonly regionId: string;
  readonly environment: OrdinarySettlementEnvironment;
  readonly phaseId: string;
  readonly venusOpeningDecision: 'wild' | 'europa_impact' | null;
  readonly primaryFocuses: readonly SettlementFocus[];
}

const runtimeCases = [
  { planetId: 'mars', regionId: 'mars_elysium', environment: 'surface',
    phaseId: 'mars_phase_1_warming', venusOpeningDecision: null,
    primaryFocuses: ['agriculture', 'mining', 'city'] },
  { planetId: 'venus', regionId: 'venus_ishtar_highlands', environment: 'surface',
    phaseId: 'venus_phase_1_cooling', venusOpeningDecision: 'wild',
    primaryFocuses: ['agriculture', 'mining', 'city'] },
  { planetId: 'venus', regionId: 'venus_ishtar_highlands', environment: 'coastal',
    phaseId: 'venus_phase_bio', venusOpeningDecision: 'wild',
    primaryFocuses: ['agriculture', 'mining', 'city'] },
  { planetId: 'venus', regionId: 'venus_aphrodite_basin', environment: 'underwater',
    phaseId: 'venus_phase_3_europa', venusOpeningDecision: 'europa_impact',
    primaryFocuses: ['agriculture', 'city'] },
] as const satisfies readonly RuntimeTierCase[];

const transitions = [
  ['established', 'pioneer'], ['developed', 'established'],
  ['highly_developed', 'developed'],
] as const satisfies readonly (readonly [Exclude<SettlementTier, 'pioneer'>, SettlementTier])[];

describe('live v6 tier adapter cross-product', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  it('uses the same exact thresholds across current environment, focus, path and size reads', () => {
    configureColonizationTest('mars');
    const data = TestBed.inject(DataService);
    const sizeRead = vi.spyOn(data, 'getColonizationMockRegionSize');
    const populationTuning = data.getColonizationPopulationTuning();

    for (const multiplier of [0.7, 1, 1.5]) {
      sizeRead.mockImplementation((planetId, regionId) =>
        populationRegionSize(multiplier, planetId, regionId));

      for (const scenario of runtimeCases) {
        const definition = data.getColonizationPlanet(scenario.planetId);
        const terraforming = makeTerraformingState({
          planetId: scenario.planetId,
          currentPhaseId: scenario.phaseId,
          venusOpeningDecision: scenario.venusOpeningDecision,
        });

        for (const primaryFocus of scenario.primaryFocuses) {
          const settlement = createOrdinarySettlementTestRecord(scenario.planetId, {
            id: `${scenario.regionId}-${scenario.environment}-${primaryFocus}`,
            regionId: scenario.regionId,
            environment: scenario.environment,
            primaryFocus,
          });
          const baseline = getCurrentSettlementTier(settlement, definition, terraforming, data);
          expect(baseline).toMatchObject({ status: 'ready' });
          if (baseline?.status !== 'ready' || !baseline.capacityFactors) {
            throw new Error('Expected a current projection and region-size tier read');
          }

          for (const [tier, previous] of transitions) {
            const threshold = getSettlementTierThreshold(baseline.capacityFactors, populationTuning, tier);
            if (threshold === null) throw new Error(`Missing ${tier} threshold`);
            for (const offset of [-1, 0, 1]) {
              const result = getCurrentSettlementTier({ ...settlement, population: threshold + offset },
                definition, terraforming, data);
              expect(result).toMatchObject({
                status: 'ready',
                tier: offset < 0 ? previous : tier,
              });
            }
          }
        }
      }
    }
  });
});
