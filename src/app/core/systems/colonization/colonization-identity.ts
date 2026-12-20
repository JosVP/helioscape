import type {
  ColonizationPlanetDefinition, ColonizationSharedData, ColonizationTimelineEntry,
  PlanetColonizationState, RegionProjection, SettlementFocus, SettlementIdentityTagId, SettlementTier,
  SettlementIdentityTagView, RegionalOrCloudSettlementRecord,
} from '@app/core/models';
import type { SettlementFocusDefinition } from '@app/core/models/colonization-focus.model';
import { renderHistoryText } from './colonization-history-text';
import { DEFAULT_PROJECTION_CONTEXT, applyOceanGeography, findRegionProjection, type ActiveProjectionContext } from './colonization-projection';
import type { OceanGeographyInput } from './colonization-ocean-geography';
import { getColonizationSettlementRegionId, getColonizationSettlementType } from './colonization-settlement-read';

export function deriveSettlementSubtitle(settlement: RegionalOrCloudSettlementRecord,
  definition: ColonizationPlanetDefinition, focuses: readonly SettlementFocusDefinition[],
  phaseId: string | null,
  context: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT,
  ocean?: OceanGeographyInput): string | null {
  const primaryFocus = focuses.find((item) => item.id === settlement.primaryFocus);
  if (!primaryFocus) {
    throw new Error(`Settlement "${settlement.id}" has no authored primary-focus label`);
  }
  const baseValues = { settlementName: settlement.name, primaryFocus: primaryFocus.label,
    foundedYear: settlement.foundedYear };
  if (settlement.kind === 'cloud') {
    const template = definition.identity.subtitleTemplates.cloud;
    if (!template) throw new Error(`Planet "${definition.planetId}" has no cloud subtitle template`);
    return renderHistoryText(template, baseValues);
  }
  const region = definition.regions.find((item) => item.id === settlement.regionId);
  const rawProjection = region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
  const projection = region && rawProjection && ocean
    ? applyOceanGeography(region, rawProjection, context, ocean) : rawProjection;
  if (!region || !projection?.biome) return null;
  const secondaryFocusId = settlement.secondaryFocus?.focus;
  const secondaryFocus = secondaryFocusId === undefined ? undefined
    : focuses.find((item) => item.id === secondaryFocusId);
  if (secondaryFocusId !== undefined && !secondaryFocus) {
    throw new Error(`Settlement "${settlement.id}" has no authored secondary-focus label`);
  }
  const template = secondaryFocusId === undefined
    ? definition.identity.subtitleTemplates.ordinary
    : definition.identity.subtitleTemplates.ordinarySecondary;
  return renderHistoryText(template, { ...baseValues, region: region.displayName,
    biome: projection.biome, ...(secondaryFocus ? { secondaryFocus: secondaryFocus.label } : {}) });
}

export function deriveSettlementTags(settlement: RegionalOrCloudSettlementRecord,
  planet: PlanetColonizationState, definition: ColonizationPlanetDefinition,
  tuning: ColonizationSharedData, phaseId: string | null,
  context: ActiveProjectionContext = DEFAULT_PROJECTION_CONTEXT,
  currentTier: SettlementTier | null = null, ocean?: OceanGeographyInput): readonly SettlementIdentityTagView[] {
  const settlements = Object.values(planet.settlements);
  const first = oldest(settlements);
  const firstCloud = oldest(settlements.filter((item) => item.foundedYear === first?.foundedYear &&
    getColonizationSettlementType(item) === 'cloud')) ??
    oldest(settlements.filter((item) => getColonizationSettlementType(item) === 'cloud'));
  const largest = [...settlements].sort((left, right) => right.population - left.population ||
    left.foundedYear - right.foundedYear || left.id.localeCompare(right.id))[0];
  const regionId = getColonizationSettlementRegionId(settlement);
  const region = regionId === null ? undefined
    : definition.regions.find((item) => item.id === regionId);
  const rawProjection = region ? findRegionProjection(region.projections, phaseId,
    context.activeVariant, context.activeChoiceIds) : undefined;
  const projection = region && rawProjection && ocean
    ? applyOceanGeography(region, rawProjection, context, ocean) : rawProjection;
  const facts = planet.historicalFacts;
  const ids = new Set<SettlementIdentityTagId>();
  const primaryFocusTags: Record<SettlementFocus, SettlementIdentityTagId> = {
    agriculture: 'primary_agriculture_focus',
    mining: 'primary_mining_focus',
    city: 'primary_city_focus',
  };
  const secondaryFocusTags: Record<SettlementFocus, SettlementIdentityTagId> = {
    agriculture: 'secondary_agriculture_focus',
    mining: 'secondary_mining_focus',
    city: 'secondary_city_focus',
  };
  const isCapital = settlement.id === planet.capitalSettlementId;
  ids.add(primaryFocusTags[settlement.primaryFocus]);
  if (settlement.kind === 'ordinary' && settlement.secondaryFocus !== null) {
    ids.add(secondaryFocusTags[settlement.secondaryFocus.focus]);
  }
  if (isCapital) ids.add('planetary_capital');
  if (first?.id === settlement.id) ids.add('first_settlement');
  if (isCapital || facts.formerCapitalSettlementIds.includes(settlement.id)) {
    ids.add('historic_capital');
  }
  if (firstCloud?.id === settlement.id) ids.add('first_cloud_settlement');
  const type = getColonizationSettlementType(settlement);
  if (type === 'cloud') ids.add('atmospheric_pioneer');
  if (type === 'marine') ids.add('marine_city');
  if (largest?.id === settlement.id) ids.add('largest_city');
  addRegionalTags(ids, settlement, region, projection, tuning, currentTier);
  const tags = tuning.identity.tags.filter((tag) => ids.has(tag.id));
  if (region) tags.push({ id: 'region', label: `Region: ${region.displayName}` });
  if (projection?.biome) tags.push({ id: 'biome', label: `Biome: ${projection.biome}` });
  return tags;
}

