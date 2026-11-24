import type { ColonyEconomyTuning } from './colonization-economy-tuning.model';
import type { CivilizationProfileDefinition, CivilizationProfileId } from './colonization-milestone.model';
import type { ColonyPopulationTuning } from './colonization-population-tuning.model';
import type {
  ResearchOutpostProjectDefinition, TerminatorProjectDefinition,
} from './colonization-special-project.model';

export type CivilizationProfiles = Readonly<Record<CivilizationProfileId, CivilizationProfileDefinition>>;

/** Preparation only. Missing approval-dependent data stays absent, never defaulted. */
export interface ColonizationContractConfig {
  readonly economy?: ColonyEconomyTuning;
  readonly population?: ColonyPopulationTuning;
  readonly profiles?: CivilizationProfiles;
  readonly terminator?: TerminatorProjectDefinition;
  readonly outposts?: readonly ResearchOutpostProjectDefinition[];
  // D1/D2/D3/D4/D5/D7/D8/D9/D10 runtime policies belong to their owning plans.
}