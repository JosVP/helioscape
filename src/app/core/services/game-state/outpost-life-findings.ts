import type { CultureEventEntry, ResearchArcLogEntry } from '@app/core/models';
import type { DataService } from '../data.service';

export function getOutpostLifeFindings(
  entries: readonly CultureEventEntry[], data: DataService,
): ResearchArcLogEntry[] {
  return entries.flatMap(entry => {
    const findingId = entry.eventId === 'ce_europa_outpost_life'
      || entry.eventId === 'ce_europa_contamination_confirmed' ? 'europa_native_life'
      : entry.eventId === 'ce_enceladus_outpost_life' ? 'enceladus_native_life'
        : entry.eventId === 'ce_mars_valles_fossil_discovery' ? 'mars_ancient_fossils' : null;
    if (!findingId) return [];
    const event = data.getCultureEvent(entry.eventId);
    if (!event) throw new Error(`Missing culture event "${entry.eventId}"`);
    return [{ arcId: 'hunt_for_life', findingId, year: entry.queuedAtYear,
      title: event.title, summary: event.narratorText, eventId: entry.eventId }];
  });
}
