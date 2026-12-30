import type { CultureEvent, CultureEventEntry } from '@app/core/models';
import type {
  ColonizationPlanetId, ColonizationState, CultureEventHistoryEntry, PlanetTerraformingState,
} from '@app/core/models';
import type { PlanetEconomyQuery, PlanetEconomySettlementRow } from '../../models/colonization-economy-query.model';
import { isPlanetEconomyQuery } from '../../models/colonization-economy-query.validation';
import type { DataService } from '../../services/data.service';
import { enqueueCultureOccurrence } from '../../services/game-state/culture-queue.reducer';
import { getActiveProjectionContext } from './colonization-projection';
import { resolveRegionCharacteristics } from './colonization-characteristics';
import { getSettlementTier } from './colonization-tier';
import { getOceanGeographyInput, type OceanWorldSnapshot } from './colonization-ocean-geography';
import { getResearchedColonyEconomy } from './colonization-research-improvements';

export interface PreparedHighlyDevelopedHistory {
  readonly years: Readonly<Record<string, number>>;
  readonly queue: CultureEventEntry[];
}

export function buildHighlyDevelopedEconomyQuery(state: ColonizationState, planetId: ColonizationPlanetId,
  year: number, data: DataService,
  terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  oceanWorld?: OceanWorldSnapshot, completedTechs: readonly string[] = []): PlanetEconomyQuery | null {
  const planet = state[planetId];
  const definition = data.getColonizationPlanet(planetId);
  const contracts = data.getColonizationContractDefinitions();
  const projectionContext = getActiveProjectionContext(terraforming[planetId]);
  const phaseId = terraforming[planetId]?.currentPhaseId ?? null;
  const phase = data.getTerraformingPlanet(planetId).phases.find(item => item.id === phaseId) ?? null;
  const settlements: PlanetEconomySettlementRow[] = [];
  for (const settlement of Object.values(planet.settlements)) {
    if (settlement.kind !== 'ordinary') continue;
    const region = definition.regions.find(item => item.id === settlement.regionId);
    const regionSize = data.getColonizationMockRegionSize(planetId, settlement.regionId);
    if (!region || !regionSize || !phase) return null;
    const ocean = oceanWorld ? getOceanGeographyInput(data, planetId, terraforming[planetId], oceanWorld) : undefined;
    const characteristics = resolveRegionCharacteristics(region, { phase, phaseId,
      activeVariant: projectionContext.activeVariant,
      activeChoiceIds: projectionContext.activeChoiceIds, isProjected: false }, ocean);
    if (characteristics.status !== 'available') return null;
    settlements.push({ settlement, characteristics: characteristics.characteristics, regionSize });
  }
  return { planetId, year, settlements, economyTuning: contracts.economy,
    ordinaryEconomyTuning: getResearchedColonyEconomy(contracts.economy, completedTechs),
    cloudSettlements: Object.values(planet.settlements).filter(settlement => settlement.kind === 'cloud'),
    cloudPopulationConfig: planetId === 'venus' ? definition.cloudSettlements?.population ?? null : null,
    populationTuning: contracts.population, reserveStock: planet.reserves,
    // Standing support is included in establishment, not a recurring import charge.
    outposts: Object.values(planet.researchOutposts).map(outpost => ({
      outpost, importRates: { food: 0, components: 0 },
    })) };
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

export function getKnownHighlyDevelopedYears(eventId: string, planetId: ColonizationPlanetId,
  queue: readonly CultureEventEntry[], history: readonly CultureEventHistoryEntry[]): Readonly<Record<string, number>> {
  const years: Record<string, number> = {};
  for (const entry of queue) {
    if (entry.eventId === eventId && entry.context.kind === 'settlement' &&
        entry.context.planetId === planetId) years[entry.context.settlementId] = entry.queuedAtYear;
  }
  for (const entry of history) {
    if (entry.eventId === eventId && entry.context.kind === 'settlement' &&
        entry.context.planetId === planetId) years[entry.context.settlementId] = entry.year;
  }
  return years;
}