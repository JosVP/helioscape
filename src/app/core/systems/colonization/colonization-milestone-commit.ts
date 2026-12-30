import type {
  ColonizationState, CultureEvent, CultureEventEntry, PlanetBioComposerState,
  PlanetTerraformingState,
} from '@app/core/models';
import type { DataService } from '../../services/data.service';
import { evaluateColonizationMilestone } from './colonization-milestone';
import { buildHighlyDevelopedEconomyQuery } from './colonization-highly-developed';
import { getTerraformingCompletion } from './colonization-terraforming-completion';
import {
  proposeCivilizationOccurrence, proposeTerraformingOccurrence,
} from '../../services/game-state/colonization-milestone-proposal.reducer';
import type { PlanetEconomyQuery } from '../../models/colonization-economy-query.model';
import type { ColonizationMilestoneQuery } from '../../models/colonization-milestone-query.model';
import { getVenusSpinState } from './colonization-venus-spin';
import type { OceanWorldSnapshot } from './colonization-ocean-geography';

export interface ColonizationMilestoneCommit {
  readonly colonization: ColonizationState;
  readonly entries: CultureEventEntry[];
}

export function getNewMarsMilestoneOccurrences(state: ColonizationState, year: number,
  data: DataService, terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  bioComposer: Readonly<Record<string, PlanetBioComposerState>>,
  queue: readonly CultureEventEntry[], oceanWorld: OceanWorldSnapshot,
  completedTechs: readonly string[] = []): ColonizationMilestoneCommit {
  return getNewPlanetMilestoneOccurrences(state, 'mars', year, data, terraforming,
    bioComposer, queue, undefined, oceanWorld, completedTechs);
}

export function getNewVenusMilestoneOccurrences(state: ColonizationState, year: number,
  data: DataService, terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  bioComposer: Readonly<Record<string, PlanetBioComposerState>>,
  queue: readonly CultureEventEntry[], europaImpacted: boolean,
  oceanWorld: OceanWorldSnapshot, completedTechs: readonly string[] = []): ColonizationMilestoneCommit {
  return getNewPlanetMilestoneOccurrences(state, 'venus', year, data, terraforming,
    bioComposer, queue, europaImpacted, oceanWorld, completedTechs);
}

export function buildColonizationMilestoneQuery(state: ColonizationState, economy: PlanetEconomyQuery,
  europaImpacted: boolean | undefined, venusTerraforming: PlanetTerraformingState | undefined): ColonizationMilestoneQuery {
  const planet = state[economy.planetId];
  const venusSpin = economy.planetId === 'venus' && venusTerraforming
    ? getVenusSpinState(europaImpacted) : 'unresolved';
  const venusMirrorsOperational = economy.planetId === 'venus'
    && (venusTerraforming?.activeAlwaysAvailableIds.includes('venus_aa_daynight_mirrors') ?? false);
  return { economy, isUnlocked: planet.isUnlocked, venusSpin, venusMirrorsOperational,
    terminators: Object.values(planet.terminatorCities).map(city => ({ id: city.id, population: city.population })),
    achievement: planet.milestoneHistory.civilizationAchievement };
}

function getNewPlanetMilestoneOccurrences(state: ColonizationState, planetId: 'mars' | 'venus',
  year: number, data: DataService, terraforming: Readonly<Record<string, PlanetTerraformingState>>,
  bioComposer: Readonly<Record<string, PlanetBioComposerState>>,
  queue: readonly CultureEventEntry[], europaImpacted: boolean | undefined,
  oceanWorld: OceanWorldSnapshot, completedTechs: readonly string[]): ColonizationMilestoneCommit {
  const planet = state[planetId];
  const economy = buildHighlyDevelopedEconomyQuery(state, planetId, year, data, terraforming, oceanWorld, completedTechs);
  if (!economy) throw new Error(`${planetId} milestone query unavailable in year ${year}`);
  const read = evaluateColonizationMilestone(buildColonizationMilestoneQuery(state, economy,
    europaImpacted, terraforming['venus']),
    data.getColonizationContractDefinitions().profiles);
  if (read.status === 'approval_required') return { colonization: state, entries: [] };
  if (read.status !== 'evaluated') {
    throw new Error(`${planetId} civilization evaluation failed: ${read.reason}`);
  }
  let history = planet.milestoneHistory;
  let nextQueue = [...queue];
  const entries: CultureEventEntry[] = [];
  if (read.isEligible && history.civilizationAchievement === null) {
    const civTemplate = getTemplate(data.getAllCultureEvents(), planetId, 'civilization');
    const civ = proposeCivilizationOccurrence(history, nextQueue, read, year, civTemplate.id);
    if (!civ) throw new Error(`${planetId} civilization occurrence rejected in year ${year}`);
    history = civ.history;
    nextQueue = civ.queue;
    entries.push(...getNewEntries(queue, nextQueue));
  }
  const completion = getTerraformingCompletion(data.getTerraformingPlanet(planetId),
    terraforming[planetId] ?? null, bioComposer[planetId] ?? null);
  if (completion.status === 'evaluated' && completion.isComplete
    && history.terraformingCompletionAchievement === null) {
    const terraformingTemplate = getTemplate(data.getAllCultureEvents(), planetId, 'terraforming_complete');
    const previousQueue = nextQueue;
    const terraformingProposal = proposeTerraformingOccurrence(history, nextQueue, read.profileId,
      completion.isComplete, year, terraformingTemplate.id);
    if (!terraformingProposal) {
      throw new Error(`${planetId} terraforming occurrence rejected in year ${year}`);
    }
    history = terraformingProposal.history;
    nextQueue = terraformingProposal.queue;
    entries.push(...getNewEntries(previousQueue, nextQueue));
  }

  const colonization = history === planet.milestoneHistory ? state : {
    ...state, [planetId]: { ...planet, milestoneHistory: history },
  };
  return { colonization, entries };
}

function getNewEntries(previous: readonly CultureEventEntry[],
  next: readonly CultureEventEntry[]): CultureEventEntry[] {
  const ids = new Set(previous.map(entry => entry.occurrenceId));
  return next.filter(entry => !ids.has(entry.occurrenceId));
}

function getTemplate(events: readonly CultureEvent[], planetId: 'mars' | 'venus',
  milestoneId: string): CultureEvent {
  const template = events.find(event => event.trigger.type === 'colonization_milestone'
    && event.trigger.planet === planetId && event.trigger.milestoneId === milestoneId);
  if (!template) throw new Error(`Missing ${planetId} ${milestoneId} culture event`);
  return template;
}