export function buildColonizationTimeline(planet: PlanetColonizationState,
  definition: ColonizationPlanetDefinition): readonly ColonizationTimelineEntry[] {
  const entries: ColonizationTimelineEntry[] = Object.values(planet.settlements).map((settlement) =>
    buildEntry('settlement_founded', `founded:${settlement.id}`, settlement.foundedYear,
      settlement, planet, definition)).filter(isEntry);
  const milestones = planet.milestoneHistory;
  if (milestones.civilizationAchievement) {
    pushEntry(entries, buildAchievementEntry('civilization', 'civilization',
      milestones.civilizationAchievement.year, definition));
  }
  if (milestones.terraformingCompletionAchievement) {
    pushEntry(entries, buildAchievementEntry('terraforming_complete', 'terraforming-complete',
      milestones.terraformingCompletionAchievement.year, definition));
  }
  for (const [settlementId, year] of Object.entries(milestones.highlyDevelopedSettlementYears)) {
    const settlement = planet.settlements[settlementId];
    if (settlement) {
      pushEntry(entries, buildEntry('highly_developed', `highly-developed:${settlementId}`,
        year, settlement, planet, definition));
    }
  }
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

function addRegionalTags(ids: Set<SettlementIdentityTagId>, settlement: RegionalOrCloudSettlementRecord,
  region: ColonizationPlanetDefinition['regions'][number] | undefined,
  projection: RegionProjection | undefined, tuning: ColonizationSharedData,
  currentTier: SettlementTier | null): void {
  if (currentTier === 'pioneer') ids.add('pioneer_city');
  if (region?.surfaceVisual.characterOverlays.includes('industrial') &&
      (projection?.mineralsStars ?? 0) >= tuning.identity.industrialMinimumMineralStars) {
    ids.add('industrial_heartland');
  }
  if (region?.surfaceVisual.characterOverlays.includes('agricultural') &&
      (projection?.fertilityStars ?? 0) >= tuning.identity.gardenMinimumFertilityStars) {
    ids.add('garden_city');
  }
  if (projection?.surfaceState === 'coastal' &&
      currentTier !== null && tuning.identity.metropolisStages.includes(currentTier)) {
    ids.add('coastal_metropolis');
  }
}

function buildFactEntry(kind: Parameters<typeof buildEntry>[0], id: string, settlementId: string,
  year: number, planet: PlanetColonizationState,
  definition: ColonizationPlanetDefinition): ColonizationTimelineEntry | null {
  const settlement = planet.settlements[settlementId];
  return settlement ? buildEntry(kind, id, year, settlement, planet, definition) : null;
}

function buildAchievementEntry(kind: 'civilization' | 'terraforming_complete', id: string,
  year: number, definition: ColonizationPlanetDefinition): ColonizationTimelineEntry | null {
  const template = templateFor(definition, kind);
  if (!template) return null;
  const values = { year };
  return { id, year, planetId: definition.planetId, settlementId: null,
    templateId: template.id, title: renderHistoryText(template.titleTemplate, values),
    text: renderHistoryText(template.textTemplate, values) };
}

function buildEntry(kind: Parameters<typeof templateFor>[1], id: string, year: number,
  settlement: RegionalOrCloudSettlementRecord, planet: PlanetColonizationState,
  definition: ColonizationPlanetDefinition): ColonizationTimelineEntry | null {
  const template = templateFor(definition, kind);
  if (!template) return null;
  const capital = planet.settlements[planet.capitalSettlementId ?? ''];
  const values = { settlementName: settlement.name, settlementType: getColonizationSettlementType(settlement),
    capitalName: capital?.name ?? 'the former capital', year };
  return { id, year, planetId: planet.planetId, settlementId: settlement.id,
    templateId: template.id, title: renderHistoryText(template.titleTemplate, values),
    text: renderHistoryText(template.textTemplate, values) };
}

function templateFor(definition: ColonizationPlanetDefinition,
  kind: ColonizationPlanetDefinition['identity']['historyTemplates'][number]['kind']) {
  return definition.identity.historyTemplates.find((item) => item.kind === kind);
}

function oldest(settlements: readonly RegionalOrCloudSettlementRecord[]): RegionalOrCloudSettlementRecord | undefined {
  return [...settlements].sort((left, right) => left.foundedYear - right.foundedYear ||
    left.id.localeCompare(right.id))[0];
}

function isEntry(value: ColonizationTimelineEntry | null): value is ColonizationTimelineEntry { return value !== null; }

function pushEntry(entries: ColonizationTimelineEntry[], value: ColonizationTimelineEntry | null): void {
  if (value !== null) entries.push(value);
}
