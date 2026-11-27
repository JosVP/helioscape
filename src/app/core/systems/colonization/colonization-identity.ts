import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationTimelineEntry,
  PlanetColonizationState, RegionProjection, SettlementIdentityTagId,
  SettlementIdentityTagView, SettlementState,
} from '@app/core/models';
import { renderHistoryText } from './colonization-history-text';
import { DEFAULT_PROJECTION_CONTEXT, findRegionProjection,
  type ActiveProjectionContext } from './colonization-projection';

export function deriveSettlementTags(settlement: SettlementState,
  planet: PlanetColonizationState, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, phaseId: string | null,
  context: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT): readonly SettlementIdentityTagView[] {
  const settlements = Object.values(planet.settlements);
  const first = oldest(settlements);
  const firstCloud = oldest(settlements.filter((item) => item.foundedYear === first?.foundedYear &&
    item.type === 'cloud')) ?? oldest(settlements.filter((item) => item.type === 'cloud'));
  const largest = [...settlements].sort((left, right) => right.population - left.population ||
    left.foundedYear - right.foundedYear || left.id.localeCompare(right.id))[0];
  const region = definition.regions.find((item) => item.id === settlement.regionId);
  const projection = region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
  const facts = planet.historicalFacts;
  const ids = new Set<SettlementIdentityTagId>();
  if (settlement.isCapital) ids.add('planetary_capital');
  if (first?.id === settlement.id) ids.add('first_settlement');
  if (settlement.isCapital || facts.formerCapitalSettlementIds.includes(settlement.id)) {
    ids.add('historic_capital');
  }
  if (firstCloud?.id === settlement.id) ids.add('first_cloud_settlement');
  if (settlement.type === 'cloud') ids.add('atmospheric_pioneer');
  if (settlement.type === 'marine') ids.add('marine_city');
  if (settlement.type === 'terminator') ids.add('terminator_city');
  if (largest?.id === settlement.id) ids.add('largest_city');
  addRegionalTags(ids, settlement, region, projection, tuning);
  return tuning.identity.tags.filter((tag) => ids.has(tag.id));
}

export function buildColonizationTimeline(planet: PlanetColonizationState,
  definition: ColonizationPlanetDefinition): readonly ColonizationTimelineEntry[] {
  const entries: ColonizationTimelineEntry[] = Object.values(planet.settlements).map((settlement) =>
    buildEntry('settlement_founded', `founded:${settlement.id}`, settlement.foundedYear,
      settlement, planet, definition)).filter(isEntry);
  const facts = planet.historicalFacts;
  if (facts.firstMillion) pushEntry(entries, buildFactEntry('first_million', 'first-million',
    facts.firstMillion.settlementId, facts.firstMillion.year, planet, definition));
  for (const [settlementId, year] of Object.entries(facts.centennials)) {
    pushEntry(entries, buildFactEntry('centennial', `centennial:${settlementId}`,
      settlementId, year, planet, definition));
  }
  if (facts.firstSurfaceDescent) pushEntry(entries, buildFactEntry('first_surface_descent',
    'first-surface-descent', facts.firstSurfaceDescent.settlementId,
    facts.firstSurfaceDescent.year, planet, definition));
  if (facts.capitalOvertaking) pushEntry(entries, buildFactEntry('capital_overtaken',
    'capital-overtaken', facts.capitalOvertaking.overtakingSettlementId,
    facts.capitalOvertaking.year, planet, definition));
  return entries.sort((left, right) => right.year - left.year || left.id.localeCompare(right.id));
}

function addRegionalTags(ids: Set<SettlementIdentityTagId>, settlement: SettlementState,
  region: ColonizationPlanetDefinition['regions'][number] | undefined,
  projection: RegionProjection | undefined, tuning: ColonizationSharedData): void {
  if (settlement.developmentStage === 'pioneer') ids.add('pioneer_city');
  if (region?.strategicLeapAllowed && settlement.developmentStage !== 'highly_developed') {
    ids.add('frontier_city');
  }
  if (region?.surfaceVisual.characterOverlays.includes('industrial') &&
      (projection?.mineralsStars ?? 0) >= tuning.identity.industrialMinimumMineralStars) {
    ids.add('industrial_heartland');
  }
  if (region?.surfaceVisual.characterOverlays.includes('agricultural') &&
      (projection?.fertilityStars ?? 0) >= tuning.identity.gardenMinimumFertilityStars) {
    ids.add('garden_city');
  }
  if (projection?.surfaceState === 'coastal' &&
      tuning.identity.metropolisStages.includes(settlement.developmentStage)) {
    ids.add('coastal_metropolis');
  }
}

function buildFactEntry(kind: Parameters<typeof buildEntry>[0], id: string, settlementId: string,
  year: number, planet: PlanetColonizationState,
  definition: ColonizationPlanetDefinition): ColonizationTimelineEntry | null {
  const settlement = planet.settlements[settlementId];
  return settlement ? buildEntry(kind, id, year, settlement, planet, definition) : null;
}

function buildEntry(kind: Parameters<typeof templateFor>[1], id: string, year: number,
  settlement: SettlementState, planet: PlanetColonizationState,
  definition: ColonizationPlanetDefinition): ColonizationTimelineEntry | null {
  const template = templateFor(definition, kind);
  if (!template) return null;
  const capital = Object.values(planet.settlements).find((item) => item.isCapital);
  const values = { settlementName: settlement.name, settlementType: settlement.type,
    capitalName: capital?.name ?? 'the former capital', year };
  return { id, year, planetId: planet.planetId, settlementId: settlement.id,
    templateId: template.id, title: renderHistoryText(template.titleTemplate, values),
    text: renderHistoryText(template.textTemplate, values) };
}

function templateFor(definition: ColonizationPlanetDefinition,
  kind: ColonizationPlanetDefinition['identity']['historyTemplates'][number]['kind']) {
  return definition.identity.historyTemplates.find((item) => item.kind === kind);
}

function oldest(settlements: readonly SettlementState[]): SettlementState | undefined {
  return [...settlements].sort((left, right) => left.foundedYear - right.foundedYear ||
    left.id.localeCompare(right.id))[0];
}

function isEntry(value: ColonizationTimelineEntry | null): value is ColonizationTimelineEntry {
  return value !== null;
}

function pushEntry(entries: ColonizationTimelineEntry[],
  value: ColonizationTimelineEntry | null): void {
  if (value !== null) entries.push(value);
}
