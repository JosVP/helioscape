import type {
  ColonizationPlanetDefinition, ColonizationState, PlanetTerraformingState,
  RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';
import { applyOceanGeography, getActiveProjectionContext, findRegionProjection } from './colonization-projection';
import type { OceanGeographyInput } from './colonization-ocean-geography';
import { getNaturalGrowthIncrement, getCloudNaturalGrowthIncrement } from './colonization-natural-growth';
import { getReservedIncomingResidents } from './colonization-cloud-growth-reservations';
import { getResearchedColonyGrowth } from './colonization-research-improvements';

export function getCurrentAnnualGrowthPercent(settlement: RegionalOrCloudSettlementRecord,
  state: ColonizationState, definition: ColonizationPlanetDefinition,
  terraforming: PlanetTerraformingState | undefined, data: DataService, ocean?: OceanGeographyInput,
  completedTechs: readonly string[] = []): number | null {
  if (settlement.population <= 0) return null;
  const growthTuning = data.getColonizationNaturalGrowthTuning();
  if (settlement.kind === 'cloud') {
    const populationConfig = definition.cloudSettlements?.population;
    const incomingResidents = getReservedIncomingResidents(state, settlement.planetId, settlement.id);
    if (!populationConfig || incomingResidents === null) return null;
    const result = getCloudNaturalGrowthIncrement({ kind: 'cloud', population: settlement.population,
      incomingResidents, hardCapacity: populationConfig.hardCapacity, growthTuning });
    return result.status === 'proposed' ? result.annualGrowthRate * 100 : null;
  }
  const region = definition.regions.find(item => item.id === settlement.regionId);
  if (!region) return null;
  const context = getActiveProjectionContext(terraforming);
  const rawProjection = findRegionProjection(region.projections, terraforming?.currentPhaseId ?? null,
    context.activeVariant, context.activeChoiceIds);
  const projection = rawProjection && ocean ? applyOceanGeography(region, rawProjection, context, ocean) : rawProjection;
  const regionSize = data.getColonizationMockRegionSize(settlement.planetId, settlement.regionId);
  if (!projection || !regionSize) return null;
  const result = getNaturalGrowthIncrement({ kind: 'ordinary', planetId: settlement.planetId,
    regionId: settlement.regionId, regionSize, population: settlement.population,
    habitabilityStars: projection.habitabilityStars, primaryFocus: settlement.primaryFocus,
    populationTuning: data.getColonizationPopulationTuning(),
    growthTuning: getResearchedColonyGrowth(growthTuning, data.getColonizationEconomyTuning(), completedTechs) });
  return result.status === 'proposed' ? result.annualGrowthRate * 100 : null;
}
