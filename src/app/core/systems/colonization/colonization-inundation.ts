import type {
  ColonizationPlanetDefinition, SettlementState,
} from '@app/core/models';
import { findRegionProjection, type ActiveProjectionContext } from './colonization-projection';

/** Converts occupied Martian surface settlements into identity-preserving inland-sea habitats. */
export function adaptSubmergedMarsSettlements(
  settlements: Readonly<Record<string, SettlementState>>,
  definition: ColonizationPlanetDefinition,
  phaseId: string | null,
  context: ActiveProjectionContext,
): Record<string, SettlementState> {
  if (definition.planetId !== 'mars') return { ...settlements };
  return Object.fromEntries(Object.values(settlements).map((settlement) => {
    if (settlement.type !== 'surface' || settlement.regionId === null) {
      return [settlement.id, settlement];
    }
    const region = definition.regions.find((item) => item.id === settlement.regionId);
    const projection = region ? findRegionProjection(region.projections, phaseId,
      context.activeVariant, context.activeChoiceIds) : undefined;
    return [settlement.id, projection?.surfaceState === 'submerged'
      ? { ...settlement, type: 'marine' as const }
      : settlement];
  }));
}
