import type { ColonizationContractManifest } from './colonization-contract-manifest.model';
import { hasContractKeys, isContractObject } from './colonization-contract-validation';

export function isColonizationContractPath(value: unknown): value is string {
  return typeof value === 'string'
    && /^\/data\/colonization\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\/)*[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(value);
}

export function isColonizationContractManifest(value: unknown): value is ColonizationContractManifest {
  const keys = ['economy', 'naturalGrowth', 'profiles', 'focuses', 'cloudSites', 'terminator',
    'outpostsMars', 'outpostsVenus', 'outpostsJupiter', 'outpostsSaturn', 'outpostsUranus',
    'outpostsNeptune', 'outpostsEuropa', 'outpostsEnceladus'];
  return isContractObject(value) && hasContractKeys(value, keys)
    && keys.every(key => key === 'cloudSites' ? isAiCloudSitePath(value[key])
      : key === 'terminator' ? isAiTerminatorPath(value[key])
        : key === 'outpostsMars' ? isAiOutpostPath(value[key], 'mars')
          : key.startsWith('outposts') ? isAiOutpostPath(value[key],
            key.slice('outposts'.length).toLowerCase())
            : isColonizationContractPath(value[key]))
    && new Set(keys.map(key => value[key])).size === keys.length;
}

function isAiCloudSitePath(value: unknown): value is string {
  return value === '/data/ai/colonization/cloud-sites.json';
}

function isAiTerminatorPath(value: unknown): value is string {
  return value === '/data/ai/colonization/terminator-project.json';
}

function isAiOutpostPath(value: unknown, planetId: string): value is string {
  return value === `/data/ai/colonization/outposts/${planetId}.json`;
}