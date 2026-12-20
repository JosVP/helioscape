import type {
  ColonizationPlanetId, ColonizationState, CultureEvent, CultureEventEntry,
  CultureEventHistoryEntry, PlanetTerraformingState,
} from '@app/core/models';
import type { DataService } from '../../services/data.service';
import {
  buildHighlyDevelopedEconomyQuery, getKnownHighlyDevelopedYears,
  proposeHighlyDevelopedOccurrences,
} from './colonization-highly-developed';
import type { OceanWorldSnapshot } from './colonization-ocean-geography';

const PLANETS: readonly ColonizationPlanetId[] = ['mars', 'venus'];

export interface HighlyDevelopedOccurrenceCommit {
  readonly colonization: ColonizationState;
  readonly entries: CultureEventEntry[];
}

export function getNewHighlyDevelopedOccurrences(state: ColonizationState, year: number,
  data: DataService, terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  queue: readonly CultureEventEntry[], history: readonly CultureEventHistoryEntry[],
  oceanWorld: OceanWorldSnapshot): HighlyDevelopedOccurrenceCommit {
  const entries: CultureEventEntry[] = [];
  let colonization = state;
  for (const planetId of PLANETS) {
    if (!Object.values(state[planetId].settlements).some(settlement => settlement.kind === 'ordinary')) continue;
    const template = getTemplate(data.getAllCultureEvents(), planetId);
    const query = buildHighlyDevelopedEconomyQuery(state, planetId, year, data, terraforming, oceanWorld);
    if (!query) throw new Error(`Highly Developed query unavailable for ${planetId} in year ${year}`);
    const previous = { years: {
      ...getKnownHighlyDevelopedYears(template.id, planetId, queue, history),
      ...state[planetId].milestoneHistory.highlyDevelopedSettlementYears,
    }, queue: [] };
    const proposal = proposeHighlyDevelopedOccurrences(query, previous, template);
    if (!proposal) throw new Error(`Highly Developed occurrence proposal rejected for ${planetId} in year ${year}`);
    entries.push(...proposal.queue);
    if (proposal.queue.length > 0) {
      colonization = { ...colonization, [planetId]: { ...colonization[planetId],
        milestoneHistory: { ...colonization[planetId].milestoneHistory,
          highlyDevelopedSettlementYears: proposal.years } } };
    }
  }
  return { colonization, entries };
}

function getTemplate(events: readonly CultureEvent[], planetId: ColonizationPlanetId): CultureEvent {
  const template = events.find(event => event.trigger.type === 'colonization_milestone' &&
    event.trigger.milestoneId === 'highly_developed' && event.trigger.planet === planetId);
  if (!template) throw new Error(`Missing Highly Developed culture event for ${planetId}`);
  return template;
}
