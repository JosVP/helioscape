import type { CultureEvent } from '@app/core/models';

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
