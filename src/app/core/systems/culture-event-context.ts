import type { CultureEvent, CultureEventContext } from '@app/core/models';
import { isPlanetId } from '@app/core/models/planet-validation-common';
import { freezeCultureValue } from '@app/core/models/culture-event-freeze';

export function isAutoShowCultureEvent(event: CultureEvent): boolean {
  return event.presentation === 'modal' || event.priority || event.choices.length > 0;
}

/** Returns the planet encoded by a culture-event trigger, when present. */
export function resolveCultureEventPlanet(event: CultureEvent): string {
  const trigger = event.trigger;
  switch (trigger.type) {
    case 'terraforming_choice_applied':
    case 'terraforming_phase_complete':
    case 'bio_phase_complete':
    case 'bio_phase_collapsed':
    case 'planet_unlocked':
    case 'colonization_milestone':
      return trigger.planet;
    default:
      return '';
  }
}

export function resolveCultureEventContext(event: CultureEvent): CultureEventContext {
  const planetId = resolveCultureEventPlanet(event);
  return isPlanetId(planetId) ? { kind: 'planet', planetId } : { kind: 'global' };
}

export function renderCultureText(text: string, context: CultureEventContext): string {
  return context.kind !== 'settlement' ? text : text.replaceAll('{settlementName}', context.settlementName)
    .replaceAll('{planetId}', context.planetId);
}

/** Render a fresh occurrence view, never mutate its reusable authored template. */
export function renderCultureOccurrence(
  event: CultureEvent, context: CultureEventContext,
  variables: Readonly<Record<string, string>> = {},
): CultureEvent {
  const copy = structuredClone(event);
  const render = (text: string): string => Object.entries(variables)
    .reduce((rendered, [key, value]) => rendered.replaceAll(`{${key}}`, value),
      renderCultureText(text, context));
  return freezeCultureValue({ ...copy, title: render(copy.title), narratorText: render(copy.narratorText),
    choices: copy.choices.map(choice => ({ ...choice, label: render(choice.label) })) });
}
