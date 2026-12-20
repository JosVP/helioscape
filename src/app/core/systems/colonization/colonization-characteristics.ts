import type { RegionCharacteristicSnapshot,
  RegionCharacteristicsLookup } from '../../models/colonization-characteristics.model';
import type { ColonizationRegionDefinition } from '../../models/colonization.model';
import type { ProjectionLookupInput } from '../../models/colonization-projection.model';
import type { CloudSiteDefinition } from '../../models/colonization-site.model';
import { lookupRegionProjection } from './colonization-projection';
import type { OceanGeographyInput } from './colonization-ocean-geography';

/** Wrap the canonical phase/path/choice resolver; no invented display-milestone IDs. */
export function resolveRegionCharacteristics(region: ColonizationRegionDefinition,
  input: ProjectionLookupInput, ocean?: OceanGeographyInput): RegionCharacteristicsLookup {
  const lookup = lookupRegionProjection(region, input, ocean);
  if (lookup.status === 'unavailable') return lookup;
  const projection = lookup.projection;
  const underwater = projection.surfaceState === 'submerged';
  return Object.freeze({ ...lookup, characteristics: Object.freeze({
    fertilityStars: projection.fertilityStars,
    habitabilityStars: projection.habitabilityStars,
    authoredMineralsStars: projection.mineralsStars,
    effectiveMineralsStars: underwater ? 0 : projection.mineralsStars,
    mineralReason: underwater ? 'underwater' : 'authored',
    miningForbidden: underwater,
  }) });
}

/** Engineered stars come only from an authored cloud site, never a surface fallback. */
export function resolveCloudSiteCharacteristics(site: CloudSiteDefinition):
RegionCharacteristicSnapshot {
  const authored = site.characteristics;
  if (site.kind !== 'cloud_site' || site.planetId !== 'venus' || !site.id
    || authored.fertility !== 3 || authored.habitability !== 3 || authored.minerals !== 0) {
    throw new Error('Cloud characteristics require an authored fixed 3/3/0 site');
  }
  return Object.freeze({ fertilityStars: authored.fertility,
    habitabilityStars: authored.habitability, authoredMineralsStars: authored.minerals,
    effectiveMineralsStars: authored.minerals, mineralReason: 'engineered_cloud_site',
    miningForbidden: true });
}

/** All non-underwater phases/paths/choices share authored land mineral potential.
 * Underwater values are an explicit exception, not a rewrite of earlier land data.
 */
export function validateRegionMineralConstancy(region: ColonizationRegionDefinition): void {
  const land = region.projections.filter((entry) => entry.surfaceState !== 'submerged');
  const baseline = land[0]?.mineralsStars;
  if (land.some((entry) => entry.mineralsStars !== baseline)) {
    throw new Error(`Changing authored land mineral potential: ${region.id}`);
  }
}