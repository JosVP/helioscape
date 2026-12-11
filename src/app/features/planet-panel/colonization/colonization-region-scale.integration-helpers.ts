import { TestBed } from '@angular/core/testing';
import type { PreparedRegionSizeSnapshot } from '@app/core/models/colonization-region-size-catalog.model';
import { ColonizationRegionSizeCatalog } from '@app/core/services/data/colonization-region-size.catalog';
import { getCatalogRegionSize, integrationSizeTuning,
  makeRegionSizeSnapshot } from '@app/core/testing/colonization-region-size-test-fixtures';
import { economyRow, planetQuery } from '@app/core/systems/colonization/colonization-economy-test-fixtures';
import { authoredPopulationTuning } from '@app/core/systems/colonization/colonization-population-test-fixtures';
import { getPreparedRegionScaleRead } from '@app/core/systems/colonization/colonization-region-scale-read';
import { ColonizationPreparedDetailComponent } from './colonization-prepared-detail.component';
import { getCoherentColonizationPreparation } from './colonization-preparation-guard';
import type { ColonizationPanelPreparation, PreparedRegionLocationDetail } from './colonization-preparation.model';
import { focuses, preparedRegion } from './colonization-preparation.spec-helpers';

/** Complete analytical catalog facts, not a fabricated multiplier or a runtime producer. */
export function catalogPreparation(snapshot: PreparedRegionSizeSnapshot = makeRegionSizeSnapshot(),
  regionId = 'region-0') {
  const catalog = new ColonizationRegionSizeCatalog();
  catalog.loadPrepared(snapshot, integrationSizeTuning);
  const regionSize = getCatalogRegionSize(catalog, snapshot.planetId, regionId);
  const environment = regionSize.read.groupId === 'venus-underwater' ? 'underwater' : 'surface';
  const template = preparedRegion();
  if (!template.forecast) throw new Error('Expected explicit forecast template');
  const detail: PreparedRegionLocationDetail = { ...template, id: regionId, name: regionId, environment,
    eligibility: { isEligible: true, reason: 'Eligible in synthetic preparation' },
    current: { ...template.current, habitabilityStars: 2 },
    forecast: { ...template.forecast,
      characteristics: { ...template.forecast.characteristics, habitabilityStars: 4 } },
    regionScale: { mapId: snapshot.mapId, regionSize, populationTuning: authoredPopulationTuning } };
  const economy = planetQuery();
  const model: ColonizationPanelPreparation = { planetId: snapshot.planetId, focuses, detail,
    founding: { targetId: regionId, environment, eligibility: detail.eligibility,
      localCost: null, mercuryCost: null, launchProgress: null, launchStatus: null },
    economy: { ...economy, planetId: snapshot.planetId, populationTuning: authoredPopulationTuning,
      settlements: snapshot.roster.ordinaryRegionIds.map((id, index) => {
        const row = economyRow(index % 3 === 0 ? 'agriculture' : index % 3 === 1 ? 'mining' : 'city');
        if (row.settlement.kind !== 'ordinary') throw new Error('Expected ordinary economy fixture');
        const size = getCatalogRegionSize(catalog, snapshot.planetId, id);
        const underwater = size.read.groupId === 'venus-underwater';
        return { ...row, regionSize: size,
          settlement: { ...row.settlement, id: `settlement-${id}`, planetId: snapshot.planetId,
            regionId: id, environment: underwater ? 'underwater' : 'surface',
            primaryFocus: underwater && row.settlement.primaryFocus === 'mining' ? 'city' : row.settlement.primaryFocus },
          characteristics: { ...row.characteristics, habitabilityStars: 2,
            ...(underwater ? { effectiveMineralsStars: 0, miningForbidden: true,
              mineralReason: 'underwater' as const } : {}) } };
      }) },
    importPayment: null, importStatus: null, milestone: null, history: null,
    firstRegionContext: 'surface', suggestionsApproved: false, suggestions: [] };
  if (getCoherentColonizationPreparation(model, snapshot.planetId) !== model) {
    throw new Error('Catalog integration fixture must pass the actual nested preparation guard');
  }
  return { catalog, detail, model };
}

export function readScale(detail: PreparedRegionLocationDetail) {
  return getPreparedRegionScaleRead({ planetId: detail.regionScale.regionSize.read.planetId,
    regionId: detail.id, regionScale: detail.regionScale,
    currentHabitabilityStars: detail.current.habitabilityStars,
    forecastHabitabilityStars: detail.forecast?.characteristics.habitabilityStars ?? null });
}

/** Unknown is deliberate only at Angular's input boundary for hostile-shape specs. */
export function renderScale(detail: unknown) {
  TestBed.resetTestingModule();
  const fixture = TestBed.createComponent(ColonizationPreparedDetailComponent);
  fixture.componentRef.setInput('focuses', focuses);
  fixture.componentRef.setInput('detail', detail);
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}