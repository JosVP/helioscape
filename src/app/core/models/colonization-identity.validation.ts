import type { ColonizationTimelineKind } from './colonization-history.model';
import type { ColonizationPlanetDefinition } from './colonization.model';

export function validatePlanetIdentity(planet: ColonizationPlanetDefinition,
  regionIds: ReadonlySet<string>, errors: string[], cultureEventIds?: ReadonlySet<string>): void {
  const suggestions = planet.identity.suggestedNames;
  const normalizedNames = suggestions.map((item) => item.name.trim().toLocaleLowerCase());
  if (suggestions.length === 0 || new Set(normalizedNames).size !== suggestions.length ||
      suggestions.some((item) => item.name.trim().length < 2 ||
        (item.regionId !== undefined && !regionIds.has(item.regionId)))) {
    errors.push(`planet "${planet.planetId}" has invalid settlement name suggestions`);
  }
  const templates = planet.identity.historyTemplates;
  const templateIds = templates.map((item) => item.id);
  const kinds = templates.map((item) => item.kind);
  const subtitleTemplates = planet.identity.subtitleTemplates;
  const invalidSubtitleTemplates = !subtitleTemplates ||
    typeof subtitleTemplates.ordinary !== 'string' ||
    !hasTemplateFields(subtitleTemplates.ordinary, ['settlementName', 'primaryFocus', 'region', 'biome', 'foundedYear']) ||
    typeof subtitleTemplates.ordinarySecondary !== 'string' ||
    !hasTemplateFields(subtitleTemplates.ordinarySecondary,
      ['settlementName', 'primaryFocus', 'secondaryFocus', 'region', 'biome', 'foundedYear']) ||
    (planet.planetId === 'venus' &&
      (typeof subtitleTemplates.cloud !== 'string' ||
        !hasTemplateFields(subtitleTemplates.cloud, ['settlementName', 'primaryFocus', 'foundedYear'])));
  const required: readonly ColonizationTimelineKind[] = ['settlement_founded', 'first_million',
    'centennial', 'capital_overtaken', 'civilization', 'terraforming_complete', 'highly_developed'];
  if (templates.length === 0 || new Set(templateIds).size !== templates.length ||
      new Set(kinds).size !== templates.length || required.some((kind) => !kinds.includes(kind)) ||
      (planet.planetId === 'venus' && !kinds.includes('first_surface_descent')) ||
      invalidSubtitleTemplates ||
      templates.some((item) => item.titleTemplate.trim().length === 0 ||
        item.textTemplate.trim().length === 0 ||
        !hasRequiredHistoryFields(item) ||
        (requiresNotificationTitle(item.kind) &&
          !item.notificationTitleTemplate?.trim()) ||
        (cultureEventIds !== undefined && item.cultureEventId !== undefined &&
          !cultureEventIds.has(item.cultureEventId)))) {
    errors.push(`planet "${planet.planetId}" has invalid history templates or event references`);
  }
}

function requiresNotificationTitle(kind: ColonizationTimelineKind): boolean {
  return kind !== 'settlement_founded' && kind !== 'civilization' &&
    kind !== 'terraforming_complete' && kind !== 'highly_developed';
}

function hasRequiredHistoryFields(
  template: ColonizationPlanetDefinition['identity']['historyTemplates'][number],
): boolean {
  if (template.kind === 'civilization' || template.kind === 'terraforming_complete') {
    return hasTemplateFields(template.textTemplate, ['year']);
  }
  if (template.kind === 'highly_developed') {
    return hasTemplateFields(template.titleTemplate, ['settlementName']) &&
      hasTemplateFields(template.textTemplate, ['settlementName', 'year']);
  }
  return true;
}

function hasTemplateFields(template: string, fields: readonly string[]): boolean {
  return template.trim().length > 0 && fields.every((field) => template.includes(`{${field}}`));
}
