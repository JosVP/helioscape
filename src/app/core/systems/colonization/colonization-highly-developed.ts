import type { CultureEvent, CultureEventEntry } from '@app/core/models';
import type { PlanetEconomyQuery } from '../../models/colonization-economy-query.model';
import { isPlanetEconomyQuery } from '../../models/colonization-economy-query.validation';
import { enqueueCultureOccurrence } from '../../services/game-state/culture-queue.reducer';
import { getSettlementTier } from './colonization-tier';

export interface PreparedHighlyDevelopedHistory {
  readonly years: Readonly<Record<string, number>>;
  readonly queue: CultureEventEntry[];
}

/** Prepared observation at a supplied annual boundary; never runs against prototype investment stages. */
export function proposeHighlyDevelopedOccurrences(query: PlanetEconomyQuery,
  previous: PreparedHighlyDevelopedHistory, template: CultureEvent): PreparedHighlyDevelopedHistory | null {
  if (!isPlanetEconomyQuery(query) || template.trigger.type !== 'colonization_milestone'
    || template.trigger.milestoneId !== 'highly_developed' || template.trigger.planet !== query.planetId) return null;
  const years = { ...previous.years };
  let queue = structuredClone(previous.queue);
  for (const row of query.settlements) {
    const settlement = row.settlement;
    if (settlement.kind !== 'ordinary' || Object.hasOwn(years, settlement.id)) continue;
    const tier = getSettlementTier({ settlement, regionSize: row.regionSize,
      habitabilityStars: row.characteristics.habitabilityStars,
      populationTuning: query.populationTuning, economyTuning: query.economyTuning });
    if (tier.status !== 'ready' || tier.tier !== 'highly_developed') continue;
    Object.defineProperty(years, settlement.id, { value: query.year,
      enumerable: true, configurable: true, writable: true });
    const entry: CultureEventEntry = { eventId: template.id,
      occurrenceId: `${template.id}:${query.planetId}:${settlement.id}:highly_developed`,
      context: { kind: 'settlement', planetId: query.planetId, settlementId: settlement.id, settlementName: settlement.name },
      queuedAtYear: query.year, priority: template.priority, wasInterrupted: false };
    queue = enqueueCultureOccurrence(queue, [], entry);
  }
  return { years, queue };
}