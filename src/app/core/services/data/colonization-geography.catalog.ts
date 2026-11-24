import type { GeographyValidationReport, RegionGeographyProperties,
  SampleGeographyMap } from '../../models/colonization-geography.model';
import type { RegionBoundary } from '../../models/colonization-geometry.model';
import { parseSampleGeographyMap } from '../../models/colonization-geography.validation';
import type { GeographyReferenceContext, RegionRecommendation } from '../../models/colonization-recommendation.model';
import { freezeColonizationContracts } from './colonization-contract-freeze';

/** Standalone preparation catalog. No DI/startup/fetch/eligibility adapter.
 * Sample-only; never feed this catalog to the active founding runtime.
 */
export class ColonizationGeographyCatalog {
  private snapshot: SampleGeographyMap | null = null;
  private report: GeographyValidationReport | null = null;

  loadSample(value: unknown, references: GeographyReferenceContext): void {
    const { map, report } = parseSampleGeographyMap(value, references);
    // Validation completed before replacing prior snapshot; no partial failed load.
    const snapshot = freezeColonizationContracts(map);
    const frozenReport = freezeColonizationContracts(report);
    this.snapshot = snapshot;
    this.report = frozenReport;
  }

  getMap(): SampleGeographyMap {
    if (!this.snapshot) throw new Error('Sample geography not loaded');
    return this.snapshot;
  }

  getReport(): GeographyValidationReport {
    if (!this.report) throw new Error('Sample geography not loaded');
    return this.report;
  }

  getRegions(): readonly RegionGeographyProperties[] { return this.getMap().regions; }
  getRegion(id: string): RegionGeographyProperties | undefined {
    return this.getRegions().find(region => region.id === id);
  }
  getBoundary(regionId: string): RegionBoundary | undefined {
    return this.getMap().boundaries.find(boundary => boundary.regionId === regionId);
  }
  /** Retains authored order; no dynamic ranking, filtering or default focus. */
  getRecommendations(): readonly RegionRecommendation[] {
    return this.getMap().recommendations ?? Object.freeze([]);
  }
}