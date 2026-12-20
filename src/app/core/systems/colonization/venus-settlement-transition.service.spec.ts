import { describe, expect, it } from 'vitest';
import authoredEconomy from '../../../../../public/data/colonization/economy.json';
import { preparedCloudSites, venusColonization } from '@app/core/testing/colonization-test-data';
import { createCloudSettlementTestRecord, createColonizationPlanetTestState } from '@app/core/testing/colonization-state-test-fixtures';
import { getSettlementTier } from './colonization-tier';
import { authoredPopulationTuning, populationRegionSize } from './colonization-population-test-fixtures';
import { getVenusTransitionExecutionReasons } from './venus-transition-execution-policy';
import type { DataService } from '@app/core/services/data.service';
import type { VenusTransitionCapability } from '@app/core/models';

describe('Venus transition approval boundaries', () => {
  it('keeps prepared atmospheric site geography explicitly unapproved', () => {
    expect(preparedCloudSites.length).toBeGreaterThan(0);
    expect(preparedCloudSites.every(site => site.authoringStatus === 'placeholder')).toBe(true);
  });

  it('keeps cloud tier reads gated without imposing a legacy descent population floor', () => {
    const cloud = createCloudSettlementTestRecord({ id: 'aphrodite', population: 1 });
    expect(getSettlementTier({ settlement: cloud, habitabilityStars: 3,
      regionSize: populationRegionSize(1, 'venus'),
      populationTuning: authoredPopulationTuning, economyTuning: authoredEconomy.economy }))
      .toEqual({ status: 'approval_required', reason: 'cloud_development' });
    const authoredCapability = venusColonization.cloudSettlements?.transitionCapabilities
      .find((item) => item.path === 'terrestrial') as VenusTransitionCapability | undefined;
    if (!authoredCapability) throw new Error('Missing terrestrial transition capability');
    expect(getVenusTransitionExecutionReasons({ capability: { ...authoredCapability, requiredTechIds: [],
      requiredChoiceIds: [], allowedSurfaceStates: [], minimumOceanCoveragePercent: 0,
      cost: { commonOre: 0, rareMetals: 0, polarVolatiles: 0 } },
      settlementId: cloud.id, settlement: cloud, state: createColonizationPlanetTestState('venus'),
      destinationRegionId: null, destinationEnvironment: null,
      data: {} as DataService, terraforming: undefined,
      planet: undefined, completedTechs: [], europaImpacted: false, availableResources: {
        commonOre: 0, rareMetals: 0, polarVolatiles: 0,
      } })).toEqual(['Select a valid Venus destination region.']);
  });
});
