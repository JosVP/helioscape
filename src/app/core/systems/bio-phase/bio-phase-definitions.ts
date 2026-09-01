import type {
  BioPhaseDef,
  Organism,
  PlanetBioComposerState,
} from '@app/core/models';
import type { DataService } from '@app/core/services/data.service';

export const BIO_PLANETS: readonly string[] = ['mars', 'venus'];
export const SPEEDUP_PER_ACTION = 0.08;
export const MAX_SPEEDUP = 0.4;

const FALLBACK_PHASE_DEFINITIONS: Record<string, BioPhaseDef[]> = {
  mars: [
    {
      id: 'mars-bio-1',
      displayName: 'Pioneer Microbes',
      nominalDurationYears: 20,
      vegetationCoverageTargetPercent: 0,
      actions: ['seed_cyanobacteria', 'add_perchlorate_reducers', 'deploy_iron_oxidisers'],
      requiresComponents: ['precipitationEngine'],
      completeCeId: 'ce_mars_bio_1_complete',
    },
    {
      id: 'mars-bio-2',
      displayName: 'Chemolithotrophs & Fixers',
      nominalDurationYears: 25,
      vegetationCoverageTargetPercent: 1,
      actions: ['add_nitrogen_fixers', 'seed_methanogens', 'add_chemolithotrophs', 'boost_soil_cycling'],
      requiresComponents: [],
      canStartAtPreviousPercent: 0.5,
      completeCeId: 'ce_mars_bio_2_complete',
    },
    {
      id: 'mars-bio-3',
      displayName: 'Early Plants & Aquatics',
      nominalDurationYears: 30,
      vegetationCoverageTargetPercent: 20,
      actions: ['introduce_mosses', 'seed_algae_mats', 'add_fungal_networks', 'deploy_decomposers'],
      requiresComponents: ['bioreactor'],
      spilloverTech: 'mars_early_biosphere',
      completeCeId: 'ce_mars_bio_3_complete',
    },
    {
      id: 'mars-bio-4',
      displayName: 'Biosphere Stabilisation',
      nominalDurationYears: 35,
      vegetationCoverageTargetPercent: 60,
      actions: ['introduce_ferns', 'add_pollinators', 'complete_food_web', 'seed_tundra_package'],
      requiresComponents: [],
      completeCeId: 'ce_mars_bio_4_complete',
    },
  ],
  venus: [
    {
      id: 'venus-bio-1',
      displayName: 'Acid Chemistry Reducers',
      nominalDurationYears: 25,
      vegetationCoverageTargetPercent: 0,
      actions: ['seed_sulphur_reducers', 'add_chemolithotrophs', 'deploy_acid_package'],
      requiresComponents: [],
      completeCeId: 'ce_venus_bio_1_complete',
    },
    {
      id: 'venus-bio-2',
      displayName: 'Ocean Foundation Microbes',
      nominalDurationYears: 30,
      vegetationCoverageTargetPercent: 5,
      actions: ['seed_aquatic_microbes', 'add_phytoplankton', 'introduce_kelp', 'boost_ocean_buffer'],
      requiresComponents: [],
      canStartAtPreviousPercent: 0.5,
      completeCeId: 'ce_venus_bio_2_complete',
    },
    {
      id: 'venus-bio-3',
      displayName: 'Atmospheric Processing Fleet',
      nominalDurationYears: 35,
      vegetationCoverageTargetPercent: 20,
      actions: ['add_nitrogen_fixers', 'seed_mosses', 'deploy_coastal_package', 'introduce_lichens'],
      requiresComponents: ['atmosphericCatalystShip'],
      spilloverTech: 'venus_early_biosphere',
      completeCeId: 'ce_venus_bio_3_complete',
    },
    {
      id: 'venus-bio-4',
      displayName: 'Biosphere Emergence',
      nominalDurationYears: 40,
      vegetationCoverageTargetPercent: 55,
      actions: ['introduce_ferns', 'add_pollinators', 'seed_forest_understory', 'complete_food_web'],
      requiresComponents: ['atmosphericCatalystShip', 'odn'],
      completeCeId: 'ce_venus_bio_4_complete',
    },
  ],
};

export function getBioPhaseDefinitions(data: Pick<DataService, 'getBioPhases'>, planetId: string): BioPhaseDef[] {
  const fromData = data.getBioPhases(planetId);
  return fromData.length > 0 ? fromData : (FALLBACK_PHASE_DEFINITIONS[planetId] ?? []);
}

export function createInitialComposerState(
  config: ReturnType<DataService['getBioComposerConfig']>,
  planetId: string,
): PlanetBioComposerState | null {
  if (!config) {
    return null;
  }

  return {
    planetId,
    slots: config.compositionSlots.map((slot) => ({
      id: slot.id,
      tier: slot.tier,
      required: slot.required,
      assignedOrganismId: null,
    })),
    committed: false,
    progressFraction: 0,
    progressStartYear: 0,
    progressDurationYears: config.compositionDurationYears,
    firedMilestoneIds: [],
  };
}

export function findAssignedOrganism(
  organisms: Organism[],
  organismId: string | null,
): Organism | undefined {
  return organismId ? organisms.find((organism) => organism.id === organismId) : undefined;
}
