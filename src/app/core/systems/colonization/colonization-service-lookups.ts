import type {
  ColonizationPlanetId, InvestmentPreset, PlanetTerraformingState, RegionProjection,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import { applyOceanGeography, findRegionProjection, getActiveProjectionContext } from './colonization-projection';
import type { OceanGeographyInput } from './colonization-ocean-geography';

export function getCurrentColonizationProjection(data: DataService,
  terraforming: PlanetTerraformingState | undefined, planetId: ColonizationPlanetId,
  regionId: string | null, ocean?: OceanGeographyInput): RegionProjection | undefined {
  const region = regionId === null ? undefined : data.getColonizationRegion(planetId, regionId);
  const context = getActiveProjectionContext(terraforming);
  const projection = region ? findRegionProjection(region.projections, terraforming?.currentPhaseId ?? null,
    context.activeVariant, context.activeChoiceIds) : undefined;
  return region && projection && ocean ? applyOceanGeography(region, projection, context, ocean) : projection;
}

export function getColonizationInvestmentPreset(data: DataService,
  id: InvestmentPreset['id']): InvestmentPreset | null {
  return data.getColonizationShared().investmentPresets.find((item) => item.id === id) ?? null;
}
