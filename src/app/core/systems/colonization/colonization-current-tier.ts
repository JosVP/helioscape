import type {
  ColonizationPlanetDefinition, PlanetTerraformingState, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import type { SettlementTierResult } from '../../models/colonization-tier.model';
import { getSettlementTier } from './colonization-tier';
import { applyOceanGeography, findRegionProjection, getActiveProjectionContext } from './colonization-projection';
import type { OceanGeographyInput } from './colonization-ocean-geography';

export function getCurrentSettlementTier(settlement: RegionalOrCloudSettlementRecord,
  definition: ColonizationPlanetDefinition, terraforming: PlanetTerraformingState | undefined,
  data: DataService, ocean?: OceanGeographyInput): SettlementTierResult | null {
  if (settlement.kind === 'cloud') {
    return { status: 'approval_required', reason: 'cloud_development' };
  }
  const region = definition.regions.find((item) => item.id === settlement.regionId);
  if (!region) {
    throw new Error(`Colonization tier region unavailable: ${settlement.planetId}/${settlement.regionId}`);
  }
  const context = getActiveProjectionContext(terraforming);
  const rawProjection = findRegionProjection(region.projections, terraforming?.currentPhaseId ?? null,
    context.activeVariant, context.activeChoiceIds);
  const projection = rawProjection && ocean ? applyOceanGeography(region, rawProjection, context, ocean) : rawProjection;
  if (!projection) return null;
  const regionSize = data.getColonizationMockRegionSize(settlement.planetId, settlement.regionId);
  if (!regionSize) return { status: 'approval_required', reason: 'region_size' };
  return getSettlementTier({ settlement, regionSize, habitabilityStars: projection.habitabilityStars,
    populationTuning: data.getColonizationPopulationTuning(),
    economyTuning: data.getColonizationEconomyTuning() });
}
