import type {
  ColonizationPlanetId, InvestmentPreset, PlanetTerraformingState, RegionProjection,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import { findRegionProjection, getActiveProjectionContext } from './colonization-projection';

export function getCurrentColonizationProjection(data: DataService,
  terraforming: PlanetTerraformingState | undefined, planetId: ColonizationPlanetId,
  regionId: string | null): RegionProjection | undefined {
  const region = regionId === null ? undefined : data.getColonizationRegion(planetId, regionId);
  const context = getActiveProjectionContext(terraforming);
  return region ? findRegionProjection(region.projections, terraforming?.currentPhaseId ?? null,
    context.activeVariant, context.activeChoiceIds) : undefined;
}

export function getColonizationInvestmentPreset(data: DataService,
  id: InvestmentPreset['id']): InvestmentPreset | null {
  return data.getColonizationShared().investmentPresets.find((item) => item.id === id) ?? null;
}
