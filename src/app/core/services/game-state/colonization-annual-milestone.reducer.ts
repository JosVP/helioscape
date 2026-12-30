import type {
  ColonizationState, CultureEventEntry, CultureEventHistoryEntry, PlanetBioComposerState,
  PlanetTerraformingState,
} from '@app/core/models';
import type { DataService } from '../data.service';
import { getNewHighlyDevelopedOccurrences } from '../../systems/colonization/colonization-highly-developed-commit';
import { getNewMarsMilestoneOccurrences, getNewVenusMilestoneOccurrences }
  from '../../systems/colonization/colonization-milestone-commit';
import { resolveResearchOutpostFindings } from './colonization-outpost-findings.reducer';
import type { OceanWorldSnapshot } from '../../systems/colonization/colonization-ocean-geography';

export interface ColonizationAnnualMilestoneInput {
  readonly state: ColonizationState;
  readonly year: number;
  readonly data: DataService;
  readonly terraforming: Readonly<Record<string, PlanetTerraformingState>>;
  readonly bioComposer: Readonly<Record<string, PlanetBioComposerState>>;
  readonly queuedEvents: readonly CultureEventEntry[];
  readonly eventHistory: readonly CultureEventHistoryEntry[];
  readonly europaImpacted: boolean;
  readonly europaHarvestStartedYear: number | null;
  readonly oceanWorld: OceanWorldSnapshot;
  readonly completedTechs?: readonly string[];
}

export interface ColonizationAnnualMilestoneResult {
  readonly state: ColonizationState;
  readonly entries: readonly CultureEventEntry[];
}

export function resolveColonizationAnnualMilestones(
  input: ColonizationAnnualMilestoneInput,
): ColonizationAnnualMilestoneResult {
  const mars = getNewMarsMilestoneOccurrences(input.state, input.year, input.data,
    input.terraforming, input.bioComposer, input.queuedEvents, input.oceanWorld, input.completedTechs);
  const venus = getNewVenusMilestoneOccurrences(mars.colonization, input.year, input.data,
    input.terraforming, input.bioComposer, [...input.queuedEvents, ...mars.entries],
    input.europaImpacted, input.oceanWorld, input.completedTechs);
  const milestones = [...mars.entries, ...venus.entries];
  const achievements = getNewHighlyDevelopedOccurrences(venus.colonization, input.year, input.data,
    input.terraforming, [...input.queuedEvents, ...milestones], input.eventHistory, input.oceanWorld);
  const outposts = resolveResearchOutpostFindings({
    state: achievements.colonization,
    year: input.year,
    data: input.data,
    queuedEvents: [...input.queuedEvents, ...milestones, ...achievements.entries],
    eventHistory: input.eventHistory,
    europaHarvestStartedYear: input.europaHarvestStartedYear,
  });
  return {
    state: outposts.state,
    entries: [...milestones, ...achievements.entries, ...outposts.entries],
  };
}
