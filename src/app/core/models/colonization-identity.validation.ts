import type { ColonizationHistoryKind } from './colonization-history.model';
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
  const required: readonly ColonizationHistoryKind[] =
    ['settlement_founded', 'first_million', 'centennial', 'capital_overtaken'];
  if (templates.length === 0 || new Set(templateIds).size !== templates.length ||
      new Set(kinds).size !== templates.length || required.some((kind) => !kinds.includes(kind)) ||
      (planet.planetId === 'venus' && !kinds.includes('first_surface_descent')) ||
      templates.some((item) => item.titleTemplate.trim().length === 0 ||
        item.textTemplate.trim().length === 0 ||
        (item.kind !== 'settlement_founded' && item.kind !== 'capital_relocated' &&
          !item.notificationTitleTemplate?.trim()) ||
        (cultureEventIds !== undefined && item.cultureEventId !== undefined &&
          !cultureEventIds.has(item.cultureEventId)))) {
    errors.push(`planet "${planet.planetId}" has invalid history templates or event references`);
  }
  const relocations = planet.identity.capitalRelocationChoices ?? [];
  if (relocations.some((choice) => !templates.some((item) => item.kind === 'capital_relocated') ||
      (cultureEventIds !== undefined && !cultureEventIds.has(choice.cultureEventId)))) {
    errors.push(`planet "${planet.planetId}" has invalid capital relocation choices`);
  }
}
