import type { CultureEventEntry, ResearchArcLogEntry } from '@app/core/models';
import type { DataService } from '../data.service';

export function getOutpostLifeFindings(
  entries: readonly CultureEventEntry[], data: DataService,
): ResearchArcLogEntry[] {
  return entries.flatMap(entry => {
    const findingId = getOutpostFindingId(entry.eventId);
    if (!findingId) return [];
    const event = data.getCultureEvent(entry.eventId);
    if (!event) throw new Error(`Missing culture event "${entry.eventId}"`);
    return [{ arcId: 'hunt_for_life', findingId, year: entry.queuedAtYear,
      title: event.title, summary: event.narratorText, eventId: entry.eventId }];
  });
}

export function getOutpostFindingId(eventId: string): string | null {
  switch (eventId) {
    case 'ce_europa_outpost_life':
    case 'ce_europa_contamination_confirmed':
      return 'europa_native_life';
    case 'ce_enceladus_outpost_life':
      return 'enceladus_native_life';
    case 'ce_mars_valles_fossil_discovery':
      return 'mars_ancient_fossils';
    default:
      return null;
  }
}
