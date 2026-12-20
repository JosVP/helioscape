import type { CivilizationProfiles, ColonizationContractConfig } from './colonization-contract-config.model';
import { hasContractKeys, isContractArray, isContractObject } from './colonization-contract-validation';
import { isColonyEconomyTuning, isColonyPopulationTuning } from './colonization-economy.validation';
import { isCivilizationProfileDefinition } from './colonization-milestone.validation';
import {
  isResearchOutpostProjectDefinition,
} from './colonization-special-project.validation';
import { isPreparedTerminatorProject } from './colonization-prepared-terminator-project.validation';

export function isCivilizationProfiles(value: unknown): value is CivilizationProfiles {
  const ids = ['mars', 'venus_spun', 'venus_unspun'] as const;
  return isContractObject(value) && hasContractKeys(value, ids)
    && ids.every(id => {
      const profile = value[id];
      return isCivilizationProfileDefinition(profile) && profile.id === id;
    });
}

export function isColonizationContractConfig(value: unknown): value is ColonizationContractConfig {
  if (!isContractObject(value) || !hasContractKeys(value, [],
    ['economy', 'population', 'profiles', 'terminator', 'outposts'])) return false;
  // An absent property is valid. Present undefined/null/incomplete content is malformed.
  if (Object.hasOwn(value, 'economy') && !isColonyEconomyTuning(value['economy'])) return false;
  if (Object.hasOwn(value, 'population') && !isColonyPopulationTuning(value['population'])) return false;
  if (Object.hasOwn(value, 'profiles') && !isCivilizationProfiles(value['profiles'])) return false;
  if (Object.hasOwn(value, 'terminator') && !isPreparedTerminatorProject(value['terminator'])) return false;
  if (Object.hasOwn(value, 'outposts')) {
    const outposts = value['outposts'];
    if (!isContractArray(outposts) || !outposts.every(isResearchOutpostProjectDefinition)) return false;
    if (new Set(outposts.map(outpost => outpost.siteId)).size !== outposts.length) return false;
  }
  return true;
}