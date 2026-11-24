import { validateRegionReachGraph } from '../systems/colonization/colonization-reach-graph';
import type { GeographyValidationReport, SampleGeographyMap,
  ValidatedSampleGeography } from './colonization-geography.model';
import { validateGeographyCoverage } from './colonization-geography-coverage.validation';
import { validateGeographyPropertyReferences,
  validateGeographyReferenceContext } from './colonization-geography-references.validation';
import { validateSampleGeographyShape } from './colonization-geography-shape.validation';
import { validateGeographyTopology } from './colonization-geography-topology.validation';
import type { GeographyReferenceContext } from './colonization-recommendation.model';
import { validateRecommendationReferences } from './colonization-recommendation.validation';

function validateMapIdentities(map: SampleGeographyMap): void {
  const regionIds = new Set(map.regions.map(region => region.id));
  if (regionIds.size !== map.regions.length) throw new Error('Duplicate geography region ID');
  const boundaryIds = new Set<string>(), boundaryRegions = new Set<string>();
  for (const boundary of map.boundaries) {
    if (boundaryIds.has(boundary.id) || boundaryRegions.has(boundary.regionId)
      || !regionIds.has(boundary.regionId)) throw new Error('Duplicate or unknown boundary identity');
    boundaryIds.add(boundary.id);
    boundaryRegions.add(boundary.regionId);
  }
  if (boundaryRegions.size !== regionIds.size) throw new Error('Every region requires exactly one boundary');
  const unassignedIds = new Set<string>();
  for (const unassigned of map.unassigned) {
    if (unassignedIds.has(unassigned.id) || regionIds.has(unassigned.id) || boundaryIds.has(unassigned.id)) {
      throw new Error('Duplicate or ambiguous unassigned identity');
    }
    unassignedIds.add(unassigned.id);
  }
}

/** Unknown-input validation; returns disconnected components for author review.
 * No guessing external IDs, no reach from geometry, no fixups or live activation.
 */
export function parseSampleGeographyMap(value: unknown,
  references: GeographyReferenceContext): ValidatedSampleGeography {
  validateGeographyReferenceContext(references);
  validateSampleGeographyShape(value);
  if (!references.planetIds.includes(value.planetId)) throw new Error('Unknown geography planet identity');
  validateMapIdentities(value);
  const graph = validateRegionReachGraph(value);
  validateGeographyPropertyReferences(value, references);
  validateRecommendationReferences(value, references);
  validateGeographyCoverage(value);
  validateGeographyTopology(value);
  return { map: value, report: { graph } };
}

export function validateSampleGeographyMap(value: unknown,
  references: GeographyReferenceContext): GeographyValidationReport {
  return parseSampleGeographyMap(value, references).report;
}

export function isSampleGeographyMap(value: unknown,
  references: GeographyReferenceContext): value is SampleGeographyMap {
  try { validateSampleGeographyMap(value, references); return true; } catch { return false; }
}